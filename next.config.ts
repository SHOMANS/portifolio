import type { NextConfig } from "next";

// On Cloudflare's build servers, stop if the site address is missing:
// canonical URLs, social previews and the sitemap would point at localhost.
const onCloudflare = process.env.WORKERS_CI || process.env.CF_PAGES;
if (onCloudflare && !process.env.NEXT_PUBLIC_SITE_URL) {
  throw new Error(
    "Set the NEXT_PUBLIC_SITE_URL build variable to the site's address, e.g. " +
      "https://mohammed-shoman.<your-subdomain>.workers.dev or your own domain " +
      "(Cloudflare dashboard > the Worker > Settings > Build > Variables and secrets).",
  );
}

const nextConfig: NextConfig = {
  // The whole site is static, so it is exported as plain files into out/
  // and served from Cloudflare's edge with no server (see wrangler.jsonc).
  output: "export",
};

export default nextConfig;
