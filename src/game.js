// Core simulation: World (level geometry + dynamic entities + collision the
// player queries) and Game (fixed-step loop, lives, timer, death/win events).
import { TILE, ROWS, VIRT_W, VIRT_H, LEVELS, THEMES, mapIndexOf } from './levels.js';
import { Player } from './player.js';
import { input, updateEdges } from './input.js';
import { sfx } from './audio.js';

const CRUMBLE_DELAY = 0.34;
const MOVER_AMP = 2.4 * TILE;
const MOVER_OMEGA = 1.5;        // rad/s
const SAW_R = 13;
const FIRE_SPEED = 175;
const FIRE_R = 8;
const FIRE_INTERVAL = 1.7;

export class World {
  constructor(levelDef, theme) {
    this.theme = theme;
    const raw = levelDef.rows;
    const width = Math.max(...raw.map((r) => r.length), 1);
    this.cols = width;
    this.rows = ROWS;
    this.pxW = width * TILE;
    this.pxH = ROWS * TILE;
    // Pad to `width`, and BOTTOM-anchor: if a level has fewer than ROWS rows,
    // the missing rows are added at the top so the last authored row is always
    // the bottom (row 15) and floors land correctly at rows 14-15.
    this.grid = [];
    const pad = Math.max(0, ROWS - raw.length);
    for (let r = 0; r < ROWS; r++) {
      const src = r < pad ? '' : (raw[r - pad] || '');
      this.grid.push(src.padEnd(width, '.').split(''));
    }

    this.spawn = { x: TILE, y: (ROWS - 3) * TILE };
    this.exit = { x: (width - 2) * TILE, y: (ROWS - 3) * TILE, w: TILE, h: TILE };
    this.movers = [];
    this.saws = [];
    this.fireballs = [];
    this.emitters = [];
    this.crumble = new Map();
    this.lava = null;
    this.t = 0;

    this._scan(levelDef);
  }

  key(cx, cy) { return cy * this.cols + cx; }

  _scan(levelDef) {
    const g = this.grid;
    const claimed = new Set();       // cells consumed by a multi-tile mover
    for (let cy = 0; cy < ROWS; cy++) {
      for (let cx = 0; cx < this.cols; cx++) {
        const ch = g[cy][cx];
        if (ch === '@') { this.spawn = { x: cx * TILE + (TILE - 18) / 2, y: cy * TILE + TILE - 26 }; g[cy][cx] = '.'; }
        else if (ch === 'E') { this.exit = { x: cx * TILE, y: cy * TILE, w: TILE, h: TILE }; }
        else if (ch === 'o') { this.saws.push({ x: cx * TILE + TILE / 2, y: cy * TILE + TILE / 2, r: SAW_R }); g[cy][cx] = '.'; }
        else if (ch === 'F') { this.emitters.push({ x: cx * TILE + TILE / 2, y: cy * TILE + TILE / 2, timer: (cx * 0.3 + cy * 0.2) % FIRE_INTERVAL }); g[cy][cx] = '.'; }
        else if ((ch === '-' || ch === '|') && !claimed.has(this.key(cx, cy))) {
          // gather the horizontal run of identical chars into one platform
          let len = 1;
          while (cx + len < this.cols && g[cy][cx + len] === ch) len++;
          for (let i = 0; i < len; i++) { claimed.add(this.key(cx + i, cy)); g[cy][cx + i] = '.'; }
          const ox = cx * TILE, oy = cy * TILE;
          this.movers.push({ ox, oy, x: ox, y: oy, px: ox, py: oy, w: len * TILE, h: TILE, axis: ch === '-' ? 'x' : 'y', phase: (cx + cy) * 0.6, dx: 0, dy: 0 });
        }
      }
    }
    if (levelDef.rise) {
      // Derive the rise so a brisk run always beats it, but dawdling burns.
      // Lava starts at the very bottom and reaches the walkable floor top only
      // after ~1.7x the time a max-speed run needs to cross the level.
      const floorTopY = (ROWS - 2) * TILE;               // row 14 top
      const budget = Math.max(8, 1.5 * (levelDef.par || 15));
      const startY = this.pxH;
      const rate = (startY - floorTopY) / budget;
      this.lava = { y: startY, rate, danger: floorTopY };
    }
  }

