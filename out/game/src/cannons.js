// Meriam & Rempah — cannon fire: the arc on the water, the balls,
// the splashes, and what a broadside does to a hull.
// One file, one job: everything that flies out of a gunport.

import { SHIP } from './config.js';
import { angleDiff } from './random.js';

export function makeCannonballs() {
  return [];
}

// Aim from the mouse: the arc is a cone off the ship's beam, drawn on
// the water so the player can see exactly where the guns will fall.
export function aimFromMouse(ship, mouseWorld) {
  const dx = mouseWorld.x - ship.x;
  const dy = mouseWorld.y - ship.y;
  const toMouse = Math.atan2(dy, dx);
  const left = angleDiff(toMouse, ship.heading - Math.PI / 2);
  const right = angleDiff(toMouse, ship.heading + Math.PI / 2);
  return Math.abs(left) < Math.abs(right) ? -1 : 1;
}

export function cannonArc(ship, side) {
  const base = ship.heading + (side * Math.PI) / 2;
  return { angle: base, half: SHIP.cannonArc, range: SHIP.cannonRange };
}

export function fireBroadside(ship, balls, side, damage) {
  if (ship.reload > 0 || ship.hull <= 0) return 0;
  const arc = cannonArc(ship, side);
  const guns = ship.kind === 'player' ? 4 : ship.guns;
  for (let i = 0; i < guns; i++) {
    const spread = (i / Math.max(1, guns - 1) - 0.5) * arc.half * 1.6;
    const a = arc.angle + spread;
    const along = ship.kind === 'player' ? 14 : 12;
    balls.push({
      x: ship.x + Math.cos(ship.heading + (side * Math.PI) / 2) * 10 + Math.cos(ship.heading) * along,
      y: ship.y + Math.sin(ship.heading + (side * Math.PI) / 2) * 10 + Math.sin(ship.heading) * along,
      vx: Math.cos(a) * SHIP.ballSpeed,
      vy: Math.sin(a) * SHIP.ballSpeed,
      range: SHIP.cannonRange,
      travelled: 0,
      damage,
      from: ship.kind,
      fromId: ship.id,
      life: 1.4,
    });
  }
  ship.reload = ship.reloadMax * (ship.reloadBonus ? 1 - ship.reloadBonus : 1);
  return guns;
}

export function updateCannonballs(balls, ships, splashes, dt) {
  for (let i = balls.length - 1; i >= 0; i--) {
    const b = balls[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.travelled += SHIP.ballSpeed * dt;
    b.life -= dt;
    let dead = b.life <= 0 || b.travelled >= b.range;
    if (!dead) {
      for (const s of ships) {
        if (s.id === b.fromId || s.hull <= 0) continue;
        const d = Math.hypot(b.x - s.x, b.y - s.y);
        if (d < 26) {
          s.hull = Math.max(0, s.hull - b.damage);
          if (s.hull === 0) s.sinkTimer = 0.01;
          splashes.push({ x: b.x, y: b.y, t: 0, kind: 'hit' });
          dead = true;
          break;
        }
      }
    }
    if (dead && b.life > 0 && b.travelled >= b.range) {
      splashes.push({ x: b.x, y: b.y, t: 0, kind: 'splash' });
    }
    if (dead) balls.splice(i, 1);
  }
  for (let i = splashes.length - 1; i >= 0; i--) {
    splashes[i].t += dt;
    if (splashes[i].t > 0.9) splashes.splice(i, 1);
  }
}
