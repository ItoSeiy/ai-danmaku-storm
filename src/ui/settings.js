// Settings screen — Canvas-drawn UI for audio volume control

import { W, H } from "../utils/math.js";
import AudioManager from "../audio/audio-manager.js";

const ITEMS = ["bgm", "se", "mute", "back"];
let cursor = 0;

export function resetSettings() {
  cursor = 0;
}

export function handleSettingsKey(code) {
  if (code === "ArrowUp" || code === "KeyW") {
    cursor = (cursor - 1 + ITEMS.length) % ITEMS.length;
    AudioManager.playSE("shot");
  }
  if (code === "ArrowDown" || code === "KeyS") {
    cursor = (cursor + 1) % ITEMS.length;
    AudioManager.playSE("shot");
  }

  const item = ITEMS[cursor];

  if (code === "ArrowLeft" || code === "KeyA") {
    if (item === "bgm") AudioManager.setBGMVolume(AudioManager.getBGMVolume() - 0.05);
    if (item === "se") AudioManager.setSEVolume(AudioManager.getSEVolume() - 0.05);
  }
  if (code === "ArrowRight" || code === "KeyD") {
    if (item === "bgm") AudioManager.setBGMVolume(AudioManager.getBGMVolume() + 0.05);
    if (item === "se") {
      AudioManager.setSEVolume(AudioManager.getSEVolume() + 0.05);
      AudioManager.playSE("powerup");
    }
  }

  if (code === "KeyZ" || code === "Space" || code === "Enter") {
    if (item === "mute") {
      AudioManager.toggleMute();
    }
    if (item === "back") {
      AudioManager.saveSettings();
      return "title";
    }
  }

  if (code === "Escape") {
    AudioManager.saveSettings();
    return "title";
  }

  return null;
}

export function drawSettings(ctx, frameCount) {
  ctx.fillStyle = "rgba(0,0,0,0.85)";
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.fillStyle = "#00ccff";
  ctx.font = "bold 32px monospace";
  ctx.textAlign = "center";
  ctx.shadowColor = "#00ccff";
  ctx.shadowBlur = 10;
  ctx.fillText("SETTINGS", W / 2, 120);
  ctx.shadowBlur = 0;

  const startY = 220;
  const gap = 80;
  const labels = ["BGM Volume", "SE Volume", "Mute", "Back"];
  const bgmVol = AudioManager.getBGMVolume();
  const seVol = AudioManager.getSEVolume();
  const isMuted = AudioManager.isMuted();

  for (let i = 0; i < ITEMS.length; i++) {
    const y = startY + i * gap;
    const selected = i === cursor;

    // Cursor indicator
    if (selected) {
      ctx.fillStyle = "#ffff00";
      ctx.font = "16px monospace";
      ctx.textAlign = "right";
      ctx.fillText("\u25B6", W / 2 - 140, y + 5);
    }

    ctx.textAlign = "center";
    ctx.fillStyle = selected ? "#ffff00" : "#aaa";
    ctx.font = (selected ? "bold " : "") + "18px monospace";
    ctx.fillText(labels[i], W / 2, y - 15);

    if (ITEMS[i] === "bgm" || ITEMS[i] === "se") {
      const vol = ITEMS[i] === "bgm" ? bgmVol : seVol;
      const barX = W / 2 - 100;
      const barW = 200;
      const barH = 12;
      const barY = y + 5;

      // Background
      ctx.fillStyle = "#333";
      ctx.fillRect(barX, barY, barW, barH);
      // Fill
      ctx.fillStyle = selected ? "#00ccff" : "#0088aa";
      ctx.fillRect(barX, barY, barW * vol, barH);
      // Border
      ctx.strokeStyle = selected ? "#fff" : "#666";
      ctx.lineWidth = 1;
      ctx.strokeRect(barX, barY, barW, barH);
      // Percentage
      ctx.fillStyle = "#fff";
      ctx.font = "12px monospace";
      ctx.textAlign = "right";
      ctx.fillText(Math.round(vol * 100) + "%", barX + barW + 40, barY + 10);

      if (selected) {
        ctx.fillStyle = "#888";
        ctx.font = "11px monospace";
        ctx.textAlign = "center";
        ctx.fillText("\u25C0 / \u25B6 to adjust", W / 2, barY + 30);
      }
    }

    if (ITEMS[i] === "mute") {
      ctx.fillStyle = isMuted ? "#ff4444" : "#00ff88";
      ctx.font = "16px monospace";
      ctx.textAlign = "center";
      ctx.fillText(isMuted ? "[MUTED]" : "[ON]", W / 2, y + 15);
      if (selected) {
        ctx.fillStyle = "#888";
        ctx.font = "11px monospace";
        ctx.fillText("Z / Space to toggle", W / 2, y + 35);
      }
    }

    if (ITEMS[i] === "back") {
      if (selected && Math.floor(frameCount / 20) % 2 === 0) {
        ctx.fillStyle = "#ffff00";
        ctx.font = "14px monospace";
        ctx.fillText("Press Z / Space", W / 2, y + 15);
      }
    }
  }

  // Controls hint
  ctx.fillStyle = "#555";
  ctx.font = "12px monospace";
  ctx.textAlign = "center";
  ctx.fillText("Navigate: \u2191\u2193  |  Adjust: \u2190\u2192  |  Select: Z  |  ESC: Back", W / 2, H - 40);

  ctx.restore();
}
