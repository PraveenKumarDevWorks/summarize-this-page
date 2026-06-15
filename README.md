# Summarize This Page

A Next.js app that summarizes any URL or pasted text using a local Ollama LLM — no API keys, no cloud costs.

## What it does

- Paste a URL or raw text
- Choose a summary length: **Short** (3 bullets), **Medium** (5 bullets), or **Detailed** (7–8 bullets)
- Get a clean output: title, TL;DR sentence, numbered key points, and estimated read time
- One-click copy to clipboard in a plain-text format

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router) |
| LLM | Ollama — `llama3.2` running locally |
| HTML parsing | Cheerio |
| LLM client | `openai` SDK pointed at Ollama's OpenAI-compatible endpoint |
| Styling | Tailwind CSS v4 |

## Prerequisites

- [Node.js](https://nodejs.org) 18+
- [Ollama](https://ollama.com) installed and running
- `llama3.2` model pulled: `ollama pull llama3.2`

## Getting started

```bash
# Install dependencies
npm install

# Start Ollama (if not already running)
ollama serve

# Start the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Project structure

```
app/
├── page.tsx                  # Main UI — input, controls, result card
└── api/
    └── summarize/
        └── route.ts          # POST /api/summarize — fetch, clean, prompt, parse
```

## How the API works

`POST /api/summarize` accepts:

```json
{
  "input": "https://example.com or raw text",
  "type": "url | text",
  "length": "short | medium | detailed"
}
```

**URL mode:** fetches the page with a browser User-Agent, strips scripts/nav/footer with Cheerio, and caps content at 8 000 characters before sending to the model.

**Text mode:** uses the pasted content directly.

The prompt is dynamically built with a length hint (`3 bullet points max` / `5 bullet points` / `7-8 bullet points`) so the model knows how much detail to produce. The response is parsed from JSON; if the model truncates the output, a closing brace is appended before parsing to prevent a crash.

Returns:

```json
{
  "summary": {
    "title": "...",
    "tldr": "...",
    "bullets": ["...", "..."],
    "readTime": "5"
  },
  "charCount": 6239
}
```

## Environment

No `.env` variables are required for local Ollama usage. If you want to switch to OpenAI, set `OPENAI_API_KEY` in `.env` and update the client in `route.ts`.
