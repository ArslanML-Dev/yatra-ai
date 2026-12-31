"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { Place, PlaceCategory } from "@/types/place";
import { kidsAgesFrom, type BudgetTier, type KidBand, type OutingFocus, type OutingLength, type ProfilePreferences } from "@/types/profile";
import { MAX_TRIP_DAYS, type Dietary, type GroupType, type UserPreferences } from "@/types/user-preferences";
import { useProfile } from "@/features/profile/lib/use-profile";
import { useTrip } from "@/features/itinerary/trip/use-trip";
import { wrapItineraryAsTrip } from "@/features/itinerary/trip/wrap-itinerary";
import { stayAsAccommodation, stayStore } from "@/features/hotels/lib/stay";
import type { Trip } from "@/types/trip";
import { planOuting } from "@/features/itinerary/engine/plan-outing";
import { FreeTextInput } from "./FreeTextInput";
import { OutingSky, skyAt } from "./OutingSky";
import { useLucknowHour } from "@/lib/hooks/use-lucknow-hour";
import { parseTapHints, type TapHints } from "@/features/planner/nlu/parse-taps";
import { postAi } from "@/lib/ai/client";
import { geminiAIProvider } from "@/lib/providers/gemini-ai-provider";
import { ruleBasedAIProvider } from "@/lib/providers/rule-based-ai-provider";
import { createLocalStore } from "@/lib/utils/local-store";
import { Icon } from "@/components/ui/Icon";

