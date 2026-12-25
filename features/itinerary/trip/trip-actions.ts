// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Place, PlaceCategory } from "@/types/place";
import type { Pace, UserPreferences } from "@/types/user-preferences";
import type { NamedLocation, NavigationMode, Trip } from "@/types/trip";
import { tripReducer, type TripAction } from "./trip-reducer";

/** Every trip-mutating method, each one exactly one TripAction. */
export interface TripActions {
  startTrip: (trip: Trip) => void;
  /** Swap in an already-computed trip (e.g. several edits applied in sequence). */
  replaceTrip: (trip: Trip) => void;
  clearTrip: () => void;
  addStop: (dayNumber: number, place: Place, index?: number, clock?: string) => void;
  replaceStop: (slotId: string, place: Place) => void;
  setStartDate: (startDate: string | null) => void;
  addAndLockStop: (dayNumber: number, place: Place) => void;
  removeStop: (slotId: string) => void;
  removeMatchingCategory: (category: PlaceCategory, placesById: Map<string, Place>) => void;
  reorderStop: (dayNumber: number, slotId: string, direction: "up" | "down") => void;
  setDayOrder: (dayNumber: number, slotIds: string[]) => void;
  moveStopToDay: (slotId: string, toDayNumber: number) => void;
  toggleLock: (slotId: string) => void;
  regenerateDay: (dayNumber: number, allPlaces: Place[], paceOverride?: Pace) => void;
  updatePreferences: (preferences: Partial<UserPreferences>, allPlaces: Place[]) => void;
  updatePreferenceMetadata: (
    preferences: Partial<Pick<UserPreferences, "walkingTolerance" | "foodPreferences">>,
  ) => void;
  setCurrentStop: (dayNumber: number, slotId: string) => void;
  markVisited: (slotId: string) => void;
  markSkipped: (slotId: string) => void;
  setNavigationMode: (mode: NavigationMode) => void;
  setAccommodationLocation: (location: NamedLocation | null) => void;
  setStartLocation: (location: NamedLocation | null) => void;
  advanceToNextStop: () => void;
}

/**
 * The single method → TripAction mapping. The store passes React's
 * dispatch; run-intents passes a local reducer step, so both apply the
 * exact same actions.
 */
export function createTripActions(dispatch: (action: TripAction) => void): TripActions {
  return {
    startTrip: (trip) => dispatch({ type: "START_TRIP", trip }),
    replaceTrip: (trip) => dispatch({ type: "START_TRIP", trip }),
    clearTrip: () => dispatch({ type: "CLEAR_TRIP" }),
    addStop: (dayNumber, place, index, clock) => dispatch({ type: "ADD_STOP", dayNumber, place, index, clock }),
    replaceStop: (slotId, place) => dispatch({ type: "REPLACE_STOP", slotId, place }),
    setStartDate: (startDate) => dispatch({ type: "SET_START_DATE", startDate }),
    addAndLockStop: (dayNumber, place) => dispatch({ type: "ADD_AND_LOCK_STOP", dayNumber, place }),
    removeStop: (slotId) => dispatch({ type: "REMOVE_STOP", slotId }),
    removeMatchingCategory: (category, placesById) => dispatch({ type: "REMOVE_MATCHING_CATEGORY", category, placesById }),
    reorderStop: (dayNumber, slotId, direction) => dispatch({ type: "REORDER_STOP", dayNumber, slotId, direction }),
    setDayOrder: (dayNumber, slotIds) => dispatch({ type: "SET_DAY_ORDER", dayNumber, slotIds }),
    moveStopToDay: (slotId, toDayNumber) => dispatch({ type: "MOVE_STOP_TO_DAY", slotId, toDayNumber }),
    toggleLock: (slotId) => dispatch({ type: "TOGGLE_LOCK", slotId }),
    regenerateDay: (dayNumber, allPlaces, paceOverride) => dispatch({ type: "REGENERATE_DAY", dayNumber, allPlaces, paceOverride }),
    updatePreferences: (preferences, allPlaces) => dispatch({ type: "UPDATE_PREFERENCES", preferences, allPlaces }),
    updatePreferenceMetadata: (preferences) => dispatch({ type: "UPDATE_PREFERENCE_METADATA", preferences }),
    setCurrentStop: (dayNumber, slotId) => dispatch({ type: "SET_CURRENT_STOP", dayNumber, slotId }),
    markVisited: (slotId) => dispatch({ type: "MARK_VISITED", slotId }),
    markSkipped: (slotId) => dispatch({ type: "MARK_SKIPPED", slotId }),
    setNavigationMode: (mode) => dispatch({ type: "SET_NAVIGATION_MODE", mode }),
    setAccommodationLocation: (location) => dispatch({ type: "SET_ACCOMMODATION_LOCATION", location }),
    setStartLocation: (location) => dispatch({ type: "SET_START_LOCATION", location }),
    advanceToNextStop: () => dispatch({ type: "ADVANCE_TO_NEXT_STOP" }),
  };
}

/**
 * Runs `edit` against a local copy of the trip through the real reducer
 * and returns the result (the same object when nothing changed). Used to
 * build ready-to-accept proposals and to chain several edits.
 */
export function simulateTrip<T extends Trip | null>(trip: T, edit: (actions: TripActions) => void): T {
  let current: Trip | null = trip;
  edit(createTripActions((action) => {
    current = tripReducer(current, action);
  }));
  return current as T;
}
