// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { IntroScene } from "./CityIntro";

const thumb = (path: string, file: string) => `https://upload.wikimedia.org/wikipedia/commons/thumb/${path}/${file}/1280px-${file}`;

/**
 * The Lucknow reel on the homepage and the Explore intro: the city's most
 * iconic sights, food and craft, in one hand-picked order. Every photo is
 * free-licensed on Wikimedia Commons and also listed on /credits.
 */
export const LUCKNOW_REEL: IntroScene[] = [
  {
    image: thumb("d/d6", "Night_View_of_the_Ambedkar_Memorial_at_Lucknow.jpg"),
    alt: "Ambedkar Memorial Park lit up in gold at night, Lucknow",
    kicker: "Stone and light",
    title: "Ambedkar Park at night",
    credit: "Wikimedia Commons",
  },
  {
    image: thumb("f/f0", "Bara_Imambara_Lucknow.jpg"),
    alt: "Bara Imambara, the grand Nawabi hall of Lucknow",
    kicker: "1784",
    title: "Bara Imambara",
    credit: "Wikimedia Commons, GFDL 1.2",
  },
  {
    image: thumb("a/a9", "Rumi_Darwaza_-_DSC2797-01.jpg"),
    alt: "Rumi Darwaza, the 18-metre Awadhi gateway of Lucknow",
    kicker: "The gateway",
    title: "Rumi Darwaza",
    credit: "Wikimedia Commons",
  },
  {
    image: thumb("e/ed", "Husainabad_Clock_Tower_on_a_clear_evening_%28May_2017%29.jpg"),
    alt: "Husainabad Clock Tower across the Satkhanda tank on a clear evening",
    kicker: "Old Lucknow",
    title: "Husainabad Clock Tower",
    credit: "Wikimedia Commons, CC BY-SA 4.0",
  },
  {
    image: "https://upload.wikimedia.org/wikipedia/commons/d/d9/Galouti_Kabab_from_Tunday_Kababi_Lucknow_2009-01-06.jpg",
    alt: "Galouti kebabs with roomali roti at Tunday Kababi",
    kicker: "Melt-in-the-mouth",
    title: "Galouti kebabs",
    credit: "Wikimedia Commons, CC BY-SA 3.0",
  },
  {
    image: "https://upload.wikimedia.org/wikipedia/commons/9/99/Basket_chaat.png",
    alt: "Basket chaat, Lucknow's famous street-food bowl",
    kicker: "Hazratganj favourite",
    title: "Basket chaat",
    credit: "Wikimedia Commons, CC BY-SA 4.0",
  },
  {
    image: thumb("6/63", "Chikan_embroidery%2C_Lucknow.jpg"),
    alt: "Close-up of white chikankari hand embroidery from Lucknow",
    kicker: "Hand-stitched",
    title: "Chikankari",
    credit: "Wikimedia Commons",
  },
  {
    image: thumb("f/fd", "Chhota_imambara_Lucknow.jpg"),
    alt: "Chhota Imambara's gilded dome and courtyard",
    kicker: "Palace of lights",
    title: "Chhota Imambara",
    credit: "Wikimedia Commons",
  },
  {
    image: thumb("e/ed", "Gomti_Riverfront%2C_Lucknow%2C_India.jpg"),
    alt: "The Gomti Riverfront promenade at dusk",
    kicker: "Golden hour",
    title: "Gomti Riverfront",
    credit: "Wikimedia Commons",
  },
];
