// systems.js — exploration depth for Emberfall Vale: landmark discovery,
// 24 collectible star motes, a fishing minigame, the ember-fox companion
// and the traveller's journal that tracks it all.

import { LANDMARKS, MOTES, FISHING_SPOTS } from './world.js';

export function createExplorationState() {
  return {
    motes: MOTES.map((m) => ({ ...m })),
    motesTaken: 0,
    discovered: new Set(),
    fishCaught: 0,
    fishing: null, // { spot, phase: 'wait'|'bite', timer }
    showJournal: false,
    fox: { x: 720, y: 1330, dir: 1, walk: 0, name: 'Ember' },
  };
}

// Walking near a named place for the first time discovers it: a toast, a
// journal entry, and a permanent mark on the map.
export function updateLandmarkDiscovery(state, toast, burst) {
  const p = state.player;
  for (const lm of LANDMARKS) {
    if (state.explore.discovered.has(lm.id)) continue;
    if (Math.hypot(lm.x - p.x, lm.y - p.y) < 260) {
      state.explore.discovered.add(lm.id);
      toast(`⌂ Discovered ${lm.name} — ${state.explore.discovered.size} / ${LANDMARKS.length} landmarks (J journal)`, 3.6);
      burst(p.x, p.y - 40, '#ffd98a', 24, 150);
    }
  }
}

// Star motes: 24 drifting sparks hidden off the lantern route, rewarding
// detours into every biome. Every 6 motes the lantern burns brighter.
export function updateStarMotes(state, dt, t, toast, burst, sfx) {
  const p = state.player;
  for (const mote of state.explore.motes) {
    if (mote.taken) continue;
    mote.x += Math.sin(t * 0.9 + mote.id * 2.3) * 9 * dt;
    mote.y += Math.cos(t * 1.1 + mote.id * 1.7) * 7 * dt;
    if (Math.hypot(mote.x - p.x, mote.y - p.y) < 54) {
      mote.taken = true;
      state.explore.motesTaken++;
      sfx.shard();
      burst(mote.x, mote.y - 14, '#a8e6ff', 20, 140);
      const n = state.explore.motesTaken;
      toast(n % 6 === 0
        ? `✦ ${n} / 24 star motes — your lantern burns brighter!`
        : `✦ Star mote gathered — ${n} / 24`, 2.4);
    }
  }
}

export function drawStarMotes(g, view, state, t) {
  const { camX, camY, w, h } = view;
  for (const mote of state.explore.motes) {
    if (mote.taken) continue;
    if (mote.x < camX - 60 || mote.x > camX + w + 60 || mote.y < camY - 60 || mote.y > camY + h + 60) continue;
    const bob = Math.sin(t * 2.8 + mote.id * 1.9) * 6;
    const pulse = 0.75 + Math.sin(t * 4 + mote.id) * 0.25;
    const gr = g.createRadialGradient(mote.x, mote.y - 16 + bob, 0, mote.x, mote.y - 16 + bob, 34);
    gr.addColorStop(0, `rgba(168,230,255,${0.55 * pulse})`);
    gr.addColorStop(1, 'rgba(168,230,255,0)');
    g.fillStyle = gr;
    g.beginPath(); g.arc(mote.x, mote.y - 16 + bob, 34, 0, 7); g.fill();
    g.fillStyle = '#eaf7ff';
    g.save(); g.translate(mote.x, mote.y - 16 + bob); g.rotate(t * 1.6 + mote.id);
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 ? 4.5 : 11;
      const a = (i / 8) * Math.PI * 2;
      g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    g.closePath(); g.fill(); g.restore();
  }
}

// Ember the fox: a companion who trots after the lanternkeeper, waits while
// you ride or sail, and digs up a moonherb now and then.
export function updateEmberFox(state, dt, t, toast, burst) {
  const fox = state.explore.fox;
  const p = state.player;
  const tx = p.x - p.dir * 62, ty = p.y + 26;
  const dx = tx - fox.x, dy = ty - fox.y;
  const d = Math.hypot(dx, dy);
  if (d > 320) { fox.x = tx; fox.y = ty; } // never left behind
  else if (d > 26) {
    const speed = Math.min(330, 120 + d * 1.6);
    fox.x += dx / d * speed * dt;
    fox.y += dy / d * speed * dt;
    fox.dir = dx >= 0 ? 1 : -1;
    fox.walk += dt * 13;
  } else fox.walk = 0;
  fox.digTimer = (fox.digTimer || 40) - dt;
  if (fox.digTimer <= 0 && p.mount === 'foot') {
    fox.digTimer = 55 + Math.random() * 50;
    state.herbsHeld++;
    burst(fox.x, fox.y - 10, '#a8ecc8', 14, 90);
    toast(`🦊 Ember dug up a moonherb for you — ${state.herbsHeld} held`, 2.6);
  }
}

