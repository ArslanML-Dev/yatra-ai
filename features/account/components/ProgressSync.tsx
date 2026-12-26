"use client";

import { useEffect, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { useTrip } from "@/features/itinerary/trip/use-trip";
import { contactsStore, senderNameStore } from "@/features/emergency/lib/emergency-storage";
import { toast } from "@/components/ui/Toasts";
import { accountStore, sessionEnded, type Progress } from "../lib/account";

/**
 * While signed in, saves the trip, saved places and the current page to the
 * account a moment after each change. Renders nothing.
 */
export function ProgressSync() {
  const account = useSyncExternalStore(accountStore.subscribe, accountStore.get, accountStore.getServer);
  const { trip, savedPlaceIds, hydrated } = useTrip();
  const pathname = usePathname();
  const sosContacts = useSyncExternalStore(contactsStore.subscribe, contactsStore.get, contactsStore.getServer);
  const sosName = useSyncExternalStore(senderNameStore.subscribe, senderNameStore.get, senderNameStore.getServer);

  useEffect(() => {
    if (!account || !hydrated) return;
    const timer = setTimeout(() => {
      const progress: Progress = {
        trip: trip ?? undefined,
        savedPlaceIds,
        lastPath: pathname + window.location.search,
        sosContacts,
        sosName,
        updatedAt: new Date().toISOString(),
      };
      void fetch("/api/progress", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ progress }),
        keepalive: true,
      })
        .then((res) => {
          if (res.status !== 401) return;
          sessionEnded();
          toast("You're signed out on this device. Log in to keep saving to your account.", { bad: true });
        })
        .catch(() => {});
    }, 1500);
    return () => clearTimeout(timer);
  }, [account, hydrated, trip, savedPlaceIds, pathname, sosContacts, sosName]);

  return null;
}
