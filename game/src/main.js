// Meriam & Rempah — the helm: game loop, screens, spawning, docking,
// trading keys, and the shot mode the screenshots are taken in.
// One file, one job: tie the other files into a playable game.

import { WORLD, SHIP, GOAL_GOLD, UPGRADES, CARGO_TYPES } from './config.js';
import { mulberry32 } from './random.js';
import { buildWorld, updateWind, nearestPort } from './world.js';
import { makePlayerShip, makeEnemy, updatePlayerShip, updateEnemyShip, cargoWeight } from './ships.js';
import { makeCannonballs, aimFromMouse, fireBroadside, updateCannonballs } from './cannons.js';
import { buyCargo, sellCargo, hireCrew, repairHull } from './cargo.js';
import { makeMissionState, missionProgress, recordSink, claimDone, isVictory, afterAction } from './missions.js';
import { makeSoundBank } from './audio.js';
import { makeInput } from './input.js';
import { drawGame } from './render.js';
import { setupShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const W = canvas.width;
const H = canvas.height;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '1');

const rng = mulberry32(seed || 1);
const sounds = makeSoundBank();
const input = makeInput(canvas);

const game = {
  screen: 'title',
  world: buildWorld(seed || 1),
  player: null,
  enemies: [],
  balls: makeCannonballs(),
  splashes: [],
  missions: makeMissionState(),
  docked: null,
  portsVisited: new Set(),
  shipsSunk: 0,
  lastHitBy: null,
  report: [],
  toast: '',
  toastTimer: 0,
  aimSide: 1,
  merchantTimer: 8,
  navyTimer: 30,
  shot: shotName,
  freeSail: false,
  helpFrom: 'title',
};

function resetGame() {
  game.world = buildWorld((seed || 1) + Math.floor(Math.random() * 1000));
  game.player = makePlayerShip(1500, 1150);
  game.enemies = [];
  game.balls = makeCannonballs();
  game.splashes = [];
  game.missions = makeMissionState();
  game.docked = null;
  game.portsVisited = new Set();
  game.shipsSunk = 0;
  game.lastHitBy = null;
  game.report = [];
  game.toast = '';
  game.screen = 'sail';
  game.freeSail = false;
  game.merchantTimer = 10;
  game.navyTimer = 40;
}

game.player = makePlayerShip(1500, 1150);

function toast(text) {
  game.toast = text;
  game.toastTimer = 3.2;
}

function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
}

function spawnEnemy(kind) {
  const a = rng() * Math.PI * 2;
  const d = 900 + rng() * 300;
  const x = Math.max(120, Math.min(WORLD.width - 120, game.player.x + Math.cos(a) * d));
  const y = Math.max(120, Math.min(WORLD.height - 120, game.player.y + Math.sin(a) * d));
  const ship = makeEnemy(kind, x, y, rng() * Math.PI * 2);
  game.enemies.push(ship);
  if (kind === 'navy') toast('Layar musuh di horizon — patroli laut mendekat!');
}

function screenPosToWorld(mx, my) {
  const scale = game.shot ? 1.15 : 1;
  const camX = game.player.x - W / 2 / scale;
  const camY = game.player.y - H / 2 / scale;
  return { x: camX + mx / scale, y: camY + my / scale };
}

function firePlayerGuns() {
  const p = game.player;
  if (p.reload > 0 || p.hull <= 0) return;
  const mouse = screenPosToWorld(input.mouseX, input.mouseY);
  const side = aimFromMouse(p, mouse);
  game.aimSide = side;
  const n = fireBroadside(p, game.balls, side, SHIP.ballDamage + p.damageBonus);
  if (n > 0) sounds.cannon();
}

function dockAtPort() {
  const { port, dist } = nearestPort(game.world, game.player.x, game.player.y);
  if (dist > 320) {
    toast('Terlalu jauh dari pelabuhan — dekati dermaga dulu.');
    return;
  }
  game.docked = port.name;
  game.portsVisited.add(port.name);
  game.screen = 'port';
  game.player.speed = 0;
  sounds.coin();
  setStatus(`Sandar di ${port.name}.`);
}

