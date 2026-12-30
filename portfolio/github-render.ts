import { render } from "./server/render.ts";
import { Site } from "./server/schema.ts";
import { githubOrigin, cmsOrigin, type Snapshot } from "./published.ts";

export function readSnapshot(raw: unknown): Snapshot {
  const data = raw as Snapshot;
  if (!Number.isSafeInteger(data?.release) || data.release <= 0)
    throw Error("Invalid release");
  const site = Site.parse(data.site);
  if (
    site.pages.some((p) => !p.visible) ||
    Object.values(site.projects).some((p) => p.archived)
  )
    throw Error("Unexpected private content");
  return { release: data.release, site };
}

export function githubHtml(
  snapshot: Snapshot,
  path: string,
  assets: typeof BUNDLE = {},
) {
  const result = render(snapshot.site, path, githubOrigin, "", assets);
  // GitHub serves directories with trailing slashes. Uploaded files live at
  // the CMS origin. Built-in images, fonts, CSS and JS stay on GitHub.
  return result.html
    .replace(/(href|src|data-cover)="\/media\//g, `$1="${cmsOrigin}/media/`)
    .replaceAll(githubOrigin + "/media/", cmsOrigin + "/media/")
    .replace(
      /(href|content)="(https:\/\/iamzubair6\.github\.io)?(\/(?:work|p)(?:\/[a-z0-9-]+)?)"/g,
      '$1="$2$3/"',
    )
    .replace("<body", `<body data-release="${snapshot.release}"`);
}
