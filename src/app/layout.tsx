import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import { person } from "@/content/profile";
import { SEO_DESCRIPTION, SEO_KEYWORDS, SEO_TITLE, SITE_URL } from "@/lib/site";
import { enterBootScript } from "@/lib/sound";
import { DEFAULT_THEME, THEMES, themeBootScript } from "@/lib/themes";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-sans",
  display: "swap",
});

const [firstName, ...rest] = person.name.split(" ");

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SEO_TITLE, template: `%s | ${person.name}` },
  description: SEO_DESCRIPTION,
  applicationName: person.name,
  authors: [{ name: person.name, url: SITE_URL }],
  creator: person.name,
  publisher: person.name,
  keywords: SEO_KEYWORDS,
  category: "technology",
  alternates: { canonical: "/" },
  openGraph: {
    type: "profile",
    url: "/",
    siteName: person.name,
    title: SEO_TITLE,
    description: SEO_DESCRIPTION,
    locale: "en_GB",
    firstName,
    lastName: rest.join(" "),
    username: "shomans",
  },
  twitter: {
    card: "summary_large_image",
    title: SEO_TITLE,
    description: SEO_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  // Paste the token from Google Search Console into GOOGLE_SITE_VERIFICATION.
  verification: process.env.GOOGLE_SITE_VERIFICATION
    ? { google: process.env.GOOGLE_SITE_VERIFICATION }
    : undefined,
};

export const viewport: Viewport = {
  themeColor: THEMES.find((t) => t.id === DEFAULT_THEME)?.themeColor,
  colorScheme: "dark light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The boot script may switch data-theme before React loads.
    <html
      lang="en-GB"
      className={bricolage.variable}
      data-theme={DEFAULT_THEME}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript + enterBootScript }} />
        {/* Tells search engines and profile sites these accounts are the same person. */}
        <link rel="me" href={person.links.linkedin} />
        <link rel="me" href={person.links.github} />
        <noscript>
          <style>{"[data-scene],[data-cube]{visibility:visible!important}[data-part],[data-welcome]{display:none}"}</style>
        </noscript>
      </head>
      <body>{children}</body>
    </html>
  );
}
