import { ESSENTIAL_CATEGORIES, type EssentialCategory } from "@/types/essentials";
import { formatEssentialCategoryLabel } from "@/lib/utils/format";
import type { IconName } from "@/components/ui/icon-paths";
import { Icon } from "@/components/ui/Icon";

const ICON: Record<EssentialCategory, IconName> = {
  food: "food", atm: "card", pharmacy: "pill", hospital: "hospital", grocery: "cart", toilet: "toilet",
  shop: "shop", mall: "mall", kids: "wheel", gym: "gym", police: "shield", hotel: "bed",
};

/** What are you looking for? One answer at a time, and none until the visitor gives it. */
export function EssentialsPicker({ value, onPick }: { value: EssentialCategory | null; onPick: (category: EssentialCategory) => void }) {
  return (
    <div className="cells picker" role="group" aria-label="What are you looking for?">
      {ESSENTIAL_CATEGORIES.map((category) => (
        <button key={category} type="button" aria-pressed={category === value} onClick={() => onPick(category)} className="cell">
          <Icon name={ICON[category]} className="mx-auto mb-1.5 block h-7 w-7" />
          {formatEssentialCategoryLabel(category)}
        </button>
      ))}
    </div>
  );
}
