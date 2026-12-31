"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Coordinates } from "@/types/place";
import { Icon } from "@/components/ui/Icon";
import { KINDS, SEASONS, type PickKind, type Season } from "../lib/pick";
import { shrinkPhoto, toBase64 } from "../lib/photo";
import { askToSignIn, reloadMine, send, useAccount } from "../lib/use-picks";
import { SpotPicker } from "./SpotPicker";

type Photo = { blob: Blob; url: string };
type Field = "photo" | "photo2" | "name" | "kind" | "why" | "spot" | "mine";
const FIELD = "min-h-12 w-full rounded-xl border bg-white px-4 text-ink";
const edge = (wrong: boolean) => (wrong ? "border-red-700" : "border-sandstone-300");

/** Adds one place: a photo, a few words and a pin. */
export function PickForm() {
  const account = useAccount();
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [photo2, setPhoto2] = useState<Photo | null>(null);
  const [price, setPrice] = useState("");
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [festival, setFestival] = useState("");
  const [busy, setBusy] = useState<"photo" | "photo2" | "sending" | null>(null);
  const [name, setName] = useState("");
  const [kind, setKind] = useState<PickKind | null>(null);
  const [why, setWhy] = useState("");
  const [area, setArea] = useState("");
  const [spot, setSpot] = useState<Coordinates | null>(null);
  const [by, setBy] = useState("");
  const [own, setOwn] = useState(false);
  const [mine, setMine] = useState(false);
  const [wrong, setWrong] = useState<{ field?: Field; text: string } | null>(null);
  const [same, setSame] = useState<{ name: string; href: string } | null>(null);
  const [done, setDone] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const url = photo?.url;
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);

  const url2 = photo2?.url;
  useEffect(() => () => void (url2 && URL.revokeObjectURL(url2)), [url2]);

  async function choose(file: File | undefined, field: "photo" | "photo2") {
    if (!file) return;
    setBusy(field);
    setWrong(null);
    try {
      const blob = await shrinkPhoto(file);
      (field === "photo" ? setPhoto : setPhoto2)({ blob, url: URL.createObjectURL(blob) });
    } catch (e) {
      setWrong({ field, text: (e as Error).message });
    }
    setBusy(null);
  }

  function missing(): { field: Field; text: string } | null {
    if (!photo) return { field: "photo", text: "Add a photo of the place." };
    if (!photo2) return { field: "photo2", text: "Add one more photo, from another side." };
    if (name.trim().length < 3) return { field: "name", text: "Write the name people know it by." };
    if (!kind) return { field: "kind", text: "Choose what it is." };
    if (why.trim().length < 20) return { field: "why", text: "Say a little more, at least 20 letters, so others know why to go." };
    if (!spot) return { field: "spot", text: "Show where it is." };
    if (!mine) return { field: "mine", text: "Tick this so we may show your photos." };
    return null;
  }

  async function submit(sure = false) {
    const gap = missing();
    setWrong(gap);
    setSame(null);
    if (gap) {
      const spotOn = form.current?.querySelector<HTMLElement>(`[data-field="${gap.field}"]`);
      spotOn?.scrollIntoView({ block: "center" });
      spotOn?.querySelector<HTMLElement>("input, textarea, button")?.focus({ preventScroll: true });
      return;
    }
    setBusy("sending");
    const res = await send({ action: "add", kind, name, why, area, by, own, sure, ...spot, price, seasons, festival, photo: await toBase64(photo!.blob), photo2: await toBase64(photo2!.blob) });
    setBusy(null);
    if (res.ok) {
      setDone(true);
      void reloadMine();
      window.scrollTo({ top: 0 });
    } else if (res.same) setSame(res.same);
    else setWrong({ text: res.error });
  }

  if (!account) {
    return (
      <div className="mt-8 rounded-xl border border-sandstone-300 bg-white p-6">
        <h2 className="text-2xl text-navy-900">Sign in first</h2>
        <p className="mt-2 text-lg text-ink-soft">Each person gets one like and one review, so we ask everyone to sign in. Your email is never shown.</p>
        <button type="button" onClick={() => askToSignIn("Sign in to add a place you liked.")} className="mt-5 min-h-12 w-full rounded-xl bg-navy-900 px-6 text-lg font-semibold text-ivory sm:w-auto">
          Sign in to add a place
        </button>
      </div>
    );
  }

  if (done) {
    return (
      <div role="status" className="mt-8">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {photo && <img src={photo.url} alt="" className="aspect-[4/3] w-full rounded-xl object-cover" />}
        <h2 className="mt-6 text-3xl text-navy-900">Shukriya. {name.trim()} is with us.</h2>
        <p className="mt-2 text-lg text-ink-soft">A person looks at every new place before it shows. After that, other travellers can like and review it.</p>
        <Link href="/picks" className="mt-5 inline-flex min-h-12 items-center rounded-xl bg-navy-900 px-6 text-lg font-semibold text-ivory">See traveller picks</Link>
      </div>
    );
  }

  const bad = (f: Field) => wrong?.field === f;
  const note = (f: Field) => bad(f) && <p id={`pick-${f}-wrong`} role="alert" className="mt-2 text-sm font-semibold text-red-700">{wrong!.text}</p>;
  return (
    <form
      ref={form}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      className="mt-8 flex flex-col gap-8"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <PhotoSlot field="photo" photo={photo} busy={busy === "photo"} onChoose={choose} title="Add your photo" hint="The front of the place" note={note("photo")} bad={bad("photo")} />
        <PhotoSlot field="photo2" photo={photo2} busy={busy === "photo2"} onChoose={choose} title="And one more" hint="What you ate, bought or saw" note={note("photo2")} bad={bad("photo2")} />
      </div>

      <div data-field="name">
        <label htmlFor="pick-name" className="mb-2 block text-lg font-semibold text-navy-900">What is it called?</label>
        <input id="pick-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoComplete="off" aria-invalid={bad("name")} aria-describedby={bad("name") ? "pick-name-wrong" : undefined} className={`${FIELD} ${edge(bad("name"))}`} />
        {note("name")}
      </div>

      <fieldset data-field="kind">
        <legend className="mb-2 text-lg font-semibold text-navy-900">What is it?</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {KINDS.map((k) => (
            <label key={k.id} className={`flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 font-semibold focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-saffron-600 ${kind === k.id ? "border-navy-900 bg-navy-900 text-ivory" : `bg-white text-navy-900 ${edge(bad("kind"))}`}`}>
              <input type="radio" name="kind" checked={kind === k.id} onChange={() => setKind(k.id)} className="sr-only" />
              <Icon name={k.icon} /> {k.label}
            </label>
          ))}
        </div>
        {note("kind")}
      </fieldset>

      <div data-field="why">
        <label htmlFor="pick-why" className="mb-2 block text-lg font-semibold text-navy-900">What did you like about it?</label>
        <textarea id="pick-why" value={why} onChange={(e) => setWhy(e.target.value)} maxLength={400} rows={4} aria-invalid={bad("why")} aria-describedby={bad("why") ? "pick-why-wrong" : undefined} className={`${FIELD} py-3 ${edge(bad("why"))}`} />
        {note("why")}
      </div>

      <div>
        <label htmlFor="pick-price" className="mb-2 block text-lg font-semibold text-navy-900">What did you pay? <span className="text-base font-normal text-ink-soft">(or leave it empty)</span></label>
        <input id="pick-price" value={price} onChange={(e) => setPrice(e.target.value)} maxLength={40} placeholder="₹20 for a kulhad" autoComplete="off" className={`${FIELD} ${edge(false)}`} />
      </div>

      <fieldset>
        <legend className="mb-2 text-lg font-semibold text-navy-900">Does the season matter? <span className="text-base font-normal text-ink-soft">(tick any)</span></legend>
        <div className="grid gap-x-4 sm:grid-cols-2">
          {SEASONS.map((x) => <Tick key={x.id} on={seasons.includes(x.id)} set={(on) => setSeasons(on ? [...seasons, x.id] : seasons.filter((v) => v !== x.id))}>{x.label}</Tick>)}
        </div>
        {seasons.includes("festival") && <input aria-label="Which festival?" placeholder="Which festival?" value={festival} onChange={(e) => setFestival(e.target.value)} maxLength={40} className={`${FIELD} mt-2 ${edge(false)}`} />}
      </fieldset>

      <div data-field="spot">
        <p className="mb-2 text-lg font-semibold text-navy-900">Where is it?</p>
        <SpotPicker spot={spot} onChange={setSpot} wrong={bad("spot") ? wrong!.text : undefined} />
        <label htmlFor="pick-area" className="mb-2 mt-5 block font-semibold text-navy-900">Lane or landmark <span className="font-normal text-ink-soft">(if it helps)</span></label>
        <input id="pick-area" value={area} onChange={(e) => setArea(e.target.value)} maxLength={60} autoComplete="off" className={`${FIELD} ${edge(false)}`} />
      </div>

      <div>
        <label htmlFor="pick-by" className="mb-2 block text-lg font-semibold text-navy-900">Name to show <span className="text-base font-normal text-ink-soft">(or leave it empty)</span></label>
        <input id="pick-by" value={by} onChange={(e) => setBy(e.target.value)} maxLength={24} autoComplete="given-name" className={`${FIELD} ${edge(false)}`} />
      </div>

      <div className="flex flex-col gap-1">
        <div data-field="mine">
          <Tick on={mine} set={setMine}>I took these photos, and anyone clearly seen in them is happy to be shown.</Tick>
          {note("mine")}
        </div>
        <Tick on={own} set={setOwn}>I own this place or work there. We will say so on its page.</Tick>
      </div>

      {same && (
        <div role="alert" className="rounded-xl border-2 border-saffron-600 bg-white p-5">
          <p className="text-lg text-navy-900">Is it <Link href={same.href} target="_blank" className="font-semibold underline underline-offset-4">{same.name}</Link>? We may already have it.</p>
          <button type="button" onClick={() => void submit(true)} disabled={busy !== null} className="mt-3 min-h-12 rounded-xl border-2 border-navy-900 px-5 font-semibold text-navy-900 disabled:opacity-60">No, it&rsquo;s a different place</button>
        </div>
      )}
      {wrong && !wrong.field && <p role="alert" className="font-semibold text-red-700">{wrong.text}</p>}
      <div>
        <button type="submit" disabled={busy !== null} className="min-h-14 w-full rounded-xl bg-navy-900 px-6 text-xl font-semibold text-ivory disabled:opacity-60">
          {busy === "sending" ? "Sending…" : "Add this place"}
        </button>
        <p className="mt-3 text-sm text-ink-soft">
          Free, always. We remove hidden details, such as where a photo was taken, before it leaves your phone. By adding a place you agree to the <Link href="/terms" className="underline">Terms</Link>.
        </p>
      </div>
    </form>
  );
}

