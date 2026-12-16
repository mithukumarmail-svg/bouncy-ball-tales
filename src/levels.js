// Handcrafted levels inspired by Bounce Tales
export const THEMES = {
  meadow: {
    skyTop: '#0284c7',
    skyMid: '#38bdf8',
    skyBottom: '#fef08a',
    mountainFar: '#60a5fa',
    hillFar: '#4ade80',
    hillNear: '#16a34a',
    ground: '#78350f',
    groundDark: '#451a03',
    grass: '#22c55e',
    grassHighlight: '#86efac',
    accent: '#fde047',
    ambientColor: 'rgba(254, 240, 138, 0.75)',
  },
  ruins: {
    skyTop: '#0f172a',
    skyMid: '#1e3a5f',
    skyBottom: '#475569',
    mountainFar: '#1e293b',
    hillFar: '#334155',
    hillNear: '#1f2937',
    ground: '#44403c',
    groundDark: '#292524',
    grass: '#10b981',
    grassHighlight: '#6ee7b7',
    accent: '#38bdf8',
    ambientColor: 'rgba(110, 231, 183, 0.65)',
  },
  canyon: {
    skyTop: '#450a0a',
    skyMid: '#c2410c',
    skyBottom: '#fdba74',
    mountainFar: '#7c2d12',
    hillFar: '#9a3412',
    hillNear: '#7c2d12',
    ground: '#57260b',
    groundDark: '#2e1204',
    grass: '#f59e0b',
    grassHighlight: '#fde68a',
    accent: '#fef08a',
    ambientColor: 'rgba(251, 146, 60, 0.75)',
  },
};

