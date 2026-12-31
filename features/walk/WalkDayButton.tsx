"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { useRouter } from "next/navigation";
import { walkPack, type WalkPack } from "./pack";

/** Puts one day on the phone and opens it. */
export function WalkDayButton({ pack, children, className }: { pack: WalkPack; children: React.ReactNode; className?: string }) {
  const router = useRouter();
  return (
    <button type="button" className={className ?? "min-h-11 font-semibold text-navy-900 underline underline-offset-4 print:hidden"} onClick={() => { if (walkPack.get()?.title !== pack.title) walkPack.set(pack); router.push("/walk"); }}>
      {children}
    </button>
  );
}
