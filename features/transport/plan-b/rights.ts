// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

/**
 * What a traveller in India is owed when a train or flight goes wrong.
 * Flights: DGCA's rule CAR Section 3, Series M, Part IV, Revision 4 (25 Jan 2023).
 * Trains: IRCTC's refund rules (12 Nov 2015). The 2026 changes to cancellation
 * charges left these cases as they were, according to ticket agents' guides.
 * Kept static on purpose, so it works on a platform without internet.
 */
export const RULES_CHECKED_ON = "27 December 2026";
export const FLIGHT_RULES_URL = "https://www.dgca.gov.in/digigov-portal/Upload?flag=iframeAttachView&attachId=we1PSlOuQhYdHcwKKrm7ew%3D%3D";
export const TRAIN_RULES_URL = "https://contents.irctc.co.in/en/REFUND%20RULES%20wef%2012-Nov-15.pdf";

export type TrainTrouble = "late" | "cancelled" | "connection";
export type FlightTrouble = "cancelled" | "delayed" | "denied";
/** Scheduled flying time: up to 1 h, 1 to 2 h, 2 to 2.5 h, 2.5 to 5 h, over 5 h. */
export type FlightLength = "1" | "2" | "2.5" | "5" | "long";

export interface Help {
  /** The one thing to do first. */
  first: string;
  owed: string[];
}

export function trainHelp(trouble: TrainTrouble): Help {
  switch (trouble) {
    case "late":
      return {
        first: "If it will leave your station more than 3 hours late and you no longer want to go, file a TDR (a refund claim) on IRCTC before the train leaves.",
        owed: [
          "The full fare, with no cancellation charge, if you don't travel. This includes confirmed Tatkal tickets.",
          "Nothing under this rule if you claim after the train has left, so don't wait.",
          "With a paper ticket from the counter, hand it in at the station before the train leaves.",
        ],
      };
    case "cancelled":
      return {
        first: "If the railway cancelled the whole train, don't cancel an e-ticket yourself. The refund starts on its own.",
        owed: [
          "The full fare, back to the account you paid from.",
          "With a paper ticket from the counter, take it to a reservation counter within 72 hours of the planned departure.",
        ],
      };
    case "connection":
      return {
        first: "If your first train was late and you missed the next one, file a TDR on IRCTC within 3 hours of reaching the station.",
        owed: [
          "This only works if the two tickets were linked when you booked (a connecting journey).",
          "If they weren't linked, the second ticket follows the normal cancellation rules.",
        ],
      };
  }
}

const CANCELLED_CASH: Record<FlightLength, number> = { "1": 5000, "2": 7500, "2.5": 10000, "5": 10000, long: 10000 };
const MEALS_AFTER_HOURS: Record<FlightLength, number> = { "1": 2, "2": 2, "2.5": 2, "5": 3, long: 4 };
const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** `toldEarly`: the airline told you at least 24 hours before departure. */
export function flightHelp(trouble: FlightTrouble, length: FlightLength, toldEarly: boolean): Help {
  switch (trouble) {
    case "cancelled":
      return {
        first: "Choose one: another flight, or all your money back. The choice is yours, not the airline's.",
        owed: toldEarly
          ? ["No extra payment, because you were told at least 24 hours before."]
          : [
              `Extra money on top: ${rupees(CANCELLED_CASH[length])}, or your one-way basic fare plus fuel charge if that is less.`,
              "Meals while you wait at the airport for the other flight.",
              "No extra money if you gave no phone number or email when you booked.",
            ],
      };
    case "delayed":
      return {
        first: "Check in on time even if you know it's late. Without that, the airline owes you no meals or hotel.",
        owed: [
          `Free meals and drinks once the delay is ${MEALS_AFTER_HOURS[length]} hours or more.`,
          "On a flight within India, over 6 hours late: another flight, or a full refund.",
          "A free hotel and the ride there if it's over 24 hours late, or over 6 hours late and was due to leave between 8 pm and 3 am.",
          "No cash for the delay itself.",
        ],
      };
    case "denied":
      return {
        first: "If the flight was overbooked and you have a confirmed ticket, ask for the payment at the desk, in writing.",
        owed: [
          "Nothing extra if they put you on a flight leaving within 1 hour of yours.",
          "A flight within 24 hours: twice your one-way basic fare plus fuel charge, up to ₹10,000.",
          "A later flight: four times that, up to ₹20,000. If you refuse the other flight, you get this and your ticket money back.",
        ],
      };
  }
}
