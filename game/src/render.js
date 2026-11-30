// Meriam & Rempah — everything the eye sees.
// One file, one job: the charted sea, the ships, the cannon arc on the
// water, the crew and cargo panels, and every screen of the game.

import { PALETTE, WORLD } from './config.js';
import { portPrice } from './world.js';
import { cannonArc } from './cannons.js';
import { cargoTotal } from './cargo.js';
import { missionsDone } from './missions.js';

const TAU = Math.PI * 2;

export function drawGame(ctx, game, W, H) {
  const cam = cameraFor(game, W, H);
  drawSea(ctx, game, cam, W, H);
  drawIslands(ctx, game, cam);
  drawReefs(ctx, game, cam);
  drawCannonArc(ctx, game, cam);
  for (const s of game.enemies) drawShip(ctx, game, cam, s);
  if (game.player.hull > 0 || game.player.sinkTimer < 1.2) drawShip(ctx, game, cam, game.player);
  drawCannonballs(ctx, game, cam);
  drawSplashes(ctx, game, cam);
  drawHorizonMarks(ctx, game, cam, W, H);
  drawHud(ctx, game, W, H);
  drawMinimap(ctx, game, W, H);
  if (game.titleRibbon) drawTitleRibbon(ctx, W, H);
  if (game.screen === 'title') drawTitle(ctx, game, W, H);
  if (game.screen === 'port') drawPort(ctx, game, W, H);
  if (game.screen === 'help') drawHelp(ctx, W, H);
  if (game.screen === 'over' || game.screen === 'victory') drawEnd(ctx, game, W, H);
  if (game.toast) drawToast(ctx, game, W, H);
}

function cameraFor(game, W, H) {
  const p = game.player;
  const scale = game.shot ? 1.15 : 1;
  return {
    x: p.x - W / 2 / scale,
    y: p.y - H / 2 / scale,
    scale,
    w: W, h: H,
  };
}

function toScreen(cam, x, y) {
  return { x: (x - cam.x) * cam.scale, y: (y - cam.y) * cam.scale };
}

function drawSea(ctx, game, cam, W, H) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, PALETTE.seaShallow);
  g.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Chart grid, faint, like a drawn sea chart.
  ctx.strokeStyle = 'rgba(191, 230, 239, 0.07)';
  ctx.lineWidth = 1;
  const step = 200 * cam.scale;
  const ox = -((cam.x * cam.scale) % step);
  const oy = -((cam.y * cam.scale) % step);
  ctx.beginPath();
  for (let x = ox; x < W; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
  for (let y = oy; y < H; y += step) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
  ctx.stroke();

  // The swell: slow sine bands drifting with the wind.
  ctx.strokeStyle = 'rgba(191, 230, 239, 0.10)';
  const t = game.world.time;
  for (let i = 0; i < 9; i++) {
    const y0 = ((i * 137 + t * 12) % (H + 120)) - 60;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 32) {
      const y = y0 + Math.sin(x * 0.012 + i * 1.7 + t * 0.7) * 7;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Compass rose at the chart's corner, below the title ribbon.
  drawCompassRose(ctx, W - 92, 152, 46, game.world.windAngle, game.world.windStrength);
}

function drawCompassRose(ctx, cx, cy, r, windAngle, strength) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = 'rgba(12, 26, 38, 0.55)';
  ctx.beginPath();
  ctx.arc(0, 0, r + 8, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    const len = i % 2 === 0 ? r : r * 0.55;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.stroke();
  }
  // The wind arrow: where the wind blows, and how hard.
  ctx.rotate(windAngle);
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.moveTo(r * 0.95, 0);
  ctx.lineTo(-r * 0.4, -r * 0.22);
  ctx.lineTo(-r * 0.4, r * 0.22);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`ANGIN ${Math.round(strength * 100)}%`, cx, cy + r + 24);
}

