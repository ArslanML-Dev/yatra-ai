"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { useEffect, useState } from "react";
import { loadSnapshot } from "@/lib/providers/snapshot-essentials-provider";
import { formatDay } from "@/lib/utils/format";

/** Says how fresh the saved map data is, so nobody mistakes it for live. */
export function MapDataDate() {
  const [at, setAt] = useState<string>();
  useEffect(() => {
    void loadSnapshot().then((s) => setAt(s?.generatedAt));
  }, []);
  return at ? <p className="text-sm text-ink-soft">Places last updated from OpenStreetMap on {formatDay(at)}. Call before you go: hours can change.</p> : null;
}
