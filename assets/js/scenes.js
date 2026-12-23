/* The buildings: the sun's light, every model (SCENES), and drawing them (getWorld, drawWorld).
   Shared by the home page (assets/js/day.js) and the share cards (scripts/og/card.html).
   Needs assets/js/sky.js and assets/js/pixel-engine.js, loaded first. */
'use strict';
// rest days: weekends and these fixed-date public holidays are "home", other days "the office" (README 2.4).
// Only the fixed dates: on the homepage, check-ins cover the rest (lunar holidays, days off, make-up workdays).
const HOLIDAYS = { '01-01': "New Year's Day", '02-28': 'Peace Memorial Day', '04-04': "Children's Day", '05-01': 'Labor Day',
  '09-28': "Teachers' Day", '10-10': 'National Day', '10-25': 'Retrocession Day', '12-25': 'Constitution Day' };
/* ================= sun & light =================
   The sun and the page colour come from assets/js/sky.js (the notes use them too). */
const sunAt = ms => siteSky.sunAt(ms);
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
const bgFor = alt => siteSky.bgFor(alt);
const hex = c => siteSky.hex(c);
function lightFor(ms) {
  const s = sunAt(ms), alt = s.alt;
  const n = cl((4 - alt) / 14, 0, 1);
  const warm = alt > -3 && alt < 12 ? cl(1 - Math.abs(alt - 3) / 9, 0, 1) : 0;
  let sx = .5, sy = -.1;
  if (alt > 4) {
    const len = cl(.6 / Math.tan(alt * Math.PI / 180), .35, 1.1);
    sx = -Math.sin(s.az) * len; sy = Math.cos(s.az) * len;
  }
  return {
    alt, az: s.az, n, warm,
    kr: mix(1, .56, n) * (1 + .07 * warm), kg: mix(1, .6, n) * (1 + .01 * warm), kb: mix(1, .84, n) * (1 - .09 * warm),
    lit: cl((3 - alt) / 8, 0, 1),
    // after dark: the outline facing the sky turns light (the engine darkens it, which is lost on a dark sky),
    // and colours keep their saturation instead of greying as the light drops
    rim: cl((-2 - alt) / 6, 0, 1) * .5, sat: 1 + .3 * n,
    sx: Math.round(sx * 20) / 20, sy: Math.round(sy * 20) / 20,
    bg: bgFor(alt),
  };
}

/* ================= scenes ================= */
const C = {
  WHITE: [238, 236, 230], GLASS: [58, 72, 82], CURTAIN: [96, 116, 132], FIN: [214, 216, 214], CONC: [186, 184, 178], WOOD: [126, 90, 60], WOOD_L: [172, 130, 88],
  STONE: [170, 168, 160], PAVE: [204, 200, 192], CURB: [160, 158, 152],
  SAND: [226, 210, 172], WATER: [94, 148, 170], VERMIL: [204, 66, 40], INK: [44, 40, 40], BARKROOF: [120, 84, 64],
  POT: [176, 98, 64], GREEN: [86, 124, 70], DECK: [150, 112, 80],
  ALU: [196, 200, 204], ALU_D: [120, 126, 134], BASE: [168, 166, 160], PLASTER: [238, 234, 226], OAK: [196, 160, 118], OAK_L: [214, 184, 142],
  STEEL: [62, 64, 70], LAMP: [250, 226, 170], SCREEN: [96, 150, 190], CODE: [210, 236, 250], CABINET: [236, 234, 228], COUNTER: [70, 70, 74],
  RUG: [214, 194, 160], SOFA: [128, 146, 128], MUSTARD: [214, 164, 58], CORAL: [214, 104, 84], SAGE: [150, 170, 130], STEAM: [236, 236, 236],
  SHIBA: [212, 136, 70], CAT: [58, 56, 62], CREAM: [244, 234, 214], DEER: [164, 116, 74], NOSE: [40, 30, 28],
};
const toneCache = new Map();
function closeTones(e, base) {
  let t = toneCache.get(base);
  if (!t) { t = [.9, .95, 1, 1.04].map(k => e.rgb(base[0] * k, base[1] * k, base[2] * k)); toneCache.set(base, t); }
  return t;
}
function surface(e, base, x, y, ix, iy, amp = .8) {
  const v = .5 + (e.noise(x * .8, y * .8) - .5) * amp;
  return closeTones(e, base)[e.clamp(Math.floor(v * 4 + (e.bayerAt(ix, iy) - .5) * .6), 0, 3)];
}
function edgeOf(e, x, y, a, b, ix, iy) {
  const edge = Math.pow(Math.pow(Math.abs(x) / a, 4) + Math.pow(Math.abs(y) / b, 4), .25);
  const r = edge + (e.noise(x * 1.6, y * 1.6) - .5) * .12;
  if (r > 1.04) return null;
  if (r > .93 && e.hash(ix, iy) < (r - .93) / .11) return null;
  return r;
}
function grassAt(e, x, y, ix, iy, i) {
  e.kinds[i] = e.KIND_GRASS;
  const t = e.noise(x * .9, y * .9) * 1.15 + (e.hash(ix, iy) - .5) * .55 - .08;
  return e.rgb(...e.GRASS[e.clamp(Math.floor(t * 4.2), 0, 3)]);
}
function waterAt(e, x, y, ix, iy) {
  const tones = closeTones(e, C.WATER);
  if (e.hash(ix, iy) > .988) return e.rgb(214, 232, 236);
  const v = .5 + Math.sin((x + y) * 2.2 + e.noise(x * .7, y * .7) * 4) * .22;
  return tones[e.clamp(Math.floor(v * 4 + (e.bayerAt(ix, iy) - .5) * .7), 0, 3)];
}
function boxShadow(e, x0, y0, x1, y1, z) {
  const n = Math.max(2, Math.ceil(z / .8));
  for (let k = 0; k <= n; k++) { const zz = .2 + (z - .2) * k / n; for (let x = x0; x <= x1; x += .4) for (let y = y0; y <= y1; y += .4) e.castShadow(x, y, zz, .32); }
}
/* Lettering on a wall, in a 3×5 pixel font, drawn in screen pixels so it stays sharp and readable.
   It follows the wall's slope the way pixel-art signs do: at scale 2 every font column steps one pixel,
   at scale 1 every letter steps as a whole. face 'y' = a wall facing +y (letters run toward +x),
   face 'x' = a wall facing +x (letters run toward −y). x, y, z = the centre of the text's top edge on that wall. */
const FONT3 = {
  A: '010101111101101', B: '110101110101110', C: '111100100100111', E: '111100110100111', G: '111100101101111', H: '101101111101101',
  I: '111010010010111', K: '101110100110101', L: '100100100100111', M: '1000111011101011000110001', N: '10011101101110011001', O: '111101101101111',
  R: '110101110101101', S: '111100111001111', T: '111010010010010', W: '1000110001101011010101010', Y: '101101010010010', D: '110101101101110',
  Z: '111001010100111', U: '101101101101111', X: '101101010101101', F: '111100110100100', P: '110101110100100', o: '000111101101111', g: '111101111001111', l: '010010010010010', e: '111101111100111', ' ': '000000000000000',
};
function signIso(e, text, { face = 'y', x, y, z, scale = 2, colors }) {
  const glyph = ch => FONT3[ch] || FONT3[ch.toUpperCase()] || FONT3[' '];
  const adv = ch => ch === ' ' ? 2 : glyph(ch).length / 5 + 1;
  const chars = [...text], cols = chars.reduce((w, ch) => w + adv(ch), -1);
  const p = e.project(x, y, z), dir = face === 'y' ? 1 : -1;
  const ox = Math.round(p.sx - cols * scale / 2), oy = Math.round(p.sy - dir * cols * scale / 4);
  let col = 0;
  chars.forEach((ch, k) => {
    const g = glyph(ch), gw = g.length / 5, color = e.rgb(...colors[k % colors.length]);
    for (let r = 0; r < 5; r++) for (let c = 0; c < gw; c++) {
      if (g[r * gw + c] !== '1') continue;
      const cc = col + c, step = scale >= 2 ? cc * scale / 2 : Math.floor(col / 2);
      const sx = ox + cc * scale, sy = oy + dir * step + r * scale;
      for (let a = 0; a < scale; a++) for (let b = 0; b < scale; b++) {
        const ix = sx + a, iy = sy + b;
        if (ix < 0 || iy < 0 || ix >= e.W || iy >= e.H) continue;
        e.pix[iy * e.W + ix] = color;
      }
    }
    col += adv(ch);
  });
}
/* Small things that move, on the home page only: flags in the wind, birds, ripples, plants, a blinking light.
   A scene hands them to e.moving(fn); the home page calls fn(e, t) on every frame (t in seconds, stepped at 8 fps).
   The timeline draws the building still, so there fn(e, null) runs once: the same thing, at rest. */
const POLE = [120, 122, 126];
// a cloth hanging from a pole at (x, y), top edge at z: ripples run from the pole to the free end
function cloth(e, x, y, z, len, ht, colorAt, t, phase = 0) {
  for (let u = 0; u <= len; u += .03) {
    const k = u / len, w = t == null ? 0 : t * 3.4 - k * 4.4 + phase;
    const dy = t == null ? 0 : Math.sin(w) * .1 * k, dz = t == null ? 0 : (Math.sin(w * .6 + 1) * .05 - .05 * k) * k;
    const s = t == null ? 0 : Math.cos(w); // the slope of the fold: the side turned to the light is brighter
    const level = s > .5 ? 4 : s > -.5 ? 3 : 2;
    for (let v = 0; v <= ht; v += .03) e.plot(x + u, y + dy, z - v + dz, e.rampOf(colorAt(k, v / ht))[level]);
  }
}
function flag(e, x, y, h, color, z0 = 0) {
  e.box(x - .03, y - .03, z0, x + .03, y + .03, z0 + h, POLE);
  e.moving((e, t) => cloth(e, x + .03, y, z0 + h - .05, .52, .38, () => color, t, x * 1.7 + y));
}
const US_RED = [186, 46, 44], US_WHITE = [240, 240, 236], US_BLUE = [44, 56, 110];
function usFlag(e, x, y, h, z0 = 0) {
  e.box(x - .03, y - .03, z0, x + .03, y + .03, z0 + h, POLE);
  e.moving((e, t) => cloth(e, x + .03, y, z0 + h - .05, .58, .4, (u, v) => u < .45 && v < .55 ? US_BLUE : Math.floor(v * 7) % 2 ? US_WHITE : US_RED, t, x * 1.3 + y * .7));
}
const KR_RED = [200, 48, 52], KR_BLUE = [32, 72, 150], KR_WHITE = [244, 244, 240];
function krFlag(e, x, y, h, z0 = 0) {
  e.box(x - .03, y - .03, z0, x + .03, y + .03, z0 + h, POLE);
  e.moving((e, t) => cloth(e, x + .03, y, z0 + h - .05, .56, .38, (u, v) => Math.hypot((u - .5) * .56, (v - .5) * .38) < .1 ? (v < .5 ? KR_RED : KR_BLUE) : KR_WHITE, t, x + y));
}
const ROC_RED = [206, 44, 48], ROC_BLUE = [36, 56, 140];
function rocFlag(e, x, y, h, z0 = 0) {
  e.box(x - .03, y - .03, z0, x + .03, y + .03, z0 + h, POLE);
  e.moving((e, t) => cloth(e, x + .03, y, z0 + h - .05, .56, .38, (u, v) => u < .5 && v < .5 ? ROC_BLUE : ROC_RED, t, x + y * 1.3));
}
const SG_RED = [222, 46, 60], SG_WHITE = [244, 244, 240];
function sgFlag(e, x, y, h, z0 = 0) {
  e.box(x - .03, y - .03, z0, x + .03, y + .03, z0 + h, POLE);
  e.moving((e, t) => cloth(e, x + .03, y, z0 + h - .05, .56, .38, (u, v) => v < .5 ? SG_RED : SG_WHITE, t, x + y * .9));
}
// a person standing at (x, y) on a surface at height z: a body and a head, bobbing as they walk
function walker(e, t, x, y, z, col, ph = 0) {
  const bob = e.STILL || t == null ? 0 : Math.abs(Math.sin((t + ph) * 7)) * .05;
  e.capsule([x, y, z + .2 + bob], [x, y, z + .72 + bob], .19, .16, () => col);
  e.sphere(x, y, z + .98 + bob, .15, [224, 190, 160]);
}
// a few birds circling the building, wings up and down; hidden while they pass behind it
const BIRD = [[[-2, -1], [-1, 0], [0, 0], [1, 0], [2, -1]], [[-2, 1], [-1, 0], [0, 0], [1, 0], [2, 1]]];
function birds(e, t, cx, cy, r, z, n = 3) {
  if (t == null) return;
  const ink = e.rgb(58, 56, 64);
  for (let k = 0; k < n; k++) {
    const a = t * .16 + k * .45, p = e.project(cx + Math.cos(a) * (r + k * .5), cy + Math.sin(a) * (r + k * .5), z + k * .5 + Math.sin(t * .6 + k) * .3);
    for (const [dx, dy] of BIRD[Math.floor(t * 4 + k * 3) % 2]) {
      const ix = Math.round(p.sx) + dx, iy = Math.round(p.sy) + dy;
      if (ix < 0 || iy < 0 || ix >= e.W || iy >= e.H) continue;
      const i = iy * e.W + ix;
      if (p.d <= e.zb[i]) continue;
      e.zb[i] = p.d; e.pix[i] = ink;
    }
  }
}
// rings spreading on water around a point at ground level
function ripples(e, t, x, y) {
  if (t == null) return;
  const c = e.rgb(176, 214, 230);
  for (let k = 0; k < 2; k++) {
    const f = (t * .35 + k * .5) % 1, r = .3 + f * 1.1;
    for (let a = 0; a < 6.283; a += .07) if (e.hash(Math.round(a * 30), k) > f * .8) e.plot(x + Math.cos(a) * r, y + Math.sin(a) * r * .9, .01, c);
  }
}
// an aircraft warning light on top of something tall: on, off, on
function beacon(e, t, x, y, z) {
  if (t == null || Math.floor(t * 1.25) % 2 === 0) e.sphere(x, y, z, .14, [236, 52, 40], 'gloss');
}

