// render.js — all drawing: the vale in 2.5D, its people and creatures,
// the lantern light at night, the HUD, the minimap and the parchment map.

import {
  WORLD, LANDMARKS, HOUSES, TREES, ROCKS, FLOWERS, RIVER, LAKE, BRAZIERS,
  BUSHES, LANTERNS, PROPS, WATERFALL, WAYSTONES, REEDS, LILIES, MEADOWS, FENCES,
} from './world.js';
import { CONTROLS } from './quests.js';
import { drawStarMotes, drawEmberFox, drawFishingLine } from './systems.js';
import { drawAnimal, drawBirds } from './wildlife.js';

const FONT = 'Georgia, "Times New Roman", serif';
const SANS = 'system-ui, "Segoe UI", sans-serif';

export function daylightAt(timeOfDay) {
  // 0 = midnight, 0.25 = dawn, 0.5 = noon, 0.75 = dusk.
  const sun = Math.sin((timeOfDay - 0.25) * Math.PI * 2);
  return Math.max(0, Math.min(1, sun * 1.6 + 0.35));
}

function shadow(g, x, y, rx, ry) {
  g.fillStyle = 'rgba(30,45,30,0.28)';
  g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill();
}

function glow(g, x, y, r, color = '255,190,90') {
  const grad = g.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, `rgba(${color},0.55)`);
  grad.addColorStop(0.4, `rgba(${color},0.18)`);
  grad.addColorStop(1, `rgba(${color},0)`);
  g.fillStyle = grad;
  g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
}

export function drawTree(g, tree, t) {
  const { x, y, s } = tree;
  shadow(g, x + 6 * s, y + 4, 30 * s, 10 * s);
  g.fillStyle = '#6e4a2c';
  g.fillRect(x - 4 * s, y - 34 * s, 8 * s, 36 * s);
  const sway = Math.sin(t * 0.9 + x * 0.01) * 2.2 * s;
  if (tree.pine) {
    const greens = ['#2f6b4f', '#35795a', '#3f8a64'];
    for (let i = 0; i < 3; i++) {
      const w = (44 - i * 11) * s, top = y - (46 + i * 30) * s;
      g.fillStyle = greens[i];
      g.beginPath();
      g.moveTo(x - w + sway * i * 0.4, top + 34 * s);
      g.lineTo(x + sway * (i + 1) * 0.4, top - 22 * s);
      g.lineTo(x + w + sway * i * 0.4, top + 34 * s);
      g.closePath(); g.fill();
    }
  } else {
    const blobs = [[0, -62, 34], [-26, -46, 25], [26, -46, 25], [0, -40, 28]];
    const cols = tree.hue > 0.8 ? ['#e8a7c3', '#f2bfd4', '#f7d7e4']        // blossom
      : tree.hue > 0.55 ? ['#c25e2e', '#d98a3a', '#e8b34d']                  // autumn
      : ['#2f6e3e', '#3e8a4c', '#57a75e'];                                   // green
    blobs.forEach(([dx, dy, r], i) => {
      g.fillStyle = cols[i % 3];
      g.beginPath(); g.arc(x + dx * s + sway, y + dy * s, r * s, 0, 7); g.fill();
    });
    g.fillStyle = 'rgba(255,255,220,0.20)';
    g.beginPath(); g.arc(x - 12 * s + sway, y - 72 * s, 15 * s, 0, 7); g.fill();
  }
}

function drawHouse(g, h, night, t = 0) {
  const x = h.x - h.w / 2, y = h.y - h.h / 2;
  shadow(g, h.x + 8, h.y + h.h / 2 + 6, h.w * 0.58, 14);
  g.fillStyle = h.wall;
  g.fillRect(x, y + 18, h.w, h.h - 18);
  g.fillStyle = 'rgba(120,90,60,0.35)';
  for (let i = 0; i < 4; i++) g.fillRect(x, y + 30 + i * 18, h.w, 3);
  g.fillStyle = h.roof;
  g.beginPath();
  g.moveTo(x - 14, y + 26); g.lineTo(h.x, y - 34); g.lineTo(x + h.w + 14, y + 26);
  g.closePath(); g.fill();
  g.fillStyle = 'rgba(0,0,0,0.16)';
  g.beginPath();
  g.moveTo(h.x, y - 34); g.lineTo(x + h.w + 14, y + 26); g.lineTo(h.x, y + 26);
  g.closePath(); g.fill();
  g.fillStyle = '#7a5230';
  g.fillRect(h.x - 13, y + h.h - 46, 26, 46);
  g.fillStyle = '#ffd166';
  g.beginPath(); g.arc(h.x + 7, y + h.h - 24, 3, 0, 7); g.fill();
  for (const dx of [-h.w / 4 - 12, h.w / 4 - 12]) {
    g.fillStyle = night > 0.4 ? '#ffca6a' : '#9fc6d8';
    g.fillRect(h.x + dx, y + 42, 24, 26);
    g.strokeStyle = '#7a5230'; g.lineWidth = 3; g.strokeRect(h.x + dx, y + 42, 24, 26);
    g.beginPath(); g.moveTo(h.x + dx + 12, y + 42); g.lineTo(h.x + dx + 12, y + 68); g.stroke();
  }
  // Roof tile rows.
  g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 2.4;
  for (let i = 1; i < 4; i++) {
    const fy = y - 34 + i * 15, spread = (i / 4) * (h.w / 2 + 12);
    g.beginPath(); g.moveTo(h.x - spread, fy + 8); g.lineTo(h.x + spread, fy + 8); g.stroke();
  }
  // Flower boxes under the windows.
  for (const dx of [-h.w / 4 - 12, h.w / 4 - 12]) {
    g.fillStyle = '#7a5230'; g.fillRect(h.x + dx - 3, y + 68, 30, 9);
    for (let i = 0; i < 4; i++) {
      g.fillStyle = ['#ef7aa0', '#ffd166', '#e4572e', '#ffffff'][i];
      g.beginPath(); g.arc(h.x + dx + 3 + i * 7, y + 66, 3.6, 0, 7); g.fill();
    }
  }
  g.fillStyle = '#8a8a8a';
  g.fillRect(x + h.w - 34, y - 22, 16, 34);
  // Chimney smoke curling up.
  for (let i = 0; i < 4; i++) {
    const f = ((t * 0.14 + i * 0.25 + h.x * 0.001) % 1);
    g.fillStyle = `rgba(240,244,248,${0.4 * (1 - f)})`;
    g.beginPath();
    g.arc(x + h.w - 26 + Math.sin(f * 6 + h.x) * 9 + f * 22, y - 30 - f * 74, 6 + f * 15, 0, 7);
    g.fill();
  }
  if (night > 0.3) glow(g, h.x, y + 52, 92);
}

function drawWindmill(g, x, y, t, night) {
  shadow(g, x + 10, y + 66, 62, 16);
  g.fillStyle = '#e8dcc2';
  g.beginPath(); g.moveTo(x - 42, y + 66); g.lineTo(x - 24, y - 92); g.lineTo(x + 24, y - 92); g.lineTo(x + 42, y + 66); g.closePath(); g.fill();
  g.fillStyle = '#b4503c';
  g.beginPath(); g.moveTo(x - 34, y - 88); g.lineTo(x, y - 136); g.lineTo(x + 34, y - 88); g.closePath(); g.fill();
  g.fillStyle = '#7a5230'; g.fillRect(x - 13, y + 22, 26, 44);
  g.fillStyle = night > 0.4 ? '#ffca6a' : '#9fc6d8'; g.fillRect(x - 11, y - 52, 22, 24);
  const a = t * 0.55;
  g.save(); g.translate(x, y - 78); g.rotate(a);
  for (let i = 0; i < 4; i++) {
    g.rotate(Math.PI / 2);
    g.fillStyle = '#f4ead2';
    g.beginPath(); g.moveTo(0, 0); g.lineTo(16, -18); g.lineTo(96, -30); g.lineTo(96, 2); g.closePath(); g.fill();
    g.strokeStyle = '#8a6844'; g.lineWidth = 3; g.stroke();
  }
  g.restore();
  g.fillStyle = '#6e4a2c'; g.beginPath(); g.arc(x, y - 78, 9, 0, 7); g.fill();
}

function drawShrine(g, x, y, t, night) {
  shadow(g, x, y + 44, 96, 20);
  g.fillStyle = '#cfc4e8';
  g.beginPath(); g.ellipse(x, y + 30, 104, 36, 0, 0, 7); g.fill();
  g.fillStyle = '#e6def6';
  g.beginPath(); g.ellipse(x, y + 22, 88, 30, 0, 0, 7); g.fill();
  for (const dx of [-64, -22, 22, 64]) {
    g.fillStyle = '#b8a8d8'; g.fillRect(x + dx - 8, y - 66, 16, 92);
    g.fillStyle = '#d9cdf2'; g.fillRect(x + dx - 12, y - 76, 24, 12);
  }
  g.fillStyle = '#8e7cc0';
  g.beginPath(); g.moveTo(x - 96, y - 72); g.lineTo(x, y - 128); g.lineTo(x + 96, y - 72); g.closePath(); g.fill();
  g.fillStyle = '#ffe9a8';
  g.font = '34px Georgia'; g.textAlign = 'center';
  g.fillText('☾', x, y - 96);
  // Moths circling the shrine.
  for (let i = 0; i < 9; i++) {
    const a = t * 0.8 + i * 0.7;
    const mx = x + Math.cos(a) * (52 + Math.sin(t + i) * 18);
    const my = y - 40 + Math.sin(a * 1.7) * 26;
    g.fillStyle = 'rgba(255,240,190,0.9)';
    g.beginPath(); g.ellipse(mx, my, 5, 3, a, 0, 7); g.fill();
  }
  if (night > 0.25) glow(g, x, y - 30, 190, '190,170,255');
}

function drawTower(g, x, y, t, beaconLit, night) {
  shadow(g, x + 14, y + 96, 84, 20);
  g.fillStyle = '#8d99ae';
  g.beginPath(); g.moveTo(x - 52, y + 96); g.lineTo(x - 34, y - 150); g.lineTo(x + 34, y - 150); g.lineTo(x + 52, y + 96); g.closePath(); g.fill();
  g.fillStyle = 'rgba(60,72,92,0.5)';
  for (let i = 0; i < 7; i++) g.fillRect(x - 46 + i * 2, y + 60 - i * 32, 92 - i * 4, 4);
  g.fillStyle = '#5d6b7d';
  g.fillRect(x - 52, y - 176, 104, 30);
  for (let i = 0; i < 5; i++) g.fillRect(x - 52 + i * 22, y - 196, 14, 22);
  g.fillStyle = '#3f4a5e';
  g.beginPath(); g.moveTo(x - 44, y - 196); g.lineTo(x, y - 252); g.lineTo(x + 44, y - 196); g.closePath(); g.fill();
  g.fillStyle = '#2f3a4c'; g.fillRect(x - 15, y + 44, 30, 52);
  for (const wy of [-110, -40, 24]) {
    g.fillStyle = beaconLit || night > 0.4 ? '#ffca6a' : '#aebfd2';
    g.beginPath(); g.roundRect(x - 9, y + wy, 18, 28, 8); g.fill();
  }
  // The beacon crystal.
  const pulse = 1 + Math.sin(t * 2.4) * 0.12;
  g.save(); g.translate(x, y - 272); g.scale(pulse, pulse);
  g.fillStyle = beaconLit ? '#ffd166' : '#7d8aa0';
  g.beginPath(); g.moveTo(0, -26); g.lineTo(15, 0); g.lineTo(0, 26); g.lineTo(-15, 0); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.65)';
  g.beginPath(); g.moveTo(0, -26); g.lineTo(15, 0); g.lineTo(0, 0); g.closePath(); g.fill();
  g.restore();
  if (beaconLit) {
    glow(g, x, y - 272, 260);
    g.save();
    g.globalCompositeOperation = 'lighter';
    const sweep = Math.sin(t * 0.35) * 0.7;
    const grad = g.createLinearGradient(x, y - 272, x + Math.sin(sweep) * 900, y - 272 + Math.cos(sweep) * 240);
    grad.addColorStop(0, 'rgba(255,210,110,0.34)');
    grad.addColorStop(1, 'rgba(255,210,110,0)');
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(x, y - 272);
    g.lineTo(x + Math.sin(sweep - 0.09) * 940, y - 272 + Math.cos(sweep - 0.09) * 250);
    g.lineTo(x + Math.sin(sweep + 0.09) * 940, y - 272 + Math.cos(sweep + 0.09) * 250);
    g.closePath(); g.fill();
    g.restore();
  }
}

