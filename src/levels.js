// Arcadeual — level data + map themes.
// Levels are ASCII tilemaps (top row first). The loader pads every row to the
// width of its widest row with '.', so empty rows may be written as ''.
//
// LEGEND
//   .  empty            #  solid            =  one-way (stand on top only)
//   ^  spike (deadly)   ~  lava (deadly)    o  saw (deadly)
//   -  horizontal moving platform (a run of '-' is one platform)
//   |  vertical moving platform
//   *  crumbling block (falls shortly after you stand on it)
//   I  ice (solid, slippery)   >  wind→   <  wind←
//   F  fireball emitter (fires toward the left)
//   @  spawn            E  exit
//
// Grids are 16 rows tall; the floor is normally rows 14-15. Keep pits <= 4 wide.

export const TILE = 32;
export const ROWS = 16;
export const VIRT_W = 960;
export const VIRT_H = 540;

// --- Map themes (per group of 10 levels). Colors used by render.js. ---
export const THEMES = [
  {
    id: 'neon', name: 'NEON CITY', sub: 'electric cyber sprawl',
    parallax: 'city',
    bgTop: '#0a0f1f', bgBot: '#04060e', fog: 'rgba(0,229,255,0.05)',
    grid: 'rgba(0,229,255,0.16)',
    block: '#12203a', blockEdge: '#00e5ff', blockFace: '#1b2f52',
    oneway: '#7a5cff',
    spike: '#ff2fb9', saw: '#ff3b6b', crumble: '#3a2f5a', mover: '#00e5ff',
    exit: '#46f2a2', lava: '#ff2fb9',
    accent: '#00e5ff', accent2: '#ff2fb9',
    player: '#e9f6ff', playerEdge: '#00e5ff', trail: '#00e5ff',
    ice: false, rising: false,
  },
  {
    id: 'frozen', name: 'FROZEN DEPTHS', sub: 'a cavern that bites back',
    parallax: 'aurora',
    bgTop: '#071726', bgBot: '#02060c', fog: 'rgba(143,220,255,0.06)',
    grid: null,
    block: '#12324a', blockEdge: '#8fdcff', blockFace: '#1a4462',
    oneway: '#b9a7ff',
    spike: '#dff3ff', saw: '#9fe6ff', crumble: '#2a3f55', mover: '#8fdcff',
    exit: '#7bffcf', lava: '#5fb0ff',
    accent: '#8fdcff', accent2: '#c9a7ff',
    player: '#f2fbff', playerEdge: '#8fdcff', trail: '#c9a7ff',
    ice: true, rising: false,
  },
  {
    id: 'molten', name: 'MOLTEN CORE', sub: 'keep moving or burn',
    parallax: 'embers',
    bgTop: '#2a0a04', bgBot: '#0c0402', fog: 'rgba(255,122,47,0.06)',
    grid: null,
    block: '#3a1408', blockEdge: '#ff7a2f', blockFace: '#4d1e0a',
    oneway: '#ffb15c',
    spike: '#ffd23f', saw: '#ffa23f', crumble: '#5a2a12', mover: '#ff7a2f',
    exit: '#ffe37b', lava: '#ff4b1f',
    accent: '#ff7a2f', accent2: '#ffd23f',
    player: '#fff3e6', playerEdge: '#ff7a2f', trail: '#ffd23f',
    ice: false, rising: true,
  },
];

export const MAPS = THEMES.map((t, i) => ({ ...t, index: i, from: i * 10 }));
export const mapIndexOf = (levelIndex) => Math.floor(levelIndex / 10);
export const levelLabel = (levelIndex) => `${mapIndexOf(levelIndex) + 1}-${(levelIndex % 10) + 1}`;

// Helper builders keep the data terse and correctly aligned.
const rep = (ch, n) => ch.repeat(n);
const floor = (w) => rep('#', w);
// A floor of width w with a pit (empty) from column a for len tiles.
const pit = (w, a, len) => rep('#', a) + rep('.', len) + rep('#', w - a - len);
// A floor of width w with a lava pool from column a for len tiles.
const lavapit = (w, a, len) => rep('#', a) + rep('~', len) + rep('#', w - a - len);

