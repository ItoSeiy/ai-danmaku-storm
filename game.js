// ============================================================
//  DANMAKU STORM — Pure HTML5 Canvas Bullet-Hell Shooter
// ============================================================

(() => {
"use strict";

// ---- Canvas & Context ----
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const W = canvas.width;   // 480
const H = canvas.height;  // 720

// ---- DOM refs ----
const scoreEl   = document.getElementById("score");
const hiScoreEl = document.getElementById("hiscore");
const waveEl    = document.getElementById("wave");
const livesEl   = document.getElementById("lives");
const bombsEl   = document.getElementById("bombs");

// ---- Game State ----
let state = "title"; // title | playing | gameover | paused
let score = 0;
let hiScore = parseInt(localStorage.getItem("danmaku_hiscore")) || 0;
let lives = 3;
let bombs = 2;
let wave = 0;
let waveTimer = 0;
let waveCleared = false;
let bossActive = false;
let shakeTimer = 0;
let shakeIntensity = 0;
let slowMode = false; // Shift for focused movement
let frameCount = 0;

// ---- Input ----
const keys = {};
document.addEventListener("keydown", e => {
  keys[e.code] = true;
  if (e.code === "Space" || e.code === "ArrowUp" || e.code === "ArrowDown") e.preventDefault();
  if (state === "title" && (e.code === "KeyZ" || e.code === "Space" || e.code === "Enter")) {
    startGame();
  }
  if (state === "gameover" && (e.code === "KeyZ" || e.code === "Space" || e.code === "Enter")) {
    state = "title";
  }
  if (state === "playing" && e.code === "KeyX") {
    useBomb();
  }
});
document.addEventListener("keyup", e => { keys[e.code] = false; });

// ---- Object Pools ----
let player = null;
let playerBullets = [];
let enemies = [];
let enemyBullets = [];
let particles = [];
let items = [];
let stars = [];

// ---- Star Field ----
function initStars() {
  stars = [];
  for (let i = 0; i < 120; i++) {
    stars.push({
      x: Math.random() * W,
      y: Math.random() * H,
      speed: 0.5 + Math.random() * 2.5,
      size: 0.5 + Math.random() * 1.5,
      brightness: 0.3 + Math.random() * 0.7
    });
  }
}

function updateStars() {
  for (const s of stars) {
    s.y += s.speed;
    if (s.y > H) { s.y = 0; s.x = Math.random() * W; }
  }
}

function drawStars() {
  for (const s of stars) {
    ctx.globalAlpha = s.brightness;
    ctx.fillStyle = "#fff";
    ctx.fillRect(s.x, s.y, s.size, s.size);
  }
  ctx.globalAlpha = 1;
}

// ---- Player ----
function createPlayer() {
  return {
    x: W / 2,
    y: H - 80,
    w: 28,
    h: 32,
    speed: 5,
    slowSpeed: 2,
    fireTimer: 0,
    fireRate: 5,
    power: 1,       // 1-4
    invincible: 0,
    hitboxRadius: 2.5
  };
}

function updatePlayer() {
  const p = player;
  if (p.invincible > 0) p.invincible--;
  slowMode = keys["ShiftLeft"] || keys["ShiftRight"];
  const spd = slowMode ? p.slowSpeed : p.speed;

  if (keys["ArrowLeft"]  || keys["KeyA"]) p.x -= spd;
  if (keys["ArrowRight"] || keys["KeyD"]) p.x += spd;
  if (keys["ArrowUp"]    || keys["KeyW"]) p.y -= spd;
  if (keys["ArrowDown"]  || keys["KeyS"]) p.y += spd;

  p.x = Math.max(p.w / 2, Math.min(W - p.w / 2, p.x));
  p.y = Math.max(p.h / 2, Math.min(H - p.h / 2, p.y));

  // Auto-fire
  if (keys["Space"] || keys["KeyZ"]) {
    p.fireTimer++;
    if (p.fireTimer >= p.fireRate) {
      p.fireTimer = 0;
      firePlayerBullets();
    }
  }
}

function firePlayerBullets() {
  const p = player;
  const pw = p.power;
  // Central shot always
  playerBullets.push({ x: p.x, y: p.y - p.h / 2, vx: 0, vy: -12, w: 4, h: 14, dmg: 1 });
  if (pw >= 2) {
    playerBullets.push({ x: p.x - 10, y: p.y - p.h / 2 + 4, vx: -0.5, vy: -11, w: 3, h: 12, dmg: 1 });
    playerBullets.push({ x: p.x + 10, y: p.y - p.h / 2 + 4, vx: 0.5, vy: -11, w: 3, h: 12, dmg: 1 });
  }
  if (pw >= 3) {
    playerBullets.push({ x: p.x - 18, y: p.y - p.h / 2 + 8, vx: -1.2, vy: -10, w: 3, h: 10, dmg: 1 });
    playerBullets.push({ x: p.x + 18, y: p.y - p.h / 2 + 8, vx: 1.2, vy: -10, w: 3, h: 10, dmg: 1 });
  }
  if (pw >= 4) {
    playerBullets.push({ x: p.x - 6, y: p.y - p.h / 2, vx: 0, vy: -13, w: 5, h: 16, dmg: 2 });
    playerBullets.push({ x: p.x + 6, y: p.y - p.h / 2, vx: 0, vy: -13, w: 5, h: 16, dmg: 2 });
  }
}

function drawPlayer() {
  const p = player;
  if (p.invincible > 0 && Math.floor(p.invincible / 3) % 2 === 0) return;

  ctx.save();
  ctx.translate(p.x, p.y);

  // Ship body
  ctx.fillStyle = "#00e0ff";
  ctx.beginPath();
  ctx.moveTo(0, -p.h / 2);
  ctx.lineTo(-p.w / 2, p.h / 2);
  ctx.lineTo(-p.w / 4, p.h / 3);
  ctx.lineTo(p.w / 4, p.h / 3);
  ctx.lineTo(p.w / 2, p.h / 2);
  ctx.closePath();
  ctx.fill();

  // Engine glow
  ctx.fillStyle = frameCount % 4 < 2 ? "#ff8800" : "#ffcc00";
  ctx.beginPath();
  ctx.moveTo(-6, p.h / 3);
  ctx.lineTo(0, p.h / 2 + 8 + Math.random() * 6);
  ctx.lineTo(6, p.h / 3);
  ctx.closePath();
  ctx.fill();

  // Hitbox indicator when slow
  if (slowMode) {
    ctx.beginPath();
    ctx.arc(0, 0, p.hitboxRadius + 4, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255,255,255,0.6)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, p.hitboxRadius, 0, Math.PI * 2);
    ctx.fillStyle = "#fff";
    ctx.fill();
  }

  ctx.restore();
}

// ---- Player Bullets ----
function updatePlayerBullets() {
  for (let i = playerBullets.length - 1; i >= 0; i--) {
    const b = playerBullets[i];
    b.x += b.vx;
    b.y += b.vy;
    if (b.y < -20 || b.x < -20 || b.x > W + 20) {
      playerBullets.splice(i, 1);
    }
  }
}

function drawPlayerBullets() {
  ctx.fillStyle = "#88ffff";
  ctx.shadowColor = "#00ccff";
  ctx.shadowBlur = 6;
  for (const b of playerBullets) {
    ctx.fillRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h);
  }
  ctx.shadowBlur = 0;
}

