// The dartboard: a painted picture, plus invisible tap zones laid over it.
// The picture has a real board's proportions apart from slightly wider rings.
// The tap zones for the bull, treble and double are wider than what you see.
import { TARGETS } from './engine.js';
import { tr } from './lang.js';

export const ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
const SEEN = { bull: 9.5, outer: 21, t1: 105, t2: 117, d1: 177, d2: 189 };
const ZONE = { bull: 17, outer: 36, t1: 93, t2: 129, d1: 160, d2: 208 };
export const HALF = 210; // the board is drawn in a square from -210 to 210
const FONT = '"Barlow Condensed","Arial Narrow",sans-serif';
const rad = (deg) => ((deg - 90) * Math.PI) / 180;

function paint(canvas, cricket) {
  const c = canvas.getContext('2d');
  const k = canvas.width / (2 * HALF);
  c.setTransform(k, 0, 0, k, canvas.width / 2, canvas.height / 2);
  c.clearRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  const disc = (r, fill, x = 0, y = 0) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = fill; c.fill(); };
  const fade = (x, y, r1, r2, stops) => { const g = c.createRadialGradient(x, y, r1, x, y, r2); stops.forEach(([at, col]) => g.addColorStop(at, col)); return g; };
  const bed = (r1, r2, i) => { c.beginPath(); c.arc(0, 0, r2, rad(i * 18 - 9), rad(i * 18 + 9)); c.arc(0, 0, r1, rad(i * 18 + 9), rad(i * 18 - 9), true); c.closePath(); };

  // The black surround, with a lit upper-left edge
  const rim = c.createLinearGradient(-150, -160, 150, 160);
  [[0, '#6a6a66'], [0.35, '#23231f'], [1, '#050505']].forEach(([at, col]) => rim.addColorStop(at, col));
  disc(209.5, rim); disc(207.8, '#151513');

  // Sisal beds
  ORDER.forEach((n, i) => {
    const [plain, ring] = i % 2 ? ['#e2d2a4', '#0f6e47'] : ['#1d1b18', '#bb211d'];
    for (const [r1, r2, col] of [[SEEN.outer, SEEN.t1, plain], [SEEN.t1, SEEN.t2, ring], [SEEN.t2, SEEN.d1, plain], [SEEN.d1, SEEN.d2, ring]]) {
      bed(r1, r2, i); c.fillStyle = col; c.fill();
    }
  });
  disc(SEEN.outer, '#0f6e47'); disc(SEEN.bull, '#bb211d');

  // Fibre ends: the board is cut across the grain, so the texture is fine dots
  for (let i = 0; i < 26000; i++) {
    const r = Math.sqrt(Math.random()) * 206, a = Math.random() * 6.2832, on = r < SEEN.d2;
    const s = 0.35 + Math.random() * (on ? 0.75 : 0.45);
    c.fillStyle = Math.random() < 0.5 ? `rgba(255,248,225,${on ? 0.13 : 0.05})` : `rgba(20,10,0,${on ? 0.2 : 0.25})`;
    c.fillRect(r * Math.cos(a), r * Math.sin(a), s, s * (0.7 + Math.random()));
  }
  // Wear around the treble 20 and 19, where most darts land
  for (const [i, many] of [[0, 90], [11, 60], [2, 25]]) for (let j = 0; j < many; j++) {
    const a = rad(i * 18 + (Math.random() + Math.random() - 1) * 13), r = 111 + (Math.random() + Math.random() - 1) * 26;
    disc(0.55, i % 2 ? 'rgba(70,45,10,.5)' : 'rgba(0,0,0,.6)', r * Math.cos(a), r * Math.sin(a));
  }

  // Numbers that do not count in Cricket
  if (cricket) ORDER.forEach((n, i) => { if (!TARGETS.includes(n)) { bed(SEEN.outer, SEEN.d2, i); c.fillStyle = 'rgba(24,26,24,.74)'; c.fill(); } });

  // Light from the upper left
  disc(SEEN.d2, fade(-70, -90, 20, 320, [[0, 'rgba(255,250,235,.17)'], [0.45, 'rgba(255,250,235,0)'], [1, 'rgba(0,0,0,.42)']]));

  // Wires: a shadow, the steel, and a thin glint
  const wires = (dx, dy, col, w) => {
    c.save(); c.translate(dx, dy); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round';
    for (let i = 0; i < 20; i++) {
      const a = rad(i * 18 + 9);
      c.beginPath(); c.moveTo(SEEN.outer * Math.cos(a), SEEN.outer * Math.sin(a)); c.lineTo(192.5 * Math.cos(a), 192.5 * Math.sin(a)); c.stroke();
    }
    for (const r of Object.values(SEEN)) { c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); }
    c.restore();
  };
  wires(0.9, 1.3, 'rgba(0,0,0,.55)', 1.7);
  wires(0, 0, '#8d918f', 1.35);
  wires(-0.25, -0.3, 'rgba(255,255,255,.75)', 0.45);

  // Number ring
  for (const [d, col, w] of [[0.9, 'rgba(0,0,0,.7)', 1.6], [0, '#9a9e9c', 1.2], [-0.25, 'rgba(255,255,255,.7)', 0.4]]) {
    c.beginPath(); c.arc(d, d, 206.8, 0, 7); c.strokeStyle = col; c.lineWidth = w; c.stroke();
  }
  c.font = `700 19px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  ORDER.forEach((n, i) => {
    const x = 198.6 * Math.cos(rad(i * 18)), y = 198.6 * Math.sin(rad(i * 18)) + 0.8;
    c.globalAlpha = cricket && !TARGETS.includes(n) ? 0.35 : 1;
    c.fillStyle = '#000'; c.fillText(n, x + 0.9, y + 1.2);
    const steel = c.createLinearGradient(0, y - 9, 0, y + 9);
    steel.addColorStop(0, '#ffffff'); steel.addColorStop(1, '#c3c7c4');
    c.fillStyle = steel; c.fillText(n, x, y);
  });
  c.globalAlpha = 1;
}

// Painted once per look and then reused, so scoring a dart stays instant.
const painted = {};
export function boardPicture(kind) {
  if (!painted[kind]) {
    const canvas = Object.assign(document.createElement('canvas'), { width: 1400, height: 1400 });
    canvas.setAttribute('aria-hidden', 'true');
    paint(canvas, kind === 'cricket');
    painted[kind] = canvas;
    document.fonts?.load(`700 22px ${FONT}`).then(() => paint(canvas, kind === 'cricket'), () => {});
  }
  return painted[kind];
}

const at = (r, deg) => `${(r * Math.cos(rad(deg))).toFixed(1)} ${(r * Math.sin(rad(deg))).toFixed(1)}`;
const path = (r1, r2, i) => { const a = i * 18 - 9, b = a + 18; return `M${at(r1, a)}A${r1} ${r1} 0 0 1 ${at(r1, b)}L${at(r2, b)}A${r2} ${r2} 0 0 0 ${at(r2, a)}Z`; };
const beds = (r, attrs) => ORDER.flatMap((n, i) => [['S', r.outer, r.t1, 'i'], ['T', r.t1, r.t2, ''], ['S', r.t2, r.d1, 'o'], ['D', r.d1, r.d2, '']]
  .map(([m, r1, r2, part]) => `<path ${attrs(`${m}${n}`, part)} d="${path(r1, r2, i)}"/>`)).join('') +
  `<circle ${attrs('S25', '')} r="${r.outer}"/><circle ${attrs('D25', '')} r="${r.bull}"/>`;
const layers = (goals) => `<g class="lit">${beds(SEEN, (code, part) => `data-lit="${code}${part}"${goals.includes(code) ? ' class="goal"' : ''}`)}</g><g class="zones">${beds(ZONE, (code, part) => `data-s="${code}" data-k="${code}${part}"`)}</g>`;

const dart = ([x, y], i) => `<g transform="translate(${x} ${y}) rotate(${[-6, 9, 1][i % 3]})">
  <path d="M1 1 15 31" stroke="#000" stroke-opacity=".4" stroke-width="5" stroke-linecap="round" transform="translate(5 3)"/>
  <path d="M0 0 3 7.5" stroke="#e9ecea" stroke-width="1.6" stroke-linecap="round"/><path d="M3 7.5 8.5 21" stroke="#767b79" stroke-width="5" stroke-linecap="round"/><path d="M2.4 8 7.8 21" stroke="#d9dddb" stroke-width="1.3" stroke-linecap="round"/>
  <path d="M8.5 21 11.5 28" stroke="#111" stroke-width="2.4"/><path d="M10 25 4 35 9 44 15 38Z" fill="#ffd21f" stroke="#6d5600" stroke-width=".7"/><path d="M10 25 21 29 23 39 15 38Z" fill="#e5a900" stroke="#6d5600" stroke-width=".7"/></g>`;

/** goals: segments to light up because they count right now. */
export const tapZones = (pins, label, goals = []) => `<svg id="dartboard" viewBox="${-HALF} ${-HALF} ${2 * HALF} ${2 * HALF}" role="img" aria-label="${label}">${layers(goals)}<g pointer-events="none">${pins.filter(Boolean).map(dart).join('')}</g></svg>`;

/** Draws the part of the board under a finger, enlarged, with the aimed segment lit. */
export function magnify(canvas, kind, x, y, scale, lit) {
  const c = canvas.getContext('2d'), size = canvas.width, picture = boardPicture(kind);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = '#0c5b3f'; c.fillRect(0, 0, size, size);
  c.setTransform(scale, 0, 0, scale, size / 2 - x * scale, size / 2 - y * scale);
  c.drawImage(picture, -HALF, -HALF, 2 * HALF, 2 * HALF);
  if (lit) {
    const shape = new Path2D(lit.getAttribute('d') ?? undefined);
    if (lit.tagName === 'circle') shape.arc(0, 0, Number(lit.getAttribute('r')), 0, 7);
    c.fillStyle = 'rgba(255,210,31,.55)'; c.fill(shape);
    c.strokeStyle = '#fff'; c.lineWidth = 1.6; c.stroke(shape);
  }
  c.setTransform(1, 0, 0, 1, size / 2, size / 2);
  const u = size / 150;
  for (const [w, col] of [[4 * u, '#000'], [2 * u, '#fff']]) {
    c.strokeStyle = col; c.lineWidth = w; c.beginPath();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { c.moveTo(dx * 4 * u, dy * 4 * u); c.lineTo(dx * 12 * u, dy * 12 * u); }
    c.stroke();
  }
}

/** Moves a tap into the segment it scored, so the dart is drawn in the right place. */
export function settle(x, y, code) {
  const r = Math.hypot(x, y) || 0.01;
  const inside = (lo, hi) => Math.min(hi - 2.5, Math.max(lo + 2.5, r));
  const to = code === 'D25' ? Math.min(r, 5) : code === 'S25' ? inside(SEEN.bull, SEEN.outer)
    : code[0] === 'T' ? inside(SEEN.t1, SEEN.t2) : code[0] === 'D' ? inside(SEEN.d1, SEEN.d2)
      : r < 111 ? inside(SEEN.outer, SEEN.t1) : inside(SEEN.t2, SEEN.d1);
  return [((x * to) / r).toFixed(1), ((y * to) / r).toFixed(1)];
}

const MAP = { bull: 14, outer: 34, t1: 96, t2: 122, d1: 166, d2: 192 };
/** A plain board shaded by how many darts landed in each segment. Inner and outer singles count together. */
export function dartMap(hits) {
  const most = Math.max(1, ...Object.entries(hits).map(([c, n]) => (c === 'M' ? 0 : n)));
  const said = (code) => {
    const n = hits[code] || 0, num = code.slice(1);
    const seg = num === '25' ? (code[0] === 'D' ? 'Bull 50' : 'Bull 25') : `${tr({ S: 'Single', D: 'Double', T: 'Treble' }[code[0]])} ${num}`;
    return n === 1 ? tr('{seg}: 1 dart', { seg }) : tr('{seg}: {n} darts', { seg, n });
  };
  const shade = (code) => `data-c="${code}" data-t="${said(code)}" fill-opacity="${hits[code] ? (0.12 + 0.88 * Math.sqrt(hits[code] / most)).toFixed(2) : 0}"`;
  return `<svg viewBox="-222 -222 444 444" role="img" aria-label="${tr('Dartboard shaded by where the darts landed')}">${beds(MAP, shade)}${ORDER.map((n, i) => { const [x, y] = at(207, i * 18).split(' '); return `<text x="${x}" y="${y}">${n}</text>`; }).join('')}</svg>`;
}
