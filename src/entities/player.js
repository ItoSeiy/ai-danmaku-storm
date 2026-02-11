// Player entity — creation, movement, firing

import { W, H, clamp } from "../utils/math.js";
import { isPressed, isShift, isFiring } from "../core/input.js";
import { PLAYER, PLAYER_SHOTS } from "../data/config.js";

export function createPlayer() {
  return {
    x: W / 2,
    y: H - PLAYER.startYOffset,
    w: PLAYER.w,
    h: PLAYER.h,
    speed: PLAYER.speed,
    slowSpeed: PLAYER.focusSpeed,
    fireTimer: 0,
    fireRate: PLAYER.fireRate,
    power: PLAYER.initialPower,
    invincible: 0,
    hitboxRadius: PLAYER.hitboxRadius,
    fired: false,
  };
}

export function updatePlayer(state) {
  const p = state.player;
  if (p.invincible > 0) p.invincible--;

  state.slowMode = isShift();
  const spd = state.slowMode ? p.slowSpeed : p.speed;

  if (isPressed("ArrowLeft")  || isPressed("KeyA")) p.x -= spd;
  if (isPressed("ArrowRight") || isPressed("KeyD")) p.x += spd;
  if (isPressed("ArrowUp")    || isPressed("KeyW")) p.y -= spd;
  if (isPressed("ArrowDown")  || isPressed("KeyS")) p.y += spd;

  p.x = clamp(p.x, p.w / 2, W - p.w / 2);
  p.y = clamp(p.y, p.h / 2, H - p.h / 2);

  if (isFiring()) {
    p.fireTimer++;
    if (p.fireTimer >= p.fireRate) {
      p.fireTimer = 0;
      p.fired = true;
    }
  }
}

export function firePlayerBullets(state) {
  const p = state.player;
  const bullets = state.playerBullets;
  const baseY = p.y - p.h / 2;

  // Always fire power-1 shots, then add per-level
  for (let level = 1; level <= p.power; level++) {
    const shots = PLAYER_SHOTS[level];
    if (!shots) continue;
    for (const s of shots) {
      bullets.push({
        x: p.x + s.dx,
        y: baseY + s.dy,
        vx: s.vx,
        vy: s.vy,
        w: s.w,
        h: s.h,
        dmg: s.dmg,
      });
    }
  }
}