function drawHarbor(g, x, y, t, night) {
  // Dock planks reaching into the lake.
  g.fillStyle = '#8a6844';
  g.fillRect(x - 20, y + 30, 300, 34);
  g.fillStyle = '#a37c50';
  for (let i = 0; i < 12; i++) g.fillRect(x - 14 + i * 26, y + 34, 19, 26);
  for (const dx of [0, 90, 180, 270]) {
    g.fillStyle = '#6e5133'; g.fillRect(x + dx, y + 58, 10, 30);
  }
  // Lantern posts along the dock.
  for (const dx of [10, 140, 272]) {
    g.fillStyle = '#4a3826'; g.fillRect(x + dx, y - 16, 6, 52);
    g.fillStyle = '#ffca6a';
    g.beginPath(); g.roundRect(x + dx - 6, y - 34, 18, 22, 4); g.fill();
    if (night > 0.2) glow(g, x + dx + 3, y - 23, 86);
  }
  // Moored rowboats bobbing.
  for (const [bx, by, hue] of [[x + 90, y + 112, '#b4503c'], [x + 210, y + 128, '#38618c']]) {
    const bob = Math.sin(t * 1.4 + bx) * 3;
    g.fillStyle = hue;
    g.beginPath(); g.ellipse(bx, by + bob, 44, 15, 0.12, 0, 7); g.fill();
    g.fillStyle = '#e8dcc2';
    g.beginPath(); g.ellipse(bx, by + bob - 3, 36, 10, 0.12, 0, 7); g.fill();
  }
}

function drawLandmarkStructures(g, t, state, night) {
  drawWindmill(g, 1150, 560, t, night);
  drawShrine(g, 560, 420, t, night);
  drawTower(g, 2860, 430, t, state.beaconLit, night);
  drawHarbor(g, 2240, 1960, t, night);
  // Whisper Grove: one great tree.
  drawTree(g, { x: 2050, y: 900, s: 2.5, hue: 0.4, pine: false }, t);
  g.fillStyle = '#ffd98a';
  for (let i = 0; i < 6; i++) {
    const a = t * 0.5 + i;
    g.beginPath(); g.arc(2050 + Math.cos(a) * 74, 800 + Math.sin(a * 1.3) * 40, 3.4, 0, 7); g.fill();
  }
  // Town fountain.
  shadow(g, 760, 1216, 62, 16);
  g.fillStyle = '#9fb4c4'; g.beginPath(); g.ellipse(760, 1196, 58, 26, 0, 0, 7); g.fill();
  g.fillStyle = '#5b9bc4'; g.beginPath(); g.ellipse(760, 1192, 48, 20, 0, 0, 7); g.fill();
  g.fillStyle = '#c8d6e2'; g.fillRect(754, 1146, 12, 44);
  g.strokeStyle = 'rgba(210,240,255,0.85)'; g.lineWidth = 3;
  for (let i = -2; i <= 2; i++) {
    g.beginPath();
    g.moveTo(760, 1144);
    g.quadraticCurveTo(760 + i * 17, 1126 + Math.sin(t * 5 + i) * 3, 760 + i * 24, 1188);
    g.stroke();
  }
  // Braziers at the shrine.
  for (const b of BRAZIERS) {
    shadow(g, b.x, b.y + 16, 26, 8);
    g.fillStyle = '#5a4a6e';
    g.beginPath(); g.moveTo(b.x - 20, b.y); g.lineTo(b.x + 20, b.y); g.lineTo(b.x + 10, b.y + 18); g.lineTo(b.x - 10, b.y + 18); g.closePath(); g.fill();
    g.fillRect(b.x - 4, b.y + 16, 8, 16);
    if (b.lit) {
      const f = 1 + Math.sin(t * 9 + b.x) * 0.16;
      g.fillStyle = '#ff9e3c';
      g.beginPath(); g.ellipse(b.x, b.y - 14 * f, 13, 22 * f, 0, 0, 7); g.fill();
      g.fillStyle = '#ffd166';
      g.beginPath(); g.ellipse(b.x, b.y - 9 * f, 7, 13 * f, 0, 0, 7); g.fill();
      glow(g, b.x, b.y - 12, 104);
    }
  }
}

function drawPerson(g, x, y, coat, hat, dir, walk, t, isPlayer) {
  const bob = Math.abs(Math.sin(walk)) * 3.4;
  const swing = Math.sin(walk) * 7;
  shadow(g, x, y + 16, 17, 6);
  // Legs and boots.
  g.strokeStyle = '#4a3a30'; g.lineWidth = 6; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x - 5, y + 2 - bob); g.lineTo(x - 5 + swing, y + 15); g.stroke();
  g.beginPath(); g.moveTo(x + 5, y + 2 - bob); g.lineTo(x + 5 - swing, y + 15); g.stroke();
  // Cloak / coat.
  g.fillStyle = coat;
  g.beginPath();
  g.moveTo(x - 14, y + 8 - bob);
  g.quadraticCurveTo(x - 16, y - 26 - bob, x, y - 30 - bob);
  g.quadraticCurveTo(x + 16, y - 26 - bob, x + 14, y + 8 - bob);
  g.quadraticCurveTo(x, y + 14 - bob, x - 14, y + 8 - bob);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,0.16)';
  g.beginPath(); g.ellipse(x - 6, y - 16 - bob, 5, 12, 0.3, 0, 7); g.fill();
  // Scarf.
  g.fillStyle = isPlayer ? '#ffb84d' : '#e8dcc2';
  g.beginPath(); g.ellipse(x, y - 27 - bob, 11, 5, 0, 0, 7); g.fill();
  const scarfWave = Math.sin(t * 6 + walk) * 4;
  g.beginPath();
  g.moveTo(x - dir * 8, y - 26 - bob);
  g.quadraticCurveTo(x - dir * 24, y - 20 - bob + scarfWave, x - dir * 30, y - 8 - bob + scarfWave);
  g.lineTo(x - dir * 20, y - 4 - bob);
  g.quadraticCurveTo(x - dir * 14, y - 14 - bob, x - dir * 6, y - 20 - bob);
  g.fill();
  // Head and hat / hood.
  g.fillStyle = '#f2c49b';
  g.beginPath(); g.arc(x, y - 38 - bob, 11, 0, 7); g.fill();
  g.fillStyle = '#3a2c22';
  g.beginPath(); g.arc(x + dir * 4, y - 37 - bob, 1.8, 0, 7); g.fill();
  g.fillStyle = hat;
  g.beginPath(); g.arc(x, y - 42 - bob, 12.5, Math.PI * 0.95, Math.PI * 2.05); g.fill();
  g.beginPath(); g.ellipse(x, y - 42 - bob, 16, 4.5, 0, 0, 7); g.fill();
  if (isPlayer) {
    g.fillStyle = '#ffd166';
    g.beginPath(); g.arc(x, y - 54 - bob, 3.4, 0, 7); g.fill();
  }
}

function drawHorse(g, horse, t, ridden) {
  const { x, y, dir, walk } = horse;
  const gallop = Math.sin(walk * 1.6);
  shadow(g, x, y + 26, 46, 11);
  g.strokeStyle = '#6e4a2c'; g.lineWidth = 7; g.lineCap = 'round';
  for (const [lx, phase] of [[-26, 0], [-16, 0.6], [22, Math.PI], [32, Math.PI + 0.6]]) {
    const lift = Math.max(0, Math.sin(walk * 1.6 + phase)) * (ridden ? 12 : 2);
    g.beginPath();
    g.moveTo(x + lx * dir, y + 8);
    g.lineTo(x + (lx + Math.sin(walk * 1.6 + phase) * 9) * dir, y + 30 - lift);
    g.stroke();
  }
  // Tail and mane.
  g.strokeStyle = '#4a2f1c'; g.lineWidth = 8;
  g.beginPath();
  g.moveTo(x - 42 * dir, y - 14);
  g.quadraticCurveTo(x - 58 * dir, y + 2 + gallop * 3, x - 52 * dir, y + 24);
  g.stroke();
  // Body.
  const bodyGrad = g.createLinearGradient(x, y - 30, x, y + 16);
  bodyGrad.addColorStop(0, '#a9713f'); bodyGrad.addColorStop(1, '#7d5028');
  g.fillStyle = bodyGrad;
  g.beginPath(); g.ellipse(x, y - 8, 46, 23, 0, 0, 7); g.fill();
  // Neck and head.
  g.save(); g.translate(x + 38 * dir, y - 20); g.scale(dir, 1); g.rotate(-0.5 + gallop * 0.03);
  g.fillStyle = '#96622f';
  g.beginPath(); g.roundRect(-6, -14, 44, 24, 11); g.fill();
  g.beginPath(); g.roundRect(26, -8, 34, 17, 8); g.fill();
  g.fillStyle = '#4a2f1c';
  g.beginPath(); g.moveTo(-4, -14); g.lineTo(4, -30); g.lineTo(12, -13); g.closePath(); g.fill();
  g.fillRect(-8, -16, 30, 8);
  g.fillStyle = '#2c1c10'; g.beginPath(); g.arc(34, -2, 2.6, 0, 7); g.fill();
  g.beginPath(); g.arc(56, 3, 2.2, 0, 7); g.fill();
  g.restore();
  // Saddle blanket.
  g.fillStyle = '#8e3b46';
  g.beginPath(); g.roundRect(x - 20, y - 30, 40, 20, 5); g.fill();
  g.fillStyle = '#ffd98a'; g.fillRect(x - 20, y - 14, 40, 4);
  g.fillStyle = '#6e4a2c';
  g.beginPath(); g.roundRect(x - 13, y - 36, 26, 12, 5); g.fill();
}

function drawBoat(g, boat, t, aboard) {
  const { x, y, dir } = boat;
  const bob = Math.sin(t * 1.7 + x * 0.01) * 2.6;
  g.strokeStyle = 'rgba(220,245,255,0.5)'; g.lineWidth = 3;
  for (const r of [52, 74]) {
    g.beginPath(); g.ellipse(x, y + 16, r + Math.sin(t * 2 + r) * 5, r * 0.3, 0, 0, 7); g.stroke();
  }
  g.save(); g.translate(x, y + bob); g.scale(dir, 1);
  g.fillStyle = '#7d5028';
  g.beginPath();
  g.moveTo(-52, -6); g.quadraticCurveTo(0, 26, 58, -10); g.lineTo(44, -20); g.lineTo(-40, -20);
  g.closePath(); g.fill();
  g.fillStyle = '#96622f'; g.fillRect(-44, -24, 92, 8);
  g.fillStyle = '#5d3d20'; g.fillRect(-3, -86, 6, 64);
  // Sail with a lantern emblem.
  const billow = Math.sin(t * 2.2) * 5;
  g.fillStyle = '#f7efdb';
  g.beginPath();
  g.moveTo(4, -84);
  g.quadraticCurveTo(38 + billow, -58, 6, -26);
  g.closePath(); g.fill();
  g.strokeStyle = 'rgba(150,120,80,0.6)'; g.lineWidth = 2; g.stroke();
  g.fillStyle = '#ffb84d';
  g.beginPath(); g.arc(17 + billow * 0.4, -54, 7, 0, 7); g.fill();
  g.fillStyle = '#8e3b46';
  g.beginPath(); g.moveTo(0, -86); g.lineTo(26, -80 + Math.sin(t * 6) * 2); g.lineTo(0, -74); g.closePath(); g.fill();
  // Stern lantern.
  g.fillStyle = '#ffca6a';
  g.beginPath(); g.roundRect(-50, -40, 13, 16, 3); g.fill();
  g.restore();
  if (aboard) glow(g, x - 44 * dir, y - 32 + bob, 90);
}

