// DOM screens, HUD and localStorage progress. Presentation only — all actions
// are dispatched back to main.js via the callbacks passed to the constructor.
import { THEMES, LEVELS, mapIndexOf, levelLabel } from './levels.js';
import { sfx } from './audio.js';

const KEY = 'arcadeual.progress.v1';
export const fmt = (s) => s.toFixed(2);
const LIVES_START = 3;

export const Progress = {
  data: { cleared: {}, muted: false },
  load() {
    try { this.data = { cleared: {}, muted: false, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; }
    catch (e) { this.data = { cleared: {}, muted: false }; }
    return this.data;
  },
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) {} },
  best(i) { return this.data.cleared[i]; },
  clear(i, time) {
    const prev = this.data.cleared[i];
    if (prev == null || time < prev) this.data.cleared[i] = time;
    this.save();
  },
  isMapUnlocked(m) {
    if (m <= 0) return true;
    for (let i = (m - 1) * 10; i < m * 10; i++) if (this.data.cleared[i] == null) return false;
    return true;
  },
  isMapComplete(m) { for (let i = m * 10; i < m * 10 + 10; i++) if (this.data.cleared[i] == null) return false; return true; },
  isLevelUnlocked(i) {
    const m = mapIndexOf(i);
    if (!this.isMapUnlocked(m)) return false;
    if (i % 10 === 0) return true;
    return this.data.cleared[i - 1] != null;
  },
  mapProgress(m) { let n = 0; for (let i = m * 10; i < m * 10 + 10; i++) if (this.data.cleared[i] != null) n++; return n; },
  starred(i) { const b = this.data.cleared[i]; return b != null && b <= LEVELS[i].par; },
};

export class UI {
  constructor(cb) {
    this.cb = cb;               // { play(i), resume, restart, quit, mute }
    this.stage = document.getElementById('stage');
    this.overlay = document.getElementById('overlay');
    this.hud = document.getElementById('hud');
    this.el = {
      map: document.getElementById('hud-map'),
      level: document.getElementById('hud-level'),
      timer: document.getElementById('hud-timer'),
      par: document.getElementById('hud-par'),
      lives: document.getElementById('hud-lives'),
      deaths: document.getElementById('hud-deaths'),
    };
    this.screen = 'title';
    this.currentMap = 0;
  }

  setTheme(mapIndex) { this.stage.dataset.theme = THEMES[mapIndex].id; }

  _render(html) { this.overlay.innerHTML = html; this.overlay.classList.remove('hidden'); this._wire(); }
  hideOverlay() { this.overlay.classList.add('hidden'); }
  showHUD(on) { this.hud.classList.toggle('hidden', !on); }