/* The home: a book wall (one coloured book per note) and glass that lets the room under it show through. */
const HOME_TREES = [[-2.9, 4.5], [3.5, -4.6]];
// the shiba's round at home: along the book wall, out the open side onto the sidewalk, back in past the table
const HOME_WALK = [[-.95, .9], [-.95, 2.4], [-.2, 2.9], [.4, 3.7], [2.6, 3.9], [3.3, 2.8], [3.3, -.5], [2.5, -1.0], [1.6, -1.0], [0, -.9], [-.6, .2]];
// a point at distance d along a closed path of [x, y] corners, and the way it faces there
function alongPath(pts, d) {
  const segs = pts.map((a, k) => { const b = pts[(k + 1) % pts.length]; return [a, b, Math.hypot(b[0] - a[0], b[1] - a[1])]; });
  let s = d % segs.reduce((n, g) => n + g[2], 0);
  for (const [a, b, len] of segs) {
    if (s > len) { s -= len; continue; }
    const f = s / len;
    return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, yaw: Math.atan2(b[1] - a[1], b[0] - a[0]) };
  }
  return { x: pts[0][0], y: pts[0][1], yaw: 0 };
}
const NOTE_BOOKS = [[214, 72, 52], [236, 176, 48], [44, 132, 140], [52, 84, 170], [126, 170, 84], [196, 96, 150]];
const PLAIN_BOOKS = [[150, 146, 138], [178, 172, 160], [124, 122, 118], [204, 198, 184], [140, 132, 120], [166, 160, 152]];
// shelves on the wall at x = x0 (front at x1), from y0 to y1 and z0 to z1. Grey books, plants, records and vases fill
// it from the start, so it never looks empty; each note turns one book into a coloured one, from the top left
// (top shelf first; on screen, left is +y).
function bookWall(e, notes, x0, x1, y0, y1, z0, z1) {
  const { box } = e, rows = 8, cols = Math.round((y1 - y0) / .72), rh = (z1 - z0) / rows, cw = (y1 - y0) / cols;
  for (let r = 0; r <= rows; r++) box(x0, y0, z0 + r * rh - .05, x1, y1, z0 + r * rh, C.OAK);
  for (let c = 0; c <= cols; c++) box(x0, y0 + c * cw - .025, z0, x1, y0 + c * cw + .025, z1, C.OAK);
  let j = 0;
  const plants = [];
  for (let r = rows - 1; r >= 0; r--) for (let c = cols - 1; c >= 0; c--) {
    const zb = z0 + r * rh, ya = y0 + c * cw + .04, yb = y0 + (c + 1) * cw - .04, ym = (ya + yb) / 2, h = e.hash(c * 7 + 1, r * 5 + 2);
    // a few cells (never the top-left one, where the coloured books start) hold something else
    if (r < rows - 1 && h < .24) {
      const kind = Math.floor(e.hash(c, r + 9) * 3) === 2 && r > 2 ? 0 : Math.floor(e.hash(c, r + 9) * 3);
      if (kind === 0) {
        box(x0 + .1, ym - .12, zb, x1 - .08, ym + .12, zb + .2, C.POT);
        plants.push([(x0 + x1) / 2, ym, zb + .32]);
      } else if (kind === 1) {
        for (let k = 0; k < 3; k++) box(x0 + .04, ym - .2 + k * .03, zb, x1 - .06, ym - .17 + k * .03, zb + .4, [C.INK, C.CORAL, C.CREAM][k]);
      } else {
        e.capsule([(x0 + x1) / 2, ym, zb + .02], [(x0 + x1) / 2, ym, zb + .26], .1, .06, () => [222, 214, 196]);
      }
      continue;
    }
    for (let y = yb, k = 0; ; k++) {
      const w = .07 + e.hash(c * 31 + k, r) * .05;
      if (y - w < ya) break;
      const note = j < notes.length, ht = note ? rh * .84 : rh * (.58 + e.hash(k, c * 3 + r) * .22);
      box(x0 + .04, y - w, zb, x1 - .03 - (note ? 0 : .02), y - .008, zb + ht, note ? NOTE_BOOKS[j % NOTE_BOOKS.length] : PLAIN_BOOKS[Math.floor(e.hash(k * 3, c + r * 11) * PLAIN_BOOKS.length)]);
      if (note) j++;
      y -= w;
    }
  }
  // the plants on the shelves trail and sway a little
  e.moving((e, t) => plants.forEach(([x, y, z], k) => {
    const sw = t == null ? 0 : Math.sin(t * 1.5 + k * 1.9) * .04;
    e.sphere(x, y + sw, z, .17, C.GREEN, 'rough');
    e.sphere(x + .06, y - sw, z - .2, .1, C.GREEN, 'rough');
  }));
}
// a flat pane of glass at height z: it does not hide what is under it, it tints it, with a few bright streaks
function glassPane(e, x0, y0, x1, y1, z) {
  const seen = new Uint8Array(e.W * e.H), G = [168, 200, 214], HI = [240, 246, 248];
  for (let a = x0; a <= x1; a += .03) for (let b = y0; b <= y1; b += .03) {
    const p = e.project(a, b, z), ix = p.sx | 0, iy = p.sy | 0;
    if (ix < 0 || iy < 0 || ix >= e.W || iy >= e.H) continue;
    const i = iy * e.W + ix, c = e.pix[i];
    if (seen[i] || p.d <= e.zb[i] || !(c >>> 24)) continue;
    seen[i] = 1;
    const streak = (((a + b) % 1.6) + 1.6) % 1.6 < .16, k = streak ? .62 : .42, to = streak ? HI : G;
    e.pix[i] = e.rgb(mix(c & 255, to[0], k), mix(c >> 8 & 255, to[1], k), mix(c >> 16 & 255, to[2], k));
  }
}
function pacer(e, t, x0, x1, speed) {
  const L = x1 - x0, s = (e.STILL ? L * .4 : t * speed) % (2 * L), fwd = s < L;
  return { x: x0 + (fwd ? s : 2 * L - s), yaw: fwd ? 0 : Math.PI };
}
function shiba(e, x, y, yaw, t, z0 = 0) {
  const fx = Math.cos(yaw), fy = Math.sin(yaw);
  const P = (a, b, c) => [x + fx * a - fy * b, y + fy * a + fx * b, c + z0];
  const add = (a, b, r0, r1, col) => e.dynamicAdd(a, b, r0, r1, () => col);
  const sw = e.STILL ? 0 : Math.sin(t * 9) * .12;
  for (const [a, b, s] of [[.3, .14, 1], [.3, -.14, -1], [-.3, .14, -1], [-.3, -.14, 1]]) add(P(a, b, .45), P(a + sw * s, b, .06), .07, .06, C.SHIBA);
  add(P(-.32, 0, .55), P(.32, 0, .6), .23, .24, C.SHIBA);
  add(P(-.05, 0, .42), P(.25, 0, .46), .14, .14, C.CREAM);
  add(P(.52, 0, .82), P(.52, 0, .82), .2, .2, C.SHIBA);
  add(P(.7, 0, .76), P(.76, 0, .74), .1, .08, C.CREAM);
  add(P(.84, 0, .76), P(.84, 0, .76), .035, .035, C.NOSE);
  add(P(.48, .1, 1.0), P(.5, .1, 1.08), .06, .03, C.SHIBA);
  add(P(.48, -.1, 1.0), P(.5, -.1, 1.08), .06, .03, C.SHIBA);
  add(P(-.42, 0, .78), P(-.34, 0, .92), .1, .09, C.CREAM);
}
// a black-and-white cat sitting at (x, y) on a surface at height z, facing yaw; its tail sweeps and its head turns now and then
function cat(e, x, y, z, yaw, t, k = 1.3) {
  const fx = Math.cos(yaw), fy = Math.sin(yaw);
  const P = (a, b, c) => [x + (fx * a - fy * b) * k, y + (fy * a + fx * b) * k, z + c * k];
  const add = (a, b, r0, r1, col) => e.dynamicAdd(a, b, r0 * k, r1 * k, () => col);
  const sw = e.STILL ? 0 : Math.sin(t * 2.2), look = e.STILL ? 0 : (Math.floor(t / 3) % 3 === 1 ? .06 : 0);
  add(P(-.1, 0, .12), P(-.1, 0, .12), .2, .2, C.CAT);
  add(P(-.04, 0, .2), P(.03, 0, .4), .15, .12, C.CAT);
  add(P(.08, 0, .16), P(.09, 0, .34), .08, .07, C.CREAM);
  add(P(.12, look, .55), P(.12, look, .55), .13, .13, C.CAT);
  add(P(.12, look + .07, .64), P(.12, look + .08, .74), .04, .02, C.CAT);
  add(P(.12, look - .07, .64), P(.12, look - .08, .74), .04, .02, C.CAT);
  add(P(.22, look, .5), P(.22, look, .5), .05, .05, C.CREAM);
  add(P(.25, look, .53), P(.25, look, .53), .025, .025, C.CORAL);
  add(P(-.26, 0, .04), P(-.2, .18 + sw * .14, .05 + Math.abs(sw) * .06), .05, .04, C.CAT);
}
// the same cat walking: body level, legs stepping, tail up
function catWalking(e, x, y, z, yaw, t, k = 1.3) {
  const fx = Math.cos(yaw), fy = Math.sin(yaw);
  const P = (a, b, c) => [x + (fx * a - fy * b) * k, y + (fy * a + fx * b) * k, z + c * k];
  const add = (a, b, r0, r1, col) => e.dynamicAdd(a, b, r0 * k, r1 * k, () => col);
  const st = Math.sin(t * 8) * .07;
  for (const [a, b, s] of [[.14, .07, 1], [.14, -.07, -1], [-.14, .07, -1], [-.14, -.07, 1]]) add(P(a, b, .22), P(a + st * s, b, .03), .04, .035, C.CAT);
  add(P(-.18, 0, .3), P(.16, 0, .32), .12, .12, C.CAT);
  add(P(.08, 0, .24), P(.14, 0, .26), .07, .07, C.CREAM);
  add(P(.3, 0, .42), P(.3, 0, .42), .12, .12, C.CAT);
  add(P(.3, .07, .5), P(.31, .08, .6), .04, .02, C.CAT);
  add(P(.3, -.07, .5), P(.31, -.08, .6), .04, .02, C.CAT);
  add(P(.39, 0, .38), P(.39, 0, .38), .05, .05, C.CREAM);
  add(P(-.3, 0, .34), P(-.38, Math.sin(t * 3) * .05, .62), .04, .03, C.CAT);
}
// now and then the cat gets up, walks along the back of the sofa, and sits down again at the other end
function catOnSofa(e, t, x, ya, yb, z) {
  if (e.STILL) return cat(e, x, ya, z, Math.PI / 2, 0);
  const c = t % 24, walk = (from, to, f) => catWalking(e, x, from + (to - from) * f, z, to > from ? Math.PI / 2 : -Math.PI / 2, t);
  if (c < 10) cat(e, x, ya, z, Math.PI / 2, t);
  else if (c < 13) walk(ya, yb, (c - 10) / 3);
  else if (c < 20) cat(e, x, yb, z, Math.PI / 2, t);
  else if (c < 23) walk(yb, ya, (c - 20) / 3);
  else cat(e, x, ya, z, Math.PI / 2, t);
}
function shibaLoop(e, t, cx, cy, rx, ry) {
  const th = t * .5;
  shiba(e, cx + Math.cos(th) * rx, cy + Math.sin(th) * ry, Math.atan2(ry * Math.cos(th), -rx * Math.sin(th)), t);
}
function deer(e, x, y, yaw, t) {
  const fx = Math.cos(yaw), fy = Math.sin(yaw);
  const P = (a, b, c) => [x + fx * a - fy * b, y + fy * a + fx * b, c];
  const add = (a, b, r0, r1, col) => e.dynamicAdd(a, b, r0, r1, () => col);
  const sw = e.STILL ? 0 : Math.sin(t * 5) * .16;
  for (const [a, b, s] of [[.42, .16, 1], [.42, -.16, -1], [-.42, .16, -1], [-.42, -.16, 1]]) add(P(a, b, .95), P(a + sw * s, b, .06), .08, .06, C.DEER);
  add(P(-.48, 0, 1.05), P(.45, 0, 1.12), .3, .3, C.DEER);
  add(P(.5, 0, 1.2), P(.72, 0, 1.62), .13, .11, C.DEER);
  add(P(.84, 0, 1.68), P(.98, 0, 1.6), .15, .1, C.DEER);
  add(P(.76, .12, 1.86), P(.74, .16, 1.94), .05, .04, C.DEER);
  add(P(.76, -.12, 1.86), P(.74, -.16, 1.94), .05, .04, C.DEER);
  add(P(-.66, 0, 1.12), P(-.7, 0, 1.0), .08, .06, C.CREAM);
}

