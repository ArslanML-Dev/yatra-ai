"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/Skeleton";
import type { MapPin } from "@/components/ui/PinsMap";

const PinsMap = dynamic(() => import("@/components/ui/PinsMap"), { ssr: false, loading: () => <Skeleton className="h-[28rem] w-full rounded-xl" /> });

export function FounderMap({ pins }: { pins: MapPin[] }) {
  return <PinsMap pins={pins} />;
}