function drawWolf(g, wolf, t) {
  const { dir, walk, hp } = wolf;
  const s = wolf.alpha ? 1.65 : 1;
  const x = wolf.x, y = wolf.y;
  g.save();
  g.translate(x, y); g.scale(s, s); g.translate(-x, -y);
  if (wolf.flash > 0) { /* hit flash handled by pale coat below */ }
  shadow(g, x, y + 14, 30, 8);
  g.strokeStyle = '#4c5563'; g.lineWidth = 6; g.lineCap = 'round';
  for (const [lx, ph] of [[-16, 0], [-8, 1], [14, 2], [22, 3]]) {
    g.beginPath(); g.moveTo(x + lx * dir, y + 2);
    g.lineTo(x + (lx + Math.sin(walk * 2 + ph) * 7) * dir, y + 16); g.stroke();
  }
  g.strokeStyle = '#3d4450'; g.lineWidth = 7;
  g.beginPath(); g.moveTo(x - 28 * dir, y - 10);
  g.quadraticCurveTo(x - 44 * dir, y - 2, x - 40 * dir, y + 12); g.stroke();
  const grad = g.createLinearGradient(x, y - 24, x, y + 8);
  if (wolf.flash > 0) { grad.addColorStop(0, '#cbb8e8'); grad.addColorStop(1, '#8a76b8'); }
  else if (wolf.alpha) { grad.addColorStop(0, '#4c4258'); grad.addColorStop(1, '#2c2638'); }
  else { grad.addColorStop(0, '#7c8798'); grad.addColorStop(1, '#525c6a'); }
  g.fillStyle = grad;
  g.beginPath(); g.ellipse(x, y - 8, 32, 16, 0, 0, 7); g.fill();
  g.save(); g.translate(x + 28 * dir, y - 16); g.scale(dir, 1);
  g.fillStyle = '#6b7686';
  g.beginPath(); g.ellipse(4, 0, 15, 11, 0, 0, 7); g.fill();
  g.beginPath(); g.moveTo(12, -3); g.lineTo(30, 2); g.lineTo(12, 7); g.closePath(); g.fill();
  g.fillStyle = '#454e5c';
  g.beginPath(); g.moveTo(-4, -9); g.lineTo(0, -20); g.lineTo(7, -9); g.closePath(); g.fill();
  g.fillStyle = '#ffb84d'; g.beginPath(); g.arc(9, -3, 2.4, 0, 7); g.fill();
  g.fillStyle = '#222'; g.beginPath(); g.arc(29, 2, 2.4, 0, 7); g.fill();
  g.restore();
  // Telegraph: a wolf about to lunge crouches and flashes its eyes.
  if (wolf.state === 'windup') {
    g.fillStyle = '#ff5340';
    g.beginPath(); g.arc(x + 36 * dir, y - 20, 4.6, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,83,64,0.85)'; g.lineWidth = 3;
    g.beginPath(); g.ellipse(x, y + 14, 44, 12, 0, 0, 7); g.stroke();
    g.font = 'bold 24px Georgia'; g.textAlign = 'center'; g.fillStyle = '#ff5340';
    g.fillText('!', x, y - 48 + Math.sin(t * 14) * 2);
  }
  const maxHp = wolf.maxHp || 3;
  if (hp < maxHp) {
    const bw = wolf.alpha ? 84 : 44;
    g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(x - bw / 2, y - 46, bw, 7);
    g.fillStyle = wolf.alpha ? '#ff5340' : '#e4572e';
    g.fillRect(x - bw / 2 + 1, y - 45, (bw - 2) * Math.max(0, hp / maxHp), 5);
  }
  if (wolf.alpha) {
    g.font = '700 15px ' + SANS; g.textAlign = 'center';
    g.fillStyle = 'rgba(20,16,30,0.62)';
    const tw = g.measureText('☠ THE ALPHA').width + 18;
    g.beginPath(); g.roundRect(x - tw / 2, y - 74, tw, 23, 11); g.fill();
    g.fillStyle = '#ffb0a0';
    g.fillText('☠ THE ALPHA', x, y - 58);
  }
  g.restore();
}

function drawProp(g, p, t, night) {
  const { x, y } = p;
  if (p.kind === 'stall') {
    shadow(g, x, y + 34, 56, 12);
    g.fillStyle = '#8a6844'; g.fillRect(x - 46, y + 2, 92, 30);
    g.fillStyle = '#a37c50'; g.fillRect(x - 46, y - 4, 92, 10);
    // Goods: fruit, bread, pots.
    const goods = ['#e4572e', '#ffd166', '#7fb069', '#ef7aa0', '#c47b3a'];
    for (let i = 0; i < 7; i++) {
      g.fillStyle = goods[i % goods.length];
      g.beginPath(); g.arc(x - 36 + i * 12, y - 8 - (i % 2) * 5, 6.4, 0, 7); g.fill();
    }
    g.strokeStyle = '#6e4a2c'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(x - 48, y + 30); g.lineTo(x - 48, y - 44); g.stroke();
    g.beginPath(); g.moveTo(x + 48, y + 30); g.lineTo(x + 48, y - 44); g.stroke();
    // Striped awning.
    for (let i = 0; i < 6; i++) {
      g.fillStyle = i % 2 ? '#fff6e0' : p.c;
      g.beginPath();
      g.moveTo(x - 58 + i * 19.4, y - 40);
      g.lineTo(x - 58 + (i + 1) * 19.4, y - 40);
      g.lineTo(x - 50 + (i + 1) * 19.4, y - 66);
      g.lineTo(x - 50 + i * 19.4, y - 66);
      g.closePath(); g.fill();
    }
    g.fillStyle = '#ffca6a';
    g.beginPath(); g.roundRect(x - 7, y - 34, 14, 17, 3); g.fill();
    if (night > 0.15) glow(g, x, y - 24, 96);
  } else if (p.kind === 'barrels') {
    for (const [dx, dy] of [[0, 0], [30, 8], [14, -16]]) {
      shadow(g, x + dx, y + dy + 20, 18, 6);
      g.fillStyle = '#96622f';
      g.beginPath(); g.ellipse(x + dx, y + dy, 16, 20, 0, 0, 7); g.fill();
      g.strokeStyle = '#5d3d20'; g.lineWidth = 3;
      g.beginPath(); g.ellipse(x + dx, y + dy - 8, 15, 5, 0, 0, 7); g.stroke();
      g.beginPath(); g.ellipse(x + dx, y + dy + 9, 15, 5, 0, 0, 7); g.stroke();
    }
  } else if (p.kind === 'crates') {
    for (const [dx, dy, s] of [[0, 0, 34], [36, 6, 28], [16, -28, 30]]) {
      shadow(g, x + dx, y + dy + s / 2, s * 0.6, 7);
      g.fillStyle = '#b08a56'; g.fillRect(x + dx - s / 2, y + dy - s / 2, s, s);
      g.strokeStyle = '#7a5a34'; g.lineWidth = 3; g.strokeRect(x + dx - s / 2, y + dy - s / 2, s, s);
      g.beginPath();
      g.moveTo(x + dx - s / 2, y + dy - s / 2); g.lineTo(x + dx + s / 2, y + dy + s / 2);
      g.moveTo(x + dx + s / 2, y + dy - s / 2); g.lineTo(x + dx - s / 2, y + dy + s / 2);
      g.stroke();
    }
  } else if (p.kind === 'hay') {
    shadow(g, x, y + 20, 40, 10);
    g.fillStyle = '#e3c26a';
    g.beginPath(); g.ellipse(x, y, 38, 24, 0, 0, 7); g.fill();
    g.strokeStyle = 'rgba(160,120,40,0.65)'; g.lineWidth = 3;
    for (const r of [12, 22, 32]) { g.beginPath(); g.ellipse(x, y, r, r * 0.62, 0, 0, 7); g.stroke(); }
  } else if (p.kind === 'stones') {
    for (const [dx, hh] of [[-26, 62], [0, 84], [26, 56]]) {
      shadow(g, x + dx, y + 8, 18, 6);
      g.fillStyle = '#9aa7b8';
      g.beginPath();
      g.moveTo(x + dx - 13, y + 6); g.lineTo(x + dx - 9, y - hh); g.lineTo(x + dx + 9, y - hh - 8);
      g.lineTo(x + dx + 13, y + 6); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.3)';
      g.fillRect(x + dx - 9, y - hh, 7, hh);
    }
    if (night > 0.3) glow(g, x, y - 40, 110, '170,200,255');
  } else if (p.kind === 'crystals') {
    shadow(g, x, y + 10, 34, 8);
    for (const [dx, hh, lean] of [[-20, 52, -0.24], [0, 78, 0], [20, 46, 0.26]]) {
      g.save(); g.translate(x + dx, y + 6); g.rotate(lean);
      const grad = g.createLinearGradient(0, -hh, 0, 0);
      grad.addColorStop(0, '#bfe9ff'); grad.addColorStop(1, '#5b8fd6');
      g.fillStyle = grad;
      g.beginPath(); g.moveTo(-11, 0); g.lineTo(0, -hh); g.lineTo(11, 0); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.55)';
      g.beginPath(); g.moveTo(0, -hh); g.lineTo(11, 0); g.lineTo(0, 0); g.closePath(); g.fill();
      g.restore();
    }
    glow(g, x, y - 34, 86, '140,200,255');
  }
}

function drawLanternPost(g, l, t, night) {
  shadow(g, l.x, l.y + 4, 12, 4);
  g.fillStyle = '#4a3826'; g.fillRect(l.x - 3, l.y - 52, 6, 54);
  g.fillRect(l.x - 12, l.y - 56, 24, 5);
  const flicker = 0.9 + Math.sin(t * 7 + l.x) * 0.1;
  g.fillStyle = '#ffca6a';
  g.beginPath(); g.roundRect(l.x - 8, l.y - 52, 16, 20, 3); g.fill();
  g.strokeStyle = '#4a3826'; g.lineWidth = 2; g.strokeRect(l.x - 8, l.y - 52, 16, 20);
  g.fillStyle = '#fff3c4';
  g.beginPath(); g.arc(l.x, l.y - 42, 4.4 * flicker, 0, 7); g.fill();
  if (night > 0.12) glow(g, l.x, l.y - 42, (64 + night * 70) * flicker);
}

