// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

/** Padding, not height, gives a 44 px tap target without stretching the lines of text around it. */
const link = "-my-2.5 inline-block py-2.5 font-semibold text-saffron-600 underline underline-offset-4";

/** Where to complain after a scam. Numbers checked 27 Dec 2026: consumerhelpline.gov.in and tourism.gov.in. */
export function CheatedHelp({ keep }: { keep: string }) {
  return (
    <div>
      <h3 className="font-display text-xl text-navy-900">Already been cheated?</h3>
      <p className="mt-2 text-ink">{keep}</p>
      <ul className="mt-3 flex flex-col gap-4 text-ink">
        <li><a href="tel:1915" className={link}>Call 1915</a>, the national consumer helpline, 8 am to 8 pm except national holidays.</li>
        <li><a href="tel:1363" className={link}>Call 1363</a>, the tourist helpline, day and night, in 12 languages.</li>
        <li><a href="tel:112" className={link}>Call 112</a> if anyone threatens you or won&rsquo;t let you leave.</li>
      </ul>
    </div>
  );
}
