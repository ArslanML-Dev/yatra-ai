// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

/** Photos stored with the site at two widths, for the big pictures. Credits are on /credits. */
export const WIDE_PHOTOS = {
  rumi: { alt: "Rumi Darwaza in Lucknow by day, its tall arch between two wings", place: "Rumi Darwaza" },
  "bara-imambara": { alt: "The long pale front of Bara Imambara behind its garden", place: "Bara Imambara" },
  "la-martiniere": { alt: "La Martiniere College lit gold against a black sky", place: "La Martiniere College" },
  "clock-tower": { alt: "Husainabad Clock Tower lit up at dusk", place: "Husainabad Clock Tower" },
  "lake-sunset": { alt: "Sunset over the lake in Janeshwar Mishra Park", place: "Janeshwar Mishra Park" },
  ambedkar: { alt: "Ambedkar Memorial Park at night, its pillars mirrored in still water", place: "Ambedkar Memorial Park" },
  lohia: { alt: "A curved path under the trees of Lohia Park", place: "Lohia Park" },
  charbagh: { alt: "Charbagh railway station, red and white domes behind a garden", place: "Charbagh railway station" },
  gomti: { alt: "The lit bridge over the Gomti riverfront at night", place: "Gomti Riverfront" },
  museum: { alt: "The State Museum in Lucknow", place: "State Museum" },
} as const;

export type WidePhotoName = keyof typeof WIDE_PHOTOS;
