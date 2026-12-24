// main.js — Emberfall Vale: game state, movement on foot / horseback / boat,
// combat, quests, weather and the day-night cycle over one big open vale.

import {
  WORLD, NPCS, SHARDS, BRAZIERS, WOLF_DENS,
  isWater, isBlocked, paintTerrain,
} from './world.js';
import { QUESTS, SMALL_TALK } from './quests.js';
import {
  drawScene, drawHud, drawMap, drawDialogue, drawTitle, drawWin, daylightAt,
} from './render.js';
import { sfx, ambient, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const g = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const terrain = paintTerrain();

const state = {
  started: false,
  won: false,
  showMap: false,
  dialogue: null,
  prompt: null,
  toast: null,
  timeOfDay: 0.36,           // mid-morning
  rain: 0,
  rainTarget: 0,
  weatherTimer: 50,
  elapsed: 0,
  questIndex: 0,
  progress: 0,
  shardsTaken: 0,
  wolvesDown: 0,
  beaconLit: false,
  particles: [],
  player: {
    x: 760, y: 1260, vx: 0, vy: 0, dir: 1, walk: 0,
    hp: 5, stamina: 1, mount: 'foot', swing: 0, swingCd: 0, hurtCd: 0, stepAcc: 0,
  },
  horse: { x: 668, y: 1330, dir: 1, walk: 0 },
  boat: { x: 2360, y: 1960, dir: 1 },
  npcs: NPCS.map((n) => ({ ...n, homeX: n.x, homeY: n.y, dir: 1, walk: 0, phase: Math.random() * 9 })),
  shards: SHARDS.map((s) => ({ ...s })),
  wolves: [],
  hasSave: false,
};
Object.defineProperty(state, 'quest', { get() { return QUESTS[state.questIndex]; } });

function spawnWolves() {
  state.wolves = [];
  for (const den of WOLF_DENS) {
    for (let i = 0; i < 2; i++) {
      state.wolves.push({
        x: den.x + (i - 0.5) * 130, y: den.y + (i ? 70 : -50),
        homeX: den.x, homeY: den.y, dir: i ? -1 : 1, walk: Math.random() * 9,
        hp: 3, state: 'prowl', timer: Math.random() * 3, biteCd: 0,
      });
    }
  }
}
spawnWolves();

// ---- Save / load (best effort; the game runs fine without it) --------------
const SAVE_KEY = 'emberfall-vale-save-v1';
function save() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      questIndex: state.questIndex, progress: state.progress,
      shards: state.shards.map((s) => s.taken), shardsTaken: state.shardsTaken,
      wolvesDown: state.wolvesDown, beaconLit: state.beaconLit,
      braziers: BRAZIERS.map((b) => b.lit),
      x: state.player.x, y: state.player.y, elapsed: state.elapsed,
    }));
  } catch { /* storage unavailable: play on */ }
}
function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    state.questIndex = Math.min(data.questIndex || 0, QUESTS.length - 1);
    state.progress = data.progress || 0;
    state.shardsTaken = data.shardsTaken || 0;
    state.wolvesDown = data.wolvesDown || 0;
    state.beaconLit = !!data.beaconLit;
    state.elapsed = data.elapsed || 0;
    state.player.x = data.x || 760;
    state.player.y = data.y || 1260;
    (data.shards || []).forEach((taken, i) => { if (state.shards[i]) state.shards[i].taken = !!taken; });
    (data.braziers || []).forEach((lit, i) => { if (BRAZIERS[i]) BRAZIERS[i].lit = !!lit; });
    return true;
  } catch { return false; }
}
state.hasSave = load();

// ---- Screenshot presets: real scenes, staged for the dossier ---------------
if (shot) {
  state.started = true;
  const presets = {
    1: () => { // Cover: Emberfall Town at golden morning, route + quest + minimap.
      state.player.x = 812; state.player.y = 1306; state.player.dir = 1;
      state.horse.x = 640; state.horse.y = 1360;
      state.timeOfDay = 0.34; state.questIndex = 1; state.progress = 1;
      state.shardsTaken = 1; state.shards[0].taken = true;
    },
    2: () => { // Crossing the river bridge on horseback at sunset.
      state.player.x = 1452; state.player.y = 812; state.player.dir = 1;
      state.player.mount = 'horse'; state.player.walk = 2.2;
      state.timeOfDay = 0.72; state.questIndex = 2; state.progress = 3;
      state.shardsTaken = 3;
    },
    3: () => { // Mothlight Shrine at night, braziers lit, lantern glow.
      state.player.x = 560; state.player.y = 520; state.player.dir = 1;
      state.horse.x = 430; state.horse.y = 580;
      state.timeOfDay = 0.93; state.questIndex = 4; state.progress = 2;
      state.shardsTaken = 4;
      BRAZIERS[0].lit = true; BRAZIERS[1].lit = true;
    },
    4: () => { // The parchment map: whole vale, landmarks and the gold route.
      state.player.x = 2200; state.player.y = 1060;
      state.timeOfDay = 0.5; state.questIndex = 6; state.progress = 0;
      state.shardsTaken = 7; state.showMap = true;
    },
  };
  (presets[shot] || presets[1])();
}

