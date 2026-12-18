"use client";

import type { ReactNode } from "react";
import { TripProvider } from "@/features/itinerary/trip/trip-store";
import { ConversationProvider } from "@/features/planner/conversation/conversation-provider";
import { ProfileProvider } from "@/features/profile/lib/profile-store";
import { ProfileUIProvider, ProfilePanel } from "@/features/profile/components/ProfilePanel";
import { ProgressSync } from "@/features/account/components/ProgressSync";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ProfileProvider>
      <TripProvider>
        <ConversationProvider>
          <ProfileUIProvider>
            {children}
            <ProfilePanel />
            <ProgressSync />
          </ProfileUIProvider>
        </ConversationProvider>
      </TripProvider>
    </ProfileProvider>
  );
}