export function drawEmberFox(g, state, t) {
  const fox = state.explore.fox;
  const bob = fox.walk ? Math.abs(Math.sin(fox.walk)) * 4 : Math.sin(t * 2.2) * 1.2;
  g.save(); g.translate(fox.x, fox.y - bob); g.scale(fox.dir, 1);
  g.fillStyle = 'rgba(20,30,26,0.3)';
  g.beginPath(); g.ellipse(0, 10 + bob, 22, 6, 0, 0, 7); g.fill();
  // Tail with a cream tip, wagging.
  const wag = Math.sin(t * 6) * 0.22;
  g.save(); g.translate(-18, -8); g.rotate(-0.5 + wag);
  g.fillStyle = '#e07b2e';
  g.beginPath(); g.ellipse(-14, 0, 17, 8, 0.4, 0, 7); g.fill();
  g.fillStyle = '#fff3e0';
  g.beginPath(); g.ellipse(-27, 4, 8, 5.5, 0.4, 0, 7); g.fill();
  g.restore();
  // Legs.
  g.fillStyle = '#b45a20';
  const lp = fox.walk ? Math.sin(fox.walk) * 7 : 0;
  for (const [lx, ph] of [[-12, 0], [12, Math.PI]]) {
    g.fillRect(lx + Math.sin(fox.walk + ph) * (fox.walk ? 5 : 0) - 3, -2, 6, 13);
  }
  void lp;
  // Body and head.
  g.fillStyle = '#e8873a';
  g.beginPath(); g.ellipse(0, -10, 24, 13, 0, 0, 7); g.fill();
  g.fillStyle = '#fff3e0';
  g.beginPath(); g.ellipse(4, -5, 15, 7, 0, 0, 7); g.fill();
  g.fillStyle = '#e8873a';
  g.beginPath(); g.arc(24, -20, 12, 0, 7); g.fill();
  g.beginPath(); // muzzle
  g.moveTo(30, -16); g.lineTo(44, -13); g.lineTo(30, -9); g.closePath(); g.fill();
  g.fillStyle = '#3a2a20';
  g.beginPath(); g.arc(43, -13, 2.6, 0, 7); g.fill(); // nose
  g.beginPath(); g.arc(27, -22, 2.4, 0, 7); g.fill(); // eye
  for (const ex of [16, 27]) { // ears
    g.fillStyle = '#e8873a';
    g.beginPath(); g.moveTo(ex - 5, -28); g.lineTo(ex, -42); g.lineTo(ex + 6, -28); g.closePath(); g.fill();
    g.fillStyle = '#7a3c14';
    g.beginPath(); g.moveTo(ex - 2, -29); g.lineTo(ex, -37); g.lineTo(ex + 3, -29); g.closePath(); g.fill();
  }
  // A tiny lantern on the collar — Ember carries her own light.
  g.strokeStyle = '#5e2a46'; g.lineWidth = 4;
  g.beginPath(); g.arc(19, -15, 9, 0.4, 2.4); g.stroke();
  const flicker = 0.8 + Math.sin(t * 9) * 0.2;
  const gr = g.createRadialGradient(21, -2, 0, 21, -2, 42);
  gr.addColorStop(0, `rgba(255,190,90,${0.5 * flicker})`);
  gr.addColorStop(1, 'rgba(255,190,90,0)');
  g.fillStyle = gr; g.beginPath(); g.arc(21, -2, 42, 0, 7); g.fill();
  g.fillStyle = '#ffca6a'; g.fillRect(16, -8, 10, 12);
  g.strokeStyle = '#6e4a2c'; g.lineWidth = 1.8; g.strokeRect(16, -8, 10, 12);
  g.restore();
}

// Fishing: press F at a jetty or shore. Wait for the bite, press F again
// inside the window. Golden koi are rare and worth a tonic.
export function nearestFishingSpot(state) {
  const p = state.player;
  let best = null, bestD = 150;
  for (const spot of FISHING_SPOTS) {
    const d = Math.hypot(spot.x - p.x, spot.y - p.y);
    if (d < bestD) { best = spot; bestD = d; }
  }
  return best;
}

export function castFishingLine(state, toast, burst, sfx) {
  const ex = state.explore;
  if (ex.fishing) {
    if (ex.fishing.phase === 'bite') {
      const golden = Math.random() < 0.14;
      ex.fishCaught++;
      if (golden) state.tonics++;
      sfx.shard();
      burst(state.player.x + state.player.dir * 60, state.player.y - 30,
        golden ? '#ffd166' : '#a8e6ff', 26, 160);
      toast(golden
        ? `🎣 GOLDEN KOI! Selin trades it for a tonic — ${ex.fishCaught} fish caught`
        : `🎣 Caught a ${['silver dace', 'ember trout', 'moonperch', 'reed carp'][ex.fishCaught % 4]} — ${ex.fishCaught} fish caught`, 3);
    } else {
      toast('Too soon — the fish dart away…', 1.8);
    }
    ex.fishing = null;
    return true;
  }
  const spot = nearestFishingSpot(state);
  if (!spot) return false;
  ex.fishing = { spot, phase: 'wait', timer: 1.6 + Math.random() * 2.6 };
  sfx.splash();
  toast(`🎣 Line cast at ${spot.name}… wait for the bite, then press F!`, 2.6);
  return true;
}