/* Each scene: a tight plinth of ground around one large building. W/H/S/origin frame it. */
const SCENES = {
  // Fubon Liaoning Building (Liaoning St 177, Taipei): a slim blue glass tower split by dark recessed bands,
  // the Fubon logo at the top of its face, on a wide podium with a long glass band, a perforated metal panel
  // and a roof garden (wood deck, round planters, blue umbrellas, a lawn and solar panels)
  studio: {
    bare: true, S: 10, origin: 70, cx: .3, cy: .2, R: 6, zmax: 16,
    build(e, api) {
      const { box } = e, GL = [70, 104, 140], DARK = [40, 46, 56], MET = [168, 172, 176], SILV = [206, 210, 212];
      const TX0 = -2.6, TX1 = 2.6, TY0 = -3.0, TY1 = -.2, TOP = 15.4, PZ = 3.0;
      // tower: glass body, the dark recesses that split it, floor bands and mullions on the front (+y) and side (+x)
      api.emissive(() => box(TX0, TY0, 0, TX1, TY1, TOP, GL, 2), 'floors');
      for (const x of [-1.75, 1.55]) box(x, TY1 - .1, PZ, x + .2, TY1 + .02, TOP, DARK);
      box(TX1 - .1, -1.7, PZ, TX1 + .02, -1.5, TOP, DARK);
      for (let z = PZ + .6; z < TOP - 1; z += .62) {
        box(TX0, TY1, z, -1.75, TY1 + .16, z + .07, MET); box(1.75, TY1, z, TX1, TY1 + .16, z + .07, MET);
        box(TX1, TY0, z, TX1 + .16, TY1, z + .07, MET);
      }
      for (let x = -1.45; x < 1.5; x += .34) box(x, TY1, PZ, x + .05, TY1 + .05, TOP - 1, DARK);
      // light metal louvres across the top floors, the Fubon logo (blue over green) at their left
      for (let z = TOP - 1; z < TOP; z += .14) box(TX0, TY1, z, TX1, TY1 + .08, z + .07, SILV);
      for (let z = TOP - 1; z < TOP; z += .14) box(TX1, TY0, z, TX1 + .08, TY1, z + .07, SILV);
      box(-1.45, TY1 + .08, TOP - .5, -.95, TY1 + .12, TOP - .1, [46, 110, 196]);
      box(-1.3, TY1 + .08, TOP - .95, -.8, TY1 + .12, TOP - .55, [62, 168, 96]);
      box(TX0 - .05, TY0 - .05, TOP, TX1 + .05, TY1 + .05, TOP + .15, [104, 110, 118]);
      // podium: recessed glass ground floor, a long glass band above it, the perforated panel on the right
      const PX0 = -5.0, PX1 = 5.4, PY0 = -3.4, PY1 = 3.0;
      api.emissive(() => box(PX0 + .4, PY0 + .4, 0, PX1 - .4, PY1 - .5, 1.0, C.GLASS, 1), 'lobby');
      for (let x = PX0 + .6; x < PX1 - .4; x += .8) box(x, PY1 - .55, 0, x + .08, PY1 - .47, 1.0, MET);
      box(PX0, PY0, 1.0, PX1, PY1, 1.15, MET, 3);
      api.emissive(() => box(PX0, PY0, 1.15, 2.2, PY1, PZ - .2, [96, 128, 150], 4));
      for (let x = PX0 + .3; x < 2.2; x += .36) box(x, PY1, 1.15, x + .05, PY1 + .05, PZ - .2, DARK);
      box(2.2, PY0, 1.15, PX1, PY1, PZ - .2, [150, 154, 158], 5);
      for (let x = 2.35; x < PX1; x += .22) for (let z = 1.3; z < PZ - .3; z += .22) box(x, PY1, z, x + .08, PY1 + .03, z + .08, [118, 122, 128]);
      for (let y = PY0 + .15; y < PY1; y += .22) for (let z = 1.3; z < PZ - .3; z += .22) box(PX1, y, z, PX1 + .03, y + .08, z + .08, [118, 122, 128]);
      box(PX0 - .05, PY0 - .05, PZ - .2, PX1 + .05, PY1 + .05, PZ, SILV);
      // the teal logo on the lobby glass
      box(-1.1, PY1 - .5, .35, -.6, PY1 - .46, .85, [40, 170, 170]);
      // roof garden: wood deck in front of the tower, round white planters with trees, blue umbrellas
      box(PX0 + .2, TY1 + .1, PZ, 1.2, PY1 - .2, PZ + .06, C.DECK);
      for (const [x, y] of [[-4.2, 2.2], [-2.8, 1.0], [-1.4, 2.3], [-.2, 1.1]]) {
        box(x - .45, y - .45, PZ, x + .45, y + .45, PZ + .2, [236, 236, 232]);
        box(x - .35, y - .35, PZ + .2, x + .35, y + .35, PZ + .22, C.GREEN);
        e.moving((e, t) => e.sphere(x + (t == null ? 0 : Math.sin(t * 1.7 + x) * .1), y, PZ + .95, .5, C.GREEN, 'rough'));
      }
      for (const [x, y] of [[-3.4, .4], [.4, .3], [.7, 1.9]]) {
        box(x - .02, y - .02, PZ, x + .02, y + .02, PZ + .55, MET);
        box(x - .3, y - .3, PZ + .55, x + .3, y + .3, PZ + .62, [52, 112, 196]);
      }
      // the raised block on the right: lawn on its roof, solar panels beside it
      box(1.5, -1.8, PZ, PX1 - .2, PY1 - .2, PZ + .7, [210, 212, 210], 6);
      box(1.6, -1.7, PZ + .7, 3.6, PY1 - .3, PZ + .78, [120, 160, 82]);
      for (let x = 3.75; x < PX1 - .3; x += .45) box(x, -1.6, PZ + .7, x + .38, PY1 - .4, PZ + .82, [52, 64, 96]);
      // the white curved canopy over the MRT entrance, front left
      box(PX0 - .2, PY1 + .6, 0, PX0 + 1.6, PY1 + 1.6, .6, [180, 196, 204]);
      box(PX0 - .3, PY1 + .5, .6, PX0 + 1.7, PY1 + 1.7, .75, [244, 244, 240]);
      box(PX0 + .1, PY1 + .4, .75, PX0 + 1.3, PY1 + 1.8, .85, [244, 244, 240]);
      e.moving((e, t) => beacon(e, t, 0, -1.6, TOP + .35));
      boxShadow(e, TX0, TY0, TX1, TY1, TOP);
      boxShadow(e, PX0, PY0, PX1, PY1, PZ);
    },
    animate(e, t, o) {
      if (o.shiba) shibaLoop(e, t, 1.2, 4.6, 2.2, .5);
    },
  },
  // Home: a two-storey aluminium box, cut open on the two sides the page looks from (+x, +y), so the rooms show.
  // Inside: a book wall the full height of the double-height room (one coloured book per note), a loft with a
  // reading corner, a long table that is both desk and dining table, the kitchen, a sofa. A glass skylight over
  // the tall room. Outside: a paved Minsheng-style sidewalk with street trees. A shiba and a cat live here.
  home: {
    S: 14, origin: 30, cx: .4, cy: -.2, R: 6, zmax: 5.2,
    ground(e, x, y, ix, iy, i) {
      if (edgeOf(e, x - .2, y + .2, 5.4, 5.8, ix, iy) == null) return 0;
      for (const [tx, ty] of HOME_TREES) {
        const d = Math.max(Math.abs(x - tx), Math.abs(y - ty));
        if (d < .62) return d > .54 ? surface(e, C.CURB, x, y, ix, iy, .3) : grassAt(e, x, y, ix, iy, i);
      }
      // a planted strip behind the house, sidewalk pavers everywhere else
      if (x < -2.7 || y < -4.3) return grassAt(e, x, y, ix, iy, i);
      const gx = ((x % .6) + .6) % .6, gy = ((y % .6) + .6) % .6;
      if (gx < .04 || gy < .04) return closeTones(e, C.PAVE)[0];
      return surface(e, C.PAVE, Math.floor(x / .6) * 3.1, Math.floor(y / .6) * 2.3, ix, iy, .5);
    },
    build(e, api, o) {
      const { box } = e;
      const X0 = -2.0, X1 = 2.0, Y0 = -3.6, Y1 = 3.2, IX = -1.85, IY = -3.45, TOP = 4.75, LY = -.6, F = .34, LF = 2.7;
      const SH = -1.49; // the front of the book wall
      // the box: a concrete base, two aluminium walls at the back, the roof over the loft, a frame round the skylight
      box(X0 - .12, Y0 - .12, 0, X1 + .12, Y1 + .12, .3, C.BASE, 1);
      box(X0, Y0, .3, IX - .02, Y1, TOP, C.ALU, 2);
      box(X0, Y0, .3, X1, IY - .02, TOP, C.ALU, 3);
      box(X0 - .06, Y0 - .06, TOP, X1 + .06, LY, TOP + .28, C.ALU, 4);
      box(X0 - .06, LY, TOP, X0 + .2, Y1 + .06, TOP + .28, C.ALU);
      box(X1 - .2, LY, TOP, X1 + .06, Y1 + .06, TOP + .28, C.ALU);
      box(X0 - .06, Y1 - .2, TOP, X1 + .06, Y1 + .06, TOP + .28, C.ALU);
      box(X1 - .16, Y1 - .16, F, X1, Y1, TOP, C.ALU);
      box(X1 - .12, LY - .12, F, X1, LY, LF, C.ALU);
      api.emissive(() => box(X1, Y1 - .12, 1.4, X1 + .03, Y1 - .04, 2.3, C.LAMP));
      // the rooms, lit from inside at night: wall lining, floors, the book wall, furniture
      api.emissive(() => {
        box(IX - .02, Y0 + .1, F, IX, Y1, TOP, C.PLASTER);
        box(X0 + .1, IY - .02, F, X1, IY, TOP, C.PLASTER);
        box(IX, IY, .3, X1 - .02, Y1 - .02, F, C.OAK, 5);
        // the loft: its slab shows as an aluminium band, oak on top, a thin steel rail
        box(SH, IY, LF - .25, X1, LY, LF, C.ALU);
        box(SH, IY, LF, X1 - .02, LY, LF + .03, C.OAK, 6);
        for (let x = SH + .3; x < X1; x += .5) box(x, LY - .04, LF, x + .03, LY, LF + .85, C.STEEL);
        box(SH, LY - .05, LF + .85, X1, LY, LF + .89, C.STEEL);
        for (let y = IY + .2; y < LY; y += .5) box(X1 - .04, y, LF, X1, y + .03, LF + .85, C.STEEL);
        box(X1 - .05, IY, LF + .85, X1, LY, LF + .89, C.STEEL);
        bookWall(e, o.notes || [], IX, SH, IY + .05, Y1 - .05, F, TOP);
        // a library ladder up to the loft
        for (let k = 0; k <= 8; k++) {
          const f = k / 8, y = .3 - f * .85, z = F + f * (LF + .2 - F);
          box(SH + .05, y - .04, z, SH + .45, y, z + .04, C.STEEL);
        }
        for (const x of [SH + .05, SH + .41]) for (let f = 0; f < 1; f += .02) box(x, .3 - f * .85 - .03, F + f * (LF + .2 - F), x + .04, .3 - f * .85, F + f * (LF + .2 - F) + .06, C.STEEL);
        // kitchen along the back wall, under the loft: white counter, dark top, a pot on the hob, jars on a shelf
        box(-1.3, IY, F, X1 - .1, IY + .6, 1.2, C.CABINET, 7);
        box(-1.32, IY, 1.2, X1 - .08, IY + .64, 1.26, C.COUNTER);
        box(.6, IY + .1, 1.26, 1.2, IY + .5, 1.28, C.INK);
        e.capsule([.9, IY + .3, 1.3], [.9, IY + .3, 1.46], .17, .17, () => C.STEEL);
        box(-1.2, IY, 1.9, 1.8, IY + .3, 1.95, C.OAK);
        for (let x = -1.1; x < 1.7; x += .32) e.capsule([x, IY + .15, 1.97], [x, IY + .15, 2.1], .07 + e.hash(x * 9, 3) * .03, .06, () => [[200, 120, 70], [120, 150, 110], [230, 226, 214]][Math.floor(e.hash(x * 7, 1) * 3)]);
        // the long table: desk by day, dining table at night. Steel legs, oak top, two chairs, a laptop
        for (const [x, y] of [[-.9, -2.45], [1.25, -2.45], [-.9, -1.75], [1.25, -1.75]]) box(x, y, F, x + .05, y + .05, 1.0, C.STEEL);
        box(-.95, -2.5, 1.0, 1.35, -1.68, 1.06, C.OAK_L, 8);
        for (const x of [-.4, .6]) {
          box(x - .18, -1.45, F, x + .18, -1.12, .78, C.STEEL);
          box(x - .2, -1.48, .78, x + .2, -1.1, .84, C.OAK);
          box(x - .2, -1.12, .84, x + .2, -1.08, 1.3, C.OAK);
        }
        box(-.1, -2.3, 1.06, .34, -2.02, 1.08, C.ALU_D);
        box(.9, -2.2, 1.06, 1.05, -2.05, 1.18, C.PLASTER);
        e.capsule([-.6, -2.1, 1.08], [-.6, -2.1, 1.14], .09, .09, () => C.CREAM);
        // the living room: rug, a sofa facing the book wall, a low table, a floor lamp, a big plant in the corner
        box(-1.2, .1, F, 1.4, 2.8, F + .02, C.RUG, 9);
        box(.55, .3, F, 1.45, 2.5, .78, C.SOFA, 10);
        box(1.15, .3, .78, 1.45, 2.5, 1.32, C.SOFA, 11);
        box(.55, .3, .78, 1.45, .52, 1.02, C.SOFA); box(.55, 2.28, .78, 1.45, 2.5, 1.02, C.SOFA);
        e.capsule([.95, .9, .95], [.95, 1.0, 1.1], .17, .15, () => C.MUSTARD);
        box(-.6, .95, F, .15, 1.85, .66, C.OAK_L);
        box(-.4, 1.2, .66, -.05, 1.45, .7, C.CORAL);
        box(1.55, -.15, F, 1.65, -.05, 2.1, C.STEEL);
        box(1.0, 2.75, F, 1.4, 3.1, .85, C.POT);
        // the loft: a reading corner with a beanbag, a stack of books and a floor lamp
        box(-1.2, -3.0, LF + .03, 1.2, -1.2, LF + .05, C.RUG);
        box(1.45, -3.3, LF + .03, 1.55, -3.2, LF + 1.5, C.STEEL);
        box(-.7, -1.8, LF + .03, -.3, -1.45, LF + .35, C.OAK_L);
        for (let k = 0; k < 3; k++) box(-.65, -1.75, LF + .35 + k * .07, -.32 + k * .03, -1.5, LF + .42 + k * .07, [C.CORAL, C.SAGE, C.CREAM][k]);
        e.sphere(.4, -2.1, LF + .38, .44, C.MUSTARD, 'rough');
        box(1.1, -1.1, LF + .03, 1.45, -.75, LF + .45, C.POT);
      }, 'flood');
      // the lights: pendants over the table, the floor lamps, the laptop screen
      api.emissive(() => {
        for (const x of [-.25, .75]) {
          box(x - .01, -2.1, 1.85, x + .01, -2.08, LF - .25, C.INK);
          box(x - .16, -2.25, 1.72, x + .16, -1.93, 1.86, C.LAMP);
        }
        box(1.4, -.3, 2.1, 1.75, .05, 2.4, C.LAMP);
        box(1.32, -3.4, LF + 1.5, 1.66, -3.08, LF + 1.8, C.LAMP);
        box(-.1, -2.32, 1.08, .34, -2.29, 1.38, C.SCREEN);
      });
      // the skylight over the tall room: steel glazing bars, then glass that tints what is under it
      for (let y = LY + .9; y < Y1 - .3; y += .9) box(X0 + .2, y, TOP + .2, X1 - .2, y + .05, TOP + .26, C.ALU_D);
      glassPane(e, X0 + .2, LY, X1 - .2, Y1 - .2, TOP + .24);
      // things that move: steam from the pot, the laptop screen, the plants, the street trees
      e.moving((e, t) => {
        if (t == null) return;
        for (let k = 0; k < 3; k++) {
          const f = (t * .5 + k / 3) % 1;
          e.sphere(.9 + Math.sin(t * 2 + k) * .08, IY + .3 + f * .2, 1.6 + f * .8, .08 + f * .08, C.STEAM);
        }
      });
      e.moving((e, t) => {
        const s = t == null ? 0 : Math.floor(t * 2);
        for (let r = 0; r < 4; r++) {
          const w = .1 + e.hash(r, s) * .22;
          box(-.04, -2.285, 1.3 - r * .06, -.04 + w, -2.28, 1.32 - r * .06, C.CODE);
        }
      });
      e.moving((e, t) => {
        const sw = t == null ? 0 : Math.sin(t * 1.3) * .05;
        e.sphere(1.2 + sw, 2.92, 1.25, .38, C.GREEN, 'rough');
        e.sphere(1.15 - sw, 2.85, 1.7, .3, C.GREEN, 'rough');
        e.sphere(1.28 + sw * .6, -.92, LF + .75, .3, C.GREEN, 'rough');
      });
      // light sliding over the skylight glass, and birds over the roof
      e.moving((e, t) => {
        if (t == null) return;
        const c = e.rgb(244, 248, 250), mid = X0 + (t * .3 % 1) * 7 - 1.5;
        for (let a = X0 + .25; a < X1 - .2; a += .04) for (let b = LY + .05; b < Y1 - .2; b += .04) {
          const d = a + b * .5 - mid;
          if (d > 0 && d < .25 && e.hash(Math.round(a * 50), Math.round(b * 50)) < .5) e.plot(a, b, TOP + .25, c);
        }
      });
      e.moving((e, t) => birds(e, t, 0, -.2, 4.2, 7.2));
      for (const [x, y] of HOME_TREES) e.growTree(x, y, .8, 300, Math.round(x * 13 + y));
      // shade from what is solid: the two back walls and the roof (the open sides let the sun in)
      boxShadow(e, X0, Y0, X0 + .2, Y1, TOP);
      boxShadow(e, X0, Y0, X1, Y0 + .2, TOP);
      for (let x = X0; x <= X1; x += .4) for (let y = Y0; y <= Y1; y += .4) e.castShadow(x, y, TOP + .2, .32);
    },
    animate(e, t) {
      // the shiba lives here: a round from the book wall, out onto the sidewalk and back in past the table.
      // The cat sits on the back of the sofa and now and then walks along it.
      const p = alongPath(HOME_WALK, e.STILL ? 3 : t * .55);
      const inside = p.x < 2.05 && p.y < 3.25;
      shiba(e, p.x, p.y, p.yaw, t, inside ? .34 : 0);
      catOnSofa(e, t, 1.3, 1.9, .8, 1.32);
    },
  },
  itsukushima: {
    bare: true, S: 14, origin: 20, cx: -.6, cy: -1.2, R: 6.4, zmax: 4.5,
    build(e, api) {
      const { box } = e, V = C.VERMIL;
      box(-5.4, -5.2, 0, 3.2, -2.6, .45, C.DECK, 1);
      box(-5.0, -4.9, .45, 2.8, -3.0, 2.0, C.WHITE, 2);
      for (let x = -5.0; x <= 2.7; x += 1.1) box(x, -3.0, .45, x + .22, -2.85, 2.0, V);
      box(-5.0, -3.0, 1.82, 2.8, -2.82, 2.02, V);
      // a paper lantern hanging between each pair of posts
      for (let x = -4.4; x < 2.6; x += 1.1) api.emissive(() => box(x + .14, -2.8, 1.2, x + .38, -2.62, 1.55, [244, 230, 196]));
      for (let k = 0; k < 6; k++) {
        const hw = 1.75 - k * .32;
        if (hw < .15) break;
        box(-5.4, -3.95 - hw, 2.0 + k * .2, 3.2, -3.95 + hw, 2.0 + (k + 1) * .2, C.BARKROOF, 20 + k);
      }
      boxShadow(e, -5.4, -5.7, 3.2, -2.2, 2.2);
      const Y = 1.8;
      api.emissive(() => {
      for (const px of [-.6, 3.0]) {
        box(px - .22, Y - .22, 0, px + .22, Y + .22, 3.8, V);
        box(px - .12, Y - 1.0, 0, px + .12, Y - .76, 2.0, V); box(px - .12, Y + .76, 0, px + .12, Y + 1.0, 2.0, V);
        box(px - .1, Y - 1.0, 1.7, px + .1, Y + 1.0, 1.85, V);
        boxShadow(e, px - .2, Y - 1.0, px + .2, Y + 1.0, 2.0);
      }
      box(-1.3, Y - .12, 2.8, 3.7, Y + .12, 3.04, V);
      box(1.1, Y - .12, 3.04, 1.3, Y + .12, 3.6, V);
      box(-1.7, Y - .28, 3.6, 4.1, Y + .28, 3.92, V);
      box(-1.9, Y - .33, 3.92, 4.3, Y + .33, 4.16, C.INK);
      }, 'flood');
      for (const px of [-.6, 3.0]) e.moving((e, t) => ripples(e, t, px, Y));
      boxShadow(e, -1.9, Y - .33, 4.3, Y + .33, 4.1);
    },
    animate(e, t) { const p = pacer(e, t, 0, 3.6, .5); deer(e, p.x, -2.0, p.yaw, t); },
  },
  naoshima: {
    bare: true, S: 15, origin: 18, cx: 0, cy: -2.0, R: 5.6, zmax: 3.6,
    build(e, api, o = {}) {
      const { box } = e, holes = e.rgb(128, 126, 120);
      box(1.6, -4.4, 0, 4.8, -1.4, 3.2, C.CONC, 3);
      api.emissive(() => box(3.0, -1.4, .2, 3.26, -1.33, 3.0, C.GLASS));
      box(-5.0, -1.4, 0, .8, -.8, 2.6, C.CONC, 1);
      box(.8, -4.6, 0, 1.4, -.8, 2.6, C.CONC, 2);
      api.emissive(() => {
        for (let x = -4.7; x < .7; x += .6) for (const z of [.45, 1.05, 1.65, 2.25]) e.plot(x, -.78, z, holes);
        for (let y = -4.3; y < -.9; y += .6) for (const z of [.45, 1.05, 1.65, 2.25]) e.plot(1.42, y, z, holes);
        for (let x = 1.9; x < 4.7; x += .6) for (const z of [.5, 1.2, 1.9, 2.6]) if (Math.abs(x - 3.13) > .3) e.plot(x, -1.38, z, holes);
        for (let y = -4.1; y < -1.5; y += .6) for (const z of [.5, 1.2, 1.9, 2.6]) e.plot(4.82, y, z, holes);
      });
      e.moving((e, t) => birds(e, t, 0, -2.4, 4.6, 4.6));
      boxShadow(e, -5.0, -1.4, .8, -.8, 2.6);
      boxShadow(e, .8, -4.6, 1.4, -.8, 2.6);
      boxShadow(e, 1.6, -4.4, 4.8, -1.4, 3.2);
      if (!o.pure) {
        box(-3.2, 1.0, .42, -1.2, 1.4, .52, C.WOOD_L);
        box(-3.1, 1.05, 0, -3.0, 1.35, .42, C.INK); box(-1.4, 1.05, 0, -1.3, 1.35, .42, C.INK);
      }
    },
  },
  // Grand Central Terminal: Beaux-Arts front with three tall arched windows, paired columns, clock and sculpture on top
  grandcentral: {
    bare: true, S: 13, origin: 26, cx: 0, cy: 0, R: 5, zmax: 6.4,
    build(e, api) {
      const { box } = e, ST = [214, 200, 168], SD = [188, 174, 144], G = C.GLASS;
      box(-5, -3.6, 0, 5, -.2, 4.0, SD, 1);
      box(-4.6, 1.6, 0, 4.6, 2.2, .5, SD, 2);
      api.emissive(() => box(-4.4, -.2, 0, 4.4, 1.6, 4.5, ST, 3), 'flood');
      for (const x of [-2.6, 0, 2.6]) {
        api.emissive(() => box(x - .62, 1.6, 1.0, x + .62, 1.67, 3.9, G));
        for (const mx of [x - .21, x + .21]) box(mx - .04, 1.67, 1.0, mx + .04, 1.71, 3.9, ST);
        box(x - .62, 1.67, 2.45, x + .62, 1.71, 2.52, ST);
      }
      for (const x of [-3.75, -1.3, 1.3, 3.75]) { box(x - .28, 1.6, .5, x - .06, 1.86, 4.2, ST); box(x + .06, 1.6, .5, x + .28, 1.86, 4.2, ST); }
      box(-4.6, -.3, 4.5, 4.6, 1.95, 4.78, SD);
      box(-2.1, .1, 4.78, 2.1, 1.5, 5.6, ST);
      // the round clock over the centre window, and the sculpture group (Mercury, Hercules, Minerva) around it
      e.sphere(0, 1.6, 5.15, .42, [226, 190, 92], 'gloss');
      e.sphere(0, 1.72, 5.15, .26, [250, 246, 232]);
      for (const [x, z, r] of [[-1.1, 5.4, .38], [1.1, 5.4, .38], [0, 6.0, .42], [-.6, 5.9, .3], [.6, 5.9, .3]]) e.sphere(x, 1.2, z, r, [170, 166, 150], 'rough');
      box(-1.4, .6, 5.6, 1.4, 1.3, 5.75, [168, 160, 132]);
      usFlag(e, 4.2, 2.0, 1.4);
      boxShadow(e, -5, -3.6, 5, 2.2, 4.5);
    },
  },
  // The White House: north front with a columned portico and pediment
  whitehouse: {
    bare: true, S: 13, origin: 18, cx: 0, cy: 0, R: 5, zmax: 4.6,
    build(e, api) {
      const { box } = e, W = [240, 240, 236], G = C.GLASS;
      api.emissive(() => box(-4.6, -2.2, 0, 4.6, 1, 3.0, W, 1), 'flood');
      box(-4.7, -2.3, 3.0, 4.7, 1.1, 3.22, W);
      for (let x = -4.5; x < 4.6; x += .45) box(x, .96, 3.22, x + .16, 1.1, 3.5, W);
      box(-4.7, .94, 3.5, 4.7, 1.1, 3.58, W);
      for (let x = -4.2; x < 4.2; x += 1) {
        if (Math.abs(x + .22) < 1.9) continue;
        for (const z of [.55, 1.85]) api.emissive(() => box(x, 1, z, x + .44, 1.06, z + .8, G));
      }
      box(-1.9, 1, 0, 1.9, 2.9, .3, [222, 222, 216]);
      api.emissive(() => { for (const x of [-1.55, -.55, .55, 1.55]) box(x - .13, 2.45, .3, x + .13, 2.71, 2.85, W); }, 'flood');
      box(-1.85, 1, 2.85, 1.85, 2.8, 3.1, W);
      for (let k = 0; k < 4; k++) box(-1.85 + k * .44, 1, 3.1 + k * .16, 1.85 - k * .44, 2.8, 3.1 + (k + 1) * .16, W);
      api.emissive(() => box(-.32, 1, .3, .32, 1.06, 1.7, G));
      for (const x of [-3.2, 3.0]) box(x, -1.4, 3.22, x + .4, -1.0, 3.9, W);
      usFlag(e, 0, -.66, 1.68, 3.22);
      // the fountain on the North Lawn
      box(-1.0, 4.0, 0, 1.0, 5.6, .25, [200, 198, 190]);
      box(-.8, 4.2, .2, .8, 5.4, .27, [120, 168, 196]);
      e.capsule([0, 4.8, .25], [0, 4.8, 1.3], .14, .05, () => [226, 238, 244]);
      e.moving((e, t) => {
        if (t == null) return;
        const c = e.rgb(232, 242, 248);
        for (let k = 0; k < 10; k++) { const f = (t * .9 + k / 10) % 1, a = k * 2.4; e.plot(Math.cos(a) * f * .7, 4.8 + Math.sin(a) * f * .6, 1.3 + f * .5 - f * f * 1.6, c); }
      });
      boxShadow(e, -4.7, -2.3, 4.7, 2.9, 3.2);
    },
  },
  // MBC headquarters, Digital Media City: two glass towers on a shared podium (placeholder shape)
  mbc: {
    bare: true, S: 11, origin: 54, cx: 0, cy: 0, R: 5, zmax: 11,
    build(e, api) {
      const { box } = e, GL = [104, 128, 150], FR = [218, 222, 226];
      box(-4, -2.2, 0, 4, 2.2, 1.6, FR, 1);
      api.emissive(() => box(-3.8, 2.2, .2, 3.8, 2.27, 1.4, C.GLASS));
      api.emissive(() => box(-3.4, -1.6, 1.6, -.4, 1.6, 10.5, GL, 2), 'floors');
      api.emissive(() => box(.6, -1.6, 1.6, 3.4, 1.6, 8.0, GL, 3), 'floors');
      for (let z = 1.6; z < 10.5; z += .6) box(-3.44, -1.64, z, -.36, 1.64, z + .08, FR);
      for (let z = 1.6; z < 8.0; z += .6) box(.56, -1.64, z, 3.44, 1.64, z + .08, FR);
      box(-3.5, -1.7, 10.5, -.3, 1.7, 10.8, FR); box(.5, -1.7, 8.0, 3.5, 1.7, 8.3, FR);
      box(-.4, -.6, 6.0, .6, .6, 6.5, FR);
      signIso(e, 'MBC', { face: 'y', x: 0, y: 2.27, z: 1.5, scale: 2, colors: [[28, 40, 92]] });
      for (const x of [-3.6, -2.8]) krFlag(e, x, 3.2, 2.4);
      flag(e, -2.0, 3.2, 2.4, [28, 40, 92]);
      boxShadow(e, -4, -2.2, 4, 2.2, 10.5);
    },
  },
  // Hongik University, Hongmun Hall: a tall block with a huge gate cut through it
  hongik: {
    bare: true, S: 12, origin: 40, cx: 0, cy: 0, R: 5, zmax: 9,
    build(e, api) {
      const { box } = e, BR = [176, 112, 92], CN = [196, 192, 186];
      box(-3.8, -1.6, 0, -1.1, 1.6, 8.6, BR, 1);
      box(1.1, -1.6, 0, 3.8, 1.6, 8.6, BR, 2);
      box(-1.1, -1.6, 4.8, 1.1, 1.6, 8.6, BR, 3);
      box(-3.9, -1.7, 8.6, 3.9, 1.7, 8.9, CN);
      for (const [x0, x1] of [[-3.5, -1.4], [1.4, 3.5]]) for (let z = .6; z < 8.2; z += .9) for (let x = x0; x < x1; x += .7) api.emissive(() => box(x, 1.6, z, x + .36, 1.66, z + .5, C.GLASS));
      for (let z = 5.2; z < 8.2; z += .9) for (let x = -.9; x < .9; x += .7) api.emissive(() => box(x, 1.6, z, x + .36, 1.66, z + .5, C.GLASS));
      box(-1.1, -1.6, 4.6, 1.1, 1.6, 4.8, CN);
      krFlag(e, 3.2, 1.2, 1.3, 8.9);
      boxShadow(e, -3.9, -1.7, 3.9, 1.7, 8.6);
    },
  },
  // United Nations headquarters: the Secretariat slab and the low General Assembly beside it
  unitednations: {
    bare: true, S: 10, origin: 56, cx: 0, cy: 0, R: 5, zmax: 15,
    build(e, api) {
      const { box } = e, MB = [232, 230, 222], GL = [92, 130, 126];
      api.emissive(() => box(-1.0, -3.4, 0, 1.0, 3.4, 14.5, GL, 1), 'floors');
      for (let z = .6; z < 14.5; z += .55) box(-1.04, -3.44, z, 1.04, 3.44, z + .06, [170, 196, 190]);
      box(-1.1, -3.6, 0, 1.1, -3.3, 14.8, MB); box(-1.1, 3.3, 0, 1.1, 3.6, 14.8, MB);
      box(-1.1, -3.6, 14.5, 1.1, 3.6, 14.9, MB);
      box(1.8, -2.4, 0, 6.2, 2.4, 2.4, MB, 2);
      for (let k = 0; k < 4; k++) box(1.8 + k * .3, -2.4, 2.4 + k * .22, 6.2 - k * .3, 2.4, 2.4 + (k + 1) * .22, [222, 220, 212]);
      box(3.6, -.5, 3.3, 4.4, .5, 3.7, MB);
      // the row of member states' flags along First Avenue
      const cloths = [[186, 46, 44], [44, 96, 168], [240, 200, 60], [36, 128, 72], [240, 240, 236], [30, 30, 34], [214, 110, 40], [96, 160, 210]];
      for (let k = 0; k < 14; k++) flag(e, -1.6 + k * .58, 4.6, 2.2, cloths[(k * 5) % cloths.length]);
      boxShadow(e, -1.1, -3.6, 6.2, 3.6, 14.5);
    },
  },
  // Whitney Museum of American Art: a steel-clad block stepping down in terraces toward the High Line
  whitney: {
    bare: true, S: 12, origin: 40, cx: 0, cy: 0, R: 5, zmax: 8,
    build(e, api) {
      const { box } = e, ST = [150, 162, 172], SD = [126, 138, 150], GL = C.GLASS;
      box(-4, -2.4, 0, 1.2, 2.4, 7.6, ST, 1);
      box(1.2, -2.4, 0, 2.8, 2.4, 6.0, SD, 2);
      box(2.8, -2.4, 0, 4.2, 2.4, 4.4, ST, 3);
      box(4.2, -2.4, 0, 5.2, 2.4, 2.8, SD, 4);
      api.emissive(() => box(-3.8, 2.4, 0, 5.0, 2.47, 1.3, GL));
      for (const [x0, x1, top] of [[-4, 1.2, 7.6], [1.2, 2.8, 6.0], [2.8, 4.2, 4.4]]) for (let z = 2.2; z < top - .4; z += 1.6) api.emissive(() => box(x0 + .2, 2.4, z, x1 - .2, 2.46, z + .28, GL));
      api.emissive(() => box(-4.06, -2.0, 2.0, -4.0, 1.6, 6.8, GL));
      for (const [x0, x1, z] of [[1.2, 2.8, 6.0], [2.8, 4.2, 4.4], [4.2, 5.2, 2.8]]) box(x0, -2.4, z, x1, -2.3, z + .35, [200, 204, 206]);
      // the outdoor stairs that link the terraces
      for (const [x0, z0, z1] of [[1.3, 4.4, 6.0], [2.9, 2.8, 4.4]]) for (let k = 0; k < 5; k++) box(x0 + k * .28, -.6, z1 - (k + 1) * (z1 - z0) / 5, x0 + (k + 1) * .28, .2, z1 - k * (z1 - z0) / 5, [200, 204, 206]);
      // the big overhang above the entrance, facing the river
      box(-4.9, -2.4, 3.4, -4.0, 2.4, 7.6, ST);
      api.emissive(() => box(-4.96, -2.0, 4.0, -4.9, 2.0, 7.0, GL));
      e.moving((e, t) => birds(e, t, 0, 0, 5.2, 8.6));
      boxShadow(e, -4.9, -2.4, 5.2, 2.4, 7.6);
    },
  },
  // United States Capitol: a dome on a drum, between two long wings
  capitol: {
    bare: true, S: 10, origin: 40, cx: 0, cy: 0, R: 5, zmax: 9,
    build(e, api) {
      const { box } = e, W = [238, 236, 228];
      box(-7, -1.8, 0, 7, 1.6, 2.6, W, 1);
      box(-7.1, -1.9, 2.6, 7.1, 1.7, 2.85, W);
      for (let x = -6.6; x < 6.6; x += .7) { if (Math.abs(x) < 2.4) continue; api.emissive(() => box(x, 1.6, .6, x + .3, 1.66, 2.0, C.GLASS)); }
      box(-2.2, 1.6, 0, 2.2, 3.0, .4, [226, 224, 216]);
      for (const x of [-1.9, -1.1, -.3, .5, 1.3]) box(x, 2.6, .4, x + .22, 2.82, 2.5, W);
      box(-2.2, 1.6, 2.5, 2.2, 3.0, 2.85, W);
      for (let k = 0; k < 3; k++) box(-2.2 + k * .6, 1.6, 2.85 + k * .2, 2.2 - k * .6, 3.0, 2.85 + (k + 1) * .2, W);
      api.emissive(() => {
        e.capsule([0, 0, 2.85], [0, 0, 4.6], 1.75, 1.75, () => W);
        for (let a = 0; a < 6.283; a += .42) box(Math.cos(a) * 1.78 - .06, Math.sin(a) * 1.78 - .06, 3.0, Math.cos(a) * 1.78 + .06, Math.sin(a) * 1.78 + .06, 4.4, [210, 208, 200]);
        e.sphere(0, 0, 4.8, 1.6, W);
        e.capsule([0, 0, 6.2], [0, 0, 6.9], .32, .26, () => W);
      }, 'flood');
      e.capsule([0, 0, 6.9], [0, 0, 7.5], .1, .08, () => [96, 98, 104]);
      e.sphere(0, 0, 7.6, .09, [96, 98, 104]);
      for (const x of [-5, 5]) usFlag(e, x, 0, 3.8);
      boxShadow(e, -7, -1.9, 7, 3.0, 4.5);
    },
  },
  // Washington Monument: a stone obelisk
  washington: {
    bare: true, S: 9, origin: 92, cx: 0, cy: 0, R: 4.5, zmax: 19,
    build(e, api) {
      const { box } = e, ST = [226, 218, 202], SD = [212, 204, 188];
      api.emissive(() => {
        for (let k = 0; k < 18; k++) {
          const h = .82 - k * .012;
          box(-h, -h, k, h, h, k + 1, k % 2 ? ST : SD, k);
        }
        for (let k = 0; k < 4; k++) { const h = .6 - k * .15; box(-h, -h, 18 + k * .35, h, h, 18 + (k + 1) * .35, ST); }
      }, 'flood');
      api.emissive(() => { for (const x of [-.2, .1]) { box(x, .62, 16.8, x + .12, .66, 17.2, [70, 64, 58]); box(.62, -x - .12, 16.8, .66, -x, 17.2, [70, 64, 58]); } });
      e.moving((e, t) => beacon(e, t, 0, 0, 19.55));
      // the ring of American flags around the base
      for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283; usFlag(e, Math.cos(a) * 3.1, Math.sin(a) * 3.1, 2.4); }
      boxShadow(e, -.82, -.82, .82, .82, 18);
    },
  },
  // 111 Eighth Avenue (the old Port of New York Authority building, now Google's office): a brick block with setbacks on a stone base
  google: {
    bare: true, S: 10, origin: 48, cx: 0, cy: 0, R: 5, zmax: 11,
    build(e, api) {
      const { box } = e, BR = [142, 92, 72], BD = [124, 80, 62], ST = [208, 202, 188], G = C.GLASS;
      box(-5, -2.6, 0, 5, 2.6, 1.7, ST, 1);
      box(-4.8, -2.4, 1.7, 4.8, 2.4, 8.4, BR, 2);
      box(-3.8, -1.8, 8.4, 3.8, 1.8, 9.6, BD, 3);
      box(-2.6, -1.2, 9.6, 2.6, 1.2, 10.5, BR, 4);
      for (let z = 2.1; z < 8.2; z += .75) for (let x = -4.5; x < 4.6; x += .62) api.emissive(() => box(x, 2.4, z, x + .3, 2.46, z + .42, G), 'floors');
      for (let z = 2.1; z < 8.2; z += .75) for (let y = -2.1; y < 2.2; y += .62) api.emissive(() => box(4.8, y, z, 4.86, y + .3, z + .42, G), 'floors');
      for (let x = -4.4; x < 4.5; x += 1.4) api.emissive(() => box(x, 2.6, .3, x + .8, 2.66, 1.4, G));
      box(-5.05, 2.55, 1.5, 5.05, 2.75, 1.7, [190, 184, 170]);
      // the Google sign above the stone base, and the old terminal's name cut into the stone
      signIso(e, 'Google', { face: 'y', x: 0, y: 2.47, z: 3.5, scale: 2, colors: [[66, 133, 244], [219, 68, 55], [244, 180, 0], [66, 133, 244], [15, 157, 88], [219, 68, 55]] });
      signIso(e, 'INLAND TERMINAL', { face: 'y', x: 1.2, y: 2.75, z: 1.66, scale: 1, colors: [[140, 120, 84]] });
      usFlag(e, -4.4, 3.4, 3.2);
      boxShadow(e, -5, -2.6, 5, 2.6, 8.4);
    },
  },
  // The High Line: an old elevated rail line on steel columns, now a planted walkway
  highline: {
    bare: true, S: 13, origin: 18, cx: 0, cy: 0, R: 5, zmax: 4,
    build(e, api) {
      const { box } = e, STEEL = [74, 84, 80], PAVE = [192, 190, 182], WOOD = [168, 128, 88];
      for (const x of [-4.6, -1.6, 1.4, 4.4]) for (const y of [-.8, .8]) box(x - .14, y - .14, 0, x + .14, y + .14, 2.2, STEEL);
      box(-5.4, -1.2, 2.2, 5.4, 1.2, 2.7, STEEL, 1);
      box(-5.3, -1.1, 2.7, 5.3, 1.1, 2.8, PAVE, 2);
      for (let x = -5.2; x < 5.2; x += .5) box(x, -1.15, 2.8, x + .06, -1.1, 3.3, STEEL);
      box(-5.3, -1.18, 3.24, 5.3, -1.1, 3.3, STEEL);
      for (const x of [-3.6, -.6, 2.4, 5.0]) {
        box(x - .03, .98, 2.8, x + .03, 1.04, 3.9, STEEL);
        api.emissive(() => box(x - .1, .9, 3.9, x + .1, 1.1, 4.0, [244, 230, 196]));
      }
      box(-5.2, .3, 2.8, -1.4, 1.05, 3.05, [120, 86, 62]);
      e.moving((e, t) => {
        const sway = k => t == null ? 0 : Math.sin(t * 1.9 + k * .8) * .07;
        for (let k = 0; k < 9; k++) e.sphere(-4.9 + k * .45 + sway(k) * .6, .68 + (k % 2) * .08, 3.25, .26, k % 3 ? C.GREEN : [140, 150, 96], 'rough');
        for (let k = 0; k < 7; k++) e.sphere(-4.7 + k * .5 + sway(k + 3), .5 + (k % 3) * .14, 3.5, .07, [[214, 120, 160], [240, 214, 90], [240, 240, 236]][k % 3]);
      });
      // the old rail tracks left in the paving
      for (const y of [-.5, -.2]) box(-5.2, y, 2.8, -1.6, y + .05, 2.86, [120, 96, 80]);
      box(.4, .2, 2.8, 3.4, .75, 3.1, WOOD); box(.4, .75, 2.8, 3.4, .95, 3.4, WOOD);
      boxShadow(e, -5.4, -1.2, 5.4, 1.2, 2.7);
    },
  },
  // The New York Times Building: a glass tower behind a screen of horizontal ceramic rods, with a mast on top
  nyt: {
    bare: true, S: 11, origin: 70, cx: 0, cy: 0, R: 4, zmax: 18,
    build(e, api) {
      const { box } = e, ROD = [218, 220, 216], GL = [96, 118, 136], X = 3.0, Y = 2.2;
      api.emissive(() => box(-X, -Y, 0, X, Y, 1.6, C.GLASS, 1));
      api.emissive(() => box(-X, -Y, 1.6, X, Y, 14.6, GL, 2), 'floors');
      // ceramic rods stop short of the corners, where the glass shows, as on the real building
      for (let z = 1.9; z < 14.6; z += .38) { box(-X + .5, Y, z, X - .5, Y + .1, z + .1, ROD); box(X, -Y + .5, z, X + .1, Y - .5, z + .1, ROD); }
      box(-X - .1, -Y - .1, 14.6, X + .1, Y + .1, 14.9, ROD);
      box(-.12, -.12, 14.9, .12, .12, 18, [150, 152, 156]);
      e.moving((e, t) => beacon(e, t, 0, 0, 18.15));
      box(-X - .2, Y, 1.5, X + .2, Y + .9, 1.65, ROD);
      // the name across the rods, low on the front, in two lines
      const ink = [[28, 28, 30]];
      for (const [line, top] of [['THE NEW', 5.6], ['YORK TIMES', 4.6]]) signIso(e, line, { face: 'y', x: 0, y: Y + .1, z: top, scale: 1, colors: ink });
      boxShadow(e, -X - .1, -Y - .1, X + .1, Y + .1, 14.6);
    },
  },
  // Taipei Nan Shan Plaza (Breeze Nan Shan), Xinyi, by Mitsubishi Jisho Sekkei. Three buildings in one row along a
  // long east-west site, read together as a range of peaks: the retail building on the west (Breeze Nan Shan), three
  // big stacked and offset boxes clad in a silver stainless-steel plum-blossom screen that glows gold at night, with
  // planted terraces; in the middle the 272 m office tower, octagonal in plan, shaped like hands joined in prayer, its
  // top floors (the restaurant and rooftop bar) a lighter glass crown cut on a slant, the "fingernails"; on the east,
  // facing Songren Road, the cultural building that is also the office entrance: a titanium polyhedron that seems to
  // float off the ground, its glass front leaning out towards the street, the roof rising to a point over it.
  // West is −x, east is +x.
  nanshan: {
    bare: true, S: 8, origin: 96, cx: -.5, cy: 0, R: 9.5, zmax: 24,
    build(e, api) {
      const { box } = e;
      // ---- the tower: an octagon (a box with its corners cut), a little narrower at the top
      const GL = [74, 102, 130], GL2 = [60, 86, 114], MUL = [128, 146, 162], TOP = 20, step = .4;
      const wAt = z => 2.5 - .35 * z / TOP, dAt = z => 1.8 - .25 * z / TOP, CUT = .7;
      const oct = (w, d, z0, z1, col, id) => { box(-w, -d + CUT, z0, w, d - CUT, z1, col, id); box(-w + CUT, -d, z0, w - CUT, d, z1, col, id); };
      for (let z = 0; z < TOP; z += step) {
        const w = wAt(z), d = dAt(z);
        api.emissive(() => { box(-w, -d + CUT, z, 0, d - CUT, z + step, GL, 1); box(-w + CUT, -d, z, 0, d, z + step, GL, 1);
          box(0, -d + CUT, z, w, d - CUT, z + step, GL2, 2); box(0, -d, z, w - CUT, d, z + step, GL2, 2); }, 'floors');
        // fine vertical mullions on the south (+y) and east (+x) faces and on the cut corner between them
        for (let x = -w + CUT + .15; x < w - CUT; x += .3) box(x, d, z, x + .03, d + .03, z + step, MUL);
        for (let y = -d + CUT + .15; y < d - CUT; y += .3) box(w, y, z, w + .03, y + .03, z + step, MUL);
        // the two hands meet down the middle of the long face
        box(-.05, d, z, .05, d + .07, z + step, [204, 214, 222]);
      }
      // the crown: lighter glass, its top cut on a slant rising to the east, the glass running past the roof as a screen
      const CR = [156, 196, 216], CR2 = [132, 176, 200], w0 = wAt(TOP), d0 = dAt(TOP);
      for (let x = -w0; x < w0; x += .1) {
        const f = (x + w0) / (2 * w0), top = TOP + 1.2 + 3.0 * f, c = Math.max(0, CUT - Math.min(x + w0, w0 - x - .1));
        api.emissive(() => box(x, -d0 + c, TOP, x + .1, d0 - c, top - .5, x < 0 ? CR : CR2, 3)); // the restaurant and bar, lit at night
        box(x, d0 - c - .05, top - .5, x + .1, d0 - c, top, CR);
      }
      for (let z = TOP + .35; z < TOP + 1.4; z += .35) oct(w0 + .02, d0 + .02, z, z + .05, [220, 230, 236]);
      e.moving((e, t) => beacon(e, t, w0 - .2, 0, TOP + 4.4));
      // ---- the retail building on the west: three big boxes, stacked and offset, in a silver screen (gold at night),
      // a band of glass under each, trees on the terraces; a blue glass box sits out over the top box's corner
      const SS = [196, 196, 190], SS2 = [168, 168, 164];
      const screen = (x0, y0, z0, x1, y1, z1, id) => {
        api.emissive(() => box(x0, y0, z0, x1, y1, z1, SS, id), 'flood');
        for (let x = x0 + .2; x < x1; x += .4) for (let z = z0 + .2; z < z1 - .1; z += .4) box(x, y1, z, x + .2, y1 + .02, z + .2, SS2);
        for (let y = y0 + .2; y < y1; y += .4) for (let z = z0 + .2; z < z1 - .1; z += .4) box(x1, y, z, x1 + .02, y + .2, z + .2, SS2);
      };
      const band = (x0, y0, z0, x1, y1, z1, id) => api.emissive(() => box(x0, y0, z0, x1, y1, z1, [96, 126, 148], id), 'lobby');
      band(-10, -3, 0, -3.2, 3.0, 1.0, 5);
      screen(-10.4, -3.4, 1.0, -3.0, 3.4, 2.9, 6);
      band(-10.2, -3.2, 2.9, -4.2, 2.0, 3.3, 7);
      screen(-10.8, -3.6, 3.3, -4.6, 1.8, 5.2, 8);
      band(-10.4, -3.4, 5.2, -5.4, 1.2, 5.6, 9);
      screen(-9.8, -3.2, 5.6, -5.6, 1.4, 7.4, 10);
      api.emissive(() => box(-11.2, -1.0, 5.6, -8.4, 2.2, 7.6, [56, 88, 132], 11), 'floors');
      box(-11.25, -1.05, 7.6, -8.35, 2.25, 7.7, [190, 194, 198]);
      // terraces: the front ledges of the lower boxes, planted
      box(-10.4, 2.0, 2.9, -3.0, 3.4, 3.0, C.GREEN); box(-4.6, -3.6, 5.2, -4.2, 1.8, 5.3, C.GREEN);
      box(-10.8, 1.2, 5.2, -4.6, 1.8, 5.3, C.GREEN);
      for (const [x, y, z] of [[-9.6, 2.7, 3.0], [-8.0, 2.7, 3.0], [-6.4, 2.7, 3.0], [-4.8, 2.7, 3.0], [-3.6, 2.4, 3.0], [-9.8, 1.5, 5.3], [-7.6, 1.5, 5.3], [-5.4, 1.5, 5.3]])
        e.moving((e, ti) => e.sphere(x + (ti == null ? 0 : Math.sin(ti * 1.5 + x) * .06), y, z + .45, .42, C.GREEN, 'rough'));
      signIso(e, 'BREEZE', { face: 'y', x: -7.4, y: 3.42, z: 2.5, scale: 1, colors: [[204, 36, 40]] });
      // ---- the cultural building on the east, the office entrance on Songren Road: a titanium polyhedron on a
      // narrow, recessed glass base, so it seems to float; its east face is glass leaning out over the street, and
      // the roof rises from the tower towards a sharp point above that glass
      const TI = [178, 180, 182], TI2 = [146, 148, 152], SEAM = [212, 214, 216], GLE = [104, 128, 146];
      const X0 = 2.9, X1 = 6.6, LEAN = .45, ZT = 7.2;
      // the lobby glass under it, set back, so the titanium seems to float
      api.emissive(() => box(X0 + .6, -1.5, 0, X1 - .2, 1.5, 1.2, [200, 184, 150], 12), 'lobby');
      for (let x = X0; x < X1 + LEAN * ZT; x += .1) {
        const f = (x - X0) / (X1 + LEAN * ZT - X0), top = 3.2 + (ZT - 3.2) * f * f;
        const under = 1.0 + 1.2 * f;
        for (let z = under; z < top; z += .2) {
          const edge = X1 + LEAN * z; // the east face leans out as it rises
          if (x > edge) continue;
          const half = 1.9 + .14 * z, glass = x > edge - .3;
          if (glass) api.emissive(() => box(x, -half + .3, z, x + .1, half - .3, z + .2, GLE, 15));
          else {
            // titanium panels, with seams running on the diagonal
            const seam = ((x * .7 + z * .45) % 1 + 1) % 1 < .08;
            box(x, -half, z, x + .1, half, z + .2, seam ? TI2 : TI, 13);
          }
        }
        if (x <= X1 + LEAN * top) box(x, -(1.9 + .14 * top), top, x + .1, 1.9 + .14 * top, top + .08, SEAM); // the roof edge
      }
      // the three are one: low links between them
      box(-3.2, -2.0, 0, -2.3, 2.0, 2.4, SS2); box(2.0, -2.0, 0, 3.2, 2.0, 2.8, TI2);
      // street trees along the south
      for (const x of [-9, -6.5, -4, 4.2, 6.6]) {
        box(x - .04, 4.6, 0, x + .04, 4.68, .8, C.WOOD);
        e.moving((e, t) => e.sphere(x + (t == null ? 0 : Math.sin(t * 1.6 + x) * .08), 4.64, 1.2, .45, C.GREEN, 'rough'));
      }
      // the plaza on Songren Road in front of the entrance, with its long white bench
      box(X1 + .6, -2.6, 0, X1 + 3.4, 2.6, .05, [222, 220, 214]);
      box(X1 + 2.4, -1.8, .05, X1 + 2.8, 1.8, .35, [240, 238, 232]);
      // people on the plazas: colleagues walking to the meetup, shoppers outside Breeze
      const PEOPLE = [[-9.2, 6.0, 3.9, .55, [52, 72, 120], 0], [-8.4, 6.2, 4.1, .4, [196, 88, 64], 3.1], [-6, 2.4, 3.8, .5, [60, 60, 64], 1.7],
        [-3, 7.8, 4.0, .6, [226, 222, 214], 5.2], [7.6, 9.4, -1.0, .35, [40, 44, 52], 0], [7.4, 9.6, 1.2, .45, [120, 150, 96], 2.4]];
      e.moving((e, t) => PEOPLE.forEach(([x0, x1, y, v, col, ph]) => {
        const p = pacer(e, (t || 0) + ph * 3, x0, x1, v), bob = e.STILL || t == null ? 0 : Math.abs(Math.sin((t + ph) * 7)) * .06;
        e.capsule([p.x, y, .2 + bob], [p.x, y, .8 + bob], .2, .17, () => col);
        e.sphere(p.x, y, 1.08 + bob, .16, [224, 190, 160]);
      }));
      e.moving((e, t) => birds(e, t, 0, 0, 4.5, 16));
      boxShadow(e, -2.5, -1.8, 2.5, 1.8, TOP);
      boxShadow(e, -10.8, -3.6, -3.0, 3.4, 7.4);
      boxShadow(e, X0, -2.6, X1 + 2, 2.6, 5.4);
    },
  },
  // Houli District Household Registration Office (Gong'an Rd 90, Taichung): three floors of red-brown tile divided by
  // white piers, under a white roof band that stands taller and further forward over the entrance; a stone canopy
  // with gold lettering, a red LED ticker over glass doors, two flags, leopard cat cut-outs and cypresses by the steps.
  houli: {
    bare: true, S: 20, origin: 40, cx: 0, cy: 1.5, R: 5.5, zmax: 5.4,
    build(e, api) {
      // written with the front toward +x, then turned a quarter so it faces +y, the side the light falls on (photo left = −x)
      const box = (x0, y0, z0, x1, y1, z1, c, seed) => e.box(y0, x0, z0, y1, x1, z1, c, seed);
      const TILE = [166, 74, 54], LINE = [146, 62, 46], WH = [238, 236, 230], STONE = [206, 204, 196], FRAME = [58, 56, 56], DECK = [176, 174, 170];
      const GRILLE = [150, 198, 188], DRAPE = [220, 206, 184], DIM = [92, 104, 108], GOLD = [204, 162, 62];
      const X0 = -1.7, X1 = 1.5, HALF = 4.2, MID = 1.2, F = 1.25, TOP = 3 * F;
      box(X0, -HALF, 0, X1, HALF, TOP, TILE, 1);
      // windows: ground floor behind bars, first floor white grilles over green blinds, second floor dark frames and cream curtains
      const win = (face, at, c, w, floor) => {
        const z0 = floor * F + .32, z1 = z0 + .68, [fr, gl] = floor === 0 ? [FRAME, DIM] : floor === 1 ? [WH, GRILLE] : [FRAME, DRAPE];
        if (face === 'x') { box(X1, c - w / 2 - .04, z0 - .04, X1 + .03, c + w / 2 + .04, z1 + .04, fr); api.emissive(() => box(X1, c - w / 2, z0, X1 + .05, c + w / 2, z1, gl)); }
        else { box(c - w / 2 - .04, at, z0 - .04, c + w / 2 + .04, at + .03, z1 + .04, fr); api.emissive(() => box(c - w / 2, at, z0, c + w / 2, at + .05, z1, gl)); }
      };
      for (let f = 0; f < 3; f++) {
        for (let k = 0; k < 3; k++) for (const s of [-1, 1]) win('x', X1, s * (MID + .5 + k), .62, f);
        if (f) for (const s of [-1, 1]) win('x', X1, s * (MID - .42), .4, f);
        for (const x of [X0 + .8, X1 - .8]) win('y', HALF, x, .62, f);
      }
      // white piers between the bays; the two beside the entrance are heavier
      for (let k = 0; k <= 3; k++) for (const s of [-1, 1]) {
        const y = s * (MID + k), w = k ? .07 : .1;
        box(X1, y - w, 0, X1 + (k ? .08 : .14), y + w, TOP, WH);
      }
      for (const x of [X0 + .07, (X0 + X1) / 2, X1 - .07]) box(x - .07, HALF, 0, x + .07, HALF + .08, TOP, WH);
      // the roof band: white tile with one thin red-brown line, eaves all round
      const band = (x0, y0, x1, y1, h) => {
        const ring = (z0, z1, c) => { box(x0, y0, z0, x0 + .14, y1, z1, c); box(x1 - .14, y0, z0, x1, y1, z1, c); box(x0, y0, z0, x1, y0 + .14, z1, c); box(x0, y1 - .14, z0, x1, y1, z1, c); };
        box(x0, y0, TOP, x1, y1, TOP + h * .38, WH); box(x0 + .1, y0 + .1, TOP + h * .38, x1 - .1, y1 - .1, TOP + h - .12, DECK);
        ring(TOP + h * .38, TOP + h * .38 + .06, LINE); ring(TOP + h * .38 + .06, TOP + h, WH);
      };
      band(X0 - .12, -HALF - .12, X1 + .16, HALF + .12, .6);
      band(X1 - .7, -MID - .12, X1 + .6, MID + .12, 1.0);
      box(X0 + .4, -3.2, TOP + .48, X0 + 1.0, -2.6, TOP + 1.15, C.ALU); // the water tank
      // the entrance: stone cheeks, a canopy with gold lettering, three air conditioners sitting on it
      const XE = X1 + .5;
      for (const s of [-1, 1]) box(X1, s * 1.05 - .1, 0, XE, s * 1.05 + .1, 1.2, STONE);
      box(X1, -1.5, 1.2, XE + .12, 1.5, 1.52, STONE, 3);
      for (let y = -1.2; y <= 1.21; y += .2) box(XE + .12, y - .06, 1.29, XE + .14, y + .06, 1.44, GOLD);
      for (const y of [-.25, .3, .85]) { box(X1 + .05, y - .17, 1.52, X1 + .32, y + .17, 1.8, [226, 226, 222]); box(X1 + .32, y - .1, 1.58, X1 + .34, y + .1, 1.76, [150, 154, 158]); }
      // steps, glass doors, and the LED ticker above them
      box(X1, -1.7, 0, X1 + 1.5, 1.7, .1, [198, 196, 190]); box(X1, -1.5, .1, X1 + 1.2, 1.5, .2, [206, 204, 198]);
      api.emissive(() => box(X1, -.82, .2, X1 + .12, .82, .9, [118, 146, 154]), 'lobby');
      for (const y of [-.82, -.41, 0, .41, .82]) box(X1 + .12, y - .02, .2, X1 + .14, y + .02, .9, C.ALU);
      box(X1 + .1, -.95, .92, XE - .02, .95, 1.2, [44, 22, 22]);
      const LED = e.rgb(255, 64, 48), LED2 = e.rgb(214, 40, 34);
      e.moving((e, t) => {
        const shift = t == null ? 0 : Math.floor(t * 8);
        for (let k = -18; k <= 18; k++) for (let r = 0; r < 4; r++) {
          const col = k + shift; // the words run toward the left of the door
          if (col % 6 === 0 || e.hash(col, r + 40) < .42) continue; // gaps between the characters
          e.plot(k * .05, XE - .01, 1.0 + r * .045, r % 2 ? LED : LED2);
        }
      });
      // the forecourt: brick paving, a planter on each side of the steps
      box(X1, -HALF - .3, 0, X1 + 3.4, HALF + .3, .04, [204, 158, 136]);
      for (const [y0, y1] of [[-3.3, -1.8], [1.8, 3.3]]) box(X1 + .15, y0, 0, X1 + 1.0, y1, .22, STONE);
      // cypresses: two small ones on the left of the door, the tall ones on the right
      for (const [y, h, r] of [[-2.2, 2.3, .34], [-2.9, 1.8, .3], [2.2, 3.5, .5], [2.95, 2.7, .42]]) {
        box(X1 + .52, y - .05, .22, X1 + .62, y + .05, .6, C.WOOD);
        e.moving((e, t) => {
          const sway = t == null ? 0 : Math.sin(t * 1.4 + y) * .07;
          e.capsule([y, X1 + .57, .45 + r], [y + sway, X1 + .57, h], r, .07, () => [56, 96, 62], 'rough');
        });
      }
      // by the door: a yellow banner, the flags, and the cut-out mascots (leopard cats and a horse)
      box(XE + .2, -1.52, .2, XE + .24, -1.48, 1.25, POLE); box(XE + .2, -1.5, .5, XE + .23, -1.22, 1.2, [238, 198, 72]);
      for (const y of [-.98, .98]) rocFlag(e, y, X1 + .95, 1.35, .2);
      const cutout = (y, h, body, face) => {
        box(X1 + 1.0, y - .1, .2, X1 + 1.04, y + .1, .2 + h * .6, body); box(X1 + 1.0, y - .13, .2 + h * .6, X1 + 1.04, y + .13, .2 + h, body);
        box(X1 + 1.04, y - .07, .2 + h * .66, X1 + 1.05, y + .07, .2 + h * .9, face);
      };
      cutout(-.72, .62, [226, 164, 92], [248, 240, 226]); cutout(-.46, .8, [132, 120, 110], [236, 230, 220]);
      cutout(.5, .7, [206, 160, 104], [248, 240, 226]); cutout(.76, .56, [222, 176, 120], [248, 240, 226]);
      // people: two crossing the forecourt, one going up the steps to the door
      const PEOPLE = [[-3.8, 3.6, X1 + 2.4, .5, [52, 72, 120], 0], [-3.2, 3.9, X1 + 2.9, .38, [196, 88, 64], 2.6]];
      e.moving((e, t) => {
        const man = (x, y, z, col, ph) => {
          const bob = e.STILL || t == null ? 0 : Math.abs(Math.sin((t + ph) * 7)) * .05;
          e.capsule([y, x, z + .2 + bob], [y, x, z + .72 + bob], .19, .16, () => col);
          e.sphere(y, x, z + .98 + bob, .15, [224, 190, 160]);
        };
        PEOPLE.forEach(([y0, y1, x, v, col, ph]) => man(x, pacer(e, (t || 0) + ph * 3, y0, y1, v).x, .04, col, ph));
        const p = pacer(e, (t || 0) + 4, X1 + .45, X1 + 3.1, .4).x;
        man(p, .2, p < X1 + 1.2 ? .2 : p < X1 + 1.5 ? .1 : .04, [226, 222, 214], 1.3);
      });
      e.moving((e, t) => birds(e, t, 0, 0, 4.6, 6.2));
      boxShadow(e, -HALF, X0, HALF, X1, TOP + .6);
    },
  },
  // Lincoln Memorial: a Doric temple of white marble on a stepped base, columns all round
  lincoln: {
    bare: true, S: 12, origin: 26, cx: 0, cy: 0, R: 5, zmax: 5,
    build(e, api) {
      const { box } = e, MB = [236, 234, 226], MD = [220, 218, 210];
      for (let k = 0; k < 4; k++) box(-6 + k * .3, -3.6 + k * .3, k * .25, 6 - k * .3, 3.6 - k * .3, (k + 1) * .25, MD, k);
      box(-4.4, -2.0, 1.0, 4.4, 2.0, 3.6, [200, 198, 190], 5);
      api.emissive(() => {
        for (let x = -4.8; x <= 4.81; x += .8) { box(x - .17, 2.42, 1.0, x + .17, 2.76, 3.7, MB); box(x - .17, -2.76, 1.0, x + .17, -2.42, 3.7, MB); }
        for (let y = -2.0; y <= 2.01; y += .8) { box(4.82, y - .17, 1.0, 5.16, y + .17, 3.7, MB); box(-5.16, y - .17, 1.0, -4.82, y + .17, 3.7, MB); }
        box(-5.4, -3.0, 3.7, 5.4, 3.0, 4.3, MB);
      }, 'flood');
      box(-4.4, -2.0, 4.3, 4.4, 2.0, 5.0, MD);
      // the open centre of the front, with Lincoln seated inside
      api.emissive(() => box(-1.3, 1.98, 1.0, 1.3, 2.04, 3.5, [70, 70, 74]));
      e.capsule([0, 2.06, 1.3], [0, 2.06, 2.1], .34, .26, () => [244, 242, 236]);
      e.sphere(0, 2.1, 2.4, .2, [244, 242, 236]);
      box(-.45, 2.04, 1.0, .45, 2.3, 1.3, [236, 234, 226]);
      // the wide steps up the front
      for (let k = 0; k < 4; k++) box(-2.4 + k * .1, 3.6 + (3 - k) * .35, 0, 2.4 - k * .1, 3.6 + (4 - k) * .35, (k + 1) * .25, MD);
      e.moving((e, t) => birds(e, t, 0, 0, 5.4, 5.6));
      boxShadow(e, -5.4, -3.0, 5.4, 3.0, 4.3);
    },
  },
  // National Gallery Singapore, seen from the Padang (studioMilou with CPG, 2015): two pale stone monuments side by
  // side. Left, the former Supreme Court (1939): a columned portico under a pediment, and a copper-green dome with a
  // smaller one behind it. Right, the former City Hall (1929): a long colonnade above wide steps. Between them and
  // over their roofs, the gold filigree "veil", which drapes down over the entrance on tree-like columns.
  nationalgallery: {
    bare: true, S: 12, origin: 30, cx: .3, cy: 1.0, R: 7, zmax: 5.8,
    build(e, api) {
      const { box } = e, ST = [228, 222, 208], SD = [208, 202, 188], DK = [72, 74, 80], COPPER = [112, 160, 140];
      const GOLD = [206, 174, 106], GOLD_D = [166, 136, 78], F = 1.4, B = -2.4, TOP = 2.6;
      // the pavement, St Andrew's Road and the edge of the Padang
      box(-6.3, F, 0, 6.9, 2.7, .04, C.PAVE); box(-6.3, 2.7, 0, 6.9, 3.5, .03, [100, 102, 108]); box(-6.3, 3.5, 0, 6.9, 4.7, .05, [112, 152, 86], 4);
      const windows = (x0, x1, rows, step = .5) => { for (const [z0, z1] of rows) for (let x = x0; x <= x1 + .001; x += step) api.emissive(() => box(x - .1, F, z0, x + .1, F + .03, z1, DK)); };
      const colonnade = (x0, x1, n, y, z0, z1) => {
        api.emissive(() => box(x0, y, z0, x1, y + .02, z1, DK));
        api.emissive(() => { for (let k = 0; k < n; k++) { const x = x0 + .06 + (x1 - x0 - .12) * k / (n - 1); box(x - .05, y + .02, z0, x + .05, y + .16, z1, ST); } }, 'flood');
      };
      const block = (x0, x1) => {
        api.emissive(() => box(x0, B, 0, x1, F, TOP, ST, 1), 'flood');
        box(x0 - .1, B - .1, TOP, x1 + .1, F + .2, TOP + .22, ST); box(x0 + .1, B + .1, TOP + .22, x1 - .1, F + .05, TOP + .4, SD);
        box(x0, F, .68, x1, F + .06, .76, SD);
      };
      // City Hall: 18 columns over two storeys, end bays with windows, the steps up to the door
      block(.5, 6.5);
      colonnade(1.3, 5.7, 18, F, .8, 2.12);
      windows(.7, 1.1, [[.2, .52], [.95, 1.35], [1.6, 2.05]], .4); windows(5.9, 6.3, [[.2, .52], [.95, 1.35], [1.6, 2.05]], .4);
      windows(1.5, 2.2, [[.2, .52]]); windows(4.8, 5.5, [[.2, .52]]);
      for (const [z0, z1] of [[.2, .52], [.95, 1.35], [1.6, 2.05]]) for (let y = B + .4; y < F - .2; y += .55) api.emissive(() => box(6.5, y, z0, 6.53, y + .22, z1, DK));
      for (let k = 0; k < 4; k++) box(2.3, F + .16, 0, 4.7, F + .16 + (4 - k) * .2, (k + 1) * .2, SD);
      api.emissive(() => box(3.3, F + .02, .8, 3.7, F + .05, 1.5, [120, 96, 70]));
      sgFlag(e, 3.5, F - .3, 1.3, TOP + .4);
      // the former Supreme Court: wings with columns, the portico and its pediment in the middle
      block(-5.9, -.5);
      colonnade(-5.6, -4.5, 4, F, .8, 2.12); colonnade(-1.9, -.8, 4, F, .8, 2.12);
      windows(-5.5, -4.5, [[.2, .52]]); windows(-1.9, -.9, [[.2, .52]]);
      const PX0 = -4.3, PX1 = -2.1, PY = F + .5;
      box(PX0, F, 0, PX1, PY, .76, SD, 2);
      for (let k = 0; k < 3; k++) box(-3.7, PY, 0, -2.7, PY + (3 - k) * .2, (k + 1) * .25, SD);
      colonnade(PX0 + .05, PX1 - .05, 6, PY - .2, .76, 2.15);
      api.emissive(() => {
        box(PX0, F, 2.15, PX1, PY + .04, 2.45, ST);
        for (let k = 0; k < 4; k++) box(PX0 + k * .27, F, 2.45 + k * .15, PX1 - k * .27, PY + .04, 2.45 + (k + 1) * .15, ST);
      }, 'flood');
      box(-3.8, PY + .04, 2.5, -2.6, PY + .06, 2.62, SD); box(-3.5, PY + .04, 2.62, -2.9, PY + .06, 2.78, SD); // the sculpture in the pediment
      // the domes: the large one on a ring of columns, the small one over the old library behind it
      const dome = (x, y, z, r) => {
        api.emissive(() => {
          e.capsule([x, y, z], [x, y, z + r * .85], r * .95, r * .95, () => ST);
          for (let a = 0; a < 6.283; a += .45) box(x + Math.cos(a) * r - .05, y + Math.sin(a) * r - .05, z + .05, x + Math.cos(a) * r + .05, y + Math.sin(a) * r + .05, z + r * .8, SD);
        }, 'flood');
        e.sphere(x, y, z + r * .95, r, COPPER);
        e.capsule([x, y, z + r * 1.9], [x, y, z + r * 2.3], r * .18, r * .13, () => COPPER);
        e.sphere(x, y, z + r * 2.45, r * .09, COPPER);
      };
      box(-4.1, -1.3, TOP + .4, -2.3, .5, TOP + .7, SD, 3);
      dome(-3.2, -.4, TOP + .7, .9); dome(-3.2, -1.9, TOP + .4, .48);
      // the veil: gold slabs over the roofs, and between the two buildings a canopy that curves down over the entrance
      box(1.4, -1.9, TOP + .4, 5.6, .5, TOP + .5, GOLD, 5); box(-5.5, -2.0, TOP + .4, -4.4, .5, TOP + .5, GOLD, 6); box(-2.0, -2.0, TOP + .4, -.9, .5, TOP + .5, GOLD, 7);
      api.emissive(() => box(-.5, .4, 0, .5, .5, TOP, [150, 170, 176]), 'lobby');
      box(-.7, B, TOP + .3, .7, .9, TOP + .4, GOLD, 8);
      for (let k = 0; k < 7; k++) { const zt = TOP + .4 - k * k * .03; box(-.7, .9 + k * .2, zt - .1, .7, 1.1 + k * .2, zt, GOLD, 8); }
      for (const x of [-.35, .35]) {
        e.capsule([x, 1.7, 0], [x, 1.7, 1.2], .06, .05, () => GOLD_D);
        for (const [dx, dy] of [[-.25, -.3], [.25, -.3], [-.2, .3], [.2, .3]]) e.capsule([x, 1.7, 1.2], [x + dx, 1.7 + dy, 1.75 - dy * .5], .04, .03, () => GOLD_D);
      }
      // rain trees along the Padang
      for (const [x, h] of [[-5.2, 1.5], [-1.4, 1.3], [1.9, 1.4], [5.6, 1.5]]) {
        box(x - .06, 4.1 - .06, 0, x + .06, 4.1 + .06, h * .6, C.WOOD);
        e.moving((e, t) => {
          const s = t == null ? 0 : Math.sin(t * 1.3 + x) * .07;
          e.sphere(x + s, 4.1, h, .5, [72, 116, 66], 'rough'); e.sphere(x - .35 + s, 4.2, h - .15, .36, [86, 130, 72], 'rough'); e.sphere(x + .38 + s * 1.4, 4.0, h - .1, .38, [64, 106, 62], 'rough');
        });
      }
      // people on the pavement and on the steps of City Hall, a bus on the road
      e.moving((e, t) => {
        [[-5.6, 1.8, 2.2, .45, [52, 72, 120], 0], [-2, 6.2, 2.45, .36, [196, 88, 64], 2.6], [.8, 5.8, 2.0, .5, [232, 200, 90], 5]].forEach(([x0, x1, y, v, col, ph]) => walker(e, t, pacer(e, (t || 0) + ph * 3, x0, x1, v).x, y, .04, col, ph));
        const p = pacer(e, (t || 0) + 4, F + .3, 2.5, .3).x;
        walker(e, t, 3.5, p, p < F + .96 ? Math.ceil((F + .96 - p) / .2) * .2 : .04, [226, 222, 214], 1.3);
        const bx = e.STILL || t == null ? 2.4 : -6.2 + (t * .9) % 14.4;
        if (bx < 5.4) { e.box(bx, 2.85, .12, bx + 1.3, 3.25, .62, [196, 58, 50]); e.box(bx + .1, 3.25, .34, bx + 1.2, 3.27, .54, [60, 70, 84]); }
      });
      e.moving((e, t) => birds(e, t, -1, 0, 5.4, 5.6));
      boxShadow(e, -5.9, B, 6.5, F, TOP);
    },
  },
  // Marina Bay Sands, seen from the bay (Safdie Architects, 2010): three hotel towers in a row, glass toward the bay,
  // each standing on two legs that splay apart at the foot; the SkyPark lies across all three like a ship and runs
  // 66.5 m past the north tower. In front: the low white roofs of the casino, theatres and convention halls, the
  // promenade, the water, and the lotus-shaped ArtScience Museum.
  marinabay: {
    bare: true, S: 11, origin: 62, cx: 1.9, cy: 0, R: 9, zmax: 10.6,
    build(e, api) {
      const { box } = e, GL = [124, 160, 186], END = [214, 216, 214], HULL = [234, 234, 228], POOL = [96, 198, 216], ROOF = [238, 238, 234];
      const H = 9, LAYER = .3, TOWERS = [[-7.9, -5.1], [-2.9, -.1], [2.1, 4.9]], Y0 = -8.4, Y1 = 7.9;
      box(-2.7, -8.6, 0, 4.4, 8.4, .04, C.PAVE, 1);
      box(4.4, -8.6, 0, 6.5, 8.4, .03, C.WATER, 2);
      // the towers, in layers: under about half height the bay side and the garden side stand apart
      const legs = z => { const f = Math.pow(Math.max(0, 1 - z / 4.8), 1.6); return [-.6 - 1.7 * f, .6 + .3 * f]; };
      TOWERS.forEach(([y0, y1], k) => {
        for (let n = 0; n * LAYER < H - .01; n++) {
          const z = n * LAYER, [xe, xw] = legs(z), xm = Math.max(xe + .75, xw - .75);
          box(xe, y0, z, xe + .75, y1, z + LAYER, END, k);
          api.emissive(() => box(xm, y0, z, xw, y1, z + LAYER, GL, k + 3), 'floors');
          box(xm, y1, z, xw, y1 + .03, z + LAYER, END); box(xw, y0, z, xw + .02, y1, z + .05, [176, 200, 214]);
        }
        api.emissive(() => box(-1.9, y0 + .2, 0, .6, y1 + .02, 1.5, [150, 172, 182]), 'lobby'); // the atrium between the legs
      });
      for (const [a, b] of [[-5.1, -2.9], [-.1, 2.1]]) api.emissive(() => box(-1.5, a, 0, .5, b, 1.2, [150, 172, 182]), 'lobby');
      // the SkyPark: a hull that narrows toward both ends, the pool along the bay side, palms, the deck at the north end
      const wide = y => { const d = Math.min(y - Y0, Y1 - y); return d > 2.2 ? 1 : .5 + .5 * Math.sin(d / 2.2 * Math.PI / 2); };
      for (let y = Y0; y < Y1 - .01; y += .25) {
        const w = wide(y + .12);
        box(.1 - .9 * w, y, H, .1 + .9 * w, y + .25, H + .22, HULL, 6);
        box(.1 - 1.15 * w, y, H + .22, .1 + 1.15 * w, y + .25, H + .5, HULL, 7);
        if (y > -6.8 && y < 3.4) api.emissive(() => box(.1 + .7 * w, y, H + .5, .1 + 1.08 * w, y + .25, H + .53, POOL));
        if (y > 5.3) box(.1 - .9 * w, y, H + .5, .1 + .9 * w, y + .25, H + .53, C.DECK);
      }
      for (let k = 0; k < 11; k++) {
        const y = -7.0 + k * 1.15, x = -.45 + (k % 2) * .35;
        e.moving((e, t) => e.sphere(x + (t == null ? 0 : Math.sin(t * 1.6 + k) * .07), y, H + .78, .3, k % 3 ? [70, 122, 70] : [92, 140, 78], 'rough'));
      }
      e.moving((e, t) => beacon(e, t, .1, Y1 - .3, H + .7));
      // in front of the towers: three halls with curved white roofs and glass toward the promenade
      for (const [y0, y1] of [[-8.1, -5.5], [-5.1, -2.2], [-1.8, 1.4]]) {
        box(1.7, y0, 0, 3.5, y1, .8, [224, 224, 218], 8);
        for (let k = 0; k < 4; k++) box(1.7, y0 + k * .28, .8 + k * .11, 3.5, y1 - k * .28, .8 + (k + 1) * .11, ROOF, 9);
        api.emissive(() => box(3.5, y0 + .15, .08, 3.53, y1 - .15, .68, C.GLASS), 'lobby');
      }
      // the ArtScience Museum: ten white petals of different heights, open like a lotus, on a round pool
      const AX = 4.6, AY = 4.9;
      box(AX - 1.3, AY - 1.3, 0, AX + 1.3, AY + 1.3, .08, [216, 216, 210]);
      for (let k = 0; k < 10; k++) {
        const a = k * .6283 + .3, h = 1.3 + e.hash(k, 77) * 1.0;
        e.capsule([AX + Math.cos(a) * .2, AY + Math.sin(a) * .2, .3], [AX + Math.cos(a) * 1.05, AY + Math.sin(a) * 1.05, h], .38, .2, () => ROOF);
      }
      // palms and people on the promenade, a boat and ripples on the bay
      for (let y = -7.6; y < 3.4; y += 1.8) {
        box(4.0 - .04, y - .04, 0, 4.0 + .04, y + .04, .7, C.WOOD);
        e.moving((e, t) => e.sphere(4.0 + (t == null ? 0 : Math.sin(t * 1.5 + y) * .06), y, .85, .28, [78, 128, 74], 'rough'));
      }
      e.moving((e, t) => {
        [[-7.6, 2.6, 3.8, .5, [196, 88, 64], 0], [-6, 3, 4.2, .4, [52, 72, 120], 3], [-2, 7.4, 3.75, .45, [232, 200, 90], 6]].forEach(([y0, y1, x, v, col, ph]) => walker(e, t, x, pacer(e, (t || 0) + ph * 3, y0, y1, v).x, .04, col, ph));
        const by = e.STILL || t == null ? -2 : 7 - (t * .6) % 14.6;
        e.box(5.3, by, .03, 5.75, by + 1.1, .22, [150, 96, 64]); e.box(5.36, by + .25, .22, 5.69, by + .85, .4, [226, 70, 56]);
        if (t == null) return;
        const c = e.rgb(190, 222, 234);
        for (let k = 0; k < 26; k++) {
          const y = -8.4 + e.hash(k, 5) * 16.6, x = 4.6 + e.hash(k, 9) * 1.7, f = (t * .5 + e.hash(k, 3)) % 1;
          if (f < .6) for (let u = -.2; u <= .2; u += .04) e.plot(x + f * .3, y + u, .04, c);
        }
        // after dark: the light show, beams from the SkyPark sweeping over the bay
        if (LIGHT.lit < .6) return;
        const beam = e.rgb(255, 255, 255);
        TOWERS.forEach(([y0, y1], k) => {
          const ym = (y0 + y1) / 2, ty = ym + Math.sin(t * .45 + k * 2.1) * 4.5;
          for (let s = 0; s <= 1; s += .006) e.plot(1.3 + s * 4.9, ym + (ty - ym) * s, H + .4 - s * (H - .2), beam);
        });
      });
      e.moving((e, t) => birds(e, t, 0, 0, 6, 10.4));
      for (const [y0, y1] of TOWERS) boxShadow(e, -2.3, y0, .9, y1, H);
    },
  },
  // Gardens by the Bay, seen from the garden side: the Supertree Grove (Grant Associates, 2012) in front, steel
  // trunks covered in plants that open into wide wiry crowns, with the yellow skyway hung between them; behind it
  // the Flower Dome (WilkinsonEyre), a long low glass shell under a row of white steel arches.
  gardensbay: {
    bare: true, S: 12, origin: 36, cx: -.4, cy: .5, R: 8, zmax: 5,
    build(e, api) {
      const { box } = e, LAWN = [122, 162, 94], PATH = [216, 208, 192], GLASS = [150, 200, 204], RIB = [244, 244, 240], STEEL = [170, 84, 126], WH = [238, 238, 232];
      box(-7.4, -6, 0, 6.4, 7, .05, LAWN, 1);
      box(-7.4, .7, 0, 6.4, 1.4, .07, PATH, 2); box(1.6, 1.4, 0, 2.8, 7, .07, PATH, 3);
      // the Flower Dome: ribs first, a little outside the glass, then the glass shell, which glows from inside after dark
      const DX = -1.4, DY = -2.7, A = 5.6, BB = 2.9, HH = 2.7, glass = e.rampOf(GLASS), rib = e.rgb(...RIB);
      const shell = (k, at) => {
        for (let v = 0; v <= 1.571; v += .008) for (let u = 0, du = .006 / Math.max(.12, Math.cos(v)); u < 6.2832; u += du) {
          const cu = Math.cos(u), su = Math.sin(u), cv = Math.cos(v), sv = Math.sin(v);
          at(DX + A * k * cv * cu, DY + BB * k * cv * su, HH * k * sv, cu, su, cv, sv, u, v);
        }
      };
      shell(1.03, (x, y, z, cu, su, cv, sv) => {
        const f = ((x - DX) / .8 % 1 + 1) % 1;
        if (f < .07 || (Math.abs(su) < .012 && cv > .05)) e.plot(x, y, z, rib);
      });
      api.emissive(() => shell(1, (x, y, z, cu, su, cv, sv, u, v) => {
        const nx = cv * cu / A, ny = cv * su / BB, nz = sv / HH, n = Math.hypot(nx, ny, nz) || 1;
        const grid = ((u * 28 + v * 40) % 1 < .14) || ((u * 28 - v * 40 + 100) % 1 < .14);
        e.plot(x, y, z, glass[cl(Math.round(.9 + 2.7 * nz / n + 1.1 * Math.max(0, ny / n) - .5 * Math.max(0, nx / n) - (grid ? .8 : 0)), 0, 4)]);
      }));
      box(DX - A - .1, DY - BB - .1, 0, DX + A + .1, DY + BB + .1, .12, [206, 206, 200]);
      // the entrance at the end of the dome: a low white canopy over glass
      api.emissive(() => box(4.3, -3.5, 0, 5.4, -1.9, .55, C.GLASS), 'lobby');
      box(4.1, -3.7, .55, 5.7, -1.7, .68, WH);
      boxShadow(e, DX - 4.2, DY - 1.6, DX + 4.2, DY + 1.6, 1.6);
      // the Supertrees: the tallest in the middle, six around it
      const GX = 2.2, GY = 3.5, RING = 2.7, TREES = [[GX, GY, 4.5, 1.25]];
      for (let k = 0; k < 6; k++) { const a = k * 1.0472 + .35; TREES.push([GX + Math.cos(a) * RING, GY + Math.sin(a) * RING, 2.8 + (k * 2 % 3) * .4, .95]); }
      const trunk = z => e.hash(Math.round(z * 11), 7) < .55 ? [94, 132, 88] : [132, 98, 124];
      TREES.forEach(([x, y, h, r]) => {
        e.capsule([x, y, 0], [x, y, h * .7], .24, .13, trunk, 'rough');
        api.emissive(() => {
          const c = e.rgb(...STEEL);
          for (let a = 0; a < 6.283; a += .5236) e.capsule([x, y, h * .68], [x + Math.cos(a) * r, y + Math.sin(a) * r, h], .04, .03, () => STEEL);
          for (let a = 0; a < 6.283; a += .04) { e.plot(x + Math.cos(a) * r, y + Math.sin(a) * r, h, c); e.plot(x + Math.cos(a) * r * .55, y + Math.sin(a) * r * .55, h * .86, c); }
        });
        e.castShadow(x, y, h, r * .8, .8); e.castShadow(x, y, h * .4, .2);
      });
      // the skyway: a yellow walkway hung between the trees, part of the way round
      const sky = a => [GX + Math.cos(a) * RING, GY + Math.sin(a) * RING];
      for (let a = .35; a < 3.5; a += .03) { const [x, y] = sky(a); box(x - .08, y - .08, 1.9, x + .08, y + .08, 2.0, [238, 184, 62]); }
      // shrubs on the lawn
      for (const [x, y, r] of [[-6.4, 2.6, .5], [-4.6, 4.6, .6], [-2.6, 2.6, .45], [-2.0, 6.0, .55], [5.8, 2.0, .45], [5.4, -5.0, .5]]) {
        e.moving((e, t) => { const s = t == null ? 0 : Math.sin(t * 1.4 + x) * .06; e.sphere(x + s, y, r * .8, r, [70, 122, 70], 'rough'); e.sphere(x + r * .6 - s, y + .1, r * .6, r * .7, [92, 142, 80], 'rough'); });
      }
      // people on the paths and on the skyway
      e.moving((e, t) => {
        [[-7, 6, 1.05, .45, [52, 72, 120], 0], [-5, 5.6, .95, .36, [196, 88, 64], 2.6], [-6.6, 1.6, 1.15, .5, [232, 200, 90], 5]].forEach(([x0, x1, y, v, col, ph]) => walker(e, t, pacer(e, (t || 0) + ph * 3, x0, x1, v).x, y, .07, col, ph));
        walker(e, t, 2.2, pacer(e, (t || 0) + 2, 4.6, 6.8, .3).x, .07, [226, 222, 214], 1.3);
        for (const ph of [0, 9]) { const [x, y] = sky(pacer(e, (t || 0) + ph, .45, 3.4, .12).x); walker(e, t, x, y, 2.0, ph ? [214, 104, 84] : [96, 150, 190], ph); }
        // after dark the crowns change colour, one tree after another
        if (t == null || LIGHT.lit < .5) return;
        const SHOW = [[255, 120, 210], [120, 230, 255], [255, 226, 120], [170, 255, 170]];
        TREES.forEach(([x, y, h, r], k) => {
          const c = e.rgb(...SHOW[(Math.floor(t * 1.5) + k) % SHOW.length]);
          for (let a = 0; a < 6.283; a += .05) { e.plot(x + Math.cos(a) * r * 1.03, y + Math.sin(a) * r * 1.03, h + .03, c); if (Math.round(a * 20) % 3 === 0) e.plot(x + Math.cos(a) * r * .6, y + Math.sin(a) * r * .6, h * .88 + .03, c); }
        });
      });
      e.moving((e, t) => birds(e, t, 0, 0, 6, 4.4));
    },
  },
  // The Coconut Club, 269 Beach Road: the corner unit of a whitewashed two-storey shophouse terrace. Upstairs, tall
  // windows with sage-green frames and balustrades between cream louvred shutters; downstairs, the open front under a
  // dark green awning with white lettering, high tables on red clay tiles, fiddle-leaf figs in white pots, and an
  // arch in the side wall. The neighbour on the left has green shutters.
  coconutclub: {
    bare: true, S: 24, origin: 44, cx: -.8, cy: .9, R: 5, zmax: 4.6,
    build(e, api) {
      const { box } = e, WH = [242, 240, 232], TERRA = [190, 106, 74], SAGE = [138, 160, 120], CREAM = [220, 212, 186], LOUVRE = [152, 174, 142];
      const AWN = [60, 76, 58], CLAY = [186, 98, 74], INSIDE = [200, 142, 118], TOPC = [180, 124, 106], FIG = [64, 120, 62];
      const F = 1.2, B = -3, IN = F - .9, FL = 1.6, TOP = 3.35, X0 = -4.4, XM = -1.6, X1 = 2.4;
      // red clay tiles in front of the shop, then the grey pavement
      box(X0 - .2, F, 0, X1 + .9, 3.9, .04, C.PAVE, 1); box(X0 - .2, F, 0, X1 - .3, 3.1, .06, CLAY, 2);
      // the terrace: ground floor set back behind piers, the upper floor over it, a cornice, a low clay roof
      box(X0, B, 0, X1, IN, FL, WH, 1); box(X0, B, FL, X1, F, TOP, WH, 1);
      box(X0, IN, 0, X1, F, .06, [206, 196, 180]);
      box(X0 - .04, B, TOP, X1 + .06, F + .12, TOP + .12, WH); box(X0, F, FL - .05, X1 + .04, F + .07, FL + .09, WH);
      for (let k = 0; k < 2; k++) box(X0, B + .2, TOP + .12 + k * .1, X1 - .1, F - .1 - k * .7, TOP + .12 + (k + 1) * .1, TERRA, 4);
      for (const x of [X0, XM, X1 - .02]) { // pilasters with a capital, and the white downpipes beside them
        box(x - .12, F, FL + .09, x + .12, F + .06, TOP - .12, WH); box(x - .16, F, TOP - .2, x + .16, F + .09, TOP - .08, WH);
        box(x - .14, IN, 0, x + .14, F, FL, WH);
      }
      for (const x of [XM + .22, X0 + .22]) box(x - .04, F + .06, FL, x + .04, F + .12, TOP, [226, 226, 220]);
      // upstairs: a tall window with a balustrade, a shutter folded open on each side
      const win = (x, shut) => {
        const z0 = FL + .38, z1 = TOP - .42;
        box(x - .3, F, z0 - .05, x + .3, F + .03, z1 + .05, SAGE);
        api.emissive(() => box(x - .24, F, z0, x + .24, F + .04, z1, C.GLASS));
        box(x - .02, F, z0, x + .02, F + .05, z1, SAGE);
        for (let b = -.24; b <= .241; b += .12) box(x + b - .015, F + .04, z0, x + b + .015, F + .07, z0 + .42, SAGE);
        box(x - .26, F + .04, z0 + .42, x + .26, F + .08, z0 + .46, SAGE);
        for (const s of [-1, 1]) box(x + s * .47 - .16, F, z0 - .03, x + s * .47 + .16, F + .05, z1 + .03, shut, 6);
      };
      for (const x of [-.65, 1.35]) win(x, CREAM);
      for (const x of [-3.7, -2.35]) win(x, LOUVRE);
      // the side wall on the corner: white shutters upstairs, an arch and a green awning below
      for (const y of [-.2, -1.9]) { api.emissive(() => box(X1, y - .2, FL + .5, X1 + .03, y + .2, TOP - .5, C.GLASS)); box(X1, y + .2, FL + .45, X1 + .06, y + .5, TOP - .45, WH, 6); }
      box(X1, .25, 0, X1 + .03, .95, 1.0, [214, 210, 200]); box(X1, .35, 1.0, X1 + .03, .85, 1.15, [214, 210, 200]);
      for (let k = 0; k < 3; k++) box(X1, -2.6, FL - .12 - k * .08, X1 + .25 + k * .22, -.6, FL - .04 - k * .08, AWN);
      // downstairs: the lit room with its terracotta-pink wall; the neighbour's shop window
      api.emissive(() => box(XM + .14, IN, .06, X1 - .16, IN + .03, FL - .1, INSIDE), 'lobby');
      box(XM + .14, IN, .06, -.5, IN + .1, .7, TOPC, 5);
      api.emissive(() => box(X0 + .14, IN, .06, XM - .14, IN + .03, FL - .15, [92, 100, 104]), 'lobby');
      // the awnings: dark green with a line of white lettering on the Coconut Club, a pale one next door
      const awning = (x0, x1, c, text) => {
        for (let k = 0; k < 4; k++) box(x0, F + .07 + k * .2, FL - .08 - k * .05, x1, F + .07 + (k + 1) * .2, FL - k * .05, c, 7);
        box(x0, F + .84, FL - .5, x1, F + .87, FL - .2, c);
        if (text) for (let x = x0 + .5; x < x1 - .5; x += .09) if (e.hash(Math.round(x * 40), 3) > .25) box(x, F + .87, FL - .42, x + .05, F + .885, FL - .29, [244, 242, 230]);
      };
      awning(XM + .1, X1, AWN, true); awning(X0, XM - .1, [214, 212, 198], false);
      // the ceiling fan under the awning
      e.moving((e, t) => {
        const a = t == null ? .6 : t * 5, c = e.rgb(70, 66, 62);
        for (let r = -.32; r <= .32; r += .03) e.plot(.3 + Math.cos(a) * r, F + .45 + Math.sin(a) * r, FL - .32, c);
      });
      // high tables on the tiles, people on stools
      const SEATS = [[-.7, F + 1.2, [196, 88, 64], [52, 72, 120]], [1.0, F + 1.05, [232, 200, 90], [226, 222, 214]], [-3.1, F + 1.1, [96, 150, 190], [214, 104, 84]]];
      for (const [x, y, a, b] of SEATS) {
        box(x - .55, y - .16, .68, x + .55, y + .16, .74, TOPC);
        for (const dx of [-.5, .5]) box(x + dx - .025, y - .025, .06, x + dx + .025, y + .025, .68, [60, 56, 54]);
        [[x - .3, a], [x + .3, b]].forEach(([px, col], k) => {
          box(px - .08, y + .26, .06, px + .08, y + .42, .42, [52, 50, 50]);
          e.moving((e, t) => {
            const nod = t == null ? 0 : Math.sin(t * 1.1 + px * 3) > .6 ? .04 : 0; // now and then someone leans in
            e.capsule([px, y + .34, .52], [px, y + .34 - nod, .86], .13, .12, () => col);
            e.sphere(px, y + .34 - nod * 2, 1.04, .11, [224, 190, 160]);
          });
        });
      }
      // fiddle-leaf figs in white pots, the menu board, a tree by the kerb
      for (const [x, y, h] of [[X1 - .15, F + .35, 1.5], [-1.9, F + .3, 1.1]]) {
        box(x - .13, y - .13, .04, x + .13, y + .13, .36, [236, 234, 228]);
        e.moving((e, t) => {
          const s = t == null ? 0 : Math.sin(t * 1.5 + x) * .04;
          for (let k = 0; k < 4; k++) e.sphere(x + (k % 2 ? .12 : -.1) + s * (k + 1) * .4, y + (k % 2 ? -.05 : .08), .55 + k * (h - .5) / 3, .2 - k * .02, k % 2 ? FIG : [84, 142, 76], 'rough');
        });
      }
      box(1.75, F + 1.95, .04, 2.15, F + 2.0, .75, [58, 46, 40]); box(1.8, F + 2.0, .2, 2.1, F + 2.01, .7, [206, 150, 96]);
      const PX = -4.0, PY = 3.5, PH = 3.4;
      e.capsule([PX, PY, 0], [PX + .25, PY, PH], .1, .07, () => [150, 128, 100]);
      e.moving((e, t) => {
        for (let k = 0; k < 7; k++) {
          const a = k * .8976, s = t == null ? 0 : Math.sin(t * 1.5 + k * 1.3) * .08;
          e.capsule([PX + .25, PY, PH], [PX + .25 + Math.cos(a) * .55, PY + Math.sin(a) * .55, PH + .12 + s * .5], .08, .07, () => [78, 132, 76], 'rough');
          e.capsule([PX + .25 + Math.cos(a) * .55, PY + Math.sin(a) * .55, PH + .12 + s * .5], [PX + .25 + Math.cos(a) * 1.0, PY + Math.sin(a) * 1.0, PH - .3 + s], .07, .04, () => [96, 150, 84], 'rough');
        }
      });
      e.castShadow(PX + .25, PY, PH, .7, .8);
      // plants that have taken root along the roof edge
      for (const x of [-1.0, .2, 1.3]) e.moving((e, t) => e.sphere(x + (t == null ? 0 : Math.sin(t * 2 + x) * .05), F - .1, TOP + .28, .13, [96, 140, 84], 'rough'));
      // people walking past
      e.moving((e, t) => {
        [[-4.4, 3, 3.4, .5, [52, 72, 120], 0], [-3.6, 3.1, 3.7, .4, [196, 88, 64], 2.6]].forEach(([x0, x1, y, v, col, ph]) => walker(e, t, pacer(e, (t || 0) + ph * 3, x0, x1, v).x, y, .04, col, ph));
      });
      e.moving((e, t) => birds(e, t, -1, 0, 4.6, 4.8));
      boxShadow(e, X0, B, X1, F, TOP);
    },
  },
  // Lucha Loco, 15 Duxton Hill: a pre-war corner shophouse, whitewashed. Upstairs, three tall windows with navy louvred
  // shutters swung open (the right one under an arched fanlight) below a cornice of small brackets; downstairs, a navy
  // band with the name over the five-foot way, rattan lanterns, and dark wood windows into a yellow room hung with
  // papel picado, the purple mezcal bar at the back. On the corner side, the garden: a teak deck under string lights,
  // a long table, concrete benches along the edge, banana palms in planters, and a cactus garden at the entrance.
  luchaloco: {
    bare: true, S: 22, origin: 40, cx: .4, cy: -.4, R: 6, zmax: 4.6,
    build(e, api) {
      const { box } = e, WH = [240, 238, 230], NAVY = [36, 46, 74], TERRA = [184, 104, 74], DARKW = [74, 54, 42];
      const TEAK = [176, 128, 84], TEAK_D = [150, 106, 68], CONCB = [178, 176, 170], RATTAN = [226, 146, 90];
      const MURAL = [232, 196, 92], MURAL_L = [206, 120, 64], NEON = [168, 70, 200], PAPEL = [[44, 150, 150], [204, 52, 52], [244, 242, 236], [72, 150, 80]];
      const F = 1.0, B = -3, IN = F - .6, FL = 2.05, TOP = 3.75, X0 = -3.4, X1 = 1.6, DX = 4.6, DY0 = -2.6, DY1 = F + .5;
      // the street in front, grey pavement
      box(X0 - .2, F, 0, X1 + .2, 3.0, .04, C.PAVE, 1);
      // the shophouse: ground floor set back behind piers, upper floor over the five-foot way, a cornice, a clay roof
      box(X0, B, 0, X1, IN, FL, WH); box(X0, B, FL, X1, F, TOP, WH);
      box(X0, IN, 0, X1, F, .06, [196, 150, 120], 3); // terracotta floor tiles under the five-foot way
      box(X0 - .05, B, TOP, X1 + .07, F + .14, TOP + .14, WH); box(X0, F, FL - .05, X1 + .05, F + .08, FL + .1, WH);
      for (let x = X0 + .15; x < X1 - .05; x += .28) box(x - .05, F, TOP - .16, x + .05, F + .1, TOP, [226, 224, 216]); // brackets
      for (let k = 0; k < 2; k++) box(X0, B + .2, TOP + .14 + k * .1, X1 - .1, F - .1 - k * .7, TOP + .14 + (k + 1) * .1, TERRA, 4);
      for (const x of [X0, X1 - .02]) { box(x - .13, IN, 0, x + .13, F, FL, WH); box(x - .12, F, FL + .1, x + .12, F + .06, TOP - .16, WH); }
      box(X0 + .3, F + .06, 0, X0 + .38, F + .12, TOP, [228, 228, 222]); // the white downpipe
      // upstairs: tall windows, navy louvred shutters swung out from the wall
      const win = (x, arch) => {
        const z0 = FL + .4, z1 = TOP - .5;
        box(x - .3, F, z0 - .05, x + .3, F + .03, z1 + .05, DARKW);
        api.emissive(() => box(x - .25, F, z0, x + .25, F + .04, z1, C.GLASS));
        box(x - .02, F, z0, x + .02, F + .05, z1, DARKW); box(x - .25, F, z0 + .3, x + .25, F + .06, z0 + .34, DARKW);
        for (const s of [-1, 1]) {
          const xe = x + s * .3;
          box(Math.min(xe, xe + s * .1), F, z0, Math.max(xe, xe + s * .1), F + .32, z1, NAVY);
          for (let z = z0 + .1; z < z1 - .05; z += .1) box(Math.min(xe, xe + s * .12) , F + .06, z, Math.max(xe, xe + s * .12), F + .26, z + .03, [70, 82, 110]);
        }
        if (arch) for (let a = 0; a <= Math.PI + .01; a += Math.PI / 6) { // the fanlight's white rays
          for (let r = 0; r < .26; r += .03) box(x + Math.cos(a) * r - .015, F, z1 + .06 + Math.sin(a) * r - .015, x + Math.cos(a) * r + .015, F + .05, z1 + .06 + Math.sin(a) * r + .015, WH);
        }
      };
      win(-2.6, false); win(-1.2, false); win(.4, true);
      // the corner side wall facing the garden: two shuttered windows upstairs
      for (const y of [-.6, -2.0]) { api.emissive(() => box(X1, y - .22, FL + .4, X1 + .03, y + .22, TOP - .5, C.GLASS)); box(X1, y + .22, FL + .4, X1 + .3, y + .3, TOP - .5, NAVY); }
      // the navy band over the five-foot way, with the name in white
      box(X0 + .1, F + .08, FL - .42, X1 - .1, F + .12, FL - .04, NAVY);
      signIso(e, 'LUCHA LOCO', { face: 'y', x: (X0 + X1) / 2 - .2, y: F + .13, z: FL - .14, scale: 1, colors: [[244, 242, 232]] });
      // downstairs: the yellow room through dark wood windows, papel picado under the ceiling, the purple bar at the back
      const room = (x0, x1, bar) => {
        api.emissive(() => {
          box(x0, IN, .4, x1, IN + .03, FL - .25, bar ? NEON : MURAL);
          if (!bar) for (let x = x0 + .15; x < x1 - .1; x += .3) box(x, IN + .03, .55, x + .05, IN + .04, 1.15, MURAL_L);
          for (let x = x0, k = 0; x < x1 - .05; x += .12, k++) box(x, IN + .03, FL - .52 - (k % 2) * .04, x + .09, IN + .045, FL - .3, PAPEL[k % 4]);
        }, 'flood');
        box(x0 - .06, IN, .35, x1 + .06, IN + .07, .4, DARKW); box(x0 - .06, IN, FL - .25, x1 + .06, IN + .07, FL - .2, DARKW);
        for (const x of [x0 - .06, (x0 + x1) / 2 - .03, x1]) box(x, IN, .35, x + .06, IN + .07, FL - .2, DARKW);
        box(x0, IN, .9, x1, IN + .06, .94, DARKW);
      };
      room(-2.3, -.6, false); room(.2, 1.15, false);
      api.emissive(() => box(-.45, IN, .06, .05, IN + .02, 1.5, NEON), 'flood'); // the open door, the bar's light beyond
      box(-.52, IN, .06, -.45, IN + .08, 1.55, DARKW); box(.05, IN, .06, .12, IN + .08, 1.55, DARKW); box(-.52, IN, 1.5, .12, IN + .08, 1.56, DARKW);
      // rattan lanterns hanging under the five-foot way
      for (const x of [-2.9, -1.0, .8]) {
        box(x - .01, F - .31, FL - .56, x + .01, F - .29, FL, [60, 56, 54]);
        api.emissive(() => { e.sphere(x, F - .3, FL - .7, .12, RATTAN); e.sphere(x, F - .3, FL - .84, .1, RATTAN); }, 'flood');
      }
      // the bamboo blind and the palms at the left end, a high table where a guest reads the menu
      for (let z = .9; z < FL - .3; z += .07) box(X0 + .15, F - .1, z, X0 + 1.0, F - .05, z + .05, z % .14 < .07 ? [188, 120, 76] : [166, 102, 64]);
      e.moving((e, t) => {
        for (let k = 0; k < 5; k++) {
          const s = t == null ? 0 : Math.sin(t * 1.4 + k * 1.7) * .05;
          e.capsule([X0 + .2 + k * .16, F - .2, 0], [X0 + .25 + k * .16 + s, F - .15, .7 + (k % 3) * .2], .1, .06, () => [64, 118, 66], 'rough');
        }
      });
      box(-2.0, F - .1, .9, -1.4, F + .2, .95, DARKW); box(-1.73, F + .02, .06, -1.67, F + .08, .9, DARKW);
      e.moving((e, t) => {
        const turn = t == null ? 0 : Math.floor(t / 4) % 2 ? .03 : 0; // turns a page now and then
        e.capsule([-1.7, F + .35, .55], [-1.7, F + .35 - turn, .95], .14, .12, () => [236, 234, 228]);
        e.sphere(-1.7, F + .3 - turn, 1.13, .11, [226, 188, 160]);
      });
      // a waiter walking the five-foot way
      e.moving((e, t) => walker(e, t, pacer(e, t || 0, -2.8, 1.0, .45).x, F - .2, .06, [240, 240, 236]));
      // the garden on the corner: a teak deck with concrete benches along its edge
      box(X1, DY0, 0, DX, DY1, .14, TEAK, 2);
      for (let y = DY0 + .1; y < DY1; y += .32) box(X1, y, .14, DX, y + .03, .145, TEAK_D);
      box(DX - .4, DY0, .14, DX, DY1, .5, CONCB, 3); box(X1 + .1, DY0, .14, DX - .4, DY0 + .35, .5, CONCB, 3);
      // posts at the corners, with string lights looping to the wall
      const POSTS = [[DX - .2, DY1 - .2], [DX - .2, DY0 + .2]];
      for (const [x, y] of POSTS) box(x - .05, y - .05, .5, x + .05, y + .05, 2.9, DARKW);
      const BULBS = [];
      const string = (ax, ay, az, bx, by, bz) => {
        for (let k = 1; k < 12; k++) {
          const f = k / 12, sag = Math.sin(f * Math.PI) * .35;
          BULBS.push([ax + (bx - ax) * f, ay + (by - ay) * f, az + (bz - az) * f - sag]);
        }
      };
      for (const [x, y] of POSTS) { string(X1, y > -1 ? -.3 : -1.7, 2.8, x, y, 2.85); }
      string(POSTS[0][0], POSTS[0][1], 2.85, POSTS[1][0], POSTS[1][1], 2.85);
      for (const [x, y, z] of BULBS) { box(x - .01, y - .01, z, x + .01, y + .01, z + .08, [60, 56, 54]); api.emissive(() => e.sphere(x, y, z - .02, .055, C.LAMP), 'flood'); }
      // now and then a bulb flickers: a few go dim in turn
      e.moving((e, t) => {
        if (t == null) return;
        BULBS.forEach(([x, y, z], k) => { if (e.hash(k, Math.floor(t * 2)) < .12) e.sphere(x + .02, y + .02, z, .05, [196, 170, 120]); });
      });
      // the long table, and the people around it (Yen and mom at the near end, tacos between them)
      const TX = 3.0;
      box(TX - .35, -2.0, .62, TX + .35, .6, .68, TEAK_D);
      for (const y of [-1.8, .4]) for (const dx of [-.28, .28]) box(TX + dx - .03, y - .03, .14, TX + dx + .03, y + .03, .62, DARKW);
      for (const dx of [-.62, .62]) box(TX + dx - .12, -2.0, .14, TX + dx + .12, .6, .4, TEAK);
      const GUESTS = [[-.62, .25, [44, 62, 124]], [.62, .25, [236, 234, 228]], [-.62, -.75, [196, 88, 64]], [.62, -.75, [90, 120, 90]], [-.62, -1.6, [214, 164, 58]], [.62, -1.6, [60, 60, 64]]];
      GUESTS.forEach(([dx, y, col], k) => e.moving((e, t) => {
        const lean = t == null ? 0 : Math.sin(t * 1.2 + k * 1.9) > .55 ? .05 : 0; // leaning in to talk, or to take a bite
        const x = TX + dx, ix = x - Math.sign(dx) * lean;
        e.capsule([x, y, .5], [ix, y, .9], .14, .12, () => col);
        e.sphere(ix - Math.sign(dx) * lean, y, 1.08, .11, [224, 190, 160]);
      }));
      for (const [y, c] of [[.25, [232, 200, 120]], [-.1, [214, 104, 84]], [-.75, [232, 200, 120]], [-1.6, [126, 170, 84]]]) box(TX - .12, y - .1, .68, TX + .12, y + .1, .72, c);
      // banana palms in planters along the wall side, leaves moving in the breeze
      for (const [x, y] of [[X1 + .35, DY1 - .3], [X1 + .35, -1.2], [X1 + .35, DY0 + .4]]) {
        box(x - .2, y - .2, .14, x + .2, y + .2, .55, CONCB);
        e.capsule([x, y, .55], [x, y, 1.6], .06, .05, () => [120, 140, 80]);
        e.moving((e, t) => {
          for (let k = 0; k < 5; k++) {
            const a = k * 1.256 + x, s = t == null ? 0 : Math.sin(t * 1.6 + k * 1.1 + y) * .1;
            e.capsule([x, y, 1.6], [x + Math.cos(a) * .55, y + Math.sin(a) * .55, 1.75 + s], .09, .05, () => k % 2 ? [74, 136, 64] : [98, 156, 76], 'rough');
          }
        });
      }
      // the cactus garden at the entrance, in front of the deck
      box(X1 + .2, DY1, 0, DX, DY1 + .9, .08, [206, 186, 150], 2);
      [[2.0, .5, 1.1], [2.6, .3, .7], [3.2, .6, 1.4], [3.8, .35, .8], [4.3, .55, .55]].forEach(([x, dy, h], k) => {
        const y = DY1 + dy;
        box(x - .17, y - .17, .08, x + .17, y + .17, .32, C.POT);
        e.capsule([x, y, .3], [x, y, .3 + h], .1, .09, () => [92, 140, 96]);
        if (h > .9) { e.capsule([x, y, .55 + k * .05], [x + .2, y, .65], .06, .06, () => [92, 140, 96]); e.capsule([x + .2, y, .65], [x + .2, y, .9], .06, .05, () => [92, 140, 96]); }
        else e.sphere(x, y, .36 + h * .4, .16, [110, 156, 104], 'rough');
      });
      // the big tree behind, over the roof
      e.capsule([X0 - .4, B + .3, 0], [X0 - .3, B + .3, 3.2], .14, .1, () => [110, 92, 74]);
      e.moving((e, t) => {
        const s = t == null ? 0 : Math.sin(t * .9) * .06;
        for (let k = 0; k < 6; k++) e.sphere(X0 - .3 + Math.cos(k) * .6 + s, B + .4 + Math.sin(k * 1.7) * .5, 3.3 + (k % 3) * .25, .45, k % 2 ? [70, 112, 62] : [86, 130, 72], 'rough');
      });
      e.castShadow(X0 - .3, B + .4, 3.6, .9, .8);
      // someone walking up Duxton Hill
      e.moving((e, t) => walker(e, t, pacer(e, (t || 0) + 4, X0, X1 + .2, .5).x, 2.4, .04, [52, 72, 120], 1.3));
      e.moving((e, t) => birds(e, t, 0, -.5, 4.6, 4.8));
      boxShadow(e, X0, B, X1, F, TOP);
    },
  },
};