function drawWaterfall(g, t) {
  const { x, y, w, h } = WATERFALL;
  const grad = g.createLinearGradient(x, y - 120, x, y + h);
  grad.addColorStop(0, 'rgba(190,232,255,0.95)');
  grad.addColorStop(1, 'rgba(120,195,240,0.9)');
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(x - w * 0.34, y - 118); g.lineTo(x + w * 0.34, y - 118);
  g.lineTo(x + w * 0.46, y + h); g.lineTo(x - w * 0.46, y + h);
  g.closePath(); g.fill();
  // Falling streaks.
  g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 4; g.lineCap = 'round';
  for (let i = 0; i < 11; i++) {
    const sx = x - w * 0.36 + i * w * 0.072;
    const f = ((t * 0.85 + i * 0.37) % 1);
    const sy = y - 112 + f * (h + 96);
    g.globalAlpha = 0.25 + f * 0.6;
    g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 3, sy + 44); g.stroke();
  }
  g.globalAlpha = 1;
  // Mist at the base.
  for (let i = 0; i < 7; i++) {
    const f = ((t * 0.3 + i * 0.16) % 1);
    g.fillStyle = `rgba(235,248,255,${0.34 * (1 - f)})`;
    g.beginPath();
    g.ellipse(x + Math.sin(i * 2.4) * w * 0.4, y + h + 6 - f * 44, 30 + f * 46, 15 + f * 20, 0, 0, 7);
    g.fill();
  }
  // Rainbow in the spray when the sun is up.
  g.save(); g.globalAlpha = 0.4; g.lineWidth = 7;
  ['#ff8a7a', '#ffd166', '#8ad68a', '#7ab8e8'].forEach((c, i) => {
    g.strokeStyle = c;
    g.beginPath(); g.arc(x, y + h + 22, 118 - i * 9, Math.PI * 1.08, Math.PI * 1.72); g.stroke();
  });
  g.restore();
}

// The horizon: distant peaks, the Starspire silhouette and a turning
// windmill on a sky band that parallaxes against the camera, so every
// view frames the distance and landmarks pull you forward.
export function drawHorizonSkyline(g, view, state, t) {
  const { camX, w } = view;
  const night = 1 - daylightAt(state.timeOfDay);
  const H = 118;
  const sky = g.createLinearGradient(0, 0, 0, H);
  const dusk = Math.max(0, 1 - Math.abs(state.timeOfDay - 0.75) * 6)
    + Math.max(0, 1 - Math.abs(state.timeOfDay - 0.27) * 6);
  sky.addColorStop(0, night > 0.6 ? 'rgba(16,26,64,0.96)' : dusk > 0.4 ? 'rgba(120,90,160,0.92)' : 'rgba(120,190,235,0.92)');
  sky.addColorStop(0.75, night > 0.6 ? 'rgba(40,54,104,0.9)' : dusk > 0.4 ? 'rgba(255,150,100,0.88)' : 'rgba(190,228,250,0.88)');
  sky.addColorStop(1, 'rgba(255,220,170,0)');
  g.fillStyle = sky;
  g.fillRect(0, 0, w, H);
  // Sun or moon riding the sky band.
  const sunX = w * (0.12 + state.timeOfDay * 0.76);
  if (night < 0.75) glow(g, sunX, 44, 130, '255,190,100');
  g.fillStyle = night > 0.6 ? '#f4f0dc' : '#fff3c4';
  g.beginPath(); g.arc(sunX, 44, night > 0.6 ? 17 : 22, 0, 7); g.fill();
  // Two parallax ridges.
  for (const [par, base, amp, col] of [
    [0.06, 104, 46, night > 0.6 ? 'rgba(52,66,110,0.85)' : 'rgba(110,140,175,0.75)'],
    [0.14, 118, 58, night > 0.6 ? 'rgba(30,42,78,0.95)' : 'rgba(74,104,128,0.9)'],
  ]) {
    g.fillStyle = col;
    g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= w; x += 26) {
      const wx = x + camX * par;
      const y = base - amp * (0.45 + 0.55 * Math.abs(Math.sin(wx * 0.006 + par * 40))
        * Math.abs(Math.sin(wx * 0.0017 + 2)));
      g.lineTo(x, y);
    }
    g.lineTo(w, H); g.closePath(); g.fill();
    // Snow caps on the far ridge.
    if (par < 0.1) {
      g.fillStyle = night > 0.6 ? 'rgba(220,232,250,0.8)' : 'rgba(255,255,255,0.9)';
      for (let x = 30; x < w; x += 190) {
        const wx = x + camX * par;
        const y = base - amp * (0.45 + 0.55 * Math.abs(Math.sin(wx * 0.006 + par * 40))
          * Math.abs(Math.sin(wx * 0.0017 + 2)));
        g.beginPath(); g.moveTo(x - 13, y + 13); g.lineTo(x, y - 2); g.lineTo(x + 13, y + 13);
        g.lineTo(x + 4, y + 8); g.lineTo(x, y + 14); g.lineTo(x - 4, y + 8); g.closePath(); g.fill();
      }
    }
  }
  // The Starspire beacon and Gale Windmill silhouettes, placed by bearing:
  // they slide along the horizon as you cross the vale.
  const bearing = (lx) => w / 2 + (lx - (camX + w / 2)) * 0.16;
  const towerX = bearing(2860);
  if (towerX > -60 && towerX < w + 60) {
    g.fillStyle = night > 0.6 ? 'rgba(24,34,68,0.98)' : 'rgba(58,82,108,0.95)';
    g.beginPath();
    g.moveTo(towerX - 15, H); g.lineTo(towerX - 8, 38); g.lineTo(towerX + 8, 38);
    g.lineTo(towerX + 15, H); g.closePath(); g.fill();
    g.fillRect(towerX - 12, 26, 24, 14);
    const lit = state.beaconLit || night > 0.4;
    if (lit) glow(g, towerX, 30, 66, '255,190,90');
    g.fillStyle = lit ? '#ffd166' : '#cfe0ee';
    g.beginPath(); g.arc(towerX, 30, 6, 0, 7); g.fill();
    if (state.beaconLit) { // sweeping beam
      const a = Math.sin(t * 0.7) * 0.9;
      g.save(); g.globalAlpha = 0.3; g.fillStyle = '#ffe9a8';
      g.beginPath(); g.moveTo(towerX, 30);
      g.lineTo(towerX + Math.sin(a) * 420, 30 + Math.cos(a) * 60 - 26);
      g.lineTo(towerX + Math.sin(a) * 420, 30 + Math.cos(a) * 60 + 26);
      g.closePath(); g.fill(); g.restore();
    }
  }
  const millX = bearing(1150);
  if (millX > -60 && millX < w + 60) {
    g.fillStyle = night > 0.6 ? 'rgba(24,34,68,0.95)' : 'rgba(66,92,116,0.92)';
    g.beginPath();
    g.moveTo(millX - 12, H); g.lineTo(millX - 6, 58); g.lineTo(millX + 6, 58);
    g.lineTo(millX + 12, H); g.closePath(); g.fill();
    g.save(); g.translate(millX, 52); g.rotate(t * 0.55);
    g.fillRect(-3, -34, 6, 68); g.fillRect(-34, -3, 68, 6);
    g.restore();
  }
  // Drifting clouds.
  g.fillStyle = night > 0.6 ? 'rgba(200,214,245,0.16)' : 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 331 + t * (7 + i * 2) - camX * 0.03) % (w + 320) + w + 320) % (w + 320) - 160;
    const cy = 22 + (i * 29) % 52;
    g.beginPath();
    g.ellipse(cx, cy, 54, 13, 0, 0, 7);
    g.ellipse(cx + 34, cy + 5, 38, 10, 0, 0, 7);
    g.ellipse(cx - 36, cy + 6, 34, 9, 0, 0, 7);
    g.fill();
  }
}

