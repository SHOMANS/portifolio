import type { MetadataRoute } from "next";
import { person } from "@/content/profile";
import { SEO_DESCRIPTION } from "@/lib/site";
import { BRAND } from "@/lib/brand";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${person.name}, ${person.role.toLowerCase()}`,
    short_name: "M. Shoman",
    description: SEO_DESCRIPTION,
    start_url: "/",
    display: "standalone",
    background_color: BRAND.void,
    theme_color: BRAND.void,
    lang: "en-GB",
    categories: ["portfolio", "technology"],
    icons: [
      { src: "/icon/192", sizes: "192x192", type: "image/png" },
      { src: "/icon/512", sizes: "512x512", type: "image/png" },
      { src: "/icon/512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
