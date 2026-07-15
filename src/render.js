// Canvas renderer: per-map parallax backgrounds, tiles, hazards, entities,
// particles and the player. Everything is drawn in world space offset by the
// camera; the canvas itself is the fixed virtual resolution (VIRT_W x VIRT_H).
import { TILE, ROWS, VIRT_W, VIRT_H } from './levels.js';

export class Particles {
  constructor() { this.list = []; }
  clear() { this.list.length = 0; }
  spawn(x, y, opts) {
    this.list.push({
      x, y, vx: opts.vx ?? 0, vy: opts.vy ?? 0,
      life: opts.life ?? 0.5, max: opts.life ?? 0.5,
      color: opts.color ?? '#fff', size: opts.size ?? 3, grav: opts.grav ?? 0,
    });
  }
  burst(x, y, n, color, spread = 260, life = 0.6, grav = 900) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = Math.random() * spread;
      this.spawn(x, y, { vx: Math.cos(a) * s, vy: Math.sin(a) * s - 80, life: life * (0.6 + Math.random() * 0.6), color, size: 2 + Math.random() * 3, grav });
    }
  }
  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      p.life -= dt;
      if (p.life <= 0) { this.list.splice(i, 1); continue; }
      p.vy += p.grav * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
  }
  draw(ctx, cam) {
    for (const p of this.list) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - cam.x - p.size / 2, p.y - cam.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ambient = [];   // snow / embers
    this.ambientKind = null;
    this.t = 0;
  }

  initAmbient(theme) {
    this.ambient = [];
    this.ambientKind = theme.parallax;
    const n = theme.parallax === 'city' ? 0 : 90;
    for (let i = 0; i < n; i++) {
      this.ambient.push({ x: Math.random() * VIRT_W, y: Math.random() * VIRT_H, s: 0.4 + Math.random() * 1.6, r: 1 + Math.random() * 2 });
    }
  }

  updateAmbient(dt) {
    this.t += dt;
    for (const p of this.ambient) {
      if (this.ambientKind === 'aurora') { // snow drifts down
        p.y += (18 + p.s * 22) * dt; p.x += Math.sin(this.t + p.y * 0.02) * 8 * dt;
        if (p.y > VIRT_H) { p.y = -4; p.x = Math.random() * VIRT_W; }
      } else if (this.ambientKind === 'embers') { // embers rise
        p.y -= (24 + p.s * 30) * dt; p.x += Math.sin(this.t * 1.5 + p.y * 0.03) * 12 * dt;
        if (p.y < -4) { p.y = VIRT_H + 4; p.x = Math.random() * VIRT_W; }
      }
    }
  }

  drawBackground(theme, cam) {
    const ctx = this.ctx;
    const g = ctx.createLinearGradient(0, 0, 0, VIRT_H);
    g.addColorStop(0, theme.bgTop); g.addColorStop(1, theme.bgBot);
    ctx.fillStyle = g; ctx.fillRect(0, 0, VIRT_W, VIRT_H);

    if (theme.parallax === 'city') this._city(theme, cam);
    else if (theme.parallax === 'aurora') this._aurora(theme, cam);
    else this._embers(theme, cam);

    // ambient particles (snow/embers) in screen space
    if (this.ambient.length) {
      ctx.fillStyle = theme.parallax === 'aurora' ? 'rgba(220,240,255,0.8)' : 'rgba(255,170,90,0.85)';
      for (const p of this.ambient) { ctx.globalAlpha = 0.5 + p.s * 0.25; ctx.fillRect(p.x, p.y, p.r, p.r); }
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = theme.fog; ctx.fillRect(0, 0, VIRT_W, VIRT_H);
  }

  _city(theme, cam) {
    const ctx = this.ctx;
    const layers = [{ f: 0.2, h: 200, c: theme.accent2, a: 0.10, w: 90 }, { f: 0.45, h: 150, c: theme.accent, a: 0.13, w: 64 }];
    for (const L of layers) {
      const off = (cam.x * L.f) % L.w;
      ctx.fillStyle = L.c; ctx.globalAlpha = L.a;
      for (let x = -L.w; x < VIRT_W + L.w; x += L.w) {
        const seed = Math.floor((x + cam.x * L.f) / L.w);
        const h = L.h * (0.4 + (Math.abs(Math.sin(seed * 12.9898)) % 1) * 0.9);
        ctx.fillRect(x - off, VIRT_H - h, L.w - 8, h);
      }
    }
    ctx.globalAlpha = 1;
    // neon horizon line
    ctx.strokeStyle = theme.accent; ctx.globalAlpha = 0.25; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, VIRT_H - 60); ctx.lineTo(VIRT_W, VIRT_H - 60); ctx.stroke();
    ctx.globalAlpha = 1;
  }

  _aurora(theme, cam) {
    const ctx = this.ctx;
    // stars
    ctx.fillStyle = 'rgba(200,225,255,0.6)';
    for (let i = 0; i < 60; i++) { const x = (i * 137.5 - cam.x * 0.15) % VIRT_W; const y = (i * 53) % (VIRT_H * 0.6); ctx.globalAlpha = 0.3 + (i % 5) * 0.12; ctx.fillRect((x + VIRT_W) % VIRT_W, y, 2, 2); }
    ctx.globalAlpha = 1;
    // aurora bands
    for (let b = 0; b < 3; b++) {
      ctx.beginPath();
      const base = 90 + b * 46;
      for (let x = 0; x <= VIRT_W; x += 24) {
        const y = base + Math.sin(x * 0.012 + this.t * 0.6 + b) * 28 + Math.sin(x * 0.03 - this.t) * 10;
        x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.strokeStyle = b % 2 ? theme.accent2 : theme.accent;
      ctx.globalAlpha = 0.18; ctx.lineWidth = 22; ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  _embers(theme, cam) {
    const ctx = this.ctx;
    // distant lava glow at bottom
    const g = ctx.createLinearGradient(0, VIRT_H - 160, 0, VIRT_H);
    g.addColorStop(0, 'rgba(255,60,0,0)'); g.addColorStop(1, 'rgba(255,80,20,0.35)');
    ctx.fillStyle = g; ctx.fillRect(0, VIRT_H - 160, VIRT_W, 160);
    // jagged rock silhouettes
    ctx.fillStyle = '#1a0803'; ctx.globalAlpha = 0.8;
    const w = 80, off = (cam.x * 0.35) % w;
    for (let x = -w; x < VIRT_W + w; x += w) {
      const seed = Math.floor((x + cam.x * 0.35) / w);
      const h = 60 + (Math.abs(Math.sin(seed * 7.13)) % 1) * 120;
      ctx.beginPath(); ctx.moveTo(x - off, VIRT_H); ctx.lineTo(x - off + w / 2, VIRT_H - h); ctx.lineTo(x - off + w, VIRT_H); ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // ---------- world ----------
  drawWorld(world, theme, cam) {
    const ctx = this.ctx;
    const c0 = Math.max(0, Math.floor(cam.x / TILE));
    const c1 = Math.min(world.cols - 1, Math.ceil((cam.x + VIRT_W) / TILE));

    if (theme.grid) this._floorGrid(world, theme, cam, c0, c1);

    for (let cy = 0; cy < ROWS; cy++) {
      for (let cx = c0; cx <= c1; cx++) {
        const ch = world.grid[cy][cx];
        if (ch === '.' || ch === '@' || ch === 'E') continue;
        const x = cx * TILE - cam.x, y = cy * TILE - cam.y;
        if (ch === '#' || ch === 'I') this._block(x, y, theme, ch === 'I');
        else if (ch === '=') this._oneway(x, y, theme);
        else if (ch === '*') this._crumble(x, y, theme, world.crumbleAlpha(cx, cy));
        else if (ch === '^') this._spike(x, y, theme);
        else if (ch === '~') this._lavaTile(x, y, theme);
        else if (ch === '>' || ch === '<') this._wind(x, y, theme, ch === '>' ? 1 : -1);
      }
    }

    // movers
    for (const m of world.movers) this._mover(m.x - cam.x, m.y - cam.y, m.w, m.h, theme);
    // saws
    for (const s of world.saws) this._saw(s.x - cam.x, s.y - cam.y, s.r, theme);
    // fireballs
    for (const f of world.fireballs) if (f.alive) this._fireball(f.x - cam.x, f.y - cam.y, f.r, theme);
    // exit
    this._exit(world.exit.x - cam.x, world.exit.y - cam.y, theme);
    // rising lava
    if (world.lava) this._risingLava(world, theme, cam);
  }

  _floorGrid(world, theme, cam, c0, c1) {
    const ctx = this.ctx; ctx.strokeStyle = theme.grid; ctx.lineWidth = 1; ctx.globalAlpha = 1;
    ctx.beginPath();
    for (let cx = c0; cx <= c1 + 1; cx++) { const x = cx * TILE - cam.x; ctx.moveTo(x, 0); ctx.lineTo(x, VIRT_H); }
    for (let cy = 0; cy <= ROWS; cy++) { const y = cy * TILE - cam.y; ctx.moveTo(0, y); ctx.lineTo(VIRT_W, y); }
    ctx.stroke();
  }

  _block(x, y, theme, ice) {
    const ctx = this.ctx;
    ctx.fillStyle = ice ? theme.blockFace : theme.block;
    ctx.fillRect(x, y, TILE, TILE);
    ctx.fillStyle = ice ? 'rgba(200,240,255,0.25)' : theme.blockFace;
    ctx.fillRect(x + 2, y + 2, TILE - 4, 5);
    ctx.strokeStyle = theme.blockEdge; ctx.globalAlpha = ice ? 0.9 : 0.55; ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2);
    ctx.globalAlpha = 1;
  }
  _oneway(x, y, theme) {
    const ctx = this.ctx; ctx.fillStyle = theme.oneway; ctx.globalAlpha = 0.9;
    ctx.fillRect(x + 1, y + 2, TILE - 2, 7); ctx.globalAlpha = 0.3;
    ctx.fillRect(x + 1, y + 9, TILE - 2, 3); ctx.globalAlpha = 1;
  }
  _crumble(x, y, theme, alpha) {
    const ctx = this.ctx; ctx.globalAlpha = alpha;
    ctx.fillStyle = theme.crumble; ctx.fillRect(x, y, TILE, TILE);
    ctx.strokeStyle = theme.blockEdge; ctx.globalAlpha = alpha * 0.5; ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2);
    ctx.beginPath(); ctx.moveTo(x + 8, y); ctx.lineTo(x + 12, y + TILE); ctx.moveTo(x + 22, y); ctx.lineTo(x + 18, y + TILE); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  _spike(x, y, theme) {
    const ctx = this.ctx; ctx.fillStyle = theme.spike;
    ctx.shadowColor = theme.spike; ctx.shadowBlur = 8;
    const n = 3, w = TILE / n;
    for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.moveTo(x + i * w, y + TILE); ctx.lineTo(x + i * w + w / 2, y + 6); ctx.lineTo(x + i * w + w, y + TILE); ctx.closePath(); ctx.fill(); }
    ctx.shadowBlur = 0;
  }
  _lavaTile(x, y, theme) {
    const ctx = this.ctx; ctx.fillStyle = theme.lava;
    const wob = Math.sin(this.t * 3 + x * 0.1) * 2;
    ctx.fillRect(x, y + 4 + wob, TILE, TILE); ctx.globalAlpha = 0.5;
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(x, y + 4 + wob, TILE, 3); ctx.globalAlpha = 1;
  }
  _wind(x, y, theme, dir) {
    const ctx = this.ctx; ctx.strokeStyle = theme.accent; ctx.globalAlpha = 0.18; ctx.lineWidth = 2;
    const p = (this.t * 120) % TILE;
    for (let i = 0; i < 2; i++) { const yy = y + 8 + i * 14; const xx = x + ((p + i * 12) % TILE); ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx + dir * 10, yy); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
  _mover(x, y, w, h, theme) {
    const ctx = this.ctx; ctx.fillStyle = theme.block;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = theme.mover; ctx.shadowColor = theme.mover; ctx.shadowBlur = 10; ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2); ctx.shadowBlur = 0;
    ctx.fillStyle = theme.mover; ctx.globalAlpha = 0.8; ctx.fillRect(x + 3, y + 3, w - 6, 3); ctx.globalAlpha = 1;
  }
  _saw(x, y, r, theme) {
    const ctx = this.ctx; ctx.save(); ctx.translate(x, y); ctx.rotate(this.t * 8);
    ctx.fillStyle = theme.saw; ctx.shadowColor = theme.saw; ctx.shadowBlur = 10;
    const teeth = 10;
    ctx.beginPath();
    for (let i = 0; i < teeth * 2; i++) { const a = (i / (teeth * 2)) * Math.PI * 2; const rr = i % 2 ? r : r * 0.7; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = '#0008'; ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, 7); ctx.fill();
    ctx.restore();
  }
  _fireball(x, y, r, theme) {
    const ctx = this.ctx; ctx.fillStyle = theme.spike; ctx.shadowColor = theme.lava; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.arc(x, y, r * 0.5, 0, 7); ctx.fill();
    ctx.globalAlpha = 1; ctx.shadowBlur = 0;
  }
  _exit(x, y, theme) {
    const ctx = this.ctx; const pulse = 0.6 + Math.sin(this.t * 4) * 0.4;
    ctx.strokeStyle = theme.exit; ctx.shadowColor = theme.exit; ctx.shadowBlur = 18 * pulse; ctx.lineWidth = 3;
    ctx.strokeRect(x + 2, y - TILE + 2, TILE - 4, TILE * 2 - 4);
    ctx.globalAlpha = 0.25 + pulse * 0.3; ctx.fillStyle = theme.exit;
    ctx.fillRect(x + 4, y - TILE + 4, TILE - 8, TILE * 2 - 8);
    ctx.globalAlpha = 1; ctx.shadowBlur = 0;
    ctx.fillStyle = theme.exit; ctx.font = 'bold 12px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText('EXIT', x + TILE / 2, y - TILE - 4);
    ctx.textAlign = 'left';
  }
  _risingLava(world, theme, cam) {
    const ctx = this.ctx; const ly = world.lava.y - cam.y;
    if (ly > VIRT_H) return;
    const grd = ctx.createLinearGradient(0, ly, 0, VIRT_H);
    grd.addColorStop(0, theme.lava); grd.addColorStop(1, '#7a0f00');
    ctx.fillStyle = grd; ctx.fillRect(0, Math.max(0, ly), VIRT_W, VIRT_H - Math.max(0, ly));
    ctx.fillStyle = '#ffd23f'; ctx.globalAlpha = 0.8;
    for (let x = 0; x < VIRT_W; x += 16) { const yy = ly + Math.sin(x * 0.06 + this.t * 4) * 4; ctx.fillRect(x, yy, 16, 4); }
    ctx.globalAlpha = 1;
  }

  drawPlayer(p, theme, cam) {
    const ctx = this.ctx;
    // dash trail
    for (let i = 0; i < p.trail.length; i++) {
      const t = p.trail[i]; ctx.globalAlpha = (i / p.trail.length) * 0.4;
      ctx.fillStyle = theme.trail; ctx.fillRect(t.x - cam.x - 8, t.y - cam.y - 12, 16, 24);
    }
    ctx.globalAlpha = 1;
    const x = p.x - cam.x, y = p.y - cam.y;
    ctx.fillStyle = theme.player; ctx.shadowColor = theme.playerEdge; ctx.shadowBlur = p.dashT > 0 ? 20 : 10;
    this._round(ctx, x, y, p.w, p.h, 5); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = theme.playerEdge; ctx.lineWidth = 2; this._round(ctx, x, y, p.w, p.h, 5); ctx.stroke();
    // eyes (facing)
    ctx.fillStyle = theme.bgBot; const ex = p.face > 0 ? x + p.w - 8 : x + 3;
    ctx.fillRect(ex, y + 6, 3, 5); ctx.fillRect(ex + (p.face > 0 ? -5 : 5), y + 6, 3, 5);
    // dash-ready pip
    if (p.dashesLeft > 0 && p.dashCd <= 0) { ctx.fillStyle = theme.accent2; ctx.beginPath(); ctx.arc(x + p.w / 2, y - 6, 2.5, 0, 7); ctx.fill(); }
  }

  _round(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  clear() { this.ctx.clearRect(0, 0, VIRT_W, VIRT_H); }
}
