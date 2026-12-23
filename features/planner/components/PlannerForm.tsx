"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import type { Place, PlaceCategory } from "@/types/place";
import { kidsAgesFrom, type BudgetTier, type KidBand, type OutingFocus, type OutingLength, type ProfilePreferences } from "@/types/profile";
import { fitsDietary, type Dietary, type GroupType, type UserPreferences } from "@/types/user-preferences";
import { useProfile } from "@/features/profile/lib/use-profile";
import { useTrip } from "@/features/itinerary/trip/use-trip";
import { wrapItineraryAsTrip } from "@/features/itinerary/trip/wrap-itinerary";
import { stayAsAccommodation, stayStore } from "@/features/hotels/lib/stay";
import type { Trip } from "@/types/trip";
import { planOuting } from "@/features/itinerary/engine/plan-outing";
import { generateItinerary } from "@/features/itinerary/engine/generate-itinerary";
import { FreeTextInput } from "./FreeTextInput";
import { parseTapHints, type TapHints } from "@/features/planner/nlu/parse-taps";
import { postAi } from "@/lib/ai/client";
import { Icon } from "@/components/ui/Icon";
import type { IconName } from "@/components/ui/icon-paths";

const LENGTHS: { id: OutingLength; label: string; minutes: number }[] = [
  { id: "2h", label: "2 hours", minutes: 120 },
  { id: "3h", label: "3 hours", minutes: 180 },
  { id: "half-day", label: "Half day", minutes: 300 },
  { id: "full-day", label: "Full day", minutes: 600 },
  { id: "multi-day", label: "2+ days", minutes: 0 },
];
const STARTS = [
  { id: "now", label: "Now" },
  { id: "9", label: "Morning · 9 AM" },
  { id: "14", label: "Afternoon · 2 PM" },
  { id: "17", label: "Evening · 5 PM" },
] as const;
type StartId = (typeof STARTS)[number]["id"];
const FOCUS: { id: OutingFocus; label: string }[] = [
  { id: "both", label: "Places + food" },
  { id: "places", label: "Just places" },
  { id: "food", label: "Just food" },
];
const MOODS: { id: PlaceCategory; label: string; icon: IconName }[] = [
  { id: "heritage", label: "History & monuments", icon: "monument" },
  { id: "shopping", label: "Markets & malls", icon: "bag" },
  { id: "parks", label: "Parks & green", icon: "tree" },
  { id: "riverfront_evening", label: "Riverfront evening", icon: "sunset" },
  { id: "culture", label: "Culture & leisure", icon: "masks" },
];
const DIETS: { id: Dietary; label: string }[] = [
  { id: "veg", label: "Veg" },
  { id: "non-veg", label: "Non-veg" },
  { id: "vegan", label: "Vegan" },
  { id: "jain", label: "Jain" },
  { id: "no-preference", label: "Anything" },
];
const BUDGETS: { id: BudgetTier; label: string }[] = [
  { id: "₹", label: "₹ Budget" },
  { id: "₹₹", label: "₹₹ Mid-range" },
  { id: "₹₹₹", label: "₹₹₹ Splurge" },
];
const GROUPS: { id: GroupType; label: string }[] = [
  { id: "solo", label: "Solo" },
  { id: "couple", label: "Couple" },
  { id: "family", label: "Family" },
  { id: "friends", label: "Friends" },
];

const LUGGAGE: { id: "light" | "heavy"; label: string }[] = [
  { id: "light", label: "Light bags" },
  { id: "heavy", label: "Heavy luggage" },
];
const KID_BANDS: { id: KidBand; label: string }[] = [
  { id: "under6", label: "Under 6" },
  { id: "6to12", label: "6–12" },
  { id: "teen", label: "13+" },
];

interface Choices {
  luggage: "light" | "heavy";
  kidsCount: number;
  youngestKid: KidBand;
  length: OutingLength;
  days: number;
  focus: OutingFocus;
  moods: PlaceCategory[];
  dietary: Dietary;
  budget: BudgetTier;
  group: GroupType;
}

const DEFAULTS: Choices = {
  luggage: "light",
  kidsCount: 0,
  youngestKid: "6to12",
  length: "3h",
  days: 2,
  focus: "both",
  moods: ["heritage"],
  dietary: "no-preference",
  budget: "₹₹",
  group: "solo",
};

