# <App Name> — <one-line description>

> Copy this file into a new app repo as `CLAUDE.md`, then replace the
> `<placeholders>`. It gives a standalone Claude Code session everything it
> needs to know about how this app fits the portfolio, without seeing any other
> app. Keep it short — token efficiency matters.

## What this repo is

A standalone hobby app that appears as one **tile** on the Gyeboorovsky
portfolio hub (https://gyeboorovsky.github.io/). The hub is a separate repo
(`Gyeboorovsky/Gyeboorovsky.github.io`) that renders a grid of tiles from a
JSON config — it does **not** import or build this app. Apps are fully
independent; the hub just links to this app's live URL with a plain `<a href>`
(no iframes, no shared build).

This repo owns everything about the app. It has no dependency on the hub.

## FIRST-RUN TASK — create the `io_<name>/` handoff folder

**On your first run in this repo, and any time it's missing, ensure a folder
named `io_<name>/` exists at the repo root** (`<name>` = this app's repo name,
e.g. `io_flashcards`). It's the self-contained bundle of everything the
portfolio hub needs about this app; the hub owner drops it into the hub's
`APPS/` folder. Keep it in sync whenever the app's title/description/links/status
change. It contains exactly two things:

- **`app.json`** — content metadata, strict JSON (no comments):
  ```json
  {
    "title": "<Display Name>",
    "description": "<1–2 sentence card blurb>",
    "repoUrl": "https://github.com/Gyeboorovsky/<name>",
    "demoUrl": "https://gyeboorovsky.github.io/<name>/",
    "tags": ["app"],
    "status": "live",
    "added": "YYYY-MM-DD",
    "year": 2026,
    "role": "Design & code"
  }
  ```
  `tags` drives the hub filter pills (`app` | `tool` | `game` | `mobile`);
  `status` is `live` | `wip` | `archived`; one of `repoUrl`/`demoUrl` is required
  (`demoUrl` is what the tile opens).
- **`grid-thumbnail.png`** — a catchy cover image (~1200×900) **designed to match
  this app's character**: a serious/utility app gets a clean, restrained
  thumbnail; a playful or "crazy" app gets a bold, fun one. Build it from the
  app's own visual language (colors, wordmark, a signature motif). If you author
  it as SVG, rasterize to PNG.

This instruction must stay in this `CLAUDE.md` so future sessions keep the folder
up to date.

## Hosting (must respect — this is what keeps it free)

- **GitHub Pages, public repo, static only.** No server code, no secrets. Free
  Pages requires a public repo — everything shipped is world-readable.
- **Base path:** the app deploys to `https://gyeboorovsky.github.io/<repo-name>/`,
  so the build tool's base path MUST be `/<repo-name>/` or assets 404. Vite:
  `base: '/<repo-name>/'` in `vite.config.ts`. (CRA: `homepage`. Others: their
  equivalent.) Never hardcode absolute asset paths — import assets or reference
  them relative to the base.
- **Deploy** via a GitHub Actions Pages workflow (`.github/workflows/deploy.yml`)
  on push to `main`: build → `upload-pages-artifact` → `deploy-pages`. Deploys
  take ~1–2 min; the CDN caches ~10 min, so hard-refresh when verifying.
- Keep it small: site < 1 GB, ~100 GB/month bandwidth (soft caps).

## Security

Everything in the shipped bundle is public (view-source), regardless of repo
visibility. **Never commit secrets or service/admin keys.** Only publishable
keys are OK — e.g. a Supabase `anon` key — and only when access is actually
enforced in the backend (RLS / security rules), not by hiding the key.

## Backend / database (this app's own choice)

Pick per app; the hub imposes nothing:
- **None** — `localStorage` / IndexedDB. Simplest; fully offline; zero cost.
- **Supabase** (Postgres + auth + storage) — call the JS SDK from the browser
  with the public `anon` key; enforce access with **Row Level Security on every
  table**. Free-tier realities: a free account has a small number of
  simultaneously-active projects, and a free project **auto-pauses after ~a week
  idle** until resumed from the dashboard. For several small apps, prefer
  **reusing one Supabase project** with per-app table prefixes over a project
  each.
- **Firebase Spark** — does not auto-pause and allows many projects, but each
  service has hard free quotas. Good when you want always-on for one app.

## Design / consistency with the hub

Optional but recommended for a consistent look: copy the hub's `tokens.css` and
`base.css` design tokens into `src/` and import them before app styles. All
colors and typography come from CSS variables — **never hardcode a color**; add
or override a token instead. Responsive is required: the layout must work from
~360px phones up to desktop — use fluid units / media queries and verify at both
widths.

## Code style

Human-readable, good practices, small surface area. **Optimize for AI token
efficiency too:** few files, clear structure, no boilerplate or dead code, and a
`CLAUDE.md` (this file) that stays lean. A future Claude Code session should be
able to understand the whole app from a short read.

## How this app shows up on the hub

The hub splits **content** from **presentation**:
- Content → the `io_<name>/` folder above (`app.json` + `grid-thumbnail.png`),
  which the hub owner copies into the hub's `APPS/` as `APPS/io_<name>/`.
- Presentation → one entry in the hub's `grid-config.json` (the curator's design
  knobs — size, color, glow, order).

You are not working in the hub repo, so **do not edit hub files** unless the user
has explicitly given you access to it in this session. Instead, once the app is
built, deployed, and the `io_<name>/` folder is ready, **print a ready-to-paste
`grid-config.json` snippet in chat**. It goes as the last element of that file's
`apps` array — hence the leading comma. Strict JSON, no comments, real values:

```json
,
    { "name": "<name>", "size": "1x1", "accentHue": 210, "accentHue2": null, "glow": 0 }
```

Design-field notes (all optional except `name`):
- `name` — must equal the `io_<name>/` folder (this app's repo name); unique on
  the hub.
- **`size`** — tile span on the 3-column grid, `"<cols>x<rows>"` each 1–3:
  `1x1` (default), `2x1`, `1x2`, `2x2` (big, featured typography), `1x3`, `3x1`,
  etc. Pick one that suits how rich the thumbnail is.
- **`accentHue` / `accentHue2`** — 0–360; the gradient shown only if there's no
  `grid-thumbnail.png`. Omit to auto-derive from the name.
- **`glow`** — 0–3 highlight halo (tinted to `accentHue`); the hub owner bumps
  this to spotlight favourite apps. Suggest `0` unless the app is a showpiece.

Also remind the user, in prose above the snippet, to drop the `io_<name>/` folder
into the hub's `APPS/`.
