// DAWNHAUL — all art is drawn in code: the little sun on its cart, the
// hauler with her red scarf, sleeping towns, pines, frost-wolves.
// `thaw` (0 frozen .. 1 spring) recolours everything the sun has touched.

export function lerp(a, b, t) { return a + (b - a) * t; }
export function mix(c1, c2, t) {
  return `rgb(${Math.round(lerp(c1[0], c2[0], t))},${Math.round(lerp(c1[1], c2[1], t))},${Math.round(lerp(c1[2], c2[2], t))})`;
}
export const FROZEN = [38, 54, 92];      // deep night snow
export const FROZEN2 = [64, 88, 138];    // wind-polished ice
export const SPRING = [86, 148, 74];     // thawed grass
export const SPRING2 = [196, 168, 84];   // dry gold meadow
export const LAKE_ICE = [94, 144, 196];
export const LAKE_OPEN = [22, 78, 124];

export function shadow(ctx, x, y, rx, ry, a = 0.3) {
  ctx.fillStyle = `rgba(6,10,26,${a})`;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
}

export function drawPine(ctx, x, y, s, thaw, seed) {
  shadow(ctx, x + 6 * s, y + 4 * s, 20 * s, 7 * s, 0.25);
  ctx.fillStyle = '#4a3421';
  ctx.fillRect(x - 2.5 * s, y - 8 * s, 5 * s, 10 * s);
  const greens = [[22, 52, 66], [26, 84, 52], [38, 116, 62]];
  for (let i = 0; i < 3; i++) {
    const w = (30 - i * 7) * s, top = y - (26 + i * 17) * s, bot = y - (4 + i * 14) * s;
    ctx.fillStyle = mix(greens[i], [52, 140, 74], thaw * 0.8);
    ctx.beginPath();
    ctx.moveTo(x - w / 2, bot); ctx.lineTo(x, top); ctx.lineTo(x + w / 2, bot);
    ctx.closePath(); ctx.fill();
    // snow shelf on each tier, melting away with thaw
    if (thaw < 0.85) {
      ctx.fillStyle = `rgba(225,238,255,${0.85 * (1 - thaw)})`;
      ctx.beginPath();
      ctx.moveTo(x - w * 0.30, bot - 5 * s); ctx.lineTo(x, top + 7 * s);
      ctx.lineTo(x + w * 0.30, bot - 5 * s); ctx.lineTo(x + w * 0.14, bot - 1 * s);
      ctx.lineTo(x - w * 0.14, bot - 1 * s); ctx.closePath(); ctx.fill();
    }
  }
  if (seed > 0.93 && thaw > 0.4) { // a few pines carry lanterns in spring
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath(); ctx.arc(x + 9 * s, y - 30 * s, 3 * s, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawRock(ctx, x, y, s, thaw) {
  shadow(ctx, x + 4 * s, y + 3 * s, 16 * s, 6 * s, 0.22);
  ctx.fillStyle = mix([74, 88, 116], [112, 104, 92], thaw);
  ctx.beginPath();
  ctx.moveTo(x - 15 * s, y + 4 * s); ctx.lineTo(x - 8 * s, y - 10 * s);
  ctx.lineTo(x + 3 * s, y - 15 * s); ctx.lineTo(x + 14 * s, y - 5 * s);
  ctx.lineTo(x + 16 * s, y + 4 * s); ctx.closePath(); ctx.fill();
  ctx.fillStyle = `rgba(230,242,255,${0.75 * (1 - thaw)})`;
  ctx.beginPath();
  ctx.moveTo(x - 8 * s, y - 10 * s); ctx.lineTo(x + 3 * s, y - 15 * s);
  ctx.lineTo(x + 9 * s, y - 8 * s); ctx.lineTo(x - 2 * s, y - 6 * s);
  ctx.closePath(); ctx.fill();
}

const WALLS = [[196, 168, 128], [178, 140, 108], [205, 182, 150], [160, 132, 116]];
const ROOFS = [[122, 52, 44], [70, 84, 110], [96, 62, 84], [52, 92, 78]];

export function drawHouse(ctx, h, thaw, t) {
  const { x, y, w } = h, hh = h.h;
  shadow(ctx, x + 6, y + hh * 0.42, w * 0.62, 10, 0.3);
  const wall = WALLS[Math.floor(h.hue * 4) % 4];
  ctx.fillStyle = mix(wall, [wall[0] + 26, wall[1] + 22, wall[2] + 12], thaw);
  ctx.fillRect(x - w / 2, y - hh * 0.4, w, hh * 0.8);
  // timber beams
  ctx.strokeStyle = 'rgba(74,48,30,0.55)'; ctx.lineWidth = 2;
  ctx.strokeRect(x - w / 2, y - hh * 0.4, w, hh * 0.8);
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y); ctx.lineTo(x + w / 2, y);
  ctx.moveTo(x, y - hh * 0.4); ctx.lineTo(x, y + hh * 0.4); ctx.stroke();
  // roof
  const roof = ROOFS[Math.floor(h.roof * 4) % 4];
  ctx.fillStyle = mix(roof, [roof[0] + 30, roof[1] + 18, roof[2] + 10], thaw);
  ctx.beginPath();
  ctx.moveTo(x - w * 0.62, y - hh * 0.38);
  ctx.lineTo(x, y - hh * 0.38 - w * 0.42);
  ctx.lineTo(x + w * 0.62, y - hh * 0.38);
  ctx.closePath(); ctx.fill();
  if (thaw < 0.9) { // snow cap
    ctx.fillStyle = `rgba(232,242,255,${0.9 * (1 - thaw)})`;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.34, y - hh * 0.38 - w * 0.20);
    ctx.lineTo(x, y - hh * 0.38 - w * 0.42);
    ctx.lineTo(x + w * 0.34, y - hh * 0.38 - w * 0.20);
    ctx.lineTo(x + w * 0.20, y - hh * 0.38 - w * 0.13);
    ctx.lineTo(x - w * 0.20, y - hh * 0.38 - w * 0.13);
    ctx.closePath(); ctx.fill();
  }
  // windows: dark while the town sleeps, warm gold once awake
  const lit = h.lit;
  for (const dx of [-w * 0.26, w * 0.26]) {
    const flicker = lit > 0 ? 0.82 + 0.18 * Math.sin(t * 7 + x * 0.1 + dx) : 0;
    ctx.fillStyle = lit > 0
      ? `rgba(255,${Math.round(196 * flicker + 30)},92,${0.35 + 0.65 * lit})`
      : 'rgba(16,24,44,0.92)';
    ctx.fillRect(x + dx - 5, y - hh * 0.16, 10, 13);
    ctx.strokeStyle = 'rgba(60,40,24,0.8)'; ctx.lineWidth = 1.5;
    ctx.strokeRect(x + dx - 5, y - hh * 0.16, 10, 13);
  }
  // door + chimney smoke when awake
  ctx.fillStyle = '#4c3420';
  ctx.fillRect(x - 6, y + hh * 0.08, 12, hh * 0.32);
  if (lit > 0.3) {
    ctx.fillStyle = 'rgba(240,240,245,0.26)';
    for (let i = 0; i < 3; i++) {
      const ph = (t * 0.35 + i / 3 + h.hue) % 1;
      ctx.beginPath();
      ctx.arc(x + w * 0.28 + ph * 12, y - hh * 0.38 - w * 0.30 - ph * 30, 3 + ph * 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawLandmark(ctx, l, thaw, t) {
  const { x, y } = l;
  shadow(ctx, x + 8, y + 6, 34, 10, 0.28);
  const stone = mix([88, 102, 132], [140, 128, 108], thaw);
  const ice = `rgba(168,216,248,${0.9 - thaw * 0.55})`;
  ctx.lineWidth = 5; ctx.lineCap = 'round';
  switch (l.kind) {
    case 'standing stone': case 'ember obelisk': {
      ctx.fillStyle = stone;
      ctx.beginPath();
      ctx.moveTo(x - 13, y + 6); ctx.lineTo(x - 8, y - 74); ctx.lineTo(x + 4, y - 88);
      ctx.lineTo(x + 14, y - 60); ctx.lineTo(x + 13, y + 6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = thaw > 0.3 ? '#ffb84d' : 'rgba(140,170,220,0.8)';
      ctx.beginPath(); ctx.arc(x, y - 52, 6 + thaw * 2, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'bell tower': case 'ice lighthouse': {
      ctx.fillStyle = stone; ctx.fillRect(x - 15, y - 86, 30, 92);
      ctx.fillStyle = mix([122, 52, 44], [150, 66, 50], thaw);
      ctx.beginPath(); ctx.moveTo(x - 21, y - 84); ctx.lineTo(x, y - 116);
      ctx.lineTo(x + 21, y - 84); ctx.closePath(); ctx.fill();
      const glow = thaw > 0.25;
      ctx.fillStyle = glow ? '#ffd97a' : 'rgba(18,28,52,0.95)';
      ctx.beginPath(); ctx.arc(x, y - 68, 9, 0, Math.PI * 2); ctx.fill();
      if (glow) {
        const g = ctx.createRadialGradient(x, y - 68, 2, x, y - 68, 90);
        g.addColorStop(0, 'rgba(255,210,110,0.4)'); g.addColorStop(1, 'rgba(255,210,110,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 68, 90, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }
    case 'whale-rib arch': case 'mammoth tusk': {
      ctx.strokeStyle = mix([196, 204, 218], [232, 222, 196], thaw);
      for (let i = -2; i <= 2; i++) {
        ctx.lineWidth = 6 - Math.abs(i);
        ctx.beginPath();
        ctx.arc(x + i * 17, y + 8, 52 - Math.abs(i) * 7, Math.PI * 1.02, Math.PI * 1.98);
        ctx.stroke();
      }
      break;
    }
    case 'frozen waterfall': {
      ctx.fillStyle = stone;
      ctx.beginPath();
      ctx.moveTo(x - 44, y + 8); ctx.lineTo(x - 30, y - 78); ctx.lineTo(x + 34, y - 78);
      ctx.lineTo(x + 46, y + 8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = thaw > 0.5 ? 'rgba(70,150,205,0.85)' : ice;
      ctx.fillRect(x - 13, y - 78, 26, 86);
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      for (let i = 0; i < 4; i++) ctx.fillRect(x - 10 + i * 6, y - 78 + ((t * 60 + i * 23) % 80), 2.5, 12);
      break;
    }
    case 'glass chapel': {
      ctx.fillStyle = ice;
      ctx.beginPath();
      ctx.moveTo(x - 26, y + 6); ctx.lineTo(x - 26, y - 44); ctx.lineTo(x, y - 78);
      ctx.lineTo(x + 26, y - 44); ctx.lineTo(x + 26, y + 6); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(230,248,255,0.8)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = thaw > 0.3 ? '#ffd97a' : 'rgba(90,130,190,0.7)';
      ctx.beginPath(); ctx.arc(x, y - 34, 8, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'buried gate': {
      ctx.fillStyle = stone;
      ctx.fillRect(x - 38, y - 64, 14, 70); ctx.fillRect(x + 24, y - 64, 14, 70);
      ctx.fillRect(x - 42, y - 78, 84, 16);
      ctx.fillStyle = `rgba(232,242,255,${0.85 * (1 - thaw)})`;
      ctx.fillRect(x - 42, y - 84, 84, 8);
      break;
    }
    default: { // sun dial, wind harp, mirror pond
      ctx.strokeStyle = stone; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.arc(x, y - 6, 34, Math.PI, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.lineTo(x + 22 * Math.cos(t * 0.2), y - 40); ctx.stroke();
      ctx.fillStyle = thaw > 0.3 ? '#ffb84d' : 'rgba(150,180,230,0.85)';
      ctx.beginPath(); ctx.arc(x, y - 44, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = stone; ctx.fillRect(x - 30, y - 4, 60, 9);
    }
  }
  if (l.found) { // name plate once discovered
    ctx.font = '600 13px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(10,16,34,0.55)';
    const w = ctx.measureText(l.name).width + 16;
    ctx.beginPath(); ctx.roundRect(x - w / 2, y + 14, w, 20, 6); ctx.fill();
    ctx.fillStyle = '#ffe9b8'; ctx.fillText(l.name, x, y + 28);
  }
}

export function drawShrine(ctx, s, t) {
  const { x, y } = s;
  shadow(ctx, x + 3, y + 3, 15, 5, 0.25);
  ctx.fillStyle = s.lit ? '#6b5636' : '#46536e';
  ctx.beginPath();
  ctx.moveTo(x - 12, y + 5); ctx.lineTo(x - 8, y - 20); ctx.lineTo(x + 8, y - 20);
  ctx.lineTo(x + 12, y + 5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2c3752'; ctx.fillRect(x - 14, y - 26, 28, 7);
  if (s.lit) {
    const fl = 1 + 0.25 * Math.sin(t * 11 + s.seed * 40);
    const g = ctx.createRadialGradient(x, y - 34, 1, x, y - 34, 46);
    g.addColorStop(0, 'rgba(255,190,90,0.75)'); g.addColorStop(1, 'rgba(255,140,40,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 34, 46, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffb84d';
    ctx.beginPath(); ctx.ellipse(x, y - 34, 5 * fl, 9 * fl, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.ellipse(x, y - 32, 2.4 * fl, 4.6 * fl, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(190,220,255,0.75)';
    ctx.beginPath(); ctx.ellipse(x, y - 31, 4, 7, 0, 0, Math.PI * 2); ctx.fill();
  }
}

// The little sun: a sleepy round face in a brass ring, towed on chains.
// `heat` 0..1 drives size, colour and the length of its rays.
export function drawSun(ctx, x, y, heat, t) {
  const R = 30 + heat * 20;
  const g = ctx.createRadialGradient(x, y, R * 0.4, x, y, R * 4.6);
  g.addColorStop(0, `rgba(255,196,84,${0.5 + heat * 0.3})`);
  g.addColorStop(0.45, `rgba(255,150,60,${0.16 + heat * 0.14})`);
  g.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, R * 4.6, 0, Math.PI * 2); ctx.fill();
  // rays
  ctx.strokeStyle = `rgba(255,${Math.round(170 + heat * 60)},70,${0.55 + heat * 0.4})`;
  ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + t * 0.12;
    const wob = 1 + 0.16 * Math.sin(t * 3.1 + i * 1.7);
    const r1 = R + 5, r2 = R + (16 + heat * 22) * wob;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1);
    ctx.lineTo(x + Math.cos(a) * r2, y + Math.sin(a) * r2);
    ctx.stroke();
  }
  // body
  const body = ctx.createRadialGradient(x - R * 0.3, y - R * 0.35, R * 0.2, x, y, R);
  body.addColorStop(0, '#fff6cf');
  body.addColorStop(0.55, heat > 0.35 ? '#ffd35c' : '#e8b96a');
  body.addColorStop(1, heat > 0.35 ? '#ff9a3c' : '#c98a4a');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(146,84,26,0.85)'; ctx.lineWidth = 3; ctx.stroke();
  // sleepy face: closed happy eyes when hot, drooping when banked
  ctx.strokeStyle = '#7a4416'; ctx.lineWidth = 3;
  const eyeY = y - R * 0.12, eyeDX = R * 0.36;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    if (heat > 0.35) ctx.arc(x + s * eyeDX, eyeY + 3, 6, Math.PI * 1.08, Math.PI * 1.92);
    else { ctx.moveTo(x + s * eyeDX - 6, eyeY); ctx.lineTo(x + s * eyeDX + 6, eyeY + 2); }
    ctx.stroke();
  }
  ctx.beginPath(); // small round mouth, wider when stoked
  ctx.ellipse(x, y + R * 0.34, 4 + heat * 5, 3 + heat * 6, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#8a4d18'; ctx.fill();
  // cheeks
  ctx.fillStyle = 'rgba(255,120,80,0.5)';
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.ellipse(x + s * R * 0.58, y + R * 0.22, 7, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  }
  return R;
}

export function drawCart(ctx, x, y, angle, t, speed) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  shadow(ctx, 0, 16, 46, 13, 0.35);
  // runners / wheels
  ctx.fillStyle = '#3a2a1a';
  for (const [wx, wy] of [[-26, -17], [26, -17], [-26, 17], [26, 17]]) {
    ctx.beginPath(); ctx.arc(wx, wy, 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a6a3e'; ctx.lineWidth = 2.5;
    const rot = t * speed * 0.06;
    ctx.beginPath();
    ctx.moveTo(wx - 8 * Math.cos(rot), wy - 8 * Math.sin(rot));
    ctx.lineTo(wx + 8 * Math.cos(rot), wy + 8 * Math.sin(rot));
    ctx.moveTo(wx - 8 * Math.sin(rot), wy + 8 * Math.cos(rot));
    ctx.lineTo(wx + 8 * Math.sin(rot), wy - 8 * Math.cos(rot));
    ctx.stroke();
  }
  // bed
  ctx.fillStyle = '#7a5230';
  ctx.beginPath(); ctx.roundRect(-38, -21, 76, 42, 7); ctx.fill();
  ctx.strokeStyle = '#4c3420'; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = 'rgba(60,40,22,0.6)'; ctx.lineWidth = 2;
  for (const px of [-19, 0, 19]) { ctx.beginPath(); ctx.moveTo(px, -21); ctx.lineTo(px, 21); ctx.stroke(); }
  // coal sacks + brass cradle posts that hold the sun
  ctx.fillStyle = '#2e2a33';
  for (const [sx, sy] of [[-26, -9], [-26, 9], [-13, 0]]) {
    ctx.beginPath(); ctx.ellipse(sx, sy, 10, 8, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,170,80,0.65)';
    ctx.beginPath(); ctx.arc(sx + 3, sy - 2, 2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2e2a33';
  }
  ctx.strokeStyle = '#c9963c'; ctx.lineWidth = 4;
  for (const py of [-16, 16]) {
    ctx.beginPath(); ctx.moveTo(16, py); ctx.lineTo(30, py * 0.55); ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(34, 0, 15, -1.2, 1.2); ctx.stroke(); // cradle arc
  // lanterns on the corners
  for (const py of [-21, 21]) {
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath(); ctx.arc(38, py, 4.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// The hauler: hooded coat, red scarf streaming, lantern in hand on foot.
export function drawHauler(ctx, x, y, dir, walkPh, onCart, t) {
  shadow(ctx, x + 3, y + 15, 15, 6, 0.32);
  const bob = onCart ? Math.sin(t * 9) * 1.2 : Math.abs(Math.sin(walkPh)) * -2.4;
  const cy = y + bob;
  // scarf (behind, streaming opposite travel)
  ctx.strokeStyle = '#c63a2e'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - Math.cos(dir) * 4, cy - 16);
  const sway = Math.sin(t * 6 + walkPh) * 5;
  ctx.quadraticCurveTo(
    x - Math.cos(dir) * 20 - Math.sin(dir) * sway, cy - 12 + Math.cos(dir) * sway * 0.4,
    x - Math.cos(dir) * 34 - Math.sin(dir) * sway * 1.6, cy - 6 + Math.sin(t * 7) * 3);
  ctx.stroke();
  // coat
  ctx.fillStyle = '#2e5e63';
  ctx.beginPath();
  ctx.moveTo(x - 11, cy + 15); ctx.quadraticCurveTo(x - 13, cy - 8, x - 6, cy - 18);
  ctx.lineTo(x + 6, cy - 18); ctx.quadraticCurveTo(x + 13, cy - 8, x + 11, cy + 15);
  ctx.quadraticCurveTo(x, cy + 19, x - 11, cy + 15); ctx.fill();
  ctx.strokeStyle = '#1d3f43'; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = '#d9a84e'; ctx.lineWidth = 2.5; // belt
  ctx.beginPath(); ctx.moveTo(x - 10, cy + 2); ctx.lineTo(x + 10, cy + 2); ctx.stroke();
  // boots while walking
  if (!onCart) {
    ctx.fillStyle = '#3a2a1a';
    const step = Math.sin(walkPh) * 7;
    ctx.beginPath(); ctx.ellipse(x - 5 + step * 0.5, cy + 17, 5, 3.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + 5 - step * 0.5, cy + 17, 5, 3.4, 0, 0, Math.PI * 2); ctx.fill();
  }
  // head + hood
  ctx.fillStyle = '#f0c49a';
  ctx.beginPath(); ctx.arc(x, cy - 24, 9.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#26555b';
  ctx.beginPath(); ctx.arc(x, cy - 26, 11.5, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.fillRect(x - 11.5, cy - 27, 4, 12); ctx.fillRect(x + 7.5, cy - 27, 4, 12);
  ctx.fillStyle = '#5a3a22'; // hair fringe + eyes toward travel
  ctx.beginPath(); ctx.arc(x, cy - 28.5, 8.6, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
  const ex = Math.cos(dir) * 2.4, ey = Math.sin(dir) * 1.4;
  ctx.fillStyle = '#2a1c12';
  ctx.beginPath(); ctx.arc(x - 3.4 + ex, cy - 23 + ey, 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 3.4 + ex, cy - 23 + ey, 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(240,130,110,0.55)';
  ctx.beginPath(); ctx.ellipse(x - 6 + ex, cy - 19.5, 3, 2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + 6 + ex, cy - 19.5, 3, 2, 0, 0, Math.PI * 2); ctx.fill();
  // scarf wrap
  ctx.fillStyle = '#c63a2e';
  ctx.beginPath(); ctx.roundRect(x - 8, cy - 17, 16, 6, 3); ctx.fill();
  if (!onCart) { // hand lantern
    const lx = x + Math.cos(dir) * 17, ly = cy - 4 + Math.sin(walkPh) * 2;
    const g = ctx.createRadialGradient(lx, ly, 1, lx, ly, 54);
    g.addColorStop(0, 'rgba(255,205,110,0.55)'); g.addColorStop(1, 'rgba(255,180,80,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx, ly, 54, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#4c3420'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(x + Math.cos(dir) * 9, cy - 9); ctx.lineTo(lx, ly - 7); ctx.stroke();
    ctx.fillStyle = '#ffd97a'; ctx.fillRect(lx - 4.5, ly - 6, 9, 12);
    ctx.strokeRect(lx - 4.5, ly - 6, 9, 12);
  }
}

export function drawWolf(ctx, x, y, dir, ph, fleeing) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(dir);
  shadow(ctx, 0, 9, 24, 7, 0.3);
  const run = Math.sin(ph) * 6;
  ctx.strokeStyle = '#39496b'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  for (const [lx, ly, s] of [[13, -6, 1], [13, 6, -1], [-14, -6, -1], [-14, 6, 1]]) {
    ctx.beginPath(); ctx.moveTo(lx, ly);
    ctx.lineTo(lx + run * s, ly + Math.sign(ly) * 7); ctx.stroke();
  }
  // tail
  ctx.beginPath(); ctx.moveTo(-22, 0);
  ctx.quadraticCurveTo(-34, fleeing ? 6 : -4, -40, fleeing ? 12 : -9); ctx.stroke();
  // body: frost-pale, darker saddle
  ctx.fillStyle = '#7d92ba';
  ctx.beginPath(); ctx.ellipse(0, 0, 25, 11.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(24,36,64,0.75)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#4a5f8c';
  ctx.beginPath(); ctx.ellipse(-2, -3.5, 20, 7.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(230,242,255,0.8)';
  ctx.beginPath(); ctx.ellipse(-4, -7, 13, 4, -0.1, 0, Math.PI * 2); ctx.fill();
  // head
  ctx.fillStyle = '#7d92ba';
  ctx.beginPath(); ctx.ellipse(26, -2, 11, 8.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); // muzzle
  ctx.moveTo(32, -6); ctx.lineTo(45, -1.5); ctx.lineTo(32, 3.5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#22304e';
  ctx.beginPath(); ctx.arc(44, -1.5, 2.6, 0, Math.PI * 2); ctx.fill();
  for (const ey of [-8, 3]) { // ears
    ctx.fillStyle = '#4a5f8c';
    ctx.beginPath(); ctx.moveTo(19, ey); ctx.lineTo(23, ey - 8); ctx.lineTo(27, ey); ctx.closePath(); ctx.fill();
  }
  // ember eyes — they hunt the dark, and fear the sun
  ctx.fillStyle = fleeing ? '#ffd97a' : '#ff7a3c';
  ctx.beginPath(); ctx.arc(29, -5, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawVillager(ctx, x, y, hue, ph, t) {
  shadow(ctx, x + 2, y + 11, 10, 4.5, 0.28);
  const bob = Math.abs(Math.sin(ph + t * 5)) * -1.8;
  const coats = ['#8a4a3a', '#4a6a8a', '#6a8a4a', '#8a6a2e', '#6a4a7a', '#3a7a72'];
  ctx.fillStyle = coats[Math.floor(hue * 6) % 6];
  ctx.beginPath();
  ctx.moveTo(x - 8, y + 11 + bob); ctx.quadraticCurveTo(x - 9, y - 6 + bob, x, y - 12 + bob);
  ctx.quadraticCurveTo(x + 9, y - 6 + bob, x + 8, y + 11 + bob);
  ctx.quadraticCurveTo(x, y + 14 + bob, x - 8, y + 11 + bob); ctx.fill();
  ctx.fillStyle = '#eec39c';
  ctx.beginPath(); ctx.arc(x, y - 16 + bob, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = coats[(Math.floor(hue * 6) + 2) % 6];
  ctx.beginPath(); ctx.arc(x, y - 18 + bob, 7.6, Math.PI, 0); ctx.fill();
  ctx.fillRect(x - 8.6, y - 19 + bob, 17.2, 3);
}
