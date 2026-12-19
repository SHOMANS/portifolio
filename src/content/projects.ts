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
import slashIcon from "./projects/slashsolution/icon.png";
import slashWebsite from "./projects/slashsolution/website.webp";
import timeisHome from "./projects/timeis/home.webp";
import timeisIcon from "./projects/timeis/icon.webp";
import timeisLocked from "./projects/timeis/locked.webp";
import timeisRule from "./projects/timeis/rule.webp";
import timeisUnlock from "./projects/timeis/unlock.webp";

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
  role?: string;
  /** Where it stands today. */
  status?: string;
  /** Buttons inside the die, each opening in a new tab. */
  links: { label: string; href: string }[];
  /** Phone screenshots. The first three are on the face; all of them are inside. */
  screens: Screenshot[];
  /** A screenshot of its website, at the foot of the page inside. */
  website?: Screenshot;
  /** What it is, in a short paragraph. */
  about: string;
  built?: string[];
  features: string[];
  stack?: string[];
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
  {
    name: "Slash Solution",
    url: "https://slashsolution.com",
    icon: { light: slashIcon, dark: slashIcon },
    tagline: "An interactive website for a custom software studio.",
    links: [
      { label: "Website", href: "https://slashsolution.com" },
      { label: "Try the demo", href: "https://slashsolution.com/#work" },
    ],
    screens: [],
    website: {
      light: slashWebsite,
      dark: slashWebsite,
      caption: "Slash Solution · slashsolution.com",
      alt: "Slash Solution homepage with a samurai framed by an ink landscape and a red sun.",
    },
    about:
      "Follow a bakery order from the kitchen to the delivery van. In the demo, moving an order out for delivery adds it to the driver’s route, so nobody has to type it twice.",
    features: [
      "A scroll-driven introduction with optional sound and reduced motion",
      "A working order desk with sample orders and a live delivery list",
      "Case studies for InvoisorAI and time is",
    ],
  },
  {
    name: "time is",
    url: "https://timeis.slashsolution.com",
    icon: { light: timeisIcon, dark: timeisIcon },
    tagline: "Give the apps that eat your day a time limit.",
    role: "Designer and developer",
    status: "Live on the App Store, and coming soon to Android",
    links: [
      { label: "Website", href: "https://timeis.slashsolution.com" },
      {
        label: "App Store",
        href: "https://apps.apple.com/app/time-is-reduce-distraction/id6840785117",
      },
    ],
    screens: [
      {
        light: timeisHome,
        dark: timeisHome,
        caption: "Home",
        alt: "time is home screen: 8 minutes left of the limit on social apps, and the time until the next reset.",
      },
      {
        light: timeisLocked,
        dark: timeisLocked,
        caption: "Time is up",
        alt: "time is lock screen: the time is used up, so the apps stay locked until the next reset.",
      },
      {
        light: timeisUnlock,
        dark: timeisUnlock,
        caption: "Need it now?",
        alt: "Options to unlock for 5, 15 or 30 minutes, or borrow 5 minutes for free.",
      },
      {
        light: timeisRule,
        dark: timeisRule,
        caption: "A rule",
        alt: "A rule: 20 minutes every 6 hours for Instagram, TikTok and YouTube.",
      },
    ],
    about:
      "You decide how much time your distracting apps get while you're thinking clearly. When it's used up, they lock until the next reset. Waiting is free; if you can't wait, you can borrow five minutes or pay for a short unlock. No account, no ads, and everything stays on the phone.",
    built: [
      "The iPhone app in React Native and Expo, from the first design to the App Store.",
      "A native Screen Time module that uses Apple's FamilyControls, ManagedSettings and DeviceActivity to lock the chosen apps.",
      "The rules engine: time windows, resets, streaks, changes that wait until the next reset, and the free 'borrow 5 minutes'.",
      "In-app purchases for short unlocks, and the app's website.",
    ],
    features: [
      "Limits apps, whole categories and websites picked with Apple's Screen Time picker",
      "Limits from 5 minutes to 4 hours, coming back every 2, 4, 6 or 12 hours, or once a day",
      "Locks the apps when the time runs out, until the next reset",
      "Pausing or editing a rule waits until the next reset, so it can't be switched off in a weak moment",
      "Keeps a streak of days within your limits",
      "No account, no ads and no tracking",
    ],
    stack: ["React Native", "Expo", "TypeScript", "Swift", "Screen Time API", "zustand"],
  },
];