function leavePort() {
  game.docked = null;
  game.screen = 'sail';
}

function portKey(code) {
  const port = game.world.ports.find((x) => x.name === game.docked);
  const p = game.player;
  if (!port) return;
  if (code === 'KeyB') {
    const r = buyCargo(p, port, port.sells, 5);
    if (r.bought > 0) { toast(`Beli ${r.bought} ${CARGO_TYPES[port.sells].name} @ ${r.price} emas.`); sounds.coin(); }
    else toast('Tidak cukup emas atau muat penuh.');
  } else if (code === 'KeyJ') {
    const r = sellCargo(p, port, port.buys, 5);
    if (r.sold > 0) { toast(`Jual ${r.sold} ${CARGO_TYPES[port.buys].name} @ ${r.price} emas.`); sounds.coin(); }
    else toast(`Tidak ada ${CARGO_TYPES[port.buys].name} untuk dijual.`);
  } else if (code === 'KeyK') {
    const r = hireCrew(p, 2);
    if (r.hired > 0) { toast(`Rekrut ${r.hired} awak.`); sounds.coin(); }
    else toast('Awak sudah penuh atau emas kurang.');
  } else if (code === 'KeyR') {
    const r = repairHull(p, 20);
    if (r.fixed > 0) { toast(`Lambung diperbaiki ${r.fixed} papan.`); sounds.coin(); }
    else toast('Lambung sudah utuh atau emas kurang.');
  } else if (code === 'KeyL') {
    const next = UPGRADES.find((u) => !p.upgrades.includes(u.id));
    if (!next) { toast('Semua peningkatan sudah dibeli.'); return; }
    if (p.gold < next.cost) { toast(`${next.name} butuh ${next.cost} emas.`); return; }
    p.gold -= next.cost;
    p.upgrades.push(next.id);
    if (next.apply === 'damage') p.damageBonus += 4;
    if (next.apply === 'speed') p.speedBonus += 0.18;
    if (next.apply === 'hull') { p.maxHull += 40; p.hull += 40; }
    if (next.apply === 'reload') p.reloadBonus = 0.25;
    toast(`${next.name} terpasang! ${next.text}`);
    sounds.victory();
  }
}

function onKey(e) {
  if (e.code === 'Enter' && (game.screen === 'title' || game.screen === 'over' || game.screen === 'victory')) {
    sounds.unlock();
    resetGame();
    setStatus('Berlayar. Cari angin, dagang rempah, hindari patroli.');
    return;
  }
  if (e.code === 'KeyF' && game.screen === 'title') {
    sounds.unlock();
    resetGame();
    game.freeSail = true;
    toast('Layar bebas — tanpa kontrak, tanpa target emas.');
    return;
  }
  if (e.code === 'KeyH') {
    if (game.screen === 'help') game.screen = game.helpFrom;
    else if (game.screen === 'sail' || game.screen === 'title') { game.helpFrom = game.screen; game.screen = 'help'; }
    return;
  }
  if (game.screen === 'port') {
    if (e.code === 'KeyE' || e.code === 'Escape') leavePort();
    else portKey(e.code);
    return;
  }
  if (game.screen === 'sail' && e.code === 'KeyE') dockAtPort();
}
window.addEventListener('keydown', onKey);

canvas.addEventListener('click', () => {
  sounds.unlock();
  if (game.screen === 'title') { resetGame(); return; }
  if (game.screen === 'over' || game.screen === 'victory') { resetGame(); return; }
  if (game.screen === 'sail') firePlayerGuns();
});

