// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

/**
 * Live running details from RailRadar (railradar.in), an independent service.
 * Every field is optional on purpose: what the source doesn't send is not
 * shown, and nothing here is filled in by us.
 */
export interface LiveStop {
  code: string;
  name: string;
  halt: boolean;
  platform: string | null;
  /** Clock times as "HH:MM". */
  arrival: string | null;
  departure: string | null;
  /** What happened, or what the source expects for stations still ahead. */
  liveArrival: string | null;
  liveDeparture: string | null;
  delay: number | null;
}

export interface LiveTrain {
  no: string;
  name: string;
  /** False when only the timetable is known, not where the train is. */
  tracked: boolean;
  status: string | null;
  delay: number | null;
  updatedAt: string | null;
  /** Where the train was last seen. */
  atCode: string | null;
  atName: string | null;
  notices: string[];
  stops: LiveStop[];
}

export type LiveAnswer =
  | { state: "live"; train: LiveTrain }
  /** "off": no key set up. "limit": this month's lookups are used up. */
  | { state: "off" | "limit" | "unknown" | "failed" };

type Json = Record<string, unknown>;
const obj = (v: unknown): Json => (v && typeof v === "object" && !Array.isArray(v) ? (v as Json) : {});
const text = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v.trim().slice(0, 200) : typeof v === "number" ? String(v) : null);
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);

/** "HH:MM" from "HH:MM", "HH:MM:SS" or an ISO time; ISO times are turned into Indian time. */
export function clock(v: unknown): string | null {
  const s = text(v);
  if (!s) return null;
  const plain = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(s);
  if (plain) return `${plain[1].padStart(2, "0")}:${plain[2]}`;
  const at = Date.parse(s);
  if (!/^\d{4}-\d{2}-\d{2}T/.test(s) || Number.isNaN(at)) return null;
  return new Date(at + 330 * 60_000).toISOString().slice(11, 16);
}

function notice(v: unknown): string | null {
  if (typeof v === "string") return text(v);
  const o = obj(v);
  return text(o.message) ?? text(o.description) ?? text(o.type) ?? text(o.primaryType);
}

export function parseLive(body: unknown): LiveTrain | null {
  const data = obj(obj(body).data);
  const rows = Array.isArray(data.route) ? data.route : [];
  const no = text(data.trainNumber);
  if (!no || rows.length === 0) return null;
  const here = obj(data.currentLocation);
  const exceptions = Array.isArray(data.exceptions) ? data.exceptions : [];
  return {
    no,
    name: text(data.trainName) ?? `Train ${no}`,
    tracked: data.isLive === true,
    status: text(data.status),
    delay: num(data.delayMinutes) ?? num(here.delayMinutes),
    updatedAt: text(data.lastUpdatedAt),
    atCode: text(here.stationCode),
    atName: text(here.stationName),
    notices: exceptions.map(notice).filter((n): n is string => n !== null),
    stops: rows.map(obj).flatMap((r) => {
      const code = text(r.stationCode);
      if (!code) return [];
      return [
        {
          code,
          name: text(r.stationName) ?? code,
          halt: r.isHalt !== false,
          platform: text(r.platform),
          arrival: clock(r.scheduledArrival),
          departure: clock(r.scheduledDeparture),
          liveArrival: clock(r.actualArrival),
          liveDeparture: clock(r.actualDeparture),
          delay: num(r.delayArrival) ?? num(r.delayDeparture) ?? num(r.delayMinutes),
        },
      ];
    }),
  };
}

export interface Coach {
  code: string;
  name: string | null;
}

/** Coaches in platform order, engine first, as the source lists them for that station. */
export function parseCoaches(body: unknown): Coach[] {
  const data = obj(obj(body).data);
  const rake = Array.isArray(data.rake) ? data.rake : Array.isArray(data.coaches) ? data.coaches : [];
  return rake
    .map(obj)
    .sort((a, b) => (num(a.position) ?? 0) - (num(b.position) ?? 0))
    .flatMap((c) => {
      const code = text(c.code);
      return code ? [{ code, name: text(c.className) ?? text(c.name) }] : [];
    });
}

export function delayText(min: number): string {
  if (min >= 60) return `${Math.floor(min / 60)} h ${min % 60} min late`;
  if (min > 0) return `${min} min late`;
  return min < 0 ? `${-min} min early` : "On time";
}
