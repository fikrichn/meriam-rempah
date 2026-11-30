// Meriam & Rempah — the charted sea.
// One file, one job: build the islands, ports, reefs and wind, and answer
// where the wind blows and what a cargo is worth at a port.

import { WORLD, PORTS, CARGO_TYPES } from './config.js';
import { mulberry32, range, clamp } from './random.js';

export function buildWorld(seed) {
  const rng = mulberry32(seed);
  const islands = [];
  const taken = [...PORTS.map((p) => ({ x: p.x, y: p.y, r: 190 }))];

  // Port islands: a rocky ring with palms around each harbour town.
  for (const port of PORTS) {
    islands.push({
      x: port.x, y: port.y, r: 150, port: port.name,
      palms: palmRing(rng, port.x, port.y, 150),
      hills: 3,
    });
  }
  // Wild islands: no port, good cover for an ambush.
  for (let i = 0; i < 2; i++) {
    let x, y, ok = false;
    for (let tries = 0; tries < 40 && !ok; tries++) {
      x = range(rng, 260, WORLD.width - 260);
      y = range(rng, 260, WORLD.height - 260);
      ok = taken.every((t) => Math.hypot(x - t.x, y - t.y) > t.r + 260);
    }
    if (!ok) continue;
    taken.push({ x, y, r: 170 });
    islands.push({ x, y, r: range(rng, 110, 150), port: null, palms: palmRing(rng, x, y, 130), hills: 2 });
  }

  const reefs = [];
  for (let i = 0; i < WORLD.reefCount; i++) {
    const x = range(rng, 120, WORLD.width - 120);
    const y = range(rng, 120, WORLD.height - 120);
    if (taken.some((t) => Math.hypot(x - t.x, y - t.y) < t.r + 90)) continue;
    reefs.push({ x, y, r: range(rng, 14, 30) });
  }

  return {
    seed,
    islands,
    reefs,
    ports: PORTS,
    windAngle: range(rng, 0, Math.PI * 2),
    windStrength: 0.8,
    windTimer: 0,
    time: 0,
  };
}

function palmRing(rng, cx, cy, r) {
  const palms = [];
  const n = 9 + Math.floor(rng() * 5);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rng() * 0.5;
    const d = r * range(rng, 0.45, 0.85);
    palms.push({ x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d * 0.8, s: range(rng, 0.8, 1.3) });
  }
  return palms;
}

export function updateWind(world, dt) {
  world.time += dt;
  world.windTimer += dt;
  if (world.windTimer >= WORLD.windShiftSec) {
    world.windTimer = 0;
    // The wind veers, never jumps: a slow turn keeps the sailing honest.
    world.windAngle += range(Math.random, -0.7, 0.7);
    world.windStrength = clamp(world.windStrength + range(Math.random, -0.25, 0.25), 0.45, 1.15);
  }
}

// How much of the wind a heading can use: running before it is fastest,
// beating into it is a crawl — tack, don't plough.
export function windFactor(heading, windAngle) {
  const d = Math.abs(((heading - windAngle + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
  if (d < 0.5) return 1.0; // running
  if (d < 1.2) return 0.85; // broad reach
  if (d < 2.0) return 0.6; // beam reach
  if (d < 2.6) return 0.32; // close hauled
  return 0.08; // in irons
}

export function portPrice(port, cargo, action) {
  const type = CARGO_TYPES[cargo];
  if (action === 'buy') {
    if (port.sells === cargo) return Math.max(3, Math.round(port.sellPrice * 0.9));
    return type.base;
  }
  if (port.buys === cargo) return port.buyPrice;
  return Math.round(type.base * 0.8);
}

export function nearestPort(world, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of world.ports) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return { port: best, dist: bestD };
}

export function onLand(world, x, y) {
  for (const isl of world.islands) {
    if (Math.hypot(x - isl.x, y - isl.y) < isl.r * 0.82) return isl;
  }
  return null;
}

export function hitReef(world, x, y, r) {
  for (const reef of world.reefs) {
    if (Math.hypot(x - reef.x, y - reef.y) < reef.r + r) return reef;
  }
  return null;
}
