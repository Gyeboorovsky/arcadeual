// Unified input: keyboard + touch buttons -> a simple action state object.
// Actions: left, right, jump, dash. jumpPressed/dashPressed are one-shot edges.
export const input = {
  left: false, right: false, jump: false, dash: false,
  jumpPressed: false, dashPressed: false,
  // meta edges consumed by ui/game
  pausePressed: false, restartPressed: false, mutePressed: false, anyPressed: false,
};

const keymap = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'jump', KeyW: 'jump', Space: 'jump',
  ShiftLeft: 'dash', ShiftRight: 'dash', KeyJ: 'dash', KeyK: 'dash',
};

let prevJump = false, prevDash = false;

function setAction(act, down) {
  if (act === 'jump') input.jump = down;
  else if (act === 'dash') input.dash = down;
  else input[act] = down;
}

export function initInput(handlers = {}) {
  window.addEventListener('keydown', (e) => {
    if (e.repeat) { if (keymap[e.code]) e.preventDefault(); return; }
    input.anyPressed = true;
    const act = keymap[e.code];
    if (act) { setAction(act, true); e.preventDefault(); }
    if (e.code === 'KeyP' || e.code === 'Escape') { input.pausePressed = true; handlers.pause?.(); }
    if (e.code === 'KeyR') { input.restartPressed = true; handlers.restart?.(); }
    if (e.code === 'KeyM') { input.mutePressed = true; handlers.mute?.(); }
    if (e.code === 'Enter') handlers.enter?.();
  });
  window.addEventListener('keyup', (e) => {
    const act = keymap[e.code];
    if (act) { setAction(act, false); e.preventDefault(); }
  });

  // Touch buttons
  document.querySelectorAll('.tbtn').forEach((btn) => {
    const act = btn.dataset.act;
    const down = (e) => { e.preventDefault(); setAction(act, true); input.anyPressed = true; };
    const up = (e) => { e.preventDefault(); setAction(act, false); };
    btn.addEventListener('pointerdown', down);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('pointerleave', up);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  });

  // Lose all held keys if the window blurs (prevents stuck movement)
  window.addEventListener('blur', clearAll);
}

export function clearAll() {
  input.left = input.right = input.jump = input.dash = false;
  prevJump = prevDash = false;
}

// Call once per frame BEFORE reading edges, to compute pressed edges.
export function updateEdges() {
  input.jumpPressed = input.jump && !prevJump;
  input.dashPressed = input.dash && !prevDash;
  prevJump = input.jump;
  prevDash = input.dash;
}

// Call at end of frame to clear one-shot meta flags.
export function clearMeta() {
  input.pausePressed = input.restartPressed = input.mutePressed = input.anyPressed = false;
}
