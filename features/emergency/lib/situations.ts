// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { absoluteDirectionsUrl } from "@/lib/geo/directions-url";
import type { IconName } from "@/components/ui/icon-paths";
/**
 * What is happening to the traveller, and who should come. Each situation
 * calls only the service it needs: police matters go to 112 (UP 112 is the
 * state's police response), medical ones to 108, fire to 101.
 */

export type Service = "police" | "ambulance" | "fire";

export interface Situation {
  id: string;
  label: string;
  labelHi: string;
  icon: IconName;
  /** Finishes "I'm …" / "I …" in the alert. */
  phrase: string;
  service: Service;
}

export const SERVICES: Record<Service, { number: string; name: string }> = {
  police: { number: "112", name: "Police (112)" },
  ambulance: { number: "108", name: "Ambulance (108)" },
  fire: { number: "101", name: "Fire brigade (101)" },
};

export const SITUATIONS: Situation[] = [
  { id: "followed", label: "Someone is following me", labelHi: "कोई पीछा कर रहा है", icon: "steps", phrase: "I'm being followed and I feel unsafe", service: "police" },
  { id: "threatened", label: "I'm being threatened", labelHi: "धमकी दी जा रही है", icon: "warning", phrase: "I'm being threatened", service: "police" },
  { id: "kidnapped", label: "Kidnapped / held against my will", labelHi: "अपहरण", icon: "siren", phrase: "I've been taken and I'm being held against my will", service: "police" },
  { id: "harassed", label: "Harassment or assault", labelHi: "उत्पीड़न", icon: "hand", phrase: "I'm being harassed", service: "police" },
  { id: "robbed", label: "Robbed or scammed", labelHi: "लूट / धोखा", icon: "bag", phrase: "I've been robbed", service: "police" },
  { id: "medical", label: "Medical emergency", labelHi: "चिकित्सा आपातकाल", icon: "medical", phrase: "I'm having a medical emergency", service: "ambulance" },
  { id: "accident", label: "Road accident", labelHi: "सड़क दुर्घटना", icon: "car", phrase: "I've been in an accident", service: "ambulance" },
  { id: "fire", label: "Fire", labelHi: "आग", icon: "fire", phrase: "There's a fire where I am", service: "fire" },
  { id: "lost", label: "Lost / stranded", labelHi: "रास्ता भटक गए", icon: "compass", phrase: "I'm lost and need help getting somewhere safe", service: "police" },
];

export interface AlertFacts {
  situation: Situation;
  /** Who the message is to ("Mom"); omitted for a group message. */
  to?: string;
  sender?: string;
  lat: number;
  lng: number;
  accuracyM: number;
  at: Date;
  /** The live-tracking page, when it could be started. */
  trackUrl?: string;
}

/** A personal, plain alert: who, what, where, when, and the live link. */
export function alertMessage(f: AlertFacts): string {
  const time = f.at.toLocaleString("en-IN", { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
  const pin = absoluteDirectionsUrl({ lat: f.lat, lng: f.lng }, f.sender ? `${f.sender} (SOS)` : "SOS location");
  const lines = [
    `${f.to ? `Hi ${f.to}, ` : ""}🚨 SOS${f.sender ? ` from ${f.sender}` : ""}. ${f.situation.phrase}. Please help me.`,
    f.trackUrl ? `Track me live: ${f.trackUrl}` : null,
    `My location at ${time} IST: ${pin}`,
    `(${f.lat.toFixed(5)}, ${f.lng.toFixed(5)}, accurate to about ${Math.max(5, Math.round(f.accuracyM))} m)`,
    `Please call me now. If I don't answer, call ${SERVICES[f.situation.service].name} and give them this location.`,
  ];
  return lines.filter(Boolean).join("\n");
}
