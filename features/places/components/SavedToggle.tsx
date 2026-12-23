"use client";

import { useTrip } from "@/features/itinerary/trip/use-trip";
import { Icon } from "@/components/ui/Icon";

export function SavedToggle({ placeId, placeName }: { placeId: string; placeName: string }) {
  const { isSaved, toggleSavedPlace } = useTrip();
  const saved = isSaved(placeId);

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleSavedPlace(placeId);
      }}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${placeName} from saved places` : `Save ${placeName}`}
      className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
        saved ? "text-saffron-600" : "text-ink-soft hover:text-saffron-600"
      }`}
    >
      <Icon name="heart" filled={saved} />
    </button>
  );
}
