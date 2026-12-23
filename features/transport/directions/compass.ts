// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

/** The part of a DeviceOrientationEvent the compass reads (iOS adds webkitCompassHeading). */
export interface OrientationReading {
  alpha: number | null;
  absolute?: boolean;
  webkitCompassHeading?: number;
}

/** Compass direction the top of the screen points to, or null when the reading isn't tied to north. */
export function compassHeading(e: OrientationReading, screenAngle = 0): number | null {
  if (typeof e.webkitCompassHeading === "number" && e.webkitCompassHeading >= 0) return (e.webkitCompassHeading + screenAngle) % 360;
  if (e.absolute && e.alpha !== null) return (360 - e.alpha + screenAngle) % 360;
  return null;
}

type WithPermission = { requestPermission?: () => Promise<"granted" | "denied"> };

/** iOS shows a compass prompt, and only from inside a tap. Elsewhere this does nothing. */
export function askForCompass(): void {
  if (typeof DeviceOrientationEvent === "undefined") return;
  void (DeviceOrientationEvent as unknown as WithPermission).requestPermission?.().catch(() => {});
}

/** Calls `onHeading` as the phone turns, at most five times a second. Returns a stop function. */
export function watchCompass(onHeading: (degrees: number) => void): () => void {
  if (typeof window === "undefined") return () => {};
  let last = 0;
  const read = (event: Event) => {
    const now = Date.now();
    if (now - last < 200) return;
    const degrees = compassHeading(event as unknown as OrientationReading, window.screen.orientation?.angle ?? 0);
    if (degrees === null) return;
    last = now;
    onHeading(degrees);
  };
  // Android reports true compass readings on the "absolute" event; iOS uses the plain one.
  window.addEventListener("deviceorientationabsolute", read);
  window.addEventListener("deviceorientation", read);
  return () => {
    window.removeEventListener("deviceorientationabsolute", read);
    window.removeEventListener("deviceorientation", read);
  };
}
