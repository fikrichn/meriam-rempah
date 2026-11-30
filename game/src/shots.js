// Meriam & Rempah — staged shots for the screenshots.
// One file, one job: put the game in a photogenic state for each of the
// four screenshots, deterministically, from a seed in the URL.

import { makeEnemy } from './ships.js';
import { fireBroadside } from './cannons.js';

export function setupShot(game, name, seed) {
  const p = game.player;
  const world = game.world;
  game.enemies = [];
  game.balls = [];
  game.splashes = [];
  game.aimSide = 1;

  if (name === 'start') {
    // The cover: the brig under full sail on the charted sea, crew and
    // cargo panel up, a merchant on the horizon, title ribbon on top.
    game.screen = 'sail';
    game.titleRibbon = true;
    p.x = 1500; p.y = 1150; p.heading = 0.6; p.sail = 3; p.speed = 90;
    p.cargo = { spice: 6, silk: 3, rum: 4 };
    const m = makeEnemy('merchant', 1950, 1080, 2.4);
    m.speed = 55;
    game.enemies.push(m);
    game.aimSide = 1; // Arc sweeps open water down-left, away from the ribbon.
  } else if (name === 'battle') {
    // Broadside weather: the cannon arc on the water, balls in the air,
    // an enemy sail close and a navy patrol on the horizon.
    game.screen = 'battle';
    p.x = 1500; p.y = 1250; p.heading = -Math.PI / 2; p.sail = 2; p.speed = 70;
    p.cargo = { spice: 5, silk: 2, rum: 3 };
    p.hull = 82;
    const foe = makeEnemy('merchant', 1680, 1010, 1.2);
    foe.speed = 50; foe.hull = 22;
    const navy = makeEnemy('navy', 2300, 1100, 2.8);
    navy.speed = 80;
    game.enemies.push(foe, navy);
    game.aimSide = 1;
    fireBroadside(p, game.balls, 1, 9);
    for (const b of game.balls) { b.x += b.vx * 0.35; b.y += b.vy * 0.35; b.travelled += 160; }
    game.splashes.push({ x: 1620, y: 1080, t: 0.25, kind: 'splash' });
    game.splashes.push({ x: 1750, y: 990, t: 0.1, kind: 'hit' });
  } else if (name === 'port') {
    // At anchor in Banda: the market, the contracts and the shipyard.
    game.screen = 'port';
    game.docked = 'Banda';
    p.x = 2930; p.y = 760; p.heading = Math.PI / 2; p.sail = 0; p.speed = 0;
    p.cargo = { spice: 8, silk: 4, rum: 2 };
    p.gold = 640;
    game.missions[0].done = true;
    game.missions[3].progress = 1;
    game.portsVisited.add('Ternate');
    game.portsVisited.add('Banda');
  } else if (name === 'victory') {
    // The end of a good voyage: the victory report over a calm sea.
    game.screen = 'victory';
    p.x = 1500; p.y = 1150; p.heading = -0.6; p.sail = 3; p.speed = 60;
    p.gold = 5120;
    p.earned = 5120;
    game.shipsSunk = 5;
    game.portsVisited.add('Ternate');
    game.portsVisited.add('Banda');
    game.portsVisited.add('Malaka');
    for (const m of game.missions) { m.done = true; m.claimed = true; }
    game.report = [
      'Raja Laut Rempah! Semua kontrak selesai dan pundi-pundi penuh.',
      'Emas dikumpulkan: 5120 · Kontrak selesai: 8 dari 8',
      'Kapal ditenggelamkan: 5 · Pelabuhan dikunjungi: 3',
    ];
  }
  game.shot = name;
}