// ---- Enemies ----
// type: "small" | "medium" | "boss"
function spawnEnemy(type, x, y, pattern) {
  const defs = {
    small:  { w: 20, h: 20, hp: 3,   score: 100,  color: "#ff4444" },
    medium: { w: 32, h: 32, hp: 15,  score: 500,  color: "#ff8800" },
    boss:   { w: 56, h: 56, hp: 200, score: 5000, color: "#cc00ff" }
  };
  const d = defs[type];
  enemies.push({
    type, x, y,
    w: d.w, h: d.h,
    hp: d.hp + wave * (type === "boss" ? 50 : type === "medium" ? 3 : 1),
    maxHp: d.hp + wave * (type === "boss" ? 50 : type === "medium" ? 3 : 1),
    score: d.score,
    color: d.color,
    pattern: pattern || "radial",
    fireTimer: 0,
    fireRate: type === "small" ? 60 : type === "medium" ? 40 : 30,
    age: 0,
    vx: 0, vy: type === "boss" ? 0.5 : 1 + Math.random(),
    phase: 0,
    enterY: type === "boss" ? 100 : null
  });
}

function updateEnemies() {
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    e.age++;

    if (e.type === "boss") {
      // Boss movement
      if (e.y < e.enterY) {
        e.y += e.vy;
      } else {
        e.y = e.enterY + Math.sin(e.age * 0.015) * 30;
        e.x = W / 2 + Math.sin(e.age * 0.008) * 150;
      }
    } else {
      // Regular movement
      e.x += e.vx;
      e.y += e.vy;
      if (e.type === "medium") {
        e.x += Math.sin(e.age * 0.03) * 1.5;
      }
    }

    // Firing
    if (e.y > 0 && e.y < H - 50) {
      e.fireTimer++;
      if (e.fireTimer >= e.fireRate) {
        e.fireTimer = 0;
        fireEnemyPattern(e);
      }
    }

    // Remove if offscreen
    if (e.y > H + 60 || e.x < -60 || e.x > W + 60) {
      enemies.splice(i, 1);
    }
  }
}

