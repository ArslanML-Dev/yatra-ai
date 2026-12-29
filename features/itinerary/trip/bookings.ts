// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { createLocalStore } from "@/lib/utils/local-store";

export const BOOKING_KINDS = ["train", "flight", "bus", "hotel", "other"] as const;
export type BookingKind = (typeof BOOKING_KINDS)[number];

export interface BookingDraft {
  kind: BookingKind;
  /** Train number, flight number, hotel or bus company. */
  name: string;
  /** PNR or booking number. */
  code: string;
  /** "LKO to NDLS" */
  route: string;
  /** YYYY-MM-DD, or "" */
  date: string;
  /** 24-hour HH:MM, or "" */
  time: string;
  /** Coach and berth, or seat. */
  seat: string;
}

export interface Booking extends BookingDraft {
  id: string;
  tripId: string;
}

export const EMPTY_BOOKING: BookingDraft = { kind: "train", name: "", code: "", route: "", date: "", time: "", seat: "" };

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MONTH = "(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*";
const DATE = new RegExp(
  [
    "\\b(\\d{4})-(\\d{2})-(\\d{2})\\b",
    "\\b(\\d{1,2})[-/.](\\d{1,2})[-/.](\\d{4}|\\d{2})\\b",
    `\\b(\\d{1,2})(?:st|nd|rd|th)?[-\\s]*${MONTH}\\b\\.?(?:[-,\\s']*(\\d{4}|\\d{2})\\b(?!:))?`,
    `\\b${MONTH}\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?:,?\\s*(\\d{4})\\b)?`,
  ].join("|"),
  "gi",
);

/** A real calendar date as YYYY-MM-DD, or "". Without a year it is the next such day from `today`. */
function isoDate(year: string | undefined, month: number, day: number, today: string): string {
  const build = (y: number) => {
    const d = new Date(Date.UTC(y, month - 1, day));
    return d.getUTCMonth() === month - 1 && d.getUTCDate() === day ? d.toISOString().slice(0, 10) : "";
  };
  if (year) return build(year.length === 2 ? 2000 + Number(year) : Number(year));
  const thisYear = build(Number(today.slice(0, 4)));
  return thisYear && thisYear < today ? build(Number(today.slice(0, 4)) + 1) : thisYear;
}

/** The day of travel: the date after a word such as DOJ or check-in, else the first date. Indian order, day first. */
function findDate(text: string, today: string): string {
  const found = [...text.matchAll(DATE)].flatMap((m) => {
    const month = (name: string) => MONTHS.indexOf(name.toLowerCase().slice(0, 3)) + 1;
    const iso = m[1] ? isoDate(m[1], Number(m[2]), Number(m[3]), today)
      : m[4] ? isoDate(m[6], Number(m[5]), Number(m[4]), today)
      : m[7] ? isoDate(m[9], month(m[8]), Number(m[7]), today)
      : isoDate(m[12], month(m[10]), Number(m[11]), today);
    return iso ? [{ iso, travel: /(doj|journey|travel|depart\w*|dep|check[- ]?in)\W*(?:date|on)?\W*$/i.test(text.slice(Math.max(0, m.index - 24), m.index)) }] : [];
  });
  return (found.find((f) => f.travel) ?? found[0])?.iso ?? "";
}

function findTime(text: string): string {
  const time = "([01]?\\d|2[0-3]):([0-5]\\d)(?::[0-5]\\d)?\\s*([ap]\\.?m)?";
  const m = new RegExp(`(?:dep\\w*|dp|leaves|check[- ]?in)\\b[^\\n:]{0,24}?:?\\s*${time}`, "i").exec(text) ?? new RegExp(`\\b${time}`, "i").exec(text);
  if (!m) return "";
  const half = m[3]?.[0].toLowerCase();
  const hour = half ? (Number(m[1]) % 12) + (half === "p" ? 12 : 0) : Number(m[1]);
  return `${String(hour).padStart(2, "0")}:${m[2]}`;
}

const clean = (text: string | null | undefined, max = 60) => (text ?? "").replace(/\s+/g, " ").trim().slice(0, max);