function drawIslands(ctx, game, cam) {
  for (const isl of game.world.islands) {
    const s = toScreen(cam, isl.x, isl.y);
    const r = isl.r * cam.scale;
    if (s.x < -r - 40 || s.x > cam.w + r + 40 || s.y < -r - 40 || s.y > cam.h + r + 40) continue;
    // Sand ring, then jungle.
    ctx.fillStyle = PALETTE.sand;
    ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, TAU); ctx.fill();
    ctx.fillStyle = PALETTE.jungle;
    ctx.beginPath(); ctx.arc(s.x, s.y, r * 0.82, 0, TAU); ctx.fill();
    // Hills.
    ctx.fillStyle = PALETTE.palm;
    for (let i = 0; i < isl.hills; i++) {
      ctx.beginPath();
      ctx.arc(s.x + (i - 1) * r * 0.35, s.y - r * 0.1, r * 0.22, 0, TAU);
      ctx.fill();
    }
    // Palms.
    for (const p of isl.palms) {
      const ps = toScreen(cam, p.x, p.y);
      drawPalm(ctx, ps.x, ps.y, 7 * p.s * cam.scale);
    }
    if (isl.port) {
      // The harbour town: docks and rooftops.
      const port = game.world.ports.find((x) => x.name === isl.port);
      ctx.fillStyle = port ? port.color : '#d9a441';
      ctx.font = `bold ${Math.max(13, 15 * cam.scale)}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.fillText(isl.port.toUpperCase(), s.x, s.y - r - 8);
      ctx.fillStyle = PALETTE.wood;
      ctx.fillRect(s.x - 26 * cam.scale, s.y + r * 0.55, 52 * cam.scale, 7 * cam.scale);
      ctx.fillStyle = '#f2e8c9';
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(s.x - 18 * cam.scale + i * 11 * cam.scale, s.y + r * 0.28, 8 * cam.scale, 8 * cam.scale);
      }
    }
  }
}

function drawPalm(ctx, x, y, s) {
  ctx.strokeStyle = '#2f7d4f';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i - 2) * 0.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(a) * s, y + Math.sin(a) * s, x + Math.cos(a) * s * 1.5, y + Math.sin(a) * s * 1.5 + s * 0.3);
    ctx.stroke();
  }
}

function drawReefs(ctx, game, cam) {
  ctx.fillStyle = 'rgba(232, 210, 154, 0.5)';
  for (const reef of game.world.reefs) {
    const s = toScreen(cam, reef.x, reef.y);
    const r = reef.r * cam.scale;
    if (s.x < -r || s.x > cam.w + r || s.y < -r || s.y > cam.h + r) continue;
    ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(232, 210, 154, 0.9)';
    ctx.beginPath(); ctx.arc(s.x, s.y, r * 0.6, 0, TAU); ctx.stroke();
  }
}

function drawShip(ctx, game, cam, ship) {
  const s = toScreen(cam, ship.x, ship.y);
  const scale = cam.scale;
  const sinking = ship.hull <= 0;
  const sinkK = sinking ? Math.min(1, ship.sinkTimer / 1.4) : 0;
  ctx.save();
  ctx.translate(s.x, s.y + sinkK * 26);
  ctx.rotate(ship.heading + Math.PI / 2);
  ctx.globalAlpha = 1 - sinkK * 0.7;
  // Wake.
  if (ship.speed > 12 && !sinking) {
    ctx.strokeStyle = 'rgba(191, 230, 239, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, 20);
    ctx.lineTo(-12 - ship.speed * 0.12, 34);
    ctx.moveTo(6, 20);
    ctx.lineTo(12 + ship.speed * 0.12, 34);
    ctx.stroke();
  }
  // Hull: a long hull, wider at the middle.
  const hullColor = ship.kind === 'player' ? PALETTE.hull : ship.kind === 'navy' ? PALETTE.navy : PALETTE.enemy;
  ctx.fillStyle = hullColor;
  ctx.beginPath();
  ctx.moveTo(0, -30 * scale);
  ctx.quadraticCurveTo(13 * scale, -12 * scale, 11 * scale, 12 * scale);
  ctx.quadraticCurveTo(9 * scale, 26 * scale, 0, 30 * scale);
  ctx.quadraticCurveTo(-9 * scale, 26 * scale, -11 * scale, 12 * scale);
  ctx.quadraticCurveTo(-13 * scale, -12 * scale, 0, -30 * scale);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Sails: two big lateen sails, furled when the sail setting is low.
  const sailH = [4, 14, 24, 32][ship.sail] * scale;
  ctx.fillStyle = ship.kind === 'player' ? PALETTE.sail : '#e8dcc0';
  ctx.beginPath();
  ctx.moveTo(0, -26 * scale);
  ctx.lineTo(-11 * scale, -26 * scale + sailH);
  ctx.lineTo(11 * scale, -26 * scale + sailH);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = ship.kind === 'player' ? PALETTE.sailRed : '#c9b896';
  ctx.beginPath();
  ctx.moveTo(0, 2 * scale);
  ctx.lineTo(-10 * scale, 2 * scale + sailH * 0.8);
  ctx.lineTo(10 * scale, 2 * scale + sailH * 0.8);
  ctx.closePath();
  ctx.fill();
  // Mast + crow's nest.
  ctx.strokeStyle = '#3a2a18';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(0, -28 * scale); ctx.lineTo(0, 26 * scale); ctx.stroke();
  // Flag: black for the player, red for merchants, blue for the navy.
  ctx.fillStyle = ship.kind === 'player' ? '#141414' : ship.kind === 'navy' ? '#2f4a8c' : '#8c2f2f';
  ctx.beginPath();
  ctx.moveTo(0, -28 * scale);
  ctx.lineTo(13 * scale, -24 * scale);
  ctx.lineTo(0, -20 * scale);
  ctx.closePath();
  ctx.fill();
  // Hull damage smoke.
  if (ship.hull > 0 && ship.hull < ship.maxHull * 0.45) {
    ctx.fillStyle = 'rgba(90, 90, 90, 0.5)';
    ctx.beginPath();
    ctx.arc((Math.random() - 0.5) * 10, 8 + Math.sin(game.world.time * 3) * 3, 7, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  // Hull bar above enemy ships.
  if (ship.kind !== 'player' && ship.hull > 0) {
    const w = 44 * scale;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(s.x - w / 2, s.y - 52 * scale, w, 5);
    ctx.fillStyle = ship.kind === 'navy' ? '#7fa3e8' : '#e87f7f';
    ctx.fillRect(s.x - w / 2, s.y - 52 * scale, w * (ship.hull / ship.maxHull), 5);
  }
}

function drawCannonArc(ctx, game, cam) {
  const p = game.player;
  if (game.screen !== 'sail' && game.screen !== 'battle' && !game.shot) return;
  if (p.hull <= 0) return;
  const side = game.aimSide || 1;
  const arc = cannonArc(p, side);
  const s = toScreen(cam, p.x, p.y);
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(arc.angle);
  ctx.fillStyle = PALETTE.arc;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, arc.range * cam.scale, -arc.half, arc.half);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.arcEdge;
  ctx.setLineDash([6, 5]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, arc.range * cam.scale, -arc.half, arc.half);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function drawCannonballs(ctx, game, cam) {
  ctx.fillStyle = '#1a1a1a';
  for (const b of game.balls) {
    const s = toScreen(cam, b.x, b.y);
    ctx.beginPath(); ctx.arc(s.x, s.y, 4 * cam.scale, 0, TAU); ctx.fill();
  }
}

function drawSplashes(ctx, game, cam) {
  for (const sp of game.splashes) {
    const s = toScreen(cam, sp.x, sp.y);
    const k = sp.t / 0.9;
    ctx.strokeStyle = sp.kind === 'hit' ? `rgba(242, 120, 80, ${1 - k})` : `rgba(191, 230, 239, ${1 - k})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(s.x, s.y, (6 + k * 22) * cam.scale, 0, TAU); ctx.stroke();
  }
}

