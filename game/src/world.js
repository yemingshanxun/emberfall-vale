// world.js — the vale itself: terrain painting, landmarks, roads, flora and
// the places every quest sends you to. Everything is drawn, nothing is loaded.

export const WORLD = { w: 3400, h: 2500 };

// Deterministic random so the vale is the same vale on every visit.
export function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// The river: a chain of points the water, bridges and boat all agree on.
export const RIVER = [
  [1420, -80], [1500, 300], [1380, 640], [1520, 980], [1660, 1300],
  [1580, 1620], [1720, 1960], [1860, 2280], [1980, 2580],
];
export const LAKE = { x: 2620, y: 1780, rx: 520, ry: 360 };
export const BRIDGES = [
  { x: 1452, y: 812, angle: 0.12 },
  { x: 1622, y: 1462, angle: -0.18 },
];

// Named places. `icon` is drawn on the map; `label` is what travellers call it.
export const LANDMARKS = [
  { id: 'town',    name: 'Emberfall Town',   x: 760,  y: 1180, icon: '⌂', color: '#ffd98a' },
  { id: 'windmill',name: 'Gale Windmill',    x: 1150, y: 560,  icon: '✦', color: '#cfe8ff' },
  { id: 'shrine',  name: 'Mothlight Shrine', x: 560,  y: 420,  icon: '☾', color: '#d9c8ff' },
  { id: 'harbor',  name: 'Lantern Harbor',   x: 2240, y: 1960, icon: '⚓', color: '#a8e6ff' },
  { id: 'tower',   name: 'Starspire Tower',  x: 2860, y: 430,  icon: '★', color: '#ffe9a8' },
  { id: 'grove',   name: 'Whisper Grove',    x: 2050, y: 900,  icon: '♣', color: '#b5e7a0' },
  { id: 'ruins',   name: 'Sunken Ruins',     x: 2620, y: 1780, icon: '◆', color: '#9fd8d2' },
  { id: 'farm',    name: 'Amber Farm',       x: 980,  y: 1760, icon: '❀', color: '#ffc98a' },
];

// The lantern route: the road network, drawn as worn paths with lantern posts.
export const ROADS = [
  [[760, 1180], [980, 980], [1150, 760], [1150, 560]],                 // town → windmill
  [[760, 1180], [700, 900], [620, 640], [560, 460]],                   // town → shrine
  [[760, 1180], [1080, 1220], [1452, 900], [1452, 812], [1780, 820], [2050, 900]], // town → bridge → grove
  [[2050, 900], [2380, 700], [2680, 520], [2860, 450]],                // grove → tower
  [[760, 1180], [860, 1480], [980, 1760], [1300, 1880], [1622, 1462], [1900, 1700], [2240, 1960]], // town → farm → harbor
];

export const HOUSES = [
  { x: 640, y: 1060, w: 120, h: 92, roof: '#b4503c', wall: '#f2e2c4' },
  { x: 880, y: 1040, w: 132, h: 98, roof: '#7a5a9e', wall: '#efe6d8' },
  { x: 620, y: 1300, w: 110, h: 86, roof: '#3f7d6b', wall: '#f4ead2' },
  { x: 900, y: 1310, w: 126, h: 94, roof: '#c47b3a', wall: '#f7ecd4' },
  { x: 760, y: 940,  w: 150, h: 104, roof: '#8e3b46', wall: '#f6e8cc' }, // town hall
  { x: 2160, y: 1840, w: 118, h: 88, roof: '#38618c', wall: '#e9eef0' },
  { x: 2340, y: 2060, w: 112, h: 84, roof: '#b4503c', wall: '#f2e2c4' },
  { x: 920, y: 1660, w: 140, h: 96, roof: '#a8642e', wall: '#f4e3bc' },  // farmhouse
];

