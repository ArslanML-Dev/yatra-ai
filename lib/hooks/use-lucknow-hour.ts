"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { useSyncExternalStore } from "react";

const EVENING = 17;
const hourInLucknow = () => Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Asia/Kolkata" }).format(new Date()));
/** Checks again every minute, so a tab left open moves on with the day. */
const everyMinute = (changed: () => void) => {
  const timer = setInterval(changed, 60_000);
  return () => clearInterval(timer);
};

/** The hour in Lucknow now, 0 to 23. The server, which can't know when the page is read, says evening. */
export function useLucknowHour(): number {
  return useSyncExternalStore(everyMinute, hourInLucknow, () => EVENING);
}
