@AGENTS.md

## Project: Summarize This Page

A Next.js 16 app that summarizes URLs and pasted text using a local Ollama LLM.

### What was built

- `app/page.tsx` — client-side UI with mode toggle (URL / Text), length toggle (Short / Medium / Detailed), input field, submit button, and a result card showing title, TL;DR, numbered bullets, and read-time badge. One-click copy formats the summary as plain text.
- `app/api/summarize/route.ts` — Next.js Route Handler (`POST /api/summarize`) that fetches and cleans URL content via Cheerio, builds a dynamic length-aware prompt, calls Ollama via the OpenAI-compatible SDK, and returns structured JSON.

### Key decisions made during development

**Switched from OpenAI to Ollama**
The original route used `gpt-4.1-mini` but the OpenAI account had exceeded its quota (429). Replaced with Ollama's OpenAI-compatible endpoint (`http://localhost:11434/v1`, model `llama3.2`) so summarization runs fully locally at zero cost.

**Dynamic prompt length**
Added `LENGTH_INSTRUCTIONS` map (`short` / `medium` / `detailed`) injected into the prompt. The frontend passes the chosen length in the request body; the API defaults to `"medium"` if omitted.

**JSON truncation fix**
`llama3.2` was cutting off its JSON output before the closing `}` at low `max_tokens` values. Fixed by raising `max_tokens` to `2000` and adding a repair step: if the parsed string doesn't end with `}`, one is appended before `JSON.parse`.

**Input text visibility**
Tailwind inputs had no explicit text color so typed text was invisible. Added `text-gray-900 placeholder:text-gray-400` to both `<input>` and `<textarea>`.

### Running locally

```bash
ollama pull llama3.2   # one-time
ollama serve           # keep running in background
npm run dev
```

No `.env` changes needed for Ollama.
