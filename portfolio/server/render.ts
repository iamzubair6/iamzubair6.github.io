import { metadata } from "../seo.ts";
import { githubOrigin, cmsOrigin } from "../published.ts";
import { galleryKeys } from "./schema.ts";
import { logo } from "../mark.ts";
import type { SiteData, ProjectData } from "./schema.ts";
type Item = ProjectData & { slug: string; url: string };
type Profile = SiteData["profile"];
type Page = {
  bundles?: typeof BUNDLE;
  title: string;
  description?: string;
  seo?: ReturnType<typeof metadata>;
  home?: boolean;
  admin?: boolean;
  body: Markup;
  appearance?: SiteData["appearance"];
  motion?: boolean;
};
const entities: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};
class Markup {
  value: string;
  constructor(value: string) {
    this.value = value;
  }
}
export function escape(v: unknown): string {
  if (v instanceof Markup) return v.value;
  if (Array.isArray(v)) return v.map(escape).join("");
  return String(v ?? "").replace(/[&<>"']/g, (m) => entities[m]);
}
const html = (parts: TemplateStringsArray, ...values: unknown[]) =>
  new Markup(
    parts.reduce((out, part, i) => out + part + escape(values[i]), ""),
  );
const number = (i: number) => String(i + 1).padStart(2, "0");
const arrow = html`<svg
  aria-hidden="true"
  width="20"
  height="20"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="1.7"
>
  <path d="M5 19 19 5M5 5h14v14" />
</svg>`;
const mark = new Markup(logo);
function shell({
  bundles = BUNDLE,
  title,
  description = "",
  seo,
  home,
  admin = false,
  body,
  appearance,
  motion = true,
}: Page) {
  return html`<!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width,initial-scale=1" />
        ${
          motion && !admin
            ? html`<style media="(prefers-reduced-motion: no-preference)">
                @view-transition {
                  navigation: auto;
                }
              </style>`
            : ""
        }
        <link rel="icon" href="/assets/favicon.svg" />
        <link rel="apple-touch-icon" href="/assets/apple-touch-icon.png" />
        ${home ? html`<link rel="preload" as="image" href="/assets/dusk.webp" media="(min-width: 720px)" /><link rel="preload" as="image" href="/assets/mobile-dusk.webp" media="(max-width: 719px)" />` : ""}
        <title>${title}</title>
        <meta name="description" content="${description}" />
        <meta name="theme-color" content="#0b0c0e" />
        ${
          seo
            ? html`
                <link rel="canonical" href="${seo.url}" />
                <meta
                  name="robots"
                  content="index,follow,max-image-preview:large"
                />
                <meta name="author" content="${seo.siteName}" />
                <meta property="og:site_name" content="${seo.siteName}" />
                <meta property="og:type" content="${seo.type}" />
                <meta property="og:title" content="${title}" />
                <meta property="og:description" content="${description}" />
                <meta property="og:url" content="${seo.url}" />
                <meta property="og:image" content="${seo.image}" />
                <meta property="og:image:alt" content="${seo.alt}" />
                ${seo.upload ? "" : html`<meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" /><meta property="og:image:type" content="image/jpeg" />`}
                <meta name="twitter:card" content="summary_large_image" />
                <meta name="twitter:title" content="${title}" />
                <meta name="twitter:description" content="${description}" />
                <meta name="twitter:image" content="${seo.image}" />
                <meta name="twitter:image:alt" content="${seo.alt}" />
                <script type="application/ld+json">
                  ${new Markup(JSON.stringify(seo.graph).replaceAll("<", "\\u003c"))}
                </script>
              `
            : html`<meta name="robots" content="noindex,nofollow" />`
        }
        <link
          rel="preload"
          href="/assets/space.woff2"
          as="font"
          type="font/woff2"
          crossorigin
        />
        <link rel="stylesheet" href="${bundles["site.css"]}" />
        ${admin ? html`<link rel="stylesheet" href="${bundles["editor.css"]}" />` : ""}
        <script
          type="module"
          src="${bundles[admin ? "admin.tsx" : "main.ts"]}"
        ></script>
      </head>
      <body
        data-motion="${motion}"
        data-palette="${appearance?.palette}"
        data-type="${appearance?.typography}"
        data-speed="${appearance?.motionSpeed}"
      >
        ${body}
      </body>
    </html>`.value;
}
export const adminPage = (github = false) =>
  shell({
    title: "Portfolio studio",
    admin: true,
    body: html`<main id="studio" data-github="${github}"></main>`,
  });
function hero(p: Profile) {
  return html`<section class="intro" id="intro">
    <div class="identity">
      <div class="eyebrow"><i></i>${p.role}</div>
      <h1>${p.name}</h1>
      <p>${p.intro}</p>
      <div class="actions">
        <a class="button solid down" href="#projects">${p.workLabel} ${arrow}</a
        ><a class="under" href="#contact">${p.contactLabel} ${arrow}</a>
      </div>
    </div>
    <a class="scroll" href="#projects"><span></span>Scroll to explore</a>
    <div class="position"><time></time><span>Bangladesh</span></div>
  </section>`;
}
function previewImage(src: string) {
  return src.startsWith("/assets/") && src !== "/assets/dusk.webp"
    ? src + ".preview.webp"
    : src;
}
function work(p: Profile, items: Item[], home: boolean, base: string) {
  const tag = home
    ? html`<h2>${p.workHeading}</h2>`
    : html`<h1>${p.workHeading}</h1>`;
  return html`<section class="work" id="projects">
    <div class="sectionTitle">
      <span class="chapter">01 / Archive</span>
      ${tag}
      ${home ? html`<a class="under" href="${base}/work">All projects ${arrow}</a>` : ""}
    </div>
    ${
      items.length
        ? html`<div class="listing">
            <div class="rows">
              ${items.slice(0, home ? 4 : items.length).map(
                (item, i) =>
                  html` <a
                    class="row"
                    href="${item.url}"
                    data-cover="${previewImage(item.cover)}"
                    data-alt="${item.alt}"
                    data-stack="${item.stack}"
                  >
                    <b>${number(i)}</b>
                    <div>
                      ${home ? html`<h3>${item.name}</h3>` : html`<h2>${item.name}</h2>`}
                      <small>${item.category}</small>
                    </div>
                    ${arrow}</a
                  >`,
              )}
            </div>
            <a class="cover" href="${items[0].url}"
              ><img
                loading="lazy"
                src="${previewImage(items[0].cover)}"
                alt="${items[0].alt}"
                width="1200"
                height="675"
              /><span>${items[0].stack}</span></a
            >
          </div>`
        : html`<p>No published projects.</p>`
    }
  </section>`;
}
function profile(
  p: Profile,
  experience: SiteData["experience"],
  quotes: SiteData["quotes"],
  sections: SiteData["sections"],
) {
  const blocks = {
    About: html`<section class="split" id="about">
      <div>
        <span class="chapter">02 / Profile</span>
        <h2>${p.aboutHeading}</h2>
      </div>
      <div>
        <p class="lead">${p.about}</p>
        <h3>Services</h3>
        <p>${p.services}</p>
        <h3>Skills</h3>
        <p>${p.skills}</p>
        <a class="under" href="${p.resume}" download
          >${p.resumeLabel} ${arrow}</a
        >
      </div>
    </section>`,
    Experience: experience.length
      ? html`<section class="split" id="work">
          <div>
            <span class="chapter">03 / Timeline</span>
            <h2>${p.experienceHeading}</h2>
          </div>
          <div>
            ${experience.map(
              (e, i) =>
                html`<details ${i ? "" : "open"}>
                  <summary>
                    <small>${e.date}</small>
                    <h3>${e.title}</h3>
                    ${e.company}
                  </summary>
                  <ul>
                    ${e.details.split("\n").map((t) => html`<li>${t}</li>`)}
                  </ul>
                </details>`,
            )}
          </div>
        </section>`
      : "",
    Recommendations: quotes.length
      ? html`<section class="split quotes">
          <h2>Recommendations</h2>
          <div>
            ${quotes.map(
              (q) =>
                html`<blockquote>
                  “${q.testimonial}”
                  <footer>${q.name} · ${q.designation}, ${q.company}</footer>
                </blockquote>`,
            )}
          </div>
        </section>`
      : "",
  };
  return sections.filter((s) => s.visible).map((s) => blocks[s.section]);
}
function study(item: Item, items: Item[], base: string) {
  const next = items[(items.indexOf(item) + 1) % items.length];
  return html`<article>
    <a class="under" href="${base}/work">← All projects</a>
    <h1>${item.name}</h1>
    <p class="lead">${item.description}</p>
    <div class="actions">
      ${item.live ? html`<a class="button solid" href="${item.live}">Visit site ${arrow}</a>` : ""}${item.source ? html`<a class="button" href="${item.source}">Source code ${arrow}</a>` : ""}
    </div>
    <img
      class="full"
      src="${item.cover}"
      alt="${item.alt}"
      width="1200"
      height="675"
    />
    ${galleryKeys.map((k) =>
      item[`gallery${k}`]
        ? html`<figure>
            <img
              class="full"
              loading="lazy"
              src="${item[`gallery${k}`]}"
              alt="${item[`caption${k}`] || item.name}"
            />
            <figcaption>${item[`caption${k}`]}</figcaption>
          </figure>`
        : "",
    )}
    <section class="split">
      <aside>
        <h2>Role</h2>
        <p>${item.role}</p>
        <h2>Stack</h2>
        <p>${item.stack}</p>
      </aside>
      <div>
        ${[
          ["Challenge", item.challenge],
          ["My contribution", item.contribution],
          ["Implementation", item.decisions],
        ].map(([name, copy]) =>
          copy
            ? html`<h2>${name}</h2>
                <p>${copy}</p>`
            : "",
        )}
        ${next !== item ? html`<a href="${next.url}" class="under">Next project · ${next.name} ${arrow}</a>` : ""}
      </div>
    </section>
  </article>`;
}
export function render(
  site: SiteData,
  path: string,
  origin: string,
  base = "",
  bundles?: typeof BUNDLE,
) {
  const p = site.profile;
  const items = site.order
    .filter((k) => !site.projects[k].archived)
    .map((k) => ({ ...site.projects[k], slug: k, url: base + "/work/" + k }));
  const home = path === "/",
    index = path === "/work";
  const item = items.find((i) => path === "/work/" + i.slug);
  const page = site.pages.find((p) => p.visible && path === "/p/" + p.slug);
  const found = home || index || item || page;
  const shown = (key: string) =>
    site.sections.some((s) => s.section === key && s.visible);
  const nav = site.navigation.filter(
    (n) =>
      n.visible &&
      (n.target !== "/#work" ||
        (site.experience.length && shown("Experience"))) &&
      (n.target !== "/#about" || shown("About")) &&
      (!n.target.startsWith("/p/") ||
        site.pages.some((p) => p.visible && "/p/" + p.slug === n.target)),
  );
  const seo = metadata(site, path, item, page);
  const indexable =
    (origin === githubOrigin || origin === cmsOrigin) &&
    !base &&
    found &&
    !item?.noIndex &&
    !page?.noIndex;
  const body = html`<a class="skip" href="#main">Skip to content</a>
    ${
      home
        ? html`<div class="scene" aria-hidden="true"><canvas></canvas></div>
            <div class="controls">
              <button class="motion" aria-pressed="false" hidden>
                <span></span>Pause motion
              </button>
              <div class="tracker" aria-hidden="true"><b>01</b><i></i>04</div>
            </div>`
        : ""
    }
    <header>
      <a class="logo" aria-label="${p.name} home" href="${base}/">${mark}</a>
      <nav id="nav">
        ${nav.map((n) => html`<a href="${n.target === "#contact" ? n.target : base + n.target}">${n.label}</a>`)}
      </nav>
      <a class="resume" href="${p.resume}" download
        >${p.resumeLabel} ${arrow}</a
      >
      <button class="menu" aria-expanded="false" aria-controls="nav" hidden>
        Menu
      </button>
    </header>
    <main id="main" class="${home ? "home" : "detail"}">
      ${
        home
          ? html`${hero(p)}${work(p, items, true, base)}${profile(p, site.experience, site.quotes, site.sections)}`
          : index
            ? work(p, items, false, base)
            : item
              ? study(item, items, base)
              : page
                ? html`<article>
                    <h1>${page.title}</h1>
                    <p class="lead">${page.description}</p>
                    <div class="prose">
                      ${page.body.split("\n\n").map((p) => html`<p>${p}</p>`)}
                    </div>
                  </article>`
                : html`<article>
                    <b>404</b>
                    <h1>${p.notFound}</h1>
                    <a class="button" href="${base}/">Home</a>
                  </article>`
      }
    </main>
    <footer id="contact">
      <span class="chapter">04 / Contact</span>
      <h2>${p.contactHeading}<span>.</span></h2>
      <div class="actions">
        <a class="email" href="mailto:${p.email}">${p.email}</a
        ><button class="button copy" hidden>Copy email</button>
      </div>
      <div class="social">
        <span>© ${p.name}</span><a href="${p.github}">GitHub ${arrow}</a
        ><a href="${p.linkedin}">LinkedIn ${arrow}</a
        ><a href="${p.facebook}">Facebook ${arrow}</a>
      </div>
    </footer>`;
  return {
    status: found ? 200 : 404,
    html: shell({
      bundles,
      body,
      title: seo.title,
      home,
      appearance: site.appearance,
      motion: p.motion,
      description: seo.description,
      seo: indexable ? seo : undefined,
    }),
  };
}
