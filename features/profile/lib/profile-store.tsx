"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.


import { createContext, useEffect, useReducer, useRef, type ReactNode } from "react";
import type { Profile, ProfilePreferences } from "@/types/profile";
import { clearStoredProfile, loadProfile, saveProfile as persistProfile } from "./persist";
import { fetchCloudProfile, remoteWins, saveCloudProfile } from "./cloud-sync";

interface StoreState {
  profile: Profile | null;
  hydrated: boolean;
}

type StoreAction =
  | { type: "HYDRATE"; profile: Profile | null }
  | { type: "SAVE"; name: string | undefined; preferences: ProfilePreferences }
  | { type: "CLEAR" };

const initialState: StoreState = { profile: null, hydrated: false };

function storeReducer(state: StoreState, action: StoreAction): StoreState {
  switch (action.type) {
    case "HYDRATE":
      return { profile: action.profile, hydrated: true };
    case "SAVE":
      return {
        ...state,
        profile: {
          name: action.name,
          preferences: action.preferences,
          updatedAt: new Date().toISOString(),
        },
      };
    case "CLEAR":
      return { ...state, profile: null };
    default:
      return state;
  }
}

export interface ProfileContextValue {
  profile: Profile | null;
  hydrated: boolean;
  saveProfile: (name: string | undefined, preferences: ProfilePreferences) => void;
  clearProfile: () => void;
}

export const ProfileContext = createContext<ProfileContextValue | null>(null);

/**
 * Profile store: saved on the device at once and in the database shortly
 * after (features/profile/lib/cloud-sync.ts). Hydrate-then-persist mirrors
 * lib/trip/trip-store.tsx exactly. Never reads or writes Trip; the one
 * place a saved profile has any effect on trip creation is
 * PlannerForm.tsx, which reads `profile.preferences` once to pre-fill
 * its own defaults — a one-way feed, not a second source of truth.
 */
export function ProfileProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(storeReducer, initialState);

  // The last profile that came from (or went to) the database, so loading
  // it doesn't immediately write it back.
  const synced = useRef<Profile | null>(null);

  useEffect(() => {
    const local = loadProfile();
    dispatch({ type: "HYDRATE", profile: local });
    void fetchCloudProfile().then((remote) => {
      if (remoteWins(local, remote)) {
        synced.current = remote;
        dispatch({ type: "HYDRATE", profile: remote });
      }
    });
  }, []);

  useEffect(() => {
    if (!state.hydrated) return;
    if (state.profile) {
      persistProfile(state.profile);
      if (state.profile !== synced.current) {
        synced.current = state.profile;
        saveCloudProfile(state.profile);
      }
    } else clearStoredProfile();
  }, [state.profile, state.hydrated]);

  const value: ProfileContextValue = {
    profile: state.profile,
    hydrated: state.hydrated,
    saveProfile: (name, preferences) => dispatch({ type: "SAVE", name, preferences }),
    clearProfile: () => dispatch({ type: "CLEAR" }),
  };

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}