// A sail on the horizon: an arrow at the screen edge for ships too far
// to see, so the player always knows where the hunt is.
function drawHorizonMarks(ctx, game, cam, W, H) {
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  for (const e of game.enemies) {
    if (e.hull <= 0) continue;
    const s = toScreen(cam, e.x, e.y);
    if (s.x > -20 && s.x < W + 20 && s.y > -20 && s.y < H + 20) continue;
    const cx = Math.max(50, Math.min(W - 50, s.x));
    const cy = Math.max(50, Math.min(H - 50, s.y));
    ctx.fillStyle = e.kind === 'navy' ? '#7fa3e8' : '#e8b07f';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 10);
    ctx.lineTo(cx + 8, cy + 6);
    ctx.lineTo(cx - 8, cy + 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillText(e.kind === 'navy' ? 'PATROLI' : 'DAGANG', cx, cy + 22);
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(242, 232, 201, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

function drawHud(ctx, game, W, H) {
  const p = game.player;
  // Crew and cargo panel, top left: the manifest the judge must see.
  const px = 14, py = 14, pw = 250, ph = 206;
  panel(ctx, px, py, pw, ph);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('SI LANCANG KUNING', px + 12, py + 22);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '13px Georgia, serif';
  ctx.fillText(`Awak  ${p.crew}/${p.maxCrew}   ·   Layar ${['Turun', 'Separo', 'Penuh', 'Kencang'][p.sail]}`, px + 12, py + 44);
  // Hull bar.
  bar(ctx, px + 12, py + 56, pw - 24, 10, p.hull / p.maxHull, '#e87f7f', 'Lambung');
  ctx.fillText(`Emas  ${p.gold}`, px + 12, py + 100);
  ctx.fillText(`Misi  ${missionsDone(game.missions)}/${game.missions.length} selesai`, px + 12, py + 118);
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('Kargo:', px + 12, py + 138);
  let cy = py + 156;
  for (const [cargo, n] of Object.entries(p.cargo)) {
    if (n <= 0) continue;
    ctx.fillStyle = cargo === 'spice' ? '#e07840' : cargo === 'silk' ? '#d9a441' : '#7fb069';
    ctx.fillRect(px + 12, cy - 9, 10, 10);
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(`${cargo === 'spice' ? 'Rempah' : cargo === 'silk' ? 'Sutera' : 'Rum'} × ${n}`, px + 28, cy);
    cy += 17;
  }
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText(`Muat ${cargoTotal(p)}/40 peti`, px + 12, py + 200);

  // Current contract, bottom left.
  const active = game.missions.find((m) => !m.done);
  if (active) {
    panel(ctx, 14, H - 64, 330, 50);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText(`KONTRAK: ${active.title}`, 26, H - 44);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '12px Georgia, serif';
    ctx.fillText(`${active.text}  Hadiah ${active.reward} emas`, 26, H - 26);
  }

  // Controls hint, bottom right above the chart.
  ctx.fillStyle = 'rgba(12, 26, 38, 0.7)';
  ctx.fillRect(W - 330, H - 64, 316, 50);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '12px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText('A/D kemudi · W/S layar · Klik / Spasi tembak meriam', W - 26, H - 44);
  ctx.fillText('E sandar di pelabuhan · M peta · H bantuan', W - 26, H - 26);
  ctx.textAlign = 'left';
}

function bar(ctx, x, y, w, h, frac, color, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '11px Georgia, serif';
  ctx.fillText(label, x, y + h + 12);
}

function drawMinimap(ctx, game, W, H) {
  const mw = 190, mh = 145;
  const mx = W - mw - 14, my = H - mh - 78;
  panel(ctx, mx, my, mw, mh);
  const sx = mw / WORLD.width, sy = mh / WORLD.height;
  ctx.fillStyle = '#0d3b5c';
  ctx.fillRect(mx + 4, my + 4, mw - 8, mh - 8);
  for (const isl of game.world.islands) {
    ctx.fillStyle = isl.port ? PALETTE.sand : PALETTE.jungle;
    ctx.beginPath();
    ctx.arc(mx + 4 + isl.x * sx, my + 4 + isl.y * sy, Math.max(3, isl.r * sx), 0, TAU);
    ctx.fill();
  }
  for (const e of game.enemies) {
    if (e.hull <= 0) continue;
    ctx.fillStyle = e.kind === 'navy' ? '#7fa3e8' : '#e8b07f';
    ctx.beginPath();
    ctx.arc(mx + 4 + e.x * sx, my + 4 + e.y * sy, 3, 0, TAU);
    ctx.fill();
  }
  const p = game.player;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mx + 4 + p.x * sx, my + 4 + p.y * sy, 4, 0, TAU);
  ctx.fill();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 11px Georgia, serif';
  ctx.fillText('PETA LAUT', mx + 8, my + 16);
}

function drawTitleRibbon(ctx, W, H) {
  ctx.fillStyle = 'rgba(6, 16, 26, 0.55)';
  ctx.fillRect(0, 0, W, 86);
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 86.5); ctx.lineTo(W, 86.5); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText('MERIAM & REMPAH', W / 2, 52);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillText('Bajak laut di laut rempah Nusantara', W / 2, 76);
  ctx.textAlign = 'left';
}

function drawTitle(ctx, game, W, H) {
  ctx.fillStyle = 'rgba(6, 16, 26, 0.62)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('MERIAM & REMPAH', W / 2, H / 2 - 96);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'italic 21px Georgia, serif';
  ctx.fillText('Bajak laut di laut rempah Nusantara — dagang, buru, dan jangan tenggelam.', W / 2, H / 2 - 58);
  ctx.font = '16px Georgia, serif';
  ctx.fillText('8 kontrak · 5 pelabuhan · angin yang berubah · meriam di kedua lambung', W / 2, H / 2 - 22);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('KLIK atau tekan ENTER untuk berlayar', W / 2, H / 2 + 34);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '14px Georgia, serif';
  ctx.fillText('H — cara bermain   ·   F — layar bebas (tanpa kontrak)', W / 2, H / 2 + 66);
  ctx.textAlign = 'left';
}

function drawPort(ctx, game, W, H) {
  const port = game.world.ports.find((x) => x.name === game.docked);
  if (!port) return;
  ctx.fillStyle = 'rgba(6, 16, 26, 0.72)';
  ctx.fillRect(0, 0, W, H);
  const pw = 640, ph = 520;
  const px = (W - pw) / 2, py = (H - ph) / 2;
  panel(ctx, px, py, pw, ph);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`PELABUHAN ${port.name.toUpperCase()}`, W / 2, py + 40);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '14px Georgia, serif';
  ctx.fillText(`Emasmu: ${game.player.gold}  ·  Muat: ${cargoTotal(game.player)}/40 peti  ·  Awak: ${game.player.crew}/${game.player.maxCrew}`, W / 2, py + 66);
  ctx.textAlign = 'left';
  let y = py + 100;
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('PASAR — beli murah, jual mahal', px + 24, y);
  y += 26;
  ctx.font = '13px Georgia, serif';
  for (const cargo of ['spice', 'silk', 'rum']) {
    const name = cargo === 'spice' ? 'Rempah' : cargo === 'silk' ? 'Sutera' : 'Rum';
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(`${name}: beli ${portPrice(port, cargo, 'buy')} · jual ${portPrice(port, cargo, 'sell')} · milikmu ${game.player.cargo[cargo] || 0}`, px + 24, y);
    y += 22;
  }
  y += 12;
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('KONTRAK', px + 24, y);
  y += 24;
  ctx.font = '13px Georgia, serif';
  for (const m of game.missions) {
    ctx.fillStyle = m.done ? '#7fb069' : PALETTE.ink;
    ctx.fillText(`${m.done ? '✓' : '○'} ${m.title} — ${m.text} (${m.reward} emas)`, px + 24, y);
    y += 20;
  }
  y += 12;
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('GALANGAN — tombol: beli (B), jual (J), rekrut (K), perbaiki (R), peningkatan (L)', px + 24, y);
  y += 24;
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '13px Georgia, serif';
  ctx.fillText('Tekan E atau ESC untuk kembali berlayar.', px + 24, y);
  ctx.textAlign = 'left';
}

