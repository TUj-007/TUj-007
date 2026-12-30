# Third-party notices

The generated SVGs in `assets/` embed small subsets of the fonts below, inline
vector icon paths, and (when `assets/avatar.png` is supplied) a raster avatar.
Everything else — layout, artwork, animation and copy — is original to this
repository.

## Fonts (embedded as WOFF2 subsets in `assets/*.svg`)

| Font | Use | Copyright | License |
| --- | --- | --- | --- |
| **Space Grotesk** (variable) | Display / headings | Copyright 2020 The Space Grotesk Project Authors (https://github.com/floriankarsten/space-grotesk) | SIL Open Font License 1.1 — [`licenses/space-grotesk-OFL.txt`](licenses/space-grotesk-OFL.txt) |
| **Inter** (variable) | Body / labels | Copyright 2020 The Inter Project Authors (https://github.com/rsms/inter) | SIL Open Font License 1.1 — [`licenses/inter-OFL.txt`](licenses/inter-OFL.txt) |

Both fonts are distributed under the SIL Open Font License, Version 1.1. The
full license texts are reproduced in `licenses/`.

## Icons (inlined as vector paths)

| Source | Use | License |
| --- | --- | --- |
| [Simple Icons](https://simpleicons.org/) | Technology brand marks | CC0 1.0 Universal — [`licenses/simple-icons-CC0.md`](licenses/simple-icons-CC0.md) |
| [Lucide](https://lucide.dev/) | Neutral UI glyphs (including the custom RAG, SQL and Matplotlib glyphs) | ISC License — [`licenses/lucide-ISC.txt`](licenses/lucide-ISC.txt) |

The LinkedIn and GitHub glyphs are drawn from the Simple Icons paths where
available (GitHub) or as a neutral custom path (LinkedIn, which is not part of
the Simple Icons set) so every icon renders inline without external requests.

## Data

All live numbers are fetched at build time from GitHub's official public API
(REST) and the public contribution calendar (GraphQL with `GITHUB_TOKEN` in
Actions, or GitHub's public contributions page locally). No third-party stats
services are used.
