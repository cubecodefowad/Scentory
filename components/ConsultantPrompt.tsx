"use client";

import { useRouter } from "next/navigation";
import { ArrowRight, Sparkles } from "lucide-react";
import { useState } from "react";

const EXAMPLES = [
  "Dry and smoky for winter, nothing sweet",
  "Something like Aventus but cheaper",
  "Office-safe for a hot city",
];

export function ConsultantPrompt() {
  const router = useRouter();
  const [value, setValue] = useState("");

  function submit(text: string) {
    const query = text.trim();
    if (!query) return;
    router.push(`/consultant?q=${encodeURIComponent(query)}`);
  }

  return (
    <section className="panel p-5 sm:p-6" aria-label="Ask the consultant">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit(value);
        }}
      >
        <label htmlFor="home-prompt" className="label">
          Ask the consultant
        </label>
        <div className="mt-2 flex items-end gap-3">
          <textarea
            id="home-prompt"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                submit(value);
              }
            }}
            rows={2}
            placeholder="Dry, smoky, for winter, under 250 SAR…"
            className="textarea min-h-[68px] resize-none overflow-hidden border-0 bg-transparent px-0 text-[16px] leading-snug placeholder:text-ink-soft/80 focus:shadow-none"
          />
          <button
            type="submit"
            className="btn btn-primary mb-1 h-9 shrink-0"
            disabled={!value.trim()}
          >
            <Sparkles size={14} strokeWidth={1.8} />
            Ask
          </button>
        </div>
      </form>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
        <span className="mr-1 text-[12px] text-ink-soft">Try</span>
        {EXAMPLES.map((example) => (
          <button key={example} type="button" className="chip" onClick={() => submit(example)}>
            {example}
            <ArrowRight size={12} strokeWidth={1.9} />
          </button>
        ))}
      </div>
    </section>
  );
}
