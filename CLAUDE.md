# Arcadeual — a hard, vector-styled precision platformer

## What this repo is

A standalone hobby app that appears as one **tile** on the Gyeboorovsky
portfolio hub (https://gyeboorovsky.github.io/). The hub is a separate repo
(`Gyeboorovsky/Gyeboorovsky.github.io`) that renders a grid of tiles from a
JSON config — it does **not** import or build this app. Apps are fully
independent; the hub just links to this app's live URL with a plain `<a href>`.

This repo owns everything about the app. It has no dependency on the hub.

**What the game is:** a 2D side-view precision platformer. Run / jump / dash
through **3 worlds** (Neon City, Frozen Depths, Molten Core), **10 levels each
= 30 total**. Difficulty comes from tight execution, a **shared 3-life pool per
world** (run out → the whole world resets), and **speed/time pressure** (per-level
par times; Molten Core adds rising lava). Vector graphics + procedural WebAudio,
so there are **no asset files**.

## Architecture (plain ES modules, no bundler)

Everything is static and framework-free — open `index.html` and it runs.
- `index.html` / `styles.css` — shell, DOM overlays (menus/HUD), touch controls,
  responsive 16:9 letterbox, per-mood CSS tokens (`[data-theme]` on `#stage`).
- `src/levels.js` — **all content**: 30 ASCII tilemaps + tile legend + the 3 map
  themes (palettes + mechanic flags). This is the file to edit to tune levels.
- `src/player.js` — player physics + game feel (variable jump, coyote time, jump
  buffer, dash, ice friction). Collision is resolved against a `world` object.
- `src/game.js` — `World` (parses a level, owns dynamic entities + collision the
  player queries) and `Game` (fixed-timestep sim, lives, timer, death/win events).
- `src/render.js` — camera, per-mood parallax backgrounds, tiles/hazards/entities,
  particles, player. Fixed virtual resolution 960×540.
- `src/input.js` — keyboard + touch → one action state; edge detection.
- `src/audio.js` — procedural SFX + per-map drone; mute persists.
- `src/ui.js` — DOM screens + `localStorage` progress (`arcadeual.progress.v1`).
- `src/main.js` — bootstrap: letterbox sizing, fixed-step loop, screen wiring.

**Tile legend** (see the header of `src/levels.js`): `#` solid · `=` one-way ·
`^` spike · `~` lava · `o` saw · `-`/`|` moving platform · `*` crumbling ·
`I` ice · `>`/`<` wind · `F` fireball emitter · `@` spawn · `E` exit.

**Debug:** open with `?debug` to expose `window.__arc` (`tick(n)`, `snap()`,
`startLevel(i)`) for stepping the fixed sim offline — useful because a
background/hidden tab throttles `requestAnimationFrame`. No effect without the flag.

## FIRST-RUN TASK — keep the `io_arcadeual/` handoff folder in sync

A folder `io_arcadeual/` at the repo root is the self-contained bundle the
portfolio hub needs. Keep it current whenever the title/description/links/status
change. It contains exactly:
- **`app.json`** — content metadata (strict JSON), `tags: ["game"]`,
  `demoUrl: https://gyeboorovsky.github.io/arcadeual/`.
- **`grid-thumbnail.png`** — a bold neon cover (~1200×900) matching the game's
  character.

> Naming note: the app/repo name is **`arcadeual`** (base path `/arcadeual/`).
> The handoff folder is `io_arcadeual/` and grid-config `name` is `io_arcadeual`,
> following the hub's `io_<name>` folder convention. If the hub expects the repo
> and folder names to match exactly, rename accordingly.

## Hosting (must respect — this is what keeps it free)

- **GitHub Pages, public repo, static only.** No server code, no secrets.
- **Base path:** deploys to `https://gyeboorovsky.github.io/arcadeual/`. This app
  uses only **relative paths** (ES module imports, `styles.css`), so it works at
  that base with no build-tool config.
- **Deploy** via `.github/workflows/deploy.yml` on push to `main`
  (`upload-pages-artifact` → `deploy-pages`). CDN caches ~10 min; hard-refresh
  when verifying.

## Security

Everything shipped is public (view-source). **Never commit secrets.** This app
has no backend — progress lives in `localStorage` only.

## Code style

Human-readable, few files, no boilerplate. Keep this `CLAUDE.md` lean; a future
session should understand the whole app from a short read.

## How this app shows up on the hub

Once built/deployed with `io_arcadeual/` ready, print a ready-to-paste
`grid-config.json` snippet (last element of the hub's `apps` array) and remind
the user to drop `io_arcadeual/` into the hub's `APPS/`. Do not edit hub files.
