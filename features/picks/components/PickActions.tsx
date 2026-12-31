"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { toast } from "@/components/ui/Toasts";
import { REASONS, type Pick, type PickReview, type PickWithReviews } from "../lib/pick";
import { askToSignIn, reloadMine, send, useAccount, useMyPicks } from "../lib/use-picks";

const day = (on: string) => new Date(`${on}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** How far a new pick is from the main listings, in words. */
function Progress({ pick }: { pick: Pick }) {
  if (pick.listed) return <p className="text-lg text-ink">Verified by travellers: {pick.counted.likes} likes that count, so it is in the main listings.</p>;
  const { counted, bar } = pick;
  return (
    <p className="text-lg text-ink">
      New from travellers. It is verified at {bar.likes} likes. So far {Math.min(counted.likes, bar.likes)} count.
    </p>
  );
}

/** Like, review and report: everything on a pick's page that needs the traveller. */
export function PickActions({ pick }: { pick: PickWithReviews }) {
  const router = useRouter();
  const account = useAccount();
  const mine = useMyPicks();
  const [now, setNow] = useState<{ pick: Pick; liked: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const shown = now?.pick ?? pick;
  const liked = now?.liked ?? mine?.liked.includes(pick.id) ?? false;
  const isMine = mine?.added.some((p) => p.id === pick.id) ?? false;
  const downed = mine?.downs?.includes(pick.id) ?? false;
  const written = mine?.reviews.find((r) => r.pick === pick.id);

  async function like() {
    if (!account) return askToSignIn("Sign in to like this place. One like each.");
    if (busy) return;
    const before = { pick: shown, liked };
    setBusy(true);
    setNow({ pick: { ...shown, likes: shown.likes + (liked ? -1 : 1) }, liked: !liked });
    const res = await send({ action: "like", id: pick.id, on: !liked });
    setBusy(false);
    if (res.ok) setNow({ pick: { ...shown, ...(res.body as Partial<Pick>) }, liked: !liked });
    else {
      setNow(before);
      toast(res.error, { bad: true });
    }
  }

  async function down() {
    if (!account) return askToSignIn("Sign in to say this place isn't worth it.");
    const res = await send({ action: "down", id: pick.id, on: !downed });
    if (!res.ok) return toast(res.error, { bad: true });
    await reloadMine();
    setNow({ pick: { ...shown, ...(res.body as Partial<Pick>) }, liked: false });
    toast(downed ? "Taken back" : "Noted. Three of these take a place off show until we look at it.");
  }

  return (
    <>
      <div className="mt-6 flex flex-col gap-4">
        <Progress pick={shown} />
        {isMine ? (
          <p className="text-lg text-ink-soft">You added this. {shown.likes} {shown.likes === 1 ? "like" : "likes"} so far.</p>
        ) : (
          <button type="button" onClick={() => void like()} aria-pressed={liked} className={`flex min-h-14 w-full items-center justify-center gap-3 rounded-xl border-2 px-6 text-xl font-semibold sm:w-auto sm:self-start ${liked ? "border-gulabi-500 bg-gulabi-100 text-navy-900" : "border-navy-900 text-navy-900"}`}>
            <span className="heart relative text-gulabi-500" data-full={liked || undefined}>
              <Icon name="heart" className="h-6 w-6" />
              <span aria-hidden="true" className="heart-fill absolute inset-0"><Icon name="heart" filled className="h-6 w-6" /></span>
            </span>
            {liked ? "Liked" : "I like this place"} <span className="tabular-nums">{shown.likes}</span>
          </button>
        )}
        {!isMine && (
          <button type="button" onClick={() => void down()} aria-pressed={downed} className="min-h-11 self-start font-semibold text-ink-soft underline underline-offset-4">
            {downed ? "You said it isn't worth it. Take that back" : "Not worth it"}
          </button>
        )}
      </div>

      <section aria-labelledby="pick-reviews" className="mt-12">
        <h2 id="pick-reviews" className="text-3xl text-navy-900">What travellers say</h2>
        {pick.said.length === 0 && <p className="mt-2 text-lg text-ink-soft">No reviews yet.{isMine ? "" : " Been there? Write the first one."}</p>}
        {!isMine && (
          <ReviewForm key={written?.id ?? "new"} id={pick.id} written={written} signedIn={account !== null} onSaved={async () => {
            await reloadMine();
            router.refresh();
          }} />
        )}
        <ul className="mt-6 divide-y divide-sandstone-300">
          {pick.said.map((r) => <Review key={r.id} pick={pick.id} review={r} mine={r.id === written?.id} />)}
        </ul>
      </section>
      {!isMine && <div className="mt-10 border-t border-sandstone-300 pt-3"><Report pick={pick.id} what="this place" /></div>}
    </>
  );
}

function Stars({ n }: { n: number }) {
  return (
    <span role="img" aria-label={`${n} out of 5 stars`} className="flex gap-0.5 text-saffron-600">
      {[1, 2, 3, 4, 5].map((i) => <Icon key={i} name="star" filled={i <= n} className="h-5 w-5" />)}
    </span>
  );
}

function Review({ pick, review, mine }: { pick: string; review: PickReview; mine: boolean }) {
  return (
    <li className="py-5">
      <Stars n={review.stars} />
      <p className="mt-2 break-words text-lg leading-snug text-ink">{review.words}</p>
      <p className="mt-1 text-ink-soft">{mine ? "You" : review.by || "A traveller"}, {day(review.on)}</p>
      {!mine && <Report pick={pick} review={review.id} what="this review" />}
    </li>
  );
}

function ReviewForm({ id, written, signedIn, onSaved }: { id: string; written?: { stars: number; words: string; hidden: boolean }; signedIn: boolean; onSaved: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [stars, setStars] = useState(written?.stars ?? 0);
  const [words, setWords] = useState(written?.words ?? "");
  const [by, setBy] = useState("");
  const [wrong, setWrong] = useState("");
  const [busy, setBusy] = useState(false);

  if (written?.hidden) return <p className="mt-3 text-ink-soft">Your review was reported and is hidden while we check it.</p>;
  if (!open) {
    return (
      <button type="button" onClick={() => (signedIn ? setOpen(true) : askToSignIn("Sign in to write a review."))} className="mt-4 min-h-12 rounded-xl border-2 border-navy-900 px-5 text-lg font-semibold text-navy-900">
        {written ? "Change your review" : "Write a review"}
      </button>
    );
  }

  async function save(body: { stars: number | null; words: string }) {
    setBusy(true);
    const res = await send({ action: "review", id, by, ...body });
    if (res.ok) {
      await onSaved();
      setOpen(false);
      toast(body.stars === null ? "Your review is deleted" : "Your review is up");
    } else setWrong(res.error);
    setBusy(false);
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!stars) return setWrong("Choose how many stars.");
        if (words.trim().length < 10) return setWrong("Write a few words about your visit.");
        setWrong("");
        void save({ stars, words });
      }}
      className="mt-4 flex flex-col gap-4 rounded-xl border border-sandstone-300 bg-white p-5"
    >
      <fieldset>
        <legend className="font-semibold text-navy-900">How was it?</legend>
        <div className="mt-1 flex text-saffron-600">
          {[1, 2, 3, 4, 5].map((i) => (
            <label key={i} className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-lg focus-within:outline-2 focus-within:outline-saffron-600">
              <input type="radio" name="stars" checked={stars === i} onChange={() => setStars(i)} className="sr-only" aria-label={`${i} ${i === 1 ? "star" : "stars"}`} />
              <Icon name="star" filled={i <= stars} className="h-8 w-8" />
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor="review-words" className="mb-1 block font-semibold text-navy-900">Your visit in a few words</label>
        <textarea id="review-words" value={words} onChange={(e) => setWords(e.target.value)} maxLength={400} rows={3} className="w-full rounded-xl border border-sandstone-300 bg-ivory px-4 py-3 text-ink" />
      </div>
      <div>
        <label htmlFor="review-by" className="mb-1 block font-semibold text-navy-900">Name to show <span className="font-normal text-ink-soft">(or leave it empty)</span></label>
        <input id="review-by" value={by} onChange={(e) => setBy(e.target.value)} maxLength={24} autoComplete="given-name" className="min-h-12 w-full rounded-xl border border-sandstone-300 bg-ivory px-4 text-ink" />
      </div>
      {wrong && <p role="alert" className="font-semibold text-red-700">{wrong}</p>}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={busy} className="min-h-12 rounded-xl bg-navy-900 px-6 text-lg font-semibold text-ivory disabled:opacity-60">{busy ? "Saving…" : "Post review"}</button>
        <button type="button" onClick={() => setOpen(false)} className="min-h-12 px-3 font-semibold text-ink-soft">Cancel</button>
        {written && <button type="button" disabled={busy} onClick={() => void save({ stars: null, words: "" })} className="min-h-12 px-3 font-semibold text-red-700">Delete my review</button>}
      </div>
    </form>
  );
}

function Report({ pick, review, what }: { pick: string; review?: string; what: string }) {
  const account = useAccount();
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);

  async function report(reason: string) {
    const res = await send({ action: "report", id: pick, review, reason });
    if (!res.ok) return toast(res.error, { bad: true });
    setSent(true);
  }

  if (sent) return <p role="status" className="py-3 text-ink-soft">Thank you. We will look at it.</p>;
  if (!open) {
    return (
      <button type="button" onClick={() => (account ? setOpen(true) : askToSignIn("Sign in to report a problem."))} className="inline-flex min-h-11 items-center text-ink-soft underline underline-offset-4">
        Report {what}
      </button>
    );
  }
  return (
    <fieldset className="py-2">
      <legend className="font-semibold text-navy-900">What is wrong with {what}?</legend>
      <ul className="mt-1">
        {REASONS.map((r) => (
          <li key={r.id}><button type="button" onClick={() => void report(r.id)} className="min-h-11 w-full text-left text-ink underline underline-offset-4">{r.label}</button></li>
        ))}
        <li><button type="button" onClick={() => setOpen(false)} className="min-h-11 text-ink-soft">Nothing, go back</button></li>
      </ul>
    </fieldset>
  );
}
