// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

"use client";

import { useEffect, useMemo, useState } from "react";
import {
  MAX_AMOUNT,
  MAX_EXPENSES,
  MAX_MEMBERS,
  isUpiId,
  settleUp,
  settlementText,
  totalSpent,
  upiPayLink,
  type Expense,
} from "@/features/itinerary/trip/expense-split";
import { formatRupees } from "@/lib/utils/format";

const STORE_KEY = "yatra-ai:expenses:v1";

interface Ledger {
  tripId: string;
  members: string[];
  /** name -> UPI ID, so "Pay with UPI" can fill in the payee. */
  upi: Record<string, string>;
  expenses: Expense[];
}

const emptyLedger = (tripId: string): Ledger => ({ tripId, members: ["Me"], upi: {}, expenses: [] });

/** Reads this trip's ledger from the phone; a different trip starts fresh. */
function loadLedger(tripId: string): Ledger {
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Ledger) : null;
    if (parsed?.tripId === tripId && Array.isArray(parsed.members) && Array.isArray(parsed.expenses)) return parsed;
  } catch {
    // storage off or old shape: start fresh
  }
  return emptyLedger(tripId);
}

const inputClass =
  "rounded-lg border border-sandstone-200 bg-white px-3 py-2 text-sm text-navy-900 placeholder:text-ink-soft/60 focus:border-saffron-600 focus:outline-none";

