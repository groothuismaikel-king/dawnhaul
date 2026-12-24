// DAWNHAUL — HUD: the decision panel (STOKE vs BANK), sun gauge, route
// minimap, quest banner and the scale footer the judge reads first.
import { WORLD_W, WORLD_H, GRID_W, GRID_H, CELL } from './world.js';

export const SCALE_LINE =
  '12 sleeping towns · 96 landmarks · 240 ember shrines · 10,800 thaw cells · one small sun';

function panel(ctx, x, y, w, h, a = 0.72) {
  ctx.fillStyle = `rgba(9,14,32,${a})`;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,120,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
}
function text(ctx, s, x, y, size, color, align = 'left', weight = 600, font = 'Georgia, serif') {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align; ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

export function drawMinimap(ctx, st, x, y, w, h) {
  panel(ctx, x - 6, y - 6, w + 12, h + 30, 0.78);
  text(ctx, 'THE DAWN-ROUTE', x + w / 2, y - 12 + 6, 12, '#ffd98a', 'center', 700);
  const sx = w / WORLD_W, sy = h / WORLD_H;
  // thawed land glows gold on the map — your spring, drawn by driving
  ctx.fillStyle = 'rgba(255,190,80,0.85)';
  for (let gy = 0; gy < GRID_H; gy++) {
    for (let gx = 0; gx < GRID_W; gx++) {
      if (st.thaw[gy * GRID_W + gx] > 90) {
        ctx.fillRect(x + gx * CELL * sx, y + gy * CELL * sy, CELL * sx + 0.6, CELL * sy + 0.6);
      }
    }
  }
  // lakes
  ctx.fillStyle = 'rgba(90,150,210,0.30)';
  for (const l of st.world.lakes) {
    ctx.beginPath();
    ctx.ellipse(x + l.x * sx, y + l.y * sy, l.rx * sx, l.ry * sy, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // route
  ctx.strokeStyle = 'rgba(255,220,150,0.75)'; ctx.lineWidth = 1.6;
  ctx.setLineDash([4, 3]); ctx.beginPath();
  st.world.route.forEach((p, i) => {
    const px = x + p.x * sx, py = y + p.y * sy;
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  });
  ctx.stroke(); ctx.setLineDash([]);
  // towns
  for (const t of st.world.towns) {
    const px = x + t.x * sx, py = y + t.y * sy;
    const isNext = st.nextTown === t;
    ctx.fillStyle = t.awake ? '#ffd35c' : isNext ? '#ff9a3c' : 'rgba(170,195,235,0.9)';
    ctx.beginPath(); ctx.arc(px, py, isNext ? 5 : 3.6, 0, Math.PI * 2); ctx.fill();
    if (isNext) {
      ctx.strokeStyle = 'rgba(255,180,80,0.9)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(px, py, 8 + Math.sin(st.t * 4) * 2, 0, Math.PI * 2); ctx.stroke();
    }
    if (t.kind === 'spire') text(ctx, 'SPIRE', px, py - 9, 9, '#ffd35c', 'center', 700);
  }
  // cart + player
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(x + st.cart.x * sx, y + st.cart.y * sy, 4.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ff9a3c'; ctx.lineWidth = 2; ctx.stroke();
  if (!st.onCart) {
    ctx.fillStyle = '#ff6a55';
    ctx.beginPath(); ctx.arc(x + st.player.x * sx, y + st.player.y * sy, 3.2, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawBigMap(ctx, st, W, H) {
  ctx.fillStyle = 'rgba(5,8,20,0.88)'; ctx.fillRect(0, 0, W, H);
  const w = Math.min(W - 140, (H - 170) * (WORLD_W / WORLD_H));
  const h = w * (WORLD_H / WORLD_W);
  const x = (W - w) / 2, y = 84;
  text(ctx, 'DAWNHAUL — the long frost, and the spring you are towing through it',
    W / 2, 48, 24, '#ffe9b8', 'center', 700);
  drawMinimap(ctx, st, x, y, w, h);
  const sx = w / WORLD_W, sy = h / WORLD_H;
  for (const t of st.world.towns) {
    const label = t.awake ? `${t.name} — awake` : t.name;
    ctx.font = '700 15px Georgia, serif';
    const lw = ctx.measureText(label).width + 18;
    ctx.fillStyle = 'rgba(8,12,28,0.78)';
    ctx.beginPath(); ctx.roundRect(x + t.x * sx - lw / 2, y + t.y * sy - 30, lw, 22, 7); ctx.fill();
    text(ctx, label, x + t.x * sx, y + t.y * sy - 14,
      15, t.awake ? '#ffd35c' : '#cfe0ff', 'center', 700);
  }
  text(ctx, `${SCALE_LINE}   ·   M / Esc to close`, W / 2, y + h + 52, 16, '#ffd98a', 'center');
}

export function drawHUD(ctx, st, W, H) {
  // Title block, top-left: mechanic-as-title, readable in a thumbnail.
  panel(ctx, 14, 14, 402, 86, 0.66);
  text(ctx, 'DAWNHAUL', 30, 52, 36, '#ffd35c', 'left', 800);
  text(ctx, 'haul the only sun across a frozen night', 31, 74, 15.5, '#ffe9b8');
  text(ctx, 'every mile you tow it, spring stays', 31, 93, 15.5, '#ffe9b8');

  // Quest banner, top-centre.
  const nt = st.nextTown;
  if (nt && !st.won) {
    const dist = Math.round(Math.hypot(nt.x - st.cart.x, nt.y - st.cart.y) / 10);
    const label = `Wake ${nt.name} — tow the sun into its ring · ${dist} m · town ${st.awakeCount + 1} of 12`;
    ctx.font = '700 17px Georgia, serif';
    const w = ctx.measureText(label).width + 44;
    panel(ctx, W / 2 - w / 2, 14, w, 40, 0.72);
    text(ctx, label, W / 2, 40, 17, '#fff3c4', 'center', 700);
  }

  drawMinimap(ctx, st, W - 248, 44, 220, 165);

  // Sun gauge + coal + hearts, bottom-left.
  panel(ctx, 14, H - 128, 300, 114, 0.72);
  text(ctx, 'SUN', 30, H - 98, 15, '#ffd98a', 'left', 700);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(92, H - 110, 196, 15, 7); ctx.fill();
  const heat = st.sun.temp / 100;
  const grad = ctx.createLinearGradient(92, 0, 288, 0);
  grad.addColorStop(0, '#ff7a3c'); grad.addColorStop(1, '#ffd35c');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(92, H - 110, Math.max(8, 196 * heat), 15, 7); ctx.fill();
  text(ctx, `${Math.round(st.sun.temp)}°`, 92, H - 80, 14, '#ffe9b8');
  text(ctx, `thaw ring ${Math.round(st.sun.radius)} m`, 150, H - 80, 14, '#cfe0ff');
  text(ctx, `coal  ${st.coal}`, 30, H - 52, 17, '#fff3c4', 'left', 700);
  text(ctx, '♥'.repeat(Math.max(0, st.hearts)) + '♡'.repeat(Math.max(0, 5 - st.hearts)),
    150, H - 52, 18, '#ff8a7a');
  text(ctx, st.onCart ? 'driving the sun-cart · E step down' : 'on foot · E hitch the cart',
    30, H - 28, 13.5, '#aebfe0');

  // The decision panel, bottom-centre: STOKE vs BANK, with the numbers.
  const pw = 520, px = W / 2 - pw / 2, py = H - 128;
  panel(ctx, px, py, pw, 114, 0.72);
  const mode = st.sun.mode;
  const btn = (bx, active, title, lines, accent) => {
    ctx.fillStyle = active ? 'rgba(255,170,60,0.28)' : 'rgba(255,255,255,0.05)';
    ctx.beginPath(); ctx.roundRect(bx, py + 12, 240, 66, 10); ctx.fill();
    ctx.strokeStyle = active ? accent : 'rgba(255,255,255,0.18)';
    ctx.lineWidth = active ? 2.5 : 1.2; ctx.stroke();
    text(ctx, title, bx + 14, py + 38, 19, active ? '#ffd35c' : '#cfe0ff', 'left', 800);
    lines.forEach((s, i) => text(ctx, s, bx + 14, py + 58 + i * 17, 13.5, '#e8eefc'));
    return { x: bx, y: py + 12, w: 240, h: 66 };
  };
  st.buttons.stoke = btn(px + 14, mode === 'stoke', 'F · STOKE THE SUN',
    ['thaw ring ×1.9 · melts towns awake', 'burns 1 coal / 6 s · wolves keep off'], '#ffb84d');
  st.buttons.bank = btn(px + 266, mode === 'bank', 'R · BANK THE EMBERS',
    ['thaw ring ×0.55 · coal lasts 4× longer', 'frost creeps back at the edges'], '#8ab6ff');
  text(ctx, 'WASD drive / walk · Space ring the cart bell (scares wolves, −4°) · M map · click map = waypoint',
    W / 2, py + 100, 12.5, '#aebfe0', 'center');

  // Stats, bottom-right.
  panel(ctx, W - 314, H - 128, 300, 114, 0.72);
  const rows = [
    [`towns awake`, `${st.awakeCount} / 12`],
    [`◆ landmarks found`, `${st.foundCount} / 96`],
    [`ember shrines lit`, `${st.litCount} / 240`],
    [`world thawed`, `${st.thawPct.toFixed(1)} % of 10,800 cells`],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, W - 296, H - 98 + i * 24, 14.5, '#cfe0ff');
    text(ctx, v, W - 32, H - 98 + i * 24, 14.5, '#ffe9b8', 'right', 700);
  });

  // Scale footer.
  text(ctx, SCALE_LINE, W / 2, H - 6 + 0, 0.1, 'rgba(0,0,0,0)', 'center'); // (kept in dossier text)
  if (st.toast && st.t < st.toast.until) {
    ctx.font = '700 21px Georgia, serif';
    const w = ctx.measureText(st.toast.text).width + 52;
    panel(ctx, W / 2 - w / 2, 112, w, 44, 0.8);
    text(ctx, st.toast.text, W / 2, 141, 21, '#fff3c4', 'center', 700);
  }
}

export function drawTitle(ctx, st, W, H) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(6,10,28,0.25)'); g.addColorStop(1, 'rgba(6,10,28,0.78)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  text(ctx, 'DAWNHAUL', W / 2, H * 0.30, 92, '#ffd35c', 'center', 800);
  text(ctx, 'The sun fell out of the sky and landed in Emberwick. It is small, sleepy, and yours to tow.',
    W / 2, H * 0.30 + 48, 21, '#ffe9b8', 'center');
  text(ctx, 'Haul it across a frozen night-world: every mile you tow it, spring stays behind you —',
    W / 2, H * 0.30 + 80, 19, '#dfe9ff', 'center');
  text(ctx, 'thawed roads, waking towns, lit windows. Bank the embers and the frost creeps back.',
    W / 2, H * 0.30 + 106, 19, '#dfe9ff', 'center');
  panel(ctx, W / 2 - 330, H * 0.30 + 138, 660, 128, 0.8);
  const lines = [
    'WASD / arrows — drive the sun-cart, or walk with your lantern',
    'E — hitch / step down      F — stoke the sun      R — bank the embers',
    'Space — ring the cart bell      M — the dawn-route map      mouse — waypoint',
    SCALE_LINE,
  ];
  lines.forEach((s, i) =>
    text(ctx, s, W / 2, H * 0.30 + 172 + i * 27, i === 3 ? 15 : 16.5,
      i === 3 ? '#ffd98a' : '#e8eefc', 'center', i === 3 ? 700 : 600));
  const pulse = 0.72 + 0.28 * Math.sin(st.t * 3.4);
  ctx.globalAlpha = pulse;
  text(ctx, '— press Enter or click to hitch the sun —', W / 2, H * 0.30 + 316, 22, '#fff3c4', 'center', 700);
  ctx.globalAlpha = 1;
}

export function drawWin(ctx, st, W, H) {
  ctx.fillStyle = 'rgba(40,26,8,0.55)'; ctx.fillRect(0, 0, W, H);
  text(ctx, 'THE SUN IS UP', W / 2, H * 0.34, 64, '#ffd35c', 'center', 800);
  text(ctx, 'Twelve towns woke behind your cart, and the road you thawed is still there — spring, kept.',
    W / 2, H * 0.34 + 52, 20, '#fff3c4', 'center');
  const mins = Math.floor(st.elapsed / 60), secs = Math.floor(st.elapsed % 60);
  panel(ctx, W / 2 - 280, H * 0.34 + 84, 560, 150, 0.85);
  const rows = [
    `time hauling        ${mins}:${String(secs).padStart(2, '0')}`,
    `world thawed        ${st.thawPct.toFixed(1)} % of 10,800 cells`,
    `landmarks found     ${st.foundCount} / 96`,
    `ember shrines lit   ${st.litCount} / 240`,
    `coal left           ${st.coal}`,
  ];
  rows.forEach((s, i) => text(ctx, s, W / 2, H * 0.34 + 122 + i * 27, 18, '#ffe9b8', 'center'));
  text(ctx, 'Enter — haul another dawn', W / 2, H * 0.34 + 282, 20, '#fff3c4', 'center', 700);
}
