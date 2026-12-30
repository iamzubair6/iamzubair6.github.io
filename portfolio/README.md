# Portfolio studio

The existing React/Vite site still uses `yarn build` and writes to `build/`. The new public HTML, Three.js scene and React studio use a separate esbuild bundle and Cloudflare D1. Miniflare runs an independent local copy.

## Open the studio

- [Portfolio](https://iamzubair6.github.io/) · [Owner dashboard](https://iamzubair6-github-io.pages.dev/admin) · [Review site](https://studio-review.iamzubair6-github-io.pages.dev/)
- Sign in through GitHub when the private app is connected. The Worker only accepts GitHub user 67875397. Each session lasts eight hours. Use **Sign out** when finished.
- For a one-time sign-in code, use a terminal at the repository root on your Mac. Run `node portfolio/code.ts production` and paste the copied code under **Use a one-time sign-in code**. It expires after ten minutes and can be used once. Use `node portfolio/code.ts preview` for the review site. The command needs Wrangler signed into the portfolio account with D1 access. It finds the local CLI under `.portfolio/tools` or a Wrangler installation on PATH.
- Check the environment in the toolbar before publishing. Production, preview and the local workspace have separate databases. Local edits do not automatically go online.


## GitHub Pages and the CMS

Pushing to `master` triggers both the GitHub Pages workflow and the Cloudflare production build. GitHub serves its own homepage, work index, project pages, custom pages, fonts, scripts and 3D scene. `/admin/` on GitHub provides a link to the secure dashboard on Cloudflare. CMS uploads are served by the same Cloudflare backend.

Each GitHub build reads the published release from `/api/published` and renders the full site. A browser checks for newer content on page load without sending credentials. Private drafts and archive data are excluded. On a slow or unavailable connection, the built version stays usable. GitHub Actions checks the release number every six hours and rebuilds when it changes. New URLs can return HTTP 404 and removed pages can remain in static HTML until that build finishes. For an immediate refresh, run [Deploy portfolio to GitHub Pages](https://github.com/iamzubair6/iamzubair6.github.io/actions/workflows/vite.yml) manually on master.

## Search and sharing

- Choose **Profile & site → SEO** for the homepage and project list. Each project has an **SEO** tab. Custom pages have search fields in **Pages**. Leave optional fields blank for automatic titles and descriptions. The homepage shares the ZR artwork and projects share their covers.
- To keep a public URL out of the sitemap and request removal from search, check **Keep public but exclude from search and sitemap**. Anyone with the URL can still see it. Keep sensitive information out of published content.
- The primary address is [iamzubair6.github.io](https://iamzubair6.github.io/). Both production hosts declare the same preferred URLs with a trailing slash. The [sitemap](https://iamzubair6.github.io/sitemap.xml) includes searchable public pages only. Drafts, previews, the editor and missing pages have indexing disabled.
- In [Google Search Console](https://search.google.com/search-console/sitemaps?resource_id=https%3A%2F%2Fiamzubair6.github.io%2F), select the HTTPS GitHub Pages URL-prefix property. Verify ownership if prompted. The build preserves the existing Google verification file. Submit `sitemap.xml` if it is missing, then use URL Inspection to check the homepage and a project. Search engines decide when to update listings.

## Run from the repository root

The redesign, editor, Worker, build scripts and tests use strict TypeScript. The existing Vite app and the data it supplies to the seed remain in JavaScript. Use the Node version pinned in `.nvmrc` (26.15.1) with Yarn Classic 1.22.22. On the development Mac, run `export PATH="$PWD/.portfolio/runtime/bin:$PATH"` to use the local runtime. On another machine install the pinned version using your Node version manager first.

```sh
yarn --cwd portfolio install --frozen-lockfile
yarn portfolio
```

Open [the portfolio](http://127.0.0.1:8788/) or [the studio](http://127.0.0.1:8788/admin) on this Mac. The server listens only on loopback. To restart after code changes, stop the existing process with Ctrl+C and run `yarn portfolio` again. Running the command again preserves saved content. Changing the seed only affects an empty database.

## Editing and publishing

1. For local development only, in a second terminal in the repository, run `pbcopy < .portfolio/owner-key`. Paste into **Owner key** and sign in. Keep the key private. This local-only login uses an eight-hour cookie. Use **Sign out** to revoke it.
2. Choose **Projects**, search by name or technology and open a project. Edit its title, description, links or case study. Wait for **Saved**. If a connection fails, keep the tab open and retry. If another tab has saved a newer version, copy any unsaved text before reloading.
3. Open **Private preview** to review the differences and switch widths. Use **Open preview** for a full tab. The preview includes this entry layered over the current release. Only one entry is published at a time.
4. Select **Publish**, then **View**. This changes the site in the selected environment. Other entries stay in draft. In **History**, restore an earlier release to undo changes across the site. Restoring creates another release.
5. Use **New project** or **Duplicate** with a unique lowercase URL ending. Complete all required fields, replace the example cover, add meaningful alt text and verify the links. **Archived** hides a project after publishing. Clear it and publish again to restore the project. **Projects → Reorder** controls the featured item.
6. **Profile & site** includes the headline, contact links, résumé PDF, motion switch and default metadata. **Navigation** lets you edit up to six menu links, change their order or hide them. **Experience** and **Recommendations** have keyboard-accessible ordering controls. Confirm dates, permissions and testimonials before release.

## Editor inventory

| Area | Controls | Behavior |
| --- | --- | --- |
| Overview | Site link, project totals, media count, open drafts, releases | Shows active environment and last four releases |
| Projects | Name, category, role, description, stack, challenge, contribution, decisions, cover, alt text, up to three gallery images and captions, URLs, visibility | First four visible projects appear on the home page. Links require HTTPS. Leave optional sections empty to hide them. |
| Profile & site | Intro, role, name, button text, headings, motion, biography, skills, services, résumé, email, social URLs, SEO and 404 heading | Turning off motion keeps the still scene. System reduced motion takes precedence. |
| Pages | Title, URL ending, summary, text, visibility | Publish before linking the page in Navigation. Pages use `/p/your-slug`. Remove any menu link before changing its destination. |
| Homepage sections | Order and visibility | Reorder About, Experience and Recommendations without deleting entries. |
| Appearance | Palette, typography and animation speed | Presets keep the original design available. |
| Navigation | Label, destination, visibility and ordering | Labels up to 18 characters. Destinations are built-in sections or pages. The experience link hides with an empty timeline. |
| Experience and recommendations | Roles, companies, dates, details, testimonials, attribution, ordering | Empty lists hide these sections. |
| Media library | Preview, file size for uploads and release usage | Choose or replace files in the corresponding editor. Assets referenced by earlier releases are retained. |
| Drafts and history | Preview, publish, discard, export, restore | Each publish merges one entry. Restore affects the full release. |

The ZR mark, favicon, dusk scene, component layouts, button destinations and some interface labels are defined in code. The favicon plays a short sweep on page arrival in browsers that support dynamic tab icons. The stationary SVG remains available for other browsers. The scene uses a rendered poster until WebGL is ready.

## Backup and recovery

Use **History → Download backup** before major changes. The ZIP contains the published snapshot, archived projects, referenced uploads and original assets with checksums. Keep it private. **Check and restore ZIP** verifies the package and shows a summary before you confirm. Import creates a new release, keeping existing drafts and releases. It requires a matching bundle for built-in assets. If the network fails during upload, an unused image may remain in Media library. Wait for the release to appear before closing the tab.

## Local data

`.portfolio/` is ignored. Keep the entire directory private. Only `.portfolio/site/` contains build output. Files in `.portfolio/review/` are test captures. Do not publish these directories. The key and local database are outside the build output. Uploaded covers are compressed in the browser to WebP. A file must fit in 1,000,000 bytes. The media budget is 100 MB with a warning at 80 MB. Old media stays available to earlier revisions.

**History → Export content JSON** exports the latest release including archived records. Uploaded binaries, drafts, past releases and sessions are excluded. This JSON alone cannot restore uploaded files. For a full local recovery point, stop the server and keep a private copy of `.portfolio/data` together with the matching code and assets. That copy includes session data. To recover locally, stop the server, move the existing data directory aside, put the saved copy in its place and restart. The full directory restore procedure has not been tested.

## Audit and migration

Development started on `portfolio/inside-the-interface`, based on `965e9031d279d687dde603e1dcf27c0cc2f9bca5`. The public GitHub API reported that commit on unprotected `master`. GitHub Actions builds on pushes to master and manual dispatch, using Node 20 and the root Yarn lockfile at baseline. The current GitHub Pages workflow builds the TypeScript portfolio. Both public addresses returned HTTP 200 and referenced `index-ab2574e2.js`, matching the baseline. The Pages project is linked to GitHub. The pre-launch Pages deployment was `83ea14ae-988c-4021-a716-1b30b0d7ec79`. Preview and production use independent D1 databases. The previous site remains in the repository history.

| Source | Destination | Status |
| --- | --- | --- |
| `src/constants/index.js` | Projects and project order | All eight records and their cover files, stacks and original links. Maison featured first. Additional editorial copy for Maison and OurOpero needs review. |
| Same file | Experience, recommendations, services and skills | Three positions, three quotes, four services and 14 skills. Dates and permission to republish need confirmation. |
| `src/components/Hero.jsx` and `About.jsx` | Profile & site | Revised introduction, existing email, GitHub, LinkedIn and Facebook. Used the hero LinkedIn URL because navigation had a different ID. |
| `src/assets/RESUME_ZUBAIR_RAHMAN.pdf` | Résumé | Original PDF retained. Existing public links and PDF currency need owner review. |
| `src/components/Contact.jsx` | Contact footer | Direct email and social links. The old form specified a third-party recipient. No messages are sent by the prototype. |
| Existing anchors | Home | Preserved #about, #work (experience) and #contact. Selected projects use #projects. |
| `index.html`, CNAME, search files | Server metadata | The GitHub Pages build generates search metadata and preserves the Google verification file. Legacy root metadata and CNAME are excluded. |
| Other assets | Original source only | Unused screenshots, older planet and icons preserved. Planet license in public/planet/license.txt. Space Grotesk and IBM Plex Mono are packaged locally with their licenses. Screenshot rights remain unconfirmed. |

The source at the baseline commit remains available with all filenames. Create an archive with `git archive --format=tar.gz -o .portfolio/original.tar.gz 965e903`. Original screenshots were taken against the local baseline with external requests blocked.

## Verification

```sh
yarn --cwd portfolio playwright install webkit ffmpeg
yarn portfolio:test
```

Tests use installed Chrome, Playwright WebKit and a fresh test D1 on port 8792. They capture desktop, mobile, reduced motion, the editor, a case study and a short WebM. Checks cover ZIP backup, import, a simulated GitHub callback, custom pages, new and duplicate project drafts, editable navigation, the dynamic favicon, publish to an independent signed-out browser, private media before and after rollback, stale writes, oversized uploads, sign-out, invalid URLs, cross-origin write rejection, JavaScript-off rendering and widths 320, 390, 414, 768, 1440 and 1920. WebKit emulation does not cover physical Safari or iPhone behavior.

One ordinary HTML request reads the newest snapshot. Static assets are excluded by the generated `_routes.json`. As a planning example, 1,000 HTML views with no uploaded assets imply about 1,000 Function requests and 1,000 release rows returned. This excludes admin activity, crawlers, uploaded media, index scans and other applications. Measure actual D1 usage and CPU on a trusted preview before relying on quotas.

## Cloudflare operations

Use `PORTFOLIO_DB` for the D1 binding. The review branch `studio-review` uses `portfolio-cms-preview` and production uses `portfolio-cms-production`. Set `STUDIO_ORIGIN` to the exact HTTPS origin in each environment. Use `GITHUB_CLIENT_ID` and encrypted `GITHUB_CLIENT_SECRET` for the private app, with the exact origin followed by `/auth/callback`. Keep `LOCAL_KEY` and `LOCAL_ORIGIN` confined to local development.

The Cloudflare release branch is `master`. With `SKIP_DEPENDENCY_INSTALL=true`, the Pages build command is `npx --yes yarn@1.22.22 --cwd portfolio install --frozen-lockfile && npm run portfolio:build`. The output directory is `.portfolio/site`. Use the pinned Node version. Apply additive migrations in `portfolio/migrations` to the selected database before deploying dependent code. The initial release should be seeded once. Subsequent builds leave the database untouched.

For a manual deployment, run `yarn portfolio:check`, then `node portfolio/build.ts --release`. Deploy the clean directory named in `.portfolio/deploy-target` with `wrangler pages deploy DIRECTORY --project-name iamzubair6-github-io --branch studio-review --no-bundle`. Verify the review site before deploying the same directory with `--branch master`. Keep the previous deployment available under Cloudflare Pages → Deployments. For code failures use the Pages rollback control. For content errors use the studio release history. Check the database schema before reverting code.

The original site remains in `src/`. The GitHub Actions artifact contains only the output of the public build in `portfolio/github-pages.ts`. The dashboard runs on the production Cloudflare origin. Never upload `.portfolio/` itself. No payment information is needed by the code. Check Workers & Pages and D1 usage in the Cloudflare dashboard. Confirm screenshots, testimonial permissions and résumé content periodically.