// ---- Input ------------------------------------------------------------------
const keys = new Set();
let mouse = { x: 0, y: 0, down: false };

function announce(text) { statusEl.textContent = text; }
function toast(text, seconds = 3.4) {
  state.toast = { text, until: performance.now() / 1000 + seconds };
  announce(text);
}

function startGame() {
  if (!state.started) {
    state.started = true;
    sfx.unlock(); sfx.quest();
    toast(state.hasSave ? 'Welcome back to Emberfall Vale' : '✦ Emberfall Vale — follow the gold route');
  } else if (state.won) {
    state.won = false;
  }
}

addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) e.preventDefault();
  if (e.repeat) return;
  keys.add(key);
  sfx.unlock();
  if (!state.started || state.won) {
    if (key === 'enter' || key === ' ') startGame();
    return;
  }
  if (key === 'm') { state.showMap = !state.showMap; sfx.talk(); }
  if (key === 'escape') { state.showMap = false; state.dialogue = null; }
  if (key === 'n') { setMuted(!isMuted()); toast(isMuted() ? 'Sound off' : 'Sound on', 1.6); }
  if (key === 'e') interact();
  if (key === ' ') swing();
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
canvas.addEventListener('pointerdown', (e) => {
  mouse.down = true; mouse.x = e.clientX; mouse.y = e.clientY;
  sfx.unlock();
  if (!state.started || state.won) { startGame(); return; }
  if (state.dialogue) { advanceDialogue(); return; }
  if (!state.showMap) swing();
});
addEventListener('pointerup', () => { mouse.down = false; });

function resize() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.floor(innerWidth * dpr);
  canvas.height = Math.floor(innerHeight * dpr);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener('resize', resize);
resize();

// ---- Dialogue & quests -------------------------------------------------------
function openDialogue(lines, onDone) {
  state.dialogue = { lines, index: 0, speaker: lines[0][0], text: lines[0][1], last: lines.length === 1, onDone };
  sfx.talk();
}
function advanceDialogue() {
  const d = state.dialogue;
  if (!d) return;
  d.index++;
  if (d.index >= d.lines.length) {
    state.dialogue = null;
    if (d.onDone) d.onDone();
  } else {
    d.speaker = d.lines[d.index][0];
    d.text = d.lines[d.index][1];
    d.last = d.index === d.lines.length - 1;
    sfx.talk();
  }
}

function advanceQuest() {
  state.questIndex = Math.min(state.questIndex + 1, QUESTS.length - 1);
  state.progress = 0;
  sfx.quest();
  const q = state.quest;
  toast(`✦ ${q.title}`);
  announce(`${q.title}. ${q.objective}`);
  save();
}

function burst(x, y, color, count = 16, speed = 130) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.35 + Math.random() * 0.85);
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
      life: 0.9, maxLife: 0.9, size: 2.4 + Math.random() * 3, color,
    });
  }
}

function nearestNpc(maxDist = 92) {
  let best = null, bestD = maxDist;
  for (const npc of state.npcs) {
    const d = Math.hypot(npc.x - state.player.x, npc.y - state.player.y);
    if (d < bestD) { best = npc; bestD = d; }
  }
  return best;
}