function fireEnemyPattern(e) {
  const p = player;
  const angleToPlayer = Math.atan2(p.y - e.y, p.x - e.x);

  switch (e.pattern) {
    case "aimed": {
      // Aimed shot
      const spd = 3 + wave * 0.15;
      enemyBullets.push({
        x: e.x, y: e.y,
        vx: Math.cos(angleToPlayer) * spd,
        vy: Math.sin(angleToPlayer) * spd,
        radius: 4, color: "#ff3333"
      });
      break;
    }
    case "radial": {
      // Radial burst
      const count = 8 + Math.floor(wave / 2);
      const spd = 2 + wave * 0.1;
      const offset = e.age * 0.05;
      for (let j = 0; j < count; j++) {
        const a = (j / count) * Math.PI * 2 + offset;
        enemyBullets.push({
          x: e.x, y: e.y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          radius: 4, color: "#ff6600"
        });
      }
      break;
    }
    case "spiral": {
      // Spiral pattern
      const arms = 3;
      const spd = 2.5 + wave * 0.1;
      for (let a = 0; a < arms; a++) {
        const angle = (a / arms) * Math.PI * 2 + e.phase;
        enemyBullets.push({
          x: e.x, y: e.y,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd,
          radius: 4, color: "#cc44ff"
        });
      }
      e.phase += 0.15;
      break;
    }
    case "spread": {
      // Spread towards player
      const count = 5;
      const arc = 0.6;
      const spd = 3 + wave * 0.1;
      for (let j = 0; j < count; j++) {
        const a = angleToPlayer - arc / 2 + (j / (count - 1)) * arc;
        enemyBullets.push({
          x: e.x, y: e.y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          radius: 4, color: "#ffaa00"
        });
      }
      break;
    }
    case "boss_multi": {
      // Boss uses multiple patterns based on HP phase
      const hpRatio = e.hp / e.maxHp;
      if (hpRatio > 0.66) {
        // Phase 1: radial + aimed
        const count = 16 + wave * 2;
        const spd = 2.2;
        const offset = e.age * 0.04;
        for (let j = 0; j < count; j++) {
          const a = (j / count) * Math.PI * 2 + offset;
          enemyBullets.push({
            x: e.x, y: e.y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            radius: 5, color: "#ff2200"
          });
        }
      } else if (hpRatio > 0.33) {
        // Phase 2: double spiral
        const arms = 5;
        const spd = 2.5;
        for (let a = 0; a < arms; a++) {
          const angle = (a / arms) * Math.PI * 2 + e.phase;
          enemyBullets.push({
            x: e.x, y: e.y,
            vx: Math.cos(angle) * spd,
            vy: Math.sin(angle) * spd,
            radius: 4, color: "#ff00cc"
          });
          const angle2 = (a / arms) * Math.PI * 2 - e.phase;
          enemyBullets.push({
            x: e.x, y: e.y,
            vx: Math.cos(angle2) * spd,
            vy: Math.sin(angle2) * spd,
            radius: 4, color: "#aa00ff"
          });
        }
        e.phase += 0.12;
      } else {
        // Phase 3: everything + faster
        // Dense radial
        const count = 24;
        const spd = 2.8;
        const offset = e.age * 0.06;
        for (let j = 0; j < count; j++) {
          const a = (j / count) * Math.PI * 2 + offset;
          enemyBullets.push({
            x: e.x, y: e.y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            radius: 4, color: "#ff0044"
          });
        }
        // Plus aimed spread
        const arc = 0.8;
        const cnt = 3;
        for (let j = 0; j < cnt; j++) {
          const a = angleToPlayer - arc / 2 + (j / (cnt - 1)) * arc;
          enemyBullets.push({
            x: e.x, y: e.y,
            vx: Math.cos(a) * 4,
            vy: Math.sin(a) * 4,
            radius: 6, color: "#ffff00"
          });
        }
      }
      break;
    }
  }
}

