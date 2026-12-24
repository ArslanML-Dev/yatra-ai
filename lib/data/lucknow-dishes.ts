// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

/** A dish Lucknow is known for. Shown on the food page. `veg` decides whether a veg
 * traveller sees it. */
export interface LucknowDish {
  name: string;
  veg: boolean;
  kind: "sweet" | "savoury" | "drink";
  note: string;
  photo: string;
  /** Commons file and licence, when the photo is not already credited elsewhere on /credits. */
  credit?: { file: string; license: string };
}

export const LUCKNOW_DISHES: LucknowDish[] = [
  { name: "Gajar ka halwa", veg: true, kind: "sweet", note: "Slow-cooked carrot, milk and ghee, a winter favourite.", photo: "/dishes/gajar-halwa.webp", credit: { file: "Gajar Ka Halwa.JPG", license: "Public domain" } },
  { name: "Shahi tukda", veg: true, kind: "sweet", note: "Fried bread soaked in sugar syrup and topped with rabri.", photo: "/dishes/shahi-tukda.webp", credit: { file: "Shahi Tukda PK011.jpg", license: "CC BY-SA 4.0" } },
  { name: "Malai gilori", veg: true, kind: "sweet", note: "Thin layers of malai folded like a paan and filled with dry fruit.", photo: "/lucknow/malai-gilori.webp" },
  { name: "Makhan malai (nimish)", veg: true, kind: "sweet", note: "Airy whipped milk foam, sold only on winter mornings in Chowk.", photo: "/dishes/makhan-malai.webp", credit: { file: "Lucknow ka Makhan Malai-MB45.jpg", license: "CC BY-SA 4.0" } },
  { name: "Kulfi faluda", veg: true, kind: "sweet", note: "Dense kulfi served over faluda noodles and rose syrup.", photo: "/places/prakash-kulfi.webp" },
  { name: "Rabri and jalebi", veg: true, kind: "sweet", note: "Hot jalebi with thick sweetened milk, a classic breakfast pair.", photo: "/dishes/jalebi.webp", credit: { file: "Jalebi - Closeup View of Jalebis.JPG", license: "CC BY-SA 4.0" } },
  { name: "Imarti", veg: true, kind: "sweet", note: "Urad-dal cousin of jalebi, denser and less crisp.", photo: "/dishes/imarti.webp", credit: { file: "Imarti.jpg", license: "CC BY-SA 4.0" } },
  { name: "Sheer khurma", veg: true, kind: "sweet", note: "Vermicelli cooked in milk with dates, made for Eid.", photo: "/dishes/sheer-khurma.webp", credit: { file: "Sheer khurma.jpg", license: "CC BY-SA 4.0" } },
  { name: "Basket (tokri) chaat", veg: true, kind: "savoury", note: "Crisp potato basket filled with chaat, made famous in Hazratganj.", photo: "/places/royal-cafe-hazratganj.webp" },
  { name: "Matar ki chaat", veg: true, kind: "savoury", note: "Spiced white peas with lemon and chutney from street carts.", photo: "/dishes/matar.webp", credit: { file: "Matar Kulcha.jpg", license: "CC BY-SA 4.0" } },
  { name: "Khasta kachori with aloo", veg: true, kind: "savoury", note: "Flaky kachori with spicy potato curry, a morning staple.", photo: "/places/bajpai-kachori-hazratganj.webp" },
  { name: "Bun makhan with kulhad chai", veg: true, kind: "drink", note: "Buttered bun and clay-cup tea at old tea stalls.", photo: "/places/sharma-ji-ki-chai.webp" },
  { name: "Thandai", veg: true, kind: "drink", note: "Chilled milk with nuts, fennel and saffron.", photo: "/dishes/thandai.webp", credit: { file: "Thandai.jpg", license: "CC BY-SA 4.0" } },
  { name: "Galouti kebab", veg: false, kind: "savoury", note: "Melt-in-the-mouth minced-meat kebab on paratha.", photo: "/places/tunday-kababi.webp" },
  { name: "Kakori kebab", veg: false, kind: "savoury", note: "Soft seekh kebab from Kakori near Lucknow.", photo: "/dishes/seekh-kebab.webp", credit: { file: "Seekh Kebab.JPG", license: "CC BY 2.0" } },
  { name: "Awadhi biryani", veg: false, kind: "savoury", note: "Dum-cooked, gently spiced pulao-style biryani.", photo: "/lucknow/biryani.webp" },
  { name: "Nihari kulcha", veg: false, kind: "savoury", note: "Slow-cooked mutton stew with soft kulcha bread.", photo: "/dishes/nihari.webp", credit: { file: "Lucknowi Nihari.jpg", license: "CC BY-SA 4.0" } },
  { name: "Sheermal", veg: true, kind: "savoury", note: "Saffron-milk flatbread, often eaten with kebabs.", photo: "/places/naimat-khana.webp" },
];
