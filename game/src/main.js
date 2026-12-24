// DAWNHAUL — haul the only sun across a frozen night-world.
// The mechanic is the map: the sun-cart thaws a permanent spring behind it,
// towns wake inside its ring, caravans then travel the road you melted.
// STOKE to melt fast and burn coal; BANK to save coal while frost creeps
// back at the edges. Frost-wolves hunt whoever leaves the light.

import { buildWorld, WORLD_W, WORLD_H, CELL, GRID_W, GRID_H, hash2 } from './world.js';
import {
  mix, FROZEN, FROZEN2, SPRING, SPRING2, LAKE_ICE, LAKE_OPEN,
  drawPine, drawRock, drawHouse, drawLandmark, drawShrine,
  drawSun, drawCart, drawHauler, drawWolf, drawVillager, shadow,
} from './art.js';
import { drawHUD, drawBigMap, drawTitle, drawWin } from './hud.js';
import { initAudio, setWind, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const dark = document.createElement('canvas');
const dctx = dark.getContext('2d');
let W = 1280, H = 800;
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  dark.width = W * dpr; dark.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  dctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize); resize();

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');

const st = {
  world: buildWorld(),
  thaw: new Uint8Array(GRID_W * GRID_H),
  t: 0, elapsed: 0, started: false, won: false, mapOpen: false,
  player: { x: 420, y: 3050, dir: -0.6, walkPh: 0, vx: 0, vy: 0 },
  cart: { x: 480, y: 3010, angle: -0.6, speed: 0 },
  onCart: true,
  sun: { temp: 72, mode: 'burn', radius: 260, coalTimer: 0 },
  coal: 14, hearts: 5,
  awakeCount: 0, foundCount: 0, litCount: 0, thawPct: 0, thawedCells: 0,
  nextTown: null, wolves: [], particles: [], caravans: [],
  toast: null, bellCd: 0, biteCd: 0, wolfTimer: 6, waypoint: null,
  cam: { x: 450, y: 3030 }, buttons: {}, shake: 0,
};
st.nextTown = st.world.towns[0];

const keys = {};
let mouse = { x: 0, y: 0 };
window.addEventListener('keydown', e => {
  keys[e.key.toLowerCase()] = true;
  initAudio();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(e.key.toLowerCase())) e.preventDefault();
  if (!st.started && (e.key === 'Enter' || e.key === ' ')) startGame();
  else if (st.won && e.key === 'Enter') location.reload();
  else if (st.started) {
    const k = e.key.toLowerCase();
    if (k === 'e') toggleCart();
    if (k === 'f') setMode('stoke');
    if (k === 'r') setMode(st.sun.mode === 'bank' ? 'burn' : 'bank');
    if (k === 'm' || k === 'escape') st.mapOpen = !st.mapOpen && k === 'm' ? true : false;
    if (k === ' ') ringBell();
  }
});
window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
canvas.addEventListener('mousemove', e => { mouse = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener('mousedown', e => {
  initAudio();
  if (!st.started) { startGame(); return; }
  const b = st.buttons;
  const hit = r => r && e.clientX >= r.x && e.clientX <= r.x + r.w && e.clientY >= r.y && e.clientY <= r.y + r.h;
  if (hit(b.stoke)) { setMode('stoke'); return; }
  if (hit(b.bank)) { setMode(st.sun.mode === 'bank' ? 'burn' : 'bank'); return; }
  // click minimap / world: set a waypoint beacon
  const mx = W - 248, my = 44;
  if (e.clientX >= mx && e.clientX <= mx + 220 && e.clientY >= my && e.clientY <= my + 165) {
    st.waypoint = { x: (e.clientX - mx) / 220 * WORLD_W, y: (e.clientY - my) / 165 * WORLD_H };
  } else {
    st.waypoint = { x: st.cam.x + (e.clientX - W / 2), y: st.cam.y + (e.clientY - H / 2) };
  }
  toast(`Waypoint set — follow the gold diamond`);
});

function startGame() { st.started = true; toast('Hitch the sun. Wake Emberwick first — it is already thawing.'); }
function toast(text, secs = 3.6) { st.toast = { text, until: st.t + secs }; }
function setMode(mode) {
  if (mode === 'stoke' && st.coal <= 0) { toast('No coal! Light ember shrines  or wake a town.'); return; }
  if (st.sun.mode !== mode) { st.sun.mode = mode; mode === 'stoke' ? sfx.stoke() : sfx.bank(); }
}
function toggleCart() {
  if (st.onCart) {
    st.onCart = false;
    st.player.x = st.cart.x + Math.cos(st.cart.angle + 1.57) * 46;
    st.player.y = st.cart.y + Math.sin(st.cart.angle + 1.57) * 46;
    toast('On foot — your lantern thaws a little. The sun stays with the cart.');
  } else if (Math.hypot(st.player.x - st.cart.x, st.player.y - st.cart.y) < 95) {
    st.onCart = true; toast('Hitched. Haul the dawn.');
  } else toast('Too far from the cart to hitch.');
}
function ringBell() {
  if (st.bellCd > 0) return;
  st.bellCd = 3; st.sun.temp = Math.max(4, st.sun.temp - 4);
  sfx.bell();
  for (const w of st.wolves) w.fleeT = Math.max(w.fleeT, 4.5);
  ringFx(st.cart.x, st.cart.y, '#ffd97a');
  toast('The cart bell! Wolves scatter. (−4°)');
}
function ringFx(x, y, color) {
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    st.particles.push({ x, y, vx: Math.cos(a) * 190, vy: Math.sin(a) * 190, life: 0.9, max: 0.9, color, r: 3, kind: 'spark' });
  }
}

// ---- thaw grid ------------------------------------------------------------
const cellAt = (x, y) => {
  const gx = Math.max(0, Math.min(GRID_W - 1, Math.floor(x / CELL)));
  const gy = Math.max(0, Math.min(GRID_H - 1, Math.floor(y / CELL)));
  return st.thaw[gy * GRID_W + gx] / 255;
};
function stampThaw(x, y, radius, amount) {
  const gx0 = Math.max(0, Math.floor((x - radius) / CELL));
  const gx1 = Math.min(GRID_W - 1, Math.floor((x + radius) / CELL));
  const gy0 = Math.max(0, Math.floor((y - radius) / CELL));
  const gy1 = Math.min(GRID_H - 1, Math.floor((y + radius) / CELL));
  for (let gy = gy0; gy <= gy1; gy++) {
    for (let gx = gx0; gx <= gx1; gx++) {
      const cx = gx * CELL + CELL / 2, cy = gy * CELL + CELL / 2;
      const d = Math.hypot(cx - x, cy - y) / radius;
      if (d >= 1) continue;
      const i = gy * GRID_W + gx;
      const before = st.thaw[i];
      const after = Math.max(0, Math.min(255, before + amount * (1 - d * d)));
      st.thaw[i] = after;
      if (before <= 90 && after > 90) st.thawedCells++;
      if (before > 90 && after <= 90) st.thawedCells--;
    }
  }
  st.thawPct = st.thawedCells / (GRID_W * GRID_H) * 100;
}
function thawAlongRoute(uptoTownIdx, radius = 200) {
  const pts = st.world.route.slice(0, uptoTownIdx + 1);
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const steps = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 34);
    for (let s = 0; s <= steps; s++) {
      const x = a.x + (b.x - a.x) * s / steps, y = a.y + (b.y - a.y) * s / steps;
      stampThaw(x + Math.sin(s * 0.7) * 26, y + Math.cos(s * 0.55) * 26, radius, 255);
    }
  }
}

