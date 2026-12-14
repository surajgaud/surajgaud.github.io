# Suraj Gaud’s site

GitHub Pages serves the committed HTML from `main`. The build generates the homepage, journal, essays, legacy redirects, sitemap and `llms.txt`. All pages can be previewed directly from disk.

## Editing

Run `npm ci` after cloning. For each change run `npm run build` and `npm test`. Open `index.html` or run `npm run preview` to serve the site on port 4173. Commit source and generated pages together.

- The page templates and homepage copy live in `scripts/build-essays.js`. Shared styles and behavior live in `styles.css` and `site.js`.
- Profile metadata lives in `data/profile.json`. Fonts and licenses are bundled in `fonts/`.
- The C7 article has additional styles, WebGL geometry, scripts, drawings and measurement files under `data/c7/`.
- The journal controls the order and excerpts on the homepage. The two most recent reading and listening entries appear there.

## Adding an essay

1. Create `data/<slug>.md` with a single first-line `# Title`. Keep the filename stable so that links keep working.
2. Add a matching entry to `data/journal.md` in this format.

```md
# December 2026

## Writing

- [Title](essays/<slug>.html) | Blog | A short excerpt.
```

3. Set the exact publication date in the `published` object in the build script. Otherwise the build uses the first day of the journal month.
4. Run the build and tests above. Old `blog.html?post=data/<slug>.md` links redirect only to published entries.

## Visit counter

The footer uses [Abacus](https://github.com/JasonLovesDoggo/abacus) on the production origin only. A visit begins with a visible page load after 30 minutes without a tracked page load. The last page-load time is kept in local storage. Tabs share it, and the Web Locks API serializes updates where available. Reloads and navigation during the window read the shared count without incrementing it.

The counter sends a site-wide key and omits the referrer, page path and cookies. Like any external network request, it exposes connection information such as the client IP to the service. Visitors using Do Not Track or Global Privacy Control, browsers without working local storage, and local previews skip the counter. The footer omits the number when the service fails.

The public count is approximate. People can increment it manually, blockers can suppress it, and the provider controls availability and retention. It starts when the updated site goes live. There is no historical backfill.