// A waystone: a carved road-shrine. Unlit it sleeps grey; lit, its
// crystal burns gold and throws a light pillar into the sky.
function drawWaystone(g, w, t, night) {
  shadow(g, w.x, w.y + 14, 30, 9);
  g.fillStyle = '#8d99ae';
  g.beginPath(); g.ellipse(w.x, w.y + 8, 34, 12, 0, 0, 7); g.fill();
  g.fillStyle = '#a8b4c4';
  g.beginPath(); g.ellipse(w.x, w.y + 4, 26, 9, 0, 0, 7); g.fill();
  const grad = g.createLinearGradient(w.x, w.y - 96, w.x, w.y);
  grad.addColorStop(0, w.lit ? '#c4b49a' : '#93a0ae');
  grad.addColorStop(1, w.lit ? '#8a7a5e' : '#5d6b7d');
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(w.x - 17, w.y + 6); g.lineTo(w.x - 12, w.y - 84);
  g.lineTo(w.x, w.y - 100); g.lineTo(w.x + 12, w.y - 84);
  g.lineTo(w.x + 17, w.y + 6); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(40,50,66,0.45)'; g.lineWidth = 2.4;
  g.beginPath(); g.moveTo(w.x - 13, w.y - 40); g.lineTo(w.x + 13, w.y - 40); g.stroke();
  g.beginPath(); g.moveTo(w.x - 15, w.y - 12); g.lineTo(w.x + 15, w.y - 12); g.stroke();
  // Carved rune circle.
  g.strokeStyle = w.lit ? 'rgba(255,209,102,0.95)' : 'rgba(220,232,245,0.5)';
  g.lineWidth = 3;
  g.beginPath(); g.arc(w.x, w.y - 58, 11, 0, 7); g.stroke();
  g.font = '15px Georgia'; g.textAlign = 'center';
  g.fillStyle = w.lit ? '#ffd166' : 'rgba(220,232,245,0.65)';
  g.fillText('✦', w.x, w.y - 53);
  // The crystal.
  const bob = Math.sin(t * 2.2 + w.x * 0.01) * 3;
  const cy = w.y - 118 + bob;
  if (w.lit) {
    glow(g, w.x, cy, 120 + night * 70);
    // Light pillar so a lit waystone reads from across the vale.
    const pillar = g.createLinearGradient(w.x, cy - 240, w.x, cy);
    pillar.addColorStop(0, 'rgba(255,210,110,0)');
    pillar.addColorStop(1, `rgba(255,210,110,${0.5 + night * 0.34})`);
    g.fillStyle = pillar;
    g.beginPath();
    g.moveTo(w.x - 9, cy); g.lineTo(w.x - 27, cy - 260);
    g.lineTo(w.x + 27, cy - 260); g.lineTo(w.x + 9, cy);
    g.closePath(); g.fill();
    for (let i = 0; i < 5; i++) { // rising motes
      const f = (t * 0.24 + i * 0.21 + w.x * 0.001) % 1;
      g.globalAlpha = 0.85 * (1 - f);
      g.fillStyle = '#ffe9a8';
      g.beginPath();
      g.arc(w.x + Math.sin(f * 7 + i * 2) * 13, cy - f * 120, 3.2, 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
  }
  g.save(); g.translate(w.x, cy); g.rotate(Math.sin(t * 1.6 + w.x) * 0.16);
  g.fillStyle = w.lit ? '#ffd166' : '#7d8aa0';
  g.beginPath(); g.moveTo(0, -19); g.lineTo(11, 0); g.lineTo(0, 19); g.lineTo(-11, 0); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.65)';
  g.beginPath(); g.moveTo(0, -19); g.lineTo(11, 0); g.lineTo(0, 0); g.closePath(); g.fill();
  g.restore();
  if (w.lit) {
    g.font = '700 14px ' + SANS; g.textAlign = 'center';
    g.fillStyle = 'rgba(20,28,36,0.55)';
    const tw = g.measureText(w.name).width + 16;
    g.beginPath(); g.roundRect(w.x - tw / 2, w.y + 18, tw, 21, 10); g.fill();
    g.fillStyle = '#ffe9c4';
    g.fillText(w.name, w.x, w.y + 33);
  }
}

export function drawScene(g, view, state, terrain, t) {
  const { camX, camY, w, h } = view;
  const night = 1 - daylightAt(state.timeOfDay);
  g.save();
  g.filter = 'saturate(1.28) contrast(1.06)';
  g.drawImage(terrain, camX, camY, w, h, 0, 0, w, h);
  g.restore();
  drawHorizonSkyline(g, view, state, t);
  g.save();
  g.translate(-camX, -camY);

  // Animated water sparkles.
  g.fillStyle = 'rgba(225,248,255,0.75)';
  for (let i = 0; i < RIVER.length - 1; i++) {
    for (let k = 0; k < 7; k++) {
      const f = ((k / 7) + t * 0.03 + i * 0.13) % 1;
      const x = RIVER[i][0] + (RIVER[i + 1][0] - RIVER[i][0]) * f + Math.sin(t * 2 + k * 3) * 26;
      const y = RIVER[i][1] + (RIVER[i + 1][1] - RIVER[i][1]) * f;
      if (x < camX - 40 || x > camX + w + 40 || y < camY - 40 || y > camY + h + 40) continue;
      g.beginPath(); g.ellipse(x, y, 13, 3, 0.2, 0, 7); g.fill();
    }
  }
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4, r = 90 + (i * 37) % 380;
    const x = LAKE.x + Math.cos(a) * r, y = LAKE.y + Math.sin(a) * r * 0.68;
    if (x < camX - 40 || x > camX + w + 40 || y < camY - 40 || y > camY + h + 40) continue;
    g.globalAlpha = 0.35 + 0.3 * Math.sin(t * 2.4 + i * 1.7);
    g.beginPath(); g.ellipse(x, y, 16, 3.4, 0, 0, 7); g.fill();
  }
  g.globalAlpha = 1;

  // Flower meadows: dense drifts of colour off the roads.
  for (const m of MEADOWS) {
    if (m.x < camX - 20 || m.x > camX + w + 20 || m.y < camY - 20 || m.y > camY + h + 20) continue;
    g.fillStyle = m.c;
    g.beginPath(); g.arc(m.x, m.y, m.s, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,246,216,0.9)';
    g.beginPath(); g.arc(m.x, m.y, m.s * 0.42, 0, 7); g.fill();
  }
  // Lily pads and lotus buds on the lake.
  for (const l of LILIES) {
    if (l.x < camX - 60 || l.x > camX + w + 60 || l.y < camY - 60 || l.y > camY + h + 60) continue;
    const bob = Math.sin(t * 1.6 + l.x * 0.02) * 1.6;
    g.fillStyle = '#3f8a5c';
    g.beginPath(); g.ellipse(l.x, l.y + bob, l.s, l.s * 0.62, 0.3, 0.5, 6.4); g.fill();
    g.fillStyle = '#57a75e';
    g.beginPath(); g.ellipse(l.x - l.s * 0.2, l.y + bob - 2, l.s * 0.66, l.s * 0.4, 0.3, 0.5, 6.4); g.fill();
    if (l.bud) {
      g.fillStyle = '#f2a7c3';
      g.beginPath(); g.ellipse(l.x, l.y + bob - 7, 5.4, 8, 0, 0, 7); g.fill();
      g.fillStyle = '#ffd166';
      g.beginPath(); g.arc(l.x, l.y + bob - 5, 2.4, 0, 7); g.fill();
    }
  }
  // Farm fences: posts and two rails.
  g.lineCap = 'round';
  for (const [ax, ay, bx, by] of FENCES) {
    if (Math.max(ax, bx) < camX - 60 || Math.min(ax, bx) > camX + w + 60
      || Math.max(ay, by) < camY - 60 || Math.min(ay, by) > camY + h + 60) continue;
    const d = Math.hypot(bx - ax, by - ay);
    const posts = Math.max(2, Math.round(d / 64));
    g.strokeStyle = '#8a6844'; g.lineWidth = 5;
    for (const lift of [10, 24]) {
      g.beginPath(); g.moveTo(ax, ay - lift); g.lineTo(bx, by - lift); g.stroke();
    }
    g.fillStyle = '#6e4a2c';
    for (let i = 0; i <= posts; i++) {
      const f = i / posts;
      g.fillRect(ax + (bx - ax) * f - 3.4, ay + (by - ay) * f - 34, 7, 38);
    }
  }
  // Reed beds swaying on the banks.
  g.strokeStyle = '#4c8a52'; g.lineWidth = 3.2;
  for (const r of REEDS) {
    if (r.x < camX - 40 || r.x > camX + w + 40 || r.y < camY - 70 || r.y > camY + h + 40) continue;
    const sway = Math.sin(t * 1.8 + r.ph) * 4;
    for (const dx of [-6, 0, 6]) {
      g.beginPath(); g.moveTo(r.x + dx, r.y + 6);
      g.quadraticCurveTo(r.x + dx + sway * 0.5, r.y - r.h * 0.6, r.x + dx + sway, r.y - r.h);
      g.stroke();
    }
    g.fillStyle = '#8a5a34'; // cattail head
    g.beginPath(); g.ellipse(r.x + sway, r.y - r.h - 4, 3.4, 8, sway * 0.04, 0, 7); g.fill();
  }

  // Flowers and rocks in view.
  for (const f of FLOWERS) {
    if (f.x < camX - 20 || f.x > camX + w + 20 || f.y < camY - 20 || f.y > camY + h + 20) continue;
    g.fillStyle = f.c;
    g.beginPath(); g.arc(f.x, f.y, 3.2, 0, 7); g.fill();
    g.fillStyle = '#fff6d8';
    g.beginPath(); g.arc(f.x, f.y, 1.3, 0, 7); g.fill();
  }
  for (const r of ROCKS) {
    if (r.x < camX - 60 || r.x > camX + w + 60 || r.y < camY - 60 || r.y > camY + h + 60) continue;
    shadow(g, r.x + 4, r.y + 8 * r.s, 20 * r.s, 7 * r.s);
    g.fillStyle = '#93a0ae';
    g.beginPath();
    g.moveTo(r.x - 20 * r.s, r.y + 8 * r.s);
    g.lineTo(r.x - 8 * r.s, r.y - 16 * r.s);
    g.lineTo(r.x + 12 * r.s, r.y - 12 * r.s);
    g.lineTo(r.x + 22 * r.s, r.y + 8 * r.s);
    g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.35)';
    g.beginPath();
    g.moveTo(r.x - 8 * r.s, r.y - 16 * r.s); g.lineTo(r.x + 12 * r.s, r.y - 12 * r.s); g.lineTo(r.x, r.y);
    g.closePath(); g.fill();
  }

  // Route: a dotted gold thread from the player to the objective.
  const quest = state.quest;
  if (quest && quest.target && state.started) {
    g.save();
    g.strokeStyle = 'rgba(255,205,90,0.9)';
    g.lineWidth = 5; g.lineCap = 'round';
    g.setLineDash([2, 26]);
    g.lineDashOffset = -t * 46;
    g.beginPath();
    g.moveTo(state.player.x, state.player.y);
    const mx = (state.player.x + quest.target.x) / 2;
    const my = (state.player.y + quest.target.y) / 2 - 60;
    g.quadraticCurveTo(mx, my, quest.target.x, quest.target.y);
    g.stroke();
    g.setLineDash([]);
    const pulse = 1 + Math.sin(t * 4) * 0.18;
    g.strokeStyle = '#ffd166'; g.lineWidth = 4;
    g.beginPath(); g.arc(quest.target.x, quest.target.y - 8, 30 * pulse, 0, 7); g.stroke();
    g.fillStyle = '#ffd166';
    g.font = '30px Georgia'; g.textAlign = 'center';
    g.fillText('✦', quest.target.x, quest.target.y - 52 + Math.sin(t * 3) * 6);
    g.restore();
  }

  if (WATERFALL.x > camX - 340 && WATERFALL.x < camX + w + 340
    && WATERFALL.y > camY - 420 && WATERFALL.y < camY + h + 340) drawWaterfall(g, t);

  // Moonherbs: silver-green sprigs waiting to be gathered.
  for (const herb of state.herbs || []) {
    if (herb.taken) continue;
    if (herb.x < camX - 60 || herb.x > camX + w + 60 || herb.y < camY - 60 || herb.y > camY + h + 60) continue;
    const sway = Math.sin(t * 2.4 + herb.id * 1.7) * 3;
    glow(g, herb.x, herb.y - 12, 40, '150,240,190');
    g.strokeStyle = '#3f9e6e'; g.lineWidth = 3.4; g.lineCap = 'round';
    for (const dx of [-9, 0, 9]) {
      g.beginPath(); g.moveTo(herb.x + dx, herb.y + 8);
      g.quadraticCurveTo(herb.x + dx + sway, herb.y - 12, herb.x + dx * 1.7 + sway, herb.y - 26);
      g.stroke();
    }
    g.fillStyle = '#c8f7dc';
    g.beginPath(); g.arc(herb.x + sway, herb.y - 28, 5.4, 0, 7); g.fill();
  }

  for (const house of HOUSES) {
    if (house.x < camX - 220 || house.x > camX + w + 220 || house.y < camY - 220 || house.y > camY + h + 220) continue;
    drawHouse(g, house, night, t);
  }
  drawLandmarkStructures(g, t, state, night);

  // Ember shards: floating crystals with a halo.
  for (const shard of state.shards) {
    if (shard.taken) continue;
    if (shard.x < camX - 80 || shard.x > camX + w + 80 || shard.y < camY - 80 || shard.y > camY + h + 80) continue;
    const bobY = Math.sin(t * 2.6 + shard.id * 1.3) * 7;
    glow(g, shard.x, shard.y - 18 + bobY, 58, '255,150,60');
    shadow(g, shard.x, shard.y + 12, 15, 5);
    g.save(); g.translate(shard.x, shard.y - 18 + bobY); g.rotate(Math.sin(t * 1.8 + shard.id) * 0.22);
    g.fillStyle = '#ff8c42';
    g.beginPath(); g.moveTo(0, -24); g.lineTo(13, 0); g.lineTo(0, 24); g.lineTo(-13, 0); g.closePath(); g.fill();
    g.fillStyle = '#ffc98a';
    g.beginPath(); g.moveTo(0, -24); g.lineTo(13, 0); g.lineTo(0, 0); g.closePath(); g.fill();
    g.restore();
  }

  if (state.explore) {
    drawStarMotes(g, view, state, t);
    drawFishingLine(g, state, t);
  }

  // Everything with feet, sorted by depth so the world overlaps correctly.
  const actors = [];
  for (const tree of TREES) {
    if (tree.x < camX - 120 || tree.x > camX + w + 120 || tree.y < camY - 160 || tree.y > camY + h + 80) continue;
    actors.push({ y: tree.y, draw: () => drawTree(g, tree, t) });
  }
  for (const bush of BUSHES) {
    if (bush.x < camX - 70 || bush.x > camX + w + 70 || bush.y < camY - 70 || bush.y > camY + h + 70) continue;
    actors.push({
      y: bush.y,
      draw: () => {
        shadow(g, bush.x + 4, bush.y + 8, 24 * bush.s, 7 * bush.s);
        for (const [dx, dy, r, c] of [[-14, -6, 17, '#2f6e3e'], [12, -8, 19, '#3e8a4c'], [0, -18, 21, '#4c9e58']]) {
          g.fillStyle = c;
          g.beginPath(); g.arc(bush.x + dx * bush.s, bush.y + dy * bush.s, r * bush.s, 0, 7); g.fill();
        }
        if (bush.berry) {
          g.fillStyle = '#e4572e';
          for (let i = 0; i < 6; i++) {
            g.beginPath();
            g.arc(bush.x + Math.sin(i * 2.7 + bush.x) * 18 * bush.s, bush.y - 12 * bush.s + Math.cos(i * 3.1) * 9 * bush.s, 3.2, 0, 7);
            g.fill();
          }
        }
      },
    });
  }
  for (const prop of PROPS) {
    if (prop.x < camX - 160 || prop.x > camX + w + 160 || prop.y < camY - 180 || prop.y > camY + h + 120) continue;
    actors.push({ y: prop.y + 26, draw: () => drawProp(g, prop, t, night) });
  }
  for (const lantern of LANTERNS) {
    if (lantern.x < camX - 90 || lantern.x > camX + w + 90 || lantern.y < camY - 110 || lantern.y > camY + h + 70) continue;
    actors.push({ y: lantern.y, draw: () => drawLanternPost(g, lantern, t, night) });
  }
  for (const npc of state.npcs) {
    actors.push({
      y: npc.y,
      draw: () => {
        drawPerson(g, npc.x, npc.y, npc.coat, npc.hat, npc.dir, npc.walk, t, false);
        if (npc.role === 'quest' && state.quest && state.quest.talkTo === npc.id) {
          g.fillStyle = '#ffd166'; g.font = 'bold 30px Georgia'; g.textAlign = 'center';
          g.fillText('!', npc.x, npc.y - 66 + Math.sin(t * 4) * 4);
        }
        g.font = '600 15px ' + SANS; g.textAlign = 'center';
        g.fillStyle = 'rgba(20,28,36,0.55)';
        const label = npc.name;
        const tw = g.measureText(label).width + 16;
        g.beginPath(); g.roundRect(npc.x - tw / 2, npc.y + 20, tw, 22, 11); g.fill();
        g.fillStyle = '#fff8e8';
        g.fillText(label, npc.x, npc.y + 36);
      },
    });
  }
  for (const ws of state.waystones || WAYSTONES) {
    if (ws.x < camX - 160 || ws.x > camX + w + 160 || ws.y < camY - 380 || ws.y > camY + h + 120) continue;
    actors.push({ y: ws.y, draw: () => drawWaystone(g, ws, t, night) });
  }
  for (const a of state.wildlife || []) {
    if (a.x < camX - 90 || a.x > camX + w + 90 || a.y < camY - 90 || a.y > camY + h + 90) continue;
    actors.push({ y: a.y, draw: () => drawAnimal(g, a, t) });
  }
  for (const wolf of state.wolves) {
    if (wolf.hp <= 0) continue;
    actors.push({ y: wolf.y, draw: () => drawWolf(g, wolf, t) });
  }
  if (state.player.mount !== 'horse') {
    actors.push({ y: state.horse.y, draw: () => drawHorse(g, state.horse, t, false) });
  }
  if (state.player.mount !== 'boat') {
    actors.push({ y: state.boat.y, draw: () => drawBoat(g, state.boat, t, false) });
  }
  actors.push({
    y: state.player.y + 4,
    draw: () => {
      const p = state.player;
      if (p.mount === 'horse') {
        drawHorse(g, { ...state.horse, x: p.x, y: p.y + 6, dir: p.dir, walk: p.walk }, t, true);
        drawPerson(g, p.x, p.y - 44, '#1f7a72', '#14524c', p.dir, 0, t, true);
      } else if (p.mount === 'boat') {
        drawBoat(g, { ...state.boat, x: p.x, y: p.y, dir: p.dir }, t, true);
        drawPerson(g, p.x - 18 * p.dir, p.y - 18, '#1f7a72', '#14524c', p.dir, 0, t, true);
      } else {
        drawPerson(g, p.x, p.y, '#1f7a72', '#14524c', p.dir, p.walk, t, true);
      }
      // Lantern staff in hand, and the swing arc.
      const handX = p.x + p.dir * 18;
      const handY = p.y - 18 - (p.mount === 'horse' ? 44 : p.mount === 'boat' ? 18 : 0);
      g.strokeStyle = '#6e4a2c'; g.lineWidth = 4; g.lineCap = 'round';
      const swingA = p.swing > 0 ? Math.sin((0.28 - p.swing) / 0.28 * Math.PI) * 1.9 : 0;
      const tipX = handX + p.dir * Math.cos(-0.5 + swingA) * 40;
      const tipY = handY + Math.sin(-0.5 + swingA) * 40;
      g.beginPath(); g.moveTo(handX, handY + 16); g.lineTo(tipX, tipY); g.stroke();
      g.fillStyle = '#ffca6a';
      g.beginPath(); g.roundRect(tipX - 7, tipY - 4, 14, 17, 3); g.fill();
      g.strokeStyle = '#6e4a2c'; g.lineWidth = 2; g.strokeRect(tipX - 7, tipY - 4, 14, 17);
      if (p.swing > 0) {
        g.strokeStyle = 'rgba(255,220,150,0.75)'; g.lineWidth = 7;
        g.beginPath();
        g.arc(p.x, p.y - 16, 58, p.dir > 0 ? -1.2 : Math.PI - 0.6, p.dir > 0 ? 0.6 : Math.PI + 1.2, p.dir < 0);
        g.stroke();
      }
      if (night > 0.15) glow(g, tipX, tipY + 4, 150 + night * 90);
    },
  });
  if (state.explore) {
    actors.push({ y: state.explore.fox.y, draw: () => drawEmberFox(g, state, t) });
  }
  actors.sort((a, b) => a.y - b.y);
  for (const actor of actors) actor.draw();

  // Particles: sparks, splashes, petals.
  for (const pt of state.particles) {
    g.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    g.fillStyle = pt.color;
    g.beginPath(); g.arc(pt.x, pt.y, pt.size, 0, 7); g.fill();
  }
  g.globalAlpha = 1;

  // Damage numbers and counter callouts float over the fight.
  for (const f of state.floaters || []) {
    g.globalAlpha = Math.max(0, Math.min(1, f.life * 1.6));
    g.font = `700 ${f.big ? 30 : 21}px ` + FONT;
    g.textAlign = 'center';
    g.lineWidth = 5; g.strokeStyle = 'rgba(20,16,30,0.75)';
    g.strokeText(f.text, f.x, f.y);
    g.fillStyle = f.color;
    g.fillText(f.text, f.x, f.y);
  }
  g.globalAlpha = 1;

  // Fireflies after dark.
  if (night > 0.35) {
    for (let i = 0; i < 46; i++) {
      const fx = camX + ((i * 173 + Math.sin(t * 0.7 + i * 2.1) * 60) % (w + 80));
      const fy = camY + ((i * 131 + Math.cos(t * 0.9 + i * 1.7) * 46) % (h + 60));
      g.globalAlpha = 0.35 + 0.55 * Math.abs(Math.sin(t * 1.8 + i * 2.3));
      g.fillStyle = '#ffe98a';
      g.beginPath(); g.arc(fx, fy, 2.6, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
  }
  // Drifting cloud shadows give the flat vale depth and motion.
  if (night < 0.75) {
    for (let i = 0; i < 5; i++) {
      const cx = camX + ((i * 613 + t * 26) % (w + 700)) - 350;
      const cy = camY + ((i * 389) % (h + 300)) - 120;
      const gr = g.createRadialGradient(cx, cy, 0, cx, cy, 300);
      gr.addColorStop(0, `rgba(28,44,52,${0.17 * (1 - night)})`);
      gr.addColorStop(1, 'rgba(28,44,52,0)');
      g.save(); g.translate(cx, cy); g.scale(1, 0.42); g.translate(-cx, -cy);
      g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, 300, 0, 7); g.fill(); g.restore();
    }
  }
  g.restore();

  // Day / dusk / night grading.
  const sun = Math.sin((state.timeOfDay - 0.25) * Math.PI * 2);
  if (sun < 0.45 && sun > -0.3) {
    // Golden hour: warm wash + a low sun glow on the horizon side.
    const warm = Math.max(0, 0.45 - Math.abs(sun - 0.05)) * 0.62;
    const grad = g.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, `rgba(255,150,80,${warm * 0.75})`);
    grad.addColorStop(0.6, `rgba(255,110,90,${warm * 0.4})`);
    grad.addColorStop(1, `rgba(120,70,140,${warm * 0.45})`);
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    const sunX = state.timeOfDay < 0.5 ? w * 0.14 : w * 0.86;
    glow(g, sunX, h * 0.16, 340, '255,170,80');
  }
  if (night > 0.03) {
    g.fillStyle = `rgba(14,22,56,${night * 0.42})`;
    g.fillRect(0, 0, w, h);
    // Stars and a crescent moon — night is deep blue, never grey.
    for (let i = 0; i < 110; i++) {
      const sx = (i * 167.3) % w, sy = (i * 97.7) % (h * 0.62);
      g.globalAlpha = night * (0.35 + 0.6 * Math.abs(Math.sin(t * 1.6 + i * 2.2)));
      g.fillStyle = '#eaf2ff';
      g.beginPath(); g.arc(sx, sy, i % 9 === 0 ? 2.4 : 1.4, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
    if (night > 0.35) {
      glow(g, w - 128, 92, 120, '200,220,255');
      g.fillStyle = '#f4f0dc';
      g.beginPath(); g.arc(w - 128, 92, 30, 0, 7); g.fill();
      g.fillStyle = 'rgba(14,22,56,0.92)';
      g.beginPath(); g.arc(w - 112, 82, 26, 0, 7); g.fill();
    }
  }
  drawBirds(g, view, t, night);
  // Hurt flash: the screen edges pulse red so a bite is unmistakable.
  if (state.player.hurtFlash > 0) {
    const a = Math.min(0.5, state.player.hurtFlash * 1.4);
    const rg = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.72);
    rg.addColorStop(0, 'rgba(200,30,30,0)');
    rg.addColorStop(1, `rgba(200,30,30,${a})`);
    g.fillStyle = rg; g.fillRect(0, 0, w, h);
  }
  // Foreground foliage framing the corners (parallax depth cue).
  g.fillStyle = night > 0.5 ? 'rgba(10,26,22,0.55)' : 'rgba(24,58,38,0.42)';
  for (const [fx, fy, flip] of [[-30, h + 26, 1], [w + 30, h + 26, -1], [-36, -30, 1]]) {
    for (let i = 0; i < 7; i++) {
      const lx = fx + flip * (i * 34 + Math.sin(t * 0.8 + i) * 5);
      const ly = fy + (fy > h / 2 ? -1 : 1) * ((i % 3) * 26 + 8);
      g.beginPath(); g.ellipse(lx, ly, 40 - i * 3, 15, flip * (0.6 + i * 0.14), 0, 7); g.fill();
    }
  }
  // Rain.
  if (state.rain > 0.02) {
    g.strokeStyle = `rgba(190,220,245,${0.5 * state.rain})`;
    g.lineWidth = 2;
    g.beginPath();
    for (let i = 0; i < 130 * state.rain; i++) {
      const rx = (i * 97 + t * 620) % (w + 60) - 30;
      const ry = (i * 61 + t * 880) % (h + 40) - 20;
      g.moveTo(rx, ry); g.lineTo(rx - 7, ry + 24);
    }
    g.stroke();
    g.fillStyle = `rgba(90,110,140,${0.16 * state.rain})`;
    g.fillRect(0, 0, w, h);
  }
  // Vignette.
  const vg = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42, w / 2, h / 2, Math.max(w, h) * 0.78);
  vg.addColorStop(0, 'rgba(10,16,24,0)');
  vg.addColorStop(1, 'rgba(10,16,24,0.34)');
  g.fillStyle = vg;
  g.fillRect(0, 0, w, h);
}

