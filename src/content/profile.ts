/**
 * Everything the site says about Mohammed comes from here, apart from the
 * products on the Portfolio face (projects.ts). Edit this file to update the
 * site; the faces read from it.
 */

export const person = {
  name: "Mohammed Shoman",
  role: "Full-stack software engineer",
  location: "London, United Kingdom",
  headline:
    "I deliver production-ready web and mobile apps end to end, from the React and Next.js front end to the Node.js and NestJS services behind it.",
  summary:
    "Five years of shipping complete products from idea to launch, including InvoisorAI, my own app on both app stores. I have also led frontend delivery and mentored developers.",
  links: {
    email: "mohammedshoman9@gmail.com",
    phone: "+44 7351 817127",
    /** Opens a WhatsApp chat with the phone number above. */
    whatsapp: "https://wa.me/447351817127",
    /** Opens the Discord profile, where people can message or add you. */
    discord: "https://discord.com/users/747733054264442921",
    linkedin: "https://www.linkedin.com/in/shomans",
    github: "https://github.com/shomans",
  },
} as const;

/** Shown inside the intro face. Every line is drawn from the CV. */
export const highlights = [
  "Delivered production-ready apps end to end, from the first commit to live users: InvoisorAI's iPhone and Android app, its API and database, the web app and the website.",
  "Set the frontend engineering standards for 7+ applications at Taawoni, and saw them adopted through code review.",
  "Built AI features end to end: GPT-powered CV analysis, and invoice extraction with Google Document AI.",
  "Worked remotely with teams in Saudi Arabia, the United States and the United Arab Emirates.",
  "Taught 240+ hours of React, Next.js, Redux and TypeScript to 60+ developers at Gaza Sky Geeks.",
  "Studying for an MSc in Data Science and Artificial Intelligence at Goldsmiths, University of London.",
];

export interface Role {
  company: string;
  /** The company's website. Its name links there, opening in a new tab. */
  url?: string;
  context: string;
  title: string;
  dates: string;
  mode: string;
  /** One line for the face of the die. */
  gist: string;
  /** The full CV bullets, shown when the face is opened. */
  points: string[];
}

/** Every job, newest first. */
export const experience: Role[] = [
  {
    company: "InvoisorAI",
    url: "https://invoisorai.com",
    context: "Independent product",
    title: "Founder and full-stack engineer",
    dates: "Mar 2026 – Sep 2026",
    mode: "Self-employed",
    gist: "An expense app that captures receipts offline and reads invoices with Document AI.",
    points: [
      "Built and launched the whole product end to end, from the mobile app to the API, web app and website. It is live on the App Store and Google Play.",
      "Built a React Native and Expo expense-management app with offline receipt capture and cloud-based invoice processing once connectivity is restored.",
      "Built NestJS APIs backed by PostgreSQL for expense management, authentication and documents.",
      "Integrated Google Document AI for invoice data extraction and RevenueCat for subscriptions.",
      "Built and deployed the product website and an expense-reporting dashboard using Next.js and TypeScript.",
    ],
  },
  {
    company: "Taawoni",
    url: "https://taawoni.com",
    context: "Yarno Information Technologies, Saudi Arabia",
    title: "Senior frontend developer",
    dates: "May 2023 – Feb 2026",
    mode: "Remote",
    gist: "Led frontend across 7+ apps, including an AI career platform and national-ID sign-in.",
    points: [
      "Led frontend delivery across multiple applications, coordinated backend integration, and contributed to architecture decisions.",
      "Established frontend engineering standards across 7+ applications and oversaw their adoption through code reviews and implementation guidance.",
      "Optimised Next.js performance using Lighthouse audits, SSR improvements, code splitting, caching and asset optimisation.",
      "Built an AI career platform end-to-end, integrating GPT for CV analysis and personalised recommendations, with print-ready exports.",
      "Implemented Nafath (Saudi national digital ID) SSO frontend flows, callback handling, and server-side authentication data processing.",
      "Built a multi-tenant university platform with configurable branding, feature toggles and RBAC.",
    ],
  },
  {
    company: "Fabric",
    url: "https://fabric.inc",
    context: "United States",
    title: "Full-stack software engineer",
    dates: "Apr 2022 – May 2023",
    mode: "Remote",
    gist: "Headless commerce features across micro-frontends and serverless AWS services.",
    points: [
      "Built and shipped features for a global headless commerce platform across React, TypeScript, micro-frontends, and backend services.",
      "Developed serverless backend services with AWS Lambda and MongoDB, and implemented event-driven flows using webhooks, SNS, and SQS.",
      "Migrated legacy React class components to functional components and reusable hooks.",
      "Wrote frontend and backend unit tests using Jest and tested React components with React Testing Library.",
    ],
  },
  {
    company: "Kiitos Technologies (TAP)",
    url: "https://kiitos.tech",
    context: "Palestine",
    title: "Software engineer",
    dates: "Feb 2022 – Apr 2022",
    mode: "Hybrid",
    gist: "React and Next.js apps with React Query, plus mentoring trainees.",
    points: [
      "Developed React and Next.js applications using TypeScript and React Query, and mentored trainees through code reviews and one-to-one sessions.",
    ],
  },
  {
    company: "Connectoo",
    context: "Dar Technologies, United Arab Emirates",
    title: "Frontend engineer",
    dates: "Mar 2021 – Feb 2022",
    mode: "Remote",
    gist: "A drag-and-drop node editor with its own undo/redo engine.",
    points: [
      "Built a node-based drag-and-drop editor, a custom undo/redo engine, and a Kanban workflow system.",
      "Implemented dashboards with granular RBAC and optimised rendering for data-heavy responsive interfaces.",
    ],
  },
];

