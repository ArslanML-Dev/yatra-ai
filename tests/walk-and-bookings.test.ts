import assert from "node:assert/strict";
import { test } from "node:test";
import { arrivedAt, dayToWalk } from "@/features/itinerary/trip/walk";
import { readBooking, tripBookings, EMPTY_BOOKING } from "@/features/itinerary/trip/bookings";
import type { ItineraryDay } from "@/types/itinerary";

const TODAY = "2026-12-29";
const bara = { slotId: "bara", coordinates: { lat: 26.8692, lng: 80.9129 }, pending: true };
const rumi = { slotId: "rumi", coordinates: { lat: 26.8706, lng: 80.9123 }, pending: true };

test("a stop is reached only when it is the nearest one and close by", () => {
  assert.equal(arrivedAt([bara, rumi], bara.coordinates, 10), "bara");
  assert.equal(arrivedAt([{ ...bara, pending: false }, rumi], bara.coordinates, 10), null, "next door must wait for you to walk there");
  assert.equal(arrivedAt([{ ...bara, pending: false }, rumi], rumi.coordinates, 10), "rumi");
  assert.equal(arrivedAt([bara, rumi], { lat: 26.8467, lng: 80.9462 }, 10), null, "Hazratganj is not the imambara");
});

test("a rough position never says you have arrived", () => {
  assert.equal(arrivedAt([bara], bara.coordinates, 900), null);
  assert.equal(arrivedAt([], bara.coordinates, 5), null);
});

test("the walk opens on today's day, else the first with something left to see", () => {
  const day = (dayNumber: number, visited: boolean) => ({ dayNumber, clusterId: "c", slots: [{ id: `s${dayNumber}`, placeId: "p", timeOfDay: "morning", visited }] }) as ItineraryDay;
  const days = [day(1, true), day(2, false), day(3, false)];
  assert.equal(dayToWalk(days, "2026-12-27", TODAY), 3);
  assert.equal(dayToWalk(days, null, TODAY), 2);
  assert.equal(dayToWalk(days, "2027-03-01", TODAY), 2);
});

test("reads a train message", () => {
  const b = readBooking("PNR:2434567890,TRN:12004,DOJ:12-01-27,CC,LKO-NDLS,Dep:15:30,A KHAN,C1 45,Fare:1165.00", TODAY);
  assert.deepEqual(b, { kind: "train", name: "12004", code: "2434567890", route: "LKO to NDLS", date: "2027-01-12", time: "15:30", seat: "C1 45" });
});

test("reads a flight message, and the journey date before the booking date", () => {
  const b = readBooking("Booked on 20 Dec 2026. Your IndiGo flight 6E 2134 DEL-LKO departs 05 Jan 2027 at 6:40 PM. PNR: ABX9QZ. Seat 14C", TODAY);
  assert.equal(b.kind, "flight");
  assert.equal(b.name, "6E 2134");
  assert.equal(b.code, "ABX9QZ");
  assert.equal(b.route, "DEL to LKO");
  assert.equal(b.date, "2027-01-05");
  assert.equal(b.time, "18:40");
  assert.equal(b.seat, "14C");
});

test("reads a hotel message; a day without a year is the next one", () => {
  const b = readBooking("Your stay at Hotel Clarks Avadh is confirmed. Booking ID: BK-778210. Check-in: 3 Jan, 12:00 PM. Check-out: 5 Jan", TODAY);
  assert.equal(b.kind, "hotel");
  assert.equal(b.name, "Hotel Clarks Avadh");
  assert.equal(b.code, "BK-778210");
  assert.equal(b.date, "2027-01-03");
  assert.equal(b.time, "12:00");
});

test("what it can't find stays empty, and impossible dates are dropped", () => {
  assert.deepEqual(readBooking("See you soon!", TODAY), { ...EMPTY_BOOKING, kind: "other" });
  assert.equal(readBooking("Travel on 31-02-2027", TODAY).date, "");
});

test("bookings belong to their own trip, soonest first", () => {
  const b = (id: string, tripId: string, date: string) => ({ ...EMPTY_BOOKING, id, tripId, date });
  assert.deepEqual(tripBookings([b("c", "t", ""), b("b", "t", "2027-01-05"), b("x", "u", "2027-01-01"), b("a", "t", "2027-01-02")], "t").map((x) => x.id), ["a", "b", "c"]);
});
