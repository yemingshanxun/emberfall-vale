// wildlife.js — the vale is alive: deer graze the meadows, rabbits dart
// through the flowers, wild foxes watch from the treeline and bird flocks
// cross the sky. Everything wanders, startles and settles again.

import { isWater, mountainHeight } from './world.js';

const HOMES = {
  deer: [
    [980, 1380], [1760, 1080], [640, 1640], [2320, 1180],
    [1280, 1960], [2060, 760], [420, 1080],
  ],
  rabbit: [
    [860, 1400], [1080, 1240], [560, 1360], [1900, 1160], [980, 1980],
    [1480, 1680], [700, 820], [2200, 1420], [1240, 880], [420, 1760],
  ],
  fox: [
    [1980, 1040], [760, 620], [2380, 880], [1080, 2140],
  ],
};

export function createWildlife() {
  const animals = [];
  for (const [kind, homes] of Object.entries(HOMES)) {
    homes.forEach(([x, y], i) => animals.push({
      kind, x, y, homeX: x, homeY: y,
      dir: i % 2 ? -1 : 1, walk: Math.random() * 9,
      phase: Math.random() * 9, vx: 0, vy: 0, flee: 0,
    }));
  }
  return animals;
}

export function updateWildlife(state, dt, t) {
  const p = state.player;
  for (const a of state.wildlife) {
    const dx = a.x - p.x, dy = a.y - p.y;
    const dist = Math.hypot(dx, dy);
    const shy = a.kind === 'fox' ? 96 : 150;
    let tx, ty, speed;
    if (dist < shy && p.mount !== 'boat') {
      // Startled: bolt away from the lanternkeeper, then settle.
      a.flee = 1;
      tx = a.x + dx * 2.2; ty = a.y + dy * 2.2;
      speed = a.kind === 'rabbit' ? 265 : a.kind === 'deer' ? 300 : 240;
    } else {
      a.flee = Math.max(0, a.flee - dt * 0.5);
      // Graze and amble around home on a slow lissajous wander.
      tx = a.homeX + Math.sin(t * 0.16 + a.phase) * 150;
      ty = a.homeY + Math.cos(t * 0.13 + a.phase * 1.7) * 86;
      speed = a.kind === 'rabbit' ? 74 : 46;
      // Rabbits hop in bursts, then freeze and listen.
      if (a.kind === 'rabbit' && Math.sin(t * 1.4 + a.phase * 3) < 0.1) speed = 0;
    }
    const wx = tx - a.x, wy = ty - a.y;
    const wd = Math.hypot(wx, wy) || 1;
    if (wd > 14 && speed > 0) {
      const nx = a.x + wx / wd * speed * dt;
      const ny = a.y + wy / wd * speed * dt;
      if (!isWater(nx, a.y) && mountainHeight(nx, a.y) < 0.5) a.x = nx;
      if (!isWater(a.x, ny) && mountainHeight(a.x, ny) < 0.5) a.y = ny;
      a.dir = wx >= 0 ? 1 : -1;
      a.walk += dt * (a.flee > 0 ? 15 : 8);
    }
  }
}

function shadow(g, x, y, rx, ry) {
  g.fillStyle = 'rgba(30,45,30,0.26)';
  g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill();
}

