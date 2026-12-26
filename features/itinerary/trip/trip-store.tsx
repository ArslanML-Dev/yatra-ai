"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.


import { createContext, useEffect, useReducer, type ReactNode } from "react";
import type { ReferencePoint, Trip } from "@/types/trip";
import { tripReducer, type TripAction, type TripState } from "./trip-reducer";
import { createTripActions, type TripActions } from "./trip-actions";
import { rememberTrip } from "./trip-catalog";
import { clearStoredTrip, loadTrip, saveTrip } from "./persist";
import { loadSavedPlaceIds, saveSavedPlaceIds } from "./saved-places-persist";

interface StoreState {
  trip: TripState;
  savedPlaceIds: string[];
  // Ephemeral, session-only — a sibling of `trip`, not a field on it, so
  // it's available on every place page regardless of whether a trip
  // exists yet. Deliberately not persisted (matching its own documented
  // "re-derived per use" intent): starts null on every load rather than
  // surviving a reload, same as ConversationState.
  referencePoint: ReferencePoint | null;
  hydrated: boolean;
}

type StoreAction =
  | TripAction
  | { type: "HYDRATE"; trip: Trip | null; savedPlaceIds: string[] }
  | { type: "TOGGLE_SAVED_PLACE"; placeId: string }
  | { type: "SET_SAVED"; placeIds: string[]; saved: boolean }
  | { type: "SET_REFERENCE_POINT"; referencePoint: ReferencePoint | null };

const initialState: StoreState = { trip: null, savedPlaceIds: [], referencePoint: null, hydrated: false };

function storeReducer(state: StoreState, action: StoreAction): StoreState {
  switch (action.type) {
    case "HYDRATE":
      return { ...state, trip: action.trip, savedPlaceIds: action.savedPlaceIds, hydrated: true };
    case "TOGGLE_SAVED_PLACE":
      return {
        ...state,
        savedPlaceIds: state.savedPlaceIds.includes(action.placeId)
          ? state.savedPlaceIds.filter((id) => id !== action.placeId)
          : [...state.savedPlaceIds, action.placeId],
      };
    case "SET_SAVED": {
      const others = state.savedPlaceIds.filter((id) => !action.placeIds.includes(id));
      return { ...state, savedPlaceIds: action.saved ? [...others, ...action.placeIds] : others };
    }
    case "SET_REFERENCE_POINT":
      return { ...state, referencePoint: action.referencePoint };
    default:
      return { ...state, trip: tripReducer(state.trip, action) };
  }
}

/** Trip mutations (one TripAction each) plus store-only state and helpers. */
export interface TripContextValue extends TripActions {
  trip: Trip | null;
  savedPlaceIds: string[];
  referencePoint: ReferencePoint | null;
  hydrated: boolean;
  setReferencePoint: (referencePoint: ReferencePoint | null) => void;
  toggleSavedPlace: (placeId: string) => void;
  /** Saves or removes several places at once. */
  setSaved: (placeIds: string[], saved: boolean) => void;
  isSaved: (placeId: string) => boolean;
}

export const TripContext = createContext<TripContextValue | null>(null);

export function TripProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(storeReducer, initialState);

  useEffect(() => {
    dispatch({ type: "HYDRATE", trip: loadTrip(), savedPlaceIds: loadSavedPlaceIds() });
  }, []);

  useEffect(() => {
    if (!state.hydrated) return;
    if (state.trip) {
      saveTrip(state.trip);
      rememberTrip(state.trip);
    } else clearStoredTrip();
  }, [state.trip, state.hydrated]);

  useEffect(() => {
    if (!state.hydrated) return;
    saveSavedPlaceIds(state.savedPlaceIds);
  }, [state.savedPlaceIds, state.hydrated]);

  const value: TripContextValue = {
    trip: state.trip,
    savedPlaceIds: state.savedPlaceIds,
    referencePoint: state.referencePoint,
    hydrated: state.hydrated,
    ...createTripActions(dispatch),
    setReferencePoint: (referencePoint) => dispatch({ type: "SET_REFERENCE_POINT", referencePoint }),
    toggleSavedPlace: (placeId) => dispatch({ type: "TOGGLE_SAVED_PLACE", placeId }),
    setSaved: (placeIds, saved) => dispatch({ type: "SET_SAVED", placeIds, saved }),
    isSaved: (placeId) => state.savedPlaceIds.includes(placeId),
  };

  return <TripContext.Provider value={value}>{children}</TripContext.Provider>;
}
