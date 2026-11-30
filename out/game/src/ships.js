// Meriam & Rempah — ships: sailing, steering, and the enemy's helm.
// One file, one job: how a hull moves through wind and water, and how
// the merchants flee and the navy hunts.

import { WORLD, SHIP, ENEMY } from './config.js';
import { angleDiff, clamp, dist, windFactor } from './random.js';
import { onLand, hitReef, nearestPort } from './world.js';

let nextId = 1;

export function makePlayerShip(x, y) {
  return {
    id: 0, kind: 'player', name: 'Si Lancang Kuning',
    x, y, heading: -Math.PI / 2, speed: 0, sail: 2,
    hull: SHIP.hull, maxHull: SHIP.hull,
    crew: SHIP.crew, maxCrew: 22,
    cargo: { spice: 4, silk: 0, rum: 2 },
    gold: 120, earned: 0,
    reload: 0, reloadMax: SHIP.reloadSec,
    damageBonus: 0, speedBonus: 0, reloadBonus: 0,
    upgrades: [],
    sinkTimer: 0, wake: 0,
  };
}

export function makeEnemy(kind, x, y, heading) {
  const spec = ENEMY[kind];
  return {
    id: nextId++, kind, name: kind === 'merchant' ? 'Kapal Dagang' : 'Patroli Laut',
    x, y, heading, speed: 0, sail: 2,
    hull: spec.hull, maxHull: spec.hull,
    crew: spec.crew, guns: spec.guns,
    reload: 2 + Math.random() * 2, reloadMax: spec.reloadSec,
    cargo: kind === 'merchant' ? { spice: 3 + Math.floor(Math.random() * 5), silk: 2, rum: 2 } : { spice: 0, silk: 0, rum: 0 },
    loot: spec.loot,
    state: 'sail', stateTimer: 4 + Math.random() * 6,
    sinkTimer: 0, wake: 0,
  };
}

// Steer the player's brig: A/D turn the helm, W/S set the sails,
// and the wind decides how much of that sail becomes speed.
export function updatePlayerShip(ship, input, world, dt) {
  if (ship.hull <= 0) return;
  if (input.left) ship.heading -= SHIP.turnRate * dt * (0.55 + ship.speed / SHIP.maxSpeed);
  if (input.right) ship.heading += SHIP.turnRate * dt * (0.55 + ship.speed / SHIP.maxSpeed);
  if (input.sailUp) ship.sail = clamp(ship.sail + 1, 0, 3);
  if (input.sailDown) ship.sail = clamp(ship.sail - 1, 0, 3);
  input.sailUp = false;
  input.sailDown = false;

  const sailPower = [0, 0.45, 0.8, 1][ship.sail];
  const load = cargoWeight(ship) / SHIP.cargoCap;
  const target = SHIP.maxSpeed * (1 + ship.speedBonus) * sailPower
    * windFactor(ship.heading, world.windAngle) * world.windStrength
    * (1 - load * 0.35);
  ship.speed += clamp(target - ship.speed, -SHIP.accel * dt, SHIP.accel * dt);

  moveShip(ship, world, dt);
  ship.reload = Math.max(0, ship.reload - dt);
  ship.wake += dt * ship.speed;
}

export function cargoWeight(ship) {
  return Object.values(ship.cargo).reduce((a, b) => a + b, 0);
}

function moveShip(ship, world, dt) {
  const nx = ship.x + Math.cos(ship.heading) * ship.speed * dt;
  const ny = ship.y + Math.sin(ship.heading) * ship.speed * dt;
  const land = onLand(world, nx, ny);
  const reef = hitReef(world, nx, ny, 16);
  if (land || reef) {
    // A grounding: scrape the hull and bounce off, don't beach.
    ship.speed *= 0.25;
    ship.heading += 0.6;
    if (ship.kind === 'player') ship.hull = Math.max(1, ship.hull - 2);
    return;
  }
  ship.x = clamp(nx, 40, WORLD.width - 40);
  ship.y = clamp(ny, 40, WORLD.height - 40);
  if (ship.x === 40 || ship.x === WORLD.width - 40 || ship.y === 40 || ship.y === WORLD.height - 40) {
    ship.heading += Math.PI * 0.5;
  }
}

// Merchants run for the nearest port; the navy closes and fires.
export function updateEnemyShip(ship, player, world, dt) {
  if (ship.hull <= 0) {
    ship.sinkTimer += dt;
    return;
  }
  const spec = ENEMY[ship.kind];
  ship.stateTimer -= dt;
  const dPlayer = dist(ship.x, ship.y, player.x, player.y);

  if (ship.kind === 'merchant') {
    const { port } = nearestPort(world, ship.x, ship.y);
    const want = Math.atan2(port.y - ship.y, port.x - ship.x);
    if (dPlayer < 420 && player.hull > 0) {
      // Flee: away from the pirate, toward the port.
      const away = Math.atan2(ship.y - player.y, ship.x - player.x);
      ship.heading += angleDiff(away, ship.heading) * 0.5 * dt + angleDiff(want, ship.heading) * 0.4 * dt;
    } else {
      ship.heading += angleDiff(want, ship.heading) * 0.5 * dt;
    }
  } else {
    // Navy: hunt the player, hold gun range, rake when close.
    if (player.hull > 0 && dPlayer < 900) {
      const want = Math.atan2(player.y - ship.y, player.x - ship.x);
      ship.heading += angleDiff(want, ship.heading) * 0.9 * dt;
      ship.state = 'hunt';
    } else {
      ship.heading += 0.12 * dt;
      ship.state = 'patrol';
    }
  }

  const target = spec.maxSpeed * 0.8 * windFactor(ship.heading, world.windAngle) * world.windStrength;
  ship.speed += clamp(target - ship.speed, -SHIP.accel * dt, SHIP.accel * dt);
  moveShip(ship, world, dt);
  ship.reload = Math.max(0, ship.reload - dt);
  ship.wake += dt * ship.speed;
}

export function damageShip(ship, amount) {
  ship.hull = Math.max(0, ship.hull - amount);
  if (ship.hull === 0) ship.sinkTimer = 0.01;
}
