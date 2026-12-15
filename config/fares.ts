// Auto / e-rickshaw fare used for the "approximate fare" on each hop.
// This is an ASSUMPTION for estimates, not an official tariff — set it to
// the local rate you trust. Shown in the app as "approximate".
export const AUTO_FARE = {
  /** Flat fare covering the first `baseKm` kilometres, in ₹. */
  baseFare: 30,
  baseKm: 2,
  /** ₹ per km after the base distance. */
  perKm: 15,
  /** Round the estimate up to this many ₹. */
  roundTo: 10,
} as const;
