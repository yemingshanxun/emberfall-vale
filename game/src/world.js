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
  { id: 'falls',   name: 'Ember Falls',      x: 1620, y: 340,  icon: '≋', color: '#a8e6ff' },
  { id: 'hollow',  name: "Alpha's Hollow",   x: 2520, y: 620,  icon: '♞', color: '#ff9e8a' },
  { id: 'stones',  name: 'Standing Stones',  x: 420,  y: 2050, icon: '♜', color: '#c8d8c8' },
  { id: 'springs', name: 'Ember Springs',    x: 1880, y: 1420, icon: '♨', color: '#ffb0a0' },
  { id: 'cave',    name: 'Crystal Hollow',   x: 2980, y: 980,  icon: '◇', color: '#b8e6ff' },
  { id: 'orchard', name: 'Cider Orchard',    x: 1420, y: 2150, icon: '❦', color: '#ffc4d6' },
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
  { id: 'fenn',  name: 'Fenn the Fisher',x: 2320, y: 1880, coat: '#2e6b8e', hat: '#d9b96a', role: 'chat', wander: 60 },
  { id: 'alba',  name: 'Alba',           x: 1050, y: 1700, coat: '#c45a7a', hat: '#f2e2c4', role: 'chat', wander: 100 },
  { id: 'rowan', name: 'Rowan',          x: 1980, y: 860,  coat: '#4a6b3c', hat: '#2f4a26', role: 'chat', wander: 120 },
  { id: 'sable', name: 'Sable',          x: 660,  y: 560,  coat: '#5a3c7a', hat: '#2a1e3e', role: 'chat', wander: 80 },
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

// The Alpha: a boss wolf that dens in the hollow east of Whisper Grove.
export const ALPHA_DEN = { x: 2520, y: 620 };
// Ember Falls: the river drops off a cliff in the snowy north.
export const WATERFALL = { x: 1545, y: 300, w: 150, h: 210 };

// Market stalls crowd the town plaza; crates and barrels line the harbor.
export const STALLS = [
  { x: 585, y: 1135, c: '#c0392b' }, { x: 585, y: 1245, c: '#38618c' },
  { x: 935, y: 1135, c: '#3f7d6b' }, { x: 935, y: 1245, c: '#c47b3a' },
  { x: 665, y: 1045, c: '#7a5a9e' }, { x: 855, y: 1045, c: '#b4503c' },
];
export const PROPS = [
  ...STALLS.map((s) => ({ ...s, kind: 'stall' })),
  { x: 2200, y: 1890, kind: 'barrels' }, { x: 2400, y: 2010, kind: 'crates' },
  { x: 1010, y: 1700, kind: 'hay' }, { x: 880, y: 1830, kind: 'hay' },
  { x: 480, y: 430, kind: 'stones' }, { x: 640, y: 430, kind: 'stones' },
  { x: 2740, y: 520, kind: 'crystals' }, { x: 2980, y: 540, kind: 'crystals' },
  { x: 2050, y: 1020, kind: 'stones' }, { x: 1700, y: 470, kind: 'crystals' },
];

// Lantern posts march along every road — the route is lit, day and night.
export const LANTERNS = [];
for (const road of ROADS) {
  for (let i = 0; i < road.length - 1; i++) {
    const [ax, ay] = road[i], [bx, by] = road[i + 1];
    const d = Math.hypot(bx - ax, by - ay);
    const steps = Math.floor(d / 210);
    for (let k = 1; k <= steps; k++) {
      const f = k / (steps + 1);
      const side = (k % 2 ? 1 : -1) * 34;
      const nx = -(by - ay) / (d || 1), ny = (bx - ax) / (d || 1);
      LANTERNS.push({ x: ax + (bx - ax) * f + nx * side, y: ay + (by - ay) * f + ny * side });
    }
  }
}

