/**
 * The browser's "install this app" offer, kept for the whole visit. Chrome,
 * Edge and Samsung Internet fire `beforeinstallprompt` once, early, so it is
 * caught here and any install button can use it later. Safari has no such
 * event: buttons show "Add to Home Screen" steps there instead.
 */

export interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

type Snapshot = { prompt: InstallPromptEvent | null; installed: boolean };

let snapshot: Snapshot = { prompt: null, installed: false };
const listeners = new Set<() => void>();
const emit = (next: Snapshot) => {
  snapshot = next;
  listeners.forEach((l) => l());
};

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    emit({ ...snapshot, prompt: e as InstallPromptEvent });
  });
  window.addEventListener("appinstalled", () => emit({ prompt: null, installed: true }));
}

const SERVER: Snapshot = { prompt: null, installed: false };

export const installStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  get: () => snapshot,
  getServer: () => SERVER,
};

/** Shows the browser's install dialog. Returns true when the person installed. */
export async function promptInstall(): Promise<boolean> {
  const p = snapshot.prompt;
  if (!p) return false;
  await p.prompt();
  const accepted = (await p.userChoice).outcome === "accepted";
  emit({ prompt: null, installed: accepted || snapshot.installed });
  return accepted;
}

export const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
export const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

/** Shares the app with the phone's share sheet, or copies the link. */
export async function shareApp(): Promise<"shared" | "copied" | "failed"> {
  const data = {
    title: "Yatranama",
    text: "Yatranama: your personalised AI travel companion. Plans, hotels, fair fares and SOS in one app.",
    url: window.location.origin,
  };
  try {
    if (navigator.share) {
      await navigator.share(data);
      return "shared";
    }
    await navigator.clipboard.writeText(data.url);
    return "copied";
  } catch {
    return "failed";
  }
}
