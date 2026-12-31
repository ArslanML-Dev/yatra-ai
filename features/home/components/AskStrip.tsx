// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { Button } from "@/components/ui/Button";
import { WHATSAPP_NUMBER } from "@/config/site";

/** Below the first screen: Yatranama also plans outside Lucknow, and on WhatsApp once a number is set. */
export function AskStrip() {
  return (
    <section aria-labelledby="ask-title" className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
      <h2 id="ask-title" className="home-title">One sentence. A whole trip.</h2>
      <p className="mt-3 max-w-2xl text-lg text-ink-soft">
        Crafts, festivals, family kitchens and old lanes before the usual lists, with a price in rupees for every stop.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button href="/plan" className="min-h-14 px-8">Try it</Button>
        {WHATSAPP_NUMBER && (
          <a href={`https://wa.me/${WHATSAPP_NUMBER}`} className="inline-flex min-h-14 items-center rounded-lg border-2 border-navy-900 px-8 text-lg font-bold text-navy-900">
            WhatsApp +{WHATSAPP_NUMBER}
          </a>
        )}
      </div>
    </section>
  );
}
