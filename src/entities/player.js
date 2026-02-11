// Player entity — creation, movement, firing

import { W, H, clamp } from "../utils/math.js";
import { isPressed, isShift, isFiring } from "../core/input.js";

export function createPlayer() {
  return {
    x: W / 2,
    y: H - 80,
    w: 28,
    h: 32,
    speed: 5,
    slowSpeed: 2,
    fireTimer: 0,
    fireRate: 5,
    power: 1,
    invincible: 0,
    hitboxRadius: 2.5,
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
  const pw = p.power;
  const bullets = state.playerBullets;

  bullets.push({ x: p.x, y: p.y - p.h / 2, vx: 0, vy: -12, w: 4, h: 14, dmg: 1 });
  if (pw >= 2) {
    bullets.push({ x: p.x - 10, y: p.y - p.h / 2 + 4, vx: -0.5, vy: -11, w: 3, h: 12, dmg: 1 });
    bullets.push({ x: p.x + 10, y: p.y - p.h / 2 + 4, vx: 0.5,  vy: -11, w: 3, h: 12, dmg: 1 });
  }
  if (pw >= 3) {
    bullets.push({ x: p.x - 18, y: p.y - p.h / 2 + 8, vx: -1.2, vy: -10, w: 3, h: 10, dmg: 1 });
    bullets.push({ x: p.x + 18, y: p.y - p.h / 2 + 8, vx: 1.2,  vy: -10, w: 3, h: 10, dmg: 1 });
  }
  if (pw >= 4) {
    bullets.push({ x: p.x - 6, y: p.y - p.h / 2, vx: 0, vy: -13, w: 5, h: 16, dmg: 2 });
    bullets.push({ x: p.x + 6, y: p.y - p.h / 2, vx: 0, vy: -13, w: 5, h: 16, dmg: 2 });
  }
}