function panel(g, x, y, w, h, alpha = 0.78) {
  g.fillStyle = `rgba(18,28,38,${alpha})`;
  g.beginPath(); g.roundRect(x, y, w, h, 14); g.fill();
  g.strokeStyle = 'rgba(255,217,138,0.55)'; g.lineWidth = 2; g.stroke();
}

export function drawHud(g, view, state, terrain, t) {
  const { w, h } = view;
  const quest = state.quest;
  // Quest tracker.
  panel(g, 18, 16, 392, quest && quest.need ? 118 : 96);
  g.textAlign = 'left';
  g.fillStyle = '#ffd98a';
  g.font = '700 15px ' + SANS;
  g.fillText('✦ THE LANTERN ROUTE', 38, 44);
  g.fillStyle = '#fff8e8';
  g.font = '700 21px ' + FONT;
  g.fillText(quest ? quest.title : '', 38, 74);
  if (quest && quest.target) {
    const dist = Math.round(Math.hypot(quest.target.x - state.player.x,
      quest.target.y - state.player.y) / 10);
    g.textAlign = 'right';
    g.fillStyle = '#ffd98a'; g.font = '700 17px ' + SANS;
    g.fillText(`⌖ ${dist}m`, 392, 100);
    g.textAlign = 'left';
  }
  g.font = '16px ' + SANS;
  g.fillStyle = '#d8e6ee';
  const objective = quest ? quest.objective : '';
  g.fillText(objective.length > 38 ? objective.slice(0, 37) + '…' : objective, 38, 100);
  if (quest && quest.need) {
    const done = Math.min(state.progress, quest.need.count);
    g.fillStyle = 'rgba(255,255,255,0.18)';
    g.beginPath(); g.roundRect(38, 110, 240, 10, 5); g.fill();
    g.fillStyle = '#ffb84d';
    if (done > 0) { g.beginPath(); g.roundRect(38, 110, 240 * done / quest.need.count, 10, 5); g.fill(); }
    g.fillStyle = '#fff8e8'; g.font = '700 15px ' + SANS;
    g.fillText(`${done} / ${quest.need.count}`, 290, 120);
  }

  // Compass strip: cardinal ticks and a gold diamond riding the bearing
  // to the quest target, so the route reads even off the minimap.
  {
    const cw = 430, cx = w / 2 - cw / 2, cy = 14;
    panel(g, cx, cy, cw, 36, 0.72);
    const dirs = [['W', -Math.PI / 2], ['N', 0], ['E', Math.PI / 2], ['S', Math.PI]];
    g.textAlign = 'center';
    for (const [label, bearing] of dirs) {
      const x = w / 2 + bearing / Math.PI * (cw / 2 - 26);
      g.fillStyle = label === 'N' ? '#ffd98a' : '#d8e6ee';
      g.font = '700 16px ' + SANS;
      g.fillText(label, x, cy + 24);
      g.fillStyle = 'rgba(255,255,255,0.35)';
      g.fillRect(x - 1, cy + 28, 2, 6);
    }
    for (let i = -6; i <= 6; i++) {
      if (i % 3 === 0) continue;
      const x = w / 2 + i / 6 * (cw / 2 - 26);
      g.fillStyle = 'rgba(255,255,255,0.28)';
      g.fillRect(x - 1, cy + 26, 2, 8);
    }
    if (quest && quest.target) {
      const bearing = Math.atan2(quest.target.x - state.player.x,
        -(quest.target.y - state.player.y));
      const x = w / 2 + bearing / Math.PI * (cw / 2 - 26);
      const pulse = 1 + Math.sin(t * 4) * 0.16;
      g.save(); g.translate(x, cy + 17); g.rotate(Math.PI / 4); g.scale(pulse, pulse);
      g.fillStyle = '#ffd166';
      g.fillRect(-6, -6, 12, 12);
      g.strokeStyle = '#8a5a10'; g.lineWidth = 1.6; g.strokeRect(-6, -6, 12, 12);
      g.restore();
    }
    // Nearest unlit waystone rides the compass as a pale shrine tick.
    const unlit = (state.waystones || []).filter((ws) => !ws.lit)
      .sort((a, b) => Math.hypot(a.x - state.player.x, a.y - state.player.y)
        - Math.hypot(b.x - state.player.x, b.y - state.player.y))[0];
    if (unlit) {
      const bearing = Math.atan2(unlit.x - state.player.x, -(unlit.y - state.player.y));
      const x = w / 2 + bearing / Math.PI * (cw / 2 - 26);
      g.fillStyle = '#a8e6ff'; g.font = '15px Georgia';
      g.fillText('⛩', x, cy + 23);
    }
  }

  // Hearts, stamina, shards, clock.
  panel(g, 18, h - 96, 330, 78);
  for (let i = 0; i < 5; i++) {
    g.font = '26px Georgia'; g.textAlign = 'left';
    g.fillStyle = i < state.player.hp ? '#ff6b6b' : 'rgba(255,255,255,0.22)';
    g.fillText('♥', 36 + i * 32, h - 52);
  }
  g.fillStyle = 'rgba(255,255,255,0.18)';
  g.beginPath(); g.roundRect(38, h - 42, 180, 10, 5); g.fill();
  g.fillStyle = '#7fd08a';
  g.beginPath(); g.roundRect(38, h - 42, 180 * Math.max(0, state.player.stamina), 10, 5); g.fill();
  g.fillStyle = '#ffb84d'; g.font = '700 19px ' + SANS;
  g.fillText(`◆ ${state.shardsTaken} / 12 shards`, 232, h - 52);
  const hour = Math.floor(state.timeOfDay * 24);
  const clock = `${String(hour).padStart(2, '0')}:${String(Math.floor((state.timeOfDay * 24 % 1) * 60)).padStart(2, '0')}`;
  g.fillStyle = '#d8e6ee'; g.font = '16px ' + SANS;
  g.fillText(`${daylightAt(state.timeOfDay) > 0.4 ? '☀' : '☾'} ${clock}`, 232, h - 28);
  // Satchel: moonherbs and crafted tonics.
  panel(g, 18, h - 150, 396, 44, 0.72);
  g.font = '700 17px ' + SANS; g.textAlign = 'left';
  g.fillStyle = '#a8ecc8';
  g.fillText(`🌿 ${state.herbsHeld || 0} moonherbs`, 38, h - 122);
  g.fillStyle = '#ffb0c8';
  g.fillText(`🧪 ${state.tonics || 0} tonics`, 196, h - 122);
  g.fillStyle = state.herbsHeld >= 3 ? '#ffd98a' : 'rgba(216,230,238,0.7)';
  g.font = '700 13px ' + SANS;
  g.fillText(state.herbsHeld >= 3 ? 'C craft!' : 'C craft · Q drink', 300, h - 122);

  // Boss bar when the Alpha is near and angry.
  const alpha = (state.wolves || []).find((wolf) => wolf.alpha && wolf.hp > 0);
  if (alpha && Math.hypot(alpha.x - state.player.x, alpha.y - state.player.y) < 560) {
    const bw = Math.min(560, w - 120), bx = w / 2 - bw / 2;
    panel(g, bx - 14, h - 196, bw + 28, 58, 0.88);
    g.textAlign = 'center'; g.fillStyle = '#ffb0a0'; g.font = '700 19px ' + FONT;
    g.fillText('☠  THE ALPHA OF THE HOLLOW  ☠', w / 2, h - 170);
    g.fillStyle = 'rgba(255,255,255,0.16)';
    g.beginPath(); g.roundRect(bx, h - 160, bw, 13, 6); g.fill();
    g.fillStyle = '#ff5340';
    g.beginPath(); g.roundRect(bx, h - 160, bw * Math.max(0, alpha.hp / alpha.maxHp), 13, 6); g.fill();
  }
  // Combat coach: one clear line while wolves are on you.
  const engaged = (state.wolves || []).some((wolf) => wolf.hp > 0
    && Math.hypot(wolf.x - state.player.x, wolf.y - state.player.y) < 300);
  if (engaged && !state.dialogue) {
    g.font = '700 17px ' + SANS; g.textAlign = 'center';
    const tip = '⚔ Click / Space swing · F dodge-roll · strike a flashing ! wolf for COUNTER ×2';
    const tw = g.measureText(tip).width + 40;
    panel(g, w / 2 - tw / 2, 112, tw, 38, 0.85);
    g.fillStyle = '#ffe9c4';
    g.fillText(tip, w / 2, 137);
  }

  // Exploration strip: every system at a glance.
  if (state.explore) {
    const ex = state.explore;
    panel(g, 18, 146, 636, 40, 0.72);
    g.font = '700 16px ' + SANS; g.textAlign = 'left';
    g.fillStyle = '#a8e6ff';
    g.fillText(`✦ ${ex.motesTaken}/24 motes`, 36, 172);
    g.fillStyle = '#ffd98a';
    g.fillText(`⌂ ${ex.discovered.size}/${LANDMARKS.length} landmarks`, 168, 172);
    const litStones = (state.waystones || []).filter((ws) => ws.lit).length;
    g.fillStyle = '#ffb0c8';
    g.fillText(`⛩ ${litStones}/8 waystones`, 356, 172);
    g.fillStyle = '#a8ecc8';
    g.fillText(`🎣 ${ex.fishCaught} fish · J journal`, 492, 172);
  }

  drawMinimap(g, view, state, terrain, t);

  // Controls hint.
  g.textAlign = 'center';
  g.font = '600 15px ' + SANS;
  const hint = 'WASD move · E interact · Click swing · F dodge / fish · C/Q tonic · J journal · M map';
  const hw = g.measureText(hint).width + 36;
  panel(g, w / 2 - hw / 2, h - 46, hw, 32, 0.6);
  g.fillStyle = '#e8f0f4';
  g.fillText(hint, w / 2, h - 25);

  // Interaction prompt.
  if (state.prompt) {
    g.font = '700 19px ' + SANS;
    const pw = g.measureText(state.prompt).width + 44;
    panel(g, w / 2 - pw / 2, h - 104, pw, 40, 0.88);
    g.fillStyle = '#ffd98a';
    g.fillText(state.prompt, w / 2, h - 78);
  }
  // Toast message.
  if (state.toast && state.toast.until > t) {
    g.font = '700 22px ' + FONT;
    const tw = g.measureText(state.toast.text).width + 56;
    panel(g, w / 2 - tw / 2, 58, tw, 48, 0.9);
    g.fillStyle = '#fff3d6';
    g.fillText(state.toast.text, w / 2, 90);
  }
}

