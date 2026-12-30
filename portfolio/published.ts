import type { SiteData } from "./server/schema.ts";

export const githubOrigin = "https://iamzubair6.github.io";
export const cmsOrigin = "https://iamzubair6-github-io.pages.dev";
export const publicFeed = cmsOrigin + "/api/published";
export type Snapshot = { release: number; site: SiteData };

// Only include the public portion of the current release. Never read the draft,
// media library, session or release history tables for this endpoint.
export function published(site: SiteData, release: number): Snapshot {
  const order = site.order.filter((slug) => !site.projects[slug].archived);
  const pages = site.pages.filter((p) => p.visible);
  const shown = (name: string) =>
    site.sections.some((s) => s.visible && s.section === name);
  const experience = shown("Experience") ? site.experience : [];
  const profile = {
    ...site.profile,
    layout: "-",
    interaction: "-",
    implementation: "-",
    navWork: "-",
  };
  if (!shown("About"))
    Object.assign(profile, {
      about: "-",
      skills: "-",
      services: "-",
      aboutHeading: "-",
    });
  if (!experience.length) profile.experienceHeading = "-";
  const projects = Object.fromEntries(
    order.map((slug) => {
      const p = { ...site.projects[slug] };
      if (!p.galleryOne) p.captionOne = "";
      if (!p.galleryTwo) p.captionTwo = "";
      if (!p.galleryThree) p.captionThree = "";
      return [slug, p];
    }),
  );
  return {
    release,
    site: {
      profile,
      projects,
      order,
      pages,
      experience,
      appearance: site.appearance,
      sections: site.sections,
      quotes: shown("Recommendations") ? site.quotes : [],
      navigation: site.navigation.filter(
        (n) =>
          n.visible &&
          (n.target !== "/#work" || experience.length > 0) &&
          (n.target !== "/#about" || shown("About")) &&
          (!n.target.startsWith("/p/") ||
            pages.some((p) => "/p/" + p.slug === n.target)),
      ),
    },
  };
}
