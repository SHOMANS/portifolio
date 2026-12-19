import type { NextConfig } from "next";

// On Cloudflare's build servers, warn if the site address is missing:
// canonical URLs, social previews and the sitemap would point at localhost.
// It only warns, so the very first deploy works before the address is known.
const onCloudflare = process.env.WORKERS_CI || process.env.CF_PAGES;
if (onCloudflare && !process.env.NEXT_PUBLIC_SITE_URL) {
  console.warn(
    "\n⚠ NEXT_PUBLIC_SITE_URL is not set, so search engines and share previews will see localhost.\n" +
      "  Add it as a build variable with the site's address, e.g. https://shoman-portifolio.<your-subdomain>.workers.dev,\n" +
      "  then redeploy (Cloudflare dashboard > the Worker > Settings > Build > Variables and secrets).\n",
  );
}

const nextConfig: NextConfig = {
  // The whole site is static, so it is exported as plain files into out/
  // and served from Cloudflare's edge with no server (see wrangler.jsonc).
  output: "export",
  // There is no server to resize images, so they are served as they are:
  // already-small WebP files (see src/content/projects.ts).
  images: { unoptimized: true },
  // Don't generate AGENTS.md (notes for AI coding tools) on `next dev`.
  agentRules: false,
  // Keep the mobile social links clear in local previews.
  devIndicators: false,
};

export default nextConfig;
