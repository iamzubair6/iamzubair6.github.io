import {
  projects,
  testimonials,
  services,
  technologies,
  experiences,
} from "../src/constants/index.js";

const details: Record<
  string,
  Partial<import("./server/schema.ts").ProjectData>
> = {
  maison: {
    category: "E-commerce",
    alt: "Maison fashion storefront with department navigation and the Own the Season campaign",
    challenge:
      "How do you give a fashion storefront a new look for each campaign without rebuilding the page?",
    contribution:
      "I built Maison as an open-source storefront and CMS. Editors can reorder content blocks, while shoppers can browse collections, use a promo code and check out as guests.",
    decisions:
      "The storefront and the commerce engine are separate. Next.js renders the pages, and Medusa.js handles commerce. The Bun monorepo includes Vitest and Playwright tests.",
  },
  ouropero: {
    category: "Workflow management",
    alt: "OurOpero product overview with a workspace demo and feature navigation",
    challenge:
      "Project boards, documents, dashboards and time tracking need to work together in one workspace.",
    contribution:
      "I build the frontend of OurOpero at Raju Law, alongside my work on the firm’s HR and client management platforms.",
    decisions:
      "The frontend uses Next.js and TypeScript, with shadcn/ui for interface components and TanStack Query for server data.",
  },
};
const order = [
  "maison",
  "ouropero",
  "my-maid-support",
  "metrocem-automobiles",
  "metrocem-ispat",
  "umar-education",
  "edstructure",
  "mesmerize",
];
const original = ["ouropero", "maison", ...order.slice(2)];
export default {
  profile: {
    name: "Zubair Rahman",
    role: "Frontend Engineer",
    intro:
      "I build storefronts and business tools with React, Next.js and TypeScript.",
    about:
      "I’m a frontend software engineer based in Bangladesh. At Raju Law, I build HR and client management tools used daily by around 150 people, as well as the frontend for OurOpero. I’ve shipped more than 15 client applications, from learning platforms to online stores.",
    email: "zubair.rahman89@gmail.com",
    github: "https://github.com/iamzubair6",
    linkedin: "https://www.linkedin.com/in/iamzubair6/",
    facebook: "https://www.facebook.com/zubairrahman.dip/",
    resume: "/assets/RESUME_ZUBAIR_RAHMAN.pdf",
    resumeLabel: "Résumé",
    workLabel: "View work",
    contactLabel: "Contact me",
    workHeading: "Selected work",
    aboutHeading: "About",
    experienceHeading: "Experience",
    contactHeading: "Get in touch",
    navWork: "Work",
    layout: "Reorderable blocks",
    interaction: "Storefront controls",
    implementation: "Commerce engine",
    skills: technologies.map((t) => t.name).join(", "),
    services: services.map((t) => t.title).join(", "),
    title: "Zubair Rahman — Frontend Engineer",
    description:
      "Frontend engineer building React, Next.js and TypeScript applications in Bangladesh. Explore selected work, experience and contact details.",
    notFound: "This page doesn’t exist.",
    motion: true,
  },
  order,
  projects: Object.fromEntries(
    projects.map((p, i) => {
      const slug = original[i];
      return [
        slug,
        {
          name: p.name,
          category: [
            "Workflow management",
            "E-commerce",
            "Service booking",
            "Dealership management",
            "Manufacturing",
            "Education",
            "Learning management",
            "E-commerce",
          ][i],
          role: "Frontend development",
          description: p.description,
          stack: p.tags.map((t) => t.name).join(", "),
          cover: p.image,
          alt: p.name + " website",
          live: p.live_link,
          source: p.source_code_link,
          challenge: "",
          contribution: "",
          decisions: "",
          archived: false,
          ...details[slug],
        },
      ];
    }),
  ),
  experience: experiences.map(({ title, company_name, date, points }) => ({
    title,
    company: company_name,
    date,
    details: points.join("\n"),
  })),
  quotes: testimonials.map(({ name, company, designation, testimonial }) => ({
    name,
    company,
    designation,
    testimonial,
  })),
};
