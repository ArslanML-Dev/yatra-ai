export function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (rest === 0) return `${hours} hr${hours > 1 ? "s" : ""}`;
  return `${hours} hr ${rest} min`;
}

export function formatCategoryLabel(category: string): string {
  const labels: Record<string, string> = {
    heritage: "Heritage & History",
    food: "Food & Cuisine",
    shopping: "Shopping & Chikankari",
    parks: "Parks & Green Spaces",
    riverfront_evening: "Riverfront & Evening",
    culture: "Culture & Leisure",
    transport: "Getting Around",
  };
  return labels[category] ?? category;
}

export function formatRupees(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export function formatEssentialCategoryLabel(category: string): string {
  const labels: Record<string, string> = {
    hospital: "Hospital",
    pharmacy: "Pharmacy",
    atm: "ATM",
    police: "Police",
    grocery: "Grocery",
    food: "Food",
    mall: "Mall",
    shop: "Shops",
    gym: "Gym",
    hotel: "Hotel",
    kids: "Kids & family",
    toilet: "Toilet",
  };
  return labels[category] ?? category;
}

/** "28 December 2026", on Lucknow's clock. */
export function formatDay(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
}