const SIGHT_MOODS = new Set<PlaceCategory>(MOODS.map((m) => m.id));

function fromProfile(p: ProfilePreferences | undefined, mood: PlaceCategory | undefined): Choices {
  const moods = (p?.interests ?? DEFAULTS.moods).filter((m) => SIGHT_MOODS.has(m));
  return {
    luggage: p?.luggage ?? DEFAULTS.luggage,
    kidsCount: p?.kidsCount ?? DEFAULTS.kidsCount,
    youngestKid: p?.youngestKid ?? DEFAULTS.youngestKid,
    length: p?.outingLength ?? DEFAULTS.length,
    days: p?.days ?? DEFAULTS.days,
    focus: p?.focus ?? (mood === "food" ? "food" : DEFAULTS.focus),
    moods: mood && SIGHT_MOODS.has(mood) ? [mood] : moods.length > 0 ? moods : DEFAULTS.moods,
    dietary: p?.foodPreferences?.dietary ?? DEFAULTS.dietary,
    budget: p?.budgetTier ?? DEFAULTS.budget,
    group: p?.group && p.group !== "business" ? p.group : DEFAULTS.group,
  };
}

function summary(c: Choices): string[] {
  const length = c.length === "multi-day" ? `${c.days} days` : LENGTHS.find((l) => l.id === c.length)!.label;
  return [
    length,
    FOCUS.find((f) => f.id === c.focus)!.label,
    ...(c.focus === "food" ? [] : c.moods.map((m) => MOODS.find((x) => x.id === m)!.label)),
    ...(c.focus === "places" ? [] : [DIETS.find((d) => d.id === c.dietary)!.label]),
    c.budget,
    GROUPS.find((g) => g.id === c.group)?.label ?? "",
    c.kidsCount > 0 ? `${c.kidsCount} kid${c.kidsCount > 1 ? "s" : ""}` : "",
    c.luggage === "heavy" ? "Heavy luggage" : "",
  ].filter(Boolean);
}

