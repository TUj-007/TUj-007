# Profile generator — developer notes

The profile `README.md` and every SVG in `assets/` are generated. Edit
`profile.json` (content, theme, thresholds, project flags) or the code under
`scripts/`, then rebuild. Do not hand-edit generated files.

## Quick start

Requires Node.js 20+.

```bash
npm ci
npm run build       # live public GitHub data -> assets/*.svg, README.md, .profile/data.json
npm run validate    # schema, XML/safety, budget, README, data and privacy checks
npm run preview     # renders .preview/ screenshots with local Chrome/Edge
```

Offline / cached rebuild (reuses `.profile/data.json`, no network):

```bash
npm run build:offline
```

Local builds use the public GitHub REST API and GitHub's public contribution
calendar. If the live fetch fails, the build falls back to the cached snapshot
unless `--strict` or `CI=true` is set (the GitHub Action fails instead of
writing stale or placeholder data). In the Action, `GITHUB_TOKEN` is used for
rate limits and the official GraphQL `contributionsCollection` calendar; no
personal token or private repository data is ever read.

## Avatar

Drop the source illustration at `assets/avatar.png`. The build embeds a
384×384 WebP copy inside the hero SVGs. If the file is missing, the hero uses
a monogram (`UT`) fallback and prints a warning; nothing else changes.

## Project release switch

Each entry in `profile.json` → `projects.items` stores `private`,
`linkEnabled` and the future `repository` path. While a project is private or
`linkEnabled` is `false`:

- the README does not wrap the card in an anchor,
- the SVG shows only the title, abstract artwork and `Private · Coming soon`,
- the repository URL is never written to the README or SVGs.

Set `private: false` and `linkEnabled: true` to render the public status pill
and wrap that card in its repository link on the next build. `npm run
validate` enforces these rules for every non-public project.

## Layout

- `profile.json` — content, links, theme tokens, stack icons, trophy thresholds, project config.
- `scripts/build.mjs` — orchestrates live/cached data, rendering, README generation and minimal writes.
- `scripts/data/github.mjs` — public REST + official contribution calendar client and metric math.
- `scripts/render/` — SVG helpers (`svg.mjs`), theme (`theme.mjs`), embedded font subsets (`fonts.mjs`), icons (`icons.mjs`), static sections (`static.mjs`), live sections (`live.mjs`), README template (`readme.mjs`).
- `scripts/manifest.mjs` — canonical asset names and README order.
- `scripts/validate.mjs` — all automated checks.
- `scripts/preview.mjs` — reduced-motion section screenshots + motion pass using `playwright-core` and a local Chrome/Edge (set `CHROME_PATH` if needed).
- `assets/*.svg` — generated, committed light/dark pairs (`<name>-light.svg`, `<name>-dark.svg`).
- `.profile/data.json` — latest public data snapshot (no timestamps, deterministic formatting).
- `.github/workflows/profile.yml` — daily + manual + relevant-push refresh, commits only when tracked output changes.

## How live sections are computed

- **Contributions**: sum of daily contribution counts in the 12-month window (ending today UTC).
- **Active days**: days with at least one contribution in the same window.
- **Streak**: current streak counts consecutive days ending today (or yesterday while today is still open); longest streak is the longest run inside the 12-month window only, and the UI labels it as such.
- **Owned public repos**: owned, non-fork, non-private repositories only.
- **Stars**: stars summed across those owned public repositories.
- **Languages**: GitHub `/languages` byte counts summed across those repositories; top 7 by bytes, remainder grouped as `Other`.
- **Trophies**: deterministic thresholds from `profile.json`; each tile shows its criterion, progress and earned/locked status.

## Licences

Fonts (Space Grotesk, Inter — SIL OFL 1.1), icons (Simple Icons — CC0 1.0;
Lucide — ISC) and their full licence texts are listed in
[`THIRD-PARTY-NOTICES.md`](THIRD-PARTY-NOTICES.md) and `licenses/`.
