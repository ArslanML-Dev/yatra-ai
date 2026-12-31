// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

export const VENDOR_KINDS = [
  { id: "food", label: "Food and drink" },
  { id: "craft", label: "Craft or workshop" },
  { id: "stay", label: "Homestay" },
  { id: "guide", label: "Guide" },
  { id: "ride", label: "Rickshaw or cab" },
  { id: "shop", label: "Shop" },
] as const;
export type VendorKind = (typeof VENDOR_KINDS)[number]["id"];
export const kindLabel = (id: VendorKind) => VENDOR_KINDS.find((k) => k.id === id)?.label ?? "Business";

export interface Vendor {
  id: string; name: string; vpa: string; category: VendorKind; city: string; hours: string; about: string;
  state: "new" | "paid" | "verified" | "expired"; since: string | null; stars: number | null; rated: number;
}
/** What only the owner sees. Money in paise. */
export interface VendorNumbers extends Vendor { scans: number; bookings: number; revenue: number; coming: number }

export const VENDOR_PROBLEMS: Record<string, string> = {
  text: "Something there can't be used. Check the UPI ID, and leave out links and phone numbers from the name and description.",
  twice: "This UPI ID is already listed, or this phone has three listings.",
  photo: "Add three photos. If one fails, try another.",
  full: "The list is full for now. Try again next week.",
};
export const rupees = (paise: number) => `₹${(paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
/** Works where the page's script does: the confirm link and the owner's page carry their secret after #, which never reaches a server log. */
export const manageLink = (site: string, id: string, key: string) => `${site}/vendor/${id}/manage#${key}`;
export const confirmLink = (site: string, id: string, key: string) => `${site}/vendor/${id}/manage#confirm=${key}`;
export const confirmWords = (name: string, link: string) => `Namaste! We sent ₹1 to ${name} from Yatranama. If it reached you, open this to put your listing up: ${link}`;
