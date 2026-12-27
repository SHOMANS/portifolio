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
import slashBlade from "./projects/slashsolution/blade.webp";
import slashDawn from "./projects/slashsolution/dawn.webp";
import slashMobile from "./projects/slashsolution/mobile.webp";
import slashIcon from "./projects/slashsolution/icon.png";
import slashWebsite from "./projects/slashsolution/website.webp";
import timeisHome from "./projects/timeis/home.webp";
import timeisIcon from "./projects/timeis/icon.webp";
import timeisLocked from "./projects/timeis/locked.webp";
import timeisOnboarding from "./projects/timeis/onboarding.webp";
import timeisShare from "./projects/timeis/share.webp";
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
  credit?: { label: string; source: string; license: string; licenseUrl: string };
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

const timeIsName = "time is: Reduce Distraction";
const timeIsStore = "https://apps.apple.com/app/time-is-reduce-distraction/id6840785117";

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
    tagline: "A playable redesign for a software studio.",
    links: [
      { label: "Website", href: "https://slashsolution.com" },
      { label: "Try the order desk", href: "https://slashsolution.com/#work" },
    ],
    screens: [
      {
        light: slashMobile,
        dark: slashMobile,
        caption: "Code rain",
        alt: "A samurai under falling green code above the headline Cut the busywork.",
      },
      {
        light: slashBlade,
        dark: slashBlade,
        caption: "The sword draw",
        alt: "A katana sliding out of its sheath as the page describes entering an order twice.",
      },
      {
        light: slashDawn,
        dark: slashDawn,
        caption: "Beyond the gate",
        credit: {
          label: "Ronin by vinish.dev, adapted",
          source: "https://vinish.dev/free-3d-models/samurai-and-ninja",
          license: "CC BY 4.0",
          licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
        },
        alt: "The samurai overlooks a mountain valley at sunrise beside One order. Two views.",
      },
    ],
    website: {
      light: slashWebsite,
      dark: slashWebsite,
      caption: "Slash Solution · Redesign preview",
      alt: "Cut the busywork. A samurai in a rain-soaked city looks up through falling code.",
    },
    about:
      "In the new design, each gate in a 3D corridor represents a step in processing a bakery order. Cut through the paperwork, turn the lock with the sword and see how one order feeds both the kitchen and the delivery route.",
    features: [
      "Scroll through the story or take control with WASD, Space and the mouse",
      "Play the sequence with sound or choose reduced motion",
      "Move a sample order to delivery and watch the driver’s route update",
    ],
    stack: ["Next.js", "TypeScript", "Three.js", "WebGL", "GSAP"],
  },
  {
    name: timeIsName,
    url: timeIsStore,
    icon: { light: timeisIcon, dark: timeisIcon },
    tagline: "Set a time limit for distracting apps and see how long you can stick to it.",
    role: "Designer and developer",
    status: "Live on the App Store for iPhone, with Android in development",
    links: [
      { label: "App Store", href: timeIsStore },
      { label: "App support", href: "https://timeis.slashsolution.com/" },
    ],
    screens: [
      {
        light: timeisHome,
        dark: timeisHome,
        caption: "Time remaining",
        alt: "A green ring shows eight minutes left for three social apps and a seven-day streak.",
      },
      {
        light: timeisLocked,
        dark: timeisLocked,
        caption: "Locked until reset",
        alt: "The social apps are locked, with a countdown of 24 minutes and 39 seconds until the next reset.",
      },
      {
        light: timeisShare,
        dark: timeisShare,
        caption: "Share a streak",
        alt: "A pixel character celebrates a full week within the limit and offers to share the milestone.",
      },
      {
        light: timeisRule,
        dark: timeisRule,
        caption: "A shared limit",
        alt: "Three apps share a 20-minute limit that resets every six hours.",
      },
      {
        light: timeisUnlock,
        dark: timeisUnlock,
        caption: "Temporary access",
        alt: "Options to borrow five minutes or purchase a temporary unlock for 5, 15 or 30 minutes.",
      },
      {
        light: timeisOnboarding,
        dark: timeisOnboarding,
        caption: "Getting started",
        alt: "The pixel hourglass and a welcome screen introducing app limits.",
      },
    ],
    about:
      "Give three social apps 20 minutes between them every six hours. Spend eight minutes in one and you have twelve left across all three. When the time runs out, the apps lock until the next reset.",
    built: [
      "I designed the screens and built the shared iPhone and Android app in React Native and Expo.",
      "I wrote native modules in Swift and Kotlin to track usage and enforce limits, including Apple’s Screen Time integration and the Android lock screen.",
      "I built the countdown widgets, streak sharing and in-app purchases for temporary access.",
    ],
    features: [
      "Choose a limit from five minutes to four hours and reset it every 2, 4, 6, 12 or 24 hours.",
      "Queue changes to a rule for the next reset, with the option to undo them.",
      "Borrow five minutes once a day in exchange for skipping the next reset, or buy a short unlock.",
      "Track consecutive days within the limit and share milestones with friends.",
    ],
    stack: ["React Native", "Expo", "TypeScript", "Swift", "Kotlin", "Screen Time API", "WidgetKit", "Zustand"],
  },
];