  _wire() {
    this.overlay.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => {
      sfx.ui();
      const go = b.dataset.go;
      if (go === 'title') this.showTitle();
      else if (go === 'maps') this.showMaps();
      else if (go === 'levels') this.showLevels(+b.dataset.map);
      else if (go === 'resume') this.cb.resume();
      else if (go === 'restart') this.cb.restart();
      else if (go === 'next') this.cb.play(+b.dataset.level, true);
      else if (go === 'quit') { this.cb.quit(); this.showLevels(this.currentMap); }
    }));
    this.overlay.querySelectorAll('[data-play]').forEach((b) => b.addEventListener('click', () => {
      sfx.select(); this.cb.play(+b.dataset.play);
    }));
    this.overlay.querySelectorAll('[data-map]').forEach((b) => {
      if (b.dataset.go) return;
      b.addEventListener('click', () => { if (b.hasAttribute('disabled')) return; sfx.select(); this.showLevels(+b.dataset.map); });
    });
  }

  // ---------- screens ----------
  showTitle() {
    this.screen = 'title'; this.showHUD(false); this.setTheme(0);
    this._render(`
      <div class="card">
        <h1 class="title">ARCADEUAL</h1>
        <p class="subtitle">3 MOODS · 30 LEVELS · 3 LIVES · NO MERCY</p>
        <p class="lead">A precision platformer tuned for adults. Run, jump and dash
        through a neon city, a frozen cavern and a molten core. Beat the par time,
        keep your lives, and try not to swear.</p>
        <div class="row"><button class="btn" data-go="maps">PLAY</button></div>
        <p class="hint">
          <kbd>←</kbd><kbd>→</kbd> / <kbd>A</kbd><kbd>D</kbd> move &nbsp;·&nbsp;
          <kbd>Space</kbd>/<kbd>W</kbd>/<kbd>↑</kbd> jump &nbsp;·&nbsp;
          <kbd>Shift</kbd>/<kbd>J</kbd> dash &nbsp;·&nbsp;
          <kbd>R</kbd> restart &nbsp;·&nbsp; <kbd>P</kbd> pause &nbsp;·&nbsp; <kbd>M</kbd> mute
          <br>On touch devices, hold the on-screen buttons — play in landscape.
        </p>
      </div>`);
  }

  showMaps() {
    this.screen = 'maps'; this.showHUD(false);
    const cards = THEMES.map((t, m) => {
      const unlocked = Progress.isMapUnlocked(m);
      const prog = Progress.mapProgress(m);
      return `<div class="map-card" data-map="${m}" ${unlocked ? '' : 'disabled'}
                style="--accent:${t.accent}">
                <div class="mname" style="color:${t.accent}">${t.name}</div>
                <div class="mprog">${unlocked ? `${prog}/10 cleared` : '🔒 locked'}</div>
                <div class="mswatch" style="background:linear-gradient(90deg,${t.accent},${t.accent2})"></div>
                <div class="mprog" style="margin-top:8px">${t.sub}</div>
              </div>`;
    }).join('');
    this._render(`
      <div class="card">
        <h2 class="h2">CHOOSE A WORLD</h2>
        <div class="maps">${cards}</div>
        <div class="row"><button class="btn ghost small" data-go="title">← BACK</button></div>
      </div>`);
  }

  showLevels(mapIndex) {
    this.screen = 'levels'; this.currentMap = mapIndex; this.showHUD(false); this.setTheme(mapIndex);
    const t = THEMES[mapIndex];
    const cells = [];
    for (let n = 0; n < 10; n++) {
      const i = mapIndex * 10 + n;
      const unlocked = Progress.isLevelUnlocked(i);
      const best = Progress.best(i);
      const cleared = best != null;
      cells.push(`<div class="lcell ${cleared ? 'cleared' : ''}" ${unlocked ? `data-play="${i}"` : 'disabled'}>
        ${cleared && Progress.starred(i) ? '<span class="star">★</span>' : ''}
        ${unlocked ? (n + 1) : '🔒'}
        ${cleared ? `<span class="best">${fmt(best)}s</span>` : ''}
      </div>`);
    }
    const done = Progress.mapProgress(mapIndex);
    this._render(`
      <div class="card">
        <h2 class="h2" style="color:${t.accent}">${t.name}</h2>
        <p class="subtitle">${t.sub} — ${done}/10 cleared</p>
        <div class="levels">${cells.join('')}</div>
        <div class="row"><button class="btn ghost small" data-go="maps">← WORLDS</button></div>
      </div>`);
  }

  showPause() {
    this.screen = 'pause';
    this._render(`
      <div class="card">
        <h2 class="h2">PAUSED</h2>
        <div class="row">
          <button class="btn" data-go="resume">RESUME</button>
          <button class="btn ghost" data-go="restart">RESTART</button>
          <button class="btn ghost" data-go="quit">QUIT</button>
        </div>
        <p class="hint">Tip: tap dash at the apex of a jump to clear the long gaps.</p>
      </div>`);
  }

  showWin({ levelIndex, time, deaths }) {
    this.screen = 'win';
    const star = time <= LEVELS[levelIndex].par;
    const best = Progress.best(levelIndex);
    const last = levelIndex % 10 === 9;
    const isLastOfAll = levelIndex === LEVELS.length - 1;
    const nextIdx = levelIndex + 1;
    let nextBtn = '';
    if (isLastOfAll) nextBtn = `<button class="btn" data-go="maps">🏆 FINISH</button>`;
    else if (last) nextBtn = `<button class="btn" data-go="maps">NEXT WORLD →</button>`;
    else nextBtn = `<button class="btn" data-go="next" data-level="${nextIdx}">NEXT →</button>`;
    this._render(`
      <div class="card">
        <h2 class="h2">${last ? 'WORLD CLEARED' : 'LEVEL CLEARED'}</h2>
        <p class="subtitle">${levelLabel(levelIndex)}</p>
        <p class="stat" style="font-size:clamp(16px,3vmin,26px)">
          <b>${fmt(time)}s</b> &nbsp; ${star ? '<span style="color:var(--accent2)">★ under par</span>' : `<span style="color:var(--muted)">par ${fmt(LEVELS[levelIndex].par)}s</span>`}
        </p>
        <p class="stat" style="color:var(--muted)">best ${fmt(best)}s &nbsp;·&nbsp; deaths this run ${deaths}</p>
        <div class="row">
          ${nextBtn}
          <button class="btn ghost" data-go="restart">REPLAY</button>
          <button class="btn ghost" data-go="levels" data-map="${mapIndexOf(levelIndex)}">LEVELS</button>
        </div>
      </div>`);
  }

  showGameOver({ mapIndex }) {
    this.screen = 'gameover';
    this._render(`
      <div class="card">
        <h2 class="h2" style="color:var(--danger)">OUT OF LIVES</h2>
        <p class="lead">The ${THEMES[mapIndex].name} takes no prisoners. The whole world
        resets — back to level ${mapIndex + 1}-1 with a fresh set of lives.</p>
        <div class="row">
          <button class="btn" data-play="${mapIndex * 10}">TRY AGAIN</button>
          <button class="btn ghost" data-go="levels" data-map="${mapIndex}">LEVELS</button>
        </div>
      </div>`);
  }

  updateHUD(g) {
    const m = mapIndexOf(g.levelIndex);
    this.el.map.textContent = THEMES[m].name;
    this.el.level.textContent = levelLabel(g.levelIndex);
    this.el.timer.textContent = fmt(g.time);
    this.el.par.textContent = 'par ' + fmt(LEVELS[g.levelIndex].par);
    this.el.par.style.color = g.time > LEVELS[g.levelIndex].par ? 'var(--danger)' : 'var(--muted)';
    this.el.lives.textContent = '♥'.repeat(Math.max(0, g.lives)) || '—';
    this.el.deaths.textContent = '☠ ' + g.deaths;
  }
}

export { LIVES_START };