/* ================= worlds ================= */
let LIGHT = lightFor(Date.now());
/* Shadows on the ground. A low sun would throw a tower's shadow further than the building is wide, and the shadow,
   not the building, would lead the picture: so a shadow reaches at most `reach` ground units from what casts it
   (short ones keep their true length, tall ones are drawn in), and it fades with the distance from the building's
   foot, to `far` of its strength at `reach` (bare scenes, whose shadow lies on the page). */
const SHADOW = { reach: 6, far: .3 };
const GROUND_MARGIN = .6; // the ground kept around a building, in ground units (day.js PLATE)
const worlds = new Map();
const ANG = 16; // turntable steps (22.5° each)
function getWorld(scene, opts, rot = 0, keep = true) {
  const key = [scene, opts.shiba ? 1 : 0, opts.pure ? 'pure' : '', LIGHT.sx, LIGHT.sy, rot].join('|');
  if (worlds.has(key)) { const w = worlds.get(key); worlds.delete(key); worlds.set(key, w); return w; }
  const sc = SCENES[scene];
  const canvas = document.createElement('canvas');
  const pure = !!opts.pure, bare = sc.bare || pure;
  const e0 = createPixelEngine(canvas, { W: 420, H: 420, S: sc.S, originY: sc.origin, cx: sc.cx, cy: sc.cy, rot: rot * 2 * Math.PI / ANG, shadowX: LIGHT.sx, shadowY: LIGHT.sy });
  // a "pure" world draws the building only: shadows, people, animals and trees are switched off
  const e = pure ? Object.assign({}, e0, { castShadow() {}, growTree() {}, figure() { return [0, 0, 0]; } }) : e0;
  if (!pure) {
    const len = Math.hypot(LIGHT.sx, LIGHT.sy) || 1, k = SHADOW.reach / len, cast = e0.castShadow;
    e.castShadow = (x, y, z, ...rest) => cast(x, y, k * Math.tanh(z / k), ...rest);
  }
  e.zb.fill(-1e9); e.pix.fill(0);
  const MARK = e.rgb(255, 255, 255);
  for (let iy = 0; iy < e.H; iy++) for (let ix = 0; ix < e.W; ix++) {
    const g = e.unproject(ix + .5, iy + .5), i = iy * e.W + ix, c = bare ? MARK : sc.ground(e, g.x, g.y, ix, iy, i);
    if (!c) continue;
    e.pix[i] = c; e.ground[i] = 1; e.zb[i] = e.project(g.x, g.y, 0).d;
  }
  e.growGrass();
  e.groundZ.set(e.zb);
  const movers = [];
  e.moving = fn => { if (pure) fn(e, null); else movers.push(fn); };
  const em = [], emc = [], emk = [];
  const api = {
    emissive(fn, kind = 'all') {
      if (pure) { fn(); return; } // printed in daylight (day.js PRINT): no window is lit
      const before = e.pix.slice();
      fn();
      for (let i = 0; i < e.pix.length; i++) if (e.pix[i] !== before[i]) { em.push(i); emc.push(e.pix[i]); emk.push(kind); }
    },
  };
  sc.build(e, api, opts);
  e.pendingShadows.length = 0;
  if (sc.statics && !pure) sc.statics(e, opts);
  e.flushShadows();
  // the ground's soft darkening next to things is worked out on screen, so with no ground drawn (bare) it only
  // leaves a speckled grey fringe around the building, most visible on a light sky: bare scenes skip it
  if (!bare) e.bakeOcclusion();
  e.staticShadow.set(e.shadowMask);
  e.applyShadows(e.groundZ);
  if (bare) cleanShadow(e, MARK);
  e.bakedPix.set(e.pix); e.bakedZ.set(e.zb);
  const lit = [], flood = [];
  for (let k = 0; k < em.length; k++) {
    if (e.bakedPix[em[k]] !== emc[k]) continue;
    if (emk[k] === 'flood') { flood.push(em[k]); continue; }
    // office floors: a few floors stay dark, so the tower reads as a building at night
    if (emk[k] === 'floors' && e.hash(3, Math.floor((em[k] / e.W) / 6.5)) < .22) continue;
    lit.push(em[k]);
  }
  // the building's outline: its pixels next to sky or ground (lit light after dark, see lightFor)
  const rim = [], open = j => e.bakedZ[j] === e.groundZ[j];
  for (let iy = 1; iy < e.H - 1; iy++) for (let ix = 1; ix < e.W - 1; ix++) {
    const i = iy * e.W + ix;
    if (open(i) || !(e.bakedPix[i] >>> 24)) continue;
    if (open(i - 1) || open(i + 1) || open(i - e.W) || open(i + e.W)) rim.push(i);
  }
  // bare scenes: the footprint in ground units, [x0, y0, x1, y1] (the building's pixels that touch the ground, taken
  // back to it: a pixel shows a point at some height, and only near the ground is its depth the ground's own depth
  // there; an arch's underside, a roof edge or a flag would land far behind the building). The platform is laid
  // around it (day.js plateFor), and the shadow fades with the distance from it (fade: 0–255 for each ground pixel).
  let foot = null, fade = null;
  if (bare && !pure) {
    const lift = e.project(0, 0, .25), under = e.unproject(lift.sx, lift.sy);
    const near = Math.abs(lift.d - e.project(under.x, under.y, 0).d) || 1e-6;
    let fx0 = 1e9, fy0 = 1e9, fx1 = -1e9, fy1 = -1e9;
    for (let iy = 0; iy < e.H; iy++) for (let ix = 0; ix < e.W; ix++) {
      const i = iy * e.W + ix, p = e.bakedPix[i];
      if (!(p >>> 24) || p === MARK || !e.ground[i] || e.bakedZ[i] === e.groundZ[i]) continue;
      if (Math.abs(e.bakedZ[i] - e.groundZ[i]) > near) continue;
      const g = e.unproject(ix + .5, iy + .5);
      fx0 = Math.min(fx0, g.x); fx1 = Math.max(fx1, g.x); fy0 = Math.min(fy0, g.y); fy1 = Math.max(fy1, g.y);
    }
    if (fx0 <= fx1) {
      foot = [fx0, fy0, fx1, fy1]; fade = new Uint8Array(e.W * e.H).fill(255);
      for (let iy = 0; iy < e.H; iy++) for (let ix = 0; ix < e.W; ix++) {
        const i = iy * e.W + ix;
        if (!e.ground[i]) continue;
        const g = e.unproject(ix + .5, iy + .5);
        const d = cl(Math.hypot(Math.max(fx0 - g.x, 0, g.x - fx1), Math.max(fy0 - g.y, 0, g.y - fy1)) / SHADOW.reach, 0, 1);
        fade[i] = Math.round(255 * mix(1, SHADOW.far, d * d * (3 - 2 * d)));
      }
    }
  }
  // the horizon: the row of the picture where the ground ends and the sky begins (day.js placeSky), just behind the
  // building's own ground: the back corner of its platform (day.js PLATE.margin), or of the ground it is drawn on. It
  // comes from the building, not from its shadow, so it stays where it is as the sun moves; the shadow is cut there.
  let horizon = 0;
  if (foot) {
    const m = GROUND_MARGIN, [fx0, fy0, fx1, fy1] = foot;
    horizon = Math.floor(Math.min(...[[fx0 - m, fy0 - m], [fx1 + m, fy0 - m], [fx0 - m, fy1 + m], [fx1 + m, fy1 + m]].map(([x, y]) => e.project(x, y, 0).sy))) - 2;
  } else if (!pure) { const k = e.ground.indexOf(1); horizon = k < 0 ? 0 : Math.floor(k / e.W) - 1; }
  // crop around the building itself (not its shadow), centred on it, so it stays in the middle at any hour
  let x0 = e.W, y0 = e.H, x1 = 0, y1 = 0;
  for (let iy = 0; iy < e.H; iy++) for (let ix = 0; ix < e.W; ix++) {
    const i = iy * e.W + ix, p = e.bakedPix[i];
    if (!(p >>> 24)) continue;
    if (bare && e.ground[i] && e.bakedZ[i] === e.groundZ[i]) continue; // ground or shadow
    if (ix < x0) x0 = ix; if (ix > x1) x1 = ix; if (iy < y0) y0 = iy; if (iy > y1) y1 = iy;
  }
  const mx = 14, half = Math.max((x1 - x0) / 2 + mx, 40), cxm = (x0 + x1) / 2;
  x0 = Math.max(0, Math.round(cxm - half)); x1 = Math.min(e.W - 1, Math.round(cxm + half));
  y0 = Math.max(0, y0 - 12); y1 = Math.min(e.H - 1, y1 + 18);
  // the picture then grows to take in the whole shadow. The building's box above still decides the size and the
  // centre on screen; the extra edges (pad: top, right, bottom, left) are allowed to spill over the page.
  let sx0 = x0, sy0 = y0, sx1 = x1, sy1 = y1;
  if (bare && !pure) {
    for (let iy = 0; iy < e.H; iy++) for (let ix = 0; ix < e.W; ix++) {
      const i = iy * e.W + ix, p = e.bakedPix[i];
      if (!e.ground[i] || e.bakedZ[i] !== e.groundZ[i] || p === MARK || !(p >>> 24)) continue; // only shaded ground
      if (ix < sx0) sx0 = ix; if (ix > sx1) sx1 = ix; if (iy < sy0) sy0 = iy; if (iy > sy1) sy1 = iy;
    }
    sx0 = Math.max(0, sx0 - 2); sy0 = Math.max(0, sy0 - 2); sx1 = Math.min(e.W - 1, sx1 + 2); sy1 = Math.min(e.H - 1, sy1 + 2);
  }
  const pad = [y0 - sy0, sx1 - x1, sy1 - y1, x0 - sx0];
  const view = document.createElement('canvas'); view.width = sx1 - sx0 + 1; view.height = sy1 - sy0 + 1;
  const w = { key, scene, sc, e, canvas, view, crop: [sx0, sy0, view.width, view.height], pad, opts, em: Int32Array.from(lit), flood: Int32Array.from(flood), rim: Int32Array.from(rim), movers, MARK, bare, pure, foot, fade, horizon };
  if (!keep) return w;
  worlds.set(key, w);
  while (worlds.size > 6) worlds.delete(worlds.keys().next().value);
  return w;
}
// bare scenes: shadows on the ground are drawn as round blobs with a dithered rim, which reads as a ragged cut-out
// once the ground is invisible. Two passes of a 3×3 majority vote give the shadow one clean edge.
function cleanShadow(e, MARK) {
  const { W, H, pix, zb, groundZ, ground } = e, open = i => ground[i] && zb[i] === groundZ[i];
  for (let pass = 0; pass < 2; pass++) {
    const snap = pix.slice();
    for (let iy = 1; iy < H - 1; iy++) for (let ix = 1; ix < W - 1; ix++) {
      const i = iy * W + ix;
      if (!open(i)) continue;
      let dark = 0, sum = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const j = i + dy * W + dx;
        if (!open(j)) { dark++; continue; } // the building's foot counts as shade, so the shadow meets it
        if (snap[j] !== MARK) { dark++; sum = snap[j]; }
      }
      if (snap[i] === MARK && dark >= 6 && sum) pix[i] = sum;
      else if (snap[i] !== MARK && dark <= 3) pix[i] = MARK;
    }
  }
}
const MOON = [184, 192, 226]; // the light outline after dark
function drawWorld(w, t) {
  const e = w.e, pix = e.pix;
  pix.set(e.bakedPix); e.zb.set(e.bakedZ);
  e.pendingShadows.length = 0;
  const wt = e.STILL ? 0 : Math.floor(t * 8) / 8;
  if (w.sc.animate && !w.pure) w.sc.animate(e, t, w.opts);
  for (const fn of w.movers) fn(e, wt);
  e.drawLeaves(wt); e.drawTufts(wt);
  e.flushShadows(); e.applyShadows(e.bakedZ); e.shadeEdges();
  // bare scenes: the ground is invisible; only its shadows stay, as soft translucent violet
  if (w.bare) {
    for (let i = 0; i < pix.length; i++) {
      if (!e.ground[i] || e.zb[i] !== e.groundZ[i]) continue;
      const p = pix[i];
      if (p === w.MARK || i < w.horizon * e.W) { pix[i] = 0; continue; }
      const a = Math.round(cl((255 - (p & 255)) / 255 * .62, 0, .5) * (w.fade ? w.fade[i] : 255));
      pix[i] = ((a << 24) | (62 << 16) | (30 << 8) | 34) >>> 0;
    }
  }
  const L = LIGHT;
  if (L.kr !== 1 || L.kg !== 1 || L.kb !== 1) {
    const s = L.sat;
    for (let i = 0; i < pix.length; i++) {
      const p = pix[i], a = p >>> 24;
      if (!a) continue;
      const r = (p & 255) * L.kr, g = (p >> 8 & 255) * L.kg, b = (p >> 16 & 255) * L.kb, m = (r + g + b) / 3;
      pix[i] = ((a << 24) | (cl(m + (b - m) * s, 0, 255) << 16) | (cl(m + (g - m) * s, 0, 255) << 8) | cl(m + (r - m) * s, 0, 255)) >>> 0;
    }
  }
  if (L.rim > 0) {
    for (const i of w.rim) {
      if (e.zb[i] !== e.bakedZ[i]) continue; // something moving is in front
      const p = pix[i];
      pix[i] = e.rgb(mix(p & 255, MOON[0], L.rim), mix(p >> 8 & 255, MOON[1], L.rim), mix(p >> 16 & 255, MOON[2], L.rim));
    }
  }
  if (L.lit > 0) {
    // floodlit walls (monuments, a shrine gate): at night they keep most of their daytime colour, a little warmer
    const f = L.lit * .6, fr = mix(1, 1.06 / L.kr, f), fg = mix(1, .98 / L.kg, f), fb = mix(1, .84 / L.kb, f);
    for (const i of w.flood) {
      if (e.zb[i] !== e.bakedZ[i]) continue; // something moving is in front
      const p = pix[i];
      pix[i] = e.rgb((p & 255) * fr, (p >> 8 & 255) * fg, (p >> 16 & 255) * fb);
    }
    for (const i of w.em) {
      if (e.zb[i] !== e.bakedZ[i]) continue;
      const p = e.bakedPix[i], a = e.hash(i % e.W, i / e.W | 0) > .5;
      pix[i] = e.rgb(mix((p & 255) * L.kr, a ? 255 : 246, L.lit), mix((p >> 8 & 255) * L.kg, a ? 210 : 186, L.lit), mix((p >> 16 & 255) * L.kb, a ? 140 : 104, L.lit));
    }
  }
  e.ctx.putImageData(e.image, 0, 0);
  const [cx0, cy0, cw, ch] = w.crop, g = w.view.getContext('2d');
  g.clearRect(0, 0, cw, ch); g.drawImage(w.canvas, cx0, cy0, cw, ch, 0, 0, cw, ch);
}