function drawMinimap(g, view, state, terrain, t) {
  const mw = 252, mh = 186;
  const x = view.w - mw - 18, y = 16;
  panel(g, x - 6, y - 6, mw + 12, mh + 34, 0.82);
  g.save();
  g.beginPath(); g.roundRect(x, y, mw, mh, 10); g.clip();
  g.drawImage(terrain, x, y, mw, mh);
  g.fillStyle = 'rgba(20,40,60,0.12)';
  g.fillRect(x, y, mw, mh);
  const sx = mw / WORLD.w, sy = mh / WORLD.h;
  if (state.quest && state.quest.target) {
    g.strokeStyle = 'rgba(255,205,90,0.95)'; g.lineWidth = 3; g.lineCap = 'round';
    g.setLineDash([1, 9]); g.lineDashOffset = -t * 22;
    g.beginPath();
    g.moveTo(x + state.player.x * sx, y + state.player.y * sy);
    g.lineTo(x + state.quest.target.x * sx, y + state.quest.target.y * sy);
    g.stroke(); g.setLineDash([]);
    g.fillStyle = '#ffd166';
    g.font = '18px Georgia'; g.textAlign = 'center';
    g.fillText('✦', x + state.quest.target.x * sx, y + state.quest.target.y * sy + 6);
  }
  for (const ws of state.waystones || []) {
    g.save();
    g.translate(x + ws.x * sx, y + ws.y * sy); g.rotate(Math.PI / 4);
    g.fillStyle = ws.lit ? '#ffd166' : 'rgba(200,216,232,0.75)';
    g.fillRect(-3.6, -3.6, 7.2, 7.2);
    g.restore();
  }
  for (const lm of LANDMARKS) {
    g.fillStyle = lm.color;
    g.beginPath(); g.arc(x + lm.x * sx, y + lm.y * sy, 4, 0, 7); g.fill();
    g.strokeStyle = 'rgba(20,28,36,0.8)'; g.lineWidth = 1.4; g.stroke();
  }
  // Player arrow.
  const px = x + state.player.x * sx, py = y + state.player.y * sy;
  g.save(); g.translate(px, py); g.rotate(Math.atan2(state.player.vy, state.player.vx) || 0);
  g.fillStyle = '#ffffff';
  g.beginPath(); g.moveTo(9, 0); g.lineTo(-6, -6); g.lineTo(-3, 0); g.lineTo(-6, 6); g.closePath(); g.fill();
  g.strokeStyle = '#14524c'; g.lineWidth = 1.6; g.stroke();
  g.restore();
  g.restore();
  g.fillStyle = '#ffd98a'; g.font = '700 14px ' + SANS; g.textAlign = 'left';
  g.fillText('EMBERFALL VALE', x + 2, y + mh + 22);
  g.fillStyle = '#d8e6ee'; g.textAlign = 'right';
  g.fillText('M — map', x + mw - 2, y + mh + 22);
}

