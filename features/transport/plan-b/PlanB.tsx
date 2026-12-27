"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { FLIGHT_RULES_URL, flightHelp, RULES_CHECKED_ON, TRAIN_RULES_URL, trainHelp, type FlightLength, type FlightTrouble, type Help, type TrainTrouble } from "./rights";

const link = "inline-flex min-h-11 items-center font-semibold text-saffron-600 underline underline-offset-4";
const field = "mt-1 block min-h-12 w-full rounded-lg border-2 border-navy-900 bg-ivory px-3 text-lg text-ink outline-none focus:border-saffron-600";

function Choice<T extends string>({ label, value, options, onPick }: { label: string; value: T; options: [T, string][]; onPick: (v: T) => void }) {
  return (
    <label className="min-w-0 flex-1 basis-60 font-semibold text-navy-900">
      {label}
      <select value={value} onChange={(e) => onPick(e.target.value as T)} className={field}>
        {options.map(([v, text]) => (
          <option key={v} value={v}>{text}</option>
        ))}
      </select>
    </label>
  );
}

function Answer({ help, children }: { help: Help; children: ReactNode }) {
  return (
    <>
      <div role="status" className="mt-5 border-t-2 border-sandstone-200 pt-5">
        <p className="max-w-2xl text-lg font-semibold text-navy-900">{help.first}</p>
        <ul className="mt-3 flex max-w-2xl list-disc flex-col gap-2 pl-5 text-ink">
          {help.owed.map((o) => (
            <li key={o}>{o}</li>
          ))}
        </ul>
      </div>
      {children}
    </>
  );
}

const Rules = ({ url, name, children }: { url: string; name: string; children: ReactNode }) => (
  <p className="mt-2 max-w-2xl text-sm text-ink-soft">
    {children} Checked {RULES_CHECKED_ON}. <a href={url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{name} ↗</a>
  </p>
);

/** Late or cancelled train: the refund, its deadline, and other ways to go. */
export function TrainPlanB() {
  const [trouble, setTrouble] = useState<TrainTrouble>("late");
  return (
    <section aria-labelledby="plan-b" className="mt-14">
      <h2 id="plan-b" className="text-h3 text-navy-900">Train late or cancelled?</h2>
      <p className="mt-1 max-w-2xl text-ink-soft">What to do now, and how to get your money back.</p>
      <div className="mt-3 rounded-xl bg-white p-5">
        <Choice
          label="What happened?"
          value={trouble}
          onPick={setTrouble}
          options={[["late", "It's more than 3 hours late"], ["cancelled", "The railway cancelled it"], ["connection", "I missed my next train"]]}
        />
        <Answer help={trainHelp(trouble)}>
          <ul className="mt-4 flex flex-wrap gap-x-6">
            <li><a href="https://www.irctc.co.in/" target="_blank" rel="noopener noreferrer" className={link}>Open IRCTC ↗</a></li>
            <li><a href="tel:139" className={link}>Call railway help, 139</a></li>
            <li><Link href="/flights#direct" className={link}>See direct flights</Link></li>
            <li><Link href="/hotels" className={link}>Find a hotel for tonight</Link></li>
          </ul>
          <Rules url={TRAIN_RULES_URL} name="IRCTC refund rules">The railway changed some refund rules in 2026, so confirm on IRCTC or 139.</Rules>
        </Answer>
      </div>
    </section>
  );
}

/** Cancelled, delayed or overbooked flight: what the airline must give. */
export function FlightPlanB() {
  const [trouble, setTrouble] = useState<FlightTrouble>("cancelled");
  const [length, setLength] = useState<FlightLength>("2");
  const [told, setTold] = useState<"late" | "early">("late");
  return (
    <div className="mt-3 rounded-xl bg-white p-5">
      <div className="flex flex-wrap gap-4">
        <Choice
          label="What happened?"
          value={trouble}
          onPick={setTrouble}
          options={[["cancelled", "My flight was cancelled"], ["delayed", "My flight is delayed"], ["denied", "They won't let me board"]]}
        />
        {trouble !== "denied" && (
          <Choice
            label="How long is the flight?"
            value={length}
            onPick={setLength}
            options={[["1", "Up to 1 hour"], ["2", "1 to 2 hours"], ["2.5", "2 to 2½ hours"], ["5", "2½ to 5 hours"], ["long", "Over 5 hours"]]}
          />
        )}
        {trouble === "cancelled" && (
          <Choice label="When were you told?" value={told} onPick={setTold} options={[["late", "Less than 24 hours before"], ["early", "24 hours before, or earlier"]]} />
        )}
      </div>
      <Answer help={flightHelp(trouble, length, told === "early")}>
        <p className="mt-3 max-w-2xl text-ink-soft">
          For causes outside the airline&rsquo;s control, such as fog, storms or air traffic control, it doesn&rsquo;t owe the extra money, meals or hotel. Foreign airlines may follow their own country&rsquo;s rules.
        </p>
        <ul className="mt-3 flex flex-wrap gap-x-6">
          <li><a href="https://airsewa.gov.in/" target="_blank" rel="noopener noreferrer" className={link}>Airline refuses? Complain on AirSewa ↗</a></li>
          <li><Link href="/trains" className={link}>Look for a train</Link></li>
          <li><Link href="/hotels" className={link}>Find a hotel for tonight</Link></li>
        </ul>
        <Rules url={FLIGHT_RULES_URL} name="DGCA passenger rules">These are the aviation regulator&rsquo;s rules for flights in India.</Rules>
      </Answer>
    </div>
  );
}
