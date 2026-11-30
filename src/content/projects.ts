import type { StaticImageData } from "next/image";
import categoriesDark from "./projects/invoisorai/categories-dark.webp";
import categoriesLight from "./projects/invoisorai/categories-light.webp";
import homeDark from "./projects/invoisorai/home-dark.webp";
import homeLight from "./projects/invoisorai/home-light.webp";
import iconDark from "./projects/invoisorai/icon-dark.webp";
import iconLight from "./projects/invoisorai/icon-light.webp";
import receiptDark from "./projects/invoisorai/receipt-dark.webp";
import receiptLight from "./projects/invoisorai/receipt-light.webp";
import scanningDark from "./projects/invoisorai/scanning-dark.webp";
import scanningLight from "./projects/invoisorai/scanning-light.webp";
import signinDark from "./projects/invoisorai/signin-dark.webp";
import signinLight from "./projects/invoisorai/signin-light.webp";
import websiteDark from "./projects/invoisorai/website-dark.webp";
import websiteLight from "./projects/invoisorai/website-light.webp";

/**
 * The products on the Portfolio face. Images live next to this file in
 * projects/<name>/ as WebP: phone screenshots about 400px wide, the website
 * screenshot about 1200px wide.
 */

/**
 * The same image in light and dark mode. The light one shows under the
 * Ivory colour theme, the dark one under the others.
 */
export interface Themed {
  light: StaticImageData;
  dark: StaticImageData;
}

export interface Screenshot extends Themed {
  /** Shown under the screenshot inside the die. */
  caption: string;
  /** What the screenshot shows, for screen readers and image search. */
  alt: string;
}

export interface Project {
  name: string;
  url: string;
  icon: Themed;
  /** One line under the name. */
  tagline: string;
  /** Your part in it. */
  role: string;
  /** Where it stands today. */
  status: string;
  /** Buttons inside the die, each opening in a new tab. */
  links: { label: string; href: string }[];
  /** Phone screenshots. The first three are on the face; all of them are inside. */
  screens: Screenshot[];
  /** A screenshot of its website, at the foot of the page inside. */
  website?: Screenshot;
  /** What it is, in a short paragraph. */
  about: string;
  built: string[];
  features: string[];
  stack: string[];
}

export const projects: Project[] = [
  {
    name: "InvoisorAI",
    url: "https://invoisorai.com",
    icon: { light: iconLight, dark: iconDark },
    tagline: "An AI receipt and invoice scanner for freelancers and small businesses.",
    role: "Founder and full-stack engineer",
    status: "Built end to end, and live on the App Store and Google Play",
    links: [
      { label: "Website", href: "https://invoisorai.com" },
      { label: "App Store", href: "https://apps.apple.com/app/invoisorai/id6779750615" },
      {
        label: "Google Play",
        href: "https://play.google.com/store/apps/details?id=com.slashsolution.invoisorai",
      },
      { label: "Web app", href: "https://app.invoisorai.com" },
    ],
    screens: [
      {
        light: homeLight,
        dark: homeDark,
        caption: "Home",
        alt: "InvoisorAI home screen: this month's spending, the monthly budget, and quick actions for scanning and adding receipts.",
      },
      {
        light: scanningLight,
        dark: scanningDark,
        caption: "Scanning a receipt",
        alt: "InvoisorAI scanning a receipt: reading it, then extracting line items, identifying the merchant, categorising items and cross-checking totals.",
      },
      {
        light: receiptLight,
        dark: receiptDark,
        caption: "A scanned receipt",
        alt: "A receipt InvoisorAI has read: the store, the total, how it was paid, the VAT and receipt numbers, and each item with its category.",
      },
      {
        light: categoriesLight,
        dark: categoriesDark,
        caption: "Categories",
        alt: "InvoisorAI categories: this month's spending in each category, from food and groceries to beauty and personal care.",
      },
      {
        light: signinLight,
        dark: signinDark,
        caption: "Sign in",
        alt: "InvoisorAI sign-in screen reading 'Every receipt, understood.', with Google, Apple and email sign-in.",
      },
    ],
    website: {
      light: websiteLight,
      dark: websiteDark,
      caption: "The website, invoisorai.com",
      alt: "The InvoisorAI website: 'Every receipt, understood.', with App Store and Google Play buttons beside the app's home screen.",
    },
    about:
      "Snap a receipt or invoice, or paste its text, and InvoisorAI reads the merchant, date, line items, tax and total, checks that the numbers add up, and files every item under a category. Over time it shows where your money goes: by store, by category, and against a monthly budget.",
    built: [
      "All of it, end to end, from the first commit to launch on both app stores.",
      "The iPhone and Android app in React Native and Expo. It captures receipts offline and processes them once you are back online.",
      "The NestJS API and PostgreSQL database behind expenses, sign-in and documents.",
      "Receipt and invoice extraction with Google Document AI, and subscriptions through RevenueCat.",
      "The website and the expense-reporting web app, in Next.js and TypeScript.",
    ],
    features: [
      "Scans receipts and invoices from a photo, the gallery or pasted text",
      "Cross-checks items, tax, discounts and totals before saving",
      "Suggests a category for every item, and catches duplicate receipts",
      "Shows spending by day, week, month and year, with budget alerts",
      "Exports expense reports to Excel and PDF",
      "Works in about 160 currencies and 195 regions",
    ],
    stack: [
      "React Native",
      "Expo",
      "TypeScript",
      "NestJS",
      "PostgreSQL",
      "Google Document AI",
      "RevenueCat",
      "Next.js",
    ],
  },
];
