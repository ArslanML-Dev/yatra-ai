"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { ComponentProps } from "react";
import { useSearchParams } from "next/navigation";
import { MapExplorer } from "./MapExplorer";

/** The map, with the place the link names picked out: /map?highlight=… */
export function MapFromLink(props: Omit<ComponentProps<typeof MapExplorer>, "highlightPlaceId">) {
  return <MapExplorer {...props} highlightPlaceId={useSearchParams().get("highlight") ?? undefined} />;
}
