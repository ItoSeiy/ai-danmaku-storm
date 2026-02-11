import test from 'node:test';
import assert from 'node:assert/strict';
import {
  rectOverlap,
  circlePointDist,
  findBulletEnemyHits,
  findEnemyBulletPlayerHit,
  findEnemyBodyPlayerHit,
} from '../src/systems/collision.js';

// ---- rectOverlap ----

test('rectOverlap: overlapping rectangles', () => {
  assert.equal(rectOverlap(0, 0, 10, 10, 5, 5, 10, 10), true);
});

test('rectOverlap: non-overlapping rectangles', () => {
  assert.equal(rectOverlap(0, 0, 10, 10, 100, 100, 10, 10), false);
});

test('rectOverlap: touching edge (distance equals half-sum) is NOT overlap', () => {
  // centers at (0,0) w=10 and (10,0) w=10 → |0-10|=10, (10+10)/2=10 → not < so false
  assert.equal(rectOverlap(0, 0, 10, 10, 10, 0, 10, 10), false);
});

test('rectOverlap: barely overlapping', () => {
  assert.equal(rectOverlap(0, 0, 10, 10, 9, 0, 10, 10), true);
});

test('rectOverlap: same position', () => {
  assert.equal(rectOverlap(5, 5, 10, 10, 5, 5, 10, 10), true);
});

// ---- circlePointDist ----

test('circlePointDist: same point', () => {
  assert.equal(circlePointDist(0, 0, 0, 0), 0);
});

test('circlePointDist: known distance', () => {
  assert.equal(circlePointDist(0, 0, 3, 4), 5);
});

test('circlePointDist: horizontal', () => {
  assert.equal(circlePointDist(10, 0, 0, 0), 10);
});

// ---- findBulletEnemyHits ----

test('findBulletEnemyHits: bullet hits enemy', () => {
  const bullets = [{ x: 100, y: 100, w: 10, h: 10, dmg: 1 }];
  const enemies = [{ x: 100, y: 100, w: 20, h: 20 }];
  const hits = findBulletEnemyHits(bullets, enemies);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].bulletIdx, 0);
  assert.equal(hits[0].enemyIdx, 0);
});

test('findBulletEnemyHits: bullet misses enemy', () => {
  const bullets = [{ x: 0, y: 0, w: 5, h: 5, dmg: 1 }];
  const enemies = [{ x: 500, y: 500, w: 20, h: 20 }];
  const hits = findBulletEnemyHits(bullets, enemies);
  assert.equal(hits.length, 0);
});

test('findBulletEnemyHits: one bullet hits one of multiple enemies', () => {
  const bullets = [{ x: 100, y: 100, w: 10, h: 10, dmg: 1 }];
  const enemies = [
    { x: 500, y: 500, w: 20, h: 20 },
    { x: 100, y: 100, w: 20, h: 20 },
  ];
  const hits = findBulletEnemyHits(bullets, enemies);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].enemyIdx, 1);
});

test('findBulletEnemyHits: each bullet hits at most one enemy', () => {
  const bullets = [{ x: 100, y: 100, w: 10, h: 10, dmg: 1 }];
  const enemies = [
    { x: 100, y: 100, w: 20, h: 20 },
    { x: 100, y: 100, w: 20, h: 20 },
  ];
  const hits = findBulletEnemyHits(bullets, enemies);
  assert.equal(hits.length, 1);
});

test('findBulletEnemyHits: empty arrays return no hits', () => {
  assert.equal(findBulletEnemyHits([], []).length, 0);
});

// ---- findEnemyBulletPlayerHit ----

test('findEnemyBulletPlayerHit: bullet hits player', () => {
  const bullets = [{ x: 10, y: 10, radius: 5 }];
  const idx = findEnemyBulletPlayerHit(bullets, 10, 10, 3);
  assert.equal(idx, 0);
});

test('findEnemyBulletPlayerHit: bullet misses player', () => {
  const bullets = [{ x: 100, y: 100, radius: 5 }];
  const idx = findEnemyBulletPlayerHit(bullets, 0, 0, 3);
  assert.equal(idx, -1);
});

test('findEnemyBulletPlayerHit: boundary (distance equals sum of radii) is no hit', () => {
  // Place bullet at distance exactly = bullet.radius + hitboxRadius
  const bullets = [{ x: 8, y: 0, radius: 5 }];
  const idx = findEnemyBulletPlayerHit(bullets, 0, 0, 3);
  assert.equal(idx, -1);
});

// ---- findEnemyBodyPlayerHit ----

test('findEnemyBodyPlayerHit: player overlaps enemy', () => {
  const enemies = [{ x: 10, y: 10, w: 20, h: 20 }];
  const idx = findEnemyBodyPlayerHit(enemies, 10, 10, 5);
  assert.equal(idx, 0);
});

test('findEnemyBodyPlayerHit: player far from enemy', () => {
  const enemies = [{ x: 200, y: 200, w: 20, h: 20 }];
  const idx = findEnemyBodyPlayerHit(enemies, 0, 0, 5);
  assert.equal(idx, -1);
});

test('findEnemyBodyPlayerHit: empty enemy array returns -1', () => {
  assert.equal(findEnemyBodyPlayerHit([], 10, 10, 5), -1);
});