function interact() {
  if (state.dialogue) { advanceDialogue(); return; }
  if (state.showMap) return;
  const p = state.player;
  const quest = state.quest;

  // Dismount / go ashore.
  if (p.mount === 'horse') {
    p.mount = 'foot';
    state.horse.x = p.x - p.dir * 44; state.horse.y = p.y + 18; state.horse.dir = p.dir;
    toast('You pat Biscuit and step down', 1.8);
    return;
  }
  if (p.mount === 'boat') {
    // Step ashore if land is near.
    for (const [dx, dy] of [[70, 0], [-70, 0], [0, 70], [0, -70], [52, 52], [-52, 52], [52, -52], [-52, -52]]) {
      if (!isBlocked(p.x + dx, p.y + dy, false) && !isWater(p.x + dx, p.y + dy)) {
        state.boat.x = p.x; state.boat.y = p.y; state.boat.dir = p.dir;
        p.x += dx; p.y += dy; p.mount = 'foot';
        sfx.splash();
        toast('Ashore. The boat waits where you left her', 2);
        return;
      }
    }
    toast('Too far from shore to step off', 1.8);
    return;
  }

  // Talk.
  const npc = nearestNpc();
  if (npc) {
    npc.dir = p.x >= npc.x ? 1 : -1;
    if (quest && quest.id === 'shrine' && npc.id === 'odo' && !state.shrineTalked) {
      state.shrineTalked = true;
      openDialogue(quest.lines);
    } else if (quest && quest.talkTo === npc.id && quest.lines && quest.id !== 'shrine') {
      openDialogue(quest.lines, () => {
        if (quest.id === 'mira' && state.shardsTaken < 3) return;
        advanceQuest();
      });
    } else {
      const lines = SMALL_TALK[npc.id] || [[npc.name, 'Fine day in the vale.']];
      openDialogue([lines[Math.floor(Math.random() * lines.length)]]);
    }
    return;
  }

  // Braziers.
  for (const b of BRAZIERS) {
    if (!b.lit && Math.hypot(b.x - p.x, b.y - p.y) < 86) {
      b.lit = true;
      sfx.ignite();
      burst(b.x, b.y - 16, '#ffb84d', 22, 110);
      const lit = BRAZIERS.filter((x) => x.lit).length;
      toast(`Brazier lit — ${lit} / 3`);
      if (quest && quest.id === 'shrine') {
        state.progress = lit;
        if (lit >= 3) setTimeout(advanceQuest, 600);
      }
      save();
      return;
    }
  }

  // The beacon.
  if (Math.hypot(2860 - p.x, 430 - p.y) < 150 && !state.beaconLit) {
    state.beaconLit = true;
    sfx.beacon();
    burst(2860, 160, '#ffd166', 60, 240);
    burst(p.x, p.y - 30, '#ffb84d', 30, 160);
    if (quest && quest.id === 'tower') {
      state.progress = 1;
      setTimeout(() => { advanceQuest(); state.won = true; }, 900);
    } else {
      state.won = true;
    }
    save();
    return;
  }

  // Mount the horse.
  if (Math.hypot(state.horse.x - p.x, state.horse.y - p.y) < 96) {
    p.mount = 'horse';
    p.x = state.horse.x; p.y = state.horse.y - 6; p.dir = state.horse.dir;
    sfx.hoof();
    toast('Riding Biscuit — Shift to gallop, E to dismount', 2.4);
    return;
  }
  // Board the boat.
  if (Math.hypot(state.boat.x - p.x, state.boat.y - p.y) < 120) {
    p.mount = 'boat';
    p.x = state.boat.x; p.y = state.boat.y; p.dir = state.boat.dir;
    sfx.splash();
    toast('Sailing — steer with WASD, E to step ashore', 2.4);
    return;
  }
}

function swing() {
  const p = state.player;
  if (p.swingCd > 0 || state.dialogue || state.showMap) return;
  p.swing = 0.28;
  p.swingCd = 0.42;
  sfx.swing();
  for (const wolf of state.wolves) {
    if (wolf.hp <= 0) continue;
    const dx = wolf.x - p.x, dy = wolf.y - p.y;
    if (Math.hypot(dx, dy) < 104 && Math.sign(dx || p.dir) === p.dir) {
      wolf.hp--;
      wolf.x += p.dir * 46;
      wolf.state = 'flee';
      wolf.timer = 1.6;
      sfx.hit();
      burst(wolf.x, wolf.y - 14, '#ffd98a', 12, 120);
      if (wolf.hp <= 0) {
        state.wolvesDown++;
        burst(wolf.x, wolf.y - 10, '#a8e6ff', 26, 150);
        toast('Wolf driven off!');
        if (state.quest && state.quest.id === 'wolves') {
          state.progress++;
          if (state.progress >= 3) setTimeout(advanceQuest, 600);
        }
        save();
      }
    }
  }
}