export function PlannerForm({
  places,
  initialText,
  initialMood,
}: {
  places: Place[];
  initialText?: string;
  initialMood?: PlaceCategory;
}) {
  const router = useRouter();
  const { profile, hydrated, saveProfile } = useProfile();
  const { startTrip: beginTrip } = useTrip();
  const stay = useSyncExternalStore(stayStore.subscribe, stayStore.get, stayStore.getServer);
  // Every new plan starts from the hotel the traveller picked, if any.
  const startTrip = (trip: Trip) => beginTrip(stay ? { ...trip, accommodationLocation: stayAsAccommodation(stay) } : trip);
  const [choices, setChoices] = useState<Choices>(() => fromProfile(undefined, initialMood));
  const [start, setStart] = useState<StartId>("now");
  const [editing, setEditing] = useState(true);
  const [applied, setApplied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rawText, setRawText] = useState(initialText ?? "");
  // Text waiting for Gemini's reading (any language); the on-device reading
  // is applied at once, and Gemini's, when it answers, fills in the rest.
  const [aiText, setAiText] = useState<string | null>(null);
  const [understood, setUnderstood] = useState<string[]>([]);
  const [readFrom, setReadFrom] = useState("");

  // Saved choices load once the profile store hydrates; a saved person goes
  // straight to the one-tap summary (unless they came in from a mood link).
  if (hydrated && !applied) {
    setApplied(true);
    // Saved choices prefill the taps, but the taps always show: the person
    // sees and confirms their choices before any plan is built.
    // A sentence from the homepage box prefills the taps on top of saved
    // choices; it never skips them.
    const saved = fromProfile(profile?.preferences, initialMood);
    setChoices(saved);
    if (initialText?.trim()) applyText(initialText);
  }

  /** Puts what a sentence says onto the taps, and notes what was read. */
  function applyHints(h: TapHints) {
    const { start: when, ...rest } = h;
    setChoices((c) => ({ ...c, ...rest }));
    if (when) setStart(when);
    setUnderstood((prev) => [...new Set([...prev, ...hintLabels(h)])]);
  }

  function applyText(text: string) {
    setError(null);
    setUnderstood([]);
    applyHints(parseTapHints(text));
    setReadFrom(text.trim());
    setAiText(text.trim());
  }

  useEffect(() => {
    if (!aiText) return;
    let live = true;
    postAi<{ hints?: TapHints }>("/api/ai/understand", { text: aiText }, 9000).then((res) => {
      if (!live) return;
      if (res?.hints) applyHints(res.hints);
      setAiText(null);
    });
    return () => {
      live = false;
    };
  }, [aiText]);

  const set = <K extends keyof Choices>(key: K, value: Choices[K]) => {
    setError(null);
    setChoices((c) => ({ ...c, [key]: value }));
  };

  function build() {
    if (choices.focus !== "food" && choices.moods.length === 0) {
      setError("Pick at least one mood, or choose Just food.");
      return;
    }
    {
      saveProfile(profile?.name, {
        ...profile?.preferences,
        outingLength: choices.length,
        days: choices.days,
        focus: choices.focus,
        interests: choices.moods,
        budgetTier: choices.budget,
        group: choices.group,
        foodPreferences: { ...profile?.preferences.foodPreferences, dietary: choices.dietary },
        luggage: choices.luggage,
        kidsCount: choices.kidsCount,
        youngestKid: choices.youngestKid,
      });
    }
    const kidsAges = kidsAgesFrom(choices.kidsCount, choices.youngestKid);
    const smallKids = kidsAges.some((a) => a < 6);
    // The traveller facts every planner path carries, so budget, rides and
    // pacing all see the same trip.
    const traveller: Partial<UserPreferences> = {
      budgetTier: choices.budget,
      luggage: choices.luggage,
      ...(kidsAges.length > 0 ? { kidsAges } : {}),
      ...(profile?.preferences.walkingTolerance || smallKids
        ? { walkingTolerance: profile?.preferences.walkingTolerance ?? "minimal" }
        : {}),
    };

    if (choices.length === "multi-day") {
      const budgetRank = { "₹": 1, "₹₹": 2, "₹₹₹": 3 }[choices.budget];
      const rank = (p: Place) => ({ free: 0, "₹": 1, "₹₹": 2, "₹₹₹": 3, unknown: 1 })[p.priceRange ?? "unknown"];
      const pool = places.filter((p) => rank(p) <= budgetRank && fitsDietary(p, choices.dietary));
      const interests: PlaceCategory[] =
        choices.focus === "food" ? ["food"] : choices.focus === "places" ? choices.moods : [...choices.moods, "food"];
      const prefs: UserPreferences = {
        destinationId: "lucknow",
        days: choices.days,
        group: choices.group,
        interests,
        pace: smallKids ? "relaxed" : profile?.preferences.pace ?? "moderate",
        budget: null,
        confidence: "high",
        unresolvedFields: [],
        ...(choices.dietary !== "no-preference" ? { foodPreferences: { dietary: choices.dietary } } : {}),
        ...traveller,
      };
      startTrip(wrapItineraryAsTrip(generateItinerary(pool, prefs)));
      router.push("/plan/itinerary");
      return;
    }

    const now = new Date();
    const startHour = start === "now" ? Math.max(7, now.getHours() + Math.ceil(now.getMinutes() / 15) / 4) : Number(start);
    const itinerary = planOuting(places, {
      minutes: LENGTHS.find((l) => l.id === choices.length)!.minutes,
      startHour,
      focus: choices.focus,
      moods: choices.moods,
      dietary: choices.dietary,
      budgetTier: choices.budget,
      group: choices.group,
      smallKids,
      ...(stay ? { from: { name: stay.label, coordinates: stay.coordinates } } : {}),
    });
    itinerary.preferences = { ...itinerary.preferences, ...traveller };
    if (itinerary.days[0].slots.length === 0) {
      setError("Nothing fits that time and mood right now. Try a later start, more time, or another mood.");
      setEditing(true);
      return;
    }
    startTrip(wrapItineraryAsTrip(itinerary));
    router.push("/plan/itinerary");
  }

  // Typed or spoken text fills the taps; the person can still change any of
  // them before the plan is built.
  function fillFromText() {
    if (!rawText.trim()) return;
    applyText(rawText);
    document.getElementById("planner-taps")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }




  if (!editing) {
    return (
      <div className="flex flex-col gap-6">
        <div className="rounded-3xl bg-navy-950 p-6 text-ivory shadow-lift md:p-8">
          <p className="text-xs font-semibold text-gold-400">Your saved preferences</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {summary(choices).map((s) => (
              <span key={s} className="rounded-full bg-white/10 px-3 py-1.5 text-sm">
                {s}
              </span>
            ))}
          </div>
          {choices.length !== "multi-day" && <StartPicker start={start} onChange={setStart} dark />}
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" onClick={build} className={primaryBtn}>
              Plan it now
            </button>
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="rounded-full border border-white/30 px-5 py-3 text-sm font-semibold text-ivory hover:bg-white/10"
            >
              Change preferences
            </button>
          </div>
        </div>
        {error && <p className="text-sm text-red-700">{error}</p>}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <FreeTextInput value={rawText} onChange={setRawText} onParse={fillFromText} pending={aiText !== null} />
      <p className="-mt-2 text-center text-xs font-semibold text-ink-soft/70">or tap your choices</p>
      <div id="planner-taps" className="scroll-mt-24" />
      {readFrom && (
        <div role="status" className="rounded-2xl border border-saffron-400/40 bg-saffron-500/10 px-4 py-3 text-sm text-navy-900">
          <p>
            From <q className="italic">{readFrom}</q>
            {aiText !== null ? " we're reading the rest…" : understood.length > 0 ? " we understood:" : " we couldn't pick out any choices. Tap them below."}
          </p>
          {understood.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {understood.map((u) => (
                <span key={u} className="rounded-full bg-white px-2.5 py-1 text-xs font-medium text-navy-900 shadow-soft">{u}</span>
              ))}
            </div>
          )}
          <p className="mt-2 text-xs text-ink-soft">Everything else comes from your saved choices. Change any tap, then build.</p>
        </div>
      )}
      <Step n={1} title="How much time do you have?">
        <Chips options={LENGTHS} value={choices.length} onChange={(v) => set("length", v)} />
        {choices.length === "multi-day" && (
          <div className="mt-3 flex items-center gap-3">
            <span className="text-sm text-ink-soft">Days</span>
            {[2, 3, 4, 5].map((d) => (
              <button key={d} type="button" aria-pressed={choices.days === d} onClick={() => set("days", d)} className={chip(choices.days === d)}>
                {d}
              </button>
            ))}
          </div>
        )}
        {choices.length !== "multi-day" && <StartPicker start={start} onChange={setStart} />}
      </Step>

      <Step n={2} title="What do you want?">
        <Chips options={FOCUS} value={choices.focus} onChange={(v) => set("focus", v)} />
      </Step>

      {choices.focus !== "food" && (
        <Step n={3} title="What's your mood?" hint="Pick one or more">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {MOODS.map((m) => {
              const on = choices.moods.includes(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => set("moods", on ? choices.moods.filter((x) => x !== m.id) : [...choices.moods, m.id])}
                  className={`flex min-w-0 items-center gap-2 rounded-xl border px-2.5 py-3 text-left text-sm [overflow-wrap:anywhere] font-medium transition ${
                    on ? "border-saffron-500 bg-saffron-500/10 text-navy-900" : "border-sandstone-200 bg-white text-ink-soft hover:border-saffron-400"
                  }`}
                >
                  <Icon name={m.icon} />
                  {m.label}
                </button>
              );
            })}
          </div>
        </Step>
      )}

      {choices.focus !== "places" && (
        <Step n={choices.focus === "food" ? 3 : 4} title="How do you eat?">
          <Chips options={DIETS} value={choices.dietary} onChange={(v) => set("dietary", v)} />
        </Step>
      )}

      <Step n={choices.focus === "both" ? 5 : 4} title="Budget and company" last>
        <Chips options={BUDGETS} value={choices.budget} onChange={(v) => set("budget", v)} />
        <div className="mt-3">
          <Chips options={GROUPS} value={choices.group} onChange={(v) => set("group", v)} />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <span className="text-sm font-medium text-navy-900">Kids</span>
          <div className="flex items-center rounded-full border border-sandstone-200 bg-white">
            <button type="button" aria-label="Fewer kids" onClick={() => set("kidsCount", Math.max(0, choices.kidsCount - 1))} className="px-3 py-1.5 text-ink-soft">−</button>
            <span className="w-6 text-center text-sm font-semibold text-navy-900" aria-live="polite">{choices.kidsCount}</span>
            <button type="button" aria-label="More kids" onClick={() => set("kidsCount", Math.min(6, choices.kidsCount + 1))} className="px-3 py-1.5 text-ink-soft">+</button>
          </div>
          {choices.kidsCount > 0 && (
            <>
              <span className="text-xs text-ink-soft">Youngest</span>
              <Chips options={KID_BANDS} value={choices.youngestKid} onChange={(v) => set("youngestKid", v)} />
            </>
          )}
        </div>
        <div className="mt-3">
          <Chips options={LUGGAGE} value={choices.luggage} onChange={(v) => set("luggage", v)} />
        </div>
        {choices.kidsCount > 0 && choices.youngestKid === "under6" && (
          <p className="mt-2 text-xs text-ink-soft">With small kids: a relaxed pace, short walks, a nap break and cabs on long rides.</p>
        )}
      </Step>

      <p className="text-sm text-ink-soft">Your choices save automatically for next time.</p>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button type="button" onClick={build} className={`${primaryBtn} self-stretch sm:self-start`}>
        Build my plan
      </button>

    </div>
  );
}

