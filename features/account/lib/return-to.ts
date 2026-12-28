// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

/** The page to come back to after signing in, for this tab only. */
const KEY = "yatra-return-to";

export function returnHere(): void {
  try {
    sessionStorage.setItem(KEY, `${Date.now()}|${window.location.pathname}`);
  } catch {
    // Storage is off: signing in opens the last page instead.
  }
}

/** Read once. Forgotten after 15 minutes, so an abandoned sign-in can't move someone later. */
export function takeReturn(): string | null {
  try {
    const [at, path] = (sessionStorage.getItem(KEY) ?? "").split("|");
    sessionStorage.removeItem(KEY);
    return path && Date.now() - Number(at) < 15 * 60_000 ? path : null;
  } catch {
    return null;
  }
}
