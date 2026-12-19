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
}

export const LUCKNOW_DISHES: LucknowDish[] = [
  { name: "Gajar ka halwa", veg: true, kind: "sweet", note: "Slow-cooked carrot, milk and ghee, a winter favourite." },
  { name: "Shahi tukda", veg: true, kind: "sweet", note: "Fried bread soaked in sugar syrup and topped with rabri." },
  { name: "Malai gilori", veg: true, kind: "sweet", note: "Thin layers of malai folded like a paan and filled with dry fruit." },
  { name: "Makhan malai (nimish)", veg: true, kind: "sweet", note: "Airy whipped milk foam, sold only on winter mornings in Chowk." },
  { name: "Kulfi faluda", veg: true, kind: "sweet", note: "Dense kulfi served over faluda noodles and rose syrup." },
  { name: "Rabri and jalebi", veg: true, kind: "sweet", note: "Hot jalebi with thick sweetened milk, a classic breakfast pair." },
  { name: "Imarti", veg: true, kind: "sweet", note: "Urad-dal cousin of jalebi, denser and less crisp." },
  { name: "Sheer khurma", veg: true, kind: "sweet", note: "Vermicelli cooked in milk with dates, made for Eid." },
  { name: "Basket (tokri) chaat", veg: true, kind: "savoury", note: "Crisp potato basket filled with chaat, made famous in Hazratganj." },
  { name: "Matar ki chaat", veg: true, kind: "savoury", note: "Spiced white peas with lemon and chutney from street carts." },
  { name: "Khasta kachori with aloo", veg: true, kind: "savoury", note: "Flaky kachori with spicy potato curry, a morning staple." },
  { name: "Bun makhan with kulhad chai", veg: true, kind: "drink", note: "Buttered bun and clay-cup tea at old tea stalls." },
  { name: "Thandai", veg: true, kind: "drink", note: "Chilled milk with nuts, fennel and saffron." },
  { name: "Galouti kebab", veg: false, kind: "savoury", note: "Melt-in-the-mouth minced-meat kebab on paratha." },
  { name: "Kakori kebab", veg: false, kind: "savoury", note: "Soft seekh kebab from Kakori near Lucknow." },
  { name: "Awadhi biryani", veg: false, kind: "savoury", note: "Dum-cooked, gently spiced pulao-style biryani." },
  { name: "Nihari kulcha", veg: false, kind: "savoury", note: "Slow-cooked mutton stew with soft kulcha bread." },
  { name: "Sheermal", veg: true, kind: "savoury", note: "Saffron-milk flatbread, often eaten with kebabs." },
];