export function drawDeer(g, a, t) {
  const { x, y, dir, walk } = a;
  const graze = a.flee > 0 ? 0 : Math.max(0, Math.sin(t * 0.5 + a.phase)) * 14;
  shadow(g, x, y + 18, 30, 8);
  g.strokeStyle = '#8a5a34'; g.lineWidth = 5; g.lineCap = 'round';
  for (const [lx, ph] of [[-18, 0], [-10, 1.2], [16, 2.4], [24, 3.6]]) {
    g.beginPath(); g.moveTo(x + lx * dir, y + 2);
    g.lineTo(x + (lx + Math.sin(walk * 1.7 + ph) * 7) * dir, y + 20); g.stroke();
  }
  const grad = g.createLinearGradient(x, y - 26, x, y + 8);
  grad.addColorStop(0, '#c98d54'); grad.addColorStop(1, '#9c683a');
  g.fillStyle = grad;
  g.beginPath(); g.ellipse(x, y - 10, 32, 17, 0, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,246,226,0.85)'; // dappled spots
  for (const [dx, dy] of [[-14, -16], [2, -20], [14, -12], [-4, -8]]) {
    g.beginPath(); g.arc(x + dx * dir, y + dy, 3, 0, 7); g.fill();
  }
  g.fillStyle = '#fff6e2'; // tail flash
  g.beginPath(); g.ellipse(x - 32 * dir, y - 14, 6, 9, dir * 0.5, 0, 7); g.fill();
  // Neck, head and antlers; the head dips to graze when calm.
  g.save(); g.translate(x + 28 * dir, y - 18); g.scale(dir, 1); g.rotate(graze * 0.028);
  g.fillStyle = '#b57e46';
  g.beginPath(); g.roundRect(-4, -16, 15, 26, 7); g.fill();
  g.beginPath(); g.ellipse(10, -18 + graze * 0.5, 13, 8.5, 0.35, 0, 7); g.fill();
  g.fillStyle = '#5d3d20';
  g.beginPath(); g.arc(21, -14 + graze * 0.5, 2.8, 0, 7); g.fill();
  g.fillStyle = '#2c1c10';
  g.beginPath(); g.arc(8, -21 + graze * 0.5, 2.2, 0, 7); g.fill();
  g.strokeStyle = '#e8dcc2'; g.lineWidth = 3.4;
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(2 + s * 3, -26 + graze * 0.5);
    g.quadraticCurveTo(-2 + s * 6, -42 + graze * 0.5, 4 + s * 9, -52 + graze * 0.5);
    g.moveTo(0 + s * 5, -38 + graze * 0.5); g.lineTo(10 + s * 8, -44 + graze * 0.5);
    g.stroke();
  }
  g.restore();
}

export function drawRabbit(g, a, t) {
  const { x, y, dir, walk } = a;
  const hop = Math.abs(Math.sin(walk * 2.2)) * (a.flee > 0 ? 11 : 6);
  shadow(g, x, y + 8, 14, 4.5);
  g.fillStyle = '#cfc4b8';
  g.beginPath(); g.ellipse(x, y - 6 - hop, 15, 10.5, 0, 0, 7); g.fill();
  g.fillStyle = '#e8e0d4';
  g.beginPath(); g.ellipse(x + 3 * dir, y - 3 - hop, 10, 7, 0, 0, 7); g.fill();
  g.beginPath(); g.arc(x + 13 * dir, y - 13 - hop, 8, 0, 7); g.fill();
  // Long ears, pink inside.
  for (const dx of [-3, 3]) {
    g.fillStyle = '#cfc4b8';
    g.beginPath(); g.ellipse(x + (11 + dx) * dir, y - 27 - hop, 3.6, 11, dir * 0.24, 0, 7); g.fill();
    g.fillStyle = '#f2b8c6';
    g.beginPath(); g.ellipse(x + (11 + dx) * dir, y - 26 - hop, 1.8, 8, dir * 0.24, 0, 7); g.fill();
  }
  g.fillStyle = '#ffffff'; // cotton tail
  g.beginPath(); g.arc(x - 15 * dir, y - 9 - hop, 5, 0, 7); g.fill();
  g.fillStyle = '#2c1c10';
  g.beginPath(); g.arc(x + 16 * dir, y - 15 - hop, 1.9, 0, 7); g.fill();
  g.fillStyle = '#ef7aa0';
  g.beginPath(); g.arc(x + 20 * dir, y - 11 - hop, 1.7, 0, 7); g.fill();
}

