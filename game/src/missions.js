// Meriam & Rempah — contracts and the after-action report.
// One file, one job: what the mission board asks, how progress counts,
// and what the sea says when the voyage ends.

import { MISSIONS, GOAL_GOLD } from './config.js';

export function makeMissionState() {
  return MISSIONS.map((m) => ({ ...m, progress: 0, done: false, claimed: false }));
}

export function missionProgress(state, game) {
  const ship = game.player;
  for (const m of state) {
    if (m.done) continue;
    if (m.kind === 'deliver') {
      const at = game.docked === m.port;
      if (at && (ship.cargo[m.cargo] || 0) >= m.amount) {
        ship.cargo[m.cargo] -= m.amount;
        m.progress = m.amount;
        m.done = true;
      }
    } else if (m.kind === 'gold') {
      m.progress = Math.min(m.amount, ship.earned);
      if (ship.earned >= m.amount) m.done = true;
    } else if (m.kind === 'ports') {
      m.progress = game.portsVisited.size;
      if (game.portsVisited.size >= m.amount) m.done = true;
    } else if (m.kind === 'all') {
      const others = state.filter((o) => o.id !== 'm8' && o.done).length;
      m.progress = others;
      if (others >= m.amount) m.done = true;
    }
  }
  return state;
}

export function recordSink(state, kind) {
  for (const m of state) {
    if (m.done || m.kind !== 'sink' || m.target !== kind) continue;
    m.progress += 1;
    if (m.progress >= m.amount) m.done = true;
  }
}

export function claimDone(state, ship) {
  let gold = 0;
  for (const m of state) {
    if (m.done && !m.claimed) {
      m.claimed = true;
      ship.gold += m.reward;
      ship.earned += m.reward;
      gold += m.reward;
    }
  }
  return gold;
}

export function missionsDone(state) {
  return state.filter((m) => m.done).length;
}

export function isVictory(state, ship) {
  return missionsDone(state) >= MISSIONS.length || ship.gold >= GOAL_GOLD;
}

// Why the voyage ended: the report the player reads after a sinking.
export function afterAction(game, reason) {
  const ship = game.player;
  const lines = [];
  if (reason === 'sunk') {
    lines.push('Kapalmu tenggelam. Lambung hancur setelah pertempuran.');
    if (game.lastHitBy === 'navy') lines.push('Patroli laut yang menenggelamkanmu membawa meriam lebih banyak — dekati mereka hanya dengan layar penuh dan awak yang cukup.');
    else if (game.lastHitBy === 'merchant') lines.push('Kapal dagang itu melawan lebih keras dari dugaan — jangan remehkan buruanmu.');
    else lines.push('Karang dan badai sama mematikannya dengan meriam — perhatikan peta dan angin.');
  } else if (reason === 'victory') {
    lines.push('Raja Laut Rempah! Semua kontrak selesai atau pundi-pundi penuh.');
  }
  lines.push(`Emas dikumpulkan: ${ship.earned} · Kontrak selesai: ${missionsDone(game.missions)} dari ${MISSIONS.length}`);
  lines.push(`Kapal ditenggelamkan: ${game.shipsSunk} · Pelabuhan dikunjungi: ${game.portsVisited.size}`);
  return lines;
}
