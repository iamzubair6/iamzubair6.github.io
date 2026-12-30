import { z } from "zod";
const short = z.string().trim().min(1).max(140),
  body = z.string().max(4000),
  text = body.trim().min(1);
const link = z.url({ protocol: /^https$/ }).max(1024);
const media = /^\/media\/[a-f0-9-]{36}$/;
const image = z
  .string()
  .regex(
    /^\/assets\/(dusk\.webp|maison\.png|ouropero\.png|Screenshot_(1|10|17|18|19|20)\.(png|webp))$/,
  )
  .or(z.string().regex(media));
export const Slug = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  .max(70)
  .refine(
    (s) =>
      ![
        "constructor",
        "prototype",
        "profile",
        "navigation",
        "pages",
        "appearance",
        "sections",
        "order",
        "experience",
        "quotes",
      ].includes(s),
  );
const seo = {
  seoTitle: z.string().trim().max(140).default(""),
  seoDescription: z.string().trim().max(320).default(""),
  noIndex: z.boolean().default(false),
};
export const Project = z.strictObject({
  ...seo,
  name: short,
  category: short,
  role: short,
  description: text,
  stack: text,
  alt: short,
  cover: image,
  live: link.or(z.literal("")),
  source: link.or(z.literal("")),
  challenge: body,
  contribution: body,
  decisions: body,
  galleryOne: image.or(z.literal("")).default(""),
  galleryTwo: image.or(z.literal("")).default(""),
  galleryThree: image.or(z.literal("")).default(""),
  captionOne: body.default(""),
  captionTwo: body.default(""),
  captionThree: body.default(""),
  archived: z.boolean(),
});
export const galleryKeys = ["One", "Two", "Three"] as const;
const pageSlug = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  .max(64);
export const fields = {
  pages: z
    .array(
      z.strictObject({
        slug: pageSlug,
        ...seo,
        title: short,
        description: text,
        body: text,
        visible: z.boolean(),
      }),
    )
    .max(25)
    .refine(
      (p) => new Set(p.map((x) => x.slug)).size === p.length,
      "Choose a unique address for every page",
    )
    .default([]),
  appearance: z
    .strictObject({
      palette: z.enum(["Dusk", "Glacier", "Amber"]),
      typography: z.enum(["Space Grotesk", "System", "Editorial"]),
      motionSpeed: z.enum(["Slow", "Normal", "Fast"]),
    })
    .default({
      palette: "Dusk",
      typography: "Space Grotesk",
      motionSpeed: "Normal",
    }),
  sections: z
    .array(
      z.strictObject({
        section: z.enum(["About", "Experience", "Recommendations"]),
        visible: z.boolean(),
      }),
    )
    .length(3)
    .refine((v) => new Set(v.map((x) => x.section)).size === 3)
    .default([
      { section: "About", visible: true },
      { section: "Experience", visible: true },
      { section: "Recommendations", visible: true },
    ]),
  profile: z.strictObject({
    name: short,
    role: short,
    intro: text,
    about: text,
    email: z.email(),
    github: link,
    linkedin: link,
    facebook: link,
    resume: z
      .literal("/assets/RESUME_ZUBAIR_RAHMAN.pdf")
      .or(z.string().regex(media)),
    resumeLabel: short,
    workLabel: short,
    contactLabel: short,
    workHeading: short,
    aboutHeading: short,
    experienceHeading: short,
    contactHeading: short,
    navWork: short,
    layout: short,
    interaction: short,
    implementation: short,
    skills: text,
    services: text,
    title: short,
    description: text,
    workSeoTitle: seo.seoTitle,
    workSeoDescription: seo.seoDescription,
    notFound: short,
    motion: z.boolean(),
  }),
  navigation: z
    .array(
      z.strictObject({
        label: z.string().trim().min(1).max(18),
        target: z
          .enum(["/#projects", "/#about", "/#work", "#contact", "/", "/work"])
          .or(z.string().regex(/^\/p\/[a-z0-9]+(-[a-z0-9]+)*$/)),
        visible: z.boolean(),
      }),
    )
    .max(6)
    .default(() => [
      { label: "Work", target: "/#projects" as const, visible: true },
      { label: "About", target: "/#about" as const, visible: true },
      { label: "Experience", target: "/#work" as const, visible: true },
      { label: "Contact", target: "#contact" as const, visible: true },
    ]),
  order: z.array(Slug).max(60),
  experience: z
    .array(
      z.strictObject({
        title: short,
        company: short,
        date: short,
        details: text,
      }),
    )
    .max(30),
  quotes: z
    .array(
      z.strictObject({
        name: short,
        company: short,
        designation: short,
        testimonial: text,
      }),
    )
    .max(30),
};
export const Site = z
  .strictObject({ ...fields, projects: z.record(Slug, Project) })
  .refine(
    (s) =>
      s.navigation.every(
        (n) =>
          !n.target.startsWith("/p/") ||
          s.pages.some((p) => "/p/" + p.slug === n.target),
      ),
    "Remove the navigation link before deleting or renaming a linked page",
  )
  .refine(
    (s) =>
      s.order.length === Object.keys(s.projects).length &&
      new Set(s.order).size === s.order.length &&
      s.order.every((k) => Object.hasOwn(s.projects, k)),
    "Check the project order",
  );
export type SiteData = z.infer<typeof Site>;
export type ProjectData = z.infer<typeof Project>;
export function applyDraft(site: SiteData, key: string, value: unknown) {
  if (Object.hasOwn(fields, key)) Object.assign(site, { [key]: value });
  else {
    if (!Object.hasOwn(site.projects, key)) site.order.push(key);
    site.projects[key] = Project.parse(value);
  }
  return site;
}
export function mediaIn(site: SiteData, includeArchived = false) {
  const refs = new Map<string, "image" | "pdf">();
  if (media.test(site.profile.resume))
    refs.set(site.profile.resume.slice(7), "pdf");
  for (const project of Object.values(site.projects)) {
    if (!includeArchived && project.archived) continue;
    for (const src of [
      project.cover,
      ...galleryKeys.map((k) => project[`gallery${k}`]),
    ])
      if (src && media.test(src)) refs.set(src.slice(7), "image");
  }
  return refs;
}
