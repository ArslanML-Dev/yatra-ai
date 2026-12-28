"use client";

import { useTrip } from "@/features/itinerary/trip/use-trip";
import { Icon } from "@/components/ui/Icon";
import { toast } from "@/components/ui/Toasts";
import { countLove } from "../loves";

export function SavedToggle({ placeId, placeName }: { placeId: string; placeName: string }) {
  const { isSaved, toggleSavedPlace, setSaved } = useTrip();
  const saved = isSaved(placeId);

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleSavedPlace(placeId);
        countLove([placeId], !saved);
        if (saved)
          toast(`${placeName} removed from saved`, {
            undo: () => {
              setSaved([placeId], true);
              countLove([placeId], true);
            },
          });
      }}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${placeName} from saved places` : `Save ${placeName}`}
      className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
        saved ? "text-saffron-600" : "text-ink-soft hover:text-saffron-600"
      }`}
    >
      <span className="heart relative" data-full={saved || undefined}>
        <Icon name="heart" />
        <span aria-hidden="true" className="heart-fill absolute inset-0"><Icon name="heart" filled /></span>
      </span>
    </button>
  );
}
