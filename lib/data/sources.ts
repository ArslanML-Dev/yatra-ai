import type { Source } from "@/types/source";

export const sources: Source[] = [
  {
    id: "wikipedia",
    label: "Wikipedia",
    url: "https://en.wikipedia.org",
  },
  {
    id: "wikimedia-commons",
    label: "Wikimedia Commons",
    url: "https://commons.wikimedia.org",
  },
  {
    id: "openstreetmap",
    label: "OpenStreetMap",
    url: "https://www.openstreetmap.org",
  },
  {
    id: "up-tourism",
    label: "UP Tourism (Official)",
    url: "https://uptourism.gov.in",
  },
  {
    id: "incredible-india",
    label: "Incredible India (Official)",
    url: "https://www.incredibleindia.gov.in",
  },
  { id: "overture", label: "Overture Maps, open map data", url: "https://overturemaps.org" },
  { id: "tornos", label: "Tornos India", url: "https://tornos.in" },
  { id: "ramaarya", label: "Rama Arya's notes on Lucknow's old precinct", url: "https://ramaarya.blog" },
  { id: "knocksense", label: "Knocksense Lucknow", url: "https://www.knocksense.com" },
  { id: "shilpgram", label: "Archohm, the architects of Shilpgram", url: "https://www.gooood.cn" },
  {
    id: "team-research",
    label: "Team field research",
  },
];

export function getSource(id: string): Source | undefined {
  return sources.find((s) => s.id === id);
}
