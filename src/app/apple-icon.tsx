import { ImageResponse } from "next/og";
import { siteIcon } from "@/lib/brand";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";
export const dynamic = "force-static";

/** Home-screen icon on iPhone and iPad. */
export default async function AppleIcon() {
  return new ImageResponse(await siteIcon(180), size);
}