// ---- Update -------------------------------------------------------------------
function update(dt, t) {
  const p = state.player;

  // Clock and weather.
  state.timeOfDay = (state.timeOfDay + dt / 420) % 1; // a full day in 7 minutes
  state.weatherTimer -= dt;
  if (state.weatherTimer <= 0) {
    state.weatherTimer = 55 + Math.random() * 70;
    state.rainTarget = Math.random() < 0.3 ? 0.85 : 0;
    if (state.rainTarget > 0) toast('Rain sweeps over the vale…', 2.4);
  }
  state.rain += (state.rainTarget - state.rain) * Math.min(1, dt * 0.5);
  ambient(dt, daylightAt(state.timeOfDay));

  if (state.started && !state.won) state.elapsed += dt;

  // Movement.
  let mx = 0, my = 0;
  if (!state.dialogue && !state.showMap && state.started) {
    if (keys.has('a') || keys.has('arrowleft')) mx -= 1;
    if (keys.has('d') || keys.has('arrowright')) mx += 1;
    if (keys.has('w') || keys.has('arrowup')) my -= 1;
    if (keys.has('s') || keys.has('arrowdown')) my += 1;
  }
  const len = Math.hypot(mx, my) || 1;
  mx /= len; my /= len;
  const running = (keys.has('shift')) && p.stamina > 0.02 && (mx || my);
  const baseSpeed = p.mount === 'horse' ? (running ? 430 : 300)
    : p.mount === 'boat' ? 252
    : (running ? 308 : 196);
  if (running && p.mount === 'foot') p.stamina = Math.max(0, p.stamina - dt * 0.24);
  else p.stamina = Math.min(1, p.stamina + dt * 0.16);

  const accel = p.mount === 'boat' ? 2.2 : 9;
  p.vx += (mx * baseSpeed - p.vx) * Math.min(1, dt * accel);
  p.vy += (my * baseSpeed * 0.82 - p.vy) * Math.min(1, dt * accel);
  if (Math.abs(p.vx) > 14) p.dir = p.vx > 0 ? 1 : -1;

  const onBoat = p.mount === 'boat';
  const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt;
  if (!isBlocked(nx, p.y, onBoat)) p.x = nx; else p.vx *= 0.4;
  if (!isBlocked(p.x, ny, onBoat)) p.y = ny; else p.vy *= 0.4;
  p.x = Math.max(36, Math.min(WORLD.w - 36, p.x));
  p.y = Math.max(36, Math.min(WORLD.h - 36, p.y));

  const speed = Math.hypot(p.vx, p.vy);
  if (speed > 24) {
    p.walk += dt * (p.mount === 'horse' ? 11 : 9.5) * (speed / 220);
    p.stepAcc += speed * dt;
    if (p.stepAcc > 120) {
      p.stepAcc = 0;
      if (p.mount === 'horse') sfx.hoof();
      else if (p.mount === 'boat') sfx.splash();
      else sfx.step();
    }
    if (p.mount === 'boat' && Math.random() < dt * 9) {
      state.particles.push({
        x: p.x - p.dir * 44, y: p.y + 14, vx: -p.vx * 0.24, vy: 18,
        life: 0.8, maxLife: 0.8, size: 3.4, color: 'rgba(225,248,255,0.9)',
      });
    }
  }
  if (p.mount === 'horse') { state.horse.x = p.x; state.horse.y = p.y + 6; state.horse.dir = p.dir; state.horse.walk = p.walk; }
  if (p.mount === 'boat') { state.boat.x = p.x; state.boat.y = p.y; state.boat.dir = p.dir; }
  p.swing = Math.max(0, p.swing - dt);
  p.swingCd = Math.max(0, p.swingCd - dt);
  p.hurtCd = Math.max(0, p.hurtCd - dt);

  // NPCs amble around their homes.
  for (const npc of state.npcs) {
    if (!npc.wander) { npc.walk = 0; continue; }
    const a = t * 0.24 + npc.phase;
    const tx = npc.homeX + Math.cos(a) * npc.wander;
    const ty = npc.homeY + Math.sin(a * 1.31) * npc.wander * 0.55;
    const dx = tx - npc.x, dy = ty - npc.y;
    const d = Math.hypot(dx, dy);
    if (d > 6) {
      npc.x += dx / d * 44 * dt;
      npc.y += dy / d * 44 * dt;
      npc.dir = dx >= 0 ? 1 : -1;
      npc.walk += dt * 7;
    } else npc.walk = 0;
  }

  // Wolves prowl, chase and bite; a good swing sends them fleeing.
  for (const wolf of state.wolves) {
    if (wolf.hp <= 0) continue;
    wolf.timer -= dt;
    wolf.biteCd = Math.max(0, wolf.biteCd - dt);
    const dx = p.x - wolf.x, dy = p.y - wolf.y;
    const dist = Math.hypot(dx, dy);
    let tx = wolf.homeX + Math.sin(t * 0.4 + wolf.homeX) * 150;
    let ty = wolf.homeY + Math.cos(t * 0.33 + wolf.homeY) * 90;
    let speedW = 62;
    if (wolf.state === 'flee' && wolf.timer > 0) {
      tx = wolf.x - dx; ty = wolf.y - dy; speedW = 250;
    } else if (dist < 330 && p.mount !== 'boat' && state.started) {
      wolf.state = 'chase';
      tx = p.x; ty = p.y; speedW = 178;
      if (dist < 52 && wolf.biteCd <= 0 && p.hurtCd <= 0) {
        wolf.biteCd = 1.1;
        p.hurtCd = 0.9;
        p.hp--;
        sfx.hurt();
        burst(p.x, p.y - 20, '#ff6b6b', 14, 130);
        if (p.hp <= 0) {
          p.hp = 5; p.x = 760; p.y = 1260; p.mount = 'foot';
          toast('You wake by the town fountain, lantern still lit');
        } else {
          toast(`A wolf snaps at you! ♥ ${p.hp} left`, 1.8);
        }
      }
    } else wolf.state = 'prowl';
    const wx = tx - wolf.x, wy = ty - wolf.y;
    const wd = Math.hypot(wx, wy) || 1;
    if (wd > 14) {
      const stepX = wolf.x + wx / wd * speedW * dt;
      const stepY = wolf.y + wy / wd * speedW * dt;
      if (!isBlocked(stepX, wolf.y, false)) wolf.x = stepX;
      if (!isBlocked(wolf.x, stepY, false)) wolf.y = stepY;
      wolf.dir = wx >= 0 ? 1 : -1;
      wolf.walk += dt * (speedW > 120 ? 13 : 7);
    }
  }

  // Shard pickup.
  for (const shard of state.shards) {
    if (shard.taken) continue;
    if (Math.hypot(shard.x - p.x, shard.y - p.y) < 58) {
      shard.taken = true;
      state.shardsTaken++;
      sfx.shard();
      burst(shard.x, shard.y - 18, '#ffb84d', 26, 170);
      toast(`◆ Ember shard gathered — ${state.shardsTaken} / 12`);
      if (state.quest && state.quest.id === 'shards') {
        state.progress = Math.min(3, state.shardsTaken);
        if (state.shardsTaken >= 3) setTimeout(advanceQuest, 500);
      }
      save();
    }
  }

  // Particles.
  for (const pt of state.particles) {
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 190 * dt;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);

  // Context prompt.
  state.prompt = null;
  if (state.started && !state.dialogue && !state.showMap && !state.won) {
    const npc = nearestNpc();
    if (p.mount === 'horse') state.prompt = 'E — Dismount Biscuit';
    else if (p.mount === 'boat') state.prompt = 'E — Step ashore';
    else if (npc) state.prompt = `E — Talk to ${npc.name}`;
    else if (BRAZIERS.some((b) => !b.lit && Math.hypot(b.x - p.x, b.y - p.y) < 86)) state.prompt = 'E — Light the brazier';
    else if (!state.beaconLit && Math.hypot(2860 - p.x, 430 - p.y) < 150) state.prompt = 'E — Relight the Starspire beacon';
    else if (Math.hypot(state.horse.x - p.x, state.horse.y - p.y) < 96) state.prompt = 'E — Ride Biscuit the horse';
    else if (Math.hypot(state.boat.x - p.x, state.boat.y - p.y) < 120) state.prompt = 'E — Board the boat';
  }
}

