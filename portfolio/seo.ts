import { githubOrigin, cmsOrigin } from "./published.ts";
import type { SiteData, ProjectData } from "./server/schema.ts";

export const canonicalUrl = (path: string) =>
  githubOrigin + (path === "/" ? "/" : path + "/");
export const robots =
  "User-agent: *\nAllow: /\nSitemap: " + githubOrigin + "/sitemap.xml\n";

export function publicPaths(site: SiteData, searchableOnly = false) {
  return [
    "/",
    "/work",
    ...site.order
      .filter(
        (k) =>
          !site.projects[k].archived &&
          !(searchableOnly && site.projects[k].noIndex),
      )
      .map((k) => "/work/" + k),
    ...site.pages
      .filter((p) => p.visible && !(searchableOnly && p.noIndex))
      .map((p) => "/p/" + p.slug),
  ];
}

export function sitemap(site: SiteData) {
  // Both slug schemas allow only lowercase ASCII letters, numbers and hyphens.
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    publicPaths(site, true)
      .map((path) => "<url><loc>" + canonicalUrl(path) + "</loc></url>")
      .join("\n") +
    "\n</urlset>\n"
  );
}

function summary(value: string) {
  const content = value.replace(/\s+/g, " ").trim();
  // Preserve the final words of a short sentence instead of clipping them.
  if (
    content.length <= 165 ||
    (content.length <= 185 && /[.!?]$/.test(content))
  )
    return content;
  const prefix = Array.from(content).slice(0, 162).join("");
  const sentence = prefix.lastIndexOf(". ");
  return sentence > 85
    ? prefix.slice(0, sentence + 1)
    : prefix.replace(/\s+\S*$/, "") + "…";
}

export function metadata(
  site: SiteData,
  path: string,
  item?: ProjectData,
  page?: SiteData["pages"][number],
) {
  const p = site.profile,
    home = path === "/",
    index = path === "/work";
  const title = home
    ? p.title
    : index
      ? p.workSeoTitle || "Frontend projects — " + p.name
      : item
        ? item.seoTitle ||
          item.name +
            (item.name.toLowerCase().endsWith(item.category.toLowerCase())
              ? ""
              : " · " + item.category) +
            " — " +
            p.name
        : page?.seoTitle || (page?.title || p.notFound) + " — " + p.name;
  const projects = site.order.filter(
    (k) => !site.projects[k].archived && !site.projects[k].noIndex,
  );
  const names = projects.slice(0, 3).map((k) => site.projects[k].name);
  const description = home
    ? p.description
    : index
      ? p.workSeoDescription ||
        summary(
          "Explore frontend projects by " +
            p.name +
            (names.length
              ? ", including " + new Intl.ListFormat("en").format(names)
              : "") +
            ". See the role and technology stack behind each project.",
        )
      : item
        ? item.seoDescription ||
          summary(
            item.description.length > 165 && item.contribution
              ? item.contribution
              : item.description,
          )
        : page
          ? page.seoDescription || summary(page.description)
          : "";
  const url = canonicalUrl(path),
    root = canonicalUrl("/"),
    work = canonicalUrl("/work");
  const upload = item?.cover.startsWith("/media/");
  const cover =
    item && item.cover !== "/assets/dusk.webp"
      ? item.cover + ".social.jpg"
      : "/assets/portfolio.social.jpg";
  const image = upload ? cmsOrigin + item!.cover : githubOrigin + cover;
  const alt = item?.alt || "ZR monogram over the water at dusk";
  const person = {
    "@type": "Person",
    "@id": root + "#person",
    name: p.name,
    url: root,
    jobTitle: p.role,
    description: p.intro,
    sameAs: [p.github, p.linkedin, p.facebook],
  };
  const website = {
    "@type": "WebSite",
    "@id": root + "#website",
    name: p.name,
    url: root,
    author: { "@id": person["@id"] },
  };
  const trail = [{ name: "Home", item: root }];
  if (item) trail.push({ name: p.workHeading, item: work });
  if (!home)
    trail.push({ name: item?.name || page?.title || p.workHeading, item: url });
  const breadcrumb = {
    "@type": "BreadcrumbList",
    "@id": url + "#breadcrumb",
    itemListElement: trail.map((step, i) => ({
      "@type": "ListItem",
      position: i + 1,
      ...step,
    })),
  };
  const mainEntity = home
    ? { "@id": person["@id"] }
    : index
      ? {
          "@type": "ItemList",
          itemListElement: projects.map((k, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: site.projects[k].name,
            url: canonicalUrl("/work/" + k),
          })),
        }
      : item
        ? {
            "@type": "CreativeWork",
            name: item.name,
            genre: item.category,
            description,
            url,
            image,
            creator: { "@id": person["@id"] },
            keywords: item.stack,
          }
        : undefined;
  const webPage = {
    "@type": home ? "ProfilePage" : index ? "CollectionPage" : "WebPage",
    "@id": url + "#page",
    url,
    name: title,
    description,
    inLanguage: "en",
    image,
    isPartOf: { "@id": website["@id"] },
    mainEntity,
    breadcrumb: home ? undefined : { "@id": breadcrumb["@id"] },
  };
  return {
    title,
    description,
    url,
    image,
    alt,
    upload,
    siteName: p.name,
    type: home ? "profile" : item ? "article" : "website",
    graph: {
      "@context": "https://schema.org",
      "@graph": [website, person, webPage, ...(home ? [] : [breadcrumb])],
    },
  };
}
