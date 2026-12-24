"use client";

import { AiStatusBadge } from "@/components/ai/AiStatusBadge";
import { MicButton } from "@/components/ui/MicButton";

const EXAMPLE =
  "I'm visiting Lucknow for 4 days with my family. I want heritage, good local food and a relaxed pace.";

/** One-tap starters, including Hinglish, so a first-time visitor sees what it understands. */
const STARTERS = [
  { label: "Family, 3 days", text: EXAMPLE.replace("4 days", "3 days") },
  { label: "Foodie weekend", text: "2 days solo, mostly street food and kebabs, evenings by the river, budget 3000" },
  { label: "Hindi and English", text: "Dost ke saath 2 din, thoda heritage aur shopping, packed schedule chalega" },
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
    <div className="mt-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <label htmlFor="trip-description" className="text-lg text-ink">
          Tell us in your own words, in any language. We fill in the answers below.
        </label>
        <AiStatusBadge />
      </div>
      <div className="letter">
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
          rows={3}
          aria-busy={pending}
          className={pending ? "ai-thinking" : ""}
        />
        <MicButton label="Speak your trip" onText={onChange} className="bg-navy-900 text-ivory" />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1">
        <button type="button" onClick={onParse} disabled={pending} className="min-h-12 rounded-md border-2 border-navy-900 px-5 text-lg font-semibold text-navy-900 hover:bg-sandstone-200 disabled:opacity-60">
          {pending ? "Reading your trip…" : "Fill in my answers"}
        </button>
        <span className="text-base text-ink-soft">or start from</span>
        {STARTERS.map((s) => (
          <button key={s.label} type="button" onClick={() => onChange(s.text)} className="min-h-11 text-base font-semibold text-saffron-600 underline underline-offset-4">
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}