function drawEnemies() {
  for (const e of enemies) {
    ctx.save();
    ctx.translate(e.x, e.y);

    if (e.type === "boss") {
      // Boss body
      const pulse = 1 + Math.sin(e.age * 0.05) * 0.05;
      ctx.scale(pulse, pulse);
      ctx.fillStyle = e.color;
      ctx.beginPath();
      ctx.moveTo(0, -e.h / 2);
      ctx.lineTo(e.w / 2, 0);
      ctx.lineTo(e.w / 3, e.h / 2);
      ctx.lineTo(-e.w / 3, e.h / 2);
      ctx.lineTo(-e.w / 2, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2;
      ctx.stroke();
      // HP bar
      ctx.restore();
      ctx.save();
      ctx.translate(e.x, e.y);
      const barW = 60;
      const ratio = e.hp / e.maxHp;
      ctx.fillStyle = "#333";
      ctx.fillRect(-barW / 2, -e.h / 2 - 14, barW, 6);
      ctx.fillStyle = ratio > 0.5 ? "#00ff44" : ratio > 0.25 ? "#ffaa00" : "#ff0044";
      ctx.fillRect(-barW / 2, -e.h / 2 - 14, barW * ratio, 6);
    } else if (e.type === "medium") {
      ctx.fillStyle = e.color;
      ctx.fillRect(-e.w / 2, -e.h / 2, e.w, e.h);
      ctx.strokeStyle = "#ffcc00";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-e.w / 2, -e.h / 2, e.w, e.h);
    } else {
      // Small - diamond shape
      ctx.fillStyle = e.color;
      ctx.beginPath();
      ctx.moveTo(0, -e.h / 2);
      ctx.lineTo(e.w / 2, 0);
      ctx.lineTo(0, e.h / 2);
      ctx.lineTo(-e.w / 2, 0);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }
}

// ---- Enemy Bullets ----
function updateEnemyBullets() {
  for (let i = enemyBullets.length - 1; i >= 0; i--) {
    const b = enemyBullets[i];
    b.x += b.vx;
    b.y += b.vy;
    if (b.x < -20 || b.x > W + 20 || b.y < -20 || b.y > H + 20) {
      enemyBullets.splice(i, 1);
    }
  }
}

function drawEnemyBullets() {
  for (const b of enemyBullets) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fillStyle = b.color;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius * 0.5, 0, Math.PI * 2);
    ctx.fillStyle = "#fff";
    ctx.globalAlpha = 0.7;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

// ---- Items (Power-ups) ----
function spawnItem(x, y, type) {
  items.push({ x, y, type, vy: 1.5, w: 16, h: 16, age: 0 });
}

function updateItems() {
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i];
    it.y += it.vy;
    it.age++;
    if (it.y > H + 20) { items.splice(i, 1); continue; }

    // Collect
    const dx = it.x - player.x;
    const dy = it.y - player.y;
    if (Math.abs(dx) < 20 && Math.abs(dy) < 20) {
      switch (it.type) {
        case "power":
          player.power = Math.min(4, player.power + 1);
          score += 50;
          break;
        case "bomb":
          bombs = Math.min(5, bombs + 1);
          score += 50;
          break;
        case "shield":
          player.invincible = 180;
          score += 50;
          break;
        case "life":
          lives = Math.min(5, lives + 1);
          score += 100;
          break;
        case "score":
          score += 1000;
          break;
      }
      spawnParticles(it.x, it.y, "#ffffff", 8);
      items.splice(i, 1);
    }
  }
}

