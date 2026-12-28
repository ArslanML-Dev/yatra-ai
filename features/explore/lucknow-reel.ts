// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { IntroScene } from "./CityIntro";

/** Kept on our own server (public/explore, 1280 and 720 wide): Wikimedia turns away visitors who share a busy address. */
const photo = (name: string) => `/explore/${name}-1280.webp`;

/**
 * The Lucknow reel on the homepage and the Explore intro: the city's most
 * iconic sights, food and craft, in one hand-picked order. Every photo is
 * free-licensed on Wikimedia Commons and also listed on /credits.
 */
export const LUCKNOW_REEL: IntroScene[] = [
  {
    image: photo("ambedkar-night"),
    alt: "Ambedkar Memorial Park lit up in gold at night, Lucknow",
    kicker: "Stone and light",
    title: "Ambedkar Park at night",
    credit: "Wikimedia Commons",
  },
  {
    image: photo("bara-imambara"),
    alt: "Bara Imambara, the grand Nawabi hall of Lucknow",
    kicker: "1784",
    title: "Bara Imambara",
    credit: "Wikimedia Commons, GFDL 1.2",
  },
  {
    image: photo("rumi-darwaza"),
    alt: "Rumi Darwaza, the 18-metre Awadhi gateway of Lucknow",
    kicker: "The gateway",
    title: "Rumi Darwaza",
    credit: "Wikimedia Commons",
  },
  {
    image: photo("clock-tower"),
    alt: "Husainabad Clock Tower across the Satkhanda tank on a clear evening",
    kicker: "Old Lucknow",
    title: "Husainabad Clock Tower",
    credit: "Wikimedia Commons, CC BY-SA 4.0",
  },
  {
    image: photo("galouti"),
    alt: "Galouti kebabs with roomali roti at Tunday Kababi",
    kicker: "Melt-in-the-mouth",
    title: "Galouti kebabs",
    credit: "Wikimedia Commons, CC BY-SA 3.0",
  },
  {
    image: photo("basket-chaat"),
    alt: "Basket chaat, Lucknow's famous street-food bowl",
    kicker: "Hazratganj favourite",
    title: "Basket chaat",
    credit: "Wikimedia Commons, CC BY-SA 4.0",
  },
  {
    image: photo("chikankari"),
    alt: "Close-up of white chikankari hand embroidery from Lucknow",
    kicker: "Hand-stitched",
    title: "Chikankari",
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
    image: photo("gomti"),
    alt: "The Gomti Riverfront promenade at dusk",
    kicker: "Golden hour",
    title: "Gomti Riverfront",
    credit: "Nvsamit, Wikimedia Commons, CC BY-SA 4.0",
  },
];
