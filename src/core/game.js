// Central game state and orchestration logic

import { W, H } from "../utils/math.js";
import { PLAYER, BOMB, SHAKE, PARTICLES, DROP_RATES, STARS, GAME } from "../data/config.js";
import { loadHiScore, saveHiScore, getEnemyScore, getBulletCancelScore } from "../systems/score.js";
import { getSpawnsAtTime, isWaveCleared, getWaveBonus } from "../systems/wave.js";
import { findBulletEnemyHits, findEnemyBulletPlayerHit, findEnemyBodyPlayerHit } from "../systems/collision.js";
import { createPlayer, updatePlayer, firePlayerBullets } from "../entities/player.js";
import { spawnEnemy, updateEnemies } from "../entities/enemy.js";
import { updatePlayerBullets, updateEnemyBullets } from "../entities/bullet.js";
import { spawnItem, updateItems } from "../entities/item.js";

// ---- Shared mutable game state ----
export const state = {
  mode: "title",
  score: 0,
  hiScore: loadHiScore(),
  lives: PLAYER.initialLives,
  bombs: PLAYER.initialBombs,
  wave: 0,
  waveTimer: 0,
  waveCleared: false,
  bossActive: false,
  shakeTimer: 0,
  shakeIntensity: 0,
  slowMode: false,
  frameCount: 0,
  player: null,
  playerBullets: [],
  enemies: [],
  enemyBullets: [],
  particles: [],
  items: [],
  stars: [],
  audioInitialized: false,
};

// ---- Stars ----
export function initStars() {
  state.stars = [];
  const [spdMin, spdMax] = STARS.speedRange;
  const [szMin, szMax] = STARS.sizeRange;
  const [brMin, brMax] = STARS.brightnessRange;
  for (let i = 0; i < STARS.count; i++) {
    state.stars.push({
      x: Math.random() * W,
      y: Math.random() * H,
      speed: spdMin + Math.random() * (spdMax - spdMin),
      size: szMin + Math.random() * (szMax - szMin),
      brightness: brMin + Math.random() * (brMax - brMin),
    });
  }
}

export function updateStars() {
  for (const s of state.stars) {
    s.y += s.speed;
    if (s.y > H) { s.y = 0; s.x = Math.random() * W; }
  }
}

// ---- Particles ----
export function spawnParticles(x, y, color, count, sizeBase) {
  const [lifeMin, lifeMax] = PARTICLES.lifeRange;
  const [spdMin, spdMax] = PARTICLES.speedRange;
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = spdMin + Math.random() * (spdMax - spdMin);
    const life = lifeMin + Math.random() * (lifeMax - lifeMin);
    state.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life,
      maxLife: life,
      color,
      size: (sizeBase || PARTICLES.defaultSize) + Math.random() * PARTICLES.sizeRandom,
    });
  }
}

export function updateParticles() {
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vx *= PARTICLES.decay;
    p.vy *= PARTICLES.decay;
    p.life--;
    if (p.life <= 0) state.particles.splice(i, 1);
  }
}

// ---- Audio callback ----
let audioCallback = null;
export function setAudioCallback(fn) { audioCallback = fn; }
function emitAudio(event) { if (audioCallback) audioCallback(event); }

// ---- Bomb ----
export function useBomb() {
  if (state.bombs <= 0) return;
  state.bombs--;
  for (const b of state.enemyBullets) {
    spawnParticles(b.x, b.y, PARTICLES.bulletCancel.color, PARTICLES.bulletCancel.count);
    state.score += getBulletCancelScore();
  }
  state.enemyBullets.length = 0;
  for (const e of state.enemies) {
    e.hp -= BOMB.damage;
  }
  state.shakeTimer = BOMB.shakeTimer;
  state.shakeIntensity = BOMB.shakeIntensity;
  spawnParticles(W / 2, H / 2, PARTICLES.bombFlash.color, PARTICLES.bombFlash.count, PARTICLES.bombFlash.size);
  state.player.invincible = Math.max(state.player.invincible, PLAYER.invincibleOnBomb);
  emitAudio("bomb");
}

// ---- Destroy enemy ----
function destroyEnemy(e, idx) {
  state.score += getEnemyScore(e.type);
  const pe = PARTICLES.enemyDestroy[e.type] || PARTICLES.enemyDestroy.small;
  spawnParticles(e.x, e.y, e.color, pe.count, pe.size);
  const sk = SHAKE.enemyDestroy[e.type] || SHAKE.enemyDestroy.small;
  state.shakeTimer = sk.timer;
  state.shakeIntensity = sk.intensity;

  // Item drops from config
  const dropConfig = DROP_RATES[e.type];
  if (e.type === "boss") {
    for (const entry of dropConfig) {
      for (const [ox, oy] of entry.offsets) {
        spawnItem(state, e.x + ox, e.y + oy, entry.type);
      }
    }
    emitAudio("boss_defeat");
  } else {
    const roll = Math.random();
    for (const entry of dropConfig) {
      if (roll < entry.threshold) {
        spawnItem(state, e.x, e.y, entry.type);
        break;
      }
    }
    emitAudio("explosion");
  }

  if (e.type === "boss") state.bossActive = false;
  state.enemies.splice(idx, 1);
}