// Each level: { rows:[...16 strings], par:seconds }. Optional: rise:{rate,startRow}.
export const LEVELS = [
  // ============================ MAP 1 — NEON CITY ============================
  // 1-1 — learn to run and jump a lone spike
  { par: 9, rows: [
    '', '', '', '', '', '', '', '', '', '', '', '', '',
    '@' + rep('.', 15) + '^' + rep('.', 13) + '^' + rep('.', 17) + 'E',
    floor(50), floor(50),
  ] },
  // 1-2 — tighter spikes + a small pit
  { par: 12, rows: [
    '', '', '', '', '', '', '', '', '', '', '', '', '',
    '@' + rep('.', 9) + '^.^' + rep('.', 9) + '^' + rep('.', 8) + '^.^' + rep('.', 10) + 'E',
    pit(52, 22, 3), pit(52, 22, 3),
  ] },
  // 1-3 — climb a neon staircase to a raised exit, saw overhead
  { par: 14, rows: [
    '', '', '', '', '', '', '', '', '', '',
    rep('.', 47) + 'E',
    rep('.', 46) + '###',
    rep('.', 43) + 'o' + rep('.', 2) + '###',
    '@' + rep('.', 12) + '^' + rep('.', 8) + '^' + rep('.', 17) + '#########',
    floor(52), floor(52),
  ] },
  // 1-4 — pit gauntlet
  { par: 16, rows: [
    '', '', '', '', '', '', '', '', '', '', '', '',
    rep('.', 20) + '^' + rep('.', 13) + '^',
    '@' + rep('.', 55) + 'E',
    '#'.repeat(12) + '...' + '#'.repeat(9) + '...' + '#'.repeat(9) + '....' + '#'.repeat(18),
    '#'.repeat(12) + '...' + '#'.repeat(9) + '...' + '#'.repeat(9) + '....' + '#'.repeat(18),
  ] },
  // 1-5 — moving platform elevator + saws over a pit
  { par: 18, rows: [
    '', '', '', '', '', '', '', '',
    rep('.', 48) + 'E',
    rep('.', 47) + '###',
    '', '',
    rep('.', 22) + 'o' + rep('.', 10) + 'o',
    '@' + rep('.', 16) + '----' + rep('.', 14) + '####',
    '#'.repeat(18) + rep('.', 20) + '#'.repeat(16),
    '#'.repeat(18) + rep('.', 20) + '#'.repeat(16),
  ] },
  // 1-6 — narrow ledges: hop the one-tile gaps, mind the spikes, void below
  { par: 20, rows: [
    '', '', '', '', '', '', '', '', '', '', '', '', '',
    '@' + rep('.', 20) + '^' + rep('.', 15) + '^' + rep('.', 13) + 'E',
    rep('#', 7) + '###.'.repeat(10) + rep('#', 5),
    rep('#', 7) + '###.'.repeat(10) + rep('#', 5),
  ] },
  // 1-7 — vertical one-way climb threaded with saws
  { par: 22, rows: [
    rep('.', 40) + 'E',
    rep('.', 39) + '###',
    rep('.', 30) + '====',
    rep('.', 34) + 'o',
    rep('.', 20) + '====',
    rep('.', 24) + 'o',
    rep('.', 10) + '====',
    rep('.', 14) + 'o',
    '', '', '', '', '',
    '@' + rep('.', 6) + '^' + rep('.', 40),
    floor(48), floor(48),
  ] },
  // 1-8 — a moving platform rides over the pit; saws hang above
  { par: 22, rows: [
    '', '', '', '', '', '', '', '',
    rep('.', 18) + 'o' + rep('.', 12) + 'o',
    '',
    rep('.', 22) + '------',
    '',
    '@' + rep('.', 12) + '^' + rep('.', 8) + '^' + rep('.', 20) + 'E',
    rep('#', 24) + '....' + rep('#', 24),
    rep('#', 24) + '....' + rep('#', 24),
  ] },
  // 1-9 — saw forest, tight gaps
  { par: 24, rows: [
    '', '', '', '', '', '',
    rep('.', 14) + 'o' + rep('.', 6) + 'o' + rep('.', 6) + 'o' + rep('.', 6) + 'o',
    '', '',
    rep('.', 10) + 'o' + rep('.', 6) + 'o' + rep('.', 6) + 'o' + rep('.', 6) + 'o',
    '', '',
    '@' + rep('.', 6) + '^.^.^.^.^.^.^.^.^.^.^.^.^.^.^.^' + rep('.', 6) + 'E',
    floor(54), floor(54),
    '',
  ] },
  // 1-10 — neon gauntlet finale
  { par: 30, rows: [
    '', '', '', '',
    rep('.', 56) + 'E',
    rep('.', 55) + '###',
    rep('.', 30) + 'o' + rep('.', 8) + '====',
    rep('.', 20) + '====' + rep('.', 6) + 'o',
    rep('.', 34) + '^' + rep('.', 4) + '^',
    rep('.', 24) + '------' + rep('.', 8) + '###',
    rep('.', 12) + 'o' + rep('.', 6) + 'o',
    '@' + rep('.', 6) + '^.^' + rep('.', 4) + '###' + rep('.', 40),
    '#'.repeat(16) + '....' + '#'.repeat(10) + '.....' + '#'.repeat(25),
    '#'.repeat(16) + '....' + '#'.repeat(10) + '.....' + '#'.repeat(25),
  ] },

  // ============================ MAP 2 — FROZEN DEPTHS ============================
  // 2-1 — meet the ice: it does not stop when you do
  { par: 12, rows: [
    '', '', '', '', '', '', '', '', '', '', '', '', '',
    '@' + rep('.', 20) + '^' + rep('.', 20) + 'E',
    'IIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIII',
    floor(50),
  ] },
  // 2-2 — icy floor with pits: you slide, so commit to the jump early
  { par: 15, rows: [
    '', '', '', '', '', '', '', '', '', '', '', '', '',
    '@' + rep('.', 20) + '^' + rep('.', 12) + '^' + rep('.', 20) + 'E',
    rep('I', 16) + '....' + rep('I', 10) + '....' + rep('I', 22),
    rep('I', 16) + '....' + rep('I', 10) + '....' + rep('I', 22),
  ] },
  // 2-3 — wind pushes you toward the spikes
  { par: 17, rows: [
    '', '', '', '', '', '', '', '',
    rep('.', 22) + '>>>' + rep('.', 20),
    rep('.', 22) + '>>>' + rep('.', 20),
    rep('.', 22) + '>>>' + rep('.', 20),
    '', '',
    '@' + rep('.', 30) + '^^' + rep('.', 4) + '^^' + rep('.', 8) + 'E',
    'IIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIII',
    floor(52),
  ] },
  // 2-4 — crumbling ice bridge
  { par: 18, rows: [
    '', '', '', '', '', '', '', '', '', '', '',
    rep('.', 16) + 'o' + rep('.', 14) + 'o',
    '@' + rep('.', 8) + '***********************' + rep('.', 8) + 'E',
    '#'.repeat(9) + rep('.', 23) + '#'.repeat(20),
    '#'.repeat(9) + rep('.', 23) + '#'.repeat(20),
  ] },
  // 2-5 — vertical wind climb on one-ways
  { par: 22, rows: [
    rep('.', 38) + 'E',
    rep('.', 37) + '###',
    rep('.', 28) + '====',
    rep('.', 20) + '>>' + rep('.', 6) + 'o',
    rep('.', 16) + '====',
    rep('.', 20) + '>>',
    rep('.', 8) + '====',
    rep('.', 12) + 'o',
    '', '', '', '',
    '@' + rep('.', 6) + '^' + rep('.', 36),
    'IIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIII',
    floor(44),
  ] },
  // 2-6 — slippery gaps, saws waiting under every overshoot
  { par: 22, rows: [
    '', '', '', '', '', '', '', '', '', '', '',
    rep('.', 12) + 'o' + rep('.', 10) + 'o' + rep('.', 10) + 'o',
    '@' + rep('.', 48) + 'E',
    rep('I', 11) + '...' + rep('I', 8) + '...' + rep('I', 8) + '...' + rep('I', 14),
    rep('I', 11) + '...' + rep('I', 8) + '...' + rep('I', 8) + '...' + rep('I', 14),
  ] },
  // 2-7 — wind + moving platform over a chasm
  { par: 24, rows: [
    '', '', '', '', '', '', '', '',
    rep('.', 24) + '<<<' + rep('.', 20),
    rep('.', 24) + '<<<' + rep('.', 20),
    rep('.', 18) + 'o' + rep('.', 16) + 'o',
    '@' + rep('.', 10) + '----' + rep('.', 18) + '----' + rep('.', 10) + 'E',
    '#'.repeat(14) + rep('.', 28) + '#'.repeat(12),
    '#'.repeat(14) + rep('.', 28) + '#'.repeat(12),
  ] },
  // 2-8 — icicle saws and crumbling steps
  { par: 26, rows: [
    '', '', '', '',
    rep('.', 18) + 'o' + rep('.', 6) + 'o' + rep('.', 6) + 'o',
    '', '',
    rep('.', 12) + '**' + rep('.', 8) + '**' + rep('.', 8) + '**',
    '', '',
    rep('.', 40) + 'E',
    rep('.', 39) + '###',
    '@' + rep('.', 6) + '^.^.^' + rep('.', 30),
    'IIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIII',
    floor(44), '',
  ] },
  // 2-9 — the long slide: ice, wind, spikes, no mistakes
  { par: 28, rows: [
    '', '', '', '', '',
    rep('.', 20) + '>>>>' + rep('.', 20),
    rep('.', 20) + '>>>>' + rep('.', 20),
    '', '',
    rep('.', 14) + 'o' + rep('.', 8) + 'o' + rep('.', 8) + 'o' + rep('.', 6) + 'o',
    '', '',
    '@' + rep('.', 6) + '^' + rep('.', 3) + '^' + rep('.', 3) + '^' + rep('.', 3) + '^' + rep('.', 3) + '^' + rep('.', 3) + '^' + rep('.', 14) + 'E',
    'IIIII....IIIIIIII....IIIIIIII....IIIIIIIIIIIIIIIIIII',
    'IIIII....IIIIIIII....IIIIIIII....IIIIIIIIIIIIIIIIIII',
  ] },
  // 2-10 — frozen finale
  { par: 34, rows: [
    '', '', '',
    rep('.', 58) + 'E',
    rep('.', 57) + '###',
    rep('.', 30) + '<<<' + rep('.', 8) + 'o',
    rep('.', 22) + '====' + rep('.', 8) + '===',
    rep('.', 34) + '**' + rep('.', 6) + '**',
    rep('.', 14) + 'o' + rep('.', 8) + 'o' + rep('.', 8) + 'o',
    rep('.', 24) + '------' + rep('.', 10) + '###',
    '@' + rep('.', 6) + '^.^' + rep('.', 4) + 'IIIII' + rep('.', 40),
    'IIIIIIIIIIIIIIII....IIIIIIIIII.....IIIIIIIIIIIIIIIIIIIIIIIII',
    'IIIIIIIIIIIIIIII....IIIIIIIIII.....IIIIIIIIIIIIIIIIIIIIIIIII',
    '',
  ] },

  // ============================ MAP 3 — MOLTEN CORE ============================
  // 3-1 — meet the rising lava
  { par: 12, rise: { rate: 10, startRow: 15.2 }, rows: [
    '', '', '', '', '', '', '', '', '', '', '', '', '',
    '@' + rep('.', 20) + '^' + rep('.', 20) + 'E',
    floor(50), floor(50),
  ] },
  // 3-2 — lava pits, do not fall
  { par: 15, rise: { rate: 9, startRow: 16 }, rows: [
    '', '', '', '', '', '', '', '', '', '', '',
    rep('.', 18) + '^' + rep('.', 16) + '^',
    '@' + rep('.', 52) + 'E',
    rep('#', 14) + rep('~', 4) + rep('#', 10) + rep('~', 4) + rep('#', 22),
    rep('#', 14) + rep('~', 4) + rep('#', 10) + rep('~', 4) + rep('#', 22),
  ] },
  // 3-3 — fireballs down a corridor
  { par: 17, rise: { rate: 8, startRow: 16 }, rows: [
    '', '', '', '', '', '', '', '', '', '', '',
    rep('.', 12) + 'F' + rep('.', 20) + 'F',
    '@' + rep('.', 10) + '^' + rep('.', 8) + '^' + rep('.', 8) + '^' + rep('.', 12) + 'E',
    floor(54), floor(54),
  ] },
  // 3-4 — crumbling platforms over lava, race the rise
  { par: 18, rise: { rate: 14, startRow: 15 }, rows: [
    '', '', '', '', '', '', '', '', '', '',
    rep('.', 40) + 'E',
    rep('.', 39) + '###',
    '@' + rep('.', 6) + '**' + rep('.', 4) + '**' + rep('.', 4) + '**' + rep('.', 4) + '**' + rep('.', 8) + '###',
    lavapit(52, 8, 40),
    lavapit(52, 8, 40),
  ] },
  // 3-5 — fireball climb
  { par: 22, rise: { rate: 10, startRow: 16 }, rows: [
    rep('.', 40) + 'E',
    rep('.', 39) + '###',
    rep('.', 30) + '====' + rep('.', 6) + 'F',
    '',
    rep('.', 20) + '====' + rep('.', 6) + 'F',
    '',
    rep('.', 10) + '====' + rep('.', 6) + 'F',
    '', '', '', '',
    '@' + rep('.', 6) + '^' + rep('.', 36),
    floor(44), floor(44),
  ] },
  // 3-6 — island-hop the lava sea while fireballs strafe the gaps
  { par: 24, rise: { rate: 7, startRow: 16 }, rows: [
    '', '', '', '', '', '', '', '', '', '', '',
    rep('.', 20) + 'F' + rep('.', 18) + 'F',
    '',
    '@' + rep('.', 54) + 'E' + rep('.', 4),
    rep('#', 12) + '...##'.repeat(8) + rep('#', 8),
    rep('~', 60),
  ] },
  // 3-7 — spikes, fireballs, crumbling — all at once
  { par: 26, rise: { rate: 11, startRow: 15 }, rows: [
    '', '', '', '', '', '',
    rep('.', 16) + 'F' + rep('.', 12) + 'F' + rep('.', 12) + 'F',
    '', '',
    rep('.', 12) + '***' + rep('.', 8) + '***' + rep('.', 8) + '***',
    '', '',
    '@' + rep('.', 6) + '^.^.^' + rep('.', 30) + 'E',
    floor(56), floor(56),
    '',
  ] },
  // 3-8 — the elevator shaft, lava chasing
  { par: 26, rise: { rate: 16, startRow: 15.5 }, rows: [
    rep('.', 42) + 'E',
    rep('.', 41) + '###',
    rep('.', 34) + '===',
    rep('.', 28) + 'o',
    rep('.', 22) + '===',
    rep('.', 16) + 'o',
    rep('.', 10) + '===',
    '', '', '', '',
    '@' + rep('.', 6) + '**' + rep('.', 4) + '**' + rep('.', 30),
    lavapit(46, 20, 12),
    lavapit(46, 20, 12),
  ] },
  // 3-9 — bullet hell corridor
  { par: 28, rise: { rate: 9, startRow: 16 }, rows: [
    '', '', '', '',
    rep('.', 14) + 'F' + rep('.', 10) + 'F' + rep('.', 10) + 'F' + rep('.', 8) + 'F',
    '', '',
    rep('.', 14) + 'F' + rep('.', 10) + 'F' + rep('.', 10) + 'F' + rep('.', 8) + 'F',
    '', '',
    '@' + rep('.', 6) + '^' + rep('.', 3) + '^' + rep('.', 3) + '^' + rep('.', 3) + '^' + rep('.', 20) + 'E',
    floor(58), floor(58),
  ] },
  // 3-10 — the core: everything, and the lava never stops
  { par: 40, rise: { rate: 13, startRow: 15 }, rows: [
    rep('.', 60) + 'E',
    rep('.', 59) + '###',
    rep('.', 40) + 'F' + rep('.', 8) + '===',
    rep('.', 30) + '===' + rep('.', 8) + 'o',
    rep('.', 44) + '**' + rep('.', 4) + '**',
    rep('.', 20) + 'F' + rep('.', 10) + '----' + rep('.', 8) + '###',
    rep('.', 14) + 'o' + rep('.', 8) + 'o',
    rep('.', 24) + '***' + rep('.', 8) + '***',
    '@' + rep('.', 6) + '^.^' + rep('.', 4) + '**' + rep('.', 40),
    lavapit(66, 16, 46),
    lavapit(66, 16, 46),
  ] },
];
