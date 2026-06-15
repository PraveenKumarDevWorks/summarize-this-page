"use client";

import { useState } from "react";

type Summary = {
  title: string;
  tldr: string;
  bullets: string[];
  readTime: string;
};

type InputMode = "url" | "text";
type Length = "short" | "medium" | "detailed";

export default function SummarizePage() {
  const [mode, setMode] = useState<InputMode>("url");
  const [length, setLength] = useState<Length>("medium");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  async function handleSummarize() {
    if (!input.trim()) return;
    setLoading(true);
    setError("");
    setSummary(null);

    const res = await fetch("/api/summarize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ input: input.trim(), type: mode, length }),
    });

    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Something went wrong.");
    } else {
      setSummary(data.summary);
    }
    setLoading(false);
  }

  function formatForCopy(s: Summary): string {
    return [
      s.title,
      "",
      `TL;DR: ${s.tldr}`,
      "",
      "Key points:",
      ...s.bullets.map((b) => `• ${b}`),
    ].join("\n");
  }

  async function handleCopy() {
    if (!summary) return;
    await navigator.clipboard.writeText(formatForCopy(summary));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-2xl mx-auto px-4 py-12">

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-gray-900 mb-1">Summarize</h1>
          <p className="text-sm text-gray-500">
            Paste a URL or text — get a clean summary in seconds.
          </p>
        </div>

        {/* Controls row: mode + length */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex gap-1 p-1 bg-white border border-gray-200 rounded-xl">
            {(["url", "text"] as InputMode[]).map((m) => (
              <button
                key={m}
                onClick={() => {
                  setMode(m);
                  setInput("");
                  setSummary(null);
                  setError("");
                }}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium transition ${
                  mode === m
                    ? "bg-gray-900 text-white shadow-sm"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                {m === "url" ? "URL" : "Text"}
              </button>
            ))}
          </div>

          <div className="flex gap-1 p-1 bg-white border border-gray-200 rounded-xl">
            {(["short", "medium", "detailed"] as Length[]).map((l) => (
              <button
                key={l}
                onClick={() => setLength(l)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition ${
                  length === l
                    ? "bg-gray-900 text-white shadow-sm"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>

        {/* Input */}
        {mode === "url" ? (
          <div className="relative mb-3">
            <svg
              className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"
              fill="none" stroke="currentColor" viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
            </svg>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSummarize()}
              placeholder="https://..."
              className="w-full bg-white border border-gray-200 rounded-xl pl-10 pr-4 py-3 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent transition"
            />
          </div>
        ) : (
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Paste your article, blog post, or any text here..."
            rows={6}
            className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent mb-3 resize-none transition"
          />
        )}

        <button
          onClick={handleSummarize}
          disabled={loading || !input.trim()}
          className="w-full bg-gray-900 text-white text-sm py-3 rounded-xl disabled:opacity-30 hover:bg-gray-800 active:scale-[0.99] transition font-medium"
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Summarizing...
            </span>
          ) : (
            "Summarize →"
          )}
        </button>

        {/* Error */}
        {error && (
          <div className="mt-4 px-4 py-3 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600">
            {error}
          </div>
        )}

        {/* Summary output */}
        {summary && (
          <div className="mt-6 bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm">

            {/* Title + copy */}
            <div className="px-5 py-4 border-b border-gray-100">
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-base font-semibold text-gray-900 leading-snug">
                  {summary.title}
                </h2>
                <button
                  onClick={handleCopy}
                  className={`shrink-0 text-xs px-3 py-1.5 rounded-lg border font-medium transition ${
                    copied
                      ? "border-green-200 bg-green-50 text-green-700"
                      : "border-gray-200 text-gray-500 hover:bg-gray-50"
                  }`}
                >
                  {copied ? "✓ Copied" : "Copy"}
                </button>
              </div>
              <div className="flex items-center gap-2 mt-2">
                <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-500 rounded-full">
                  ~{summary.readTime} min read
                </span>
                <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-500 rounded-full capitalize">
                  {length}
                </span>
              </div>
            </div>

            {/* TL;DR */}
            <div className="px-5 py-4 bg-gray-50 border-b border-gray-100">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">
                TL;DR
              </p>
              <p className="text-sm text-gray-700 leading-relaxed">{summary.tldr}</p>
            </div>

            {/* Bullets */}
            <div className="px-5 py-4">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
                Key points
              </p>
              <ul className="space-y-3">
                {summary.bullets.map((point, i) => (
                  <li key={i} className="flex gap-3 text-sm text-gray-700">
                    <span className="shrink-0 w-5 h-5 rounded-full bg-gray-900 text-white text-xs flex items-center justify-center font-medium mt-0.5">
                      {i + 1}
                    </span>
                    <span className="leading-relaxed">{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
