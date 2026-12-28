// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

/** The square mark on every Indian food packet: green is veg, brown is not. */
export function VegMark({ veg }: { veg: boolean }) {
  return <span role="img" aria-label={veg ? "Vegetarian" : "Not vegetarian"} className="veg-mark" style={{ color: veg ? "var(--veg)" : "var(--nonveg)" }} />;
}