export function drawWildFox(g, a, t) {
  const { x, y, dir, walk } = a;
  shadow(g, x, y + 11, 22, 6);
  g.strokeStyle = '#a85a28'; g.lineWidth = 4.6; g.lineCap = 'round';
  for (const [lx, ph] of [[-13, 0], [-6, 1.4], [12, 2.8], [18, 4.2]]) {
    g.beginPath(); g.moveTo(x + lx * dir, y);
    g.lineTo(x + (lx + Math.sin(walk * 2 + ph) * 6) * dir, y + 13); g.stroke();
  }
  // Big brush tail with a white tip.
  const wag = Math.sin(t * 3 + a.phase) * 4;
  g.strokeStyle = '#c46a30'; g.lineWidth = 11;
  g.beginPath(); g.moveTo(x - 20 * dir, y - 10);
  g.quadraticCurveTo(x - 40 * dir, y - 4 + wag, x - 46 * dir, y + 8 + wag); g.stroke();
  g.strokeStyle = '#fff6e2'; g.lineWidth = 9;
  g.beginPath(); g.moveTo(x - 42 * dir, y + 4 + wag);
  g.lineTo(x - 47 * dir, y + 10 + wag); g.stroke();
  const grad = g.createLinearGradient(x, y - 20, x, y + 6);
  grad.addColorStop(0, '#e07f3a'); grad.addColorStop(1, '#b85c24');
  g.fillStyle = grad;
  g.beginPath(); g.ellipse(x, y - 8, 24, 12.5, 0, 0, 7); g.fill();
  g.fillStyle = '#fff6e2';
  g.beginPath(); g.ellipse(x + 6 * dir, y - 2, 13, 7, 0, 0, 7); g.fill();
  g.save(); g.translate(x + 22 * dir, y - 15); g.scale(dir, 1);
  g.fillStyle = '#d97432';
  g.beginPath(); g.ellipse(2, 0, 11, 8.5, 0, 0, 7); g.fill();
  g.beginPath(); g.moveTo(8, -3); g.lineTo(21, 1); g.lineTo(8, 5); g.closePath(); g.fill();
  g.fillStyle = '#fff6e2';
  g.beginPath(); g.moveTo(13, 0); g.lineTo(21, 1); g.lineTo(13, 4); g.closePath(); g.fill();
  for (const dx of [-5, 4]) { // tall ears, dark tips
    g.fillStyle = '#c46a30';
    g.beginPath(); g.moveTo(dx - 4, -6); g.lineTo(dx, -19); g.lineTo(dx + 5, -6); g.closePath(); g.fill();
    g.fillStyle = '#3a2c22';
    g.beginPath(); g.moveTo(dx - 2, -13); g.lineTo(dx, -19); g.lineTo(dx + 2.6, -13); g.closePath(); g.fill();
  }
  g.fillStyle = '#2c1c10';
  g.beginPath(); g.arc(6, -3, 2, 0, 7); g.fill();
  g.beginPath(); g.arc(20, 1, 2.2, 0, 7); g.fill();
  g.restore();
}

export function drawAnimal(g, a, t) {
  if (a.kind === 'deer') drawDeer(g, a, t);
  else if (a.kind === 'rabbit') drawRabbit(g, a, t);
  else drawWildFox(g, a, t);
}

// Two flocks cross the sky in V formation, wings beating.
export function drawBirds(g, view, t, night) {
  if (night > 0.72) return;
  const { w, h } = view;
  g.strokeStyle = night > 0.4 ? 'rgba(30,40,66,0.8)' : 'rgba(52,72,92,0.85)';
  g.lineWidth = 3; g.lineCap = 'round';
  for (let flock = 0; flock < 2; flock++) {
    const speed = flock ? 34 : 46;
    const span = w + 520;
    const cx = ((t * speed + flock * 760) % span) - 260;
    const cy = h * (flock ? 0.30 : 0.17) + Math.sin(t * 0.6 + flock * 2) * 26;
    for (let i = 0; i < 7; i++) {
      const side = i === 0 ? 0 : (i % 2 ? 1 : -1) * Math.ceil(i / 2);
      const bx = cx - Math.abs(side) * 34;
      const by = cy + side * 21 + Math.sin(t * 2 + i) * 3;
      const flap = Math.sin(t * 9 + i * 1.3) * 8;
      g.beginPath();
      g.moveTo(bx - 13, by - flap);
      g.quadraticCurveTo(bx - 4, by + 3, bx, by);
      g.quadraticCurveTo(bx + 4, by + 3, bx + 13, by - flap);
      g.stroke();
    }
  }
}