export const NPCS = [
  { id: 'bram',  name: 'Mayor Bram',     x: 760,  y: 1120, coat: '#8e3b46', hat: '#5a2a30', role: 'quest' },
  { id: 'mira',  name: 'Mira the Miller',x: 1210, y: 640,  coat: '#3f7d6b', hat: '#e8d9a0', role: 'quest' },
  { id: 'odo',   name: 'Old Odo',        x: 620,  y: 500,  coat: '#5a4a8e', hat: '#3a2f5e', role: 'quest' },
  { id: 'selin', name: 'Selin of the Harbor', x: 2280, y: 1900, coat: '#38618c', hat: '#f0c040', role: 'quest' },
  { id: 'pip',   name: 'Pip',            x: 700,  y: 1240, coat: '#e08a3c', hat: '#7a4a20', role: 'chat', wander: 90 },
  { id: 'wren',  name: 'Wren',           x: 840,  y: 1220, coat: '#4a9e8e', hat: '#2f6b5e', role: 'chat', wander: 110 },
  { id: 'tomas', name: 'Farmer Tomas',   x: 1010, y: 1820, coat: '#7a8e3c', hat: '#d9b96a', role: 'chat', wander: 70 },
  { id: 'juno',  name: 'Juno',           x: 2050, y: 980,  coat: '#9e4a7a', hat: '#5e2a46', role: 'chat', wander: 130 },
];

export const SHARDS = [
  [520, 1420], [1080, 1420], [940, 760], [420, 760], [1320, 420], [1880, 640],
  [2280, 1180], [2560, 820], [3000, 760], [2760, 1420], [2380, 2260], [1240, 2080],
].map(([x, y], i) => ({ id: i, x, y, taken: false }));

export const BRAZIERS = [
  { x: 448, y: 478, lit: false }, { x: 560, y: 512, lit: false }, { x: 672, y: 478, lit: false },
];

export const WOLF_DENS = [
  { x: 1280, y: 700 }, { x: 1960, y: 760 }, { x: 2520, y: 620 }, { x: 1500, y: 2050 },
];

function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  const ex = ax + t * dx - px, ey = ay + t * dy - py;
  return Math.hypot(ex, ey);
}

export function riverDistance(x, y) {
  let d = Infinity;
  for (let i = 0; i < RIVER.length - 1; i++) {
    d = Math.min(d, distToSegment(x, y, RIVER[i][0], RIVER[i][1], RIVER[i + 1][0], RIVER[i + 1][1]));
  }
  return d;
}

export function inLake(x, y) {
  const dx = (x - LAKE.x) / LAKE.rx, dy = (y - LAKE.y) / LAKE.ry;
  return dx * dx + dy * dy < 1;
}

export function isWater(x, y) {
  return riverDistance(x, y) < 74 || inLake(x, y);
}

export function onBridge(x, y) {
  return BRIDGES.some((b) => Math.abs(x - b.x) < 118 && Math.abs(y - b.y) < 40);
}

// Mountains ring the north and east; the tower stands in a pass through them.
export function mountainHeight(x, y) {
  const north = Math.max(0, 1 - y / 460);
  const east = Math.max(0, (x - 2920) / 480);
  const pass = Math.exp(-((x - 2860) ** 2 + (y - 430) ** 2) / (2 * 260 * 260));
  return Math.max(north, east) * (1 - pass * 0.92);
}

export function isBlocked(x, y, onBoat) {
  if (x < 30 || y < 30 || x > WORLD.w - 30 || y > WORLD.h - 30) return true;
  if (mountainHeight(x, y) > 0.62) return true;
  if (!onBoat && isWater(x, y) && !onBridge(x, y)) return true;
  if (onBoat && !isWater(x, y)) return true;
  for (const h of HOUSES) {
    if (x > h.x - h.w / 2 - 6 && x < h.x + h.w / 2 + 6 && y > h.y - h.h / 2 - 6 && y < h.y + h.h / 2 + 6) return true;
  }
  return false;
}

