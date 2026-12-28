// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { IntroScene } from "./CityIntro";

/** Kept on our own server (public/explore, 1280 and 720 wide): Wikimedia turns away visitors who share a busy address. */
const photo = (name: string) => `/explore/${name}-1280.webp`;

/**
 * The pictures at the top of Explore: five that are sharp enough to fill a
 * screen, in one hand-picked order. Every photo is free-licensed on Wikimedia
 * Commons and also listed on /credits.
 */
export const LUCKNOW_REEL: IntroScene[] = [
  {
    image: photo("clock-tower"),
    alt: "Husainabad Clock Tower across the Satkhanda tank on a clear evening",
    kicker: "Old Lucknow",
    title: "Husainabad Clock Tower",
    credit: "Wikimedia Commons, CC BY-SA 4.0",
  },
  {
    image: photo("ambedkar-night"),
    alt: "Ambedkar Memorial Park lit up in gold at night, Lucknow",
    kicker: "Stone and light",
    title: "Ambedkar Park at night",
    credit: "Wikimedia Commons",
  },
  {
    image: photo("chhota-imambara"),
    alt: "Chhota Imambara's gilded dome and courtyard",
    kicker: "Palace of lights",
    title: "Chhota Imambara",
    credit: "Wikimedia Commons",
  },
  {
    image: photo("chikankari"),
    alt: "Close-up of white chikankari hand embroidery from Lucknow",
    kicker: "Hand-stitched",
    title: "Chikankari",
    credit: "Wikimedia Commons",
  },
  {
    image: photo("rumi-darwaza"),
    alt: "Rumi Darwaza, the 18-metre Awadhi gateway of Lucknow",
    kicker: "The gateway",
    title: "Rumi Darwaza",
    credit: "Wikimedia Commons",
  },
];