function update(dt) {
  const p = game.player;
  updateWind(game.world, dt);
  if (game.toastTimer > 0) {
    game.toastTimer -= dt;
    if (game.toastTimer <= 0) game.toast = '';
  }
  if (game.screen !== 'sail') return;

  // Aim follows the mouse; click or Space fires.
  const mouse = screenPosToWorld(input.mouseX, input.mouseY);
  game.aimSide = aimFromMouse(p, mouse);
  if (input.clicked) {
    firePlayerGuns();
    input.clicked = false;
  } else {
    input.clicked = false;
  }

  updatePlayerShip(p, input, game.world, dt);

  game.merchantTimer -= dt;
  game.navyTimer -= dt;
  if (game.merchantTimer <= 0 && game.enemies.length < WORLD.enemyCap) {
    game.merchantTimer = WORLD.merchantSpawnSec;
    spawnEnemy('merchant');
  }
  if (game.navyTimer <= 0 && game.enemies.length < WORLD.enemyCap) {
    game.navyTimer = WORLD.navySpawnSec;
    spawnEnemy('navy');
  }

  for (const e of game.enemies) {
    updateEnemyShip(e, p, game.world, dt);
    // The navy fires when it holds gun range.
    if (e.kind === 'navy' && e.hull > 0 && p.hull > 0 && e.reload <= 0) {
      const d = Math.hypot(e.x - p.x, e.y - p.y);
      if (d < SHIP.cannonRange + 40) {
        const side = aimFromMouse(e, { x: p.x, y: p.y });
        if (fireBroadside(e, game.balls, side, 7) > 0) sounds.cannon();
      }
    }
  }

  updateCannonballs(game.balls, [p, ...game.enemies], game.splashes, dt);

  // Sinkings: loot, count, and tell the mission board.
  for (let i = game.enemies.length - 1; i >= 0; i--) {
    const e = game.enemies[i];
    if (e.hull <= 0 && e.sinkTimer > 1.4) {
      game.enemies.splice(i, 1);
      game.shipsSunk += 1;
      recordSink(game.missions, e.kind);
      const lootGold = e.loot + Math.floor(rng() * 30);
      p.gold += lootGold;
      p.earned += lootGold;
      for (const [c, n] of Object.entries(e.cargo)) {
        const room = SHIP.cargoCap - cargoWeight(p);
        const take = Math.min(n, room);
        if (take > 0) p.cargo[c] = (p.cargo[c] || 0) + take;
      }
      toast(`${e.name} tenggelam! Jarahan ${lootGold} emas.`);
      sounds.coin();
      game.lastHitBy = e.kind;
    }
  }
  game.enemies = game.enemies.filter((e) => !(e.hull <= 0 && e.sinkTimer > 1.4));

  missionProgress(game.missions, game);
  const claimed = claimDone(game.missions, p);
  if (claimed > 0) {
    toast(`Kontrak selesai! Hadiah ${claimed} emas.`);
    sounds.coin();
  }

  if (p.hull <= 0) {
    p.sinkTimer += dt;
    if (game.screen === 'sail') {
      game.screen = 'over';
      game.report = afterAction(game, 'sunk');
      sounds.defeat();
      setStatus('Kapal tenggelam.');
    }
    return;
  }
  if (!game.freeSail && isVictory(game.missions, p)) {
    game.screen = 'victory';
    game.report = afterAction(game, 'victory');
    sounds.victory();
    setStatus('Menang: Raja Laut Rempah.');
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (game.shot) {
    // A staged shot: pose the scene, let only the water breathe.
    game.world.time += dt * 0.2;
    if (game.toastTimer > 0) game.toastTimer -= dt;
  } else {
    update(dt);
  }
  drawGame(ctx, game, W, H);
  requestAnimationFrame(frame);
}

if (shotName) {
  setupShot(game, shotName, seed || 1);
  if (shotName === 'battle') game.screen = 'battle';
} else {
  sounds.startWind();
}
setStatus('Meriam & Rempah: klik untuk berlayar.');
requestAnimationFrame(frame);
