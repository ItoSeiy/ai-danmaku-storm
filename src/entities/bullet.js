// Bullet update logic

import { W, H } from "../utils/math.js";

export function updatePlayerBullets(state) {
  const bullets = state.playerBullets;
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    b.x += b.vx;
    b.y += b.vy;
    if (b.y < -20 || b.x < -20 || b.x > W + 20) {
      bullets.splice(i, 1);
    }
  }
}

export function updateEnemyBullets(state) {
  const bullets = state.enemyBullets;
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    b.x += b.vx;
    b.y += b.vy;
    if (b.x < -20 || b.x > W + 20 || b.y < -20 || b.y > H + 20) {
      bullets.splice(i, 1);
    }
  }
}
