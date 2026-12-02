// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Place } from "@/types/place";
import type { Trip } from "@/types/trip";
import type { AgentIntent } from "@/types/conversation";
import { tripReducer } from "@/lib/trip/trip-reducer";
import { createTripActions } from "@/lib/trip/trip-actions";
import { executeAgentIntent } from "./execute-agent-intent";

/**
 * Runs several intents one after another against a local copy of the
 * trip, so each edit sees the previous one's result (React state would
 * only update after the whole message). The caller commits the final
 * trip in one step — replaying the actions instead would not work,
 * because rebuilding a day mints new random slot ids.
 */
export function runIntentsInSequence(
  intents: AgentIntent[],
  trip: Trip | null,
  allPlaces: Place[],
): { messages: string[]; trip: Trip | null } {
  let current = trip;
  const actions = createTripActions((action) => {
    current = tripReducer(current, action);
  });
  const messages = intents.map((intent) => executeAgentIntent(intent, current, allPlaces, actions).message);
  return { messages, trip: current };
}