// ---- Player hit ----
function playerHit() {
  state.lives--;
  state.player.invincible = PLAYER.invincibleOnHit;
  state.player.power = Math.max(PLAYER.initialPower, state.player.power - 1);
  state.shakeTimer = SHAKE.playerHit.timer;
  state.shakeIntensity = SHAKE.playerHit.intensity;
  spawnParticles(state.player.x, state.player.y, PARTICLES.playerHit.color, PARTICLES.playerHit.count, PARTICLES.playerHit.size);
  spawnItem(state, state.player.x, state.player.y - 40, "power");
  emitAudio("hit");

  if (state.lives <= 0) {
    gameOver();
  }
}

// ---- Collision orchestration ----
export function processCollisions() {
  const s = state;

  const bulletHits = findBulletEnemyHits(s.playerBullets, s.enemies);
  const sortedHits = bulletHits.sort((a, b) => b.bulletIdx - a.bulletIdx);
  for (const hit of sortedHits) {
    const e = s.enemies[hit.enemyIdx];
    if (!e) continue;
    e.hp -= hit.dmg;
    s.playerBullets.splice(hit.bulletIdx, 1);
    spawnParticles(hit.bx, hit.by, PARTICLES.bulletHit.color, PARTICLES.bulletHit.count);
    if (e.hp <= 0) {
      const currentIdx = s.enemies.indexOf(e);
      if (currentIdx !== -1) destroyEnemy(e, currentIdx);
    }
  }

  if (s.player.invincible <= 0) {
    const hitIdx = findEnemyBulletPlayerHit(
      s.enemyBullets, s.player.x, s.player.y, s.player.hitboxRadius
    );
    if (hitIdx >= 0) {
      playerHit();
    }
  }

  if (s.player.invincible <= 0) {
    const bodyHit = findEnemyBodyPlayerHit(
      s.enemies, s.player.x, s.player.y, 6
    );
    if (bodyHit >= 0) {
      playerHit();
    }
  }
}

// ---- Wave update ----
export function updateWave() {
  const s = state;
  if (s.waveCleared) return;

  s.waveTimer++;

  const spawns = getSpawnsAtTime(s.wave, s.waveTimer);
  for (const sp of spawns) {
    spawnEnemy(s, sp.type, sp.x, sp.y, sp.pattern);
    if (sp.type === "boss") {
      s.bossActive = true;
      emitAudio("boss_appear");
    }
  }

  if (isWaveCleared(s.wave, s.waveTimer, s.enemies.length)) {
    s.waveCleared = true;
    s.score += getWaveBonus(s.wave);
    setTimeout(() => {
      if (s.mode === "playing") startWave(s.wave + 1);
    }, GAME.waveClearDelay);
  }
}

function startWave(n) {
  state.wave = n;
  state.waveTimer = 0;
  state.waveCleared = false;
}

// ---- Game flow ----
export function startGame() {
  const s = state;
  s.mode = "playing";
  s.score = 0;
  s.lives = PLAYER.initialLives;
  s.bombs = PLAYER.initialBombs;
  s.player = createPlayer();
  s.playerBullets = [];
  s.enemies = [];
  s.enemyBullets = [];
  s.particles = [];
  s.items = [];
  s.bossActive = false;
  s.frameCount = 0;
  startWave(1);
  emitAudio("game_start");
}

export function gameOver() {
  state.mode = "gameover";
  if (state.score > state.hiScore) {
    state.hiScore = state.score;
    saveHiScore(state.hiScore);
  }
  emitAudio("game_over");
}

// ---- Main update tick ----
export function update() {
  const s = state;
  if (s.mode !== "playing") return;

  updatePlayer(s);
  if (s.player.fired) {
    firePlayerBullets(s);
    s.player.fired = false;
    emitAudio("shot");
  }
  updatePlayerBullets(s);
  updateEnemies(s);
  updateEnemyBullets(s);
  updateItems(s);
  if (s._itemCollected) {
    spawnParticles(s._itemCollected.x, s._itemCollected.y, PARTICLES.itemCollect.color, PARTICLES.itemCollect.count);
    emitAudio("powerup");
    s._itemCollected = null;
  }
  updateParticles();
  processCollisions();
  updateWave();
  if (s.shakeTimer > 0) s.shakeTimer--;
}
