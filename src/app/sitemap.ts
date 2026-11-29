import type { MetadataRoute } from "next";
import { CONTENT_UPDATED, SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

/** One page: the die. Sections are faces of it, reached by #hash. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: `${SITE_URL}/`,
      lastModified: new Date(CONTENT_UPDATED),
      changeFrequency: "monthly",
      priority: 1,
      images: [`${SITE_URL}/opengraph-image`],
    },
  ];
}
