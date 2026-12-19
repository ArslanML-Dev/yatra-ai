// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

/** A dish Lucknow is known for. Shown on the food page; when Gemini is
 * on, the AI list replaces this one. `veg` decides whether a veg
 * traveller sees it. */
export interface LucknowDish {
  name: string;
  veg: boolean;
  kind: "sweet" | "savoury" | "drink";
  note: string;
  /** English Wikipedia article whose lead photo is the dish thumbnail. */
  wiki?: string;
}

export const LUCKNOW_DISHES: LucknowDish[] = [
  { name: "Gajar ka halwa", veg: true, kind: "sweet", note: "Slow-cooked carrot, milk and ghee, a winter favourite.", wiki: "Gajar ka halwa" },
  { name: "Shahi tukda", veg: true, kind: "sweet", note: "Fried bread soaked in sugar syrup and topped with rabri.", wiki: "Shahi tukda" },
  { name: "Malai gilori", veg: true, kind: "sweet", note: "Thin layers of malai folded like a paan and filled with dry fruit.", wiki: "Malai" },
  { name: "Makhan malai (nimish)", veg: true, kind: "sweet", note: "Airy whipped milk foam, sold only on winter mornings in Chowk.", wiki: "Malaiyo" },
  { name: "Kulfi faluda", veg: true, kind: "sweet", note: "Dense kulfi served over faluda noodles and rose syrup.", wiki: "Kulfi" },
  { name: "Rabri and jalebi", veg: true, kind: "sweet", note: "Hot jalebi with thick sweetened milk, a classic breakfast pair.", wiki: "Jalebi" },
  { name: "Imarti", veg: true, kind: "sweet", note: "Urad-dal cousin of jalebi, denser and less crisp.", wiki: "Imarti" },
  { name: "Sheer khurma", veg: true, kind: "sweet", note: "Vermicelli cooked in milk with dates, made for Eid.", wiki: "Sheer khurma" },
  { name: "Basket (tokri) chaat", veg: true, kind: "savoury", note: "Crisp potato basket filled with chaat, made famous in Hazratganj.", wiki: "Chaat" },
  { name: "Matar ki chaat", veg: true, kind: "savoury", note: "Spiced white peas with lemon and chutney from street carts.", wiki: "Chaat" },
  { name: "Khasta kachori with aloo", veg: true, kind: "savoury", note: "Flaky kachori with spicy potato curry, a morning staple.", wiki: "Kachori" },
  { name: "Bun makhan with kulhad chai", veg: true, kind: "drink", note: "Buttered bun and clay-cup tea at old tea stalls.", wiki: "Kulhad" },
  { name: "Thandai", veg: true, kind: "drink", note: "Chilled milk with nuts, fennel and saffron.", wiki: "Thandai" },
  { name: "Galouti kebab", veg: false, kind: "savoury", note: "Melt-in-the-mouth minced-meat kebab on paratha.", wiki: "Galouti kebab" },
  { name: "Kakori kebab", veg: false, kind: "savoury", note: "Soft seekh kebab from Kakori near Lucknow.", wiki: "Kakori kebab" },
  { name: "Awadhi biryani", veg: false, kind: "savoury", note: "Dum-cooked, gently spiced pulao-style biryani.", wiki: "Biryani" },
  { name: "Nihari kulcha", veg: false, kind: "savoury", note: "Slow-cooked mutton stew with soft kulcha bread.", wiki: "Nihari" },
  { name: "Sheermal", veg: true, kind: "savoury", note: "Saffron-milk flatbread, often eaten with kebabs.", wiki: "Sheermal" },
];
