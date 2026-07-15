# Arcadeual

A hard, vector-styled **2D precision platformer**. Three worlds, each with its own
mood — **Neon City**, **Frozen Depths**, **Molten Core** — 10 levels apiece
(**30 total**). Tuned for adults: tight execution, a shared **3-life pool** per
world (run out and the whole world resets), and **par times** to chase. Molten
Core adds rising lava, because of course it does.

**▶ Play:** https://gyeboorovsky.github.io/arcadeual/

No installs, no build step, no assets — pure HTML5 Canvas, ES modules and
procedural WebAudio. Progress is saved in your browser.

## Controls

| Action | Keys |
| --- | --- |
| Move | `←` `→` / `A` `D` |
| Jump (hold for height) | `Space` / `W` / `↑` |
| Dash | `Shift` / `J` |
| Restart level | `R` |
| Pause | `P` / `Esc` |
| Mute | `M` |

On touch devices, hold the on-screen buttons — play in **landscape** (portrait
shows a rotate prompt).

Tips: hold jump longer to jump higher; tap dash at the apex of a jump to clear the
long gaps; you refresh one dash every time you touch the ground.

## Run locally

It's fully static, but ES modules need to be served over http (not `file://`):

```bash
python -m http.server 8000
# then open http://localhost:8000
```

Add `?debug` to the URL to expose `window.__arc` for stepping the fixed-timestep
simulation by hand (handy when a background tab throttles animation frames).

## Editing / adding levels

All 30 levels are ASCII tilemaps in [`src/levels.js`](src/levels.js) — see the
legend at the top of that file. Each map's palette and special mechanics live in
the same file's `THEMES` array. Everything else is engine.

## License

Personal hobby project. Do what you like with the code.
