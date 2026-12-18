// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { absoluteDirectionsUrl } from "@/lib/geo/directions-url";
/**
 * India-wide emergency numbers, copied from the Ministry of Tourism's
 * Incredible India emergency page (checked 16 Dec 2026). Kept static on
 * purpose: the safety card must work offline, with no network or API.
 */

export const HELPLINE_SOURCE_URL = "https://www.incredibleindia.gov.in/en/emergency";
export const HELPLINES_CHECKED_ON = "2026-12-16";

export interface Helpline {
  number: string;
  label: string;
  labelHi: string;
  /** Shown first, as big buttons. */
  primary?: boolean;
}

export const HELPLINES: Helpline[] = [
  { number: "112", label: "All emergencies", labelHi: "आपातकाल", primary: true },
  { number: "1363", label: "Tourist helpline (24x7, many languages)", labelHi: "पर्यटक हेल्पलाइन", primary: true },
  { number: "1091", label: "Women in distress", labelHi: "महिला हेल्पलाइन", primary: true },
  { number: "100", label: "Police", labelHi: "पुलिस" },
  { number: "108", label: "Ambulance (Uttar Pradesh emergency)", labelHi: "एम्बुलेंस" },
  { number: "102", label: "Ambulance (mother and child)", labelHi: "एम्बुलेंस" },
  { number: "1090", label: "UP Women Power Line", labelHi: "वीमेन पावर लाइन" },
  { number: "101", label: "Fire", labelHi: "अग्निशमन" },
  { number: "1073", label: "Road accident", labelHi: "सड़क दुर्घटना" },
  { number: "104", label: "Medical helpline", labelHi: "चिकित्सा सलाह" },
  { number: "1322", label: "Railway security", labelHi: "रेलवे सुरक्षा" },
];

/** A message with a map pin, for WhatsApp or SMS to someone you trust. */
export function locationMessage(lat: number, lng: number, at: Date = new Date()): string {
  const time = at.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });
  return `I'm here right now (${time} IST): ${absoluteDirectionsUrl({ lat, lng }, "My location")}`;
}
