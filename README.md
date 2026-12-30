# Zubair Rahman’s portfolio

[Public site](https://iamzubair6.github.io/) · [Dashboard](https://iamzubair6-github-io.pages.dev/admin) · [Owner guide](portfolio/README.md)

## Code changes

Edit the TypeScript and CSS in `portfolio/`. The homepage layout lives in `portfolio/server/render.ts`, the animation in `portfolio/client/` and the content editor in `portfolio/client/admin.tsx`. The original React app in `src/` is retained for reference and supplies the seed data and images.

From the repository root, use the Node version in `.nvmrc`.

```sh
npx --yes yarn@1.22.22 --cwd portfolio install --frozen-lockfile
npm run portfolio
```

Open http://127.0.0.1:8788/ for the local site. Run `npm run portfolio:github` to generate the GitHub Pages version using published content.

Push your changes to `master` to deploy. GitHub Actions builds the website and publishes its own HTML, CSS, JavaScript and assets to GitHub Pages. Cloudflare separately builds the CMS and public data endpoint from the same branch.

## Content changes

Use the dashboard to publish text, images and projects. Visitors with JavaScript enabled receive the latest published content on page load. GitHub Actions checks for a new CMS release every six hours and rebuilds when needed. For an immediate refresh, run **Deploy portfolio to GitHub Pages** from the [Actions tab](https://github.com/iamzubair6/iamzubair6.github.io/actions/workflows/vite.yml) to refresh the static HTML, sitemap and search previews without a code change. See the owner guide for details.
