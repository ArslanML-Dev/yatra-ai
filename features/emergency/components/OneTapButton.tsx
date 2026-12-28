"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { isAndroidAgent, isPhoneAgent } from "@/lib/utils/device";
import { smsLink, type TrustedContact } from "../lib/emergency-storage";
import { appVersionStore, digest, NO_TIME, oneTapStore, setupIntent, sosIntent } from "../lib/one-tap";
import type { Situation } from "../lib/situations";

const never = () => () => {};

export type OneTapMode = "app" | "app-off" | "phone" | "computer";

/** What one tap can do on this device: text by itself, or only open the message app. */
export function useOneTap(contacts: TrustedContact[]): OneTapMode {
  const version = useSyncExternalStore(appVersionStore.subscribe, appVersionStore.get, appVersionStore.getServer);
  const given = useSyncExternalStore(oneTapStore.subscribe, oneTapStore.get, oneTapStore.getServer);
  const android = useSyncExternalStore(never, () => isAndroidAgent(navigator.userAgent), () => false);
  const phone = useSyncExternalStore(never, () => isPhoneAgent(navigator.userAgent), () => false);
  if (android && version >= 2) return contacts.length > 0 && given === digest(contacts) ? "app" : "app-off";
  return phone ? "phone" : "computer";
}

/** Where the big button goes: the app's countdown, or a text addressed to everyone. */
export function oneTapHref(mode: OneTapMode, contacts: TrustedContact[], situation: Situation, text: string): string {
  return mode === "app" ? sosIntent(situation, window.location.origin) : smsLink(contacts.map((c) => c.phone), text);
}

const names = (contacts: TrustedContact[]) =>
  contacts.length > 2 ? `all ${contacts.length} people` : contacts.map((c) => c.name).join(" and ");

/** The first thing on the SOS page: no questions, one press. */
export function OneTapButton({ contacts, sender, mode, text, located, onPress }: {
  contacts: TrustedContact[];
  sender: string;
  mode: OneTapMode;
  /** The text to send, with the location when we have one. */
  text: string;
  located: boolean;
  onPress: () => void;
}) {
  const everyone = names(contacts);
  const android = useSyncExternalStore(never, () => isAndroidAgent(navigator.userAgent), () => false);
  return (
    <section aria-labelledby="one-tap" className="rounded-2xl bg-red-600 p-5 text-white">
      <h2 id="one-tap" className="font-display text-h4">In danger right now?</h2>
      {contacts.length === 0 ? (
        <>
          <p className="mt-2">Add the people who should get your SOS. Do it now, so one tap is enough later.</p>
          <a href="#sos-contacts" className="mt-4 flex min-h-16 items-center justify-center rounded-xl bg-white text-xl font-extrabold text-red-700">
            Add my people
          </a>
        </>
      ) : mode === "computer" ? (
        <p className="mt-2">A computer can&rsquo;t send texts. Open this page on your phone, or pick what&rsquo;s happening below to use WhatsApp.</p>
      ) : (
        <>
          <a
            href={oneTapHref(mode, contacts, NO_TIME, text)}
            onClick={onPress}
            className="mt-4 flex min-h-28 flex-col items-center justify-center rounded-2xl bg-white px-4 text-center text-red-700 active:bg-red-50"
          >
            <span className="text-4xl font-extrabold">SOS</span>
            <span className="mt-1 text-lg font-bold">{mode === "app" ? `Text ${everyone} now` : `Write a text to ${everyone}`}</span>
          </a>
          <p className="mt-3">
            {mode === "app"
              ? "One tap. The app counts 3 seconds, so you can cancel, then texts everyone your location. No internet needed."
              : `Your message app opens with ${everyone}${located ? " and your location" : ""} filled in. You must press Send there. A website isn't allowed to press it for you.`}
          </p>
        </>
      )}

      {mode === "app-off" && contacts.length > 0 && (
        <a href={setupIntent(contacts, sender, window.location.origin)} className="mt-4 flex min-h-14 items-center justify-center rounded-xl border-2 border-white px-4 text-center text-lg font-bold">
          Turn on one-tap SOS for {everyone}
        </a>
      )}
      {mode === "phone" && android && (
        <p className="mt-3">
          The Android app can send it with one tap.{" "}
          <Link href="/app" className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">Get the app</Link>
        </p>
      )}
      <details className="mt-3">
        <summary className="flex min-h-11 cursor-pointer items-center font-semibold">What this does and doesn&rsquo;t do</summary>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>It never calls the police or an ambulance. Call 112 yourself.</li>
          {(mode === "app" || mode === "app-off") && <li>One tap sends normal texts from your SIM. You need mobile signal and SMS balance, and your operator may charge for each text.</li>}
          {mode === "phone" && <li>On this phone&rsquo;s browser it takes two taps: this button, then Send.</li>}
          <li>It can&rsquo;t send WhatsApp messages by itself. WhatsApp always needs you to press Send.</li>
          <li>It can&rsquo;t promise that the text arrives or is read.</li>
        </ul>
      </details>
    </section>
  );
}
