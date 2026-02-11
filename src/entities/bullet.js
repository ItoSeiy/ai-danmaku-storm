// Bullet update logic

import { W, H } from "../utils/math.js";
import { BULLET_OFFSCREEN_MARGIN } from "../data/config.js";

export function updatePlayerBullets(state) {
  const bullets = state.playerBullets;
  const m = BULLET_OFFSCREEN_MARGIN;
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    b.x += b.vx;
    b.y += b.vy;
    if (b.y < -m || b.x < -m || b.x > W + m) {
      bullets.splice(i, 1);
    }
  }
}

export function updateEnemyBullets(state) {
  const bullets = state.enemyBullets;
  const m = BULLET_OFFSCREEN_MARGIN;
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    b.x += b.vx;
    b.y += b.vy;
    if (b.x < -m || b.x > W + m || b.y < -m || b.y > H + m) {
      bullets.splice(i, 1);
    }
  }
}
