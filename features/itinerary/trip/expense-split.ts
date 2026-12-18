// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

/**
 * Group trip money: who paid what, who owes whom, and the fewest UPI
 * transfers that settle it. Pure functions, no network, amounts in
 * whole paise internally so ₹100 split three ways never drifts.
 */

export interface Expense {
  id: string;
  label: string;
  /** Rupees, as typed. */
  amount: number;
  paidBy: string;
  /** Who shares this cost. Empty means everyone. */
  splitAmong: string[];
}

export interface Transfer {
  from: string;
  to: string;
  /** Rupees, two decimals at most. */
  amount: number;
}

export const MAX_MEMBERS = 20;
export const MAX_EXPENSES = 200;
export const MAX_AMOUNT = 10_000_000;

const toPaise = (rupees: number) => Math.round(rupees * 100);
const toRupees = (paise: number) => paise / 100;

/** Net balance per member in paise: positive = should get money back. */
export function balancesInPaise(members: string[], expenses: Expense[]): Map<string, number> {
  const balance = new Map(members.map((m) => [m, 0]));
  for (const e of expenses) {
    if (!balance.has(e.paidBy) || !(e.amount > 0)) continue;
    const sharers = (e.splitAmong.length ? e.splitAmong : members).filter((m) => balance.has(m));
    if (sharers.length === 0) continue;
    const total = toPaise(e.amount);
    const base = Math.floor(total / sharers.length);
    let leftover = total - base * sharers.length;
    balance.set(e.paidBy, balance.get(e.paidBy)! + total);
    for (const m of sharers) {
      // The first few sharers absorb the odd paise, so shares always sum to the total.
      const share = base + (leftover > 0 ? 1 : 0);
      if (leftover > 0) leftover--;
      balance.set(m, balance.get(m)! - share);
    }
  }
  return balance;
}

/**
 * Greedy settle-up: repeatedly pay the biggest debtor's money to the
 * biggest creditor. Gives at most n-1 transfers for n people, which is
 * what people expect from Splitwise-style apps.
 */
export function settleUp(members: string[], expenses: Expense[]): Transfer[] {
  const balance = balancesInPaise(members, expenses);
  const creditors = [...balance].filter(([, v]) => v > 0).map(([name, v]) => ({ name, v }));
  const debtors = [...balance].filter(([, v]) => v < 0).map(([name, v]) => ({ name, v: -v }));
  const transfers: Transfer[] = [];
  while (creditors.length && debtors.length) {
    creditors.sort((a, b) => b.v - a.v);
    debtors.sort((a, b) => b.v - a.v);
    const c = creditors[0];
    const d = debtors[0];
    const pay = Math.min(c.v, d.v);
    transfers.push({ from: d.name, to: c.name, amount: toRupees(pay) });
    c.v -= pay;
    d.v -= pay;
    if (c.v === 0) creditors.shift();
    if (d.v === 0) debtors.shift();
  }
  return transfers;
}

/** Total spent on the trip, in rupees. */
export function totalSpent(expenses: Expense[]): number {
  return toRupees(expenses.reduce((sum, e) => sum + (e.amount > 0 ? toPaise(e.amount) : 0), 0));
}

const UPI_ID = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z][a-zA-Z0-9]{1,64}$/;

/** True for something shaped like a UPI ID (name@bank). */
export function isUpiId(value: string): boolean {
  return UPI_ID.test(value.trim());
}

/**
 * A `upi://pay` deep link (NPCI linking spec): opens GPay, PhonePe,
 * Paytm or BHIM on the phone with payee and amount filled in. The
 * payer still confirms in their own app; nothing is paid from here.
 */
export function upiPayLink(upiId: string, payeeName: string, amount: number, note: string): string | null {
  if (!isUpiId(upiId) || !(amount > 0)) return null;
  const params = new URLSearchParams({
    pa: upiId.trim(),
    pn: payeeName.slice(0, 50),
    am: amount.toFixed(2),
    cu: "INR",
    tn: note.slice(0, 50),
  });
  return `upi://pay?${params.toString()}`;
}

/** Plain-text summary to paste into the group chat. */
export function settlementText(transfers: Transfer[], total: number): string {
  if (transfers.length === 0) return `Trip total ₹${total.toFixed(0)}. Everyone is settled up.`;
  const lines = transfers.map((t) => `• ${t.from} pays ${t.to} ₹${t.amount.toFixed(2)}`);
  return [`Trip total ₹${total.toFixed(0)}. To settle up:`, ...lines].join("\n");
}
