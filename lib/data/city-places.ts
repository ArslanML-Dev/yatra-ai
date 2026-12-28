// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import lucknow from "@/public/data/lucknow-places.json";
import type { CityData, CityListName, CityRow } from "@/features/places/lib/city-list";

/** Read on the server only: the whole file is about 90 KB. In the browser, CityList fetches it when it is needed. */
const FILES: Record<string, CityData> = { lucknow: lucknow as unknown as CityData };

export function cityRows(city: string, list: CityListName, name: RegExp): CityRow[] {
  return (FILES[city]?.[list] ?? []).filter((r) => name.test(r[0]));
}
