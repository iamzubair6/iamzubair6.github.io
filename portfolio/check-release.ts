import { appendFile } from "node:fs/promises";
import { githubOrigin, publicFeed } from "./published.ts";

// Compare public versions only. The scheduled job needs no CMS credentials.
const options = {
  redirect: "error",
  signal: AbortSignal.timeout(30000),
  cache: "no-store",
} as const;
const page = await fetch(githubOrigin + "/", options);
if (!page.ok) throw Error("GitHub Pages returned " + page.status);
const release = (await page.text()).match(/<body data-release="(\d+)"/)?.[1];
if (!release) throw Error("Missing release number on homepage");
const current = await fetch(publicFeed + "?since=" + release, options);
if (![204, 200].includes(current.status))
  throw Error("CMS returned " + current.status);
const changed = current.status === 200;
console.log(
  "Static release",
  release,
  changed ? "needs a refresh" : "is current",
);
if (process.env.GITHUB_OUTPUT)
  await appendFile(process.env.GITHUB_OUTPUT, "changed=" + changed + "\n");
