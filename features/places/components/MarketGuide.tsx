"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { useId, useState } from "react";
import { CheatedHelp } from "@/components/layout/CheatedHelp";
import { ASK_HANDWORK, BARGAINING, findsAt, judgePrice, LUCKNOW_FINDS, MAKERS, MARKET_WARNINGS, WARNINGS_SOURCE, type Find } from "@/lib/data/lucknow-finds";

const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const sourceLink = "underline underline-offset-4";

/** What to buy in a market, a fair price for it, and what to watch out for. Without a market, everything. */
export function MarketGuide({ marketId }: { marketId?: string }) {
  const finds = marketId ? findsAt(marketId) : LUCKNOW_FINDS;
  if (finds.length === 0) return null;
  const priced = finds.filter((f) => f.price);
  const bargaining = marketId ? BARGAINING[marketId] : undefined;

  return (
    <div className="flex flex-col gap-6 text-base text-ink">
      <ul className="flex flex-col">
        {finds.map((f) => (
          <li key={f.id} className="border-b border-sandstone-300 py-4 first:pt-0">
            <p className="font-display text-xl leading-tight text-navy-900">
              {f.name} <span lang="hi" className="text-lg text-ink-soft">{f.hi}</span>
            </p>
            <p className="mt-1">{f.what}</p>
            {f.price && (
              <p className="mt-2">
                <strong className="text-navy-900">Typically {rupees(f.price.low)} to {rupees(f.price.high)}</strong> {f.price.unit}.
              </p>
            )}
            <p className="mt-2 text-ink-soft">{f.lookFor}</p>
            <a href={f.source.url} target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-11 items-center text-sm text-ink-soft ${sourceLink}`}>
              Source: {f.source.name}
            </a>
          </li>
        ))}
      </ul>

      {priced.length > 0 && <PriceCheck finds={priced} />}

      {finds.some((f) => f.id === MAKERS.findId) && (
        <div>
          <h3 className="font-display text-xl text-navy-900">Buy from the women who stitch it</h3>
          <p className="mt-2">{MAKERS.about}</p>
          <p className="mt-1">{MAKERS.where} <a href={`tel:${MAKERS.phone}`} className={`inline-flex min-h-11 items-center font-semibold text-saffron-600 ${sourceLink}`}>Call {MAKERS.phoneLabel}</a></p>
          <p className="text-ink-soft">{MAKERS.caution}</p>
          <a href={MAKERS.source.url} target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-11 items-center text-sm text-ink-soft ${sourceLink}`}>
            Source: {MAKERS.source.name}
          </a>
        </div>
      )}

      <div>
        <h3 className="font-display text-xl text-navy-900">Watch out for</h3>
        <ul className="mt-2 flex list-disc flex-col gap-2 pl-5">
          {MARKET_WARNINGS.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
        <a href={WARNINGS_SOURCE.url} target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-11 items-center text-sm text-ink-soft ${sourceLink}`}>
          Source: {WARNINGS_SOURCE.name}
        </a>
        {bargaining && <p className="mt-1">{bargaining}</p>}
        <p className="mt-3">
          Ask the shopkeeper: <span lang="hi" className="font-semibold text-navy-900">{ASK_HANDWORK.hi}</span>
          <span className="block text-ink-soft">“{ASK_HANDWORK.say}” means “{ASK_HANDWORK.en}”</span>
        </p>
      </div>

      <CheatedHelp keep="Keep the bill, the shop's name and a photo of what you bought. Ask the shop for a refund first." />
    </div>
  );
}

/** Type what the shopkeeper asked for, and see where it sits. */
function PriceCheck({ finds }: { finds: Find[] }) {
  const id = useId();
  const [findId, setFindId] = useState("");
  const [asked, setAsked] = useState("");
  const find = finds.find((f) => f.id === findId);
  const verdict = find ? judgePrice(find, Number(asked)) : null;
  const field = "min-h-12 w-full rounded-lg border border-sandstone-300 bg-ivory px-3 text-base text-ink";

  return (
    <div>
      <h3 className="font-display text-xl text-navy-900">Is this price fair?</h3>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label htmlFor={`${id}-what`} className="flex flex-col gap-1 font-semibold">
          What is it?
          <select id={`${id}-what`} value={findId} onChange={(e) => setFindId(e.target.value)} className={field}>
            <option value="">Choose one</option>
            {finds.map((f) => (
              <option key={f.id} value={f.id}>{f.name}</option>
            ))}
          </select>
        </label>
        <label htmlFor={`${id}-asked`} className="flex flex-col gap-1 font-semibold">
          They asked for (₹)
          <input id={`${id}-asked`} value={asked} onChange={(e) => setAsked(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" placeholder="e.g. 900" className={field} />
        </label>
      </div>
      <p role="status" className="mt-3 min-h-6">
        {find?.price && verdict && (
          <>
            <strong className="text-navy-900">
              {verdict === "typical" ? "Within the usual range." : verdict === "below" ? "Lower than usual." : "Higher than usual."}
            </strong>{" "}
            {verdict === "typical" ? find.lookFor : find.price[verdict]}
          </>
        )}
      </p>
      <p className="text-sm text-ink-soft">Typical prices from the shopping guides linked above, not official rates.</p>
    </div>
  );
}