/** "Kharcha": log who paid for what during the trip and settle it over UPI. */
export function ExpenseSplitter({ tripId }: { tripId: string }) {
  const [ledger, setLedger] = useState<Ledger>(() => emptyLedger(tripId));
  const [hydrated, setHydrated] = useState(false);
  const [name, setName] = useState("");
  const [label, setLabel] = useState("");
  const [amount, setAmount] = useState("");
  const [paidBy, setPaidBy] = useState("Me");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLedger(loadLedger(tripId));
    setHydrated(true);
  }, [tripId]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify(ledger));
    } catch {
      // quota/private mode: the ledger lasts this session only
    }
  }, [ledger, hydrated]);

  const transfers = useMemo(() => settleUp(ledger.members, ledger.expenses), [ledger]);
  const total = totalSpent(ledger.expenses);
  const perHead = ledger.members.length ? total / ledger.members.length : 0;

  function addMember() {
    const n = name.trim().slice(0, 24);
    if (!n || ledger.members.includes(n) || ledger.members.length >= MAX_MEMBERS) return;
    setLedger({ ...ledger, members: [...ledger.members, n] });
    setName("");
  }

  function removeMember(m: string) {
    if (ledger.expenses.some((e) => e.paidBy === m || e.splitAmong.includes(m))) return;
    setLedger({ ...ledger, members: ledger.members.filter((x) => x !== m) });
    if (paidBy === m) setPaidBy(ledger.members[0]);
  }

  function addExpense(e: React.FormEvent) {
    e.preventDefault();
    const value = Number(amount);
    if (!(value > 0) || value > MAX_AMOUNT || ledger.expenses.length >= MAX_EXPENSES) return;
    const payer = ledger.members.includes(paidBy) ? paidBy : ledger.members[0];
    const expense: Expense = {
      id: `${Date.now()}-${ledger.expenses.length}`,
      label: label.trim().slice(0, 40) || "Expense",
      amount: Math.round(value * 100) / 100,
      paidBy: payer,
      splitAmong: [],
    };
    setLedger({ ...ledger, expenses: [expense, ...ledger.expenses] });
    setLabel("");
    setAmount("");
  }

  async function copySummary() {
    try {
      await navigator.clipboard.writeText(settlementText(transfers, total));
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // clipboard blocked: the WhatsApp link still works
    }
  }

  return (
    <section aria-labelledby="kharcha-title" className="rounded-2xl border border-sandstone-200/70 bg-white p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="kharcha-title" className="font-display text-lg text-navy-900">
          Split the kharcha
        </h2>
        <p className="text-xs text-ink-soft/70">Saved on this phone only. Nothing is uploaded.</p>
      </div>
      <p className="mt-1 text-sm text-ink-soft">
        Add who&apos;s on the trip, log what each person paid, and get the fewest UPI payments that settle it.
      </p>

      <div className="mt-4 flex flex-wrap gap-2" aria-label="People on this trip">
        {ledger.members.map((m) => (
          <span key={m} className="flex items-center gap-1 rounded-full bg-sandstone-100 px-3 py-1 text-xs text-navy-900">
            {m}
            {ledger.members.length > 1 && (
              <button
                type="button"
                onClick={() => removeMember(m)}
                aria-label={`Remove ${m}`}
                className="ml-1 text-ink-soft hover:text-navy-900"
              >
                ×
              </button>
            )}
          </span>
        ))}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addMember();
          }}
          className="flex gap-2"
        >
          <label htmlFor="kharcha-member" className="sr-only">
            Add a person
          </label>
          <input
            id="kharcha-member"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Add a friend"
            maxLength={24}
            className={`${inputClass} w-32 py-1 text-xs`}
          />
          <button type="submit" className="rounded-full border border-navy-900/20 px-3 py-1 text-xs font-medium text-navy-900 hover:bg-sandstone-100">
            Add
          </button>
        </form>
      </div>

      <form onSubmit={addExpense} className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-[1fr_7rem_8rem_auto]">
        <label className="sr-only" htmlFor="kharcha-label">What for</label>
        <input id="kharcha-label" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Tunday kebabs, auto..." maxLength={40} className={`${inputClass} col-span-2 sm:col-span-1`} />
        <label className="sr-only" htmlFor="kharcha-amount">Amount in rupees</label>
        <input id="kharcha-amount" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="₹" inputMode="decimal" type="number" min="1" max={MAX_AMOUNT} step="0.01" className={inputClass} />
        <label className="sr-only" htmlFor="kharcha-payer">Paid by</label>
        <select id="kharcha-payer" value={paidBy} onChange={(e) => setPaidBy(e.target.value)} className={inputClass}>
          {ledger.members.map((m) => (
            <option key={m} value={m}>
              {m} paid
            </option>
          ))}
        </select>
        <button type="submit" className="col-span-2 rounded-full bg-navy-900 px-4 py-2 text-sm font-medium text-ivory hover:bg-navy-800 sm:col-span-1">
          Log it
        </button>
      </form>

      {ledger.expenses.length > 0 && (
        <>
          <ul className="mt-4 flex max-h-48 flex-col gap-1.5 overflow-y-auto text-sm">
            {ledger.expenses.map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-2 text-ink-soft">
                <span>
                  {e.label} <span className="text-xs text-ink-soft/70">· {e.paidBy}</span>
                </span>
                <span className="flex items-center gap-2">
                  <span className="font-medium text-navy-900">{formatRupees(e.amount)}</span>
                  <button
                    type="button"
                    onClick={() => setLedger({ ...ledger, expenses: ledger.expenses.filter((x) => x.id !== e.id) })}
                    aria-label={`Delete ${e.label}`}
                    className="text-ink-soft/60 hover:text-navy-900"
                  >
                    ×
                  </button>
                </span>
              </li>
            ))}
          </ul>

          <p className="mt-4 font-display text-xl text-navy-900">
            {formatRupees(total)} <span className="text-sm font-normal text-ink-soft">spent · {formatRupees(Math.round(perHead))} each</span>
          </p>

          <div className="mt-3 rounded-xl bg-saffron-600/10 p-4 text-sm text-navy-900">
            {transfers.length === 0 ? (
              <p>Everyone is settled up.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {transfers.map((t) => {
                  const upiId = ledger.upi[t.to] ?? "";
                  const link = upiPayLink(upiId, t.to, t.amount, "Lucknow trip");
                  return (
                    <li key={`${t.from}-${t.to}`} className="flex flex-wrap items-center justify-between gap-2">
                      <span>
                        <b>{t.from}</b> pays <b>{t.to}</b> {formatRupees(t.amount)}
                      </span>
                      <span className="flex items-center gap-2">
                        <label className="sr-only" htmlFor={`upi-${t.to}`}>{`${t.to}'s UPI ID`}</label>
                        <input
                          id={`upi-${t.to}`}
                          value={upiId}
                          onChange={(e) => setLedger({ ...ledger, upi: { ...ledger.upi, [t.to]: e.target.value.slice(0, 80) } })}
                          placeholder={`${t.to}'s UPI ID`}
                          className={`${inputClass} w-40 py-1 text-xs ${upiId && !isUpiId(upiId) ? "border-red-400" : ""}`}
                        />
                        {link ? (
                          <a href={link} className="rounded-full bg-navy-900 px-3 py-1 text-xs font-medium text-ivory hover:bg-navy-800">
                            Pay with UPI
                          </a>
                        ) : null}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={copySummary} className="rounded-full border border-navy-900/20 px-3 py-1 text-xs font-medium hover:bg-white">
                {copied ? "Copied!" : "Copy summary"}
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(settlementText(transfers, total))}`}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border border-navy-900/20 px-3 py-1 text-xs font-medium hover:bg-white"
              >
                Send to the group on WhatsApp
              </a>
            </div>
            <p className="mt-2 text-xs text-ink-soft/80">
              &quot;Pay with UPI&quot; opens your UPI app with the amount filled in. You confirm the payment there; Yatra AI never touches money.
            </p>
          </div>
        </>
      )}
    </section>
  );
}