  // ---- queries used by the player ----
  inBounds(cx, cy) { return cy >= 0 && cy < ROWS; }
  charAt(cx, cy) { return (cx < 0 || cx >= this.cols || cy < 0 || cy >= ROWS) ? '' : this.grid[cy][cx]; }
  isSolid(cx, cy) {
    if (cx < 0 || cx >= this.cols) return true;        // side walls
    if (cy < 0 || cy >= ROWS) return false;             // open above / pit below
    const ch = this.grid[cy][cx];
    if (ch === '#' || ch === 'I') return true;
    if (ch === '*') { const c = this.crumble.get(this.key(cx, cy)); return !(c && c.gone); }
    return false;
  }
  isOneWay(cx, cy) { return this.charAt(cx, cy) === '='; }
  isIceUnder(p) {
    const cx = Math.floor((p.x + p.w / 2) / TILE);
    const cy = Math.floor((p.y + p.h + 1) / TILE);
    return this.charAt(cx, cy) === 'I';
  }
  windAt(px, py) {
    const ch = this.charAt(Math.floor(px / TILE), Math.floor(py / TILE));
    return ch === '>' ? 1 : ch === '<' ? -1 : 0;
  }
  notifyStand(cx, cy) {
    if (this.charAt(cx, cy) === '*') {
      const k = this.key(cx, cy);
      if (!this.crumble.has(k)) { this.crumble.set(k, { t: 0, gone: false }); }
    }
  }
  crumbleAlpha(cx, cy) {
    const c = this.crumble.get(this.key(cx, cy));
    if (!c) return 1;
    if (c.gone) return 0;
    const f = c.t / CRUMBLE_DELAY;
    return 1 - 0.5 * f + (Math.sin(c.t * 40) * 0.15 * f);
  }
  applyMoverCarry(p) {
    for (const m of this.movers) {
      const dxc = (p.x + p.w / 2) - (m.x + m.w / 2);
      const dyc = (p.y + p.h / 2) - (m.y + m.h / 2);
      const ox = (p.w + m.w) / 2 - Math.abs(dxc);
      const oy = (p.h + m.h) / 2 - Math.abs(dyc);
      if (ox > 0 && oy > 0) {
        if (oy <= ox) {
          if (dyc < 0) { p.y = m.y - p.h; if (p.vy > 0) p.vy = 0; p.grounded = true; p.x += m.dx; }
          else { p.y = m.y + m.h; if (p.vy < 0) p.vy = 0; }
        } else {
          if (dxc < 0) p.x = m.x - p.w; else p.x = m.x + m.w;
          p.vx = 0; if (p.dashT > 0) p.dashT = 0;
        }
      }
    }
  }

  update(dt) {
    this.t += dt;
    // movers
    for (const m of this.movers) {
      m.px = m.x; m.py = m.y;
      const s = Math.sin(this.t * MOVER_OMEGA + m.phase) * MOVER_AMP;
      if (m.axis === 'x') { m.x = m.ox + s; m.y = m.oy; }
      else { m.x = m.ox; m.y = m.oy + s; }
      m.dx = m.x - m.px; m.dy = m.y - m.py;
    }
    // crumble timers
    for (const [k, c] of this.crumble) {
      if (c.gone) continue;
      c.t += dt;
      if (c.t >= CRUMBLE_DELAY) { c.gone = true; sfx.crumble(); }
    }
    // emitters -> fireballs
    for (const e of this.emitters) {
      e.timer -= dt;
      if (e.timer <= 0) { e.timer = FIRE_INTERVAL; this.fireballs.push({ x: e.x, y: e.y, vx: -FIRE_SPEED, r: FIRE_R, alive: true }); }
    }
    // fireballs
    for (const f of this.fireballs) {
      if (!f.alive) continue;
      f.x += f.vx * dt;
      const cx = Math.floor(f.x / TILE), cy = Math.floor(f.y / TILE);
      if (f.x < -20 || this.isSolid(cx, cy)) f.alive = false;
    }
    if (this.fireballs.length > 40) this.fireballs = this.fireballs.filter((f) => f.alive);
    // rising lava
    if (this.lava) this.lava.y -= this.lava.rate * dt;
  }

  // ---- death / win tests ----
  hazardHit(p) {
    // Spike / lava tiles, tested against hurtboxes that match the *visible*
    // shape so deaths feel fair: spikes are only deadly in the lower part of
    // the tile, lava just below its surface.
    const x0 = Math.floor((p.x + 2) / TILE), x1 = Math.floor((p.x + p.w - 2) / TILE);
    const y0 = Math.floor((p.y + 2) / TILE), y1 = Math.floor((p.y + p.h - 2) / TILE);
    for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
      const ch = this.charAt(cx, cy);
      if (ch === '~') {
        if (p.y + p.h > cy * TILE + 6) return true;          // touched lava surface
      } else if (ch === '^') {
        const sx = cx * TILE + 4, sy = cy * TILE + 13, sw = TILE - 8, sh = TILE - 13;
        if (p.x + p.w - 3 > sx && p.x + 3 < sx + sw && p.y + p.h - 2 > sy && p.y + 2 < sy + sh) return true;
      }
    }
    // saws
    const pcx = p.x + p.w / 2, pcy = p.y + p.h / 2, pr = 10;
    for (const s of this.saws) { if (Math.hypot(s.x - pcx, s.y - pcy) < s.r + pr) return true; }
    for (const f of this.fireballs) { if (f.alive && Math.hypot(f.x - pcx, f.y - pcy) < f.r + pr) return true; }
    // rising lava
    if (this.lava && p.y + p.h > this.lava.y) return true;
    // fell out of the world
    if (p.y > this.pxH + 48) return true;
    return false;
  }
  exitHit(p) {
    const e = this.exit;
    return p.x < e.x + e.w && p.x + p.w > e.x && p.y < e.y + e.h && p.y + p.h > e.y - TILE;
  }
}

