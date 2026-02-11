// Pure collision detection — no DOM/Canvas dependency

export function rectOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
  return Math.abs(ax - bx) < (aw + bw) / 2 &&
         Math.abs(ay - by) < (ah + bh) / 2;
}

export function circlePointDist(cx, cy, px, py) {
  const dx = cx - px;
  const dy = cy - py;
  return Math.sqrt(dx * dx + dy * dy);
}

export function findBulletEnemyHits(playerBullets, enemies) {
  const hits = [];
  const usedBullets = new Set();
  for (let bi = playerBullets.length - 1; bi >= 0; bi--) {
    if (usedBullets.has(bi)) continue;
    const b = playerBullets[bi];
    for (let ei = enemies.length - 1; ei >= 0; ei--) {
      const e = enemies[ei];
      if (rectOverlap(b.x, b.y, b.w, b.h, e.x, e.y, e.w, e.h)) {
        hits.push({ bulletIdx: bi, enemyIdx: ei, bx: b.x, by: b.y, dmg: b.dmg });
        usedBullets.add(bi);
        break;
      }
    }
  }
  return hits;
}

export function findEnemyBulletPlayerHit(enemyBullets, playerX, playerY, hitboxRadius) {
  for (let i = 0; i < enemyBullets.length; i++) {
    const b = enemyBullets[i];
    const dist = circlePointDist(b.x, b.y, playerX, playerY);
    if (dist < b.radius + hitboxRadius) {
      return i;
    }
  }
  return -1;
}

export function findEnemyBodyPlayerHit(enemies, playerX, playerY, bodyRadius) {
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    if (Math.abs(playerX - e.x) < e.w / 2 + bodyRadius &&
        Math.abs(playerY - e.y) < e.h / 2 + bodyRadius) {
      return i;
    }
  }
  return -1;
}
