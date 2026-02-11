// Boss battle phase definitions — pure data
// Phases are checked in order; first matching hpRatio threshold activates

export const BOSS_PHASES = [
  {
    // Phase 1: Rotating radial burst
    hpAbove: 0.66,
    type: "radial",
    baseCount: 16,
    countPerWave: 2,
    speed: 2.2,
    rotSpeed: 0.04,    // multiplied by enemy.age
    radius: 5,
    color: "#ff2200",
  },
  {
    // Phase 2: Counter-rotating double spiral
    hpAbove: 0.33,
    type: "double_spiral",
    arms: 5,
    speed: 2.5,
    phaseIncrement: 0.12,
    radius: 4,
    colors: ["#ff00cc", "#aa00ff"],
  },
  {
    // Phase 3: Dense radial + aimed spread (desperation)
    hpAbove: 0,
    type: "dense_radial_aimed",
    radial: {
      count: 24,
      speed: 2.8,
      rotSpeed: 0.06,
      radius: 4,
      color: "#ff0044",
    },
    aimed: {
      arc: 0.8,
      count: 3,
      speed: 4,
      radius: 6,
      color: "#ffff00",
    },
  },
];
