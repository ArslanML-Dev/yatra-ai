"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.


import { useContext } from "react";
import { TripContext, type TripContextValue } from "./trip-store";

export function useTrip(): TripContextValue {
  const ctx = useContext(TripContext);
  if (!ctx) {
    throw new Error("useTrip() must be used within <TripProvider>");
  }
  return ctx;
}
