// Player physics + game feel. Collision is resolved against a `world` object
// (implemented in game.js) that answers isSolid / isOneWay / isIce / windAt and
// exposes moving platforms. Units are pixels; time in seconds.
import { TILE } from './levels.js';

const GRAV = 2100;
const MAX_FALL = 1000;
const RUN = 214;               // max horizontal run speed
const ACCEL_G = 2600;          // ground acceleration
const ACCEL_A = 1900;          // air acceleration
const FRICTION_G = 2500;       // ground stop when no input
const FRICTION_ICE = 300;      // ice barely slows you
const JUMP_V = 690;            // ~3.5 tiles high
const JUMP_CUT = 0.45;         // velocity kept when jump released early
const COYOTE = 0.09;           // grace after leaving a ledge
const BUFFER = 0.11;           // jump pressed slightly before landing
const DASH_SPEED = 540;
const DASH_TIME = 0.14;
const DASH_COOLDOWN = 0.34;
const WIND_ACCEL = 1050;

export class Player {
  constructor() { this.reset(0, 0); }

  reset(x, y) {
    this.w = 18; this.h = 26;
    this.x = x; this.y = y;
    this.vx = 0; this.vy = 0;
    this.face = 1;
    this.grounded = false;
    this.coyote = 0; this.buffer = 0;
    this.dashT = 0; this.dashCd = 0; this.dashDir = 1;
    this.dashesLeft = 1;         // refreshed on ground
    this.jumpHeld = false;
    // one-shot events for audio/particles
    this.ev = { jumped: false, dashed: false, landed: false };
    this.trail = [];             // recent positions for dash trail
    this.dead = false;
  }

  get cx() { return this.x + this.w / 2; }
  get cy() { return this.y + this.h / 2; }

  update(dt, world, keys) {
    this.ev.jumped = this.ev.dashed = this.ev.landed = false;
    const wasGrounded = this.grounded;

    // ---- timers ----
    this.coyote -= dt; this.buffer -= dt; this.dashCd -= dt;
    if (keys.jumpPressed) this.buffer = BUFFER;

    // ---- horizontal intent ----
    const dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    if (dir !== 0) this.face = dir;

    if (this.dashT > 0) {
      // Dashing: locked speed, gravity suspended
      this.dashT -= dt;
      this.vx = this.dashDir * DASH_SPEED;
      this.vy = 0;
      this.trail.push({ x: this.cx, y: this.cy });
    } else {
      // Normal movement
      const accel = this.grounded ? ACCEL_G : ACCEL_A;
      if (dir !== 0) {
        this.vx += dir * accel * dt;
        this.vx = Math.max(-RUN, Math.min(RUN, this.vx));
      } else {
        // friction: ice keeps your momentum
        const onIce = this.grounded && world.isIceUnder(this);
        const fr = (this.grounded ? (onIce ? FRICTION_ICE : FRICTION_G) : ACCEL_A * 0.35) * dt;
        if (this.vx > 0) this.vx = Math.max(0, this.vx - fr);
        else if (this.vx < 0) this.vx = Math.min(0, this.vx + fr);
      }
      // wind
      const wind = world.windAt(this.cx, this.cy);
      if (wind !== 0) this.vx += wind * WIND_ACCEL * dt;

      // gravity
      this.vy += GRAV * dt;
      if (this.vy > MAX_FALL) this.vy = MAX_FALL;

      // ---- jump (with coyote + buffer) ----
      const canJump = this.grounded || this.coyote > 0;
      if (this.buffer > 0 && canJump) {
        this.vy = -JUMP_V;
        this.grounded = false;
        this.coyote = 0; this.buffer = 0;
        this.jumpHeld = true;
        this.ev.jumped = true;
      }
      // variable height: cut the rise when jump released
      if (!keys.jump && this.jumpHeld && this.vy < 0) {
        this.vy *= JUMP_CUT;
        this.jumpHeld = false;
      }
      if (keys.jump === false) this.jumpHeld = false;

      // ---- dash ----
      if (keys.dashPressed && this.dashCd <= 0 && this.dashesLeft > 0) {
        this.dashDir = dir !== 0 ? dir : this.face;
        this.dashT = DASH_TIME;
        this.dashCd = DASH_COOLDOWN;
        this.dashesLeft--;
        this.vx = this.dashDir * DASH_SPEED;
        this.vy = 0;
        this.ev.dashed = true;
      }
    }

    // ---- integrate + collide (X then Y) ----
    this.grounded = false;
    this.x += this.vx * dt;
    this._resolveX(world);
    this.y += this.vy * dt;
    this._resolveY(world);

    // ---- ride moving platforms ----
    world.applyMoverCarry(this);

    // ---- landed / grounded refresh ----
    if (this.grounded) {
      this.coyote = COYOTE;
      this.dashesLeft = 1;
      if (!wasGrounded && this.vyPrevFall > 160) this.ev.landed = true;
    }
    this.vyPrevFall = this.grounded ? 0 : Math.max(this.vyPrevFall || 0, this.vy);
    if (this.grounded) this.vyPrevFall = 0;

    // trim trail
    if (this.trail.length > 14) this.trail.splice(0, this.trail.length - 14);
    if (this.dashT <= 0 && this.trail.length) this.trail.length = Math.max(0, this.trail.length - 1);
  }

  _resolveX(world) {
    const top = Math.floor(this.y / TILE);
    const bot = Math.floor((this.y + this.h - 1) / TILE);
    if (this.vx > 0) {
      const col = Math.floor((this.x + this.w - 1) / TILE);
      for (let cy = top; cy <= bot; cy++) {
        if (world.isSolid(col, cy)) { this.x = col * TILE - this.w; this.vx = 0; if (this.dashT > 0) this.dashT = 0; break; }
      }
    } else if (this.vx < 0) {
      const col = Math.floor(this.x / TILE);
      for (let cy = top; cy <= bot; cy++) {
        if (world.isSolid(col, cy)) { this.x = (col + 1) * TILE; this.vx = 0; if (this.dashT > 0) this.dashT = 0; break; }
      }
    }
  }

  _resolveY(world) {
    const left = Math.floor(this.x / TILE);
    const right = Math.floor((this.x + this.w - 1) / TILE);
    if (this.vy > 0) {
      // Probe the row the feet are entering (use y+h, the exclusive bottom, so
      // resting exactly on a tile boundary reads the floor, not the empty row above).
      const row = Math.floor((this.y + this.h) / TILE);
      const rowTop = row * TILE;
      const prevBottom = (this.y + this.h) - this.vy / 120;
      for (let cx = left; cx <= right; cx++) {
        const solid = world.isSolid(cx, row);
        const oneway = !solid && world.isOneWay(cx, row) && prevBottom <= rowTop + 2;
        if (solid || oneway) {
          this.y = rowTop - this.h; this.vy = 0; this.grounded = true;
          world.notifyStand(cx, row);
          break;
        }
      }
    } else if (this.vy < 0) {
      const row = Math.floor(this.y / TILE);
      for (let cx = left; cx <= right; cx++) {
        if (world.isSolid(cx, row)) { this.y = (row + 1) * TILE; this.vy = 0; this.jumpHeld = false; break; }
      }
    }
  }
}