function drawItems() {
  for (const it of items) {
    ctx.save();
    ctx.translate(it.x, it.y);
    const bob = Math.sin(it.age * 0.1) * 2;
    ctx.translate(0, bob);

    const colors = { power: "#00ff88", bomb: "#ff8800", shield: "#00ccff", life: "#ff4488", score: "#ffff00" };
    const labels = { power: "P", bomb: "B", shield: "S", life: "♥", score: "★" };
    ctx.fillStyle = colors[it.type] || "#fff";
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#000";
    ctx.font = "bold 11px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(labels[it.type] || "?", 0, 0);
    ctx.restore();
  }
}

// ---- Particles ----
function spawnParticles(x, y, color, count, sizeBase) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 1 + Math.random() * 4;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 20 + Math.random() * 20,
      maxLife: 20 + Math.random() * 20,
      color,
      size: (sizeBase || 2) + Math.random() * 3
    });
  }
}

function updateParticles() {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vx *= 0.97;
    p.vy *= 0.97;
    p.life--;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

function drawParticles() {
  for (const p of particles) {
    const alpha = p.life / p.maxLife;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

// ---- Bomb ----
function useBomb() {
  if (bombs <= 0) return;
  bombs--;
  // Clear all enemy bullets
  for (const b of enemyBullets) {
    spawnParticles(b.x, b.y, "#ffffff", 2);
    score += 10;
  }
  enemyBullets.length = 0;
  // Damage all enemies
  for (const e of enemies) {
    e.hp -= 10;
  }
  // Screen flash
  shakeTimer = 15;
  shakeIntensity = 8;
  spawnParticles(W / 2, H / 2, "#ffffff", 40, 5);
  player.invincible = Math.max(player.invincible, 60);
}

// ---- Collision Detection ----
function checkCollisions() {
  // Player bullets vs enemies
  for (let bi = playerBullets.length - 1; bi >= 0; bi--) {
    const b = playerBullets[bi];
    for (let ei = enemies.length - 1; ei >= 0; ei--) {
      const e = enemies[ei];
      if (Math.abs(b.x - e.x) < e.w / 2 + b.w / 2 &&
          Math.abs(b.y - e.y) < e.h / 2 + b.h / 2) {
        e.hp -= b.dmg;
        playerBullets.splice(bi, 1);
        spawnParticles(b.x, b.y, "#88ffff", 3);
        if (e.hp <= 0) {
          destroyEnemy(e, ei);
        }
        break;
      }
    }
  }

  // Enemy bullets vs player
  if (player.invincible <= 0) {
    for (let i = enemyBullets.length - 1; i >= 0; i--) {
      const b = enemyBullets[i];
      const dx = b.x - player.x;
      const dy = b.y - player.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < b.radius + player.hitboxRadius) {
        playerHit();
        break;
      }
    }
  }

  // Enemy body vs player
  if (player.invincible <= 0) {
    for (const e of enemies) {
      if (Math.abs(player.x - e.x) < e.w / 2 + 6 &&
          Math.abs(player.y - e.y) < e.h / 2 + 6) {
        playerHit();
        break;
      }
    }
  }
}

function destroyEnemy(e, idx) {
  score += e.score;
  spawnParticles(e.x, e.y, e.color, e.type === "boss" ? 60 : 15, e.type === "boss" ? 6 : 3);
  shakeTimer = e.type === "boss" ? 30 : 8;
  shakeIntensity = e.type === "boss" ? 12 : 4;

  // Item drop
  const roll = Math.random();
  if (e.type === "boss") {
    spawnItem(e.x - 20, e.y, "power");
    spawnItem(e.x + 20, e.y, "power");
    spawnItem(e.x, e.y - 15, "bomb");
    spawnItem(e.x, e.y + 15, "life");
    spawnItem(e.x - 30, e.y + 10, "score");
    spawnItem(e.x + 30, e.y + 10, "score");
  } else if (e.type === "medium") {
    if (roll < 0.4) spawnItem(e.x, e.y, "power");
    else if (roll < 0.55) spawnItem(e.x, e.y, "bomb");
    else if (roll < 0.65) spawnItem(e.x, e.y, "score");
  } else {
    if (roll < 0.08) spawnItem(e.x, e.y, "power");
    else if (roll < 0.12) spawnItem(e.x, e.y, "score");
    else if (roll < 0.14) spawnItem(e.x, e.y, "shield");
  }

  if (e.type === "boss") bossActive = false;
  enemies.splice(idx, 1);
}

function playerHit() {
  lives--;
  player.invincible = 120;
  player.power = Math.max(1, player.power - 1);
  shakeTimer = 20;
  shakeIntensity = 10;
  spawnParticles(player.x, player.y, "#ff4444", 30, 4);

  // Drop a power item to recover
  spawnItem(player.x, player.y - 40, "power");

  if (lives <= 0) {
    gameOver();
  }
}

// ---- Wave System ----
const waveDefinitions = [
  // Wave 1: gentle intro
  { spawns: [
    { t: 60,  type: "small", x: 120, pattern: "aimed" },
    { t: 90,  type: "small", x: 240, pattern: "aimed" },
    { t: 120, type: "small", x: 360, pattern: "aimed" },
    { t: 200, type: "small", x: 100, pattern: "radial" },
    { t: 230, type: "small", x: 200, pattern: "aimed" },
    { t: 260, type: "small", x: 300, pattern: "radial" },
    { t: 290, type: "small", x: 380, pattern: "aimed" },
  ]},
  // Wave 2: medium enemies appear
  { spawns: [
    { t: 60,  type: "small", x: 80,  pattern: "aimed" },
    { t: 60,  type: "small", x: 400, pattern: "aimed" },
    { t: 120, type: "medium", x: 240, pattern: "spread" },
    { t: 200, type: "small", x: 150, pattern: "radial" },
    { t: 200, type: "small", x: 330, pattern: "radial" },
    { t: 300, type: "medium", x: 160, pattern: "spiral" },
    { t: 300, type: "medium", x: 320, pattern: "spread" },
  ]},
  // Wave 3: Boss wave
  { spawns: [
    { t: 60,  type: "small", x: 100, pattern: "aimed" },
    { t: 60,  type: "small", x: 380, pattern: "aimed" },
    { t: 120, type: "small", x: 200, pattern: "spiral" },
    { t: 120, type: "small", x: 280, pattern: "spiral" },
    { t: 250, type: "boss", x: 240, pattern: "boss_multi" },
  ]},
  // Wave 4: intense
  { spawns: [
    { t: 30,  type: "medium", x: 120, pattern: "spiral" },
    { t: 30,  type: "medium", x: 360, pattern: "spiral" },
    { t: 90,  type: "small", x: 60,  pattern: "radial" },
    { t: 90,  type: "small", x: 420, pattern: "radial" },
    { t: 150, type: "small", x: 180, pattern: "aimed" },
    { t: 150, type: "small", x: 300, pattern: "aimed" },
    { t: 210, type: "medium", x: 240, pattern: "spread" },
    { t: 300, type: "small", x: 100, pattern: "spiral" },
    { t: 300, type: "small", x: 380, pattern: "spiral" },
    { t: 350, type: "medium", x: 240, pattern: "radial" },
  ]},
  // Wave 5: Boss 2
  { spawns: [
    { t: 60,  type: "medium", x: 120, pattern: "spread" },
    { t: 60,  type: "medium", x: 360, pattern: "spread" },
    { t: 150, type: "small", x: 80,  pattern: "spiral" },
    { t: 150, type: "small", x: 240, pattern: "radial" },
    { t: 150, type: "small", x: 400, pattern: "spiral" },
    { t: 280, type: "boss", x: 240, pattern: "boss_multi" },
  ]},
  // Wave 6: survival rush
  { spawns: [
    { t: 30,  type: "small", x: 80,  pattern: "spiral" },
    { t: 50,  type: "small", x: 160, pattern: "aimed" },
    { t: 70,  type: "small", x: 240, pattern: "radial" },
    { t: 90,  type: "small", x: 320, pattern: "spiral" },
    { t: 110, type: "small", x: 400, pattern: "aimed" },
    { t: 150, type: "medium", x: 120, pattern: "spiral" },
    { t: 150, type: "medium", x: 360, pattern: "spiral" },
    { t: 250, type: "medium", x: 240, pattern: "spread" },
    { t: 300, type: "small", x: 100, pattern: "radial" },
    { t: 300, type: "small", x: 200, pattern: "radial" },
    { t: 300, type: "small", x: 300, pattern: "radial" },
    { t: 300, type: "small", x: 400, pattern: "radial" },
  ]},
  // Wave 7: Final Boss
  { spawns: [
    { t: 60,  type: "medium", x: 100, pattern: "spiral" },
    { t: 60,  type: "medium", x: 380, pattern: "spiral" },
    { t: 120, type: "medium", x: 240, pattern: "spread" },
    { t: 220, type: "boss", x: 240, pattern: "boss_multi" },
  ]},
];

function startWave(n) {
  wave = n;
  waveTimer = 0;
  waveCleared = false;
}

function updateWave() {
  if (waveCleared) return;
  const wIdx = (wave - 1) % waveDefinitions.length;
  const wDef = waveDefinitions[wIdx];
  const loopMultiplier = Math.floor((wave - 1) / waveDefinitions.length);

  waveTimer++;

  for (const s of wDef.spawns) {
    if (waveTimer === s.t) {
      const ex = s.x + (Math.random() - 0.5) * 20;
      spawnEnemy(s.type, ex, -30, s.pattern);
      if (s.type === "boss") bossActive = true;
    }
  }

  // Check if wave is clear
  const lastSpawnTime = Math.max(...wDef.spawns.map(s => s.t));
  if (waveTimer > lastSpawnTime + 60 && enemies.length === 0) {
    waveCleared = true;
    // Bonus
    const bonus = 1000 * wave;
    score += bonus;
    // Next wave after short delay
    setTimeout(() => {
      if (state === "playing") startWave(wave + 1);
    }, 2000);
  }
}

// ---- Game Flow ----
function startGame() {
  state = "playing";
  score = 0;
  lives = 3;
  bombs = 2;
  player = createPlayer();
  playerBullets = [];
  enemies = [];
  enemyBullets = [];
  particles = [];
  items = [];
  bossActive = false;
  frameCount = 0;
  startWave(1);
}

function gameOver() {
  state = "gameover";
  if (score > hiScore) {
    hiScore = score;
    localStorage.setItem("danmaku_hiscore", hiScore);
  }
}

// ---- Draw Screens ----
function drawTitle() {
  // Background stars still animate
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, W, H);
  drawStars();

  // Title
  ctx.save();
  ctx.shadowColor = "#ff0088";
  ctx.shadowBlur = 20;
  ctx.fillStyle = "#ff0088";
  ctx.font = "bold 48px monospace";
  ctx.textAlign = "center";
  ctx.fillText("DANMAKU", W / 2, 200);
  ctx.fillStyle = "#00ccff";
  ctx.shadowColor = "#00ccff";
  ctx.fillText("STORM", W / 2, 260);
  ctx.shadowBlur = 0;

  ctx.fillStyle = "#fff";
  ctx.font = "16px monospace";
  ctx.fillText("弾 幕 シ ュ ー テ ィ ン グ", W / 2, 310);

  // Blink
  if (Math.floor(frameCount / 30) % 2 === 0) {
    ctx.fillStyle = "#ffff00";
    ctx.font = "18px monospace";
    ctx.fillText("PRESS Z / SPACE TO START", W / 2, 420);
  }

  ctx.fillStyle = "#aaa";
  ctx.font = "13px monospace";
  ctx.fillText("MOVE: Arrow / WASD", W / 2, 500);
  ctx.fillText("SHOT: Z / Space (hold)", W / 2, 522);
  ctx.fillText("BOMB: X", W / 2, 544);
  ctx.fillText("FOCUS: Shift (slow + hitbox)", W / 2, 566);

  ctx.fillStyle = "#888";
  ctx.font = "12px monospace";
  ctx.fillText("HIGH SCORE: " + hiScore, W / 2, 640);
  ctx.restore();
}

function drawGameOver() {
  ctx.fillStyle = "rgba(0,0,0,0.7)";
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.shadowColor = "#ff0000";
  ctx.shadowBlur = 15;
  ctx.fillStyle = "#ff0000";
  ctx.font = "bold 42px monospace";
  ctx.textAlign = "center";
  ctx.fillText("GAME OVER", W / 2, 280);
  ctx.shadowBlur = 0;

  ctx.fillStyle = "#fff";
  ctx.font = "20px monospace";
  ctx.fillText("SCORE: " + score, W / 2, 340);

  if (score >= hiScore) {
    ctx.fillStyle = "#ffff00";
    ctx.font = "16px monospace";
    ctx.fillText("★ NEW HIGH SCORE! ★", W / 2, 375);
  }

  ctx.fillStyle = "#fff";
  ctx.font = "14px monospace";
  ctx.fillText("WAVE REACHED: " + wave, W / 2, 410);

  if (Math.floor(frameCount / 30) % 2 === 0) {
    ctx.fillStyle = "#aaa";
    ctx.font = "16px monospace";
    ctx.fillText("PRESS Z / SPACE FOR TITLE", W / 2, 480);
  }
  ctx.restore();
}

function drawWaveBanner() {
  if (waveTimer < 120) {
    const alpha = waveTimer < 30 ? waveTimer / 30 : waveTimer > 90 ? (120 - waveTimer) / 30 : 1;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = bossActive ? "#ff0044" : "#00ccff";
    ctx.font = "bold 32px monospace";
    ctx.textAlign = "center";
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 10;
    const text = bossActive ? "!! WARNING !!" : "WAVE " + wave;
    ctx.fillText(text, W / 2, H / 2 - 20);
    if (bossActive && waveTimer > 30) {
      ctx.fillStyle = "#ffff00";
      ctx.font = "18px monospace";
      ctx.fillText("BOSS APPROACHING", W / 2, H / 2 + 20);
    }
    ctx.restore();
  }
  if (waveCleared) {
    ctx.save();
    ctx.fillStyle = "#00ff88";
    ctx.font = "bold 28px monospace";
    ctx.textAlign = "center";
    ctx.shadowColor = "#00ff88";
    ctx.shadowBlur = 10;
    ctx.fillText("WAVE " + wave + " CLEAR!", W / 2, H / 2);
    ctx.fillStyle = "#ffff00";
    ctx.font = "16px monospace";
    ctx.fillText("BONUS: +" + (1000 * wave), W / 2, H / 2 + 35);
    ctx.restore();
  }
}

// ---- HUD ----
function updateHUD() {
  scoreEl.textContent = score;
  hiScoreEl.textContent = hiScore;
  waveEl.textContent = wave;
  livesEl.textContent = "♥".repeat(Math.max(0, lives));
  bombsEl.textContent = "●".repeat(Math.max(0, bombs));
}

// ---- Main Loop ----
function update() {
  if (state !== "playing") return;
  updatePlayer();
  updatePlayerBullets();
  updateEnemies();
  updateEnemyBullets();
  updateItems();
  updateParticles();
  checkCollisions();
  updateWave();
  if (shakeTimer > 0) shakeTimer--;
}

function draw() {
  ctx.save();

  // Screen shake
  if (shakeTimer > 0) {
    const sx = (Math.random() - 0.5) * shakeIntensity * (shakeTimer / 15);
    const sy = (Math.random() - 0.5) * shakeIntensity * (shakeTimer / 15);
    ctx.translate(sx, sy);
  }

  ctx.fillStyle = "#000";
  ctx.fillRect(-10, -10, W + 20, H + 20);

  drawStars();

  if (state === "title") {
    drawTitle();
  } else if (state === "playing") {
    drawItems();
    drawPlayerBullets();
    drawEnemies();
    drawEnemyBullets();
    drawPlayer();
    drawParticles();
    drawWaveBanner();
    updateHUD();
  } else if (state === "gameover") {
    // Draw the frozen game state behind
    drawItems();
    drawPlayerBullets();
    drawEnemies();
    drawEnemyBullets();
    drawParticles();
    drawGameOver();
    updateHUD();
  }

  ctx.restore();
}

function gameLoop() {
  frameCount++;
  updateStars();
  update();
  draw();
  requestAnimationFrame(gameLoop);
}

// ---- Init ----
initStars();
hiScoreEl.textContent = hiScore;
gameLoop();

})();
