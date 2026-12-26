// main.js — Emberfall Vale: game state, movement on foot / horseback / boat,
// combat, quests, weather and the day-night cycle over one big open vale.

import {
  WORLD, NPCS, SHARDS, BRAZIERS, WOLF_DENS, HERBS, ALPHA_DEN, WAYSTONES,
  isWater, isBlocked, paintTerrain,
} from './world.js';
import { QUESTS, SMALL_TALK } from './quests.js';
import {
  drawScene, drawHud, drawMap, drawDialogue, drawTitle, drawWin, daylightAt,
} from './render.js';
import { sfx, ambient, setMuted, isMuted } from './audio.js';
import {
  createExplorationState, updateLandmarkDiscovery, updateStarMotes,
  updateEmberFox, castFishingLine, updateFishing, nearestFishingSpot,
  drawExplorationJournal,
} from './systems.js';
import { createWildlife, updateWildlife } from './wildlife.js';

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
  herbsHeld: 0,
  tonics: 1,
  alphaDown: false,
  hitstop: 0,
  shake: 0,
  beaconLit: false,
  particles: [],
  player: {
    x: 760, y: 1260, vx: 0, vy: 0, dir: 1, walk: 0,
    hp: 5, stamina: 1, mount: 'foot', swing: 0, swingCd: 0, hurtCd: 0, stepAcc: 0,
    hurtFlash: 0, combo: 0, comboTimer: 0,
    dodgeT: 0, dodgeCd: 0, dodgeVx: 0, dodgeVy: 0,
  },
  horse: { x: 668, y: 1330, dir: 1, walk: 0 },
  boat: { x: 2360, y: 1960, dir: 1 },
  npcs: NPCS.map((n) => ({ ...n, homeX: n.x, homeY: n.y, dir: 1, walk: 0, phase: Math.random() * 9 })),
  shards: SHARDS.map((s) => ({ ...s })),
  herbs: HERBS.map((s) => ({ ...s })),
  wolves: [],
  waystones: WAYSTONES,
  wildlife: createWildlife(),
  floaters: [],
  explore: createExplorationState(),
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
        hp: 3, maxHp: 3, state: 'prowl', timer: Math.random() * 3, biteCd: 0,
        flash: 0, vx: 0, vy: 0, lungeCd: 1 + Math.random() * 2,
      });
    }
  }
  // The Alpha: a boss with a charge attack, dens east of Whisper Grove.
  state.wolves.push({
    x: ALPHA_DEN.x, y: ALPHA_DEN.y, homeX: ALPHA_DEN.x, homeY: ALPHA_DEN.y,
    dir: -1, walk: 0, hp: 12, maxHp: 12, alpha: true,
    state: 'prowl', timer: 0, biteCd: 0, flash: 0, vx: 0, vy: 0, lungeCd: 2,
  });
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
      herbsHeld: state.herbsHeld, tonics: state.tonics, alphaDown: state.alphaDown,
      herbs: state.herbs.map((s) => s.taken),
      braziers: BRAZIERS.map((b) => b.lit),
      x: state.player.x, y: state.player.y, elapsed: state.elapsed,
      motes: state.explore.motes.map((m) => m.taken),
      motesTaken: state.explore.motesTaken,
      discovered: [...state.explore.discovered],
      fishCaught: state.explore.fishCaught,
      waystones: state.waystones.map((w) => w.lit),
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
    state.herbsHeld = data.herbsHeld || 0;
    state.tonics = data.tonics ?? 1;
    state.alphaDown = !!data.alphaDown;
    (data.herbs || []).forEach((taken, i) => { if (state.herbs[i]) state.herbs[i].taken = !!taken; });
    (data.motes || []).forEach((taken, i) => { if (state.explore.motes[i]) state.explore.motes[i].taken = !!taken; });
    state.explore.motesTaken = data.motesTaken || 0;
    state.explore.discovered = new Set(data.discovered || []);
    state.explore.fishCaught = data.fishCaught || 0;
    (data.waystones || []).forEach((lit, i) => { if (state.waystones[i]) state.waystones[i].lit = !!lit; });
    if (state.alphaDown) {
      const alpha = state.wolves.find((wolf) => wolf.alpha);
      if (alpha) alpha.hp = 0;
    }
    return true;
  } catch { return false; }
}
state.hasSave = load();

