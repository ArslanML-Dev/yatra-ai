import type { MetadataRoute } from "next";

const SITE_URL = "https://yatra-ai-xi.vercel.app";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/admin", "/dashboard", "/auth/", "/track/"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