/** Short labels for what a sentence set, shown as ticks above the taps. */
function hintLabels(h: TapHints): string[] {
  return [
    h.length === "multi-day" ? `${h.days ?? 2} days` : h.length ? LENGTHS.find((l) => l.id === h.length)?.label : undefined,
    h.start ? STARTS.find((s) => s.id === h.start)?.label.replace(/ · .*/, "") : undefined,
    h.focus ? FOCUS.find((f) => f.id === h.focus)?.label : undefined,
    ...(h.moods ?? []).map((m) => MOODS.find((x) => x.id === m)?.label),
    h.dietary ? DIETS.find((d) => d.id === h.dietary)?.label : undefined,
    h.budget ? BUDGETS.find((b) => b.id === h.budget)?.label : undefined,
    h.group ? GROUPS.find((g) => g.id === h.group)?.label : undefined,
    h.kidsCount ? `${h.kidsCount} kid${h.kidsCount > 1 ? "s" : ""}` : undefined,
    h.luggage === "heavy" ? "Heavy luggage" : undefined,
  ].filter((x): x is string => !!x);
}

const primaryBtn =
  "rounded-full bg-saffron-500 px-6 py-3 text-sm font-semibold text-white shadow-soft transition hover:bg-saffron-600 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400";

function chip(on: boolean): string {
  return `rounded-full border px-4 py-2 text-sm font-medium transition ${
    on ? "border-navy-900 bg-navy-900 text-ivory" : "border-sandstone-200 bg-white text-ink-soft hover:border-navy-700"
  }`;
}