// ---- Screenshot presets: real scenes, staged for the dossier ---------------
if (shot) {
  state.started = true;
  const presets = {
    1: () => { // Cover: market day at golden dusk, lanterns lit, horse at hand.
      state.player.x = 695; state.player.y = 1275; state.player.dir = 1;
      state.horse.x = 640; state.horse.y = 1360;
      state.timeOfDay = 0.735; state.questIndex = 1; state.progress = 1;
      state.shardsTaken = 1; state.shards[0].taken = true;
      state.herbsHeld = 2; state.tonics = 1;
      state.explore.motesTaken = 7; state.explore.fishCaught = 3;
      state.explore.discovered = new Set(['town', 'windmill', 'shrine', 'farm', 'grove']);
      state.explore.fox.x = 650; state.explore.fox.y = 1320; state.explore.fox.dir = 1;
      state.explore.motes.forEach((m, i) => { m.taken = i < 5; });
      state.waystones.forEach((w, i) => { w.lit = i < 2; });
    },
    2: () => { // Sailing the lake at dawn over the glowing sunken ruins.
      state.player.x = 2520; state.player.y = 1720; state.player.dir = 1;
      state.player.mount = 'boat';
      state.boat.x = 2520; state.boat.y = 1720;
      state.timeOfDay = 0.285; state.questIndex = 5; state.progress = 0;
      state.shardsTaken = 6; state.herbsHeld = 3; state.tonics = 2;
      state.explore.motesTaken = 13; state.explore.fishCaught = 8;
      state.explore.discovered = new Set(['town','windmill','shrine','farm','grove','harbor','ruins','falls']);
      state.explore.fox.x = 2265; state.explore.fox.y = 2045; state.explore.fox.dir = 1;
      state.waystones.forEach((w, i) => { w.lit = i < 5; });
    },
    3: () => { // Night battle: staff mid-swing against the Alpha and its pack.
      state.player.x = 2440; state.player.y = 660; state.player.dir = 1;
      state.player.swing = 0.16;
      state.horse.x = 2300; state.horse.y = 760;
      state.timeOfDay = 0.94; state.questIndex = 3; state.progress = 1;
      state.shardsTaken = 5; state.herbsHeld = 1; state.tonics = 2;
      state.explore.motesTaken = 11; state.explore.fishCaught = 5;
      state.explore.discovered = new Set(['town','windmill','shrine','farm','grove','hollow','falls']);
      state.explore.fox.x = 2380; state.explore.fox.y = 730; state.explore.fox.dir = 1;
      const alpha = state.wolves.find((wolf) => wolf.alpha);
      if (alpha) { alpha.x = 2565; alpha.y = 640; alpha.dir = -1; alpha.hp = 8; alpha.state = 'windup'; alpha.flash = 0.12; }
      state.wolves[4].x = 2330; state.wolves[4].y = 580; state.wolves[4].dir = 1; state.wolves[4].state = 'chase';
      state.wolves[5].x = 2360; state.wolves[5].y = 760; state.wolves[5].dir = 1; state.wolves[5].hp = 2;
      state.waystones.forEach((w, i) => { w.lit = i < 4; });
      state.floaters.push({ x: 2520, y: 560, text: 'COUNTER ×2!', color: '#ffd166', life: 1, maxLife: 1, big: true });
      state.floaters.push({ x: 2440, y: 600, text: '-2', color: '#ffffff', life: 1, maxLife: 1 });
      for (let i = 0; i < 26; i++) {
        state.particles.push({
          x: 2500 + (Math.random() - 0.5) * 130, y: 620 + (Math.random() - 0.5) * 90,
          vx: 0, vy: 0, life: 0.9, maxLife: 0.9,
          size: 2.6 + Math.random() * 3.4, color: i % 3 ? '#ffd98a' : '#ff9e6b',
        });
      }
    },
    4: () => { // Finale: the Starspire beacon relit, beam sweeping the snow.
      state.player.x = 2720; state.player.y = 472; state.player.dir = 1;
      state.horse.x = 2620; state.horse.y = 590;
      state.timeOfDay = 0.9; state.questIndex = 6; state.progress = 1;
      state.shardsTaken = 9; state.beaconLit = true;
      state.herbsHeld = 4; state.tonics = 3;
      state.explore.motesTaken = 21; state.explore.fishCaught = 12;
      state.explore.discovered = new Set(['town','windmill','shrine','farm','grove','harbor','ruins','falls','hollow','tower','stones','springs']);
      state.explore.fox.x = 2660; state.explore.fox.y = 540; state.explore.fox.dir = 1;
      state.waystones.forEach((w) => { w.lit = true; });
      for (let i = 0; i < 40; i++) {
        state.particles.push({
          x: 2860 + (Math.random() - 0.5) * 420, y: 200 + Math.random() * 260,
          vx: 0, vy: 0, life: 0.9, maxLife: 0.9,
          size: 2.4 + Math.random() * 3.2,
          color: ['#ffd166', '#ff9e6b', '#a8e6ff'][i % 3],
        });
      }
    },
  };
  (presets[shot] || presets[1])();
  if (shot !== '3') for (const wolf of state.wolves) { wolf.x = wolf.homeX; wolf.y = wolf.homeY; }
  if (shot === '4') for (const wolf of state.wolves) { wolf.x = 1400; wolf.y = 220; }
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
  if (key === 'j') { state.explore.showJournal = !state.explore.showJournal; sfx.talk(); }
  if (key === 'f') {
    const wolfNear = state.wolves.some((wolf) => wolf.hp > 0
      && Math.hypot(wolf.x - state.player.x, wolf.y - state.player.y) < 340);
    if (state.explore.fishing || (!wolfNear && nearestFishingSpot(state))) {
      if (castFishingLine(state, toast, burst, sfx)) save();
    } else dodgeRoll();
  }
  if (key === 'escape') { state.showMap = false; state.dialogue = null; state.explore.showJournal = false; }
  if (key === 'n') { setMuted(!isMuted()); toast(isMuted() ? 'Sound off' : 'Sound on', 1.6); }
  if (key === 'e') interact();
  if (key === 'c') craftTonic();
  if (key === 'q') drinkTonic();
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

  // Waystones: light one to heal fully and mark the route.
  for (const w of state.waystones) {
    if (Math.hypot(w.x - p.x, w.y - p.y) < 92) {
      if (!w.lit) {
        w.lit = true;
        p.hp = 5;
        sfx.beacon();
        burst(w.x, w.y - 60, '#ffd166', 36, 200);
        burst(w.x, w.y - 30, '#a8e6ff', 24, 140);
        const lit = state.waystones.filter((x) => x.lit).length;
        toast(`⛩ ${w.name} lit — ${lit} / 8 waystones · ♥ fully restored`, 3.6);
        floater(w.x, w.y - 110, '♥ +FULL', '#ffb0c8', true);
      } else if (p.hp < 5) {
        p.hp = 5;
        sfx.shard();
        burst(p.x, p.y - 30, '#ffb0c8', 22, 120);
        toast(`⛩ You rest at the ${w.name} — ♥ fully restored`, 2.8);
      } else {
        toast(`⛩ ${w.name} — its light steadies the road`, 2.2);
      }
      save();
      return;
    }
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

// Dodge roll: a burst of speed with i-frames. Roll through a wolf's
// lunge, then strike it while it flashes ! for double counter damage.
function dodgeRoll() {
  const p = state.player;
  if (p.dodgeCd > 0 || p.mount !== 'foot' || state.dialogue || state.showMap) return;
  let mx = 0, my = 0;
  if (keys.has('a') || keys.has('arrowleft')) mx -= 1;
  if (keys.has('d') || keys.has('arrowright')) mx += 1;
  if (keys.has('w') || keys.has('arrowup')) my -= 1;
  if (keys.has('s') || keys.has('arrowdown')) my += 1;
  if (!mx && !my) mx = p.dir;
  const len = Math.hypot(mx, my) || 1;
  p.dodgeVx = mx / len * 660;
  p.dodgeVy = my / len * 540;
  p.dodgeT = 0.3;
  p.dodgeCd = 0.85;
  p.hurtCd = Math.max(p.hurtCd, 0.48); // i-frames through the roll
  p.dir = mx >= 0 ? 1 : -1;
  sfx.swing();
  burst(p.x, p.y + 8, 'rgba(255,240,210,0.9)', 10, 90);
}

function floater(x, y, text, color = '#ffffff', big = false) {
  state.floaters.push({ x, y, text, color, life: 1, maxLife: 1, big });
}

function craftTonic() {
  if (state.herbsHeld >= 3) {
    state.herbsHeld -= 3;
    state.tonics++;
    sfx.shard();
    burst(state.player.x, state.player.y - 30, '#a8ecc8', 18, 110);
    toast(`🧪 Tonic crafted — ${state.tonics} in your satchel (Q to drink)`);
    save();
  } else {
    toast(`Need 3 moonherbs to craft — you have ${state.herbsHeld}. They glow silver-green`, 2.6);
  }
}

function drinkTonic() {
  const p = state.player;
  if (state.tonics <= 0) { toast('No tonics — gather 3 moonherbs and press C', 2.4); return; }
  if (p.hp >= 5) { toast('Already at full health', 1.6); return; }
  state.tonics--;
  p.hp = Math.min(5, p.hp + 2);
  sfx.shard();
  burst(p.x, p.y - 26, '#ffb0c8', 20, 100);
  toast(`🧪 Warmth spreads — ♥ ${p.hp} / 5`);
  save();
}

// Combat feel: generous arc, aim assist, knockback with physics, hit flash,
// hitstop + screen shake on connect, combo counter, clear kill feedback.
function swing() {
  const p = state.player;
  if (p.swingCd > 0 || state.dialogue || state.showMap) return;
  p.swing = 0.3;
  p.swingCd = 0.34;
  // Aim assist: face the nearest living wolf in reach before swinging.
  let nearest = null, nearestD = 190;
  for (const wolf of state.wolves) {
    if (wolf.hp <= 0) continue;
    const d = Math.hypot(wolf.x - p.x, wolf.y - p.y);
    if (d < nearestD) { nearestD = d; nearest = wolf; }
  }
  if (nearest) p.dir = nearest.x >= p.x ? 1 : -1;
  sfx.swing();
  let hits = 0;
  for (const wolf of state.wolves) {
    if (wolf.hp <= 0) continue;
    const dx = wolf.x - p.x, dy = wolf.y - p.y;
    const dist = Math.hypot(dx, dy);
    const reach = wolf.alpha ? 168 : 138;
    const inArc = Math.sign(dx || p.dir) === p.dir || dist < 62;
    if (dist < reach && inArc) {
      hits++;
      const counter = wolf.state === 'windup' || wolf.state === 'lunge';
      const dmg = counter ? 2 : 1; // strike a flashing wolf: double damage
      wolf.hp -= dmg;
      floater(wolf.x, wolf.y - 52, counter ? 'COUNTER ×2!' : `-${dmg}`,
        counter ? '#ffd166' : '#ffffff', counter);
      if (counter) state.hitstop = Math.max(state.hitstop, 0.09);
      wolf.flash = 0.22;
      const kb = wolf.alpha ? 260 : 430;
      wolf.vx = (dx / (dist || 1)) * kb + p.dir * 120;
      wolf.vy = (dy / (dist || 1)) * kb * 0.7;
      wolf.state = wolf.alpha ? 'chase' : 'stunned';
      wolf.timer = wolf.alpha ? 0.35 : 0.85;
      burst(wolf.x, wolf.y - 16, '#ffd98a', 16, 170);
      burst(wolf.x, wolf.y - 16, '#fff3c4', 8, 90);
      if (wolf.hp <= 0) {
        state.wolvesDown++;
        burst(wolf.x, wolf.y - 10, '#a8e6ff', 34, 190);
        burst(wolf.x, wolf.y - 10, '#ffd166', 22, 140);
        if (wolf.alpha) {
          state.alphaDown = true;
          state.tonics += 2;
          toast('☠ THE ALPHA IS DRIVEN OFF! +2 tonics from its hoard', 4.2);
          sfx.beacon();
        } else {
          toast('Wolf driven off!');
        }
        if (state.quest && state.quest.id === 'wolves' && !wolf.alpha) {
          state.progress++;
          if (state.progress >= 3) setTimeout(advanceQuest, 600);
        }
        save();
      }
    }
  }
  if (hits > 0) {
    sfx.hit();
    state.hitstop = 0.055;               // brief freeze sells the impact
    state.shake = Math.min(9, 4 + hits * 2.4);
    p.combo = p.comboTimer > 0 ? p.combo + hits : hits;
    p.comboTimer = 2.2;
    if (p.combo >= 3) toast(`⚔ ${p.combo}-hit combo!`, 1.4);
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

  p.dodgeT = Math.max(0, p.dodgeT - dt);
  p.dodgeCd = Math.max(0, p.dodgeCd - dt);
  const accel = p.mount === 'boat' ? 2.2 : 9;
  if (p.dodgeT > 0) {
    p.vx = p.dodgeVx; p.vy = p.dodgeVy;
    if (Math.random() < dt * 40) {
      state.particles.push({
        x: p.x, y: p.y - 14, vx: -p.vx * 0.12, vy: -14,
        life: 0.34, maxLife: 0.34, size: 9, color: 'rgba(168,230,255,0.55)',
      });
    }
  } else {
    p.vx += (mx * baseSpeed - p.vx) * Math.min(1, dt * accel);
    p.vy += (my * baseSpeed * 0.82 - p.vy) * Math.min(1, dt * accel);
  }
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

  // Wolves: prowl -> circle the player -> telegraphed lunge -> retreat.
  // Only one wolf lunges at a time, bites are dodgeable, and a landed
  // swing stuns — fair, readable, and satisfying instead of a mauling.
  const pack = state.wolves.filter((wolf) => wolf.hp > 0
    && Math.hypot(wolf.x - p.x, wolf.y - p.y) < 420 && p.mount !== 'boat' && state.started);
  const lunging = pack.some((wolf) => wolf.state === 'windup' || wolf.state === 'lunge');
  pack.forEach((wolf, idx) => { wolf.slot = idx; });
  for (const wolf of state.wolves) {
    if (wolf.hp <= 0) continue;
    wolf.timer -= dt;
    wolf.biteCd = Math.max(0, wolf.biteCd - dt);
    wolf.lungeCd = Math.max(0, (wolf.lungeCd || 0) - dt);
    wolf.flash = Math.max(0, (wolf.flash || 0) - dt);
    // Knockback physics from staff hits.
    if (Math.abs(wolf.vx) > 4 || Math.abs(wolf.vy) > 4) {
      const kx = wolf.x + wolf.vx * dt, ky = wolf.y + wolf.vy * dt;
      if (!isBlocked(kx, wolf.y, false)) wolf.x = kx;
      if (!isBlocked(wolf.x, ky, false)) wolf.y = ky;
      wolf.vx *= Math.max(0, 1 - dt * 7);
      wolf.vy *= Math.max(0, 1 - dt * 7);
    }
    const dx = p.x - wolf.x, dy = p.y - wolf.y;
    const dist = Math.hypot(dx, dy);
    const aggro = dist < 420 && p.mount !== 'boat' && state.started;
    let tx = wolf.homeX + Math.sin(t * 0.4 + wolf.homeX) * 150;
    let ty = wolf.homeY + Math.cos(t * 0.33 + wolf.homeY) * 90;
    let speedW = 62;

    if (wolf.state === 'stunned' && wolf.timer > 0) {
      speedW = 0; // reeling from your swing — free follow-up
    } else if (wolf.state === 'windup') {
      speedW = 0; // crouched, eyes flashing: the dodge window
      wolf.dir = dx >= 0 ? 1 : -1;
      if (wolf.timer <= 0) {
        wolf.state = 'lunge';
        wolf.timer = 0.34;
        wolf.vx = (dx / (dist || 1)) * (wolf.alpha ? 560 : 470);
        wolf.vy = (dy / (dist || 1)) * (wolf.alpha ? 400 : 340);
        sfx.swing();
      }
    } else if (wolf.state === 'lunge') {
      speedW = 0;
      wolf.walk += dt * 18;
      if (dist < (wolf.alpha ? 74 : 56) && wolf.biteCd <= 0 && p.hurtCd <= 0) {
        wolf.biteCd = 1.6;
        p.hurtCd = 1.5;              // generous i-frames after a bite
        p.hurtFlash = 0.55;
        p.hp--;
        p.vx += (p.x - wolf.x) * 3.2; // shoved clear, not pinned
        p.vy += (p.y - wolf.y) * 2.4;
        state.shake = 8;
        sfx.hurt();
        burst(p.x, p.y - 20, '#ff6b6b', 18, 150);
        if (p.hp <= 0) {
          p.hp = 5; p.x = 760; p.y = 1260; p.mount = 'foot';
          toast('You wake by the town fountain, lantern still lit. Tonics: Q', 3.6);
        } else {
          toast(`Bitten! ♥ ${p.hp} left${state.tonics > 0 ? ' — press Q for a tonic' : ''}`, 2);
        }
      }
      if (wolf.timer <= 0) { wolf.state = 'retreat'; wolf.timer = 1.1; }
    } else if (wolf.state === 'retreat' && wolf.timer > 0 && aggro) {
      tx = wolf.x - dx; ty = wolf.y - dy; speedW = 215; // back off, circle again
    } else if (aggro) {
      wolf.state = 'circle';
      // Take a slot around the player and strafe; keep a respectful ring.
      const ring = wolf.alpha ? 190 : 158;
      const angle = Math.atan2(wolf.y - p.y, wolf.x - p.x)
        + dt * (wolf.slot % 2 ? -0.55 : 0.55);
      tx = p.x + Math.cos(angle) * ring;
      ty = p.y + Math.sin(angle) * ring * 0.78;
      speedW = wolf.alpha ? 205 : 188;
      // One attacker at a time, with a clear wind-up.
      if (!lunging && wolf.lungeCd <= 0 && dist < ring + 46 && dist > 70) {
        wolf.state = 'windup';
        wolf.timer = wolf.alpha ? 0.42 : 0.55;
        wolf.lungeCd = wolf.alpha ? 2.6 : 3.4 + Math.random() * 1.6;
      }
    } else wolf.state = 'prowl';

    const wx = tx - wolf.x, wy = ty - wolf.y;
    const wd = Math.hypot(wx, wy) || 1;
    if (wd > 12 && speedW > 0) {
      const stepX = wolf.x + wx / wd * speedW * dt;
      const stepY = wolf.y + wy / wd * speedW * dt;
      if (!isBlocked(stepX, wolf.y, false)) wolf.x = stepX;
      if (!isBlocked(wolf.x, stepY, false)) wolf.y = stepY;
      wolf.dir = (aggro ? dx : wx) >= 0 ? 1 : -1;
      wolf.walk += dt * (speedW > 120 ? 13 : 7);
    }
  }
  p.hurtFlash = Math.max(0, (p.hurtFlash || 0) - dt);
  p.comboTimer = Math.max(0, (p.comboTimer || 0) - dt);
  if (p.comboTimer <= 0) p.combo = 0;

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

  // Moonherb gathering (walk over them).
  for (const herb of state.herbs) {
    if (herb.taken) continue;
    if (Math.hypot(herb.x - p.x, herb.y - p.y) < 52) {
      herb.taken = true;
      state.herbsHeld++;
      sfx.shard();
      burst(herb.x, herb.y - 16, '#a8ecc8', 16, 110);
      toast(state.herbsHeld >= 3
        ? `🌿 Moonherb gathered — ${state.herbsHeld} held. Press C to craft a tonic!`
        : `🌿 Moonherb gathered — ${state.herbsHeld} / 3 for a tonic`, 2.4);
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

  // Wildlife wanders and startles; damage numbers float and fade.
  if (state.started) updateWildlife(state, dt, t);
  for (const f of state.floaters) { f.life -= dt * 0.85; f.y -= dt * 46; }
  state.floaters = state.floaters.filter((f) => f.life > 0);

  // Exploration systems: discovery, motes, companion, fishing.
  if (state.started && !state.won) {
    updateLandmarkDiscovery(state, toast, burst);
    updateStarMotes(state, dt, t, toast, burst, sfx);
    updateEmberFox(state, dt, t, toast, burst);
    updateFishing(state, dt, toast, sfx);
  }

  // Context prompt.
  state.prompt = null;
  if (state.started && !state.dialogue && !state.showMap && !state.won) {
    const npc = nearestNpc();
    if (p.mount === 'horse') state.prompt = 'E — Dismount Biscuit';
    else if (p.mount === 'boat') state.prompt = 'E — Step ashore';
    else if (state.explore.fishing) state.prompt = state.explore.fishing.phase === 'bite' ? 'F — REEL IT IN!' : '🎣 Waiting for a bite… (F to give up)';
    else if (state.waystones.some((w) => Math.hypot(w.x - p.x, w.y - p.y) < 92)) {
      const w = state.waystones.find((x) => Math.hypot(x.x - p.x, x.y - p.y) < 92);
      state.prompt = w.lit ? `E — Rest at the ${w.name} (heal)` : `E — Light the ${w.name} ⛩`;
    }
    else if (npc) state.prompt = `E — Talk to ${npc.name}`;
    else if (nearestFishingSpot(state)) state.prompt = 'F — Cast a fishing line';
    else if (BRAZIERS.some((b) => !b.lit && Math.hypot(b.x - p.x, b.y - p.y) < 86)) state.prompt = 'E — Light the brazier';
    else if (!state.beaconLit && Math.hypot(2860 - p.x, 430 - p.y) < 150) state.prompt = 'E — Relight the Starspire beacon';
    else if (Math.hypot(state.horse.x - p.x, state.horse.y - p.y) < 96) state.prompt = 'E — Ride Biscuit the horse';
    else if (Math.hypot(state.boat.x - p.x, state.boat.y - p.y) < 120) state.prompt = 'E — Board the boat';
  }
}

// ---- Frame ----------------------------------------------------------------------
let last = performance.now();
function frame(now) {
  let dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (state.hitstop > 0) { state.hitstop -= dt; dt *= 0.12; } // impact freeze
  state.shake = Math.max(0, state.shake - dt * 34);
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
  const shakeX = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
  const shakeY = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
  // A wider lens than v2: the camera frames the distance, so landmarks
  // and the horizon pull the player forward.
  const zoom = 0.84;
  const vw = w / zoom, vh = h / zoom;
  const camX = Math.max(0, Math.min(WORLD.w - vw, focusX - vw / 2)) + shakeX;
  const camY = Math.max(0, Math.min(WORLD.h - vh, focusY - vh / 2)) + shakeY;
  const view = { camX, camY, w, h };

  g.save();
  g.scale(zoom, zoom);
  drawScene(g, { camX, camY, w: vw, h: vh }, state, terrain, t);
  g.restore();
  if (state.started) drawHud(g, view, state, terrain, t);
  if (state.showMap) drawMap(g, view, state, terrain, t);
  if (state.explore.showJournal) drawExplorationJournal(g, view, state);
  if (state.dialogue) drawDialogue(g, view, state.dialogue);
  if (!state.started) drawTitle(g, view, state, t);
  if (state.won) drawWin(g, view, state, t);

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A tiny handle for automated checks; harmless in play.
window.__emberfall = { state, version: '4.0.0' };
