// DAWNHAUL — world generation.
// A frozen night-world 4,800 x 3,600 px: 12 sleeping towns on one winding
// dawn-route, 96 named landmarks, 240 ember shrines, frozen lakes, pine
// forests and a mountain wall in the north. Everything is seeded, so the
// world (and every screenshot pose) is deterministic.

export const WORLD_W = 4800;
export const WORLD_H = 3600;
export const CELL = 40;
export const GRID_W = WORLD_W / CELL; // 120
export const GRID_H = WORLD_H / CELL; // 90  -> 10,800 thaw cells

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash2(x, y) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// Smooth value noise for biome / forest density.
function makeNoise(rng, n) {
  const g = new Float32Array((n + 1) * (n + 1));
  for (let i = 0; i < g.length; i++) g[i] = rng();
  return (x, y) => {
    const fx = x * n, fy = y * n;
    const ix = Math.floor(fx), iy = Math.floor(fy);
    const tx = fx - ix, ty = fy - iy;
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const at = (a, b) => g[Math.min(n, b) * (n + 1) + Math.min(n, a)];
    return at(ix, iy) * (1 - sx) * (1 - sy) + at(ix + 1, iy) * sx * (1 - sy) +
           at(ix, iy + 1) * (1 - sx) * sy + at(ix + 1, iy + 1) * sx * sy;
  };
}

// The dawn-route: 12 towns, west shore to the Dawnspire in the north-east.
// Hand-placed so the route snakes through lake, forest, pass and plain.
export const TOWN_DEFS = [
  { name: 'Emberwick',    x: 420,  y: 3050, kind: 'port' },
  { name: 'Hollowmere',   x: 1050, y: 2680, kind: 'lake' },
  { name: 'Pinehollow',   x: 760,  y: 2050, kind: 'forest' },
  { name: 'Bellmarsh',    x: 1500, y: 2280, kind: 'marsh' },
  { name: 'Cindervale',   x: 2050, y: 2680, kind: 'mine' },
  { name: 'Thawmarket',   x: 2480, y: 2050, kind: 'market' },
  { name: 'Gloamford',    x: 1980, y: 1450, kind: 'ford' },
  { name: 'Aurorafell',   x: 2620, y: 1080, kind: 'fell' },
  { name: 'Saltmere',     x: 3300, y: 1620, kind: 'lake' },
  { name: 'Wolfsgate',    x: 3720, y: 980,  kind: 'gate' },
  { name: 'Highlantern',  x: 4180, y: 1520, kind: 'lantern' },
  { name: 'Dawnspire',    x: 4420, y: 520,  kind: 'spire' },
];

const LANDMARK_KINDS = [
  'standing stone', 'frozen waterfall', 'bell tower', 'whale-rib arch',
  'ice lighthouse', 'sun dial', 'mammoth tusk', 'glass chapel',
  'wind harp', 'buried gate', 'mirror pond', 'ember obelisk',
];
const LANDMARK_A = ['First', 'Last', 'Silent', 'Cracked', 'Patient', 'Hollow',
  'Amber', 'Vigil', 'Widow’s', 'Pilgrim’s', 'Sleeping', 'Listening'];
const LANDMARK_B = ['of the Long Frost', 'of Nine Bells', 'of the Ninth Night',
  'of Ashes', 'of the Cart Road', 'of Meltwater', 'of the Wolf Moon',
  'of Embers', 'of the Slow Dawn', 'of Thin Ice', 'of Coal Smoke', 'of Aurora'];

export function buildWorld(seed = 20261224) {
  const rng = mulberry(seed);
  const biome = makeNoise(rng, 24);
  const forest = makeNoise(rng, 36);

  // Frozen lakes (ellipses); thawed they become open water.
  const lakes = [
    { x: 1150, y: 2820, rx: 430, ry: 250 },
    { x: 3380, y: 1780, rx: 520, ry: 300 },
    { x: 2850, y: 560, rx: 380, ry: 210 },
    { x: 560, y: 1180, rx: 320, ry: 430 },
    { x: 4150, y: 2620, rx: 560, ry: 340 },
  ];
  const inLake = (x, y) => lakes.some(l => {
    const dx = (x - l.x) / l.rx, dy = (y - l.y) / l.ry;
    return dx * dx + dy * dy < 1;
  });
  const mountain = (x, y) => y < 340 + 260 * biome(x / WORLD_W, 0.02) && x > 1500;

  const towns = TOWN_DEFS.map((t, i) => {
    const houses = [];
    const n = t.kind === 'spire' ? 5 : 8 + Math.floor(rng() * 5);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + rng() * 0.5;
      const r = 70 + rng() * 110;
      houses.push({
        x: t.x + Math.cos(a) * r, y: t.y + Math.sin(a) * r * 0.78,
        w: 44 + rng() * 30, h: 34 + rng() * 22, hue: rng(),
        roof: rng(), lit: 0,
      });
    }
    return {
      ...t, idx: i, houses, awake: false, wakeT: 0,
      radius: t.kind === 'spire' ? 240 : 210,
      villagers: Array.from({ length: 9 }, () => ({
        a: rng() * Math.PI * 2, r: 30 + rng() * 130, sp: 0.25 + rng() * 0.5,
        hue: rng(), ph: rng() * 9,
      })),
    };
  });

  const landmarks = [];
  let guard = 0;
  while (landmarks.length < 96 && guard++ < 4000) {
    const x = 160 + rng() * (WORLD_W - 320);
    const y = 200 + rng() * (WORLD_H - 400);
    if (towns.some(t => Math.hypot(t.x - x, t.y - y) < 300)) continue;
    if (landmarks.some(l => Math.hypot(l.x - x, l.y - y) < 210)) continue;
    const i = landmarks.length;
    landmarks.push({
      x, y, kind: LANDMARK_KINDS[i % LANDMARK_KINDS.length],
      name: `${LANDMARK_A[i % 12]} ${LANDMARK_KINDS[i % 12]} ${LANDMARK_B[Math.floor(i / 12) % 12]}`,
      seed: rng(), found: false,
    });
  }

  const shrines = [];
  guard = 0;
  while (shrines.length < 240 && guard++ < 9000) {
    const x = 90 + rng() * (WORLD_W - 180);
    const y = 120 + rng() * (WORLD_H - 240);
    if (inLake(x, y) || mountain(x, y)) continue;
    if (towns.some(t => Math.hypot(t.x - x, t.y - y) < 170)) continue;
    shrines.push({ x, y, lit: false, seed: rng() });
  }

  const pines = [];
  guard = 0;
  while (pines.length < 1500 && guard++ < 30000) {
    const x = rng() * WORLD_W, y = rng() * WORLD_H;
    if (inLake(x, y)) continue;
    if (towns.some(t => Math.hypot(t.x - x, t.y - y) < 190)) continue;
    const d = forest(x / WORLD_W, y / WORLD_H);
    if (rng() > d * d * 1.7) continue;
    pines.push({ x, y, s: 0.7 + rng() * 0.9, seed: rng() });
  }

  const rocks = [];
  for (let i = 0; i < 340; i++) {
    const x = rng() * WORLD_W, y = rng() * WORLD_H;
    if (!inLake(x, y)) rocks.push({ x, y, s: 0.5 + rng() * 1.4, seed: rng() });
  }

  // Route polyline through the towns (for the map + dashed guide line).
  const route = towns.map(t => ({ x: t.x, y: t.y }));

  return { towns, landmarks, shrines, pines, rocks, lakes, route, biome, inLake, mountain };
}