export function createLevels() {
  return [
    // LEVEL 1: MISTY MORNING
    {
      id: 1,
      name: '1. Misty Morning',
      subtitle: 'Roll, bounce & stomp the Hypno-Cubes!',
      theme: 'meadow',
      startForm: 'rubber',
      spawn: { x: 80, y: 380 },
      deathY: 760,
      goal: { x: 2560, y: 310, r: 34 },
      platforms: [
        { x: 0, y: 440, w: 460, h: 160 },
        { x: 560, y: 400, w: 300, h: 200 },
        // Small island gap
        { x: 980, y: 360, w: 260, h: 240 },
        // Elevated ledge after spring
        { x: 1300, y: 240, w: 320, h: 360 },
        // Valley with patrolling Hypno-Cube
        { x: 1620, y: 420, w: 500, h: 180 },
        // Final climb to goal
        { x: 2220, y: 380, w: 460, h: 220 },
      ],
      slopes: [
        { x: 460, y: 400, w: 100, h: 40, dir: 'up-right' },
        { x: 1620, y: 240, w: 120, h: 180, dir: 'down-right' },
      ],
      movingPlatforms: [
        { x: 2080, y: 390, w: 110, h: 20, dx: 0, dy: -60, speed: 1.8 },
      ],
      springs: [
        { x: 1170, y: 344, w: 46, h: 16, power: 780 },
      ],
      spikes: [
        { x: 740, y: 384, w: 48, h: 16 },
      ],
      waters: [],
      crates: [],
      transforms: [],
      switches: [],
      gates: [],
      cannons: [],
      enemies: [
        { type: 'cube', x: 1840, y: 380, size: 36, minX: 1750, maxX: 2030, speed: 95 },
      ],
      checkpoints: [
        { x: 1360, y: 240 },
      ],
      orbs: [
        { x: 220, y: 395 },
        { x: 320, y: 395 },
        { x: 510, y: 375 },
        { x: 660, y: 350 },
        { x: 920, y: 310 },
        { x: 1190, y: 230 },
        { x: 1460, y: 195 },
        { x: 1880, y: 375 },
        { x: 2135, y: 300 },
        { x: 2400, y: 335 },
      ],
    },

    // LEVEL 2: RIVER & RUINS
    {
      id: 2,
      name: '2. River & Ruins',
      subtitle: 'Transform into Rock & Beach Ball!',
      theme: 'ruins',
      startForm: 'rubber',
      spawn: { x: 80, y: 360 },
      deathY: 820,
      goal: { x: 2880, y: 300, r: 34 },
      platforms: [
        { x: 0, y: 420, w: 420, h: 200 },
        // Water basin 1 (Rubber floats across, or Rock sinks to smash crate!)
        { x: 420, y: 540, w: 460, h: 120 },
        { x: 880, y: 420, w: 380, h: 200 },
        // Ruin wall with gate
        { x: 1260, y: 220, w: 50, h: 110 },
        { x: 1260, y: 420, w: 420, h: 200 },
        // Wide water basin 2 for Beach Ball
        { x: 1680, y: 560, w: 600, h: 100 },
        { x: 1940, y: 420, w: 80, h: 140 }, // mid-water pillar
        { x: 2280, y: 420, w: 300, h: 200 },
        { x: 2660, y: 360, w: 340, h: 260 },
      ],
      slopes: [],
      movingPlatforms: [
        { x: 2560, y: 390, w: 90, h: 20, dx: 0, dy: -45, speed: 2.0 },
      ],
      springs: [
        { x: 820, y: 524, w: 46, h: 16, power: 760 },
      ],
      spikes: [
        { x: 1050, y: 404, w: 48, h: 16 },
      ],
      waters: [
        { x: 420, y: 430, w: 460, h: 110 },
        { x: 1680, y: 440, w: 600, h: 120 },
      ],
      crates: [
        { x: 640, y: 480, w: 54, h: 60 }, // Underwater crate!
        { x: 1160, y: 360, w: 54, h: 60 },
      ],
      transforms: [
        { x: 340, y: 375, form: 'rock' },
        { x: 920, y: 375, form: 'rubber' },
        { x: 1580, y: 375, form: 'beach' },
        { x: 2350, y: 375, form: 'rubber' },
      ],
      switches: [
        { x: 540, y: 526, w: 44, h: 14, gateId: 'ruin-gate' },
      ],
      gates: [
        { id: 'ruin-gate', x: 1265, y: 330, w: 40, h: 90 },
      ],
      cannons: [],
      enemies: [
        { type: 'cube', x: 1450, y: 380, size: 36, minX: 1330, maxX: 1560, speed: 105 },
        { type: 'cube', x: 2450, y: 380, size: 36, minX: 2380, maxX: 2540, speed: 100 },
      ],
      checkpoints: [
        { x: 960, y: 420 },
        { x: 2320, y: 420 },
      ],
      orbs: [
        { x: 220, y: 375 },
        { x: 560, y: 480 },
        { x: 665, y: 440 },
        { x: 780, y: 380 },
        { x: 1185, y: 320 },
        { x: 1420, y: 375 },
        { x: 1840, y: 360 },
        { x: 1980, y: 340 },
        { x: 2140, y: 360 },
        { x: 2740, y: 315 },
      ],
    },

    // LEVEL 3: CANNON CANYON
    {
      id: 3,
      name: '3. Cannon Canyon',
      subtitle: 'Blast across chasms & conquer the finale!',
      theme: 'canyon',
      startForm: 'rubber',
      spawn: { x: 80, y: 380 },
      deathY: 820,
      goal: { x: 3060, y: 260, r: 36 },
      platforms: [
        { x: 0, y: 440, w: 380, h: 200 },
        // Island after cannon 1
        { x: 800, y: 380, w: 380, h: 240 },
        // Rock smash bridge
        { x: 1320, y: 380, w: 490, h: 240 },
        // Island after cannon 2
        { x: 2240, y: 340, w: 360, h: 280 },
        // Final peak
        { x: 2780, y: 320, w: 420, h: 300 },
      ],
      slopes: [
        { x: 2780, y: 320, w: 120, h: 60, dir: 'up-right' },
      ],
      movingPlatforms: [
        { x: 1180, y: 380, w: 110, h: 20, dx: 80, dy: 0, speed: 1.6 },
        { x: 2610, y: 330, w: 110, h: 20, dx: 0, dy: -65, speed: 2.0 },
      ],
      springs: [
        { x: 1660, y: 364, w: 46, h: 16, power: 780 },
      ],
      spikes: [
        { x: 960, y: 364, w: 48, h: 16 },
        { x: 2400, y: 324, w: 48, h: 16 },
      ],
      waters: [],
      crates: [
        { x: 1480, y: 320, w: 54, h: 60 },
        { x: 1540, y: 320, w: 54, h: 60 },
      ],
      transforms: [
        { x: 1360, y: 335, form: 'rock' },
        { x: 1690, y: 335, form: 'rubber' },
      ],
      switches: [],
      gates: [],
      cannons: [
        // Cannon 1: shoots right-upward across the big chasm
        { x: 310, y: 404, angle: -0.62, power: 820, autoSweep: false },
        // Cannon 2: shoots across second chasm
        { x: 1765, y: 344, angle: -0.60, power: 830, autoSweep: true, minAngle: -0.82, maxAngle: -0.38 },
      ],
      enemies: [
        { type: 'cube', x: 880, y: 340, size: 36, minX: 810, maxX: 940, speed: 95 },
        { type: 'cube', x: 2320, y: 300, size: 38, minX: 2250, maxX: 2380, speed: 110 },
        { type: 'cube', x: 2920, y: 280, size: 40, minX: 2880, maxX: 3000, speed: 120 },
      ],
      checkpoints: [
        { x: 840, y: 380 },
        { x: 2270, y: 340 },
      ],
      orbs: [
        { x: 190, y: 395 },
        { x: 520, y: 260 },
        { x: 640, y: 260 },
        { x: 985, y: 310 },
        { x: 1240, y: 330 },
        { x: 1510, y: 270 },
        { x: 1980, y: 200 },
        { x: 2100, y: 210 },
        { x: 2425, y: 260 },
        { x: 2940, y: 230 },
      ],
    },
  ];
}