export const teaching: Role[] = [
  {
    company: "Gaza Sky Geeks",
    url: "https://gazaskygeeks.com",
    context: "Mercy Corps, Palestine",
    title: "Python instructor (volunteer)",
    dates: "Apr 2026 – Jun 2026",
    mode: "Remote",
    gist: "Python fundamentals and problem-solving for about 25 trainees.",
    points: [
      "Taught Python fundamentals and problem-solving to approximately 25 trainees through practical exercises and debugging support.",
    ],
  },
  {
    company: "Gaza Sky Geeks",
    url: "https://gazaskygeeks.com",
    context: "Mercy Corps, Palestine",
    title: "Frontend instructor",
    dates: "Nov 2022 – Aug 2023",
    mode: "On-site, part-time",
    gist: "240+ hours of React, Next.js, Redux and TypeScript for 60+ developers.",
    points: [
      "Delivered 240+ hours of React, Next.js, Redux and TypeScript training to 60+ developers across two cohorts, including practical projects and code reviews.",
      "Developed training materials and conducted mock interviews to support trainees’ job applications.",
    ],
  },
];

export interface SkillGroup {
  name: string;
  /** The handful shown on the face. */
  top: string[];
  all: string[];
}

export const skills: SkillGroup[] = [
  {
    name: "Frontend and web",
    top: ["React", "Next.js", "TypeScript", "Tailwind CSS"],
    all: [
      "React",
      "Next.js",
      "TypeScript",
      "JavaScript",
      "Tailwind CSS",
      "Redux Toolkit",
      "React Query",
      "SSR",
      "SEO",
      "Core Web Vitals",
    ],
  },
  {
    name: "Backend and data",
    top: ["Node.js", "NestJS", "FastAPI", "PostgreSQL"],
    all: [
      "Node.js",
      "NestJS",
      "Express.js",
      "Python",
      "FastAPI",
      "REST APIs",
      "PostgreSQL",
      "MongoDB",
      "Redis",
    ],
  },
  {
    name: "Data science and AI",
    top: ["Python", "pandas", "scikit-learn", "Keras"],
    all: [
      "Python",
      "pandas",
      "NumPy",
      "scikit-learn",
      "Keras",
      "Matplotlib",
      "Seaborn",
      "OpenAI API",
      "Google Document AI",
    ],
  },
  {
    name: "Mobile",
    top: ["React Native", "Expo"],
    all: ["React Native", "Expo"],
  },
  {
    name: "Cloud and DevOps",
    top: ["AWS", "Docker", "GitHub Actions"],
    all: ["AWS", "CloudFront", "S3", "Docker", "CI/CD", "GitHub Actions", "Vercel", "Cloudflare"],
  },
  {
    name: "Architecture and security",
    top: ["Micro-frontends", "SSO", "RBAC"],
    all: ["Micro-frontends", "Module Federation", "SOLID", "SSO", "RBAC", "Multi-tenant systems"],
  },
  {
    name: "Testing",
    top: ["Jest", "Testing Library", "Cypress"],
    all: ["Jest", "React Testing Library", "Cypress"],
  },
];

export const education = [
  {
    degree: "MSc Data Science and Artificial Intelligence",
    school: "Goldsmiths, University of London",
    dates: "Sep 2026 – Sep 2027, expected",
  },
  {
    degree: "BSc Software Engineering",
    school: "University of Palestine",
    dates: "Sep 2018 – Jun 2023",
  },
];

export const languages = [
  { name: "Arabic", level: "Native" },
  { name: "English", level: "Professional working proficiency" },
];