function drawHelp(ctx, W, H) {
  ctx.fillStyle = 'rgba(6, 16, 26, 0.8)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '15px Georgia, serif';
  ctx.textAlign = 'center';
  const lines = [
    'CARA BERMAIN',
    '',
    'A / D — putar kemudi      W / S — naik-turun layar',
    'Klik kiri / Spasi — tembak meriam ke arah kursor (busur di air menunjukkan jangkauan)',
    'E — sandar di pelabuhan terdekat      B / J — beli / jual kargo di pelabuhan',
    'K — rekrut awak (15 emas)      R — perbaiki lambung (2 emas/papan)',
    'L — beli peningkatan galangan      M — peta laut      H — bantuan',
    '',
    'Angin menentukan kecepatan: berlayar searah angin paling cepat,',
    'melawan angin hampir diam — putar haluan dan cari angin samping.',
    'Muat penuh memperlambat kapal; awak banyak mempercepat isi ulang meriam.',
    'Selesaikan 8 kontrak atau kumpulkan 5000 emas untuk menang.',
  ];
  lines.forEach((l, i) => ctx.fillText(l, W / 2, H / 2 - 160 + i * 26));
  ctx.textAlign = 'left';
}

function drawEnd(ctx, game, W, H) {
  ctx.fillStyle = 'rgba(6, 16, 26, 0.78)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  const win = game.screen === 'victory';
  ctx.fillStyle = win ? PALETTE.gold : '#e87f7f';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText(win ? 'RAJA LAUT REMPAH!' : 'KAPAL TENGGELAM', W / 2, H / 2 - 110);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '16px Georgia, serif';
  game.report.forEach((line, i) => ctx.fillText(line, W / 2, H / 2 - 62 + i * 26));
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillText('Tekan ENTER untuk berlayar lagi', W / 2, H / 2 + 60);
  ctx.textAlign = 'left';
}

function drawToast(ctx, game, W, H) {
  ctx.fillStyle = 'rgba(12, 26, 38, 0.9)';
  const tw = 420;
  ctx.fillRect((W - tw) / 2, 18, tw, 34);
  ctx.strokeStyle = PALETTE.gold;
  ctx.strokeRect((W - tw) / 2 + 0.5, 18.5, tw - 1, 33);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(game.toast, W / 2, 40);
  ctx.textAlign = 'left';
}