// ---- Flora, scattered once with a seed -------------------------------------
export const TREES = [];
export const ROCKS = [];
export const FLOWERS = [];
{
  const rng = makeRng(20261224);
  for (let i = 0; i < 900 && TREES.length < 340; i++) {
    const x = 60 + rng() * (WORLD.w - 120), y = 60 + rng() * (WORLD.h - 120);
    const grove = Math.hypot(x - 2050, y - 900) < 420;
    const forest = Math.hypot(x - 420, y - 1900) < 520 || Math.hypot(x - 2400, y - 300) < 380;
    if (!grove && !forest && rng() > 0.16) continue;
    if (isWater(x, y) || mountainHeight(x, y) > 0.4) continue;
    if (LANDMARKS.some((l) => Math.hypot(x - l.x, y - l.y) < 270)) continue;
    TREES.push({ x, y, s: 0.75 + rng() * 0.8, hue: rng(), pine: y < 700 || rng() > 0.72 });
  }
  for (let i = 0; i < 130; i++) {
    const x = 60 + rng() * (WORLD.w - 120), y = 60 + rng() * (WORLD.h - 120);
    if (isWater(x, y)) continue;
    ROCKS.push({ x, y, s: 0.5 + rng() * 1.1, a: rng() * Math.PI });
  }
  for (let i = 0; i < 700; i++) {
    const x = 40 + rng() * (WORLD.w - 80), y = 40 + rng() * (WORLD.h - 80);
    if (isWater(x, y) || mountainHeight(x, y) > 0.35) continue;
    FLOWERS.push({ x, y, c: ['#ffd166', '#ef7aa0', '#ffffff', '#b39ddb', '#ff9e6b'][Math.floor(rng() * 5)] });
  }
  TREES.sort((a, b) => a.y - b.y);
}