function Chips<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)} className={chip(value === o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function StartPicker({ start, onChange, dark = false }: { start: StartId; onChange: (s: StartId) => void; dark?: boolean }) {
  return (
    <div className="mt-4">
      <p className={`text-xs font-semibold ${dark ? "text-ivory/70" : "text-ink-soft/80"}`}>Starting</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {STARTS.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={start === s.id}
            onClick={() => onChange(s.id)}
            className={
              dark
                ? `rounded-full px-3 py-1.5 text-sm ${start === s.id ? "bg-gold-400 text-navy-950" : "bg-white/10 text-ivory hover:bg-white/20"}`
                : chip(start === s.id)
            }
          >
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Same colours as the day-plan route dots, one per step. */
const STEP_COLOR = ["#e0702a", "#c33f67", "#d19a2a", "#5c8a64", "#2f8f9d"];

function Step({ n, title, hint, last, children }: { n: number; title: string; hint?: string; last?: boolean; children: React.ReactNode }) {
  const color = STEP_COLOR[(n - 1) % STEP_COLOR.length];
  const next = STEP_COLOR[n % STEP_COLOR.length];
  return (
    <section className="relative rounded-3xl border border-sandstone-200/70 bg-white p-5 shadow-soft md:p-6">
      {/* A short route line joins this step's dot to the next, like stops. */}
      {!last && (
        <span
          aria-hidden="true"
          className="absolute -bottom-5 left-[2.1rem] h-5 w-[3px] rounded-full md:left-[2.35rem]"
          style={{ backgroundImage: `linear-gradient(${color}, ${next})` }}
        />
      )}
      <div className="mb-4 flex items-baseline gap-3">
        <span
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-[#fffaf0]"
          style={{ backgroundColor: color, boxShadow: `0 0 0 4px ${color}22` }}
        >
          {n}
        </span>
        <h2 className="font-display text-lg text-navy-900 md:text-xl">{title}</h2>
        {hint && <span className="text-xs text-ink-soft">{hint}</span>}
      </div>
      {children}
    </section>
  );
}
