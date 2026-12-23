"use client";

import { Button } from "@/components/ui/Button";
import { AiStatusBadge } from "@/components/ai/AiStatusBadge";
import { MicButton } from "@/components/ui/MicButton";

const EXAMPLE =
  "I'm visiting Lucknow for 4 days with my family. I want heritage, good local food and a relaxed pace.";

/** One-tap starters, including Hinglish, so a first-time visitor sees what it understands. */
const STARTERS = [
  { label: "Family, 3 days", text: EXAMPLE.replace("4 days", "3 days") },
  { label: "Foodie weekend", text: "2 days solo, mostly street food and kebabs, evenings by the river, budget 3000" },
  { label: "Hinglish", text: "Dost ke saath 2 din, thoda heritage aur shopping, packed schedule chalega" },
  { label: "Couple, slow", text: "Couple trip for 3 days, parks and heritage, relaxed pace, veg food only" },
];

interface FreeTextInputProps {
  value: string;
  onChange: (value: string) => void;
  onParse: () => void;
  /** True while the AI planner is working. */
  pending?: boolean;
}

export function FreeTextInput({ value, onChange, onParse, pending = false }: FreeTextInputProps) {
  return (
    <div className="rounded-2xl border border-sandstone-200/70 bg-white p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="trip-description" className="font-display text-lg text-navy-900">
              Say or type your trip
            </label>
            <AiStatusBadge />
          </div>
          <p className="mt-1 text-sm text-ink-soft">
            How long, who&rsquo;s coming, what you love, food and budget. Speak in your language or write it like you&rsquo;d tell a friend; we fill in the choices below.
          </p>
        </div>
        <MicButton label="Speak your trip" onText={onChange} className="bg-board text-board-ink" />
      </div>
      <textarea
        id="trip-description"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            onParse();
          }
        }}
        placeholder={EXAMPLE}
        rows={4}
        aria-busy={pending}
        className={`mt-4 w-full rounded-xl border border-sandstone-200 bg-ivory px-4 py-3 text-sm text-ink outline-none transition-shadow focus-visible:border-saffron-500 focus-visible:shadow-[0_0_0_4px_rgba(207,127,55,0.15)] ${
          pending ? "ai-thinking" : ""
        }`}
      />
      <div className="mt-3 flex flex-wrap gap-2" aria-label="Example requests">
        {STARTERS.map((s) => (
          <button
            key={s.label}
            type="button"
            onClick={() => onChange(s.text)}
            className="min-h-11 rounded-xl border border-sandstone-200 bg-white px-3.5 text-sm text-ink-soft transition hover:border-saffron-500 hover:text-navy-900 active:translate-y-0"
          >
            {s.label}
          </button>
        ))}
      </div>
      <div className="mt-4 flex items-center gap-3">
        <Button type="button" onClick={onParse} variant="dark" disabled={pending}>
          {pending ? "Reading your trip…" : "Fill in my choices"}
        </Button>
        <span className="hidden text-xs text-ink-soft sm:inline">or press Ctrl + Enter</span>
      </div>
    </div>
  );
}
