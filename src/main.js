// Bootstrap: responsive 16:9 letterbox, fixed-timestep loop, and orchestration
// between the Game simulation and the UI screens.
import { VIRT_W, VIRT_H, mapIndexOf } from './levels.js';
import { Renderer, Particles } from './render.js';
import { Game } from './game.js';
import { UI, Progress, LIVES_START } from './ui.js';
import { initInput, input, clearMeta } from './input.js';
import { resume as audioResume, setMuted, toggleMute, startDrone } from './audio.js';

const FIXED = 1 / 120;
const canvas = document.getElementById('game');
const frame = document.getElementById('frame');
const touchEl = document.getElementById('touch');
const rotateEl = document.getElementById('rotate');
const isTouch = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;

const renderer = new Renderer(canvas);
const particles = new Particles();
const game = new Game(renderer, particles);

Progress.load();
setMuted(!!Progress.data.muted);

let paused = false;
let lives = LIVES_START;
let currentMap = 0;

const ui = new UI({
  play: (i, keep = false) => startLevel(i, keep),
  resume: () => { paused = false; ui.hideOverlay(); ui.showHUD(true); },
  restart: () => { paused = false; game.restartLevel(); ui.hideOverlay(); ui.showHUD(true); },
  quit: () => { paused = false; game.state = 'idle'; ui.showHUD(false); },
  mute: () => {},
});

game.onEvent = (type, payload) => {
  if (type === 'win') {
    Progress.clear(payload.levelIndex, payload.time);
    paused = false;
    ui.showHUD(false);
    ui.showWin(payload);
  } else if (type === 'gameover') {
    ui.showHUD(false);
    ui.showGameOver(payload);
  }
  // 'death' auto-respawns inside the Game; HUD reflects it each frame.
};

function startLevel(i, keep) {
  audioResume();
  const m = mapIndexOf(i);
  if (m !== currentMap || !keep) startDrone(m);
  currentMap = m;
  lives = keep ? game.lives : LIVES_START;
  ui.setTheme(m);
  ui.hideOverlay();
  ui.showHUD(true);
  paused = false;
  game.start(i, lives);
}

// ---------- input meta handlers ----------
initInput({
  pause: () => {
    if (game.state === 'play' || game.state === 'dead') {
      if (!paused) { paused = true; ui.showPause(); } else { paused = false; ui.hideOverlay(); ui.showHUD(true); }
    }
  },
  restart: () => { if ((game.state === 'play' || game.state === 'dead') && !paused) game.restartLevel(); },
  mute: () => { const m = toggleMute(); Progress.data.muted = m; Progress.save(); },
});

// ---------- responsive letterbox ----------
function sizeFrame() {
  const W = window.innerWidth, H = window.innerHeight, R = VIRT_W / VIRT_H;
  let w, h;
  if (W / H > R) { h = H; w = h * R; } else { w = W; h = w / R; }
  frame.style.width = Math.round(w) + 'px';
  frame.style.height = Math.round(h) + 'px';
}
window.addEventListener('resize', sizeFrame);
window.addEventListener('orientationchange', sizeFrame);
sizeFrame();

function updateChrome() {
  const overlayHidden = document.getElementById('overlay').classList.contains('hidden');
  const inLevel = !document.getElementById('hud').classList.contains('hidden') || paused;
  const portrait = window.innerHeight > window.innerWidth * 1.05;
  touchEl.classList.toggle('hidden', !(isTouch && !portrait && overlayHidden && inLevel));
  rotateEl.classList.toggle('hidden', !(isTouch && portrait && inLevel && overlayHidden));
}

// ---------- main loop ----------
let last = performance.now();
let acc = 0;
function loop(now) {
  let dt = (now - last) / 1000; last = now;
  if (dt > 0.25) dt = 0.25;
  const stepping = !paused && (game.state === 'play' || game.state === 'dead' || game.state === 'win');
  if (stepping) {
    acc += dt;
    let n = 0;
    while (acc >= FIXED && n < 6) { game.step(FIXED); acc -= FIXED; n++; }
    if (n === 6) acc = 0;
  } else {
    acc = 0;
  }
  if (game.world) game.render();
  if (game.state === 'play' || game.state === 'dead') ui.updateHUD(game);
  updateChrome();
  clearMeta();
  requestAnimationFrame(loop);
}

ui.showTitle();
requestAnimationFrame(loop);

// Optional debug handle for automated/offline verification (adds no behavior
// unless the page is opened with ?debug). Lets a harness step the fixed sim
// deterministically even when requestAnimationFrame is throttled.
if (location.search.includes('debug')) {
  window.__arc = {
    game, particles, input, ui, Progress, startLevel, FIXED,
    tick(n = 1) { for (let i = 0; i < n; i++) game.step(FIXED); },
    snap() { const p = game.player; return { state: game.state, t: +game.time.toFixed(2), lives: game.lives, deaths: game.deaths, x: Math.round(p.x), y: Math.round(p.y), vx: Math.round(p.vx), vy: Math.round(p.vy), grounded: p.grounded, level: game.levelIndex }; },
  };
}
