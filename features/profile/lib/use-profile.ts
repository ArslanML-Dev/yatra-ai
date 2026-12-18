"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.


import { useContext } from "react";
import { ProfileContext, type ProfileContextValue } from "./profile-store";

export function useProfile(): ProfileContextValue {
  const ctx = useContext(ProfileContext);
  if (!ctx) {
    throw new Error("useProfile() must be used within <ProfileProvider>");
  }
  return ctx;
}
