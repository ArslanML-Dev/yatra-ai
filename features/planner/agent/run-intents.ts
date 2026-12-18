// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Place } from "@/types/place";
import type { Trip } from "@/types/trip";
import type { AgentIntent } from "@/types/conversation";
import { simulateTrip } from "@/features/itinerary/trip/trip-actions";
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
  const messages: string[] = [];
  let current = trip;
  // One intent at a time, so each executes against the trip the previous left.
  for (const intent of intents) {
    current = simulateTrip(current, (actions) => {
      messages.push(executeAgentIntent(intent, current, allPlaces, actions).message);
    });
  }
  return { messages, trip: current };
}
