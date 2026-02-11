// Canvas renderer — all drawing operations

import { W, H } from "../utils/math.js";

let ctx;

export function initRenderer(canvasCtx) {
  ctx = canvasCtx;
}

// ---- Stars ----
export function drawStars(stars) {
  for (const s of stars) {
    ctx.globalAlpha = s.brightness;
    ctx.fillStyle = "#fff";
    ctx.fillRect(s.x, s.y, s.size, s.size);
  }
  ctx.globalAlpha = 1;
}

// ---- Player ----
export function drawPlayer(state) {
  const p = state.player;
  if (p.invincible > 0 && Math.floor(p.invincible / 3) % 2 === 0) return;

  ctx.save();
  ctx.translate(p.x, p.y);

  ctx.fillStyle = "#00e0ff";
  ctx.beginPath();
  ctx.moveTo(0, -p.h / 2);
  ctx.lineTo(-p.w / 2, p.h / 2);
  ctx.lineTo(-p.w / 4, p.h / 3);
  ctx.lineTo(p.w / 4, p.h / 3);
  ctx.lineTo(p.w / 2, p.h / 2);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = state.frameCount % 4 < 2 ? "#ff8800" : "#ffcc00";
  ctx.beginPath();
  ctx.moveTo(-6, p.h / 3);
  ctx.lineTo(0, p.h / 2 + 8 + Math.random() * 6);
  ctx.lineTo(6, p.h / 3);
  ctx.closePath();
  ctx.fill();

  if (state.slowMode) {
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
export function drawPlayerBullets(bullets) {
  ctx.fillStyle = "#88ffff";
  ctx.shadowColor = "#00ccff";
  ctx.shadowBlur = 6;
  for (const b of bullets) {
    ctx.fillRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h);
  }
  ctx.shadowBlur = 0;
}

// ---- Enemies ----
export function drawEnemies(enemies) {
  for (const e of enemies) {
    ctx.save();
    ctx.translate(e.x, e.y);

    if (e.type === "boss") {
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
export function drawEnemyBullets(bullets) {
  for (const b of bullets) {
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

// ---- Items ----
export function drawItems(items) {
  const colors = { power: "#00ff88", bomb: "#ff8800", shield: "#00ccff", life: "#ff4488", score: "#ffff00" };
  const labels = { power: "P", bomb: "B", shield: "S", life: "\u2665", score: "\u2605" };
  for (const it of items) {
    ctx.save();
    ctx.translate(it.x, it.y);
    const bob = Math.sin(it.age * 0.1) * 2;
    ctx.translate(0, bob);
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
export function drawParticles(particles) {
  for (const p of particles) {
    const alpha = p.life / p.maxLife;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

// ---- Title Screen ----
export function drawTitle(state) {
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
  ctx.fillText("\u5F3E \u5E55 \u30B7 \u30E5 \u30FC \u30C6 \u30A3 \u30F3 \u30B0", W / 2, 310);

  if (Math.floor(state.frameCount / 30) % 2 === 0) {
    ctx.fillStyle = "#ffff00";
    ctx.font = "18px monospace";
    ctx.fillText("PRESS Z / SPACE TO START", W / 2, 420);
  }

  ctx.fillStyle = "#aaa";
  ctx.font = "13px monospace";
  ctx.fillText("MOVE: Arrow / WASD", W / 2, 490);
  ctx.fillText("SHOT: Z / Space (hold)", W / 2, 512);
  ctx.fillText("BOMB: X", W / 2, 534);
  ctx.fillText("FOCUS: Shift (slow + hitbox)", W / 2, 556);

  ctx.fillStyle = "#00ccff";
  ctx.font = "14px monospace";
  ctx.fillText("S: Settings", W / 2, 600);

  ctx.fillStyle = "#888";
  ctx.font = "12px monospace";
  ctx.fillText("HIGH SCORE: " + state.hiScore, W / 2, 660);
  ctx.restore();
}

// ---- Game Over Screen ----
export function drawGameOver(state) {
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
  ctx.fillText("SCORE: " + state.score, W / 2, 340);

  if (state.score >= state.hiScore) {
    ctx.fillStyle = "#ffff00";
    ctx.font = "16px monospace";
    ctx.fillText("\u2605 NEW HIGH SCORE! \u2605", W / 2, 375);
  }

  ctx.fillStyle = "#fff";
  ctx.font = "14px monospace";
  ctx.fillText("WAVE REACHED: " + state.wave, W / 2, 410);

  if (Math.floor(state.frameCount / 30) % 2 === 0) {
    ctx.fillStyle = "#aaa";
    ctx.font = "16px monospace";
    ctx.fillText("PRESS Z / SPACE FOR TITLE", W / 2, 480);
  }
  ctx.restore();
}

// ---- Wave Banner ----
export function drawWaveBanner(state) {
  if (state.waveTimer < 120) {
    const wt = state.waveTimer;
    const alpha = wt < 30 ? wt / 30 : wt > 90 ? (120 - wt) / 30 : 1;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = state.bossActive ? "#ff0044" : "#00ccff";
    ctx.font = "bold 32px monospace";
    ctx.textAlign = "center";
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 10;
    const text = state.bossActive ? "!! WARNING !!" : "WAVE " + state.wave;
    ctx.fillText(text, W / 2, H / 2 - 20);
    if (state.bossActive && wt > 30) {
      ctx.fillStyle = "#ffff00";
      ctx.font = "18px monospace";
      ctx.fillText("BOSS APPROACHING", W / 2, H / 2 + 20);
    }
    ctx.restore();
  }
  if (state.waveCleared) {
    ctx.save();
    ctx.fillStyle = "#00ff88";
    ctx.font = "bold 28px monospace";
    ctx.textAlign = "center";
    ctx.shadowColor = "#00ff88";
    ctx.shadowBlur = 10;
    ctx.fillText("WAVE " + state.wave + " CLEAR!", W / 2, H / 2);
    ctx.fillStyle = "#ffff00";
    ctx.font = "16px monospace";
    ctx.fillText("BONUS: +" + (1000 * state.wave), W / 2, H / 2 + 35);
    ctx.restore();
  }
}

// ---- Scene clear ----
export function clearScreen() {
  ctx.fillStyle = "#000";
  ctx.fillRect(-10, -10, W + 20, H + 20);
}

// ---- Shake transform ----
export function applyShake(shakeTimer, shakeIntensity) {
  if (shakeTimer > 0) {
    const sx = (Math.random() - 0.5) * shakeIntensity * (shakeTimer / 15);
    const sy = (Math.random() - 0.5) * shakeIntensity * (shakeTimer / 15);
    ctx.translate(sx, sy);
  }
}

export function getCtx() { return ctx; }