/**
 * Reads a booking message: IRCTC, airline, bus or hotel. It runs on the phone
 * and only fills a form the traveller checks, so a field it can't find stays
 * empty instead of being guessed.
 */
export function readBooking(text: string, today: string): BookingDraft {
  const t = text.slice(0, 5000);
  const train = /\b(?:trn|train)\b(?:\s*(?:no|number))?[^\d\n]{0,40}(\d{5})\b/i.exec(t)?.[1];
  const railPnr = /\bpnr\b\D{0,12}(\d{10})\b/i.exec(t)?.[1];
  const flight = /\b(6E|AI|IX|QP|SG|S5|9I|EK|EY|QR|SV|FZ|G9|WY|UK)[\s-]?(\d{2,4})\b/.exec(t);
  const flightWords = /\b(flight|airlines?|indigo|air india|akasa|spicejet|boarding pass)\b/i.test(t);
  const kind: BookingKind =
    train || (railPnr && !flightWords) ? "train"
    : /\b(bus|redbus|upsrtc)\b/i.test(t) ? "bus"
    : flightWords ? "flight"
    : /\b(hotel|check[- ]?in|check[- ]?out|room|oyo|guest house|homestay)\b/i.test(t) ? "hotel"
    : "other";

  const code = railPnr ?? /\b(?:pnr|booking (?:id|no|number|reference|ref|code)|confirmation (?:no|number|code)|ticket no)\b[\s.:#-]*(?:is\s+)?([A-Z0-9][A-Z0-9-]{4,19})\b/i.exec(t)?.[1];
  const legs = /\b([A-Z]{2,5})\s*(?:-|–|→|to)\s*([A-Z]{2,5})\b/.exec(kind === "train" || kind === "flight" ? t : "");
  const hotel = /\b((?:[Hh]otel|OYO)(?:\s+[A-Z][\w'&]*){1,4})/.exec(t)?.[1] ?? /\b((?:[A-Z][\w'&]*\s+){1,3}(?:Hotel|Inn|Residency|Palace|Guest House))\b/.exec(t)?.[1];
  const seat = kind === "train" ? /\b([A-Z]{1,2}\d{1,2})[\s,/-]+(\d{1,2})\b(?![-/:.]\d)/.exec(t.replace(/\b(?:pnr|trn|doj)\b/gi, " "))
    : /\bseat\b(?:\s*(?:no|number))?[\s.:-]*(\d{1,2}[A-Z]|[A-Z]?\d{1,2})\b/i.exec(t);

  return {
    kind,
    name: clean(kind === "train" ? train : kind === "flight" ? flight && `${flight[1]} ${flight[2]}` : kind === "hotel" ? hotel : undefined),
    code: clean(code, 24).toUpperCase(),
    route: legs ? `${legs[1]} to ${legs[2]}` : "",
    date: findDate(t, today),
    time: findTime(t),
    seat: seat ? clean(seat.slice(1).filter(Boolean).join(" "), 12) : "",
  };
}

const text = (v: unknown, max = 60) => (typeof v === "string" ? v.slice(0, max) : "");

function parseBookings(raw: unknown): Booking[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((b: Partial<Booking> | null) =>
    b && typeof b.id === "string" && typeof b.tripId === "string" && BOOKING_KINDS.includes(b.kind as BookingKind)
      ? [{ id: b.id, tripId: b.tripId, kind: b.kind as BookingKind, name: text(b.name), code: text(b.code, 24), route: text(b.route), date: text(b.date, 10), time: text(b.time, 5), seat: text(b.seat, 12) }]
      : [],
  );
}

/** Bookings of every trip, on this device only: never sent to us, signed in or not. */
export const BOOKINGS_KEY = "yatra-ai:bookings:v1";
const NONE: Booking[] = [];
export const bookingsStore = createLocalStore<Booking[]>(BOOKINGS_KEY, parseBookings, NONE);

/** One trip's bookings, soonest first; the undated ones last. */
export function tripBookings(all: Booking[], tripId: string | undefined): Booking[] {
  const at = (b: Booking) => `${b.date || "9999"}T${b.time || "99"}`;
  return all.filter((b) => b.tripId === tripId).sort((a, b) => at(a).localeCompare(at(b)));
}