function PhotoSlot({ field, photo, busy, onChoose, title, hint, note, bad }: { field: "photo" | "photo2"; photo: Photo | null; busy: boolean; onChoose: (f: File | undefined, field: "photo" | "photo2") => Promise<void>; title: string; hint: string; note: React.ReactNode; bad: boolean }) {
  return (
    <div data-field={field}>
      <label className={`relative flex aspect-[4/3] w-full cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border-2 border-dashed bg-white text-center focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-saffron-600 ${bad ? "border-red-700" : "border-sandstone-300"}`}>
        <input type="file" accept="image/*" className="sr-only" aria-describedby={bad ? `pick-${field}-wrong` : undefined} onChange={(e) => { void onChoose(e.target.files?.[0], field); e.target.value = ""; }} />
        {photo ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.url} alt="Your photo" className="absolute inset-0 h-full w-full object-cover" />
            <span className="absolute bottom-3 right-3 rounded-lg bg-[#0f1730] px-4 py-2 font-semibold text-[#fff]">Change photo</span>
          </>
        ) : (
          <>
            <Icon name="download" rotate={180} className="h-9 w-9 text-saffron-600" />
            <span className="text-xl font-semibold text-navy-900">{busy ? "Getting it ready…" : title}</span>
            <span className="px-6 text-ink-soft">{hint}</span>
          </>
        )}
      </label>
      {note}
    </div>
  );
}

function Tick({ on, set, children }: { on: boolean; set: (on: boolean) => void; children: React.ReactNode }) {
  return (
    <label className="flex min-h-12 cursor-pointer items-start gap-3 py-2 text-lg leading-snug text-ink">
      <input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} className="mt-0.5 h-6 w-6 shrink-0 accent-[var(--color-navy-900)]" />
      <span>{children}</span>
    </label>
  );
}
