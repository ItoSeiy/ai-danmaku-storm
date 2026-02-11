// DANMAKU STORM — ES Module Entry Point

import { state, initStars, updateStars, update, startGame, setAudioCallback, useBomb } from "./core/game.js";
import { initInput } from "./core/input.js";
import { initHUD, updateHUD } from "./ui/hud.js";
import { initRenderer, clearScreen, applyShake, drawStars, drawPlayer, drawPlayerBullets, drawEnemies, drawEnemyBullets, drawItems, drawParticles, drawTitle, drawGameOver, drawWaveBanner, getCtx } from "./ui/renderer.js";
import { drawSettings, handleSettingsKey, resetSettings } from "./ui/settings.js";
import AudioManager from "./audio/audio-manager.js";

// ---- Canvas Setup ----
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// ---- Init subsystems ----
initRenderer(ctx);
initHUD();
initStars();

// ---- Audio integration ----
let titleBGMStarted = false;

function ensureAudio() {
  if (!state.audioInitialized) {
    AudioManager.init();
    state.audioInitialized = true;
  }
}

setAudioCallback((event) => {
  switch (event) {
    case "shot":
      AudioManager.playSE("shot");
      break;
    case "explosion":
      AudioManager.playSE("explosion");
      break;
    case "hit":
      AudioManager.playSE("hit");
      break;
    case "powerup":
      AudioManager.playSE("powerup");
      break;
    case "bomb":
      AudioManager.playSE("explosion");
      break;
    case "boss_appear":
      AudioManager.playSE("boss_appear");
      AudioManager.playBGM("boss");
      break;
    case "boss_defeat":
      AudioManager.playSE("boss_defeat");
      AudioManager.playBGM("stage");
      break;
    case "game_start":
      AudioManager.playBGM("stage");
      break;
    case "game_over":
      AudioManager.stopBGM();
      break;
  }
});

// ---- Input handling ----
initInput((code, type) => {
  if (type !== "down") return;

  // Any key press initializes audio
  ensureAudio();

  if (state.mode === "title") {
    if (!titleBGMStarted) {
      AudioManager.playBGM("title");
      titleBGMStarted = true;
    }
    if (code === "KeyZ" || code === "Space" || code === "Enter") {
      startGame();
    }
    if (code === "KeyS") {
      state.mode = "settings";
      resetSettings();
    }
    return;
  }

  if (state.mode === "settings") {
    const result = handleSettingsKey(code);
    if (result === "title") {
      state.mode = "title";
    }
    return;
  }

  if (state.mode === "gameover") {
    if (code === "KeyZ" || code === "Space" || code === "Enter") {
      state.mode = "title";
      titleBGMStarted = false;
    }
    return;
  }

  if (state.mode === "playing") {
    if (code === "KeyX") {
      useBomb();
    }
  }
});

// ---- Draw ----
function draw() {
  const c = getCtx();
  c.save();

  applyShake(state.shakeTimer, state.shakeIntensity);
  clearScreen();
  drawStars(state.stars);

  if (state.mode === "title") {
    drawTitle(state);
  } else if (state.mode === "settings") {
    drawSettings(c, state.frameCount);
  } else if (state.mode === "playing") {
    drawItems(state.items);
    drawPlayerBullets(state.playerBullets);
    drawEnemies(state.enemies);
    drawEnemyBullets(state.enemyBullets);
    drawPlayer(state);
    drawParticles(state.particles);
    drawWaveBanner(state);
    updateHUD(state);
  } else if (state.mode === "gameover") {
    drawItems(state.items);
    drawPlayerBullets(state.playerBullets);
    drawEnemies(state.enemies);
    drawEnemyBullets(state.enemyBullets);
    drawParticles(state.particles);
    drawGameOver(state);
    updateHUD(state);
  }

  c.restore();
}

// ---- Game Loop ----
function gameLoop() {
  state.frameCount++;
  updateStars();
  update();
  draw();
  requestAnimationFrame(gameLoop);
}

// ---- Start ----
gameLoop();
