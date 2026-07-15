// Procedural WebAudio — no asset files. Small blips for game feel + a subtle
// per-map drone. Everything is created lazily on first user gesture.
let ctx = null;
let master = null;
let muted = false;
let droneNodes = null;

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  return ctx;
}

export function resume() {
  const c = ensure();
  if (c && c.state === 'suspended') c.resume();
}

export function setMuted(m) {
  muted = m;
  if (master) master.gain.setTargetAtTime(m ? 0 : 0.5, ctx.currentTime, 0.02);
  return muted;
}
export function toggleMute() { return setMuted(!muted); }
export function isMuted() { return muted; }

function blip(freq, dur, type = 'square', gain = 0.18, slideTo = null) {
  const c = ensure();
  if (!c || muted) return;
  const t = c.currentTime;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g); g.connect(master);
  osc.start(t); osc.stop(t + dur + 0.02);
}

function noise(dur, gain = 0.2, hp = 800) {
  const c = ensure();
  if (!c || muted) return;
  const t = c.currentTime;
  const n = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, n, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'highpass'; f.frequency.value = hp;
  const g = c.createGain(); g.gain.value = gain;
  src.connect(f); f.connect(g); g.connect(master);
  src.start(t);
}

export const sfx = {
  jump: () => blip(360, 0.14, 'square', 0.14, 640),
  dash: () => { blip(220, 0.16, 'sawtooth', 0.16, 900); noise(0.12, 0.1, 1400); },
  land: () => blip(150, 0.06, 'sine', 0.1, 90),
  death: () => { blip(300, 0.4, 'sawtooth', 0.22, 60); noise(0.35, 0.22, 300); },
  win: () => { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip(f, 0.16, 'triangle', 0.18), i * 90)); },
  select: () => blip(680, 0.05, 'square', 0.1, 820),
  crumble: () => noise(0.18, 0.14, 500),
  ui: () => blip(520, 0.04, 'square', 0.08),
};

// A soft two-note drone that shifts per map. hue selects tuning.
export function startDrone(mapIndex) {
  stopDrone();
  const c = ensure();
  if (!c) return;
  const bases = [[110, 165], [98, 147], [82, 130]];
  const [a, b] = bases[mapIndex % 3];
  const g = c.createGain();
  g.gain.value = 0.0001;
  g.gain.setTargetAtTime(0.05, c.currentTime, 1.5);
  g.connect(master);
  const mk = (f, type) => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.connect(g); o.start(); return o; };
  const o1 = mk(a, 'sine');
  const o2 = mk(b, 'triangle');
  const lfo = c.createOscillator(); lfo.frequency.value = 0.08;
  const lg = c.createGain(); lg.gain.value = 3;
  lfo.connect(lg); lg.connect(o2.frequency); lfo.start();
  droneNodes = { g, o1, o2, lfo };
}
export function stopDrone() {
  if (!droneNodes || !ctx) return;
  const { g, o1, o2, lfo } = droneNodes;
  g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.4);
  [o1, o2, lfo].forEach((o) => { try { o.stop(ctx.currentTime + 1); } catch (e) {} });
  droneNodes = null;
}
