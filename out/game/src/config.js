// Meriam & Rempah — tuning, world data, missions, palette.
// One file, one job: every number the game balances lives here.

export const WORLD = {
  width: 3400,
  height: 2600,
  islandCount: 7,
  reefCount: 26,
  enemyCap: 7,
  merchantSpawnSec: 26,
  navySpawnSec: 55,
  windShiftSec: 24,
};

export const SHIP = {
  // Player brig "Si Lancang Kuning".
  accel: 26,
  maxSpeed: 132,
  turnRate: 1.05,
  hull: 100,
  crew: 14,
  cargoCap: 40,
  cannonRange: 300,
  cannonArc: 0.62, // half-angle of the firing cone, radians
  reloadSec: 2.6,
  ballSpeed: 460,
  ballDamage: 9,
};

export const ENEMY = {
  merchant: { hull: 34, maxSpeed: 74, turnRate: 0.6, crew: 6, guns: 2, reloadSec: 5.5, loot: 55 },
  navy: { hull: 68, maxSpeed: 108, turnRate: 0.9, crew: 12, guns: 4, reloadSec: 3.4, loot: 90 },
};

// Ports of the spice seas. Each buys one cargo dear and sells one cheap.
export const PORTS = [
  { name: 'Ternate', x: 420, y: 480, buys: 'spice', sells: 'rum', buyPrice: 26, sellPrice: 9, color: '#e07840' },
  { name: 'Banda', x: 2930, y: 560, buys: 'spice', sells: 'silk', buyPrice: 24, sellPrice: 12, color: '#d9a441' },
  { name: 'Malaka', x: 2650, y: 2050, buys: 'silk', sells: 'spice', buyPrice: 22, sellPrice: 11, color: '#7fb069' },
  { name: 'Batavia', x: 700, y: 2140, buys: 'rum', sells: 'silk', buyPrice: 16, sellPrice: 10, color: '#6a8caf' },
  { name: 'Makassar', x: 1780, y: 1290, buys: 'rum', sells: 'spice', buyPrice: 15, sellPrice: 12, color: '#b06a8c' },
];

export const CARGO_TYPES = {
  spice: { name: 'Rempah', base: 18, color: '#e07840', weight: 1 },
  silk: { name: 'Sutera', base: 14, color: '#d9a441', weight: 1 },
  rum: { name: 'Rum', base: 9, color: '#7fb069', weight: 1 },
};

// Eight contracts on the mission board. Finish all eight, or hoard 5000 gold.
export const MISSIONS = [
  { id: 'm1', title: 'Rempah untuk Banda', text: 'Antar 8 Rempah ke Banda.', kind: 'deliver', cargo: 'spice', amount: 8, port: 'Banda', reward: 150 },
  { id: 'm2', title: 'Sutera untuk Malaka', text: 'Antar 6 Sutera ke Malaka.', kind: 'deliver', cargo: 'silk', amount: 6, port: 'Malaka', reward: 140 },
  { id: 'm3', title: 'Rum untuk Batavia', text: 'Antar 6 Rum ke Batavia.', kind: 'deliver', cargo: 'rum', amount: 6, port: 'Batavia', reward: 110 },
  { id: 'm4', title: 'Bajak kapal dagang', text: 'Tenggelamkan 2 kapal dagang.', kind: 'sink', target: 'merchant', amount: 2, reward: 180 },
  { id: 'm5', title: 'Usir patroli laut', text: 'Tenggelamkan 1 kapal patroli.', kind: 'sink', target: 'navy', amount: 1, reward: 220 },
  { id: 'm6', title: 'Pedagang kaya raya', text: 'Kumpulkan 1200 emas dari dagang dan jarahan.', kind: 'gold', amount: 1200, reward: 200 },
  { id: 'm7', title: 'Tiga pelabuhan', text: 'Berdagang di 3 pelabuhan berbeda.', kind: 'ports', amount: 3, reward: 160 },
  { id: 'm8', title: 'Raja Laut Rempah', text: 'Selesaikan 7 kontrak lainnya.', kind: 'all', amount: 7, reward: 500 },
];

export const UPGRADES = [
  { id: 'guns', name: 'Meriam Perunggu', text: '+4 damage meriam', cost: 220, apply: 'damage' },
  { id: 'sails', name: 'Layar Sutera', text: '+18% kecepatan layar', cost: 200, apply: 'speed' },
  { id: 'hull', name: 'Lambung Jati', text: '+40 lambung maks', cost: 180, apply: 'hull' },
  { id: 'crew', name: 'Awak Veteran', text: 'Isi ulang meriam 25% lebih cepat', cost: 160, apply: 'reload' },
];

export const GOAL_GOLD = 5000;

export const PALETTE = {
  seaDeep: '#0d3b5c',
  seaShallow: '#14608a',
  seaFoam: '#bfe6ef',
  sand: '#e8d29a',
  palm: '#2f7d4f',
  jungle: '#1e5c38',
  rock: '#5c5c66',
  wood: '#6b4a2f',
  sail: '#f2e8c9',
  sailRed: '#b8452f',
  hull: '#4a3220',
  gold: '#f2c14e',
  enemy: '#8c2f2f',
  navy: '#2f4a8c',
  arc: 'rgba(242, 193, 78, 0.30)',
  arcEdge: 'rgba(242, 193, 78, 0.85)',
  panel: 'rgba(12, 26, 38, 0.88)',
  ink: '#f2e8c9',
  dim: '#9db8c4',
};
