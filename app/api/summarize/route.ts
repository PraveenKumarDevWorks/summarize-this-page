// app/api/summarize/route.ts
import OpenAI from "openai";
import * as cheerio from "cheerio";

// OpenAI-compatible client pointed at local Ollama instead of api.openai.com.
// "apiKey" is required by the SDK but Ollama ignores it.
const client = new OpenAI({
    baseURL: "http://localhost:11434/v1",
    apiKey: "ollama",
});

// Controls how many bullet points the model produces per length mode.
// The string is injected verbatim into the prompt so the model knows
// how much detail is expected.
const LENGTH_INSTRUCTIONS: Record<string, string> = {
    short:    "3 bullet points max. Be very concise.",
    medium:   "5 bullet points. Balanced detail.",
    detailed: "7-8 bullet points. Include supporting details.",
};

/**
 * Strips noisy page furniture (scripts, nav, footer, etc.) from raw HTML
 * and returns up to 8 000 characters of the main readable text.
 * Prefers semantic containers (main, article) over the full body so the
 * model gets signal-rich content rather than boilerplate.
 */
function extractText(html: string): string {
    const $ = cheerio.load(html);
    $("script, style, nav, footer, header, aside, noscript").remove();
    const main =
        $("main, article, [role='main'], .content, #content").first().text() ||
        $("body").text();
    return main.replace(/\s+/g, " ").trim().slice(0, 8000);
}

/**
 * Fetches a URL with a browser-like User-Agent header (some sites block
 * the default Node fetch UA) and returns extracted plain text via extractText.
 * Throws on non-2xx responses or if the request takes longer than 10 seconds.
 */
async function fetchUrl(url: string): Promise<string> {
    const res = await fetch(url, {
        headers: {
            "User-Agent":
                "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36",
        },
        signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw new Error(`Failed to fetch URL: ${res.status}`);
    return extractText(await res.text());
}

/**
 * POST /api/summarize
 *
 * Body: { input: string, type: "url" | "text", length?: "short" | "medium" | "detailed" }
 *
 * 1. Fetches and cleans content (URL mode) or uses raw text directly.
 * 2. Builds a length-aware prompt and sends it to Ollama (llama3.2).
 * 3. Parses the JSON the model returns and forwards it to the client.
 *
 * Returns: { summary: { title, tldr, bullets, readTime }, charCount }
 */
export async function POST(req: Request) {
    const { input, type, length = "medium" } = await req.json();

    // Step 1 — resolve content from URL or raw text
    let content = "";
    try {
        content = type === "url" ? await fetchUrl(input) : input.trim();
    } catch {
        return Response.json(
            { error: "Could not fetch the URL. Try pasting the text directly." },
            { status: 400 }
        );
    }

    if (!content || content.length < 50) {
        return Response.json(
            { error: "Not enough content to summarize." },
            { status: 400 }
        );
    }

    // Step 2 — build dynamic prompt based on requested length
    const lengthHint = LENGTH_INSTRUCTIONS[length] ?? LENGTH_INSTRUCTIONS.medium;

    const prompt = `You are a summarization assistant. ${lengthHint}

Return your response in this exact JSON format:
{
  "title": "A short title for this content (max 8 words)",
  "tldr": "One sentence summary of the whole thing",
  "bullets": [
    "Key point one",
    "Key point two"
  ],
  "readTime": "Estimated original read time in minutes (number only)"
}

Return ONLY valid JSON. No markdown, no backticks, no explanation.

Content to summarize:
${content}`;

    // Step 3 — call Ollama and parse the response
    let raw = "";
    try {
        const response = await client.chat.completions.create({
            model: "llama3.2",
            messages: [{ role: "user", content: prompt }],
            max_tokens: 2000, // llama3.2 truncates JSON below ~1000 tokens
            temperature: 0.3, // low temp = consistent structure, fewer hallucinations
        });

        raw = response.choices[0].message.content || "";

        // Strip accidental markdown fences the model sometimes adds
        const cleaned = raw.replace(/```json|```/g, "").trim();

        // Locate the opening brace; if the model truncated the JSON before
        // the closing brace, append one so JSON.parse doesn't throw
        const start = cleaned.indexOf("{");
        if (start === -1) throw new Error("No JSON in model response");
        let jsonStr = cleaned.slice(start);
        if (!jsonStr.trimEnd().endsWith("}")) jsonStr += "\n}";
        const summary = JSON.parse(jsonStr);

        return Response.json({ summary, charCount: content.length });
    } catch {
        return Response.json(
            { error: "Failed to generate summary. Try again." },
            { status: 500 }
        );
    }
}
