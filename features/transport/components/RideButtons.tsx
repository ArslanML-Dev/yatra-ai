"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { useSyncExternalStore } from "react";
import { toast } from "@/components/ui/Toasts";
import { isAndroidAgent, isPhoneAgent } from "@/lib/utils/device";
import { olaLink, RAPIDO_ANDROID, RAPIDO_SITE, uberAppLink, uberWebLink, type RidePoint } from "../lib/ride-links";

const never = () => () => {};

/** Opens Uber or Ola with the trip already filled in, and Rapido with the drop ready to paste. */
export function RideButtons({ to, from }: { to: RidePoint; from?: RidePoint }) {
  const phone = useSyncExternalStore(never, () => isPhoneAgent(navigator.userAgent), () => false);
  const android = useSyncExternalStore(never, () => isAndroidAgent(navigator.userAgent), () => false);
  const link = "inline-flex min-h-11 items-center rounded-lg bg-sandstone-100 px-4 text-base font-semibold text-navy-900 hover:bg-sandstone-200";
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <a className={link} target="_blank" rel="noopener noreferrer" href={phone ? uberAppLink(to, from) : uberWebLink(to, from)}>Uber</a>
        <a className={link} target="_blank" rel="noopener noreferrer" href={olaLink(to, from)}>Ola</a>
        <a
          className={link}
          target="_blank"
          rel="noopener noreferrer"
          href={android ? RAPIDO_ANDROID : RAPIDO_SITE}
          onClick={() => {
            navigator.clipboard?.writeText(to.name).then(() => toast(`“${to.name}” copied. Paste it as the drop in Rapido.`), () => {});
          }}
        >
          Rapido
        </a>
      </div>
      <p className="mt-2 text-sm text-ink-soft">
        {from ? `Uber and Ola open with ${from.name} to ${to.name} filled in.` : `Uber and Ola open with ${to.name} as the drop.`} Rapido doesn&rsquo;t accept trips from other apps, so we copy the drop for you to paste.
      </p>
    </div>
  );
}