// ---- Frame ----------------------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;
  const w = innerWidth, h = innerHeight;

  if (!shot) update(dt, t);
  else {
    // Screenshot scenes still breathe: water, windmill, moths.
    for (const npc of state.npcs) npc.walk = 0;
  }

  // Camera: follow the player, look a little toward the mouse; title pans.
  let focusX = state.player.x, focusY = state.player.y;
  if (!state.started) {
    focusX = 900 + Math.sin(t * 0.07) * 420;
    focusY = 1050 + Math.cos(t * 0.05) * 260;
  } else if (!shot) {
    focusX += (mouse.x - w / 2) * 0.14;
    focusY += (mouse.y - h / 2) * 0.14;
  }
  const camX = Math.max(0, Math.min(WORLD.w - w, focusX - w / 2));
  const camY = Math.max(0, Math.min(WORLD.h - h, focusY - h / 2));
  const view = { camX, camY, w, h };

  drawScene(g, view, state, terrain, t);
  if (state.started) drawHud(g, view, state, terrain, t);
  if (state.showMap) drawMap(g, view, state, terrain, t);
  if (state.dialogue) drawDialogue(g, view, state.dialogue);
  if (!state.started) drawTitle(g, view, state, t);
  if (state.won) drawWin(g, view, state, t);

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A tiny handle for automated checks; harmless in play.
window.__emberfall = { state, version: '1.0.0' };