// Moonherbs for crafting tonics (3 herbs -> 1 tonic, press C; Q drinks it).
export const HERBS = [
  [640, 1420], [1120, 880], [430, 980], [1760, 1040], [2220, 760], [2680, 1080],
  [1180, 1600], [1980, 1980], [300, 1620], [2480, 1560], [880, 420], [1560, 2240],
].map(([x, y], i) => ({ id: i, x, y, taken: false }));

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
export const BUSHES = [];
{
  const rng = makeRng(20261224);
  for (let i = 0; i < 2400 && TREES.length < 450; i++) {
    const x = 60 + rng() * (WORLD.w - 120), y = 60 + rng() * (WORLD.h - 120);
    const grove = Math.hypot(x - 2050, y - 900) < 460;
    const forest = Math.hypot(x - 420, y - 1900) < 560 || Math.hypot(x - 2400, y - 300) < 400;
    const autumn = Math.hypot(x - 2250, y - 1150) < 480;
    if (!grove && !forest && !autumn && rng() > 0.22) continue;
    if (isWater(x, y) || mountainHeight(x, y) > 0.4) continue;
    if (LANDMARKS.some((l) => Math.hypot(x - l.x, y - l.y) < 255)) continue;
    // hue encodes species: <0.55 green, 0.55-0.8 autumn, >0.8 blossom.
    let hue = rng() * 0.55;
    if (autumn && rng() > 0.25) hue = 0.55 + rng() * 0.25;
    if (Math.hypot(x - 560, y - 420) < 520 && rng() > 0.45) hue = 0.8 + rng() * 0.2;
    TREES.push({ x, y, s: 0.68 + rng() * 0.72, hue, pine: y < 620 || rng() > 0.78 });
  }
  for (let i = 0; i < 190; i++) {
    const x = 60 + rng() * (WORLD.w - 120), y = 60 + rng() * (WORLD.h - 120);
    if (isWater(x, y)) continue;
    ROCKS.push({ x, y, s: 0.5 + rng() * 1.2, a: rng() * Math.PI });
  }
  for (let i = 0; i < 1500; i++) {
    const x = 40 + rng() * (WORLD.w - 80), y = 40 + rng() * (WORLD.h - 80);
    if (isWater(x, y) || mountainHeight(x, y) > 0.35) continue;
    FLOWERS.push({ x, y, c: ['#ffd166', '#ef7aa0', '#ffffff', '#b39ddb', '#ff9e6b'][Math.floor(rng() * 5)] });
  }
  for (let i = 0; i < 420 && BUSHES.length < 260; i++) {
    const x = 50 + rng() * (WORLD.w - 100), y = 50 + rng() * (WORLD.h - 100);
    if (isWater(x, y) || mountainHeight(x, y) > 0.4) continue;
    if (LANDMARKS.some((l) => Math.hypot(x - l.x, y - l.y) < 150)) continue;
    BUSHES.push({ x, y, s: 0.7 + rng() * 0.9, berry: rng() > 0.55 });
  }
  TREES.sort((a, b) => a.y - b.y);
  BUSHES.sort((a, b) => a.y - b.y);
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

  // ---- Biomes: the vale is many places, not one green field ---------------
  const blob = (x, y, rx, ry, color) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry));
    gr.addColorStop(0, color); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.save(); g.translate(x, y); g.scale(1, ry / rx); g.translate(-x, -y);
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rx, 0, 7); g.fill(); g.restore();
  };
  // Snowy north beneath the peaks.
  const snow = g.createLinearGradient(0, 0, 0, 620);
  snow.addColorStop(0, 'rgba(240,247,252,0.98)');
  snow.addColorStop(0.55, 'rgba(222,236,246,0.75)');
  snow.addColorStop(1, 'rgba(222,236,246,0)');
  g.fillStyle = snow; g.fillRect(0, 0, WORLD.w, 620);
  for (let i = 0; i < 500; i++) { // snow sparkle
    g.fillStyle = `rgba(255,255,255,${0.35 + rng() * 0.5})`;
    g.beginPath(); g.arc(rng() * WORLD.w, rng() * 480, 1.6 + rng() * 2.2, 0, 7); g.fill();
  }
  blob(2250, 1150, 620, 460, 'rgba(214,120,52,0.42)');   // autumn wood east
  blob(420, 1950, 640, 520, 'rgba(38,84,58,0.5)');       // deep pine forest SW
  blob(560, 420, 560, 420, 'rgba(168,140,220,0.34)');    // blossom shrine vale
  blob(980, 1850, 620, 430, 'rgba(226,178,84,0.4)');     // golden farm country
  blob(2860, 430, 520, 420, 'rgba(120,134,160,0.45)');   // rocky Starspire pass
  blob(2050, 900, 500, 400, 'rgba(66,140,84,0.42)');     // whisper grove green
  // Lavender rows south of the shrine.
  for (let r = 0; r < 7; r++) {
    g.strokeStyle = r % 2 ? 'rgba(146,112,204,0.75)' : 'rgba(120,92,180,0.75)';
    g.lineWidth = 17; g.lineCap = 'round';
    g.beginPath();
    g.moveTo(300, 700 + r * 34);
    g.quadraticCurveTo(520, 660 + r * 38, 760, 720 + r * 32);
    g.stroke();
  }
  // Pumpkin patch by the farm.
  for (let i = 0; i < 42; i++) {
    const x = 760 + rng() * 380, y = 2050 + rng() * 190;
    g.fillStyle = '#e07b2e';
    g.beginPath(); g.ellipse(x, y, 13 + rng() * 8, 10 + rng() * 6, 0, 0, 7); g.fill();
    g.strokeStyle = 'rgba(140,70,20,0.6)'; g.lineWidth = 2;
    g.beginPath(); g.ellipse(x, y, 6, 9, 0, 0, 7); g.stroke();
  }

  // Painterly meadow patches.
  for (let i = 0; i < 2600; i++) {
    const x = rng() * WORLD.w, y = rng() * WORLD.h, r = 24 + rng() * 130;
    const greens = ['rgba(90,140,70,0.16)', 'rgba(150,190,95,0.15)', 'rgba(210,200,120,0.12)', 'rgba(70,120,80,0.14)'];
    g.fillStyle = greens[Math.floor(rng() * greens.length)];
    g.beginPath(); g.ellipse(x, y, r, r * (0.45 + rng() * 0.4), rng() * 3, 0, 7); g.fill();
  }
  // Ground texture: thousands of grass strokes and dirt speckles.
  g.lineCap = 'round';
  for (let i = 0; i < 5200; i++) {
    const x = rng() * WORLD.w, y = rng() * WORLD.h;
    if (y < 430) continue; // keep the snow clean
    g.strokeStyle = rng() > 0.5 ? 'rgba(64,116,58,0.4)' : 'rgba(168,205,110,0.42)';
    g.lineWidth = 2.2;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rng() - 0.5) * 7, y - 7 - rng() * 8); g.stroke();
  }
  for (let i = 0; i < 1600; i++) {
    g.fillStyle = rng() > 0.5 ? 'rgba(122,96,62,0.28)' : 'rgba(255,246,210,0.3)';
    g.beginPath(); g.ellipse(rng() * WORLD.w, rng() * WORLD.h, 3 + rng() * 7, 2 + rng() * 4, rng() * 3, 0, 7); g.fill();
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
  // Cobblestones across the plaza.
  for (let i = 0; i < 420; i++) {
    const a = rng() * Math.PI * 2, rr = Math.sqrt(rng());
    const x = 760 + Math.cos(a) * rr * 218, y = 1180 + Math.sin(a) * rr * 160;
    g.fillStyle = rng() > 0.5 ? 'rgba(160,132,92,0.5)' : 'rgba(226,204,160,0.55)';
    g.beginPath(); g.ellipse(x, y, 9 + rng() * 8, 6 + rng() * 5, rng() * 3, 0, 7); g.fill();
  }
  // Bunting strung over the plaza for market day.
  for (const [ax, ay, bx, by] of [[600, 1010, 920, 1010], [560, 1150, 760, 1060], [760, 1060, 960, 1150]]) {
    g.strokeStyle = 'rgba(90,64,40,0.8)'; g.lineWidth = 2.4;
    g.beginPath(); g.moveTo(ax, ay);
    g.quadraticCurveTo((ax + bx) / 2, Math.max(ay, by) + 56, bx, by); g.stroke();
    const cols = ['#e4572e', '#ffd166', '#4a9e8e', '#7a5a9e', '#ef7aa0'];
    for (let i = 1; i < 12; i++) {
      const f = i / 12;
      const x = ax + (bx - ax) * f;
      const y = ay + (by - ay) * f + Math.sin(f * Math.PI) * 42;
      g.fillStyle = cols[i % cols.length];
      g.beginPath(); g.moveTo(x - 11, y); g.lineTo(x + 11, y); g.lineTo(x, y + 24); g.closePath(); g.fill();
    }
  }

  // Bridges over the river.
  for (const b of BRIDGES) {
    g.save(); g.translate(b.x, b.y); g.rotate(b.angle);
    g.fillStyle = '#8a6844'; g.fillRect(-124, -34, 248, 68);
    g.fillStyle = '#a37c50';
    for (let x = -118; x < 118; x += 24) g.fillRect(x, -30, 18, 60);
    g.fillStyle = '#6e5133'; g.fillRect(-124, -40, 248, 9); g.fillRect(-124, 31, 248, 9);
    g.restore();
  }

  // Ember Falls cliff: dark rock the river pours over (water animates live).
  {
    const { x, y, w, h } = WATERFALL;
    const cliff = g.createLinearGradient(x, y - 130, x, y + h);
    cliff.addColorStop(0, '#7c8a9c'); cliff.addColorStop(1, '#46536a');
    g.fillStyle = cliff;
    g.beginPath();
    g.moveTo(x - w, y + h); g.lineTo(x - w * 0.72, y - 120); g.lineTo(x + w * 0.72, y - 120);
    g.lineTo(x + w, y + h); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(30,40,56,0.5)'; g.lineWidth = 5;
    for (let i = -3; i <= 3; i++) {
      g.beginPath(); g.moveTo(x + i * 38, y - 116); g.lineTo(x + i * 46, y + h - 8); g.stroke();
    }
    g.fillStyle = '#f4f8fc'; // snow lip
    g.beginPath(); g.ellipse(x, y - 122, w * 0.78, 26, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(190,228,250,0.9)'; // plunge pool foam
    g.beginPath(); g.ellipse(x, y + h + 16, w * 0.95, 40, 0, 0, 7); g.fill();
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

// 24 star motes drift off the lantern route — one reward in every biome,
// so choosing a detour always pays. Gathered by walking through them.
export const MOTES = [
  [340, 1180], [820, 820], [1240, 980], [1620, 620], [2060, 620], [2520, 420],
  [3020, 1180], [2760, 1080], [2280, 1420], [1880, 1180], [1420, 1720], [1020, 1300],
  [560, 1720], [300, 2220], [760, 2280], [1240, 2280], [1760, 2220], [2380, 1600],
  [3060, 1960], [2620, 2280], [420, 320], [980, 340], [1980, 320], [3160, 700],
].map(([x, y], i) => ({ id: i, x, y, taken: false }));

// Fishing jetties and quiet shores: press F to cast, F again on the bite.
export const FISHING_SPOTS = [
  { name: 'Lantern Harbor jetty', x: 2280, y: 2010 },
  { name: 'the Sunken Ruins shore', x: 2280, y: 1560 },
  { name: 'Ember Falls pool', x: 1430, y: 560 },
  { name: 'the old river bridge', x: 1380, y: 900 },
  { name: 'Amber Farm pond bank', x: 1560, y: 1900 },
];

// 8 waystones ring the vale: light one to heal fully and mark the route.
// They are the lanternkeeper's old road-shrines, one near every landmark.
export const WAYSTONES = [
  { id: 'town',    name: 'Town Waystone',    x: 958,  y: 1168 },
  { id: 'windmill',name: 'Gale Waystone',    x: 1064, y: 668 },
  { id: 'shrine',  name: 'Moth Waystone',    x: 706,  y: 528 },
  { id: 'grove',   name: 'Grove Waystone',   x: 1952, y: 1018 },
  { id: 'harbor',  name: 'Harbor Waystone',  x: 2136, y: 2064 },
  { id: 'farm',    name: 'Amber Waystone',   x: 1128, y: 1872 },
  { id: 'stones',  name: 'Stone Waystone',   x: 528,  y: 1952 },
  { id: 'tower',   name: 'Starspire Waystone', x: 2712, y: 566 },
].map((s) => ({ ...s, lit: false }));

// Living scenery: reed beds on the banks, lily pads on the lake, farm
// fences and flower meadows — density the eye reads as a living vale.
export const REEDS = [];
export const LILIES = [];
export const MEADOWS = [];
export const FENCES = [
  [700, 1560, 1180, 1560], [700, 1560, 700, 1760], [1180, 1560, 1180, 1760],
  [820, 1880, 1240, 1880], [1240, 1880, 1240, 2060], [620, 2060, 980, 2060],
  [1980, 1760, 2180, 1760], [560, 880, 560, 1080],
];
{
  const rng = makeRng(4451);
  for (let i = 0; i < 90; i++) { // reeds hugging the lake shore
    const a = rng() * Math.PI * 2;
    const x = LAKE.x + Math.cos(a) * (LAKE.rx - 6 - rng() * 42);
    const y = LAKE.y + Math.sin(a) * (LAKE.ry - 4 - rng() * 30);
    REEDS.push({ x, y, h: 30 + rng() * 26, ph: rng() * 9 });
  }
  for (let i = 0; i < RIVER.length - 1; i++) { // reeds along the river banks
    for (let k = 0; k < 9; k++) {
      const f = rng();
      const x = RIVER[i][0] + (RIVER[i + 1][0] - RIVER[i][0]) * f + (rng() > 0.5 ? 1 : -1) * (66 + rng() * 22);
      const y = RIVER[i][1] + (RIVER[i + 1][1] - RIVER[i][1]) * f + (rng() - 0.5) * 40;
      REEDS.push({ x, y, h: 26 + rng() * 24, ph: rng() * 9 });
    }
  }
  for (let i = 0; i < 46; i++) { // lily pads with lotus buds
    const a = rng() * Math.PI * 2, r = 0.25 + rng() * 0.68;
    LILIES.push({
      x: LAKE.x + Math.cos(a) * LAKE.rx * r,
      y: LAKE.y + Math.sin(a) * LAKE.ry * r,
      s: 12 + rng() * 16, bud: rng() > 0.55,
    });
  }
  const meadowSpots = [
    [520, 1280, '#ef7aa0'], [1040, 1120, '#ffd166'], [1820, 980, '#ffffff'],
    [2260, 1300, '#b39ddb'], [900, 2050, '#ff9e6b'], [1500, 1820, '#ef7aa0'],
    [420, 1620, '#ffd166'], [2620, 1020, '#ffffff'], [1180, 760, '#b39ddb'],
    [2050, 2180, '#ffd166'],
  ];
  for (const [cx, cy, c] of meadowSpots) {
    for (let i = 0; i < 90; i++) {
      const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * 150;
      MEADOWS.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r * 0.62, c, s: 2.6 + rng() * 2.4 });
    }
  }
}
