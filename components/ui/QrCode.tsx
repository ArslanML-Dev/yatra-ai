// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { qrModules, qrPath } from "@/lib/utils/qr";

/** A code to scan, always dark on white so every camera reads it. */
export function QrCode({ text, label, className = "w-48" }: { text: string; label: string; className?: string }) {
  const modules = qrModules(text);
  const size = modules.length + 8;
  return (
    <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} className={`aspect-square rounded-lg bg-[#fff] ${className}`} shapeRendering="crispEdges">
      <path d={qrPath(modules)} fill="#0f1730" />
    </svg>
  );
}