// ---- Terrain, painted once into an offscreen canvas ------------------------
export function paintTerrain() {
  const c = document.createElement('canvas');
  c.width = WORLD.w; c.height = WORLD.h;
  const g = c.getContext('2d');
  const rng = makeRng(77123);

  const base = g.createLinearGradient(0, 0, WORLD.w, WORLD.h);
  base.addColorStop(0, '#7fb069');
  base.addColorStop(0.45, '#8fbc6a');
  base.addColorStop(0.75, '#a8c46a');
  base.addColorStop(1, '#c2b280');
  g.fillStyle = base;
  g.fillRect(0, 0, WORLD.w, WORLD.h);

  // Painterly meadow patches.
  for (let i = 0; i < 2600; i++) {
    const x = rng() * WORLD.w, y = rng() * WORLD.h, r = 24 + rng() * 130;
    const greens = ['rgba(90,140,70,0.16)', 'rgba(150,190,95,0.15)', 'rgba(210,200,120,0.12)', 'rgba(70,120,80,0.14)'];
    g.fillStyle = greens[Math.floor(rng() * greens.length)];
    g.beginPath(); g.ellipse(x, y, r, r * (0.45 + rng() * 0.4), rng() * 3, 0, 7); g.fill();
  }
  // Amber wheat fields by the farm.
  for (const [fx, fy, fw, fh] of [[820, 1900, 340, 190], [1180, 1980, 300, 170], [700, 2120, 260, 150]]) {
    g.fillStyle = '#d9b45c';
    g.beginPath(); g.roundRect(fx, fy, fw, fh, 26); g.fill();
    g.strokeStyle = 'rgba(160,120,40,0.5)'; g.lineWidth = 3;
    for (let x = fx + 14; x < fx + fw - 8; x += 22) {
      g.beginPath(); g.moveTo(x, fy + 8); g.lineTo(x + 8, fy + fh - 8); g.stroke();
    }
  }
  // Sandy shore around the lake, then the lake and river.
  g.fillStyle = '#e3d3a1';
  g.beginPath(); g.ellipse(LAKE.x, LAKE.y, LAKE.rx + 46, LAKE.ry + 40, 0, 0, 7); g.fill();
  const waterGrad = g.createLinearGradient(0, 0, 0, WORLD.h);
  waterGrad.addColorStop(0, '#4a90c4');
  waterGrad.addColorStop(0.6, '#3a7ca8');
  waterGrad.addColorStop(1, '#2f6b96');
  g.strokeStyle = '#e3d3a1'; g.lineCap = 'round'; g.lineJoin = 'round';
  g.lineWidth = 178;
  g.beginPath(); RIVER.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
  g.strokeStyle = waterGrad; g.lineWidth = 148;
  g.beginPath(); RIVER.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
  g.fillStyle = waterGrad;
  g.beginPath(); g.ellipse(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, 0, 0, 7); g.fill();
  // Sunken ruins: pale stone rings under the lake surface.
  g.strokeStyle = 'rgba(220,240,235,0.55)'; g.lineWidth = 10;
  for (const r of [60, 105, 150]) { g.beginPath(); g.ellipse(LAKE.x, LAKE.y, r, r * 0.72, 0, 0, 7); g.stroke(); }
  g.fillStyle = 'rgba(220,240,235,0.6)';
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    g.fillRect(LAKE.x + Math.cos(a) * 128 - 7, LAKE.y + Math.sin(a) * 92 - 7, 14, 14);
  }

  // Roads: worn earth with a lighter centre.
  for (const road of ROADS) {
    for (const [w, col] of [[46, 'rgba(150,118,78,0.85)'], [34, '#c9a96f'], [20, '#d8bc82']]) {
      g.strokeStyle = col; g.lineWidth = w;
      g.beginPath(); road.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
    }
  }
  // Town plaza.
  g.fillStyle = '#cbb083';
  g.beginPath(); g.ellipse(760, 1180, 230, 170, 0, 0, 7); g.fill();
  g.strokeStyle = 'rgba(140,110,70,0.55)'; g.lineWidth = 4;
  for (const r of [70, 130, 195]) { g.beginPath(); g.ellipse(760, 1180, r, r * 0.74, 0, 0, 7); g.stroke(); }

  // Bridges over the river.
  for (const b of BRIDGES) {
    g.save(); g.translate(b.x, b.y); g.rotate(b.angle);
    g.fillStyle = '#8a6844'; g.fillRect(-124, -34, 248, 68);
    g.fillStyle = '#a37c50';
    for (let x = -118; x < 118; x += 24) g.fillRect(x, -30, 18, 60);
    g.fillStyle = '#6e5133'; g.fillRect(-124, -40, 248, 9); g.fillRect(-124, 31, 248, 9);
    g.restore();
  }

  // Mountains: layered peaks with snow, drawn over the north and east rims.
  const peaks = [];
  for (let x = -60; x < WORLD.w + 80; x += 120) peaks.push([x + rng() * 60, 60 + rng() * 190, 150 + rng() * 170]);
  for (let y = 120; y < 1500; y += 130) peaks.push([WORLD.w - 40 - rng() * 130, y + rng() * 60, 150 + rng() * 160]);
  peaks.sort((a, b) => a[1] - b[1]);
  for (const [x, y, s] of peaks) {
    if (Math.hypot(x - 2860, y - 430) < 300) continue; // the Starspire pass
    const grad = g.createLinearGradient(x, y - s, x, y + s * 0.4);
    grad.addColorStop(0, '#9aa7b8'); grad.addColorStop(1, '#5d6b7d');
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(x - s * 0.85, y + s * 0.42); g.lineTo(x, y - s); g.lineTo(x + s * 0.85, y + s * 0.42);
    g.closePath(); g.fill();
    g.fillStyle = 'rgba(70,84,102,0.55)';
    g.beginPath();
    g.moveTo(x, y - s); g.lineTo(x + s * 0.85, y + s * 0.42); g.lineTo(x + s * 0.18, y + s * 0.42);
    g.closePath(); g.fill();
    g.fillStyle = '#f4f8fc';
    g.beginPath();
    g.moveTo(x - s * 0.24, y - s * 0.62); g.lineTo(x, y - s); g.lineTo(x + s * 0.24, y - s * 0.62);
    g.lineTo(x + s * 0.1, y - s * 0.5); g.lineTo(x, y - s * 0.66); g.lineTo(x - s * 0.1, y - s * 0.5);
    g.closePath(); g.fill();
  }
  return c;
}