export class Game {
  constructor(renderer, particles) {
    this.renderer = renderer;
    this.particles = particles;
    this.player = new Player();
    this.cam = { x: 0, y: 0 };
    this.state = 'idle';         // idle | play | dead | win
    this.onEvent = () => {};
    this.levelIndex = 0;
    this.lives = 3;
    this.deaths = 0;
    this.time = 0;
    this.deadTimer = 0;
  }

  start(levelIndex, lives) {
    this.levelIndex = levelIndex;
    if (typeof lives === 'number') this.lives = lives;
    this._build();
  }

  _build() {
    const def = LEVELS[this.levelIndex];
    const theme = THEMES[mapIndexOf(this.levelIndex)];
    this.theme = theme;
    this.world = new World(def, theme);
    this.player.reset(this.world.spawn.x, this.world.spawn.y);
    this.cam.x = Math.max(0, Math.min(this.world.pxW - VIRT_W, this.player.cx - VIRT_W * 0.42));
    this.cam.y = 0;
    this.time = 0;
    this.deadTimer = 0;
    this.state = 'play';
    this.particles.clear();
    this.renderer.initAmbient(theme);
  }

  restartLevel() { this._build(); }

  step(dt) {
    updateEdges();
    if (this.state === 'play') this._sim(dt);
    else if (this.state === 'dead') {
      this.deadTimer -= dt;
      this.world.update(dt);
      this.particles.update(dt);
      if (this.deadTimer <= 0) this._afterDeath();
    } else if (this.state === 'win') {
      this.world.update(dt);
      this.particles.update(dt);
    }
    this.renderer.updateAmbient(dt);
  }

  _sim(dt) {
    const p = this.player;
    this.time += dt;
    this.world.update(dt);
    p.update(dt, this.world, input);

    // events -> audio + particles
    const th = this.theme;
    if (p.ev.jumped) { sfx.jump(); this.particles.burst(p.cx, p.y + p.h, 5, th.accent, 120, 0.35, 500); }
    if (p.ev.dashed) { sfx.dash(); this.particles.burst(p.cx, p.cy, 10, th.trail, 220, 0.4, 200); }
    if (p.ev.landed) { sfx.land(); this.particles.burst(p.cx, p.y + p.h, 6, th.accent, 130, 0.3, 400); }

    // camera follow (smoothed, horizontal)
    const tx = Math.max(0, Math.min(this.world.pxW - VIRT_W, p.cx - VIRT_W * 0.42));
    this.cam.x += (tx - this.cam.x) * Math.min(1, dt * 12);
    this.cam.y = Math.max(0, Math.min(Math.max(0, this.world.pxH - VIRT_H), p.cy - VIRT_H * 0.55));

    this.particles.update(dt);

    if (this.world.exitHit(p)) return this._win();
    if (this.world.hazardHit(p)) return this._die();
  }

  _die() {
    if (this.state !== 'play') return;
    const p = this.player; const th = this.theme;
    this.state = 'dead';
    this.deadTimer = 0.55;
    this.deaths++;
    this.lives--;
    p.dead = true;
    sfx.death();
    this.particles.burst(p.cx, p.cy, 26, th.player, 320, 0.7, 700);
    this.particles.burst(p.cx, p.cy, 16, th.accent2, 260, 0.6, 600);
    this.onEvent('death', { lives: this.lives, deaths: this.deaths });
  }

  _afterDeath() {
    if (this.lives <= 0) {
      this.state = 'idle';
      this.onEvent('gameover', { mapIndex: mapIndexOf(this.levelIndex) });
    } else {
      this._build();     // retry same level, keep remaining lives
    }
  }

  _win() {
    this.state = 'win';
    sfx.win();
    this.particles.burst(this.world.exit.x + TILE / 2, this.world.exit.y, 30, this.theme.exit, 300, 0.9, 500);
    this.onEvent('win', { levelIndex: this.levelIndex, time: this.time, deaths: this.deaths });
  }

  render() {
    const r = this.renderer;
    r.clear();
    r.drawBackground(this.theme, this.cam);
    r.drawWorld(this.world, this.theme, this.cam);
    if (this.state !== 'dead') r.drawPlayer(this.player, this.theme, this.cam);
    this.particles.draw(r.ctx, this.cam);
  }
}
