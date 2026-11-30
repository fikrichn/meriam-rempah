// Meriam & Rempah — cargo, crew and the market.
// One file, one job: holds, prices, hiring, and the weight that trades
// against speed and guns.

import { SHIP, CARGO_TYPES } from './config.js';
import { portPrice } from './world.js';
import { cargoWeight } from './ships.js';

export function cargoTotal(ship) {
  return cargoWeight(ship);
}

export function cargoFree(ship) {
  return SHIP.cargoCap - cargoTotal(ship);
}

export function buyCargo(ship, port, cargo, amount) {
  const price = portPrice(port, cargo, 'buy');
  const n = Math.min(amount, cargoFree(ship), Math.floor(ship.gold / price));
  if (n <= 0) return { bought: 0, price };
  ship.cargo[cargo] = (ship.cargo[cargo] || 0) + n;
  ship.gold -= n * price;
  return { bought: n, price };
}

export function sellCargo(ship, port, cargo, amount) {
  const have = ship.cargo[cargo] || 0;
  const price = portPrice(port, cargo, 'sell');
  const n = Math.min(amount, have);
  if (n <= 0) return { sold: 0, price };
  ship.cargo[cargo] -= n;
  ship.gold += n * price;
  ship.earned += n * price;
  return { sold: n, price };
}

export function hireCrew(ship, amount) {
  const cost = 15;
  const n = Math.min(amount, ship.maxCrew - ship.crew, Math.floor(ship.gold / cost));
  if (n <= 0) return { hired: 0, cost };
  ship.crew += n;
  ship.gold -= n * cost;
  return { hired: n, cost };
}

export function repairHull(ship, amount) {
  const cost = 2;
  const missing = ship.maxHull - ship.hull;
  const n = Math.min(amount, missing, Math.floor(ship.gold / cost));
  if (n <= 0) return { fixed: 0, cost };
  ship.hull += n;
  ship.gold -= n * cost;
  return { fixed: n, cost };
}

// A full hold is a slow ship: every cargo unit drags the hull down.
export function speedPenalty(ship) {
  return 1 - (cargoTotal(ship) / SHIP.cargoCap) * 0.35;
}

export function cargoName(cargo) {
  return CARGO_TYPES[cargo].name;
}

export function cargoColor(cargo) {
  return CARGO_TYPES[cargo].color;
}