export function drawMap(g, view, state, terrain, t) {
  const { w, h } = view;
  g.fillStyle = 'rgba(10,16,24,0.72)';
  g.fillRect(0, 0, w, h);
  const mw = Math.min(w - 90, (h - 176) * WORLD.w / WORLD.h), mh = mw * WORLD.h / WORLD.w;
  const x = (w - mw) / 2, y = (h - mh) / 2 + 16;
  // Parchment.
  g.fillStyle = '#e9d9ae';
  g.beginPath(); g.roundRect(x - 26, y - 58, mw + 52, mh + 104, 18); g.fill();
  g.strokeStyle = '#a8845a'; g.lineWidth = 4; g.stroke();
  g.fillStyle = '#4a3826';
  g.font = '700 34px ' + FONT; g.textAlign = 'center';
  g.fillText('Map of Emberfall Vale', w / 2, y - 16);
  g.save();
  g.beginPath(); g.roundRect(x, y, mw, mh, 12); g.clip();
  g.drawImage(terrain, x, y, mw, mh);
  const sx = mw / WORLD.w, sy = mh / WORLD.h;
  if (state.quest && state.quest.target) {
    g.strokeStyle = 'rgba(200,120,20,0.95)'; g.lineWidth = 5; g.lineCap = 'round';
    g.setLineDash([2, 18]); g.lineDashOffset = -t * 36;
    g.beginPath();
    g.moveTo(x + state.player.x * sx, y + state.player.y * sy);
    g.quadraticCurveTo(
      x + (state.player.x + state.quest.target.x) / 2 * sx,
      y + ((state.player.y + state.quest.target.y) / 2 - 80) * sy,
      x + state.quest.target.x * sx, y + state.quest.target.y * sy);
    g.stroke(); g.setLineDash([]);
  }
  for (const shard of state.shards) {
    if (shard.taken) continue;
    g.fillStyle = '#ff8c42';
    g.save(); g.translate(x + shard.x * sx, y + shard.y * sy); g.rotate(Math.PI / 4);
    g.fillRect(-4, -4, 8, 8); g.restore();
  }
  for (const lm of LANDMARKS) {
    const lx = x + lm.x * sx, ly = y + lm.y * sy;
    g.fillStyle = 'rgba(255,248,232,0.92)';
    g.beginPath(); g.arc(lx, ly, 15, 0, 7); g.fill();
    g.strokeStyle = '#8a6844'; g.lineWidth = 2.4; g.stroke();
    g.fillStyle = '#6e4a2c'; g.font = '17px Georgia'; g.textAlign = 'center';
    g.fillText(lm.icon, lx, ly + 6);
    g.font = '700 17px ' + FONT;
    const tw = g.measureText(lm.name).width + 14;
    g.fillStyle = 'rgba(255,248,232,0.88)';
    g.beginPath(); g.roundRect(lx - tw / 2, ly + 19, tw, 24, 7); g.fill();
    g.fillStyle = '#4a3826';
    g.fillText(lm.name, lx, ly + 37);
  }
  for (const ws of state.waystones || []) {
    const wx = x + ws.x * sx, wy = y + ws.y * sy;
    g.save(); g.translate(wx, wy); g.rotate(Math.PI / 4);
    g.fillStyle = ws.lit ? '#e8a020' : '#8d99ae';
    g.fillRect(-6, -6, 12, 12);
    g.strokeStyle = '#fff8e8'; g.lineWidth = 2; g.strokeRect(-6, -6, 12, 12);
    g.restore();
  }
  // You are here.
  const px = x + state.player.x * sx, py = y + state.player.y * sy;
  g.strokeStyle = '#c0392b'; g.lineWidth = 3.4;
  g.beginPath(); g.arc(px, py, 13 + Math.sin(t * 4) * 2.4, 0, 7); g.stroke();
  g.fillStyle = '#c0392b';
  g.beginPath(); g.arc(px, py, 5.4, 0, 7); g.fill();
  g.font = '700 16px ' + SANS;
  g.fillText('YOU', px, py - 22);
  g.restore();
  g.fillStyle = '#6e5133'; g.font = '600 16px ' + SANS; g.textAlign = 'center';
  g.fillText('Gold dashes — your route · ◆ ember shard · ⛩ waystone (gold = lit) · Press M or Esc to return', w / 2, y + mh + 36);
}

export function drawDialogue(g, view, dialogue) {
  const { w, h } = view;
  const bw = Math.min(w - 80, 880), bh = 138;
  const x = (w - bw) / 2, y = h - bh - 64;
  panel(g, x, y, bw, bh, 0.92);
  g.textAlign = 'left';
  g.fillStyle = '#ffd98a'; g.font = '700 20px ' + FONT;
  g.fillText(dialogue.speaker, x + 30, y + 40);
  g.fillStyle = '#fff8e8'; g.font = '19px ' + SANS;
  // Simple word wrap.
  const words = dialogue.text.split(' ');
  let line = '', ly = y + 72;
  for (const word of words) {
    if (g.measureText(line + word).width > bw - 60) {
      g.fillText(line, x + 30, ly); ly += 27; line = '';
    }
    line += word + ' ';
  }
  g.fillText(line, x + 30, ly);
  g.fillStyle = '#ffd98a'; g.font = '600 15px ' + SANS; g.textAlign = 'right';
  g.fillText(dialogue.last ? 'E / Click — close' : 'E / Click — continue ▸', x + bw - 26, y + bh - 18);
}

export function drawTitle(g, view, state, t) {
  const { w, h } = view;
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, 'rgba(10,20,34,0.30)');
  grad.addColorStop(0.55, 'rgba(10,20,34,0.08)');
  grad.addColorStop(1, 'rgba(10,20,34,0.62)');
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  g.textAlign = 'center';
  g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 18; g.shadowOffsetY = 4;
  g.fillStyle = '#ffd98a'; g.font = '700 26px ' + SANS;
  g.fillText('✦  A LANTERNKEEPER\u2019S CROSSING  ✦', w / 2, h * 0.20);
  g.fillStyle = '#fff8e8';
  g.font = `700 ${Math.min(96, w * 0.085)}px ${FONT}`;
  g.fillText('Emberfall Vale', w / 2, h * 0.20 + 92);
  g.shadowBlur = 10;
  g.font = 'italic 23px ' + FONT;
  g.fillStyle = '#ffe9c4';
  g.fillText('7 biomes · 14 landmarks · 8 waystones · 12 townsfolk · 24 star motes · deer, rabbits & Ember the fox', w / 2, h * 0.20 + 140);
  g.shadowBlur = 0; g.shadowOffsetY = 0;
  // Feature badges, readable at thumbnail size.
  {
    const badges = ['⛩ 8 WAYSTONES', '⚔ DODGE & COUNTER', '🎣 FISHING', '🦊 FOX COMPANION', '☠ ALPHA BOSS'];
    g.font = '700 15px ' + SANS;
    const widths = badges.map((b) => g.measureText(b).width + 30);
    const total = widths.reduce((a, b) => a + b, 0) + (badges.length - 1) * 12;
    let bx = w / 2 - total / 2;
    const by = h * 0.20 + 162;
    badges.forEach((b, i) => {
      g.fillStyle = 'rgba(18,28,38,0.78)';
      g.beginPath(); g.roundRect(bx, by, widths[i], 34, 17); g.fill();
      g.strokeStyle = 'rgba(255,209,102,0.85)'; g.lineWidth = 1.8; g.stroke();
      g.fillStyle = '#ffe9c4'; g.textAlign = 'center';
      g.fillText(b, bx + widths[i] / 2, by + 22);
      bx += widths[i] + 12;
    });
  }
  const bw = 560, bh = 282, x = w / 2 - bw / 2, y = h * 0.50 + 34;
  panel(g, x, y, bw, bh, 0.82);
  g.fillStyle = '#ffd98a'; g.font = '700 19px ' + SANS;
  g.fillText('HOW TO PLAY', w / 2, y + 38);
  g.font = '17px ' + SANS;
  CONTROLS.forEach(([key, what], i) => {
    g.textAlign = 'right'; g.fillStyle = '#ffd98a';
    g.fillText(key, w / 2 - 16, y + 74 + i * 27);
    g.textAlign = 'left'; g.fillStyle = '#eef4f6';
    g.fillText(what, w / 2 + 16, y + 74 + i * 27);
  });
  g.textAlign = 'center';
  const pulse = 0.72 + Math.sin(t * 3.2) * 0.28;
  const btnW = 470, btnH = 58, btnX = w / 2 - btnW / 2, btnY = y + bh + 22;
  const btnGrad = g.createLinearGradient(btnX, btnY, btnX, btnY + btnH);
  btnGrad.addColorStop(0, `rgba(255,217,138,${0.92 * pulse + 0.2})`);
  btnGrad.addColorStop(1, 'rgba(232,160,32,0.95)');
  g.fillStyle = btnGrad;
  g.beginPath(); g.roundRect(btnX, btnY, btnW, btnH, 29); g.fill();
  g.strokeStyle = 'rgba(255,248,232,0.9)'; g.lineWidth = 2.4; g.stroke();
  g.fillStyle = '#4a2f10';
  g.font = '700 26px ' + FONT;
  g.fillText(state.hasSave ? '▶  Continue your crossing' : '▶  Begin the crossing', w / 2, btnY + 38);
  g.fillStyle = 'rgba(255,248,232,0.85)';
  g.font = '600 15px ' + SANS;
  g.fillText('Press Enter or click anywhere', w / 2, btnY + btnH + 26);
}

export function drawWin(g, view, state, t) {
  const { w, h } = view;
  g.fillStyle = 'rgba(12,20,36,0.55)';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) {
    const fx = (i * 137 + Math.sin(t + i) * 30) % w;
    const fy = (i * 89 + t * 26) % h;
    g.globalAlpha = 0.4 + 0.5 * Math.abs(Math.sin(t * 2 + i));
    g.fillStyle = ['#ffd166', '#ff9e6b', '#a8e6ff'][i % 3];
    g.beginPath(); g.arc(fx, fy, 3, 0, 7); g.fill();
  }
  g.globalAlpha = 1;
  const bw = 640, bh = 330, x = w / 2 - bw / 2, y = h / 2 - bh / 2;
  panel(g, x, y, bw, bh, 0.92);
  g.textAlign = 'center';
  g.fillStyle = '#ffd98a'; g.font = '44px Georgia';
  g.fillText('★', w / 2, y + 66);
  g.fillStyle = '#fff8e8'; g.font = '700 42px ' + FONT;
  g.fillText('The Beacon Burns Again', w / 2, y + 122);
  g.font = '19px ' + SANS; g.fillStyle = '#d8e6ee';
  const mins = Math.floor(state.elapsed / 60), secs = Math.floor(state.elapsed % 60);
  g.fillText(`You crossed Emberfall Vale in ${mins}:${String(secs).padStart(2, '0')} · ${state.shardsTaken} / 12 ember shards found`, w / 2, y + 168);
  g.fillText('Mayor Bram has already ordered a feast. Biscuit the horse is invited.', w / 2, y + 200);
  g.fillStyle = '#ffd98a'; g.font = '700 21px ' + FONT;
  g.fillText('Press Enter to keep exploring the vale', w / 2, y + 268);
}
