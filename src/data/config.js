// Game balance constants — change values here to tune gameplay
// No DOM/Canvas dependency

export const GAME = {
  canvasWidth: 480,
  canvasHeight: 720,
  starCount: 120,
  waveClearGrace: 60,       // frames after last spawn before clear check
  waveClearDelay: 2000,     // ms before next wave starts
  waveBonusMultiplier: 1000,
};

export const PLAYER = {
  w: 28,
  h: 32,
  startYOffset: 80,         // spawn at H - this value
  speed: 5,
  focusSpeed: 2,
  fireRate: 5,              // frames between shots
  hitboxRadius: 2.5,
  initialPower: 1,
  maxPower: 4,
  initialLives: 3,
  maxLives: 5,
  initialBombs: 2,
  maxBombs: 5,
  invincibleOnHit: 120,
  invincibleOnShield: 180,
  invincibleOnBomb: 60,
};

// Per-power-level shot configurations
// Each entry: { dx, dy, vx, vy, w, h, dmg }
// dx/dy are relative to player center-top
export const PLAYER_SHOTS = {
  1: [
    { dx: 0, dy: 0, vx: 0, vy: -12, w: 4, h: 14, dmg: 1 },
  ],
  2: [
    { dx: -10, dy: 4, vx: -0.5, vy: -11, w: 3, h: 12, dmg: 1 },
    { dx: 10,  dy: 4, vx: 0.5,  vy: -11, w: 3, h: 12, dmg: 1 },
  ],
  3: [
    { dx: -18, dy: 8, vx: -1.2, vy: -10, w: 3, h: 10, dmg: 1 },
    { dx: 18,  dy: 8, vx: 1.2,  vy: -10, w: 3, h: 10, dmg: 1 },
  ],
  4: [
    { dx: -6, dy: 0, vx: 0, vy: -13, w: 5, h: 16, dmg: 2 },
    { dx: 6,  dy: 0, vx: 0, vy: -13, w: 5, h: 16, dmg: 2 },
  ],
};

export const ENEMY = {
  small: {
    w: 20, h: 20, hp: 3, color: "#ff4444",
    fireRate: 60,
    hpPerWave: 1,
    baseSpeed: 1,  // vy = baseSpeed + random()
    speedRandom: 1,
  },
  medium: {
    w: 32, h: 32, hp: 15, color: "#ff8800",
    fireRate: 40,
    hpPerWave: 3,
    baseSpeed: 1,
    speedRandom: 1,
    waveAmplitude: 1.5,
    waveFreq: 0.03,
  },
  boss: {
    w: 56, h: 56, hp: 200, color: "#cc00ff",
    fireRate: 30,
    hpPerWave: 50,
    enterSpeed: 0.5,
    enterY: 100,
    oscillateYAmp: 30,
    oscillateYFreq: 0.015,
    oscillateXAmp: 150,
    oscillateXFreq: 0.008,
  },
};

export const ENEMY_FIRING_ZONE = {
  minY: 0,
  maxYOffset: 50,    // fires when y < H - this
};

export const ENEMY_OFFSCREEN = {
  margin: 60,
};

export const BULLET_PATTERNS = {
  aimed: {
    baseSpeed: 3,
    speedPerWave: 0.15,
    radius: 4,
    color: "#ff3333",
  },
  radial: {
    baseCount: 8,
    countPerWave: 0.5,  // floor(wave / 2) equivalent
    baseSpeed: 2,
    speedPerWave: 0.1,
    rotSpeed: 0.05,     // age * this
    radius: 4,
    color: "#ff6600",
  },
  spiral: {
    arms: 3,
    baseSpeed: 2.5,
    speedPerWave: 0.1,
    phaseIncrement: 0.15,
    radius: 4,
    color: "#cc44ff",
  },
  spread: {
    count: 5,
    arc: 0.6,
    baseSpeed: 3,
    speedPerWave: 0.1,
    radius: 4,
    color: "#ffaa00",
  },
};

export const ITEM = {
  fallSpeed: 1.5,
  w: 16,
  h: 16,
  collectRadius: 20,
  types: {
    power:  { color: "#00ff88", label: "P" },
    bomb:   { color: "#ff8800", label: "B" },
    shield: { color: "#00ccff", label: "S" },
    life:   { color: "#ff4488", label: "\u2665" },
    score:  { color: "#ffff00", label: "\u2605" },
  },
};

export const DROP_RATES = {
  boss: [
    // Boss always drops fixed items
    { type: "power", offsets: [[-20, 0], [20, 0]] },
    { type: "bomb",  offsets: [[0, -15]] },
    { type: "life",  offsets: [[0, 15]] },
    { type: "score", offsets: [[-30, 10], [30, 10]] },
  ],
  medium: [
    { threshold: 0.40, type: "power" },
    { threshold: 0.55, type: "bomb" },
    { threshold: 0.65, type: "score" },
  ],
  small: [
    { threshold: 0.08, type: "power" },
    { threshold: 0.12, type: "score" },
    { threshold: 0.14, type: "shield" },
  ],
};

export const SCORE = {
  enemy: { small: 100, medium: 500, boss: 5000 },
  item:  { power: 50, bomb: 50, shield: 50, life: 100, score: 1000 },
  bulletCancel: 10,
};

export const BOMB = {
  damage: 10,
  shakeTimer: 15,
  shakeIntensity: 8,
  particleCount: 40,
  particleSize: 5,
};

export const SHAKE = {
  enemyDestroy:     { small: { timer: 8, intensity: 4 }, medium: { timer: 8, intensity: 4 }, boss: { timer: 30, intensity: 12 } },
  playerHit:        { timer: 20, intensity: 10 },
};

export const PARTICLES = {
  enemyDestroy:     { small: { count: 15, size: 3 }, medium: { count: 15, size: 3 }, boss: { count: 60, size: 6 } },
  playerHit:        { count: 30, size: 4, color: "#ff4444" },
  bulletHit:        { count: 3, color: "#88ffff" },
  bulletCancel:     { count: 2, color: "#ffffff" },
  itemCollect:      { count: 8, color: "#ffffff" },
  bombFlash:        { count: 40, size: 5, color: "#ffffff" },
  lifeRange:        [20, 40],     // min, max frames
  speedRange:       [1, 5],       // min, max
  decay:            0.97,
  defaultSize:      2,
  sizeRandom:       3,
};

export const STARS = {
  count: 120,
  speedRange:      [0.5, 3.0],
  sizeRange:       [0.5, 2.0],
  brightnessRange: [0.3, 1.0],
};

export const BULLET_OFFSCREEN_MARGIN = 20;
