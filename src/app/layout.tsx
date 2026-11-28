import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import { person } from "@/content/profile";
import { DEFAULT_THEME, THEMES, themeBootScript } from "@/lib/themes";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: `${person.name}, ${person.role.toLowerCase()}`,
  description: person.headline,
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
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
        <noscript>
          <style>{"[data-cube]{visibility:visible!important}[data-part]{display:none}"}</style>
        </noscript>
      </head>
      <body>{children}</body>
    </html>
  );
}