type StartId = "now" | "9" | "14" | "17";
const LENGTHS: { id: OutingLength; label: string; minutes: number }[] = [
  { id: "2h", label: "2 hours", minutes: 120 },
  { id: "3h", label: "3 hours", minutes: 180 },
  { id: "half-day", label: "Half day", minutes: 300 },
  { id: "full-day", label: "Full day", minutes: 600 },
  { id: "multi-day", label: "2+ days", minutes: 0 },
];
const DAY_PICKS = ["2", "3", "5", "7", "10", String(MAX_TRIP_DAYS)];
const STARTS: { id: StartId; label: string; time?: string }[] = [
  { id: "now", label: "Now" },
  { id: "9", label: "Morning", time: "9 AM" },
  { id: "14", label: "Afternoon", time: "2 PM" },
  { id: "17", label: "Evening", time: "5 PM" },
];
const FOCUS: { id: OutingFocus; label: string }[] = [
  { id: "both", label: "Places + food" },
  { id: "places", label: "Just places" },
  { id: "food", label: "Just food" },
];
const MOODS: { id: PlaceCategory; label: string; photo: string }[] = [
  { id: "heritage", label: "History & monuments", photo: "/places/bara-imambara.webp" },
  { id: "shopping", label: "Markets & malls", photo: "/places/hazratganj-market.webp" },
  { id: "parks", label: "Parks & green", photo: "/places/lohia-park.webp" },
  { id: "riverfront_evening", label: "Riverfront evening", photo: "/places/janeshwar-mishra-park.webp" },
  { id: "culture", label: "Culture & leisure", photo: "/places/state-museum-lucknow.webp" },
];
const DIETS: { id: Dietary; label: string; note?: string }[] = [
  { id: "veg", label: "Veg" },
  { id: "non-veg", label: "Non-veg" },
  { id: "vegan", label: "Vegan" },
  { id: "jain", label: "Jain", note: "No onion or garlic" },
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

const draftStore = createLocalStore<string>("yatra-ai:plan-draft:v1", (raw) => (typeof raw === "string" ? raw.slice(0, 2000) : ""), "");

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

const COMPANY: Record<string, string> = { solo: "on your own", couple: "as a couple", family: "with family", friends: "with friends" };
const BUDGET_WORDS: Record<BudgetTier, string> = { "₹": "on a small budget", "₹₹": "on a mid-range budget", "₹₹₹": "with room to splurge" };

/** The choices read back as one sentence, so a wrong tap is easy to spot. */
function sentence(c: Choices, start: StartId): string {
  const long = c.length === "multi-day" ? `${c.days} days` : LENGTHS.find((l) => l.id === c.length)!.label;
  const when = c.length === "multi-day" ? "" : start === "now" ? ", starting now" : `, from ${STARTS.find((s) => s.id === start)!.time}`;
  const sights = c.moods.map((m) => MOODS.find((x) => x.id === m)!.label.toLowerCase().replace("&", "and"));
  const diet = c.dietary === "no-preference" ? "food" : `${DIETS.find((d) => d.id === c.dietary)!.label.toLowerCase()} food`;
  const wants = [...(c.focus === "food" ? [] : sights), ...(c.focus === "places" ? [] : [diet])];
  const kids = c.kidsCount > 0 ? ` and ${c.kidsCount} ${c.kidsCount > 1 ? "children" : "child"}` : "";
  const bags = c.luggage === "heavy" ? ", carrying heavy luggage" : "";
  return `${long}${when}, ${COMPANY[c.group] ?? "together"}${kids}${bags}. ${wants.length > 0 ? `For ${new Intl.ListFormat("en").format(wants)}, ${BUDGET_WORDS[c.budget]}.` : ""}`;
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
  const nowHour = useLucknowHour();
  const [applied, setApplied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rawText, setRawText] = useState(initialText ?? "");
  // A half-written request is still there after a reload or a detour to another page.
  const draft = useSyncExternalStore(draftStore.subscribe, draftStore.get, draftStore.getServer);
  const [draftUsed, setDraftUsed] = useState(false);
  const writeText = (text: string) => {
    setRawText(text);
    draftStore.set(text);
  };
  // Text waiting for Gemini's reading (any language); the on-device reading
  // is applied at once, and Gemini's, when it answers, fills in the rest.
  const [aiText, setAiText] = useState<string | null>(null);
  const [understood, setUnderstood] = useState<string[]>([]);
  const [readFrom, setReadFrom] = useState("");
  const [planning, setPlanning] = useState(false);
  // Someone who leaves while the plan is made is not pulled back to it.
  const here = useRef(true);
  useEffect(() => {
    here.current = true;
    return () => {
      here.current = false;
    };
  }, []);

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
    else if (draft.trim()) {
      setRawText(draft);
      setDraftUsed(true);
    }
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

  async function build() {
    if (planning) return;
    // Words typed but not read yet: put them on the taps first, so they are
    // never ignored and the person still sees the choices before the plan.
    if (rawText.trim() && rawText.trim() !== readFrom) return fillFromText();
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
      const words = rawText.trim();
      setPlanning(true);
      // Gemini is asked only when there are words to understand. Taps alone say
      // everything the rule engine needs, and it plans here at once.
      const { itinerary } = await (words ? geminiAIProvider : ruleBasedAIProvider).planTrip(words, places, prefs);
      if (!here.current) return;
      setPlanning(false);
      draftStore.set("");
      startTrip(wrapItineraryAsTrip(itinerary));
      router.push("/plan/itinerary");
      return;
    }

    const now = new Date();
    const startHour = start === "now" ? Math.max(7, now.getHours() + Math.ceil(now.getMinutes() / 15) / 4) : Number(start);
    const itinerary = planOuting(places.filter((p) => !p.dayTripKm), {
      minutes: LENGTHS.find((l) => l.id === choices.length)!.minutes,
      startHour,
      weekday: now.getDay(),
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
      return;
    }
    draftStore.set("");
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

  const manyDays = choices.length === "multi-day";
  const hour = manyDays ? 9 : start === "now" ? nowHour : Number(start);

  return (
    <div className="planner">
      <div className="planner-side">
        <OutingSky hour={hour} minutes={LENGTHS.find((l) => l.id === choices.length)!.minutes} days={manyDays ? choices.days : 0} />
        <div className="planner-send">
          <p aria-live="polite" className="font-display text-2xl leading-snug xl:text-[1.75rem]">{sentence(choices, start)}</p>
          {error && <p role="alert" className="mt-3 text-base font-semibold text-red-700">{error}</p>}
          <button type="button" onClick={build} aria-disabled={planning} data-busy={planning || undefined} className="planner-build"><span>{planning ? "Planning your days…" : "Build my plan"}</span></button>
          <p role="status" className="mt-3 text-base text-ink-soft">{planning ? "This takes a few seconds." : "We remember your answers for next time."}</p>
        </div>
      </div>

      <div className="planner-ask">
        <p lang="hi" className="text-xl text-saffron-600 sm:text-2xl">योजना</p>
        <h1 className="mt-1 text-[clamp(2.2rem,5vw,3.6rem)] leading-[1.04] text-navy-900">Say it, type it or tap it</h1>
        <FreeTextInput value={rawText} onChange={writeText} onParse={fillFromText} pending={aiText !== null} />
        {draftUsed && rawText === draft && rawText && (
          <p role="status" className="mt-2 text-base text-ink-soft">
            Kept from last time.{" "}
            <button type="button" onClick={() => writeText("")} className="min-h-11 font-semibold text-saffron-600 underline underline-offset-4">Start fresh</button>
          </p>
        )}
        <div id="planner-taps" className="scroll-mt-24" />
        {readFrom && (
          <div role="status" className="border-l-4 border-saffron-600 py-1 pl-4 text-base text-navy-900">
            <p>
              {aiText !== null ? "Reading the rest of what you wrote…" : understood.length > 0 ? `We understood: ${understood.join(", ")}.` : "We couldn't pick out any choices. Tap them below."}
            </p>
            <p className="mt-1 text-ink-soft">Everything else comes from your saved choices. Change anything below.</p>
          </div>
        )}

        <Ask title="How much time do you have?">
          <Cells options={LENGTHS} value={choices.length} onChange={(v) => set("length", v)} label="How much time" />
          {manyDays ? (
            <>
              <Cells options={DAY_PICKS.map((d) => ({ id: d, label: `${d} days` }))} value={String(choices.days)} onChange={(v) => set("days", Number(v))} label="How many days" />
              <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                <span className="text-lg text-navy-900">Or set it exactly</span>
                <div className="cells w-auto">
                  <button type="button" aria-label="One day less" disabled={choices.days <= 2} onClick={() => set("days", choices.days - 1)} className="cell text-2xl">−</button>
                  <span className="grid min-w-14 place-items-center text-xl font-semibold text-navy-900" aria-live="polite">{choices.days}</span>
                  <button type="button" aria-label="One day more" disabled={choices.days >= MAX_TRIP_DAYS} onClick={() => set("days", choices.days + 1)} className="cell text-2xl">+</button>
                </div>
              </div>
              <p className="text-base text-ink-soft">Every day gets its own theme and no sight comes up twice. From 4 days, some days leave the city: Ayodhya, the Ganga at Bithoor, a bird lake.</p>
            </>
          ) : (
            <Cells
              options={STARTS.map((s) => ({ ...s, sky: skyAt(s.id === "now" ? nowHour : Number(s.id)) }))}
              value={start}
              onChange={setStart}
              label="When you start"
            />
          )}
        </Ask>

        <Ask title="What do you want?">
          <Cells options={FOCUS} value={choices.focus} onChange={(v) => set("focus", v)} label="Places or food" />
          {choices.focus !== "food" && (
            <>
              <p className="text-base text-ink-soft">Pick one kind of place or more.</p>
              <div className="moods" role="group" aria-label="Kinds of place">
                {MOODS.map((m) => {
                  const on = choices.moods.includes(m.id);
                  return (
                    <button key={m.id} type="button" aria-pressed={on} className="mood" onClick={() => set("moods", on ? choices.moods.filter((x) => x !== m.id) : [...choices.moods, m.id])}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={m.photo} alt="" loading="lazy" />
                      <span className="mood-name">
                        {on && <Icon name="check" />}
                        {m.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </Ask>

        {choices.focus !== "places" && (
          <Ask title="How do you eat?">
            <Cells options={DIETS} value={choices.dietary} onChange={(v) => set("dietary", v)} label="Food" />
          </Ask>
        )}

        <Ask title="Who is coming?">
          <Cells options={GROUPS} value={choices.group} onChange={(v) => set("group", v)} label="Company" />
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <span className="text-lg text-navy-900">Children</span>
            <div className="cells w-auto">
              <button type="button" aria-label="Fewer kids" onClick={() => set("kidsCount", Math.max(0, choices.kidsCount - 1))} className="cell text-2xl">−</button>
              <span className="grid min-w-14 place-items-center text-xl font-semibold text-navy-900" aria-live="polite">{choices.kidsCount}</span>
              <button type="button" aria-label="More kids" onClick={() => set("kidsCount", Math.min(6, choices.kidsCount + 1))} className="cell text-2xl">+</button>
            </div>
          </div>
          {choices.kidsCount > 0 && <Cells options={KID_BANDS} value={choices.youngestKid} onChange={(v) => set("youngestKid", v)} label="Age of the youngest" />}
          {choices.kidsCount > 0 && choices.youngestKid === "under6" && (
            <p className="text-base text-ink-soft">With small kids: a relaxed pace, short walks, a nap break and cabs on long rides.</p>
          )}
        </Ask>

        <Ask title="What is your budget?">
          <Cells options={BUDGETS} value={choices.budget} onChange={(v) => set("budget", v)} label="Budget" />
        </Ask>

        <details className="more mt-8" open={choices.luggage === "heavy" || undefined}>
          <summary className="flex min-h-12 w-fit cursor-pointer items-center text-lg font-semibold text-saffron-600 underline underline-offset-4">More options</summary>
          <Ask title="What are you carrying?">
            <Cells options={LUGGAGE} value={choices.luggage} onChange={(v) => set("luggage", v)} label="Luggage" />
          </Ask>
        </details>
      </div>
    </div>
  );
}

/** Short labels for what a sentence set, shown as ticks above the taps. */
function hintLabels(h: TapHints): string[] {
  return [
    h.length === "multi-day" ? `${h.days ?? 2} days` : h.length ? LENGTHS.find((l) => l.id === h.length)?.label : undefined,
    h.start ? STARTS.find((s) => s.id === h.start)?.label : undefined,
    h.focus ? FOCUS.find((f) => f.id === h.focus)?.label : undefined,
    ...(h.moods ?? []).map((m) => MOODS.find((x) => x.id === m)?.label),
    h.dietary ? DIETS.find((d) => d.id === h.dietary)?.label : undefined,
    h.budget ? BUDGETS.find((b) => b.id === h.budget)?.label : undefined,
    h.group ? GROUPS.find((g) => g.id === h.group)?.label : undefined,
    h.kidsCount ? `${h.kidsCount} kid${h.kidsCount > 1 ? "s" : ""}` : undefined,
    h.luggage === "heavy" ? "Heavy luggage" : undefined,
  ].filter((x): x is string => !!x);
}

/** One question and its answers, ruled off like a line in a ledger. */
function Ask({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="ask">
      <h2 className="text-[1.65rem] leading-tight text-navy-900">{title}</h2>
      <div className="mt-4 grid gap-4">{children}</div>
    </section>
  );
}

interface Option<T extends string> {
  id: T;
  label: string;
  time?: string;
  /** A few words for someone new to India. */
  note?: string;
  /** The sky at that hour, shown above the word. */
  sky?: string;
}

/** Answers that share one frame. Exactly one is chosen, and it is the filled one. */
function Cells<T extends string>({ options, value, onChange, label }: { options: Option<T>[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div className="cells" data-count={options.length} role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)} className={o.sky ? "cell has-sky" : "cell"}>
          {o.sky && <span aria-hidden="true" className={`cell-sky sky-${o.sky}`} />}
          {o.label}
          {(o.time ?? o.note) && <span className="cell-time">{o.time ?? o.note}</span>}
        </button>
      ))}
    </div>
  );
}
