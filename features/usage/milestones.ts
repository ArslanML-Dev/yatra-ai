// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

export interface Counts { people: number; went: number; verified: Record<string, number>; vendorPaid: number; proPaid: number; loops: number }

const part = (n: number, of: number) => Math.min(1, n / of);
/** The five goals, in order. A goal with two parts is full only when both are. */
export function milestones(c: Counts): { title: string; now: string; percent: number }[] {
  const all = Object.values(c.verified).reduce((a, b) => a + b, 0);
  const [city, second] = Object.entries(c.verified).filter(([id]) => id !== "lucknow").sort((a, b) => b[1] - a[1])[0] ?? ["", 0];
  const goal = (title: string, now: string, ...parts: number[]) => ({ title, now, percent: Math.floor((parts.reduce((a, b) => a + b, 0) / parts.length) * 100) });
  return [
    goal("M1: 10 people use it, 3 say they went", `${c.people} of 10, ${c.went} of 3`, part(c.people, 10), part(c.went, 3)),
    goal("M2: 50 places verified by travellers", `${all} of 50`, part(all, 50)),
    goal("M3: 10 payments to businesses, 5 paid trips", `${c.vendorPaid} of 10, ${c.proPaid} of 5`, part(c.vendorPaid, 10), part(c.proPaid, 5)),
    goal("M4: 5 businesses paid here and recommended by travellers", `${c.loops} of 5`, part(c.loops, 5)),
    goal("M5: 50 verified places in a second city", city ? `${second} of 50, in ${city}` : "Not started", part(second, 50)),
  ];
}