// ---- update ---------------------------------------------------------------
function update(dt) {
  st.t += dt;
  if (!st.started || st.won || st.mapOpen) return;
  st.elapsed += dt;
  st.bellCd = Math.max(0, st.bellCd - dt);
  st.biteCd = Math.max(0, st.biteCd - dt);
  st.shake = Math.max(0, st.shake - dt * 2.2);

  const sun = st.sun;
  // sun economy: stoke burns coal for heat+radius, bank saves both
  if (sun.mode === 'stoke') {
    sun.coalTimer += dt;
    if (sun.coalTimer >= 6) {
      sun.coalTimer = 0;
      if (st.coal > 0) { st.coal--; } else { sun.mode = 'bank'; toast('Out of coal — the sun banks itself. Light ember shrines'); }
    }
    sun.temp = Math.min(100, sun.temp + 5.5 * dt);
  } else if (sun.mode === 'burn') sun.temp = Math.max(4, sun.temp - 0.5 * dt);
  else sun.temp = Math.max(4, sun.temp - 0.16 * dt);
  const base = 130 + sun.temp * 1.7;
  sun.radius = base * (sun.mode === 'stoke' ? 1.9 : sun.mode === 'bank' ? 0.55 : 1);
  setWind(sun.temp / 100);

  // movement: drive the cart (steer + throttle) or walk with the lantern
  const up = keys.w || keys.arrowup, down = keys.s || keys.arrowdown;
  const left = keys.a || keys.arrowleft, right = keys.d || keys.arrowright;
  if (st.onCart) {
    const steer = (left ? -1 : 0) + (right ? 1 : 0);
    const throttle = (up ? 1 : 0) + (down ? -0.55 : 0);
    const onIce = cellAt(st.cart.x, st.cart.y) < 0.25 && st.world.inLake(st.cart.x, st.cart.y);
    const grip = onIce ? 0.45 : 1; // frozen lakes slide — thawed ones slow you more
    st.cart.speed += (throttle * (onIce ? 300 : 345) - st.cart.speed) * Math.min(1, dt * (onIce ? 0.7 : 2.4));
    st.cart.angle += steer * dt * 1.85 * grip * Math.sign(st.cart.speed || 1) *
      Math.min(1, Math.abs(st.cart.speed) / 130 + 0.25);
    st.cart.x += Math.cos(st.cart.angle) * st.cart.speed * dt;
    st.cart.y += Math.sin(st.cart.angle) * st.cart.speed * dt;
    st.player.x = st.cart.x - Math.cos(st.cart.angle) * 6;
    st.player.y = st.cart.y - Math.sin(st.cart.angle) * 6;
    st.player.dir = st.cart.angle;
    if (Math.abs(st.cart.speed) > 60 && Math.random() < dt * 14) {
      st.particles.push({
        x: st.cart.x - Math.cos(st.cart.angle) * 40, y: st.cart.y - Math.sin(st.cart.angle) * 40 + 12,
        vx: -Math.cos(st.cart.angle) * 40 + (Math.random() - 0.5) * 50, vy: -26 - Math.random() * 30,
        life: 0.8, max: 0.8, color: cellAt(st.cart.x, st.cart.y) > 0.4 ? 'rgba(190,220,140,0.8)' : 'rgba(220,236,255,0.9)',
        r: 3 + Math.random() * 4, kind: 'puff',
      });
    }
  } else {
    const dx = (right ? 1 : 0) - (left ? 1 : 0), dy = (down ? 1 : 0) - (up ? 1 : 0);
    const len = Math.hypot(dx, dy) || 1;
    const sp = keys.shift ? 265 : 185;
    if (dx || dy) {
      st.player.x += dx / len * sp * dt;
      st.player.y += dy / len * sp * dt;
      st.player.dir = Math.atan2(dy, dx);
      st.player.walkPh += dt * 11;
    }
    stampThaw(st.player.x, st.player.y, 78, 15 * dt); // lantern thaw
  }
  for (const o of [st.cart, st.player]) {
    o.x = Math.max(50, Math.min(WORLD_W - 50, o.x));
    o.y = Math.max(50, Math.min(WORLD_H - 50, o.y));
  }

  // the sun thaws the world around the cart — permanently
  const rate = sun.mode === 'stoke' ? 95 : sun.mode === 'bank' ? 20 : 52;
  stampThaw(st.cart.x, st.cart.y, sun.radius, rate * dt);
  if (sun.mode === 'bank') {
    // frost creeps back at the spring's edge while you save coal
    for (let i = 0; i < 260; i++) {
      const gx = Math.floor(Math.random() * GRID_W), gy = Math.floor(Math.random() * GRID_H);
      const idx = gy * GRID_W + gx, v = st.thaw[idx];
      if (v > 12 && v < 215) {
        const edge = (gx > 0 && st.thaw[idx - 1] < 12) || (gx < GRID_W - 1 && st.thaw[idx + 1] < 12) ||
                     (gy > 0 && st.thaw[idx - GRID_W] < 12) || (gy < GRID_H - 1 && st.thaw[idx + GRID_W] < 12);
        if (edge) {
          const after = Math.max(0, v - 26 * dt);
          if (v > 90 && after <= 90) st.thawedCells--;
          st.thaw[idx] = after;
        }
      }
    }
    st.thawPct = st.thawedCells / (GRID_W * GRID_H) * 100;
  }

  // ember shrines light inside the ring: +1 coal, +3 degrees
  for (const s of st.world.shrines) {
    if (!s.lit && Math.hypot(s.x - st.cart.x, s.y - st.cart.y) < sun.radius * 0.92) {
      s.lit = true; st.litCount++; st.coal++; sun.temp = Math.min(100, sun.temp + 3);
      sfx.shrine();
      if (st.litCount % 10 === 0) toast(`${st.litCount} ember shrines lit — the road behind you glows.`);
    }
  }
  // landmarks are found by bringing spring to them
  for (const l of st.world.landmarks) {
    if (!l.found && Math.hypot(l.x - st.player.x, l.y - st.player.y) < 165 &&
        (cellAt(l.x, l.y) > 0.18 || Math.hypot(l.x - st.player.x, l.y - st.player.y) < 85)) {
      l.found = true; st.foundCount++; st.coal += 2; sfx.landmark();
      toast(`${l.name} — found in the thaw. (+2 coal)`, 4.2);
    }
  }
  // towns wake when the sun's ring covers their heart
  for (const t of st.world.towns) {
    if (t.awake) { t.wakeT = Math.min(1, t.wakeT + dt * 0.25); continue; }
    if (Math.hypot(t.x - st.cart.x, t.y - st.cart.y) < t.radius * 0.82 && cellAt(t.x, t.y) > 0.3) {
      wakeTown(t);
    }
  }
  st.nextTown = st.world.towns.find(t => !t.awake) || null;
  if (!st.nextTown && !st.won) {
    st.won = true; sfx.win();
    for (let i = 0; i < 140; i++) {
      st.particles.push({
        x: st.cart.x + (Math.random() - 0.5) * 500, y: st.cart.y - 260 + Math.random() * 160,
        vx: (Math.random() - 0.5) * 60, vy: 30 + Math.random() * 70, life: 3.4, max: 3.4,
        color: ['#ffd35c', '#ff9a3c', '#fff3c4', '#a8e08a'][i % 4], r: 3.4, kind: 'spark',
      });
    }
  }

  updateWolves(dt);
  updateCaravans(dt);

  // ambient particles: snow in the frost, embers off the sun, petals in spring
  if (Math.random() < dt * 40) {
    const x = st.cam.x + (Math.random() - 0.5) * W * 1.15;
    const y = st.cam.y + (Math.random() - 0.5) * H * 1.15;
    const thawed = cellAt(x, y) > 0.45;
    st.particles.push({
      x, y: y - 30, vx: thawed ? 22 + Math.random() * 26 : -14 - Math.random() * 22,
      vy: thawed ? 12 + Math.random() * 18 : 46 + Math.random() * 42,
      life: 3.2, max: 3.2, color: thawed ? 'rgba(255,214,170,0.85)' : 'rgba(232,242,255,0.9)',
      r: thawed ? 2.6 : 2.1, kind: 'drift',
    });
  }
  if (Math.random() < dt * (sun.mode === 'stoke' ? 46 : 16)) {
    const a = Math.random() * Math.PI * 2;
    st.particles.push({
      x: st.cart.x + Math.cos(a) * 34, y: st.cart.y - 46 + Math.sin(a) * 20,
      vx: Math.cos(a) * 26, vy: -52 - Math.random() * 46, life: 1.5, max: 1.5,
      color: '#ffb84d', r: 2.4, kind: 'ember',
    });
  }
  for (const p of st.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
  st.particles = st.particles.filter(p => p.life > 0);

  // camera follows whoever holds the light
  const focus = st.onCart ? st.cart : st.player;
  const lookX = focus.x + (st.onCart ? Math.cos(st.cart.angle) * 90 : 0);
  const lookY = focus.y + (st.onCart ? Math.sin(st.cart.angle) * 60 : 0);
  st.cam.x += (lookX - st.cam.x) * Math.min(1, dt * 3.2);
  st.cam.y += (lookY - st.cam.y) * Math.min(1, dt * 3.2);
  st.cam.x = Math.max(W / 2 - 220, Math.min(WORLD_W - W / 2 + 220, st.cam.x));
  st.cam.y = Math.max(H / 2 - 180, Math.min(WORLD_H - H / 2 + 180, st.cam.y));
}

function wakeTown(t) {
  t.awake = true; st.awakeCount++;
  st.coal += 18; st.sun.temp = Math.min(100, st.sun.temp + 25); st.hearts = 5;
  for (const h of t.houses) h.lit = 1;
  sfx.townBell(); ringFx(t.x, t.y, '#ffd35c');
  toast(t.kind === 'spire'
    ? 'DAWNSPIRE WAKES — raise the sun!'
    : `${t.name} wakes! Bells, lit windows, +18 coal. Spring stays here now.`, 5);
  // a caravan starts running the thawed road between awake towns
  const awake = st.world.towns.filter(x => x.awake);
  if (awake.length >= 2) {
    st.caravans.push({ a: awake[awake.length - 2], b: t, u: 0, dir: 1, speed: 0.016 + Math.random() * 0.008 });
  }
}

function updateWolves(dt) {
  st.wolfTimer -= dt;
  const night = st.awakeCount < 12;
  if (night && st.wolfTimer <= 0 && st.wolves.length < 7) {
    st.wolfTimer = 7 + Math.random() * 7;
    const a = Math.random() * Math.PI * 2, d = 780 + Math.random() * 240;
    st.wolves.push({
      x: st.player.x + Math.cos(a) * d, y: st.player.y + Math.sin(a) * d,
      dir: 0, ph: Math.random() * 9, fleeT: 0, growled: false,
    });
  }
  const sunR = st.sun.radius;
  for (const w of st.wolves) {
    w.fleeT = Math.max(0, w.fleeT - dt);
    const dSun = Math.hypot(w.x - st.cart.x, w.y - st.cart.y);
    const dPlayer = Math.hypot(w.x - st.player.x, w.y - st.player.y);
    const fleeing = w.fleeT > 0 || dSun < sunR * 1.02;
    let tx, ty, sp;
    if (fleeing) {
      tx = w.x + (w.x - st.cart.x); ty = w.y + (w.y - st.cart.y); sp = 268;
    } else {
      tx = st.player.x; ty = st.player.y; sp = dPlayer > 420 ? 215 : 252;
      if (dPlayer < 330 && !w.growled) { w.growled = true; sfx.growl(); }
    }
    const want = Math.atan2(ty - w.y, tx - w.x);
    let turn = want - w.dir;
    while (turn > Math.PI) turn -= Math.PI * 2;
    while (turn < -Math.PI) turn += Math.PI * 2;
    w.dir += turn * Math.min(1, dt * 3.4);
    w.x += Math.cos(w.dir) * sp * dt;
    w.y += Math.sin(w.dir) * sp * dt;
    w.ph += dt * 13;
    w.fleeing = fleeing;
    if (!fleeing && dPlayer < 42 && st.biteCd <= 0) {
      st.biteCd = 1.4; st.hearts--; st.shake = 1; sfx.bite();
      st.coal = Math.max(0, st.coal - 2);
      w.fleeT = 2.2;
      toast(st.hearts > 0
        ? 'A frost-wolf! It took 2 coal. Stay in the sun’s ring — or ring the bell (Space).'
        : 'The wolves scatter your coal… you wake at the last lit town.');
      if (st.hearts <= 0) {
        const home = [...st.world.towns].reverse().find(t => t.awake) || st.world.towns[0];
        st.cart.x = home.x + 60; st.cart.y = home.y + 40;
        st.player.x = st.cart.x; st.player.y = st.cart.y;
        st.hearts = 5; st.coal = Math.max(st.coal, 6); st.wolves = [];
        st.cam.x = st.cart.x; st.cam.y = st.cart.y;
      }
    }
  }
  st.wolves = st.wolves.filter(w =>
    Math.hypot(w.x - st.player.x, w.y - st.player.y) < 1500);
}

function updateCaravans(dt) {
  for (const c of st.caravans) {
    c.u += c.dir * c.speed * dt;
    if (c.u > 1) { c.u = 1; c.dir = -1; }
    if (c.u < 0) { c.u = 0; c.dir = 1; }
    // follow the winding road: quadratic bend through the midpoint offset
    const mx = (c.a.x + c.b.x) / 2 + Math.sin(c.a.idx * 2.1) * 90;
    const my = (c.a.y + c.b.y) / 2 + Math.cos(c.b.idx * 1.7) * 90;
    const u = c.u, v = 1 - u;
    c.x = v * v * c.a.x + 2 * v * u * mx + u * u * c.b.x;
    c.y = v * v * c.a.y + 2 * v * u * my + u * u * c.b.y;
    c.angle = Math.atan2(
      2 * v * (my - c.a.y) + 2 * u * (c.b.y - my),
      2 * v * (mx - c.a.x) + 2 * u * (c.b.x - mx)) + (c.dir < 0 ? Math.PI : 0);
  }
}

// ---- render ---------------------------------------------------------------
const groundCanvas = document.createElement('canvas');
groundCanvas.width = GRID_W; groundCanvas.height = GRID_H;
const gctx = groundCanvas.getContext('2d');
const mixArr = (a, b, t) => [
  a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function drawGround(camX, camY) {
  const img = gctx.createImageData(GRID_W, GRID_H);
  const d = img.data;
  for (let gy = 0; gy < GRID_H; gy++) {
    for (let gx = 0; gx < GRID_W; gx++) {
      const x = gx * CELL + 20, y = gy * CELL + 20;
      const thaw = st.thaw[gy * GRID_W + gx] / 255;
      const n = st.world.biome(gx / GRID_W, gy / GRID_H);
      const hsh = hash2(gx, gy);
      let col;
      if (st.world.inLake(x, y)) col = mixArr(LAKE_ICE, LAKE_OPEN, thaw);
      else if (st.world.mountain(x, y)) col = mixArr([52, 66, 102], [104, 98, 92], thaw * 0.7);
      else {
        const frozen = mixArr(FROZEN, FROZEN2, n * 0.42 + hsh * 0.10);
        const spring = mixArr(SPRING, SPRING2, Math.max(0, n - 0.38) * 0.8 + hsh * 0.10);
        col = mixArr(frozen, spring, thaw);
      }
      const i = (gy * GRID_W + gx) * 4;
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
  }
  gctx.putImageData(img, 0, 0);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(groundCanvas, 0, 0, WORLD_W, WORLD_H);
  ctx.restore();
  // spring flowers + ice cracks on the visible cells
  const gx0 = Math.max(0, Math.floor(camX / CELL)), gx1 = Math.min(GRID_W - 1, Math.ceil((camX + W) / CELL));
  const gy0 = Math.max(0, Math.floor(camY / CELL)), gy1 = Math.min(GRID_H - 1, Math.ceil((camY + H) / CELL));
  for (let gy = gy0; gy <= gy1; gy++) {
    for (let gx = gx0; gx <= gx1; gx++) {
      const x = gx * CELL, y = gy * CELL;
      const thaw = st.thaw[gy * GRID_W + gx] / 255;
      const hsh = hash2(gx, gy);
      if (thaw > 0.62 && hsh > 0.55 && !st.world.inLake(x + 20, y + 20)) {
        const fx = x + 6 + hsh * 28, fy = y + 8 + hash2(gy, gx) * 24;
        ctx.fillStyle = ['#ffd35c', '#ff9ec4', '#ffffff', '#c4a8ff'][Math.floor(hsh * 4) % 4];
        for (let p = 0; p < 3; p++) {
          ctx.beginPath();
          ctx.arc(fx + (p - 1) * 7, fy + (p % 2) * 6, 2.3, 0, Math.PI * 2); ctx.fill();
        }
        ctx.strokeStyle = 'rgba(46,110,52,0.8)'; ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(fx - 8, fy + 9); ctx.lineTo(fx - 10, fy + 1);
        ctx.moveTo(fx + 9, fy + 9); ctx.lineTo(fx + 12, fy);
        ctx.stroke();
      } else if (thaw < 0.2 && st.world.inLake(x + 20, y + 20) && hsh > 0.6) {
        ctx.strokeStyle = 'rgba(230,246,255,0.45)'; ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x + 4, y + hsh * 30);
        ctx.lineTo(x + 18, y + 14 + hsh * 12);
        ctx.lineTo(x + 34, y + 6 + hsh * 20);
        ctx.stroke();
      }
    }
  }
}


function render() {
  const camX = st.cam.x - W / 2 + (st.shake ? (Math.random() - 0.5) * 9 * st.shake : 0);
  const camY = st.cam.y - H / 2 + (st.shake ? (Math.random() - 0.5) * 9 * st.shake : 0);
  ctx.fillStyle = '#16223f'; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.translate(-camX, -camY);

  // ground: the 120x90 thaw grid rendered small and scaled up soft, so
  // spring melts into frost as a gradient, not a checkerboard
  drawGround(camX, camY);

  // the golden route guide to the next sleeping town + its beacon
  if (st.nextTown && st.started && !st.won) {
    const t = st.nextTown;
    ctx.strokeStyle = 'rgba(255,205,110,0.55)'; ctx.lineWidth = 3;
    ctx.setLineDash([12, 11]); ctx.lineDashOffset = -st.t * 42;
    ctx.beginPath(); ctx.moveTo(st.cart.x, st.cart.y);
    ctx.quadraticCurveTo((st.cart.x + t.x) / 2, (st.cart.y + t.y) / 2 - 60, t.x, t.y);
    ctx.stroke(); ctx.setLineDash([]);
    const beam = ctx.createLinearGradient(t.x, t.y - 340, t.x, t.y);
    beam.addColorStop(0, 'rgba(255,205,110,0)');
    beam.addColorStop(1, 'rgba(255,205,110,0.4)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(t.x - 13, t.y); ctx.lineTo(t.x - 4, t.y - 340);
    ctx.lineTo(t.x + 4, t.y - 340); ctx.lineTo(t.x + 13, t.y);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,205,110,0.85)'; ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(t.x, t.y, t.radius * 0.82, t.radius * 0.82 * 0.72, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = '700 19px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(9,14,32,0.6)';
    const label = `${t.name} — sleeping`;
    const w = ctx.measureText(label).width + 24;
    ctx.beginPath(); ctx.roundRect(t.x - w / 2, t.y + t.radius * 0.72 + 14, w, 30, 9); ctx.fill();
    ctx.fillStyle = '#ffe9b8'; ctx.fillText(label, t.x, t.y + t.radius * 0.72 + 35);
  }
  if (st.waypoint) {
    const { x, y } = st.waypoint;
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#ffd35c'; ctx.fillRect(-8, -8, 16, 16);
    ctx.strokeStyle = '#7a4416'; ctx.lineWidth = 2; ctx.strokeRect(-8, -8, 16, 16);
    ctx.restore();
  }

  // y-sorted world objects
  const drawList = [];
  const view = (x, y, m = 130) => x > camX - m && x < camX + W + m && y > camY - m && y < camY + H + m;
  for (const p of st.world.pines) if (view(p.x, p.y)) drawList.push({ y: p.y, f: () => drawPine(ctx, p.x, p.y, p.s, cellAt(p.x, p.y), p.seed) });
  for (const r of st.world.rocks) if (view(r.x, r.y)) drawList.push({ y: r.y, f: () => drawRock(ctx, r.x, r.y, r.s, cellAt(r.x, r.y)) });
  for (const s of st.world.shrines) if (view(s.x, s.y)) drawList.push({ y: s.y, f: () => drawShrine(ctx, s, st.t) });
  for (const l of st.world.landmarks) if (view(l.x, l.y, 200)) drawList.push({ y: l.y, f: () => drawLandmark(ctx, l, cellAt(l.x, l.y), st.t) });
  for (const t of st.world.towns) {
    if (!view(t.x, t.y, 420)) continue;
    for (const h of t.houses) {
      h.lit += ((t.awake ? 1 : 0) - h.lit) * 0.04;
      drawList.push({ y: h.y + 16, f: () => drawHouse(ctx, h, Math.max(cellAt(h.x, h.y), t.wakeT * 0.85), st.t) });
    }
    // town heart: bell post (spire gets its tower)
    drawList.push({
      y: t.y + 10, f: () => {
        if (t.kind === 'spire') drawSpire(t);
        else {
          ctx.fillStyle = '#5a4028'; ctx.fillRect(t.x - 4, t.y - 58, 8, 62);
          ctx.fillRect(t.x - 20, t.y - 62, 40, 7);
          ctx.fillStyle = t.awake ? '#ffd35c' : '#8a9cc0';
          ctx.beginPath();
          ctx.moveTo(t.x - 11, t.y - 34); ctx.quadraticCurveTo(t.x, t.y - 58, t.x + 11, t.y - 34);
          ctx.lineTo(t.x + 13, t.y - 28); ctx.lineTo(t.x - 13, t.y - 28);
          ctx.closePath(); ctx.fill();
          if (t.awake) {
            const g = ctx.createRadialGradient(t.x, t.y - 40, 2, t.x, t.y - 40, 120);
            g.addColorStop(0, 'rgba(255,210,110,0.4)'); g.addColorStop(1, 'rgba(255,210,110,0)');
            ctx.fillStyle = g; ctx.beginPath(); ctx.arc(t.x, t.y - 40, 120, 0, Math.PI * 2); ctx.fill();
          }
        }

      },
    });
    if (t.awake) {
      for (const v of t.villagers) {
        const a = v.a + st.t * v.sp * 0.14;
        const vx = t.x + Math.cos(a) * v.r, vy = t.y + Math.sin(a) * v.r * 0.74 + 16;
        if (view(vx, vy)) drawList.push({ y: vy, f: () => drawVillager(ctx, vx, vy, v.hue, v.ph, st.t) });
      }
    }
  }
  for (const c of st.caravans) {
    if (c.x === undefined || !view(c.x, c.y)) continue;
    drawList.push({
      y: c.y, f: () => {
        ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.angle);
        shadow(ctx, 0, 10, 30, 9, 0.3);
        ctx.fillStyle = '#6a4a2c';
        ctx.beginPath(); ctx.roundRect(-24, -13, 48, 26, 6); ctx.fill();
        ctx.fillStyle = '#a8542e';
        ctx.beginPath(); ctx.arc(0, 0, 15, Math.PI, 0); ctx.fill();
        ctx.fillStyle = '#ffd97a';
        ctx.beginPath(); ctx.arc(26, -10, 4, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(26, 10, 4, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      },
    });
  }
  for (const w of st.wolves) if (view(w.x, w.y)) {
    drawList.push({ y: w.y, f: () => drawWolf(ctx, w.x, w.y, w.dir, w.ph, w.fleeing) });
  }
  // cart, sun (towed behind-above the cradle), hauler
  drawList.push({
    y: st.cart.y + 18, f: () => {
      const sunX = st.cart.x - Math.cos(st.cart.angle) * 86;
      const sunY = st.cart.y - Math.sin(st.cart.angle) * 86 - 46 + Math.sin(st.t * 1.7) * 4;
      // chains from cradle to sun
      ctx.strokeStyle = 'rgba(90,64,36,0.9)'; ctx.lineWidth = 2.6;
      ctx.setLineDash([5, 4]);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(st.cart.x - Math.cos(st.cart.angle) * 36 + Math.cos(st.cart.angle + 1.57) * s * 15,
                   st.cart.y - Math.sin(st.cart.angle) * 36 + Math.sin(st.cart.angle + 1.57) * s * 15 - 6);
        ctx.lineTo(sunX + s * 20, sunY + 26);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      drawCart(ctx, st.cart.x, st.cart.y, st.cart.angle, st.t, Math.abs(st.cart.speed));
      drawSun(ctx, sunX, sunY, st.sun.temp / 100, st.t);
      if (st.onCart) {
        drawHauler(ctx, st.cart.x + Math.cos(st.cart.angle) * 14,
          st.cart.y + Math.sin(st.cart.angle) * 14 - 10, st.cart.angle, 0, true, st.t);
      }
    },
  });
  if (!st.onCart) {
    drawList.push({
      y: st.player.y + 16,
      f: () => drawHauler(ctx, st.player.x, st.player.y, st.player.dir, st.player.walkPh, false, st.t),
    });
  }
  drawList.sort((a, b) => a.y - b.y);
  for (const d of drawList) d.f();
  // awake-town name plates on top of everything
  ctx.font = '700 16px Georgia, serif'; ctx.textAlign = 'center';
  for (const t of st.world.towns) {
    if (!t.awake || !view(t.x, t.y, 320)) continue;
    const label = `${t.name} — awake`;
    const lw = ctx.measureText(label).width + 20;
    ctx.fillStyle = 'rgba(9,14,32,0.66)';
    ctx.beginPath(); ctx.roundRect(t.x - lw / 2, t.y + 118, lw, 25, 8); ctx.fill();
    ctx.fillStyle = '#ffd35c';
    ctx.fillText(label, t.x, t.y + 136);
  }

  // particles
  for (const p of st.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  drawDarkness(camX, camY);

  if (!st.started) drawTitle(ctx, st, W, H);
  else if (st.mapOpen) drawBigMap(ctx, st, W, H);
  else {
    drawHUD(ctx, st, W, H);
    if (st.won) drawWin(ctx, st, W, H);
  }
}

const rgbCache = new Map();
function blendRgb(a, b, t) {
  const key = `${a}|${b}|${Math.round(t * 12)}`;
  let v = rgbCache.get(key);
  if (!v) {
    const pa = a.match(/\d+/g).map(Number), pb = b.match(/\d+/g).map(Number);
    const tt = Math.round(t * 12) / 12;
    v = `rgb(${pa.map((c, i) => Math.round(c + (pb[i] - c) * tt)).join(',')})`;
    if (rgbCache.size > 4000) rgbCache.clear();
    rgbCache.set(key, v);
  }
  return v;
}

function drawSpire(t) {
  const { x, y } = t;
  shadow(ctx, x + 10, y + 8, 56, 15, 0.32);
  ctx.fillStyle = mix([96, 110, 146], [150, 138, 116], t.wakeT);
  ctx.beginPath();
  ctx.moveTo(x - 34, y + 8); ctx.lineTo(x - 15, y - 168); ctx.lineTo(x + 15, y - 168);
  ctx.lineTo(x + 34, y + 8); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(40,52,84,0.6)'; ctx.lineWidth = 2;
  for (let i = 1; i < 6; i++) {
    const yy = y + 8 - i * 29, ww = 34 - i * 3.2;
    ctx.beginPath(); ctx.moveTo(x - ww, yy); ctx.lineTo(x + ww, yy); ctx.stroke();
  }
  // the cradle where the sun belongs, and the great bell
  ctx.strokeStyle = '#c9963c'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(x, y - 196, 30, Math.PI * 0.08, Math.PI * 0.92); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 30, y - 196); ctx.lineTo(x - 15, y - 168);
  ctx.moveTo(x + 30, y - 196); ctx.lineTo(x + 15, y - 168); ctx.stroke();
  ctx.fillStyle = t.awake ? '#ffd35c' : '#8a9cc0';
  ctx.beginPath();
  ctx.moveTo(x - 15, y - 116); ctx.quadraticCurveTo(x, y - 148, x + 15, y - 116);
  ctx.lineTo(x + 18, y - 108); ctx.lineTo(x - 18, y - 108);
  ctx.closePath(); ctx.fill();
  if (t.awake) {
    const g = ctx.createRadialGradient(x, y - 196, 4, x, y - 196, 300);
    g.addColorStop(0, 'rgba(255,215,110,0.55)'); g.addColorStop(1, 'rgba(255,180,80,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 196, 300, 0, Math.PI * 2); ctx.fill();
  }
}

// Night darkness with holes punched by every light: the sun, the lantern,
// awake towns, lit shrines. This is what makes the thaw trail read.
function drawDarkness(camX, camY) {
  dctx.clearRect(0, 0, W, H);
  dctx.globalCompositeOperation = 'source-over';
  dctx.fillStyle = 'rgba(7,11,30,0.54)';
  dctx.fillRect(0, 0, W, H);
  dctx.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r, strength = 1) => {
    const sx = x - camX, sy = y - camY;
    if (sx < -r || sx > W + r || sy < -r || sy > H + r) return;
    const g = dctx.createRadialGradient(sx, sy, r * 0.12, sx, sy, r);
    g.addColorStop(0, `rgba(0,0,0,${strength})`);
    g.addColorStop(0.72, `rgba(0,0,0,${strength * 0.82})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    dctx.fillStyle = g;
    dctx.beginPath(); dctx.arc(sx, sy, r, 0, Math.PI * 2); dctx.fill();
  };
  hole(st.cart.x, st.cart.y - 40, st.sun.radius * 1.28);
  if (!st.onCart) hole(st.player.x, st.player.y, 150, 0.9);
  for (const t of st.world.towns) if (t.awake) hole(t.x, t.y, 330, 0.92);
  for (const s of st.world.shrines) if (s.lit) hole(s.x, s.y, 74, 0.8);
  for (const c of st.caravans) if (c.x !== undefined) hole(c.x, c.y, 92, 0.85);
  ctx.drawImage(dark, 0, 0, W, H);
  // aurora ribbons over the frost
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let band = 0; band < 3; band++) {
    ctx.beginPath();
    for (let x = 0; x <= W; x += 36) {
      const y = 34 + band * 30 + Math.sin(x * 0.004 + st.t * 0.24 + band * 1.8) * 26;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.strokeStyle = ['rgba(90,255,190,0.055)', 'rgba(120,200,255,0.045)', 'rgba(200,140,255,0.035)'][band];
    ctx.lineWidth = 26 - band * 6;
    ctx.stroke();
  }
  ctx.restore();
}

// ---- screenshot poses (deterministic, real renders of the game) ----------
function setupShot(name) {
  st.started = true;
  const T = st.world.towns;
  const wake = t => { t.awake = true; t.wakeT = 1; for (const h of t.houses) h.lit = 1; };
  const lightShrinesNearRoute = () => {
    for (const s of st.world.shrines) {
      if (cellAt(s.x, s.y) > 0.5 && !s.lit) { s.lit = true; st.litCount++; }
    }
  };
  if (name === 'cover') {
    // Mid-haul into Hollowmere: stoked sun, spring trail behind, town waking
    // ahead, frost-wolves held at the dark edge of the ring.
    thawAlongRoute(1, 215);
    wake(T[0]); wake(T[1]); st.awakeCount = 2;
    st.cart.x = 872; st.cart.y = 2848; st.cart.angle = -0.52; st.cart.speed = 210;
    st.onCart = true; st.sun.mode = 'stoke'; st.sun.temp = 94; st.sun.radius = 560;
    st.coal = 21; st.foundCount = 7;
    st.wolves = [
      { x: 408, y: 2608, dir: 0.75, ph: 2, fleeT: 0, fleeing: true },
      { x: 470, y: 3135, dir: -0.55, ph: 5, fleeT: 0, fleeing: true },
      { x: 1395, y: 3010, dir: 2.75, ph: 8, fleeT: 0, fleeing: true },
    ];
    st.caravans = [{ a: T[0], b: T[1], u: 0.22, dir: 1, speed: 0 }];
    updateCaravans(0);
    lightShrinesNearRoute();
    st.nextTown = T[2];
    toast('Hollowmere wakes! Bells, lit windows, +18 coal. Spring stays here now.', 99);
    st.cam.x = 848; st.cam.y = 2782; st.t = 12.4;
  } else if (name === 'map') {
    thawAlongRoute(6, 152);
    for (let i = 0; i <= 5; i++) wake(T[i]);
    st.awakeCount = 6; st.foundCount = 31;
    st.cart.x = T[6].x - 130; st.cart.y = T[6].y + 96; st.cart.angle = -2.2;
    st.sun.mode = 'burn'; st.sun.temp = 68; st.sun.radius = 245; st.coal = 17;
    lightShrinesNearRoute();
    st.nextTown = T[6]; st.mapOpen = true; st.t = 40;
    st.cam.x = st.cart.x; st.cam.y = st.cart.y;
  } else if (name === 'town') {
    // On foot in awake Thawmarket: villagers, market houses, cart parked.
    thawAlongRoute(5, 225);
    for (let i = 0; i <= 5; i++) wake(T[i]);
    st.awakeCount = 6; st.foundCount = 24; st.coal = 26;
    st.cart.x = T[5].x - 120; st.cart.y = T[5].y + 96; st.cart.angle = 0.5;
    st.onCart = false;
    st.player.x = T[5].x - 6; st.player.y = T[5].y + 168; st.player.dir = -1.25;
    st.sun.mode = 'burn'; st.sun.temp = 81; st.sun.radius = 268;
    st.caravans = [{ a: T[4], b: T[5], u: 0.82, dir: 1, speed: 0 }];
    updateCaravans(0);
    lightShrinesNearRoute();
    st.nextTown = T[6];
    toast('Thawmarket market-day: first spring in ninety years. 24 / 96 landmarks', 99);
    st.cam.x = T[5].x - 30; st.cam.y = T[5].y + 30; st.t = 23.7;
  } else if (name === 'spire') {
    thawAlongRoute(11, 200);
    for (let i = 0; i <= 10; i++) wake(T[i]);
    st.awakeCount = 11; st.foundCount = 63; st.coal = 19;
    st.cart.x = T[11].x - 285; st.cart.y = T[11].y + 268; st.cart.angle = -0.72;
    st.cart.speed = 190; st.onCart = true;
    st.sun.mode = 'stoke'; st.sun.temp = 97; st.sun.radius = 575;
    st.wolves = [
      { x: T[11].x - 520, y: T[11].y + 430, dir: 2.4, ph: 3, fleeT: 9, fleeing: true },
      { x: T[11].x + 330, y: T[11].y + 470, dir: 0.4, ph: 6, fleeT: 9, fleeing: true },
    ];
    lightShrinesNearRoute();
    st.nextTown = T[11];
    toast('Eleven towns awake behind you. One ring left: Dawnspire.', 99);
    st.cam.x = T[11].x - 165; st.cam.y = T[11].y + 128; st.t = 61.2;
  }
  // freeze the pose: render the same frame the player would see
  st.frozen = true;
}

if (SHOT) setupShot(SHOT);
else {
  // opening frame: Emberwick already thawing around the parked cart
  stampThaw(st.cart.x, st.cart.y, 300, 255);
  stampThaw(st.world.towns[0].x, st.world.towns[0].y, 240, 200);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!st.frozen) update(dt);
  else st.t += 0; // deterministic screenshot frame
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// exposed for local play-testing / screenshot tooling
window.__dawnhaul = st;
