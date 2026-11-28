import { ImageResponse } from "next/og";
import { DieFaceIcon } from "@/lib/brand";

/** Favicon and the icons the web manifest points to. */
const SIZES = [32, 48, 192, 512];

export const dynamic = "force-static";

export function generateImageMetadata() {
  return SIZES.map((size) => ({
    id: String(size),
    size: { width: size, height: size },
    contentType: "image/png",
  }));
}

export default async function Icon({ id }: { id: Promise<string | number> }) {
  const size = Number(await id);
  return new ImageResponse(<DieFaceIcon size={size} />, { width: size, height: size });
}
