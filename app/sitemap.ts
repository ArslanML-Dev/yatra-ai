import { articles } from "@/lib/blog/topics";
import { todayInIndia } from "@/lib/data/festivals";
import type { MetadataRoute } from "next";
import { getDishes, dishHref } from "@/lib/data/dishes";
import { getPlaceProvider } from "@/lib/providers/provider-registry";

const SITE_URL = "https://yatra-ai-xi.vercel.app";

const STATIC_ROUTES = [
  "",
  "/explore",
  "/privacy",
  "/terms",
  "/explore/heritage",
  "/explore/food",
  "/explore/shopping",
  "/explore/parks",
  "/explore/riverfront_evening",
  "/explore/culture",
  "/explore/transport",
  "/map",
  "/trains",
  "/flights",
  "/transport",
  "/metro",
  "/essentials",
  "/kids",
  "/picks",
  "/festivals",
  "/blog",
  "/about",
  "/vendor",
  "/explore/fifty",
  "/hotels",
  "/plan",
  "/ask",
  "/saved",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const places = await getPlaceProvider("lucknow").getTripPlaces("lucknow");

  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.map((path) => ({
    url: `${SITE_URL}${path}`,
    lastModified: new Date(),
  }));

  const placeEntries: MetadataRoute.Sitemap = places.map((place) => ({
    url: `${SITE_URL}/place/${place.id}`,
    lastModified: place.retrievedAt,
  }));

  const dishEntries: MetadataRoute.Sitemap = getDishes("lucknow").map((dish) => ({ url: `${SITE_URL}${dishHref(dish)}` }));

  const stories: MetadataRoute.Sitemap = articles(todayInIndia()).map((a) => ({ url: `${SITE_URL}/blog/${a.slug}`, lastModified: a.on }));

  return [...staticEntries, ...stories, ...dishEntries, ...placeEntries];
}