export function updateFishing(state, dt, toast, sfx) {
  const ex = state.explore;
  if (!ex.fishing) return;
  ex.fishing.timer -= dt;
  if (ex.fishing.phase === 'wait' && ex.fishing.timer <= 0) {
    ex.fishing.phase = 'bite';
    ex.fishing.timer = 0.85;
    sfx.hit();
    toast('🎣 BITE! Press F NOW!', 0.9);
  } else if (ex.fishing.phase === 'bite' && ex.fishing.timer <= 0) {
    ex.fishing = null;
    toast('It slipped the hook…', 1.8);
  }
}

export function drawFishingLine(g, state, t) {
  const ex = state.explore;
  if (!ex.fishing) return;
  const p = state.player;
  const bobX = ex.fishing.spot.x + Math.sin(t * 1.8) * 8;
  const bobY = ex.fishing.spot.y + Math.cos(t * 2.3) * 5;
  g.strokeStyle = 'rgba(255,248,232,0.85)'; g.lineWidth = 1.8;
  g.beginPath();
  g.moveTo(p.x + p.dir * 34, p.y - 52);
  g.quadraticCurveTo((p.x + bobX) / 2, Math.min(p.y, bobY) - 60, bobX, bobY);
  g.stroke();
  const bite = ex.fishing.phase === 'bite';
  g.strokeStyle = bite ? '#ffd166' : 'rgba(225,248,255,0.7)';
  g.lineWidth = bite ? 4 : 2.4;
  for (const r of [12, 24]) {
    g.beginPath();
    g.ellipse(bobX, bobY, r + Math.sin(t * 5) * 3, (r + Math.sin(t * 5) * 3) * 0.42, 0, 0, 7);
    g.stroke();
  }
  g.fillStyle = bite ? '#ffd166' : '#e4572e';
  g.beginPath(); g.arc(bobX, bobY - (bite ? 6 : 2), 6, 0, 7); g.fill();
  if (bite) {
    g.fillStyle = '#ffd166'; g.font = 'bold 34px Georgia'; g.textAlign = 'center';
    g.fillText('!', bobX, bobY - 26 + Math.sin(t * 10) * 4);
  }
}

// The traveller's journal (J): every system in the vale on one page.
export function drawExplorationJournal(g, view, state) {
  const { w, h } = view;
  g.fillStyle = 'rgba(10,16,24,0.66)';
  g.fillRect(0, 0, w, h);
  const bw = Math.min(760, w - 80), bh = Math.min(560, h - 90);
  const x = (w - bw) / 2, y = (h - bh) / 2;
  g.fillStyle = '#f2e4c0';
  g.beginPath(); g.roundRect(x, y, bw, bh, 16); g.fill();
  g.strokeStyle = '#a8845a'; g.lineWidth = 4; g.stroke();
  g.textAlign = 'center';
  g.fillStyle = '#4a3826';
  g.font = '700 32px Georgia';
  g.fillText("✦ Traveller's Journal ✦", w / 2, y + 52);
  const ex = state.explore;
  const rows = [
    ['◆ Ember shards', `${state.shardsTaken} / 12`, 'the lantern route'],
    ['✦ Star motes', `${ex.motesTaken} / 24`, 'hidden off every road'],
    ['⌂ Landmarks discovered', `${ex.discovered.size} / ${LANDMARKS.length}`, 'walk close to name a place'],
    ['♞ Wolves driven off', `${state.wolvesDown}`, state.alphaDown ? 'the Alpha too!' : 'the Alpha still prowls'],
    ['🎣 Fish caught', `${ex.fishCaught}`, 'F at a jetty, F on the bite'],
    ['🧪 Tonics crafted & held', `${state.tonics}`, '3 moonherbs + C, Q to drink'],
    ['🦊 Ember the fox', 'at your heels', 'she digs up moonherbs'],
  ];
  g.textAlign = 'left';
  rows.forEach(([label, value, note], i) => {
    const ry = y + 108 + i * 52;
    g.fillStyle = i % 2 ? 'rgba(168,132,90,0.14)' : 'rgba(168,132,90,0.05)';
    g.beginPath(); g.roundRect(x + 36, ry - 32, bw - 72, 44, 9); g.fill();
    g.fillStyle = '#4a3826'; g.font = '700 20px Georgia';
    g.fillText(label, x + 56, ry);
    g.textAlign = 'right'; g.fillStyle = '#8e3b46';
    g.fillText(value, x + bw - 210, ry);
    g.fillStyle = '#7a6248'; g.font = 'italic 16px Georgia';
    g.fillText(note, x + bw - 52, ry);
    g.textAlign = 'left';
  });
  g.textAlign = 'center';
  g.fillStyle = '#7a6248'; g.font = '600 16px Georgia';
  g.fillText('Press J or Esc to close the journal', w / 2, y + bh - 26);
}
