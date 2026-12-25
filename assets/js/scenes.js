/* The buildings: the sun's light, every model (SCENES), and their drawings (drawingOf).
   Shared by the home page (assets/js/day.js), the share cards (scripts/og/card.html) and the sheet (scripts/sheet/).
   Needs assets/js/sky.js and assets/js/iso-svg.js, loaded first. */
'use strict';
// rest days: weekends and these fixed-date public holidays are "home", other days "the office" (README 2.4).
// Only the fixed dates: on the homepage, check-ins cover the rest (lunar holidays, days off, make-up workdays).
const HOLIDAYS = { '01-01': "New Year's Day", '02-28': 'Peace Memorial Day', '04-04': "Children's Day", '05-01': 'Labor Day',
  '09-28': "Teachers' Day", '10-10': 'National Day', '10-25': 'Retrocession Day', '12-25': 'Constitution Day' };
/* ================= sun & light =================
   The sun and the page colour come from assets/js/sky.js (the notes use them too); the buildings take their own colours
   from it in CSS (sky.js --dusk --lit --sun, iso.css). Here: how far a point one unit high throws its shadow along the
   ground, sx to the east (+x), sy to the south (+y). */
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
function lightFor(ms) {
  const { alt, az } = siteSky.sunAt(ms);
  // long in the morning and the evening, short at noon; as the sun sets it stays as long as it was, and fades (--sun)
  const len = cl(.6 / Math.tan(Math.max(alt, 4) * Math.PI / 180), .35, 1.1);
  return { alt, az, sx: -Math.sin(az) * len, sy: Math.cos(az) * len };
}
let LIGHT = lightFor(Date.now());

/* ================= the models =================
   One entry for a building: seed (its leaves and its chance windows), build(m, o). m is an Iso.Model (iso-svg.js): one
   unit is about a storey's half; +x to the right and down the page, +y to the left and down, z up. We see the +y side
   (on the left, in the light), the +x side (on the right, in the shade) and the roofs. How to add one: README 3.6. */
// flags: a band for each stripe from the top, and the canton (mark)
const US = { bands: ['#b8474a', '#f3efe6', '#b8474a', '#f3efe6', '#b8474a'], mark: '#3f5684' };
const row = (a, b, n) => Array.from({ length: n }, (_, k) => n < 2 ? (a + b) / 2 : a + (b - a) * k / (n - 1));
// marks on a wall, in the faintest pen. Upright boards; rough stones in uneven courses (skip(h, z): none there); set pebbles
const planks = (m, side, c, a, b, z0, z1, gap = .17) => { for (const h of row(a + gap, b - gap, Math.max(1, Math.round((b - a) / gap) - 1))) m.draw(side, c, [[h, z0], [h, z1]], 3); };
const rubble = (m, side, c, a, b, z0, z1, skip) => { const n = Math.round((z1 - z0) / .3), line = (p, q) => { if (!skip || !skip((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)) m.draw(side, c, [p, q], 3); }; for (let k = 0; k < n; k++) { const z = z0 + (z1 - z0) * k / n, t = (z1 - z0) / n; let h = a; while (h < b - .06) { const e = Math.min(b, h + .24 + m.rnd() * .34); if (e < b - .1) line([e, z], [e + (m.rnd() - .5) * .08, z + t]); if (k) line([h, z + (m.rnd() - .5) * .07], [e, z + (m.rnd() - .5) * .07]); h = e; } } };
const pebbles = (m, side, c, a, b, z0, z1) => { for (let k = Math.round((b - a) * (z1 - z0) * 14); k--;) { const h = a + .08 + (b - a - .16) * m.rnd(), z = z0 + .06 + (z1 - z0 - .12) * m.rnd(); m.draw(side, c, [[h - .035, z], [h + .035, z + .01]], 2); } };
// a wall of large fitted stones on any flat face, each its own tone: Q its corners (foot left, foot right, top right, top left), n courses
const ashlar = (m, Q, n, tones, wide = 1.5) => {
  const at = (h, v) => Q[0].map((_, k) => (Q[0][k] * (1 - h) + Q[1][k] * h) * (1 - v) + (Q[3][k] * (1 - h) + Q[2][k] * h) * v), L = Math.hypot(...Q[1].map((v, k) => v - Q[0][k])), H = Math.hypot(...Q[3].map((v, k) => v - Q[0][k])), g = H / n * wide / L;
  // the joints between the courses go up and down
  const waves = Array.from({ length: n + 1 }, (_, k) => k && k < n ? [m.rnd() * 6, m.rnd() * 6] : null), joint = (k, h) => (k + (waves[k] ? .16 * Math.sin(h * L * 2.1 + waves[k][0]) + .12 * Math.sin(h * L * 5.3 + waves[k][1]) : 0)) / n;
  for (let k = 0; k < n; k++) { let h = 0, lean = 0; while (h < 1) { let e = h + g * (.5 + m.rnd()); if (e > 1 - g * .45) e = 1; const t = e === 1 ? 0 : (m.rnd() - .5) * g * .5, a = Math.max(0, h + lean), b = Math.min(1, e + t); m.face([at(h, joint(k, h)), at(e, joint(k, e)), at(b, joint(k + 1, b)), at(a, joint(k + 1, a))], tones[Math.floor(m.rnd() * tones.length)], { both: true, w: 3, bias: .004 }); h = e; lean = t; } }
};
// a garden pine: a bent trunk, its needles in flat layers like clouds; h high, lean: which way its trunk bends
const cloudPine = (m, x, y, z, h, o = {}) => { const mat = o.mat || '#6f9069', q = o.lean || 1, P = [[0, 0], [.13 * q, .3], [-.02 * q, .58], [.08 * q, .86]].map(p => [x + p[0] * h, y, z + p[1] * h]); for (let i = 0; i < 3; i++) m.beam(P[i], P[i + 1], h * (.055 - .012 * i), o.bark || '#7d6251', { w: 2 }); for (const [a, b, r] of [[-.27, .48, .25], [.34, .55, .23], [-.16, .72, .22], [.2, .8, .2], [.06, .97, .18]]) m.bush(x + a * q * h * .8, y - a * q * h * .3, z + b * h, r * h, .1 * h, { mat, near: r * h * .6, leaf: Math.max(.06, h * .045) }); m.casts.push([Iso.ring(x, y, h * .38, 10), z + h * .45, z + h]); };
// a room lit from inside: its colours turn warm after dark, not to slate like the outside. deep: how dark its right face is
const warm = (() => {
  const px = h => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16)), to = c => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
  const mixed = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t), kept = {};
  return (hex, deep = .17) => {
    const id = hex + deep; if (kept[id]) return kept[id];
    const l = px(hex), t = mixed(l, [252, 247, 236], .3), r = mixed(l, [58, 50, 50], deep), lamp = [232, 160, 92], night = c => to(mixed(c.map(v => v * .8), lamp, .3));
    return (kept[id] = { l: hex, t: to(t), r: to(r), nl: night(l), nt: night(t), nr: night(r.map(v => v * .92)) });
  };
})();
// a narrow tiled roof on the wall that looks to +y, over a shop front: it leaves the wall at z and falls to z - drop, `out` past it
const pent = (m, x0, x1, y, z, out, drop, mat, gap = .2) => { m.extrude('x', [[y, z], [y + out, z - drop], [y + out, z - drop - .09], [y, z - .16]], x0, x1, mat); for (const x of row(x0 + gap, x1 - gap, Math.max(2, Math.round((x1 - x0) / gap) - 1))) m.path([[x, y, z + .005], [x, y + out, z - drop + .005]], 3); return m; };
/* A shrine's two-storey gate with one roof (romon), its front to +y: posts and beams of `mat` on a stone foot at z, a balcony at L, white walls
   above it, a hipped and gabled roof whose eaves start at E. n: its posts along the front */
const romon = (m, x0, x1, y0, y1, z, L, E, rise, o) => {
  const V = o.mat, PL = '#f3ecdf', n = o.n || 4, xs = row(x0, x1, n), wide = (y, a, b, t = .06) => m.isoBox(x0 - t, y - t, a, x1 + t, y + t, b, V, { w: 2, cast: false }), deep = (x, a, b, t = .05) => m.isoBox(x - t, y0, a, x + t, y1, b, V, { w: 2, cast: false });
  m.isoBox(x0 - .35, y0 - .3, z, x1 + .35, y1 + .35, z + .22, '#c9c4b8'); const f = z + .22; m.steps('y', y1 + .35, xs[1] - .15, xs[n - 2] + .15, z, 2, .11, .4, '#c9c4b8');
  for (let i = 0; i + 1 < n; i++) { const door = i && i + 2 < n || n < 4, a = xs[i], b = xs[i + 1]; m.isoBox(a, y0, f, b, y0 + .06, z + L, PL, { w: 2 }); if (door) { m.rect('y', y0 + .06, a + .1, f, b - .1, z + L - .4, warm('#d8c7a6'), { w: 1 }); m.light('y', y0 + .061, [[a + .1, f], [b - .1, f], [b - .1, z + L - .4], [a + .1, z + L - .4]], .2, { soft: .6 }); } else m.lattice('y', y0 + .06, a + .12, f + .3, b - .12, z + L - .45, 6, { back: '#4f8a6e', lit: false }); }
  m.rect('x', x1, y0, f, y1, z + L, PL, { w: 1 }); m.columns(xs.flatMap(x => [[x, y1], [x, y0]]), .085, f, z + L, V, { cap: 0 }); m.columns([[x1, (y0 + y1) / 2]], .085, f, z + L, V, { cap: 0 }); wide(y1, z + L - .3, z + L - .18); wide(y1, z + L - .1, z + L); deep(x1, z + L - .3, z + L - .18); deep(x1, z + L - .1, z + L); deep(x1, f + .5, f + .6, .03);
  const T = z + L + .12, e = .3; m.isoBox(x0 - e + .12, y0 - e + .12, z + L, x1 + e - .12, y1 + e - .12, z + L + .06, V, { w: 2 }); m.isoBox(x0 - e, y0 - e, z + L + .06, x1 + e, y1 + e, T, { top: '#c98f6a', left: V }, { w: 2 }); m.rail([[x0 - e + .05, y1 + e - .05, T], [x1 + e - .05, y1 + e - .05, T], [x1 + e - .05, y0 - e + .05, T]], .24, { gap: .3, mid: true }); for (const p of [[x0 - e + .05, y1 + e - .05], [x1 + e - .05, y1 + e - .05]]) m.ball(...p, T + .28, .045, '#d9ab4a');
  const i = .1; m.isoBox(x0 + i, y0 + i, T, x1 - i, y1 - i, z + E, PL); for (const [s, c, a, b, k] of [['y', y1 - i, x0 + i, x1 - i, n], ['x', x1 - i, y0 + i, y1 - i, 3]]) { const q = row(a, b, k); for (const h of q) m.isoBox(...(s === 'y' ? [h - .05, c, T, h + .05, c + .05, z + E] : [c, h - .05, T, c + .05, h + .05, z + E]), V, { w: 2, cast: false }); for (let j = 0; j + 1 < k; j++) m.lattice(s, c, q[j] + .12, T + .12, q[j + 1] - .12, T + .62, 5, { back: '#4f8a6e', late: .3, soft: .5, lit: o.lit }); m.isoBox(...(s === 'y' ? [a, c, T + .72, b, c + .07, T + .82] : [c, a, T + .72, c + .07, b, T + .82]), V, { w: 2, cast: false }); }
  m.hipRoof(x0 + i, y0 + i, x1 - i, y1 - i, z + E, rise, 'x', o.roof, { over: .55, hip: .55, sag: .45, curl: .22, gap: .36, wall: V, cap: .16, horn: .12, eave: .15, rim: o.rim, set: .14 });
  m.glow([(x0 + x1) / 2, y1 + .1, z + L * .55], 1.5, .6, { core: false }); m.glow([(x0 + x1) / 2, y1 + .3, T + .4], 1.4, .38, { core: false });
};
// someone in a white robe who kneels, a black hat with aoi leaves on the head; s: how high
const kneeler = (m, x, y, z, s, robe = '#f7f4ec') => { m.loft(x, y, Iso.ring(0, 0, .46 * s, 14, .4 * s), [[z, 1], [z + .12 * s, 1.02], [z + .4 * s, .78], [z + .6 * s, .5]], robe, { smooth: true, w: 2 }); m.ball(x, y, z + .7 * s, .14 * s, '#eed8c4'); m.cyl(x, y, .11 * s, z + .79 * s, z + .95 * s, '#2f2b2b', { n: 10, w: 2 }); m.ball(x + .08 * s, y + .06 * s, z + .84 * s, .07 * s, '#7fa650'); };
// The Fubon mark: "F" and "B" in two strokes, 43 wide and 45 high, y down. Traced from the logo on fubon.com, with its colours.
const FUBON = [
  ['#008fc7', [[14.6, .1], [12.6, .1], [9.1, .6], [7.4, 1.1], [5.8, 1.9], [4.3, 2.9], [3, 4.1], [1.1, 7], [.6, 8.5], [.2, 12], [.2, 44.8], [21.2, 44.8], [21.2, 32.7], [27.9, 32.7], [27.9, 25.9], [14.5, 25.9], [14.5, 38.1], [6.9, 38.1], [7, 11.1], [7.4, 9.8], [8.5, 8.4], [10.3, 7.3], [14.6, 6.8]]],
  ['#009e9c', [[32.5, 22.2], [34.9, 24.6], [35.6, 25.7], [36.1, 27], [36.4, 28.4], [36.5, 30.2], [36.2, 32.4], [35.2, 34.4], [33.9, 36], [32.1, 37.2], [30, 38], [27.7, 38.3], [27.7, 44.8], [31.7, 44.3], [35.3, 43], [38.5, 40.9], [41, 38.1], [42.6, 34.7], [43.2, 30.8], [42.9, 27.9], [42, 25], [41.3, 23.6], [40.4, 22.2], [41.5, 20.5], [41.8, 18.3], [41.8, .1], [21.1, .1], [21.1, 12.3], [14.5, 12.3], [14.5, 19.1], [27.9, 19.1], [27.9, 7], [35.3, 7], [35.3, 18.2], [35.1, 19.1], [34.6, 20.1], [33.8, 21.2]]],
];

const SCENES = {
  /* The office: the Fubon building at 177 Liaoning Street, Taipei. A slim blue glass tower: a middle bay of upright glass
     between two dark recesses, a metal sunshade on every floor either side of it and round the corner, louvres and the
     Fubon mark at the top. It stands on a wide podium: a glass ground floor set back, a long glass band, a perforated
     metal panel, and a roof garden (a wood deck, round planters, blue umbrellas, a lawn, solar panels). In front, the
     curved white roof over the MRT stairs. */
  studio: {
    seed: 11,
    build(m, o) {
      const X0 = -2.6, X1 = 2.6, Y0 = -3, Y1 = -.2, TOP = 15.4, P = 3, PX0 = -5, PX1 = 5.4, PY0 = -3.4, PY1 = 3, MET = '#cfd0cb', FIN = '#dddeda', GL = '#7391a8', DARK = '#46525e', FL = 15;
      m.slab(PX0 - .8, PY0 - .8, PX1 + .8, PY1 + 2.3); m.grid(PX0 - .8, PY0 - .8, PX1 + .8, PY1 + 2.3, 0, 1.2);
      // the podium: the ground floor set back under it, the glass band, the perforated panel, a pale rim
      const B = 1.25, IN = .32;
      m.isoBox(PX0 + IN, PY0 + IN, 0, PX1 - IN, PY1 - IN, B, DARK, { cast: false });
      m.windowBand('y', PY1 - IN, PX0 + .5, 0, PX1 - .5, B, { n: 13, deep: 0, late: 0 }); m.windowBand('x', PX1 - IN, PY0 + .5, 0, PY1 - .5, B, { n: 7, deep: 0, late: 0 });
      m.rect('y', PY1 - IN, -1.2, .3, -.75, .72, '#3aa5a3', { w: 2 });
      m.isoBox(PX0, PY0, B, PX1, PY1, P, MET);
      m.curtain('y', PY1, PX0 + .12, B + .14, 2.2, P - .24, { floors: 1, n: 20, lit: .85, run: 6, w: 2, shine: false });
      for (let k = 0; k < 6; k++) { const z = B + .24 + k * .255, h = k % 2 * .14; for (let x = 2.42 + h; x < PX1 - .15; x += .28) m.draw('y', PY1, [[x, z], [x + .1, z]], 3); for (let y = PY0 + .15 + h; y < PY1 - .15; y += .28) m.draw('x', PX1, [[y, z], [y + .1, z]], 3); }
      m.draw('y', PY1, [[PX0, P - .16], [PX1, P - .16]], 2); m.draw('x', PX1, [[PY0, P - .16], [PY1, P - .16]], 2);
      // the tower
      const T = TOP - 1.7, dz = (T - P) / FL; m.isoBox(X0, Y0, P, X1, Y1, TOP, GL);
      m.curtain('y', Y1, -1.55, P, 1.55, T, { floors: FL, n: 9, glass: GL, lit: .74, run: 5, wf: 0 });
      m.curtain('y', Y1, X0, P, -1.75, T, { floors: FL, n: 1, glass: GL, lit: .7, wf: 3, shine: false }); m.curtain('y', Y1, 1.75, P, X1, T, { floors: FL, n: 1, glass: GL, lit: .7, wf: 3, shine: false });
      m.curtain('x', X1, Y0, P, Y1, T, { floors: FL, n: 4, glass: GL, lit: .72, run: 3, wf: 3, wn: 3, shine: false });
      for (const x of [-1.75, 1.55]) m.rect('y', Y1, x, P, x + .2, T, DARK, { w: 2 }); m.rect('x', X1, -1.7, P, -1.5, T, DARK);
      // the sunshades: one at the foot of each floor, going round the corner
      const E = .17; for (let k = 1; k <= FL; k++) { const z = P + k * dz - .06; m.isoBox(X0, Y1, z, -1.75, Y1 + E, z + .12, FIN, { w: 2, cast: false }); m.prism([[1.75, Y1], [1.75, Y1 + E], [X1 + E, Y1 + E], [X1 + E, Y0], [X1, Y0], [X1, Y1]], z, z + .12, FIN, { w: 2, cast: false }); }
      m.rect('y', Y1, X0, T + .06, X1, TOP, MET, { w: 2 }); m.rect('x', X1, Y0, T + .06, Y1, TOP, MET, { w: 2 });
      // the mark at their left end; it keeps its colours at night
      const K = 1.3 / 45, LX = X0 + .24, LZ = TOP - .2;
      for (const z of row(T + .24, TOP - .16, 7)) { m.draw('y', Y1, [[LX + 43 * K + .2, z], [X1, z]], 3); m.draw('x', X1, [[Y0, z], [Y1, z]], 3); }
      for (const [col, pts] of FUBON) m.patch('y', Y1, pts.map(([x, y]) => [LX + x * K, LZ - y * K]), Iso.flat(col, col), { w: 4 });
      m.parapetTop(X0, Y0, X1, Y1, TOP, .14, MET); m.isoBox(-1.2, -2.4, TOP, 1.2, -1, TOP + .4, MET, { w: 2 }); m.beacon(0, -1.7, TOP + .7);
      // the roof garden: a deck with trees in round planters, umbrellas; the raised block with its lawn and solar panels
      m.onto(PX0, PY0, PX1, PY1, P); m.parapetTop(PX0, PY0, PX1, PY1, P, .14, FIN, { drop: .08 });
      m.rect('z', P, PX0 + .3, .1, 1.2, PY1 - .3, 'wood', { w: 2 }); for (const x of row(PX0 + .7, .8, 12)) m.draw('z', P, [[x, .1], [x, PY1 - .3]], 3);
      const G = P + .6, BX = PX1 - .3, BY = PY1 - .3; m.prism([[1.5, .1], [2.95, .1], [2.95, -1.8], [BX, -1.8], [BX, BY], [1.5, BY]], P, G, 'white');
      m.rect('z', G, 1.65, .25, 3.62, BY - .15, 'grass'); m.rect('z', G, 3.1, -1.65, 3.62, .25, 'grass'); m.draw('z', G, [[1.65, .25], [3.1, .25], [3.1, -1.65], [3.62, -1.65], [3.62, BY - .15], [1.65, BY - .15]], 2, true);
      for (const x of [3.8, 4.24, 4.68]) { m.rect('z', G, x, -1.6, x + .36, BY - .2, '#5b7193', { w: 2 }); for (const y of row(-.9, BY - .9, 5)) m.draw('z', G, [[x, y], [x + .36, y]], 3); }
      for (const [x, y] of [[-4.2, 2.1], [-2.8, .9], [-1.4, 2.2], [-.2, 1]]) { m.cyl(x, y, .42, P, P + .24, 'white', { w: 2 }); m.patch('z', P + .24, Iso.ring(x, y, .32, 20), 'leaf'); m.tree(x, y, P + .22, 1.5, .52); }
      for (const [x, y] of [[-3.6, .45], [.55, .5], [.6, 2]]) { m.beam([x, y, P], [x, y, P + .8], .05, 'iron'); m.loft(x, y, Iso.ring(0, 0, .52, 8), [[P + .72, 1], [P + 1, 0]], '#4f83bd', { w: 2 }); }
      // the roof over the MRT stairs
      const MX = PX0 - .25, MW = 1.95, MY = PY1 + .55, arch = Array.from({ length: 13 }, (_, k) => [MX + MW * k / 12, .66 + .34 * Math.sin(Math.PI * k / 12)]);
      m.isoBox(MX + .15, MY + .15, 0, MX + MW - .15, MY + .95, .66, 'glass', { w: 2 }); m.windowBand('y', MY + .95, MX + .2, .06, MX + MW - .2, .6, { n: 3, deep: 0, late: 0 }); m.extrude('y', arch, MY, MY + 1.12, 'white', { smooth: true });
      for (const x of [-3.3, 0, 3.3]) m.pool(x, PY1 + .5, 1.6, .4); m.pool(PX1 + .4, 0, 1.4, .3);
      m.walker([[-2.6, PY1 + 1.3], [PX1 + .4, PY1 + 1.3]], { s: .8, secs: 26 }); m.walker([[PX1 + .45, PY1 + 1.8], [PX1 + .45, PY0]], { s: .8, secs: 24, from: .4, coat: '#5f7a8c' }); m.walker([[4.6, PY1 + 1.85], [-3, PY1 + 1.85]], { s: .8, secs: 31, from: .6, coat: '#c08a5a' });
      if (o.shiba) m.animal('shiba', [[-1, PY1 + 1.75], [5.4, PY1 + 1.75]], { s: .7 });
      m.birds(0, 0, 13, 4);
    },
  },

  /* Home: a two-storey aluminium box, cut open on the two sides the page looks from, so the rooms show. Inside: a book
     wall the full height of the tall room (one coloured book per note), a loft with a reading corner, a long table that
     is both desk and dining table, the kitchen, a sofa. Steel glazing bars over the tall room. Outside: a paved
     Minsheng-style sidewalk with street trees. A shiba and a cat live here. */
  home: {
    seed: 21,
    build(m, o) {
      const X0 = -2, X1 = 2, Y0 = -3.6, Y1 = 3.2, IX = -1.8, IY = -3.4, TOP = 4.75, LY = -.6, F = .3, LF = 2.7, SH = -1.44, ALU = '#c9cbca';
      const OAK = warm('#c9a27c'), WALL = warm('#efe8da'), DARK = warm('#6a6764'), PALE = warm('#efece4'), CORAL = warm('#cf8069'), SAGE = warm('#93a388'), MUST = warm('#d3a659');
      const at = { w: 2, cast: false };
      m.slab(X0 - .9, Y0 - 1, X1 + 1.7, Y1 + 1.5, { mat: 'paving' }); m.grid(X0 - .9, Y0 - 1, X1 + 1.7, Y1 + 1.5, 0, .72);
      m.isoBox(X0 - .1, Y0 - .1, 0, X1 + .1, Y1 + .1, F, 'concrete');
      // the two back walls: their inside faces, and the ends that were cut
      m.isoBox(X0, Y0, F, IX, Y1, TOP, { top: ALU, left: ALU, right: WALL }); m.isoBox(IX, Y0, F, X1, IY, TOP, { top: ALU, left: WALL, right: ALU });
      m.rect('z', F, IX, IY, X1, Y1, OAK, { w: 2 }); for (const x of row(-1.1, 1.6, 5)) m.draw('z', F, [[x, IY], [x, Y1]], 3);
      // the kitchen along the back wall, under the loft
      m.isoBox(-1.2, IY, F, X1 - .05, IY + .62, 1.15, PALE, at); for (const x of [-.4, .4, 1.2]) m.draw('y', IY + .62, [[x, F], [x, 1.15]]);
      m.isoBox(-1.22, IY, 1.15, X1 - .03, IY + .66, 1.22, DARK, at);
      m.cyl(.9, IY + .32, .17, 1.22, 1.44, DARK, { n: 16, ...at }); m.steam(.9, IY + .32, 1.55, .8);
      m.isoBox(-1.1, IY, 1.9, 1.8, IY + .26, 1.96, OAK, at); for (const [x, c] of [[-.9, CORAL], [-.5, SAGE], [-.1, PALE], [.4, MUST], [.9, SAGE], [1.4, CORAL]]) m.isoBox(x, IY + .04, 1.96, x + .16, IY + .2, 2.2, c, at);
      // the book wall: shelves floor to roof. Each note is a coloured book, from the top left; the rest are paper-coloured
      const rows = 9, cols = 9, z0 = F, z1 = TOP - .06, rh = (z1 - z0) / rows, y0 = IY, cw = (Y1 - .06 - y0) / cols, notes = (o.notes || []).length, BOOKS = ['#d0604a', '#dfae52', '#4f8c91', '#5a71a8', '#8fae6c', '#b8739c'].map(c => warm(c)), GREY = ['#d9d1c0', '#c6bda9', '#e6dfd0', '#b9b2a3'].map(c => warm(c));
      m.isoBox(IX, IY, F, SH, Y1 - .06, z1, OAK, { cast: false });
      let j = 0;
      for (let r = rows - 1; r >= 0; r--) for (let c = cols - 1; c >= 0; c--) {
        const a = y0 + c * cw + .035, b = y0 + (c + 1) * cw - .035, z = z0 + r * rh + .03, H = rh - .06;
        m.rect('x', SH, a, z, b, z + H, warm('#a98463'));
        m.draw('x', SH, [[a, z], [b, z], [b, z + H], [a, z + H]], 2, true);
        const odd = m.rnd(); let y = b - .015;
        if (!(r === rows - 1 && c === cols - 1) && odd < .16) { m.rect('x', SH, a + cw * .3, z, a + cw * .62, z + H * .62, odd < .08 ? SAGE : PALE, { w: 2 }); continue; } // a vase, a box
        while (y - .085 > a) {
          const note = j < notes, w = .075 + m.rnd() * .04, h = H * (note ? .92 : .62 + m.rnd() * .24);
          m.rect('x', SH, y - w, z, y, z + h, note ? BOOKS[j % 6] : GREY[Math.floor(m.rnd() * 4)], { w: 3 });
          if (note) j++; y -= w; if (!note && m.rnd() < .12) y -= .12;
        }
      }
      // the loft: its slab, a rail, a reading corner with a lamp
      m.isoBox(SH, IY, LF - .2, X1, LY, LF, { top: OAK, left: ALU, right: ALU }, { cast: false });
      m.isoBox(-.95, -2.7, LF, -.1, -1.8, LF + .34, MUST, at); m.isoBox(-.95, -2.95, LF, -.1, -2.7, LF + .72, MUST, at);
      m.isoBox(.3, -2.5, LF, .75, -2.05, LF + .34, OAK, at); m.isoBox(.36, -2.44, LF + .34, .7, -2.12, LF + .42, CORAL, at); m.isoBox(.38, -2.42, LF + .42, .68, -2.14, LF + .48, SAGE, at);
      m.beam([1.3, -3.1, LF], [1.3, -3.1, LF + 1.2], .04, 'iron'); m.isoBox(1.12, -3.28, LF + 1.2, 1.48, -2.92, LF + 1.5, warm('#f0d9a8'), at); m.glow([1.3, -3.1, LF + 1.3], 1.3, .7);
      m.tree(1.45, -1.05, LF, .95, .27, { kind: 'tall' });
      m.rail([[SH, LY, LF], [X1, LY, LF], [X1, IY, LF]], .62, { gap: .32, mid: true });
      // the ladder along the shelves up to the loft
      for (const x of [SH + .06, SH + .44]) m.beam([x, .42, F], [x, -.55, LF + .35], .05, 'iron'); for (const t of row(.1, .92, 8)) m.edge([SH + .06, .42 - .97 * t, F + (LF + .35 - F) * t], [SH + .44, .42 - .97 * t, F + (LF + .35 - F) * t], 2, null, .06);
      // the long table with two chairs, a laptop and a cup; lamps over it
      for (const [x, y] of [[-.85, -2.3], [1.3, -2.3], [-.85, -1.55], [1.3, -1.55]]) m.beam([x, y, F], [x, y, .98], .05, 'iron');
      m.isoBox(-.95, -2.4, .98, 1.4, -1.48, 1.05, OAK, at);
      m.isoBox(-.05, -2.06, 1.05, .4, -1.74, 1.08, PALE, at); m.isoBox(-.05, -2.1, 1.08, .4, -2.06, 1.36, DARK, at); m.isoBox(.85, -1.95, 1.05, .97, -1.83, 1.18, PALE, at);
      for (const x of [-.45, .55]) { m.isoBox(x, -1.32, .62, x + .38, -.96, .68, OAK, at); m.isoBox(x, -1, .68, x + .38, -.95, 1.12, OAK, at); for (const [a, b] of [[.03, -1.28], [.35, -1.28], [.03, -.98], [.35, -.98]]) m.beam([x + a, b, F], [x + a, b, .62], .03, 'iron'); }
      for (const x of [-.3, .8]) { m.edge([x, -1.95, LF - .2], [x, -1.95, 1.95], 2, null, .3); m.loft(x, -1.95, Iso.ring(0, 0, .2, 16), [[1.78, 1], [1.96, .35]], warm('#e7c98e'), { smooth: true, w: 2, cast: false }); m.glow([x, -1.95, 1.76], .9, .7, { core: false }); }
      // the living room: a rug, a sofa that faces the books, a low table, a lamp, a plant
      m.rect('z', F, -1.1, .3, 1.5, 2.95, warm('#e3d3b3'), { w: 2 }); m.draw('z', F, [[-1, .4], [1.4, .4], [1.4, 2.85], [-1, 2.85]], 3, true);
      m.isoBox(-.6, 1.05, F, .02, 2.05, .62, OAK, at); m.isoBox(-.45, 1.3, .62, -.15, 1.6, .68, CORAL, at);
      m.isoBox(.6, .5, F, 1.18, 2.7, .74, SAGE, at); m.isoBox(1.18, .5, F, 1.5, 2.7, 1.22, SAGE, at); m.isoBox(.6, .5, .74, 1.18, .72, .98, SAGE, at); m.isoBox(.6, 2.48, .74, 1.18, 2.7, .98, SAGE, at);
      m.isoBox(.75, 1.0, .74, 1.12, 1.28, 1.02, MUST, at);
      m.cat(1.36, 1.75, 1.22, .42);
      m.beam([1.72, .05, F], [1.72, .05, 1.95], .04, 'iron'); m.loft(1.72, .05, Iso.ring(0, 0, .22, 16), [[1.9, 1], [2.2, .6]], warm('#f0d9a8'), { smooth: true, w: 2, cast: false }); m.glow([1.72, .05, 2], 1.4, .8);
      m.cyl(-1.1, 2.86, .16, F, F + .34, warm('#c08263'), { n: 16, w: 2, cast: false }); m.bush(-1.1, 2.86, F + .82, .34, .5);
      // the roof over the loft; over the tall room only its frame and glazing bars
      m.isoBox(X0 - .06, Y0 - .06, TOP, X1 + .06, LY, TOP + .26, ALU);
      const R = (a, b, c, d) => m.isoBox(a, b, TOP, c, d, TOP + .26, ALU);
      R(X0 - .06, LY, X0 + .16, Y1 + .06); R(X0 + .16, Y1 - .16, X1 - .16, Y1 + .06); R(X1 - .16, LY, X1 + .06, Y1 + .06);
      for (const y of row(LY + .72, Y1 - .88, 4)) m.isoBox(X0 + .16, y, TOP + .16, X1 - .16, y + .05, TOP + .22, ALU, at);
      m.isoBox(X1 - .14, Y1 - .14, F, X1, Y1, TOP, ALU, { w: 2 }); m.isoBox(X1 - .1, LY - .1, F, X1, LY, LF - .2, ALU, { w: 2, cast: false });
      m.acUnit('x', X1 + .06, -3.3, TOP + .3, .01 + .001, {}); m.fans = [];
      m.rooftopTank(-.9, -2.4, TOP + .26, .42, .78, { leg: .3, pipe: false }); m.isoBox(.5, -2.7, TOP + .26, 1.4, -1.9, TOP + .62, 'white', { w: 2 });
      // the sidewalk: trees in their squares, a planted strip, a bicycle's worth of room for the shiba
      for (const [x, y] of [[-2.35, 4.15], [3.15, -4]]) { m.lot([x - .4, y - .4, x + .4, y + .4], 'grass'); m.tree(x, y, 0, 2.6, .78); }
      m.hedge(X0 - .75, -3.4, X0 - .25, 3, 0, .5); m.planter(2.25, -2.9, 2.6, -1.2, 0, .3);
      m.animal('shiba', [[-1.4, 3.95], [2.95, 3.95], [2.95, -2.9], [2.95, 3.95]], { s: .62, secs: 30, from: .12 });
      m.birds(0, -1, 6.6, 3, { span: 4 });
    },
  },

  /* Itsukushima: the great torii standing in the tide, the vermilion corridor and its cypress-bark roof behind it. */
  itsukushima: {
    seed: 4,
    build(m) {
      const V = '#cc6248', BARK = '#94705a', Y = 1.8;
      m.slab(-6.1, -6.2, 4.4, 4, { mat: 'water' });
      m.isoBox(-5.4, -5.2, 0, 3.2, -2.6, .45, 'wood'); for (const x of row(-4.8, 2.6, 12)) m.draw('y', -2.6, [[x, 0], [x, .45]]);
      m.isoBox(-5, -4.9, .45, 2.8, -3.3, 2.05, 'white'); for (const x of row(-4.4, 2.2, 7)) m.windowBand('y', -3.3, x - .3, .7, x + .3, 1.6, { n: 3, deep: .05, glass: '#8a7565', lit: .8 });
      for (const x of row(-5, 2.62, 8)) m.isoBox(x, -3, .45, x + .18, -2.82, 1.9, V, { w: 2 });
      m.isoBox(-5.1, -3.02, 1.86, 2.9, -2.8, 2.05, V, { w: 2 });
      for (const x of row(-4.45, 2.25, 7)) { m.isoBox(x - .1, -2.84, 1.3, x + .1, -2.66, 1.62, warm('#efe2c2'), { w: 2, cast: false }); m.glow([x, -2.7, 1.45], .7, .7); }
      m.isoBox(-5, -4.9, 2.05, 2.8, -2.8, 2.4, 'white', { w: 2 });
      m.gable(-5.2, -5.1, 3, -2.7, 2.4, 1.05, 'x', BARK, { over: .4, wall: 'white' }); m.isoBox(-5.7, -4, 3.42, 3.5, -3.8, 3.6, BARK, { w: 2 });
      // the torii: two great posts, each with a smaller one before and behind it, the double lintel curving up at its ends
      for (const x of [-.6, 3]) {
        for (const y of [Y - .9, Y + .9]) m.isoBox(x - .12, y - .12, 0, x + .12, y + .12, 1.9, V, { w: 2 });
        m.isoBox(x - .07, Y - .9, 1.4, x + .07, Y + .9, 1.58, V, { w: 2 }); m.cyl(x, Y, .23, 0, 3.55, V, { n: 24 });
      }
      m.isoBox(-1.35, Y - .1, 2.7, 3.75, Y + .1, 2.98, V); m.isoBox(1.05, Y - .08, 2.98, 1.35, Y + .1, 3.52, V, { w: 2 });
      const top = (z, h, e, up) => [[-1.7 - e, z + up], [-.8, z + .06], [1.2, z], [3.2, z + .06], [4.1 + e, z + up], [4.1 + e, z + up + h], [3.2, z + .06 + h], [1.2, z + h], [-.8, z + .06 + h], [-1.7 - e, z + up + h]];
      m.extrude('y', top(3.5, .3, 0, .16), Y - .26, Y + .26, V, { smooth: true }); m.extrude('y', top(3.8, .2, .2, .2), Y - .34, Y + .34, BARK, { smooth: true });
      m.ripples(-5.6, -1.6, 4.2, 3.8, 0, 18);
      m.animal('cat', [[-4.8, -2.7, .45], [2.4, -2.7, .45]], { s: .5, secs: 34 }); m.birds(0, 0, 5.4, 3);
    },
  },

  /* Naoshima: Ando's concrete, three walls and a long view of the Inland Sea. */
  naoshima: {
    seed: 6,
    build(m) {
      const CON = '#d3cec4';
      const ties = (...a) => m.formwork(...a);
      m.slab(-5.7, -5.4, 5.5, 2.6, { mat: 'grass' }); m.lot([-5.7, .2, 5.5, 1.7], 'paving');
      m.lot([[-5.7, -5.4], [.1, -5.4], [-2.4, -1.7], [-5.7, -1.7]], 'water'); m.ripples(-5.4, -5.1, -2.6, -2, 0, 7);
      m.isoBox(-5, -1.4, 0, .8, -.8, 2.6, CON); ties('y', -.8, -5, .8, 0, 2.6);
      m.isoBox(.8, -4.6, 0, 1.4, -.8, 2.6, CON); ties('x', 1.4, -4.6, -.8, 0, 2.6); m.draw('y', -.8, [[.8, 0], [.8, 2.6]], 3);
      m.isoBox(1.9, -4.4, 0, 5, -1.2, 3.3, CON); ties('y', -1.2, 1.9, 5, 0, 3.3, x => Math.abs(x - 3.2) < .3); ties('x', 5, -4.4, -1.2, 0, 3.3);
      m.windowBand('y', -1.2, 3, .1, 3.4, 3.05, { deep: .16, rows: 3, late: 0 }); m.windowBand('x', 5, -3.8, 2.3, -1.8, 2.75, { deep: .16, n: 3, late: .2 });
      m.parapetTop(1.9, -4.4, 5, -1.2, 3.3, .2, CON); m.onto(1.9, -4.4, 5, -1.2, 3.3);
      m.bench(-3.6, .9, -1.6, 1.25, 0, .4, 'concrete'); m.tree(-4.6, -.1, 0, 2.6, .75); m.tree(4.7, 2.1, 0, 1.6, .5); m.hedge(1.6, 1.95, 3.6, 2.4, 0, .4);
      m.pool(3.2, -.5, 1.1, .5);
      m.walker([[-5, 1.35], [5, 1.35]], { s: .85, secs: 30 }); m.birds(-1, -3, 4.8, 4);
    },
  },

  /* Grand Central Terminal: a Beaux-Arts front with three tall arched windows between paired columns; over the middle
     one the clock and the figures of Mercury, Hercules and Minerva. */
  grandcentral: {
    seed: 8,
    build(m) {
      const ST = '#ddd0b4', SD = '#cdbf9f', CU = '#9db7a6', F = 1.6;
      m.slab(-5.9, -4.4, 6.1, 4.2); m.lot([-5.9, 3, 6.1, 4.2], 'road'); m.draw('z', 0, [[-5.4, 3.6], [5.6, 3.6]], 3);
      // the long block behind, with a low copper roof
      m.isoBox(-5, -3.6, 0, 5, -.2, 4, SD); m.isoBox(-5.1, -3.7, 4, 5.1, -.2, 4.2, SD); m.gable(-4.8, -3.4, 4.8, -.4, 4.2, .8, 'x', CU, { wall: CU });
      for (const y of row(-3, -.8, 3)) { m.archWindow('x', 5, y - .3, 1.3, y + .3, 3.5, { n: 2, bars: [.4, .8], wall: SD }); m.windowBand('x', 5, y - .28, .25, y + .28, .85, { deep: .08, wall: SD }); }
      // the front: three arches, paired columns, an entablature and a deep cornice
      m.isoBox(-4.4, -.2, 0, 4.4, F, 4.5, ST);
      m.isoBox(-4.7, F, 0, 4.7, F + .7, .62, SD); m.rail([[-4.65, F + .66, .62], [4.65, F + .66, .62]], .22, { gap: .3 });
      for (const x of row(-3.9, 3.9, 7)) m.windowBand('y', F + .7, x - .4, 0, x + .4, .48, { n: 2, deep: .1, wall: SD, late: 0 });
      for (const x of [-2.6, 0, 2.6]) m.archWindow('y', F, x - .72, .8, x + .72, 3.95, { n: 4, bars: [.25, .5, .75, 1], wall: SD, deep: .14, w: 1, frame: .1 });
      for (const x of [-3.9, -1.3, 1.3, 3.9]) m.columns([[x - .22, F + .2], [x + .22, F + .2]], .12, .62, 4.02, ST);
      m.archWindow('x', 4.4, .15, 1.1, 1.05, 3.6, { n: 3, bars: [.4, .8], wall: ST });
      m.isoBox(-4.55, -.2, 4.5, 4.55, F + .14, 4.62, SD); m.isoBox(-4.5, F, 4.02, 4.5, F + .4, 4.5, ST); m.isoBox(-4.75, -.3, 4.62, 4.75, F + .58, 4.84, ST);
      for (const x of row(-4.4, 4.4, 20)) m.draw('y', F + .4, [[x, 4.36], [x, 4.5]], 3);
      m.isoBox(-4.5, -.2, 4.84, 4.5, F + .2, 5.1, SD);
      // the clock and the figures round it
      const G = '#b9b39c', y = F + .2; m.isoBox(-1.7, .6, 5.1, 1.7, y, 5.42, ST);
      const fig = (x, P) => m.sheet(P.map(([a, b]) => [(x + a - y) * Iso.C, (x + a + y) / 2 - b]), x + a0(P) + y + 5.6, m.tone(G, 'l'), 2), a0 = () => .3;
      m.extrude('y', [[-1.5, 5.42], [1.5, 5.42], [1.05, 6], [.55, 6.3], [-.55, 6.3], [-1.05, 6]], y - .5, y - .12, G, { w: 2 });
      m.isoBox(-.17, y - .46, 6.3, .17, y - .16, 7, G, { w: 2 }); m.ball(0, y - .3, 7.16, .15, G); m.edge([-.17, y - .3, 6.9], [-.55, y - .3, 7.2], 1); m.edge([.17, y - .3, 6.8], [.5, y - .3, 6.55], 1);
      for (const s of [-1, 1]) { m.isoBox(s * .95 - .22, y - .46, 5.9, s * .95 + .22, y - .16, 6.28, G, { w: 2 }); m.ball(s * .95, y - .3, 6.42, .13, G); }
      m.patch('y', y - .12, Iso.ring(0, 5.98, .42, 24), '#d9b45c', { w: 2 }); m.patch('y', y - .12, Iso.ring(0, 5.98, .31, 24), 'white', { w: 2 }); m.draw('y', y - .12, [[0, 6.2], [0, 5.98], [.15, 5.9]], 2); m.light('y', y - .12, Iso.ring(0, 5.98, .31, 20), .1);
      m.flag(4.1, 1.2, 5.1, 1.6, { ...US, s: .95 });
      for (const x of [-4.9, 5.4]) m.lampPost(x, 2.7, 0, 1.4);
      m.vehicle('car', [[-5.2, 3.8], [5.4, 3.8]], { mat: '#e0b24e', s: .95, secs: 14, once: true }); m.vehicle('car', [[4.6, 3.25], [-5.2, 3.25]], { mat: '#6f7f8b', s: .95, secs: 17, from: .5, once: true });
      m.walker([[-5, 2.65], [5.6, 2.65]], { s: .62 }); m.walker([[5.6, 2.6], [5.6, -3.8]], { s: .62, coat: '#5f7a8c', from: .3 }); m.birds(0, -2, 7.4, 4);
    },
  },

  /* The White House, the north front: a portico of four columns under a pediment, the fountain on the lawn. */
  whitehouse: {
    seed: 9,
    build(m) {
      const W = 'white', F = 1;
      m.slab(-5.6, -3.1, 5.7, 6, { mat: 'grass' }); m.lot([[-2.4, 2.9], [2.4, 2.9], [3.4, 4], [2.4, 6], [1.7, 6], [2.3, 4.2], [1.6, 3.6], [-1.6, 3.6], [-2.3, 4.2], [-1.7, 6], [-2.4, 6], [-3.4, 4]], 'paving');
      m.isoBox(-4.6, -2.2, 0, 4.6, F, 3, W); m.rect('y', F, -4.6, .3, 4.6, .36, 'concrete', { w: 3 });
      for (const x of row(-4.1, 4.1, 11)) if (Math.abs(x) > 1.9) for (const [z, k] of [[.55, 0], [1.85, 1]]) { m.windowBand('y', F, x - .22, z, x + .22, z + .82, { n: 2, rows: 3, deep: .06, wall: W, shine: false }); if (k === 0) m.draw('y', F, [[x - .28, z + .9], [x, z + 1.05], [x + .28, z + .9], [x - .28, z + .9]], 2); }
      for (const y of row(-1.7, .5, 4)) for (const z of [.55, 1.85]) m.windowBand('x', 4.6, y - .2, z, y + .2, z + .82, { n: 2, rows: 3, deep: .06, wall: W, shine: false });
      m.isoBox(-4.75, -2.35, 3, 4.75, F + .15, 3.2, W); m.parapetTop(-4.75, -2.35, 4.75, F + .15, 3.2, .1, W, { drop: .05 });
      m.rail([[-4.68, F + .08, 3.2], [4.68, F + .08, 3.2], [4.68, -2.3, 3.2]], .34, { gap: .22 }); m.onto(-4.75, -2.35, 4.75, F + .15, 3.2);
      m.isoBox(-3.4, -1.7, 3.2, 3.4, -.2, 3.7, W, { w: 2 }); for (const x of [-3, 2.7]) m.isoBox(x, -1.2, 3.7, x + .35, -.8, 4.3, W, { w: 2 });
      // the portico
      const P = F + 1.9; m.isoBox(-1.95, F, 0, 1.95, P, .28, 'concrete');
      m.door('y', F, -.34, .28, .34, 1.75, { wall: W, mat: '#8d8478', deep: .08 }); for (const x of [-1.2, 1.2]) m.windowBand('y', F, x - .22, .55, x + .22, 1.5, { n: 2, rows: 3, deep: .06, wall: W, shine: false, late: 0 });
      m.columns([-1.6, -.55, .55, 1.6].map(x => [x, P - .28]), .16, .28, 2.86, W); m.columns([[1.6, P - 1.15]], .16, .28, 2.86, W);
      m.isoBox(-1.95, F + .15, 2.86, 1.95, P, 3.2, W); m.gable(-1.95, F + .15, 1.95, P, 3.2, .85, 'y', W, { over: .08, wall: W }); m.draw('y', P, [[-1.5, 3.32], [1.5, 3.32], [0, 3.95], [-1.5, 3.32]], 2);
      m.glow([0, P - .8, 2.4], .9, .8); m.pool(0, P + .5, 1.6, .5);
      m.flag(0, -.95, 3.7, 1.7, { ...US, s: .9 });
      // the fountain, the lawn's trees
      m.cyl(0, 4.7, .85, 0, .2, 'concrete', { w: 2 }); m.patch('z', .2, Iso.ring(0, 4.7, .72, 24), 'water', { w: 2 }); for (const a of row(0, 5.03, 5)) m.path([[0, 4.7, .2], [Math.cos(a) * .12, 4.7 + Math.sin(a) * .12, .95], [Math.cos(a) * .32, 4.7 + Math.sin(a) * .32, .9], [Math.cos(a) * .48, 4.7 + Math.sin(a) * .48, .22]], 2);
      m.hedge(-4.5, F + .12, -2.1, F + .5, 0, .4); m.hedge(2.1, F + .12, 4.5, F + .5, 0, .4);
      for (const [x, y, h] of [[-4.7, 3.2, 2.1], [-4.4, 5.1, 1.7], [4.9, 2.6, 2.1], [4.6, 5, 1.8]]) m.tree(x, y, 0, h, h * .32); for (const x of [-3.7, 3.7]) m.lampPost(x, 5.3, 0, .9, { r: .8 });
      m.walker([[-2, 5.75], [-2.85, 3.95], [-2, 3.2], [2, 3.2], [2.85, 3.95], [2, 5.75]], { s: .7, secs: 26 }); m.birds(-1, -2, 6, 3);
    },
  },

  /* MBC headquarters, Digital Media City: two glass towers joined over a shared podium. */
  mbc: {
    seed: 10,
    build(m) {
      const FR = '#dfe0dd', GL = '#8ea6b4', NAVY = '#3a4a7c';
      m.slab(-4.8, -3, 4.8, 4.4);
      m.isoBox(-4, -2.2, 0, 4, 2.2, 1.6, FR); m.windowBand('y', 2.2, -3.8, 0, 3.8, .95, { n: 12, deep: .18, wall: FR, late: 0 }); m.windowBand('x', 4, -1.9, 0, 1.9, .95, { n: 6, deep: .18, wall: FR, late: 0 });
      m.sign('y', 2.2, 0, 1.12, .34, 'MBC', { mat: NAVY, night: '#dfe7f2', gap: .06, lit: true });
      m.parapetTop(-4, -2.2, 4, 2.2, 1.6, .1, FR, { drop: .05 }); m.onto(-4, -2.2, 4, 2.2, 1.6);
      m.isoBox(-3.4, -1.6, 1.6, -.4, 1.6, 10.5, GL); m.curtain('y', 1.6, -3.4, 1.6, -.4, 10.5, { floors: 15, n: 6, glass: GL, band: .16, wall: FR, wn: 3 }); m.curtain('x', -.4, -1.6, 1.6, 1.6, 10.5, { floors: 15, n: 6, glass: GL, band: .16, wall: FR, wn: 3 });
      m.isoBox(.6, -1.6, 1.6, 3.4, 1.6, 8, GL); m.curtain('y', 1.6, .6, 1.6, 3.4, 8, { floors: 11, n: 6, glass: GL, band: .16, wall: FR, wn: 3 }); m.curtain('x', 3.4, -1.6, 1.6, 1.6, 8, { floors: 11, n: 6, glass: GL, band: .16, wall: FR, wn: 3 });
      m.isoBox(-3.5, -1.7, 10.5, -.3, 1.7, 10.85, FR); m.parapetTop(-3.5, -1.7, -.3, 1.7, 10.85, .12, FR); m.isoBox(.5, -1.7, 8, 3.5, 1.7, 8.35, FR); m.parapetTop(.5, -1.7, 3.5, 1.7, 8.35, .12, FR);
      m.isoBox(-2.7, -1, 10.85, -1.3, .4, 11.4, FR, { w: 2 }); m.beam([-2, -.3, 11.4], [-2, -.3, 13], .06, 'iron'); m.beacon(-2, -.3, 13.1); for (const z of [11.9, 12.4]) m.edge([-2.25, -.3, z], [-1.75, -.3, z], 2);
      m.isoBox(-.3, -.6, 5.9, .6, .7, 6.6, FR, { w: 2 }); m.windowBand('y', .7, -.25, 6.05, .55, 6.45, { n: 3, deep: 0 });
      m.cyl(2.1, -.6, .5, 8.35, 8.6, FR, { w: 2 });
      // the red figure in the square, and the flags
      m.lot([-4.4, 2.6, 4.4, 4], 'paving'); m.isoBox(1.5, 3, 0, 2.6, 3.8, .2, FR, { w: 2 });
      m.beam([2.05, 3.4, .2], [2.05, 3.4, 1.55], .16, '#c4574c', { w: 2 }); m.ball(2.05, 3.4, 1.72, .15, '#c4574c'); m.beam([2.05, 3.4, 1.2], [1.6, 3.4, .95], .1, '#c4574c'); m.beam([2.05, 3.4, 1.2], [2.55, 3.4, 1.5], .1, '#c4574c');
      m.flag(-3.6, 3.2, 0, 2.5, { bands: ['#f3efe6', '#f3efe6'], s: .85 }); m.flag(-2.7, 3.2, 0, 2.5, { bands: [NAVY], s: .85 });
      for (const x of [-1.4, 0, 3.9]) m.tree(x, 3.5, 0, 1.5, .45);
      m.walker([[-4.3, 4.1], [4.4, 4.1]], { s: .78 }); m.walker([[4.45, 4], [4.45, -2.6]], { s: .78, coat: '#5f7a8c', from: .4 }); m.birds(0, 0, 11.6, 3);
    },
  },

  /* Hongik University, Hongmun Hall: a tall block with a great gate cut through it. */
  hongik: {
    seed: 12,
    build(m) {
      const BR = '#bf8672', CN = '#d8d2c6', F = 1.6, H = 8.6;
      m.slab(-4.7, -2.4, 4.7, 4.3); m.lot([-1.1, -2.4, 1.1, 4.3], 'paving'); m.lot([-4.7, 2, -1.1, 3.1], 'grass'); m.lot([1.1, 2, 4.7, 3.1], 'grass');
      m.isoBox(-3.8, -F, 0, -1.1, F, H, BR); m.isoBox(1.1, -F, 0, 3.8, F, H, BR); m.isoBox(-1.1, -F, 4.6, 1.1, F, H, BR);
      m.rect('x', -1.1, -F, 0, F, 4.6, CN, { w: 2 }); for (const z of row(1.2, 3.6, 3)) m.draw('x', -1.1, [[-F, z], [F, z]], 3);
      m.rect('y', F, -1.1, 4.6, 1.1, 4.95, CN, { w: 2 });
      for (let k = 0; k < 9; k++) {
        const z = .62 + k * .88;
        for (const [a, b] of [[-3.5, -1.4], [1.4, 3.5]]) m.windowBand('y', F, a, z, b, z + .54, { n: 4, deep: .08, wall: CN, lit: .8 });
        if (z > 4.95) m.windowBand('y', F, -.9, z, .9, z + .54, { n: 3, deep: .08, wall: CN, lit: .8 });
        m.windowBand('x', 3.8, -1.2, z, 1.2, z + .54, { n: 5, deep: .08, wall: CN, lit: .8 });
      }
      for (const x of [-3.8, -1.25, 1.1, 3.65]) m.rect('y', F, x, 0, x + .15, H, CN, { w: 2 });
      m.isoBox(-3.95, -F - .15, H, 3.95, F + .15, H + .34, CN); m.parapetTop(-3.95, -F - .15, 3.95, F + .15, H + .34, .14, CN);
      m.isoBox(-2.8, -1, H + .34, -.6, .4, H + 1, CN, { w: 2 }); m.rooftopTank(1.6, -.3, H + .34, .42, .8, { leg: .35, pipe: false }); m.flag(3.1, .9, H + .34, 1.5, { bands: ['#f3efe6', '#f3efe6'], s: .9 });
      m.sign('y', F, 0, 4.68, .19, 'HONGIK', { mat: '#4f4a46', night: '#c9d2dc', gap: .1 });
      m.glow([0, 1, 4.1], 1.4, .8, { core: false }); m.pool(0, 2.4, 1.4, .45);
      for (const [x, y] of [[-4, 2.6], [-2.4, 2.6], [2.4, 2.6], [4, 2.6]]) m.tree(x, y, 0, 1.7, .5); m.hedge(1.4, 1.75, 3.6, 2.05, 0, .3);
      m.walker([[-4.3, 3.7], [4.3, 3.7]], { s: .72 }); m.walker([[.4, 4], [.4, 1.8]], { s: .72, secs: 12, coat: '#5f7a8c' }); m.walker([[4.35, 3.6], [4.35, -2]], { s: .72, coat: '#8a9a6c', from: .5 }); m.birds(0, 0, 10.6, 3);
    },
  },

  /* United Nations headquarters: the Secretariat, a thin glass slab between marble ends; the General Assembly with its
     swooping roof and small dome; the members' flags along First Avenue. */
  unitednations: {
    seed: 13,
    build(m) {
      const MB = '#e8e4d8', GL = '#8fb0a8', X = 1, Y = 3.4, T = 14.5;
      m.slab(-2.3, -4.6, 7.2, 5.9); m.lot([1.6, -4.2, 6.9, -2.9], 'grass'); m.lot([-2.3, 5.1, 7.2, 5.9], 'road');
      m.isoBox(-X, -Y, 0, X, Y, T, GL); m.curtain('x', X, -Y + .22, .6, Y - .22, T - .3, { floors: 26, n: 12, glass: GL, lit: .72, run: 4, wn: 3 });
      m.isoBox(-X - .12, Y, 0, X + .12, Y + .24, T + .3, MB); m.isoBox(-X - .12, -Y - .24, 0, X + .12, -Y, T + .3, MB); m.isoBox(-X - .1, -Y, T, X + .1, Y, T + .3, MB);
      for (const z of [4.9, 9.7]) m.rect('x', X, -Y + .1, z, Y - .1, z + .3, '#a9b9b2', { w: 2 }); for (const z of row(1.4, 13.2, 7)) m.draw('y', Y + .24, [[-X - .12, z], [X + .12, z]], 3);
      m.isoBox(-.6, -1.6, T + .3, .6, 1.2, T + .7, MB, { w: 2 });
      // the General Assembly: its roof sags between two ends
      const roof = Array.from({ length: 13 }, (_, k) => { const t = k / 12, x = 6.5 - 4.9 * t; return [x, 2.1 + 1.35 * (2 * t - 1) ** 2 + (t < .5 ? .25 * (1 - 2 * t) : 0)]; });
      m.extrude('y', [[1.6, 0], [6.5, 0], ...roof], -2.5, 2.4, MB, { smooth: true });
      m.curtain('y', 2.4, 1.9, .1, 6.2, 1.75, { floors: 2, n: 18, wn: 2, lit: .85, run: 6 }); m.rect('x', 6.5, -2.1, .2, 2, 2.6, '#cfc9ba', { w: 2 }); for (const y of row(-1.6, 1.5, 7)) m.draw('x', 6.5, [[y, .2], [y, 2.6]], 3);
      m.cyl(4.1, -.1, .78, 2, 2.35, MB, { w: 2 }); m.dome(4.1, -.1, .74, 2.35, .52, '#b9c4bc', { ribs: 4 });
      const FL = [['#c4574c', '#f3efe6'], ['#4b6da0'], ['#e0b24e', '#c4574c'], ['#5d9270', '#f3efe6', '#c4574c'], ['#f3efe6', '#c4574c'], ['#6fa0c0', '#f3efe6'], ['#444444', '#c4574c', '#e0b24e'], ['#5d9270', '#e0b24e']];
      row(-1.7, 6.7, 13).forEach((x, k) => m.flag(x, 4.6, 0, 2.3, { bands: FL[(k * 5) % 8], s: .62, t: .04 }));
      m.hedge(1.8, 3, 6.6, 3.5, 0, .38); for (const x of [2.4, 4, 5.8]) m.tree(x, -3.6, 0, 1.6, .5);
      m.walker([[-2, 4.95], [7, 4.95]], { s: .72, secs: 30 }); m.vehicle('car', [[-1.8, 5.5], [6.8, 5.5]], { mat: '#e0b24e', s: .9, secs: 13, once: true }); m.birds(2, 0, 8, 4);
    },
  },

  /* Whitney Museum of American Art: a steel-clad block that steps down in terraces, joined by outdoor stairs, over a
     glass lobby. */
  whitney: {
    seed: 14,
    build(m) {
      const ST = '#b3bec5', SD = '#a4b0b8', F = 2.4, seams = (side, c, a, b, z0, z1, n) => { for (const h of row(a, b, n)) m.draw(side, c, [[h, z0], [h, z1]], 3); };
      m.slab(-5.7, -3.2, 6.1, 4.1); m.lot([-5.7, 3.3, 6.1, 4.1], 'road');
      const part = (x0, x1, h, col) => { m.isoBox(x0, -F, 1.35, x1, F, h, col); seams('y', F, x0, x1, 1.35, h, Math.round((x1 - x0) / .42) + 1); seams('x', x1, -F, F, 1.35, h, 12); };
      m.isoBox(-3.9, -2.2, 0, 5, 2.1, 1.35, SD); m.windowBand('y', 2.1, -3.8, 0, 4.9, 1.28, { n: 14, deep: .04, late: 0, w: 1 }); m.windowBand('x', 5, -2.1, 0, 2, 1.28, { n: 6, deep: .04, late: 0, w: 1 });
      part(-4.9, 1.2, 7.8, ST); part(1.2, 2.8, 6.1, SD); part(2.8, 4.2, 4.5, ST); part(4.2, 5.3, 2.9, SD);
      // long windows and the big one facing the river
      m.windowBand('y', F, -4.4, 2.3, .8, 2.75, { n: 8, deep: .08, wall: ST }); m.windowBand('y', F, -2.6, 3.9, .9, 4.35, { n: 6, deep: .08, wall: ST }); m.windowBand('y', F, -4.5, 5.2, -3, 7, { n: 2, rows: 3, deep: .16, wall: ST, w: 1 }); m.windowBand('y', F, -2, 5.6, .7, 6.05, { n: 5, deep: .08, wall: ST });
      m.windowBand('y', F, 1.5, 4.8, 2.6, 5.2, { n: 2, deep: .08, wall: SD }); m.windowBand('y', F, 1.6, 2.4, 4, 2.85, { n: 4, deep: .08, wall: SD });
      for (const [x, z] of [[1.2, 6.1], [2.8, 4.5], [4.2, 2.9]]) m.windowBand('x', x, -1.9, z, -.1, z + 1.15, { n: 4, deep: .06, late: .1, wall: ST });
      m.windowBand('x', 5.3, -1.8, 1.7, 1.8, 2.3, { n: 5, deep: .08, wall: SD });
      // the terraces and the stairs that link them
      for (const [a, b, z] of [[1.2, 2.8, 6.1], [2.8, 4.2, 4.5], [4.2, 5.3, 2.9]]) { m.onto(a, -F, b, F, z); m.rail([[a, F - .06, z], [b - .06, F - .06, z], [b - .06, -F, z]], .42, { gap: .32 }); }
      for (const [x, z0, z1] of [[1.2, 6.1, 7.8], [2.8, 4.5, 6.1], [4.2, 2.9, 4.5]]) { m.face([[x + .1, .5, z1], [x + .55, .5, z1], [x + .55, 2.1, z0], [x + .1, 2.1, z0]], 'iron', { both: true, w: 2 }); for (const t of row(.08, .92, 9)) m.edge([x + .1, .5 + 1.6 * t, z1 + (z0 - z1) * t], [x + .55, .5 + 1.6 * t, z1 + (z0 - z1) * t], 2, null, 2e-3); m.rail([[x + .55, .5, z1], [x + .55, 2.1, z0]], .4, { gap: .3 }); }
      m.isoBox(2.1, -1.6, 6.1, 2.4, -1.3, 6.8, '#c4574c', { w: 2 }); m.ball(3.6, -1.4, 4.8, .28, '#dfae52'); m.isoBox(-3.6, -1.6, 7.8, -.8, .6, 8.5, SD, { w: 2 }); m.parapetTop(-4.9, -F, 1.2, F, 7.8, .12, ST); for (const x of [-3, -2.2, -1.4]) m.cyl(x, -.6, .26, 8.5, 8.75, 'steel', { n: 16, w: 2, cast: false });
      m.sign('y', F, 3.5, 1.52, .3, 'WHITNEY', { mat: '#3f474e', night: '#dfe7f2', gap: .05, lit: true }); m.pool(1, 2.9, 2.4, .5);
      for (const x of [-5, -3, 5.6]) m.tree(x, 2.9, 0, 1.6, .45); m.table(3.4, 2.85, 0, .7); m.table(1.6, 2.85, 0, .7);
      m.walker([[-5.2, 3.15], [5.7, 3.15]], { s: .74, secs: 28 }); m.walker([[5.75, 3.1], [5.75, -2.8]], { s: .74, coat: '#5f7a8c', from: .3 }); m.vehicle('car', [[-5.2, 3.7], [5.6, 3.7]], { mat: '#8fae6c', s: .95, secs: 15, once: true }); m.birds(1, 0, 9, 4);
    },
  },

  /* United States Capitol: a white dome on a ring of columns, between two long wings. */
  capitol: {
    seed: 15,
    build(m) {
      const W = 'white', F = 1.6;
      m.slab(-7.9, -2.7, 7.9, 4.5, { mat: 'grass' }); m.lot([[-3, 4.5], [-3, 3.6], [-7.3, 3.4], [-7.3, 2.5], [7.3, 2.5], [7.3, 3.4], [3, 3.6], [3, 4.5]], 'paving');
      m.isoBox(-7, -1.8, 0, 7, F, 2.6, W); m.rect('y', F, -7, .5, 7, .56, 'concrete', { w: 3 }); m.isoBox(-7.12, -1.92, 2.6, 7.12, F + .12, 2.82, W);
      const win = (side, c, h) => { m.windowBand(side, c, h - .16, .72, h + .16, 1.42, { rows: 2, deep: .05, wall: W, shine: false }); m.windowBand(side, c, h - .16, 1.7, h + .16, 2.2, { deep: .05, wall: W, shine: false }); m.windowBand(side, c, h - .14, .12, h + .14, .4, { deep: .04, wall: W, shine: false }); };
      for (const x of row(-6.6, 6.6, 20)) if (Math.abs(x) > 2.5 && Math.abs(Math.abs(x) - 5.2) > .95) win('y', F, x); for (const y of row(-1.3, 1.1, 4)) win('x', 7, y);
      // a columned front on each wing, and the wide one in the middle over its steps
      for (const s of [-1, 1]) { const c = s * 5.2; m.isoBox(c - .85, F, 0, c + .85, F + .5, .5, W, { w: 2 }); m.columns(row(c - .7, c + .7, 5).map(x => [x, F + .3]), .07, .5, 2.6, W); m.isoBox(c - .85, F + .12, 2.6, c + .85, F + .52, 2.82, W, { w: 2 }); }
      m.isoBox(-2.3, F, 0, 2.3, F + .95, .5, W); m.steps('y', F + .95, -1.7, 1.7, 0, 4, .125, .9, W);
      m.columns(row(-2.05, 2.05, 8).map(x => [x, F + .72]), .1, .5, 2.6, W); m.isoBox(-2.3, F + .12, 2.6, 2.3, F + .95, 2.82, W); m.gable(-2.3, F + .12, 2.3, F + .95, 2.82, .66, 'y', W, { over: .06, wall: W }); m.draw('y', F + .95, [[-1.8, 2.92], [1.8, 2.92], [0, 3.4], [-1.8, 2.92]], 2);
      for (const s of [-1, 1]) { m.dome(s * 3.7, -.2, .55, 2.82, .5, '#cfd0c8', { steps: 4, n: 24, w: 2 }); m.parapetTop(s > 0 ? 4.5 : -7.12, -1.92, s > 0 ? 7.12 : -4.5, F + .12, 2.82, .1, W, { drop: .05 }); }
      // the dome: a base, the ring of columns, the attic, the ribbed shell, the lantern and the statue of Freedom
      const x = 0, y = -.2; m.isoBox(-2, -1.9, 2.82, 2, 1.5, 3.2, W); m.cyl(x, y, 1.62, 3.2, 3.55, W); m.cyl(x, y, 1.28, 3.55, 4.75, W, { w: 2 });
      for (const a of row(-.95, 2.52, 10)) { const p = [x + 1.283 * Math.cos(a), y + 1.283 * Math.sin(a)], t = [-Math.sin(a) * .1, Math.cos(a) * .1], q = z => [[p[0] - t[0], p[1] - t[1], z], [p[0] + t[0], p[1] + t[1], z]]; const [A, B] = q(3.8), [D, E] = q(4.45); m.face([A, B, E, D], 'glass', { both: true, on: true, w: 2 }); }
      m.columns(Iso.ring(x, y, 1.48, 24), .06, 3.55, 4.7, W, { cap: 0 }); m.cyl(x, y, 1.62, 4.7, 4.9, W, { w: 1 }); m.cyl(x, y, 1.34, 4.9, 5.4, W, { w: 2 }); m.cyl(x, y, 1.42, 5.4, 5.5, W, { w: 2 });
      m.dome(x, y, 1.34, 5.5, 1.75, W, { ribs: 2, steps: 8, open: .24, n: 32 }); m.cyl(x, y, .36, 7.2, 7.3, W, { n: 16, w: 2 }); m.cyl(x, y, .25, 7.3, 7.85, W, { n: 16, w: 2 }); m.dome(x, y, .28, 7.85, .28, W, { steps: 3, n: 16, w: 2 }); m.beam([x, y, 8.1], [x, y, 8.62], .1, 'iron', { w: 2 }); m.ball(x, y, 8.7, .07, 'iron');
      m.glow([x, y + .9, 5.9], 2, .5, { core: false }); m.glow([x, y + .2, 7.6], .7, .9, { core: false }); m.glow([x, y + 1.2, 4.2], 1.6, .5, { core: false }); m.pool(0, 3.6, 2, .5);
      for (const s of [-5.6, 5.6]) m.flag(s, -.2, 2.82, 1.5, { ...US, s: .85 });
      for (const [a, b] of [[-6.8, 4], [-5, 4.1], [5, 4.1], [6.8, 4], [7.5, -1.5]]) m.tree(a, b, 0, 1.4, .45); m.hedge(-4.2, 3.8, -3.3, 4.1, 0, .35); m.hedge(3.3, 3.8, 4.2, 4.1, 0, .35);
      m.walker([[-7, 3], [7, 3]], { s: .58, secs: 34 }); m.walker([[-1, 4.3], [-1, 2.9], [5, 2.9]], { s: .58, coat: '#5f7a8c' }); m.birds(-2, 0, 7.4, 4);
    },
  },

  /* Washington Monument: a marble obelisk, two shades of stone (building stopped for twenty years a third of the way
     up), in a ring of fifty flags. */
  washington: {
    seed: 16,
    build(m) {
      const A = '#eee8da', B = '#e2d9c6', X = z => .92 - .022 * z, sq = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      m.slab(-4.4, -4.4, 4.4, 4.4, { mat: 'grass' }); m.lot(Iso.ring(0, 0, 3.7, 40), 'paving'); m.lot(Iso.ring(0, 0, 2.3, 32), '#d9d0be', { w: 2 });
      for (const [a, b] of [[0, 4.4]]) { m.lot([-.7, 3.6, .7, 4.4], 'paving', { w: 0 }); }
      m.loft(0, 0, sq, [[0, X(0)], [5.2, X(5.2)]], A, { cast: true }); m.loft(0, 0, sq, [[5.2, X(5.2)], [16.6, X(16.6)]], B); m.loft(0, 0, sq, [[16.6, X(16.6)], [17.9, 0]], B);
      for (const z of row(1, 16, 16)) { const r = X(z); m.draw('y', 0, [], 3); m.edge([-r, r, z], [r, r, z], 3, null, 3e-3); m.edge([r, -r, z], [r, r, z], 3, null, 3e-3); }
      for (const [z, w] of [[16.75, .07]]) for (const t of [-.2, .2]) { const r = X(16.6) * (1 - .12) + .012; for (const P of [[[t - w, r, z], [t + w, r, z], [t + w, r - .06, z + .16], [t - w, r - .06, z + .16]], [[r, t - w, z], [r, t + w, z], [r - .06, t + w, z + .16], [r - .06, t - w, z + .16]]]) m.face(P, '#5c564e', { both: true, on: true, w: 2 }); }
      m.face([[-.28, X(0) + 1e-3, 0], [.28, X(0) + 1e-3, 0], [.28, X(1) + 1e-3, 1], [-.28, X(1) + 1e-3, 1]], '#8d8478', { both: true, on: true, w: 2 });
      m.beacon(0, 0, 17.95); m.glow([.9, .9, 1.2], 2.4, .8, { core: false }); m.glow([.6, .6, 6], 2.2, .45, { core: false, ry: 5 }); m.glow([.4, .4, 13], 1.6, .35, { core: false, ry: 5 });
      for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2 + .1; m.flag(Math.cos(a) * 3, Math.sin(a) * 3, 0, 2.2, { ...US, s: .72, t: .04 }); }
      for (const [x, y] of [[-3.9, 3.9], [3.9, -3.9], [4, 3.9]]) m.tree(x, y, 0, 1.4, .42);
      m.walker([[-3.2, 4.1], [3.4, 4.1]], { s: .7 }); m.walker([[4.1, 3.2], [4.1, -3.4]], { s: .7, coat: '#5f7a8c', from: .4 }); m.birds(0, 0, 11, 5);
    },
  },

  /* 111 Eighth Avenue (the old Port of New York Authority building, now Google's office): a brick block with setbacks
     on a stone base; the old terminal's name is cut into the stone. */
  google: {
    seed: 17,
    build(m) {
      const BR = '#b9806a', ST = '#ddd6c6';
      m.slab(-5.9, -3.4, 5.9, 4.6); m.lot([-5.9, 3.7, 5.9, 4.6], 'road');
      m.isoBox(-5, -2.6, 0, 5, 2.6, 1.7, ST);
      for (const x of row(-4.35, 4.35, 8)) m.windowBand('y', 2.6, x - .45, .1, x + .45, 1.05, { n: 2, deep: .12, wall: ST, late: 0 }); for (const y of row(-1.9, 1.9, 4)) m.windowBand('x', 5, y - .38, .1, y + .38, 1.05, { n: 2, deep: .12, wall: ST, late: 0 });
      m.sign('y', 2.6, 0, 1.24, .2, 'INLAND TERMINAL No.1', { mat: '#8d7c5e', night: '#93a0ae', gap: .12 }); m.isoBox(-5.08, -2.68, 1.58, 5.08, 2.72, 1.74, ST, { w: 2 });
      const wall = (x1, y1, x0, y0, z0, z1, f, nx, ny) => {
        m.isoBox(-x1, -y1, z0, x1, y1, z1, BR);
        for (const [side, c, a, n] of [['y', y1, x1, nx], ['x', x1, y1, ny]]) {
          const e = .22, w = (2 * a - 2 * e) / n;
          m.curtain(side, c, -a + e, z0 + .12, a - e, z1 - .28, { floors: f, n, band: .42, wall: BR, lit: .7, run: 3, wn: 3, wf: 3, shine: false });
          for (let k = 0; k <= n; k++) m.rect(side, c, -a + e + k * w - .07, z0 + .12, -a + e + k * w + .07, z1 - .28, BR, { w: 0 });
          for (let k = 0; k <= n; k += 3) { m.draw(side, c, [[-a + e + k * w - .07, z0 + .12], [-a + e + k * w - .07, z1 - .1]], 3); m.draw(side, c, [[-a + e + k * w + .07, z0 + .12], [-a + e + k * w + .07, z1 - .1]], 3); }
        }
      };
      wall(4.8, 2.4, 0, 0, 1.74, 7.4, 8, 15, 6); m.parapetTop(-4.8, -2.4, 4.8, 2.4, 7.4, .12, BR, { drop: .08 }); m.onto(-4.8, -2.4, 4.8, 2.4, 7.4);
      wall(3.8, 1.8, 0, 0, 7.4, 9, 2, 12, 5); m.parapetTop(-3.8, -1.8, 3.8, 1.8, 9, .12, BR, { drop: .08 }); m.onto(-3.8, -1.8, 3.8, 1.8, 9);
      wall(2.6, 1.2, 0, 0, 9, 10.1, 1, 8, 3); m.parapetTop(-2.6, -1.2, 2.6, 1.2, 10.1, .12, ST, { drop: .08 }); m.rooftopTank(-1.2, -.1, 10.1, .45, .8, { leg: .5, pipe: false, mat: 'wood' }); m.rooftopTank(1.1, -.2, 10.1, .38, .7, { leg: .35, pipe: false, mat: 'wood' });
      // the sign: six letters in their colours, on a white board
      m.isoBox(-1.7, 2.4, 2.5, 1.7, 2.5, 3.36, 'white', { w: 2, cast: false });
      const G = [['G', '#4a7fd0', -1.12], ['o', '#cf5a4a', -.58], ['o', '#dba93c', -.14], ['g', '#4a7fd0', .3], ['l', '#4f9a68', .64], ['e', '#cf5a4a', .98]]; for (const [t, c, x] of G) m.sign('y', 2.5, x, 2.72, .72, t, { mat: c, night: c, lit: true });
      m.flag(-5.3, 3.1, 0, 3, { ...US, s: 1 }); for (const x of [-3.2, -.6, 2, 4.6]) m.tree(x, 3.25, 0, 1.4, .42);
      m.vehicle('car', [[-5.4, 4.15], [5.4, 4.15]], { mat: '#e0b24e', s: 1, secs: 15, once: true }); m.walker([[-5.4, 3.5], [5.5, 3.5]], { s: .7, secs: 30 }); m.walker([[5.5, 3.4], [5.5, -3]], { s: .7, coat: '#5f7a8c', from: .4 }); m.birds(0, 0, 11.5, 4);
    },
  },

  /* The High Line: an elevated freight line on steel columns, now a planted walkway over the street. */
  highline: {
    seed: 18,
    build(m) {
      const S = '#7f8d88', D = 2.2, T = 2.7;
      m.slab(-5.9, -2.5, 5.9, 3.2); m.lot([-5.9, 1.5, 5.9, 3.2], 'road'); for (const x of row(-5.3, 5, 8)) m.draw('z', 0, [[x, 2.35], [x + .6, 2.35]], 2);
      for (const x of [-4.6, -1.6, 1.4, 4.4]) { for (const y of [-.85, .85]) { m.isoBox(x - .13, y - .13, 0, x + .13, y + .13, D, S, { w: 2 }); m.isoBox(x - .22, y - .22, 0, x + .22, y + .22, .12, S, { w: 2, cast: false }); } m.isoBox(x - .1, -.72, D - .35, x + .1, .72, D, S, { w: 2, cast: false }); for (const s of [-1, 1]) m.beam([x + s * .13, .9, D - .5], [x + s * .6, .9, D], .08, S); }
      m.isoBox(-5.4, -1.25, D, 5.4, 1.25, T, S); m.draw('y', 1.25, [[-5.4, D + .1], [5.4, D + .1]], 3); m.draw('y', 1.25, [[-5.4, T - .1], [5.4, T - .1]], 3); for (const x of row(-4.9, 4.9, 15)) m.draw('y', 1.25, [[x, D + .1], [x, T - .1]], 3); for (const y of row(-.8, .8, 4)) m.draw('x', 5.4, [[y, D + .1], [y, T - .1]], 3);
      // the deck: planks, the old rails, beds of grasses and flowers
      m.rect('z', T, -5.3, -1.12, 5.3, 1.12, 'paving', { w: 2 }); m.onto(-5.4, -1.25, 5.4, 1.25, T); for (const y of [-.6, -.1, .4]) m.draw('z', T, [[-5.3, y], [5.3, y]], 3);
      m.rect('z', T, -5.2, .28, -.9, 1.06, '#94705a', { w: 2 }); m.rect('z', T, 1.2, -1.06, 5.2, -.5, '#94705a', { w: 2 });
      for (const y of [-.72, -.42]) m.draw('z', T, [[-5.2, y], [-.8, y]], 2); for (const x of row(-5, -1, 13)) m.draw('z', T, [[x, -.82], [x, -.32]], 3);
      const FLO = ['#c97f9f', '#d8b65a', '#e8e2d4', '#a58bbd'];
      m.hedge(-5.15, .32, -.95, 1.02, T, .5); m.hedge(1.25, -1.02, 5.15, -.54, T, .55);
      for (let k = 0; k < 15; k++) { const x = -5 + k * .28, y = .4 + m.rnd() * .5, h = .55 + m.rnd() * .35; m.edge([x, y, T], [x + .05, y, T + h], 3, null, .4); m.ball(x + .05, y, T + h, .065, FLO[k % 4]); }
      m.tree(-3.9, .75, T, 1.7, .4); m.tree(2.2, -.85, T, 1.8, .42); m.tree(4.6, -.8, T, 1.5, .36);
      m.isoBox(.5, .5, T + .12, 3.2, 1, T + .26, 'wood', { w: 2 }); m.isoBox(.5, .92, T + .26, 3.2, 1, T + .62, 'wood', { w: 2, cast: false }); for (const x of [.65, 2.95]) m.isoBox(x - .06, .56, T, x + .06, .94, T + .12, 'iron', { w: 2, cast: false });
      m.rail([[-5.32, 1.18, T], [5.32, 1.18, T], [5.32, -1.18, T]], .52, { gap: .3, mid: true });
      for (const x of [-2.6, 0, 4]) m.lampPost(x, 1.1, T, .95, { r: 1 });
      m.glow([-3.1, .5, 1.9], 1.6, .5, { core: false }); m.glow([2.9, .5, 1.9], 1.6, .5, { core: false }); m.pool(-3, 0, 1.6, .4); m.pool(3, 0, 1.6, .4);
      m.walker([[-5, -.05, T], [5, -.05, T]], { s: .68, secs: 32 }); m.walker([[5, .1, T], [-.4, .1, T]], { s: .68, coat: '#5f7a8c', secs: 26, from: .3 });
      m.vehicle('car', [[-5.4, 2.75], [5.4, 2.75]], { mat: '#e0b24e', s: 1.15, secs: 13, once: true }); m.vehicle('car', [[5.2, 1.9], [-5.4, 1.9]], { mat: '#7a90a0', s: 1.15, secs: 16, from: .5, once: true }); m.birds(0, 0, 5.8, 4);
    },
  },

  /* The New York Times Building: a glass tower behind a screen of pale ceramic rods that stops short of the corners and
     runs on past the roof, a mast on top, the name across the front. */
  nyt: {
    seed: 19,
    build(m) {
      const ROD = '#dedfd9', X = 3, Y = 2.2, T = 14.6, GL = '#8fa7b5';
      m.slab(-4, -3.1, 4, 4.3); m.lot([-4, 3.4, 4, 4.3], 'road');
      m.isoBox(-X, -Y, 0, X, Y, T, GL); m.windowBand('y', Y, -X + .1, 0, X - .1, 1.45, { n: 9, deep: 0, late: 0, w: 1 }); m.windowBand('x', X, -Y + .1, 0, Y - .1, 1.45, { n: 6, deep: 0, late: 0, w: 1 });
      for (const [side, c, a, n] of [['y', Y, X, 10], ['x', X, Y, 7]]) {
        for (const s of [-1, 1]) m.curtain(side, c, s < 0 ? -a : a - .42, 1.6, s < 0 ? -a + .42 : a, T, { floors: 20, n: 1, glass: GL, shine: false, lit: .7, run: 1, wf: 3 });
        m.curtain(side, c, -a + .42, 1.6, a - .42, T, { floors: 20, n, glass: GL, band: .5, wall: ROD, lit: .62, run: 4, wn: 3, wf: 3, w: 1 });
      }
      // the rods run on past the roof as a screen
      m.isoBox(-X + .1, -Y + .1, T, X - .1, Y - .1, T + .2, ROD, { w: 2 }); m.onto(-X, -Y, X, Y, T);
      for (const [a, b] of [[[-X + .42, Y], [X - .42, Y]], [[X, -Y + .42], [X, Y - .42]]]) { m.face([[...a, T], [...b, T], [...b, T + .95], [...a, T + .95]], ROD, { both: true, w: 2 }); for (const z of row(T + .16, T + .8, 5)) m.edge([...a, z], [...b, z], 3, null, 3e-3); }
      m.isoBox(-1.5, -1.2, T + .2, 1.2, .6, T + 1, ROD, { w: 2 }); m.beam([0, 0, T + 1], [0, 0, 18.4], .1, 'steel', { w: 2 }); m.beacon(0, 0, 18.5);
      m.isoBox(-X - .15, Y, 1.42, X + .15, Y + .85, 1.6, ROD); m.isoBox(X, -Y - .1, 1.42, X + .75, Y + .85, 1.6, ROD); m.pool(0, 2.8, 1.8, .5);
      m.sign('y', Y, 0, 4.35, .5, 'The New York Times', { mat: '#2e2d2c', night: '#dfe7f2', font: 'Georgia, serif', fit: 4.9, lit: true });
      for (const x of [-3.4, 3.5]) m.tree(x, 3.05, 0, 1.5, .42);
      m.vehicle('car', [[-3.6, 3.85], [3.6, 3.85]], { mat: '#e0b24e', s: .95, secs: 11, once: true }); m.walker([[-3.7, 3.2], [3.6, 3.2]], { s: .72 }); m.walker([[3.65, 3.1], [3.65, -2.8]], { s: .72, coat: '#5f7a8c', from: .4 }); m.birds(0, 0, 12.5, 4);
    },
  },

  /* Taipei Nan Shan Plaza (Breeze Nan Shan), Xinyi, by Mitsubishi Jisho Sekkei: three buildings in one row, read as a
     range of peaks. West (−x), the shops: three stacked, offset boxes in a silver screen that glows gold at night, with
     planted terraces. Middle, the 272 m tower: octagonal, like hands joined in prayer, its crown a lighter glass cut on
     a slant. East (+x), the culture hall that is also the office entrance on Songren Road: a titanium polyhedron that
     floats off the ground, its glass front leaning out over the street. */
  nanshan: {
    seed: 20,
    build(m) {
      const GL = '#7f9db2', CR = '#b7d0d8', SS = '#d5d3cb', TI = '#bfc1c1', T = 20;
      m.slab(-11.9, -4.5, 11, 6.4); m.lot([7.4, -4.5, 11, 6.4], '#e3ddd0', { w: 2 });
      // the tower
      const oct = (w, d, c) => [[-w, -d + c], [-w + c, -d], [w - c, -d], [w, -d + c], [w, d - c], [w - c, d], [-w + c, d], [-w, d - c]], P = oct(2.6, 2, .75), k1 = .86;
      m.loft(0, 0, P, [[0, 1], [T, k1]], GL);
      const pt = (p, z) => { const s = 1 - (1 - k1) * z / T; return [p[0] * s, p[1] * s, z]; };
      const skin = [[P[4], P[3], 9], [P[5], P[4], 3], [P[6], P[5], 11]]; // east, the cut corner, south
      for (const [a, b, n] of skin) {
        const mid = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        for (let i = 1; i < n; i++) { const q = mid(i / n); m.edge(pt(q, 1.2), pt(q, T), 3, null, 3e-3); }
        for (let z = 1.2; z < T; z += .72) m.edge(pt(a, z), pt(b, z), 3, null, 3e-3);
      }
      for (const [a, b, n] of skin) for (let z = 1.2, k = 0; z < T - .5; z += .72, k++) { let i = 0; while (i < n) { const run = 1 + Math.floor(m.rnd() * 4), j = Math.min(n, i + run); if (m.rnd() < .68) { const q = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; m.lightOn([pt(q(i / n), z + .05), pt(q(j / n), z + .05), pt(q(j / n), z + .68), pt(q(i / n), z + .68)]); } i = j; } }
      m.edge(pt([0, 2], 0), pt([0, 2], T), 2, null, 4e-3); // the two hands meet
      const C = P.map(([x, y]) => [x * k1, y * k1]), slant = (x) => T + 1.3 + 3 * (x + 2.6 * k1) / (5.2 * k1);
      m.prism(C, T, (x) => slant(x), CR, {});
      for (const i of [1, 2, 3]) for (const [a, b] of [[C[6], C[5]], [C[5], C[4]], [C[4], C[3]]]) { const f = p => [p[0], p[1], T + (slant(p[0]) - T) * i / 4]; m.edge(f(a), f(b), 3, null, 4e-3); }
      m.lightOn([[C[6][0], C[6][1], T + .1], [C[5][0], C[5][1], T + .1], [C[5][0], C[5][1], T + 1], [C[6][0], C[6][1], T + 1]], .1); m.lightOn([[C[4][0], C[4][1], T + .1], [C[3][0], C[3][1], T + .1], [C[3][0], C[3][1], T + 1], [C[4][0], C[4][1], T + 1]], .1); m.lightOn([[C[5][0], C[5][1], T + .1], [C[4][0], C[4][1], T + .1], [C[4][0], C[4][1], T + 1], [C[5][0], C[5][1], T + 1]], .1);
      m.beacon(2, 0, T + 4.6);
      // the shops: bands of glass between the screens
      const screen = (x0, y0, z0, x1, y1, z1) => {
        m.isoBox(x0, y0, z0, x1, y1, z1, SS);
        for (const [side, c, a, b] of [['y', y1, x0, x1], ['x', x1, y0, y1]]) { const n = Math.round((b - a) / .62), s = (b - a) / n; for (let i = 0; i < n; i++) for (let r = 0; r < 3; r++) { const h = a + (i + (r % 2 ? .75 : .25)) * s, z = z0 + (r + .5) * (z1 - z0) / 3; if (h + .2 > b) continue; m.draw(side, c, [[h - .16, z], [h, z + .16], [h + .16, z], [h, z - .16]], 3, true); } }
        m.glow([(x0 + x1) / 2, y1, (z0 + z1) / 2], (x1 - x0) * .42, .42, { core: false, ry: 1.5 });
      };
      const band = (x0, y0, z0, x1, y1, z1) => { m.isoBox(x0, y0, z0, x1, y1, z1, 'glass', { w: 2 }); m.curtain('y', y1, x0, z0, x1, z1, { floors: 1, n: Math.round((x1 - x0) * 2), lit: 1, run: 9, wn: 3, shine: false }); m.curtain('x', x1, y0, z0, y1, z1, { floors: 1, n: Math.round((y1 - y0) * 2), lit: 1, run: 9, wn: 3, shine: false }); };
      band(-10, -3, 0, -3.3, 3, 1.05); screen(-10.4, -3.4, 1.05, -3, 3.4, 2.9); band(-10.2, -3.2, 2.9, -4.2, 2, 3.3); m.onto(-10.4, -3.4, -3, 3.4, 2.9);
      screen(-10.8, -3.6, 3.3, -4.6, 1.8, 5.2); band(-10.4, -3.4, 5.2, -5.4, 1.2, 5.6); m.onto(-10.8, -3.6, -4.6, 1.8, 5.2); m.isoBox(-9.8, -3.2, 5.6, -8.6, -1, 7.4, SS); screen(-8.6, -3.2, 5.6, -5.6, 1.4, 7.4);
      m.isoBox(-11.2, -1, 5.7, -8.6, 2.3, 7.7, '#6f8fae'); m.curtain('y', 2.3, -11.2, 5.7, -8.6, 7.7, { floors: 3, n: 5, glass: '#6f8fae', lit: .9 }); m.curtain('x', -8.6, -1, 5.7, 2.3, 7.7, { floors: 3, n: 5, glass: '#6f8fae', lit: .9 });
      m.hedge(-10.2, 2.35, -3.3, 3.1, 2.9, .5); for (const x of [-9.4, -7.4, -5.4, -3.7]) m.tree(x, 2.75, 2.9, 1.3, .42); m.hedge(-8.3, 1.42, -4.9, 1.74, 5.2, .4);
      m.sign('y', 3.4, -6.7, 1.6, .74, 'BREEZE', { mat: '#c0453f', night: '#ffb9a0', lit: true, gap: .06 });
      // the culture hall
      m.isoBox(3.5, -1.5, 0, 6.4, 1.6, 1.5, 'glass', { w: 2 }); m.curtain('y', 1.6, 3.5, 0, 6.4, 1.5, { floors: 1, n: 7, lit: 1, run: 9 }); m.curtain('x', 6.4, -1.5, 0, 1.6, 1.5, { floors: 1, n: 7, lit: 1, run: 9 });
      m.extrude('y', [[2.9, 1.2], [7.5, 2.1], [9.6, 7.3], [6.4, 4.4], [2.9, 3.3]], -2.5, 2.5, { side: TI, end: TI, sides: [null, '#9bb3bf'] });
      for (const [a, b] of [[[4, 1.42], [3.4, 3.46]], [[5.2, 1.65], [4.4, 3.77]], [[6.4, 1.88], [5.5, 4.12]], [[7.5, 2.1], [6.5, 4.45]], [[3.1, 2.4], [8.2, 3.8]], [[6, 4.25], [8.75, 5.2]]]) m.draw('y', 2.5, [a, b], 3);
      const lean = (y, t) => [7.5 + 2.1 * t, y, 2.1 + 5.2 * t]; for (const y of row(-1.9, 1.9, 7)) m.edge(lean(y, 0), lean(y, 1), 2, null, 4e-3); for (const t of row(.2, .8, 4)) m.edge(lean(-2.5, t), lean(2.5, t), 3, null, 4e-3);
      for (let i = 0; i < 5; i++) for (const s of [0, 1]) if (m.rnd() < .85) m.lightOn([lean(-2.4 + s * 2.4, .02 + i * .2), lean(s * 2.4, .02 + i * .2), lean(s * 2.4, .18 + i * .2), lean(-2.4 + s * 2.4, .18 + i * .2)], .2);
      m.isoBox(-3, -1.8, 0, -2.4, 1.6, 2.2, SS, { w: 2 });
      // the plaza, its bench, trees and the people going in
      m.isoBox(9.4, -2.2, 0, 9.9, 2, .32, 'white', { w: 2 }); for (const x of [-10.8, -8.2, -5.6, -3, 4, 6.6]) m.tree(x, 4.9, 0, 1.9, .6); for (const y of [-3.6, 4.4]) m.tree(10.1, y, 0, 1.9, .6);
      m.walker([[-11.4, 5.9], [8, 5.9]], { s: 1, secs: 40 }); m.walker([[-2, 4], [2.8, 4], [2.8, 3.2], [8.6, 3.2]], { s: 1, coat: '#5f7a8c', secs: 30 }); m.walker([[8.6, 5.6], [8.6, -3.8]], { s: 1, coat: '#8a9a6c', from: .4, secs: 28 }); m.walker([[-9, 4.1], [-3.6, 4.1]], { s: 1, coat: '#caa15a', from: .2, secs: 26 });
      m.vehicle('bus', [[10.5, 5.6], [10.5, -4]], { mat: '#c4574c', s: 1.2, secs: 20, once: true }); m.birds(0, 0, 14, 5, { span: 8 });
    },
  },

  /* Houli District Household Registration Office (Gong'an Rd 90, Taichung): three floors of red-brown tile between white
     piers, under a white roof band that stands taller over the entrance; a stone canopy with gold lettering, a red LED
     ticker over the glass doors, two flags, leopard cat cut-outs and cypresses by the steps. */
  houli: {
    seed: 22,
    build(m) {
      const TILE = '#bf6f56', W = 'white', STO = '#d9d4c8', X = 4.2, Y0 = -1.7, Y = 1.5, F = 1.25, T = 3 * F, M = 1.2;
      m.slab(-X - .8, Y0 - .7, X + .9, Y + 3.7); m.lot([-X - .8, Y, X + .9, Y + 3.7], '#d9b19c', { w: 2 }); m.grid(-X - .8, Y, X + .9, Y + 3.7, 0, .72);
      m.isoBox(-X, Y0, 0, X, Y, T, TILE);
      // the ground floor behind bars, green grilles on the first, cream curtains on the second
      const win = (side, c, h, w, f) => { const z = f * F + .32; m.windowBand(side, c, h - w / 2, z, h + w / 2, z + .72, { n: 2, rows: f === 1 ? 4 : f ? 1 : 3, deep: .06, wall: f === 1 ? 'white' : '#8a857d', glass: f === 0 ? 'glass' : f === 1 ? '#a9cbbd' : '#e3d3b8', shine: f === 0 }); };
      for (let f = 0; f < 3; f++) { for (let k = 0; k < 3; k++) for (const s of [-1, 1]) win('y', Y, s * (M + .5 + k), .64, f); if (f) for (const s of [-1, 1]) win('y', Y, s * .72, .5, f); for (const y of [Y0 + .82, Y - .82]) win('x', X, y, .66, f); }
      for (let k = 0; k < 4; k++) for (const s of [-1, 1]) { const w = k ? .07 : .11; m.isoBox(s * (M + k) - w, Y, 0, s * (M + k) + w, Y + (k ? .08 : .15), T, W, { w: 2, cast: false }); }
      for (const y of [Y0 + .07, (Y0 + Y) / 2, Y - .07]) m.isoBox(X, y - .07, 0, X + .08, y + .07, T, W, { w: 2, cast: false });
      const band = (x0, y0, x1, y1, h) => { m.isoBox(x0, y0, T, x1, y1, T + h, W); m.rect('y', y1, x0, T + h * .36, x1, T + h * .36 + .08, TILE, { w: 3 }); m.rect('x', x1, y0, T + h * .36, y1, T + h * .36 + .08, TILE, { w: 3 }); m.parapetTop(x0, y0, x1, y1, T + h, .13, W); };
      band(-X - .13, Y0 - .13, X + .13, Y + .17, .6);
      { const a = M + .13, y = Y + .17, e = Y + .6, h = T + 1.02; m.isoBox(-a, Y - .75, T + .6, a, y, h, W); m.isoBox(-a, y, T, a, e, h, W); m.rect('y', e, -a, T + .37, a, T + .45, TILE, { w: 3 }); m.rect('x', a, y, T + .37, e, T + .45, TILE, { w: 3 }); m.parapetTop(-a, Y - .75, a, e, h, .13, W); }
      m.rooftopTank(-2.9, Y0 + .85, T + .6, .4, .72, { leg: .34, pipe: false }); m.rooftopTank(2.9, Y0 + .7, T + .6, .32, .6, { leg: .3, pipe: false });
      // the entrance: cheeks, the canopy, air conditioners on it, the ticker, glass doors, steps
      const E = Y + .5; m.isoBox(-1.7, Y, 0, 1.7, Y + 1.5, .1, STO, { w: 2 }); m.isoBox(-1.5, Y, .1, 1.5, Y + 1.2, .2, STO, { w: 2 });
      for (const s of [-1, 1]) m.isoBox(s * 1.06 - .1, Y, .2, s * 1.06 + .1, E, 1.2, STO, { w: 2 });
      m.windowBand('y', Y, -.82, .2, .82, .92, { n: 4, deep: 0, late: 0 }); m.rect('y', Y, -.95, .94, .95, 1.18, '#4a2e2c', { w: 2 }); m.sign('y', Y, 0, .985, .17, '歡迎光臨 後里戶政', { fit: 1.7, mat: '#e0644f', night: '#ff8a6a', lit: true });
      m.isoBox(-1.5, Y, 1.2, 1.5, E + .14, 1.54, STO); m.sign('y', E + .14, 0, 1.285, .185, '臺中市后里區戶政事務所', { mat: '#a87c2c', night: '#e3bd72', fit: 2.6 }); for (const x of [-.4, .2, .8]) m.isoBox(x - .18, Y + .08, 1.54, x + .18, Y + .36, 1.84, W, { w: 2 });
      m.glow([0, E, 1], .9, .7, { core: false }); m.pool(0, Y + 1.6, 1.5, .5);
      // planters with cypresses, the flags, the banner and the cut-outs
      for (const [a, b] of [[-3.3, -1.85], [1.85, 3.3]]) { m.isoBox(a, Y + .2, 0, b, Y + 1, .24, STO, { w: 2 }); m.rect('z', .24, a + .08, Y + .28, b - .08, Y + .92, 'grass', { w: 2 }); }
      for (const [x, h, r] of [[-2.2, 2.2, .32], [-2.9, 1.7, .28], [2.2, 3.2, .4], [2.95, 2.5, .34]]) m.tree(x, Y + .6, .24, h, r, { kind: 'cone' });
      for (const s of [-1, 1]) m.flag(s * 1.25, Y + 1.3, .1, 1.7, { bands: ['#b8474a'], mark: '#3f5684', s: .72, t: .04 });
      m.isoBox(-1.72, Y + 1.15, 0, -1.68, Y + 1.19, 1.3, 'iron', { w: 2, cast: false }); m.isoBox(-1.68, Y + 1.15, .5, -1.4, Y + 1.18, 1.25, '#e2bf62', { w: 2, cast: false });
      const cut = (x, h, c) => { const y = Y + 1.25, P = [[x - .12, .1], [x + .12, .1], [x + .1, .1 + h * .5], [x + .16, .1 + h * .62], [x + .14, .1 + h], [x + .06, .1 + h * .88], [x - .06, .1 + h * .88], [x - .14, .1 + h], [x - .16, .1 + h * .62], [x - .1, .1 + h * .5]]; for (const t of [[0, 1, 2, 9], [9, 2, 3, 8], [8, 3, 5, 6], [3, 4, 5], [8, 6, 7]]) m.face(t.map(i => [P[i][0], y, P[i][1]]), c, { both: true, w: 0 }); m.path(P.map(p => [p[0], y, p[1]]), 2, true); m.path([[x - .05, y, .1 + h * .74], [x - .04, y, .1 + h * .74]], 1); m.path([[x + .04, y, .1 + h * .74], [x + .05, y, .1 + h * .74]], 1); };
      cut(-.86, .66, '#e2ab6c'); cut(.62, .74, '#cfa275'); cut(.98, .58, '#e6c090');
      m.scooter(-3.7, Y + 1.9, 0, .8); m.walker([[-4.6, Y + 2.7], [4.7, Y + 2.7]], { s: .8 }); m.walker([[-3.4, Y + 3.3], [4.5, Y + 3.3]], { s: .8, coat: '#5f7a8c', from: .4 }); m.walker([[.1, Y + 3.2], [.1, Y + 1.7]], { s: .8, coat: '#8a9a6c', secs: 12 }); m.birds(0, 0, 6.6, 3);
    },
  },

  /* Lincoln Memorial: a Doric temple of white marble on a stepped base, columns all round, the seated Lincoln seen
     through the open middle of the front. */
  lincoln: {
    seed: 23,
    build(m) {
      const MB = '#efebe1', MD = '#e3dccd';
      m.slab(-6.9, -4.4, 6.9, 6, { mat: 'grass' }); m.lot([[-2.8, 6], [-2.8, 4.9], [-6.4, 4.7], [-6.4, 4], [6.4, 4], [6.4, 4.7], [2.8, 4.9], [2.8, 6]], 'paving');
      for (let k = 0; k < 4; k++) m.isoBox(-6 + k * .3, -3.6 + k * .3, k * .25, 6 - k * .3, 3.6 - k * .3, (k + 1) * .25, MD, { w: k ? 2 : 1 });
      m.onto(-5.1, -2.7, 5.1, 2.7, 1);
      m.isoBox(-4.4, -2, 1, 4.4, 1.9, 3.7, MD); m.rect('y', 1.9, -1.35, 1, 1.35, 3.6, '#8f8a82', { w: 2 }); m.light('y', 1.9, [[-1.35, 1], [1.35, 1], [1.35, 3.6], [-1.35, 3.6]], 0);
      const L = 'white', l = { w: 2, cast: false }; m.isoBox(-.55, 1.92, 1, .55, 2.36, 1.45, L, l); m.isoBox(-.42, 1.92, 1.45, .42, 2.05, 2.5, L, l); m.isoBox(-.26, 2.05, 1.45, .26, 2.34, 1.72, L, l); m.isoBox(-.24, 2.05, 1.72, .24, 2.2, 2.36, L, l); m.ball(0, 2.14, 2.52, .15, L); for (const s of [-1, 1]) m.isoBox(s * .38 - .1, 2.05, 1.45, s * .38 + .1, 2.36, 1.86, L, l);
      m.columns(row(-4.85, 4.85, 12).map(x => [x, 2.5]), .19, 1, 3.72, MB, { cap: .1 }); m.columns(row(-2, 1.7, 6).map(y => [4.85, y]), .19, 1, 3.72, MB, { cap: .1 });
      m.isoBox(-5.2, -2.85, 3.72, 5.2, 2.85, 4.3, MB); m.isoBox(-5.3, -2.95, 4.3, 5.3, 2.95, 4.42, MB, { w: 2 }); m.draw('y', 2.85, [[-5.2, 4], [5.2, 4]], 3); m.draw('x', 5.2, [[-2.85, 4], [2.85, 4]], 3); for (const x of row(-4.8, 4.8, 12)) m.draw('y', 2.85, [...Iso.ring(x, 4.15, .08, 8)], 3, true);
      m.onto(-5.3, -2.95, 5.3, 2.95, 4.42); m.isoBox(-4.4, -2, 4.42, 4.4, 2, 5.05, MD); for (const x of row(-3.9, 3.9, 13)) m.draw('y', 2, [[x - .2, 4.62], [x, 4.86], [x + .2, 4.62]], 3); m.parapetTop(-4.4, -2, 4.4, 2, 5.05, .12, MD);
      m.steps('y', 3.6, -2.4, 2.4, 0, 4, .25, 1.35, MD); m.glow([0, 2.6, 2.6], 1.7, .7, { core: false }); m.glow([-3.4, 2.7, 2], 1.6, .4, { core: false }); m.glow([3.4, 2.7, 2], 1.6, .4, { core: false }); m.pool(0, 4.8, 2, .5);
      for (const [x, y] of [[-6.2, 5.4], [-4.3, 5.5], [4.3, 5.5], [6.2, 5.4], [6.5, -3.4]]) m.tree(x, y, 0, 1.6, .5); m.hedge(-5.8, 3.68, -2.9, 3.95, 0, .3); m.hedge(2.9, 3.68, 5.8, 3.95, 0, .3);
      m.walker([[-6, 4.4], [6, 4.4]], { s: .72, secs: 32 }); m.walker([[-1, 5.8], [-1, 5.05], [2.2, 5.05]], { s: .72, coat: '#5f7a8c' }); m.birds(0, 0, 6.6, 4);
    },
  },

  /* National Gallery Singapore, seen from the Padang (studioMilou with CPG, 2015): two pale stone monuments side by
     side. Left, the former Supreme Court (1939): a columned portico under a pediment, a copper-green dome and a smaller
     one behind it. Right, the former City Hall (1929): a long colonnade above wide steps. Between them and over their
     roofs the gold filigree veil, which drapes down over the entrance on tree-like columns. */
  nationalgallery: {
    seed: 24,
    build(m) {
      const ST = '#e9e2d2', SD = '#dcd4c1', GOLD = '#d2b06c', CU = '#8fb5a2', DK = '#6f7479', F = 1.4, B = -2.4, T = 2.6;
      m.slab(-6.6, -3, 7.2, 5); m.lot([-6.6, 2.8, 7.2, 3.6], 'road'); m.lot([-6.6, 3.6, 7.2, 5], 'grass');
      const L = [[.2, .52], [.95, 1.35], [1.62, 2.04]];
      const wins = (a, b, n, rows, side = 'y', c = F) => { for (const h of row(a, b, n)) for (const [z0, z1] of rows) m.windowBand(side, c, h - .12, z0, h + .12, z1, { deep: .04, wall: ST, shine: false, rows: 2 }); };
      const loggia = (a, b, n) => { m.rect('y', F, a, .8, b, 2.14, DK, { w: 2 }); m.light('y', F, [[a, .8], [b, .8], [b, 2.14], [a, 2.14]], .1); for (const x of row(a + .06, b - .06, n)) { m.rect('y', F, x - .055, .8, x + .055, 2.14, ST, { w: 2 }); } };
      const block = (a, b) => { m.isoBox(a, B, 0, b, F, T, ST); m.isoBox(a, F, .64, b, F + .06, .74, SD, { w: 2, cast: false }); m.isoBox(a - .1, B - .1, T, b + .1, F + .16, T + .22, ST); m.isoBox(a + .1, B + .1, T + .22, b - .1, F, T + .42, SD, { w: 2 }); };
      // City Hall
      block(.6, 6.5); loggia(1.45, 5.65, 18); wins(.82, 1.2, 2, L); wins(5.9, 6.28, 2, L); wins(1.65, 2.15, 2, [L[0]]); wins(4.95, 5.45, 2, [L[0]]); for (const y of row(B + .4, F - .4, 7)) wins(y, y, 1, L, 'x', 6.5);
      m.door('y', F, 3.35, .8, 3.75, 1.7, { wall: ST, mat: '#8b6a4a', deep: .03 }); m.steps('y', F + .06, 2.35, 4.75, 0, 4, .19, .85, SD);
      // the Supreme Court: wings, and the portico
      block(-5.9, -.5); loggia(-5.65, -4.5, 5); loggia(-1.95, -.75, 5); wins(-5.5, -4.6, 3, [L[0]]); wins(-1.8, -.9, 3, [L[0]]);
      const a = -4.3, b = -2.15, P = F + .72; m.isoBox(a, F + .06, 0, b, P, .74, SD); m.columns(row(a + .15, b - .15, 6).map(x => [x, P - .14]), .075, .74, 2.24, ST); m.isoBox(a, F + .16, 2.24, b, P, 2.5, ST); m.gable(a, F + .16, b, P, 2.5, .62, 'y', ST, { over: .06, wall: ST }); m.draw('y', P, [[a + .35, 2.6], [b - .35, 2.6], [(a + b) / 2, 2.96], [a + .35, 2.6]], 2); m.steps('y', P, a + .55, b - .55, 0, 3, .24, .45, SD);
      // the domes
      const dome = (x, y, z, r) => { m.cyl(x, y, r * 1.12, z, z + r * .16, ST, { w: 2 }); m.cyl(x, y, r * .84, z + r * .16, z + r * .84, SD, { w: 2 }); m.columns(Iso.ring(x, y, r * .98, 16), r * .055, z + r * .16, z + r * .84, ST, { cap: 0 }); m.cyl(x, y, r * 1.1, z + r * .84, z + r, ST, { w: 2 }); m.dome(x, y, r, z + r, r * .95, CU, { ribs: 2, open: .16 }); m.cyl(x, y, r * .16, z + r * 1.93, z + r * 2.25, CU, { n: 16, w: 2 }); m.beam([x, y, z + r * 2.25], [x, y, z + r * 2.6], .04, 'iron'); };
      m.onto(-5.8, B + .1, -.6, F, T + .42); dome(-3.2, -1.7, T + .42, .5); m.isoBox(-4.2, -1, T + .42, -2.2, .9, T + .7, SD, { w: 2 }); dome(-3.2, 0, T + .7, .92);
      // the veil
      const mesh = (x0, y0, x1, y1, z) => { m.isoBox(x0, y0, z, x1, y1, z + .08, GOLD, { w: 1 }); for (let k = x0 + .3; k < x1 - .05; k += .3) m.draw('z', z + .08, [[k, y0], [k, y1]], 3); for (let k = y0 + .3; k < y1 - .05; k += .3) m.draw('z', z + .08, [[x0, k], [x1, k]], 3); };
      mesh(1.2, -1.9, 5.9, .7, T + .52); m.isoBox(3.3, -.95, T + .6, 3.8, -.45, T + .9, SD, { w: 2 }); m.flag(3.55, -.7, T + .9, 1, { bands: ['#c4574c', '#f3efe6'], s: .7 });
      m.isoBox(-.5, B, 0, .6, .5, T, 'glass', { w: 2 }); m.curtain('y', .5, -.5, 0, .6, T, { floors: 4, n: 4, lit: 1, run: 5 });
      const drape = Array.from({ length: 15 }, (_, k) => { const t = k / 14; return [B + (2.8 - B) * t, T + .62 - Math.max(0, t - .74) ** 2 * 15]; });
      m.extrude('x', [...drape, ...drape.slice().reverse().map(([y, z]) => [y, z - .08])], -.78, .86, GOLD, { smooth: true }); for (const x of row(-.5, .58, 5)) m.path(drape.map(([y, z]) => [x, y, z + 2e-3]), 3); for (const [y, z] of drape.slice(1, -1)) m.path([[-.78, y, z + 2e-3], [.86, y, z + 2e-3]], 3);
      for (const x of [-.3, .4]) { m.beam([x, 2.05, 0], [x, 2.05, 1.5], .09, GOLD, { w: 2 }); for (const [dx, dy] of [[-.22, -.3], [.22, -.3], [-.2, .28], [.2, .28]]) m.beam([x, 2.05, 1.5], [x + dx, 2.05 + dy, 2.55 - dy * 1.1], .05, GOLD); }
      m.glow([.1, 1.7, 1.5], 1.2, .8, { core: false }); m.pool(.1, 2.3, 1.3, .6); m.glow([-3.2, .9, T + 1.3], 1.2, .5, { core: false });
      // rain trees on the Padang, people, a bus
      for (const [x, h] of [[-5.8, 1.7], [-3.4, 1.5], [-.9, 1.6], [2, 1.5], [4.4, 1.7], [6.5, 1.5]]) m.tree(x, 4.3, 0, h, .62);
      m.vehicle('bus', [[-6.1, 3.25], [6.6, 3.25]], { mat: '#c4574c', s: 1, secs: 17, once: true }); m.walker([[-6.3, 2.45], [6.9, 2.45]], { s: .62, secs: 34 }); m.walker([[6.85, 2.5], [6.85, -2.6]], { s: .62, coat: '#5f7a8c', from: .5 }); m.walker([[4.9, 2.6], [1.2, 2.6]], { s: .62, coat: '#caa15a', from: .3, secs: 20 }); m.birds(-1, 0, 6, 4);
    },
  },

  /* Marina Bay Sands, seen from the bay (Safdie Architects, 2010): three hotel towers in a row, each on two legs that
     splay apart at the foot, under the SkyPark, which lies across all three like a ship and runs on past the north one.
     In front: the low white roofs of the halls, the promenade, the bay, and the lotus of the ArtScience Museum. */
  marinabay: {
    seed: 25,
    build(m) {
      const END = '#dcdcd6', HULL = '#ecebe4', GL = '#93adbb', H = 9, TW = [[-7.9, -5.1], [-2.9, -.1], [2.1, 4.9]], Y0 = -8.4, Y1 = 8;
      m.slab(-3, -9, 7.6, 8.7); m.lot([4.4, -9, 7.6, 8.7], 'water');
      const curve = (f) => Array.from({ length: 7 }, (_, k) => { const z = k * .8; return [f(Math.pow(Math.max(0, 1 - z / 4.8), 1.6)), z]; });
      for (const [a, b] of TW) {
        const east = curve(t => -.6 - 1.7 * t), west = curve(t => .15 - 1.7 * t);
        m.extrude('y', [...west, [.15, H], [-.6, H], ...east.slice().reverse()], a, b, END, { smooth: true });
        m.isoBox(-1.6, a + .15, 0, .1, b - .1, 1.4, 'glass', { w: 2, cast: false }); m.curtain('y', b - .1, -1.6, 0, .1, 1.4, { floors: 2, n: 4, lit: 1, run: 5, shine: false });
        m.isoBox(.1, a, 0, .85, b, H, { top: END, left: END, right: GL }); m.curtain('x', .85, a, .95, b, H, { floors: 22, n: 9, glass: GL, lit: .66, run: 3, wn: 3, wf: 3 }); for (const z of row(1.4, 8, 5)) m.draw('y', b, [[.1, z], [.85, z]], 3);
      }
      // the SkyPark: a hull in two steps, a pool along the bay side, palms, the open deck at the north end
      const wide = y => { const d = Math.min(y - Y0, Y1 - y); return d > 2.4 ? 1 : .28 + .72 * Math.sin(Math.max(0, d) / 2.4 * Math.PI / 2); };
      const ys = [0, .15, .5, 1, 1.7, 2.4].map(d => Y0 + d).concat([2.4, 1.7, 1, .5, .15, 0].map(d => Y1 - d)), boat = k => ys.map(y => [.2 + k * wide(y), y]).concat(ys.slice().reverse().map(y => [.2 - k * wide(y), y]));
      m.prism(boat(.95), H, H + .24, HULL, { smooth: true }); m.prism(boat(1.25), H + .24, H + .56, HULL, { smooth: true }); const D = H + .56; m.onto(-1, -6.5, 1.4, 6, D);
      m.rect('z', D, .92, -6.2, 1.34, 3.2, 'water', { w: 2 }); m.rect('z', D, -.6, 5.2, 1, 7.2, 'wood', { w: 2 }); for (const y of row(5.5, 6.9, 5)) m.draw('z', D, [[-.6, y], [1, y]], 3);
      for (let k = 0; k < 9; k++) m.tree(k % 2 ? -.1 : .45, -6.4 + k * 1.2, D, .8, .3); m.isoBox(-.6, 3.6, D, .5, 4.7, D + .42, HULL, { w: 2 }); m.windowBand('x', .5, 3.7, D + .06, 4.6, D + .34, { n: 4, deep: 0 }); m.beacon(.2, Y1 - .4, D + .2);
      for (const [a, b] of TW) m.glow([.85, (a + b) / 2, H - .2], 1.5, .5, { core: false });
      // the halls: curved white roofs, glass toward the promenade
      for (const [a, b] of [[-8.3, -5.6], [-5.2, -2.3], [-1.9, 1.3]]) { m.isoBox(1.8, a, 0, 3.5, b, .8, END); m.windowBand('x', 3.5, a + .15, .05, b - .15, .7, { n: 8, deep: 0, late: 0 }); m.extrude('x', Array.from({ length: 11 }, (_, k) => { const t = k / 10; return [a - .1 + (b - a + .2) * t, .8 + .62 * Math.sin(Math.PI * t)]; }), 1.65, 3.75, HULL, { smooth: true }); for (const x of row(2.05, 3.35, 4)) m.path(Array.from({ length: 11 }, (_, k) => { const t = k / 10; return [x, a - .1 + (b - a + .2) * t, .802 + .62 * Math.sin(Math.PI * t)]; }), 3); }
      // the ArtScience Museum: ten fingers of a hand, or the petals of a lotus, on a round pool
      const X = 4.4, Y = 5.6; m.cyl(X, Y, 1.55, 0, .1, END, { w: 2 }); m.patch('z', .1, Iso.ring(X, Y, 1.35, 32), 'water', { w: 2 }); m.cyl(X, Y, .3, .1, .55, HULL, { n: 20, w: 2 });
      for (const k of [6, 5, 7, 4, 8, 3, 9, 2, 0, 1]) {
        const a = k * .6283 + .5, h = 1.05 + [.9, .35, .15, .3, .55, 1, 1.2, 1.1, .95, 1][k], q = (r, w, z) => [-1, 1].map(s => [X + Math.cos(a) * r - Math.sin(a) * w * s, Y + Math.sin(a) * r + Math.cos(a) * w * s, z]);
        const rows = [q(.2, .1, .3), q(.72, .24, .42 + h * .16), q(1.12, .33, .42 + h * .52), q(1.32, .33, h + .3)], inner = q(.82, .27, h + .42), foot = q(.24, .1, .5);
        for (let i = 0; i < 3; i++) m.face([rows[i][0], rows[i][1], rows[i + 1][1], rows[i + 1][0]], HULL, { both: true });
        m.face([rows[3][0], rows[3][1], inner[1], inner[0]], GL, { both: true, w: 2 }); m.face([foot[0], foot[1], inner[1], inner[0]], '#d9d8d0', { both: true });
        for (const s of [0, 1]) { m.face([foot[s], rows[1][s], rows[2][s], inner[s]], HULL, { both: true }); m.face([rows[2][s], rows[3][s], inner[s]], HULL, { both: true }); m.path([rows[0][s], rows[1][s], rows[2][s], rows[3][s]], 2); m.path([foot[s], inner[s]], 2); }
      }
      m.glow([X, Y, .8], 1.5, .8, { core: false });
      for (const y of row(-8.4, 2.6, 8)) m.tree(4.08, y, 0, 1.15, .36, { kind: 'palm' }); for (const y of row(-7.6, 3, 5)) m.lampPost(4.2, y, 0, .6, { r: .8 });
      m.ripples(4.8, -8.6, 7.2, 8.2, 0, 16); m.vehicle('boat', [[6.4, 7.6], [6.4, -8.2]], { mat: '#a9714c', s: 1.15, secs: 26 });
      m.walker([[3.95, -8.4], [3.95, 3.6]], { s: .72, secs: 32 }); m.walker([[3.75, 3], [3.75, -8]], { s: .72, coat: '#5f7a8c', from: .4, secs: 36 }); m.birds(2, 0, 11.5, 4, { span: 7 });
    },
  },

  /* Gardens by the Bay: the Supertree Grove (Grant Associates, 2012), steel trunks covered in plants that open into wide
     wiry crowns, with the yellow skyway hung between them; behind it the Flower Dome (WilkinsonEyre), a long low glass
     shell under a row of white steel arches. */
  gardensbay: {
    seed: 26,
    build(m) {
      const GLA = '#abc9c8', PINK = '#b98aa3', HI = '#cfa9bd';
      m.slab(-7.6, -6.2, 6.8, 7.2, { mat: 'grass' }); m.lot([-7.6, .75, 6.8, 1.5], 'paving'); m.lot([1.7, 1.5, 2.8, 7.2], 'paving', { w: 0 }); m.lot(Iso.ring(2.2, 3.9, 1.25, 24), 'paving', { w: 2 });
      // the Flower Dome: glass between white arches that stand a little outside it
      const X = -1.3, Y = -2.7, A = 5.6, BB = 2.9, H = 3; m.prism(Iso.ring(X, Y, A + .12, 40, BB + .12), 0, .16, 'concrete', { smooth: true });
      m.loft(X, Y, Iso.ring(0, 0, A, 56, BB), [0, .14, .28, .42, .56, .7, .82, .92, 1].map(t => [.16 + H * Math.sin(t * Math.PI / 2), Math.cos(t * Math.PI / 2) * (t === 1 ? 0 : 1)]), GLA, { smooth: true });
      for (const f of row(-.86, .86, 11)) { const w = Math.sqrt(1 - f * f), P = Array.from({ length: 21 }, (_, k) => { const a = k / 20 * Math.PI; return [X + A * f, Y + BB * w * 1.01 * Math.cos(a), .16 + H * w * 1.01 * Math.max(0, Math.sin(a))]; }); m.path(P, 1); }
      for (const t of [.2, .42, .66]) { const c = Math.cos(t * Math.PI / 2) * 1.004, z = .16 + H * 1.004 * Math.sin(t * Math.PI / 2); m.path(Array.from({ length: 40 }, (_, k) => { const a = k / 40 * Math.PI * 2; return [X + A * c * Math.cos(a), Y + BB * c * Math.sin(a), z]; }), 3, true); }
      m.glow([X - 2, Y + 1.6, 1.2], 2.2, .75, { core: false }); m.glow([X + 1, Y + 1.7, 1.2], 2.4, .8, { core: false }); m.glow([X + 3.6, Y + 1.2, 1], 1.8, .7, { core: false });
      m.isoBox(4.4, -3.6, 0, 5.6, -1.9, .6, 'glass', { w: 2 }); m.windowBand('y', -1.9, 4.45, .05, 5.55, .55, { n: 4, deep: 0, late: 0 }); m.windowBand('x', 5.6, -3.55, .05, -1.95, .55, { n: 5, deep: 0, late: 0 }); m.isoBox(4.2, -3.8, .6, 5.85, -1.65, .74, 'white');
      // the skyway, part of the way round the tallest tree
      const GX = 2.2, GY = 3.9, R = 2.7, arc = (r, z) => Array.from({ length: 17 }, (_, k) => { const a = .15 + k / 16 * 3; return [GX + r * Math.cos(a), GY + r * Math.sin(a), z]; });
      const lo = arc(R - .1, 0), hi = arc(R + .16, 0);
      for (let k = 0; k < 16; k++) { const q = (P, z) => [P[k], P[k + 1]].map(p => [p[0], p[1], z]); m.face([...q(lo, 2.12), ...q(hi, 2.12).reverse()], '#e3bb57', { both: true }); m.face([...q(hi, 2.0), ...q(hi, 2.12).reverse()], '#e3bb57', { out: [Math.cos(.15 + (k + .5) / 16 * 3), Math.sin(.15 + (k + .5) / 16 * 3), 0] }); }
      for (const [r, z] of [[R - .1, 2.12], [R + .16, 2.12], [R + .16, 2.0]]) m.path(arc(r, z), z > 2.05 ? 2 : 1); m.path(arc(R + .16, 2.38), 3); for (const p of arc(R + .16, 0)) m.edge([p[0], p[1], 2.12], [p[0], p[1], 2.38], 3, null, 3e-3);
      // the Supertrees: the tallest in the middle, six around it
      const TREE = [[GX, GY, 4.7, 1.35]]; for (let k = 0; k < 6; k++) { const a = k * 1.0472 + .35; TREE.push([GX + Math.cos(a) * R, GY + Math.sin(a) * R, 2.9 + (k * 2 % 3) * .4, 1]); }
      TREE.sort((a, b) => a[0] + a[1] - b[0] - b[1]).forEach(([x, y, h, r], i) => {
        m.loft(x, y, Iso.ring(0, 0, 1, 16), [[0, .3], [h * .3, .2], [h * .62, .17], [h * .72, .24]], '#93a684', { smooth: true, w: 2 });
        for (let k = 0; k < 9; k++) { const z = h * (.08 + k * .066), a = -Math.PI / 4 + (k % 3 - 1) * .9 + Math.PI / 2; m.ball(x + Math.cos(a) * .2, y + Math.sin(a) * .2, z, .1, k % 3 ? 'leaf' : PINK, { w: 3 }); }
        const at = (a, t) => { const rr = .24 + (r - .24) * Math.pow(t, .8); return [x + rr * Math.cos(a), y + rr * Math.sin(a), h * (.72 + .28 * Math.pow(t, 1.25))]; }, n = 16;
        m.loft(x, y, Iso.ring(0, 0, 1, n), [0, .35, .7, 1].map(t => [h * (.72 + .28 * Math.pow(t, 1.25)), .24 + (r - .24) * Math.pow(t, .8)]), PINK, { ribs: 1, smooth: true, top: HI, w: 2 });
        const c = [x, y, h + 1e-3]; for (let k = 0; k < n; k++) { const a = -Math.PI / 4 + k / n * Math.PI * 2, e = [x + r * Math.cos(a), y + r * Math.sin(a), h + 1e-3]; m.edge([x + (e[0] - x) * .3, y + (e[1] - y) * .3, h + 1e-3], e, 3, null, 3e-3); } for (const q of [.3, .66]) m.path(Iso.ring(x, y, r * q, 20).map(p => [...p, h + 1e-3]), 3, true);
        m.glow([x, y, h], r * 1.15, .7, { core: false, ry: r * .75 }); m.glow([x, y, h * .3], .8, .4, { core: false, ry: h * .3 });
      });
      for (const [x, y, r] of [[-6.6, 2.6, .5], [-4.8, 4.8, .6], [-3, 2.8, .45], [-2.4, 6.2, .55], [6.2, 2.3, .4]]) m.bush(x, y, r * .7, r * 1.2, r * .8); for (const [x, y] of [[-6.8, 5.8], [-1, 5.2], [6.2, -5.2], [-7, -5.4]]) m.tree(x, y, 0, 1.6, .5);
      m.walker([[-7.2, 1.12], [6.5, 1.12]], { s: .72, secs: 36 }); m.walker([[-1.5, 1.3], [-6.8, 1.3]], { s: .72, coat: '#5f7a8c', from: .3 }); m.walker([[2.2, 6.9], [2.2, 5.4]], { s: .72, coat: '#caa15a', secs: 12 }); m.birds(0, 0, 7, 4, { span: 6 });
    },
  },

  /* The Coconut Club, 269 Beach Road: the corner unit of a whitewashed two-storey shophouse terrace. Upstairs tall
     windows with sage-green frames and balustrades between cream louvred shutters; downstairs the open front under a
     dark green awning with white lettering, high tables on red clay tiles, fig trees in white pots, and an arch in the
     side wall. The neighbour on the left has green shutters. */
  coconutclub: {
    seed: 27,
    build(m) {
      const W = 'white', TER = '#c98668', SAGE = '#a3b592', CREAM = '#e6dcc0', LOUV = '#b1c2a4', AWN = '#66795f', CLAY = '#cc8468', F = 1.2, B = -3, IN = .3, FL = 1.7, T = 3.4, X0 = -4.4, XM = -1.6, X1 = 2.4;
      m.slab(X0 - .7, B - .6, X1 + 1.4, 4.4); m.lot([X0 - .3, F, X1 + .3, 3], CLAY, { w: 2 }); m.grid(X0 - .3, F, X1 + .3, 3, 0, .42);
      const PINK = warm('#d8a58c'), FLOOR = warm('#d9c3ab');
      // the terrace: the ground floor set back behind piers, the upper floor over it, a cornice, a clay roof
      m.isoBox(X0, B, 0, X1, IN, FL, { top: W, left: PINK, right: W }); m.rect('z', 0, X0, IN, X1, F, FLOOR); m.isoBox(X0, B, FL, X1, F, T, W);
      for (const x of [X0, XM - .13, X1 - .26]) m.isoBox(x, F - .26, 0, x + .26, F, FL, W, { w: 2 }); m.isoBox(X1 - .16, IN, 0, X1, F - .26, FL, W, { w: 2 });
      m.isoBox(X0 - .02, F, FL - .06, X1 + .04, F + .07, FL + .08, W, { w: 2, cast: false }); m.isoBox(X0 - .04, B, T, X1 + .08, F + .14, T + .13, W);
      m.gable(X0, B, X1 - .06, F, T + .13, .85, 'x', TER, { over: .06, wall: W }); for (const x of row(X0 + .1, X1 - .15, 25)) m.path([[x, F + .06, T + .11], [x, (B + F) / 2, T + .98], [x, B, T + .13]], 3); m.isoBox(X0 - .06, (B + F) / 2 - .06, T + .94, X1, (B + F) / 2 + .06, T + 1.04, W, { w: 2, cast: false });
      for (const x of [X0 + .1, XM, X1 - .12]) { m.rect('y', F, x - .1, FL + .08, x + .1, T, W, { w: 2 }); m.isoBox(x - .14, F, T - .18, x + .14, F + .06, T - .08, W, { w: 2, cast: false }); }
      const shut = (side, c, a, z0, b, z1, col) => { m.isoBox(...(side === 'y' ? [a, c, z0, b, c + .05, z1] : [c, a, z0, c + .05, b, z1]), col, { w: 2, cast: false }); for (const z of row(z0 + .1, z1 - .1, 9)) m.draw(side, c + .05, [[a + .05, z], [b - .05, z]], 3); };
      const win = (x, col) => { const a = FL + .3, b = T - .36; m.windowBand('y', F, x - .27, a, x + .27, b, { n: 2, rows: 3, deep: .05, wall: SAGE, lit: true }); m.draw('y', F, [[x - .33, a - .05], [x + .33, a - .05], [x + .33, b + .05], [x - .33, b + .05]], 2, true); for (const s of [-1, 1]) shut('y', F, x + s * .49 - .15, a - .02, x + s * .49 + .15, b + .02, col); m.rail([[x - .27, F + .08, a], [x + .27, F + .08, a]], .42, { gap: .09 }); };
      win(-.65, CREAM); win(1.3, CREAM); win(-3.72, LOUV); win(-2.35, LOUV);
      // the side wall: shuttered windows, an arch and a second awning
      for (const y of [-.2, -1.9]) { m.windowBand('x', X1, y - .24, FL + .35, y + .24, T - .45, { n: 2, rows: 3, deep: .05, wall: W, lit: true }); for (const s of [-1, 1]) shut('x', X1, y + s * .4 - .13, FL + .33, y + s * .4 + .13, T - .43, W); }
      m.archWindow('x', X1, .42, 0, .92, 1.25, { wall: W, glass: '#c4a58c', deep: .08, late: 0 }); m.windowBand('x', X1, -2.5, .35, -.75, 1.25, { n: 4, deep: .07, wall: W, late: 0 }); const aw = (x0, y0, x1, y1, side, col, n) => { const zt = FL - .14, zb = zt - .3, d = .72; const e = side === 'y' ? [[x0, y0, zt], [x1, y0, zt], [x1, y0 + d, zb], [x0, y0 + d, zb]] : [[x0, y1, zt], [x0, y0, zt], [x0 + d, y0, zb], [x0 + d, y1, zb]]; m.face(e, col, { both: true, w: 1 }); const f = [e[3], e[2], [e[2][0], e[2][1], zb - .26], [e[3][0], e[3][1], zb - .26]]; m.face(f, col, { both: true, w: 1 }); if (side === 'y') m.face([[x1, y0, zt], [x1, y0 + d, zb], [x1, y0 + d, zb - .26], [x1, y0, zb - .26]], col, { both: true, w: 2 }); for (let i = 1; i < n; i++) { const t = i / n, g = (a, b) => a.map((v, k) => v + (b[k] - v) * t); m.edge(g(e[0], e[1]), g(e[3], e[2]), 3, null, 3e-3); } m.casts.push([[[x0, y0], [x1, y0], [x1, y0 + d], [x0, y0 + d]], zb - .26, zt]); };
      aw(X1, -2.6, X1, -.65, 'x', AWN, 6);
      // the lit room downstairs: a pink wall, shelves, the counter, hanging lamps
      m.rect('y', IN, XM + .2, .72, X1 - .3, .77, warm('#b98468'), { w: 2 }); for (const x of row(XM + .5, X1 - .6, 7)) m.rect('y', IN, x - .07, .77, x + .07, .98, [SAGE, CREAM, TER][Math.floor(m.rnd() * 3)], { w: 2 }); m.isoBox(XM + .3, IN, 0, -.2, IN + .24, .6, warm('#b98468'), { w: 2, cast: false });
      m.windowBand('y', IN, X0 + .4, .1, XM - .3, 1.3, { n: 4, deep: 0, late: .3 }); m.light('y', IN, [[XM + .13, .02], [X1 - .16, .02], [X1 - .16, 1.4], [XM + .13, 1.4]], .1, { soft: true });
      for (const x of [-.9, .4, 1.6]) m.glow([x, F - .4, 1.2], .9, .7, { core: false }); m.pool(.4, 2, 2, .55);
      aw(X0 + .1, F + .07, XM - .15, F, 'y', '#dfdac8', 6); aw(XM + .08, F + .07, X1 - .02, F, 'y', AWN, 9); m.sign('y', F + .8, .4, FL - .64, .15, 'THE COCONUT CLUB', { mat: '#f4f1e6', night: '#f4e9cf', fit: 2.3 });
      // high tables, people on stools, figs in white pots, the menu board, a palm by the kerb
      for (const [x, y] of [[-.75, 2.3], [1.15, 2.2], [-3.2, 2.25]]) { m.beam([x, y, 0], [x, y, .62], .07, 'iron'); m.isoBox(x - .42, y - .2, .62, x + .42, y + .2, .68, 'wood', { w: 2 }); for (const s of [-1, 1]) { m.cyl(x + s * .28, y + .42, .1, .36, .41, 'wood', { n: 12, w: 2 }); m.beam([x + s * .28, y + .42, 0], [x + s * .28, y + .42, .36], .03, 'iron'); m.sit(x + s * .28, y + .42, .41, .56, ['#b8735c', '#5f7a8c', '#caa15a', '#8a9a6c'][Math.floor(m.rnd() * 4)]); } }
      for (const [x, y, h] of [[X1 + .55, 1, 1.5], [-1.75, 1.75, 1.15]]) { m.cyl(x, y, .15, 0, .32, W, { n: 16, w: 2 }); m.tree(x, y, .3, h, .3, { kind: 'tall' }); }
      m.isoBox(1.9, 3.15, 0, 2.3, 3.2, .7, 'wood', { w: 2 }); m.rect('y', 3.2, 1.95, .1, 2.25, .62, '#4c5450', { w: 2 }); for (const z of [.5, .4, .3]) m.draw('y', 3.2, [[2, z], [2.18, z]], 3);
      m.tree(X0 + .1, 3.8, 0, 3.7, .78, { kind: 'palm' }); m.tree(X1 + 1, -2.6, 0, 1.9, .5);
      m.walker([[-4.6, 3.75], [3.4, 3.75]], { s: .92, secs: 26 }); m.walker([[3.3, 4], [3.3, -3]], { s: .92, coat: '#5f7a8c', from: .4 }); m.birds(-1, 0, 5.4, 3);
    },
  },

  /* Lucha Loco, 15 Duxton Hill: a pre-war corner shophouse. Upstairs three tall windows with navy louvred shutters, the
     right one under an arched fanlight; downstairs a navy band with the name over the five-foot way, rattan lanterns,
     and dark wood windows into a yellow room. On the corner side the garden: a teak deck under string lights, a long
     table, banana palms in planters, and a cactus garden at the entrance. */
  luchaloco: {
    seed: 28,
    build(m) {
      const W = 'white', NAVY = '#4d5c80', TER = '#c98668', DW = '#7d6350', TEAK = '#c79a72', CB = '#d3cec4', RAT = warm('#dba06c'), YEL = warm('#e2c06c'), F = 1, B = -3, IN = .3, FL = 2.05, T = 3.8, X0 = -3.4, X1 = 1.6, DX = 4.7, Y0 = -2.7, Y1 = 1.5;
      m.slab(X0 - .7, B - .6, DX + .6, 3.6); m.lot([X0 - .7, 2.6, DX + .6, 3.6], 'road');
      m.isoBox(X0, B, 0, X1, IN, FL, { top: W, left: YEL, right: W }); m.lot([X0, IN, X1, F], '#d9a88c', { w: 2 }); m.isoBox(X0, B, FL, X1, F, T, W);
      for (const x of [X0, X1 - .26]) m.isoBox(x, F - .26, 0, x + .26, F, FL, W, { w: 2 });
      m.isoBox(X0 - .02, F, FL - .02, X1 + .04, F + .08, FL + .12, W, { w: 2, cast: false }); m.isoBox(X0 - .05, B, T, X1 + .08, F + .16, T + .14, W); for (const x of row(X0 + .15, X1 - .1, 18)) m.isoBox(x - .045, F, T - .14, x + .045, F + .1, T, W, { w: 3, cast: false });
      m.gable(X0, B, X1 - .06, F, T + .14, .9, 'x', TER, { over: .06, wall: W }); for (const x of row(X0 + .1, X1 - .15, 19)) m.path([[x, F + .06, T + .11], [x, (B + F) / 2, T + 1.04], [x, B, T + .14]], 3); m.isoBox(X0 - .06, (B + F) / 2 - .06, T + 1, X1, (B + F) / 2 + .06, T + 1.1, W, { w: 2, cast: false });
      // upstairs: shutters swung out from the wall
      const win = (x, arch) => {
        const a = FL + .32, b = T - (arch ? .62 : .42); if (arch) m.archWindow('y', F, x - .3, b, x + .3, b + .32, { wall: W, fan: true, deep: .03, w: 2 });
        m.windowBand('y', F, x - .3, a, x + .3, b, { n: 2, rows: 3, deep: .05, wall: '#7d6350' });
        for (const s of [-1, 1]) { const q = x + s * .32, e = x + s * .6, y = F + .24, P = [[q, F, a], [e, y, a], [e, y, b], [q, F, b]]; m.face(P, NAVY, { both: true, w: 2 }); for (const t of row(.08, .92, 10)) m.edge([q + (e - q) * .14, F + (y - F) * .14, a + (b - a) * t], [q + (e - q) * .86, F + (y - F) * .86, a + (b - a) * t], 3, null, 3e-3); }
      };
      win(-2.55, false); win(-1, false); win(.6, true);
      for (const y of [-.7, -2.1]) { m.windowBand('x', X1, y - .26, FL + .35, y + .26, T - .5, { n: 2, rows: 3, deep: .05, wall: '#7d6350' }); for (const s of [-1, 1]) { m.isoBox(X1, y + s * .42 - .13, FL + .33, X1 + .05, y + s * .42 + .13, T - .48, NAVY, { w: 2, cast: false }); for (const z of row(FL + .43, T - .58, 9)) m.draw('x', X1 + .05, [[y + s * .42 - .09, z], [y + s * .42 + .09, z]], 3); } }
      // the band with the name, the rooms behind the dark windows, papel picado
      m.isoBox(X0 + .05, F, FL - .4, X1 - .05, F + .06, FL - .02, NAVY, { w: 2, cast: false }); m.sign('y', F + .06, -.9, FL - .29, .19, 'LUCHA LOCO', { mat: '#f4f1e6', night: '#ffe2b0', gap: .12, lit: true });
      const room = (a, b) => { m.windowBand('y', IN, a, .45, b, 1.4, { n: Math.round((b - a) / .42), rows: 2, deep: .06, wall: '#7d6350', glass: '#d8bd78', late: .05 }); for (let x = a, k = 0; x < b - .06; x += .15, k++) m.patch('y', IN, [[x, 1.56], [x + .13, 1.56], [x + .13, 1.47], [x + .065, 1.42], [x, 1.47]], ['#5a9a98', '#c4574c', '#f3efe6', '#6b9a6e'][k % 4], { w: 3 }); }; room(-2.7, -.75); room(.25, 1.2);
      m.rect('y', IN, -.6, .02, .1, 1.5, warm('#a477b5'), { w: 1 }); m.light('y', IN, [[-.6, .02], [.1, .02], [.1, 1.5], [-.6, 1.5]], .1);
      for (const x of [-2.75, -1, .75]) { m.edge([x, F - .3, FL], [x, F - .3, 1.5], 2, null, .2); m.ball(x, F - .3, 1.36, .13, RAT); m.glow([x, F - .3, 1.36], .8, .9); } m.pool(-.8, 1.4, 2.2, .55);
      m.isoBox(-2.3, F - .1, .62, -1.6, F + .24, .68, '#7d6350', { w: 2 }); m.beam([-1.95, F + .07, 0], [-1.95, F + .07, .62], .06, 'iron'); m.cyl(-1.95, F + .5, .11, .34, .4, 'wood', { n: 12, w: 2 }); m.beam([-1.95, F + .5, 0], [-1.95, F + .5, .34], .03, 'iron'); m.sit(-1.95, F + .5, .4, .56, '#e6e0d2');
      for (const x of [X0 + .5, X0 + .85]) { m.cyl(x, F + .3, .12, 0, .26, 'soil', { n: 12, w: 2 }); m.bush(x, F + .3, .6, .22, .4); }
      // the garden: a teak deck, concrete benches, posts and string lights
      m.isoBox(X1, Y0, 0, DX, Y1, .14, TEAK); for (const y of row(Y0 + .3, Y1 - .3, 12)) m.draw('z', .14, [[X1, y], [DX, y]], 3);
      m.isoBox(X1 + .1, Y0, .14, DX - .42, Y0 + .36, .46, CB, { w: 2 }); m.isoBox(DX - .42, Y0, .14, DX, Y1, .46, CB, { w: 2 }); m.onto(X1, Y0, DX - .42, Y1, .14);
      const PO = [[DX - .2, Y1 - .15], [DX - .2, Y0 + .18]]; for (const [x, y] of PO) m.beam([x, y, .46], [x, y, 2.9], .09, '#7d6350', { w: 2 });
      const wire = (p, q) => { const at = t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t - Math.sin(t * Math.PI) * .38]; m.path(Array.from({ length: 13 }, (_, k) => at(k / 12)), 2); for (let k = 1; k < 9; k++) { const c = at(k / 9); m.ball(c[0], c[1], c[2] - .07, .055, warm('#f0d9a8'), { w: 3 }); m.glow([c[0], c[1], c[2] - .07], .34, .95); } };
      wire([X1, -.1, 2.85], [...PO[0], 2.85]); wire([X1, -1.6, 2.85], [...PO[1], 2.85]); wire([...PO[1], 2.85], [...PO[0], 2.85]); wire([X1, -.9, 2.95], [...PO[0], 2.85]);
      // the long table and the people round it, tacos between them
      const X = 3.05; for (const s of [-1, 1]) m.isoBox(X + s * .64 - .13, -2, .14, X + s * .64 + .13, .7, .42, TEAK, { w: 2 }); m.isoBox(X - .36, -2, .62, X + .36, .7, .68, TEAK, { w: 2 }); for (const y of [-1.85, .55]) for (const s of [-1, 1]) m.beam([X + s * .28, y, .14], [X + s * .28, y, .62], .05, '#7d6350');
      for (const [s, y, c] of [[-1, -1.6, '#caa15a'], [-1, -.7, '#b8735c'], [-1, .3, '#4f6390'], [1, -1.6, '#6d6a68'], [1, -.7, '#8a9a6c'], [1, .3, '#e6e0d2']]) m.sit(X + s * .64, y, .42, .56, c);
      for (const [y, c] of [[-1.6, '#8fae6c'], [-.7, '#e2c06c'], [0, '#cf8069'], [.35, '#e2c06c']]) m.cyl(X, y, .12, .68, .72, c, { n: 12, w: 3, cast: false }); m.glow([X, -.6, 1.2], 2, .4, { core: false });
      for (const [x, y] of [[X1 + .4, Y1 - .35], [X1 + .4, -1.1], [X1 + .4, Y0 + .75]]) { m.isoBox(x - .2, y - .2, .14, x + .2, y + .2, .5, CB, { w: 2 }); m.tree(x, y, .5, 1.45, .46, { kind: 'palm' }); }
      // the cactus garden, the big tree behind
      m.lot([X1 + .15, Y1, DX, Y1 + .85], '#e2d3b2', { w: 2 }); const CAC = '#7fa384'; for (const [x, dy, h] of [[2, .5, 1.05], [2.6, .32, .6], [3.2, .58, 1.3], [3.8, .35, .7], [4.35, .55, .5]]) { const y = Y1 + dy; m.cyl(x, y, .16, 0, .26, '#c08263', { n: 14, w: 2 }); m.cyl(x, y, .09, .26, .2 + h, CAC, { n: 12, w: 2 }); m.dome(x, y, .09, .2 + h, .09, CAC, { n: 12, steps: 3, w: 2 }); if (h > .9) for (const s of [-1, 1]) { m.beam([x, y, .5 + s * .08], [x + s * .22, y, .5 + s * .08], .1, CAC, { w: 2 }); m.cyl(x + s * .22, y, .06, .48 + s * .08, .82 + s * .1, CAC, { n: 10, w: 2 }); } }
      m.tree(X0 - .25, B - .1, 0, 4.9, 1.05);
      m.walker([[-3.9, 2.2], [5, 2.2]], { s: .92, secs: 28 }); m.walker([[5, 2.3], [5, -3]], { s: .92, coat: '#5f7a8c', from: .4 }); m.walker([[-2.6, F - .1], [1, F - .1]], { s: .92, coat: '#e6e0d2', secs: 18, from: .6 }); m.vehicle('car', [[-3.6, 3.15], [4.7, 3.15]], { mat: '#8fae6c', s: 1.35, secs: 13, once: true }); m.birds(0, -.5, 6, 3);
    },
  },

  /* ANDO MUSEUM, Honmura, Naoshima (Tadao Ando, 2013): a wooden house about a hundred years old with a concrete box built
     inside it. From the street: a small tiled gate with a white noren between tan earth walls, a maple in the yard, and
     the house behind, burnt cedar boards under grey tiles, a skylight on its ridge. */
  andomuseum: {
    seed: 31,
    build(m) {
      const TILE = '#90949a', CEDAR = '#6d6561', EARTH = '#dcbd92', PLAS = 'white', DW = '#5c534d';
      m.slab(-4.9, -4.3, 4.9, 3.5); m.lot([-4.9, 2.35, 4.9, 3.5], 'road'); m.lot([-4.5, -3.9, 4.5, 1.7], 'paving'); m.lot([-4.9, 2.05, 4.9, 2.35], 'paving');
      // the house: a lower lean-to roof along the yard, the main roof over it, the skylight on the ridge
      m.isoBox(-1.5, -3.5, 0, 3.5, 0, 2.3, CEDAR); planks(m, 'y', 0, -1.5, 3.5, 0, 1.7); planks(m, 'x', 3.5, -3.5, 0, 0, 2.3);
      m.tileRoof(-1.5, -3.5, 3.5, 0, 2.3, 1.35, 'x', TILE, { over: .3, clip: [.4, .34], wall: PLAS, gap: .24 });
      m.isoBox(.55, -2.05, 3.5, 1.55, -1.45, 3.86, 'steel', { w: 2 }); m.rect('y', -1.45, .62, 3.56, 1.48, 3.82, 'glass', { w: 2 }); m.light('y', -1.45, [[.62, 3.56], [1.48, 3.56], [1.48, 3.82], [.62, 3.82]], .1); m.rect('z', 3.86, .62, -1.98, 1.48, -1.52, 'glass', { w: 2 }); m.light('z', 3.86, [[.62, -1.98], [1.48, -1.98], [1.48, -1.52], [.62, -1.52]], .1); m.glow([1.05, -1.75, 3.9], 1.2, .5, { core: false });
      const eave = (x0, x1, y0, y1, z0, z1) => { m.face([[x0, y1, z0], [x1, y1, z0], [x1, y0, z1], [x0, y0, z1]], TILE, { both: true, w: 1 }); m.face([[x0, y1, z0], [x1, y1, z0], [x1, y1, z0 - .09], [x0, y1, z0 - .09]], m.tone(TILE, 'l'), { both: true, w: 2 }); m.face([[x1, y1, z0], [x1, y0, z1], [x1, y0, z1 - .09], [x1, y1, z0 - .09]], m.tone(TILE, 'r'), { both: true, w: 2 }); for (const x of row(x0 + .24, x1 - .24, Math.round((x1 - x0) / .24) - 1)) m.edge([x, y1, z0], [x, y0, z1], 3, null, 3e-3); m.casts.push([[[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z0 - .09, z1]); };
      eave(-1.7, 2.2, 0, .75, 1.55, 1.95);
      m.windowBand('y', 0, -1.1, .45, -.1, 1.25, { n: 5, deep: .05, wall: DW, late: .2 }); m.windowBand('y', 0, .4, .05, 1.5, 1.4, { n: 3, deep: .08, wall: DW, late: .1 });
      for (const y of [-2.6, -1.2]) m.windowBand('x', 3.5, y - .32, .75, y + .32, 1.45, { n: 4, deep: .05, wall: DW, late: .4 });
      // the wing that comes forward to the street
      m.isoBox(2.2, 0, 0, 3.7, 1.75, 1.75, CEDAR); planks(m, 'y', 1.75, 2.2, 3.7, 0, 1.75); planks(m, 'x', 3.7, 0, 1.75, 0, 1.75); m.tileRoof(2.2, -.1, 3.7, 1.75, 1.75, .55, 'y', TILE, { over: .16, wall: CEDAR, gap: .22 }); m.rect('y', 1.75, 2.5, .95, 2.72, 1.3, PLAS, { w: 2 });
      // the street wall, tiled on top, and the gate
      for (const [a, b] of [[-4.5, -3.05], [-1.05, 2.2]]) { m.isoBox(a, 1.72, 0, b, 1.98, 1.1, EARTH); for (const z of [.3, .52, .74]) m.draw('y', 1.98, [[a, z], [b, z]], 3); m.isoBox(a, 1.7, 0, b, 2.02, .12, 'concrete', { w: 2, cast: false }); m.tileRoof(a, 1.72, b, 1.98, 1.1, .18, 'x', TILE, { over: .07, wall: EARTH, gap: .2, cap: .05 }); }
      m.isoBox(-4.5, -3.9, 0, -4.25, 1.72, .95, EARTH); m.tileRoof(-4.5, -3.9, -4.25, 1.6, .95, .18, 'y', TILE, { over: .1, wall: EARTH, gap: .2, cap: .05 });
      m.lot([-2.95, 1.7, -1.15, 2.35], 'concrete');
      for (const x of [-3.05, -1.25]) { m.isoBox(x, 1.7, 0, x + .2, 1.98, 2.02, DW, { w: 2 }); m.isoBox(x + .02, 1.3, 0, x + .18, 1.48, 2.02, DW, { w: 2 }); }
      m.isoBox(-2.85, 1.76, 0, -1.25, 1.8, .62, DW, { w: 2 }); for (const x of row(-2.7, -1.4, 10)) m.draw('y', 1.8, [[x, .06], [x, .58]], 3);
      m.isoBox(-3.05, 1.74, 1.78, -1.05, 1.94, 2.02, DW, { w: 2 }); const N = 1.98; m.rect('y', N, -2.84, .72, -1.26, 1.78, '#f3eee2', { w: 2 });
      m.patch('y', N, [[-2.84, .78], [-1.8, .78], [-1.42, 1.16], [-1.26, 1.5], [-1.95, 1.36], [-2.5, 1.12]], '#aaa59c'); for (const x of [-2.45, -2.05, -1.65]) m.draw('y', N, [[x, .72], [x, 1.6]], 3); m.light('y', N, [[-2.84, .72], [-1.26, .72], [-1.26, 1.78], [-2.84, 1.78]], .2, { soft: .55 });
      m.tileRoof(-3.1, 1.25, -1, 2, 2.05, .38, 'x', TILE, { over: .17, wall: PLAS, gap: .2 });
      m.lamp('y', 1.98, -.8, 1.35, { r: .8 }); m.pool(-2.05, 2.5, 1.3, .5); m.pool(.4, .9, 1.4, .4);
      m.tree(-.35, .95, 0, 3.3, .72, { mat: '#b3bd83' }); m.tree(-3.7, .3, 0, 2, .5); m.bush(-3.6, -1.6, .4, .55, .45); m.bush(-2.7, -3.1, .55, .7, .6); m.tree(4.25, -3.4, 0, 1.9, .5); m.bush(4.1, -1.8, .25, .3, .28);
      m.cat(1.35, 1.85, 1.32, .42);
      m.walker([[-4.6, 2.85], [4.6, 2.85]], { s: .95, secs: 27 }); m.walker([[4.5, 3.15], [-1.9, 3.15], [-2.05, 2.2]], { s: .95, coat: '#5f7a8c', secs: 24, from: .4 }); m.birds(0, -.5, 5.4, 3);
    },
  },

  /* Naoshima New Museum of Art (Tadao Ando, 2025), on the hill over Honmura: one storey above the ground and two below.
     A long dark metal roof with three-cornered skylights over a black plaster wall; at the north end the cafe, all glass under
     the gable, and its terrace; at the other a concrete box with plants on its roof, where the way up comes in. */
  naoshimanew: {
    seed: 32,
    build(m) {
      const CON = '#d3cec4', ROOF = '#868c94', BLACK = '#77797c', PEB = '#c3b59f', X0 = -4.2, X1 = 3, B = -2.9, F = 1, E = 1.75, H = 1.05, M = (B + F) / 2;
      m.slab(-6.2, -4.7, 5.8, 4.3, { mat: 'grass' });
      m.lot([[-6.2, 3.1], [-3.4, 3.1], [-3.4, 1.9], [-2.2, 1.9], [-2.2, 4.3], [-6.2, 4.3]], 'paving'); m.lot([-2.2, F, 2.2, 1.75], 'paving');
      m.isoBox(X0, B, 0, X1, F, E, { top: CON, left: BLACK, right: CON });
      m.tileRoof(X0, B, X1, F, E, H, 'x', ROOF, { over: .5, gap: .46, cap: false, wall: CON });
      // the skylights lie in the near slope
      const s = H / ((F - B) / 2), up = (x, y) => [x, y, E + H - s * (y - M) + .035];
      for (const [x, y, d] of [[-3, -.35, 1], [-.9, .2, -1], [1.3, -.3, 1]]) { const P = [up(x - .42, y - .3 * d), up(x + .5, y - .3 * d), up(x + .5 * d, y + .42 * d)]; m.face(P, 'glass', { on: true, both: true, w: 1 }); m.lightOn(P, .15); m.glow(up(x + .1, y), .7, .4, { core: false }); }
      // the black wall, its slots and the way in
      for (const x of row(X0 + .9, X1 - .9, 7)) m.draw('y', F, [[x, 0], [x, E - .2]], 3);
      m.windowBand('y', F, -2.9, .15, -1.7, 1.2, { n: 2, deep: .18, wall: CON, late: 0 }); m.windowBand('y', F, -.6, .85, 1.7, 1.1, { n: 4, deep: .1, wall: CON, late: .2 });
      m.isoBox(-1.25, 1.75, 0, 2.2, 1.95, .62, PEB); pebbles(m, 'y', 1.95, -1.25, 2.2, 0, .62); m.hedge(-1, 2.05, 2.1, 2.5, 0, .42);
      // the cafe under the gable: concrete piers, glass up to the roof, a terrace with tables
      const Z = y => E + H - s * Math.abs(y - M); m.rect('x', X1, B + .45, 0, F - .45, 1.42, 'glass'); m.patch('x', X1, [[B + .45, 1.56], [F - .45, 1.56], [F - .45, Z(F - .45) - .12], [M, Z(M) - .14], [B + .45, Z(B + .45) - .12]], 'glass', { w: 2 });
      m.light('x', X1, [[B + .45, .02], [F - .45, .02], [F - .45, 1.42], [B + .45, 1.42]], 0); m.light('x', X1, [[B + .45, 1.56], [F - .45, 1.56], [F - .45, Z(F - .45) - .12], [M, Z(M) - .14], [B + .45, Z(B + .45) - .12]], .1);
      m.draw('x', X1, [[B + .45, 0], [B + .45, 1.42], [F - .45, 1.42], [F - .45, 0]], 2); for (const y of row(B + .95, F - .95, 5)) { m.draw('x', X1, [[y, 0], [y, 1.42]], 2); m.draw('x', X1, [[y, 1.56], [y, Z(y) - .13]], 2); }
      for (const y of [B + .02, M + .75, F - .4]) m.isoBox(X1, y, 0, X1 + .4, y + .38, Z(y + (y < M ? 0 : .38)) - .1, CON, { w: 2 });
      m.isoBox(X1, B - .2, 0, 5.2, F + .3, .16, 'paving'); m.onto(X1 + .4, B - .2, 5.2, F + .3, .16); m.rail([[X1 + .1, F + .26, .16], [5.16, F + .26, .16], [5.16, B - .16, .16]], .4, { gap: .42 });
      for (const [x, y] of [[4.15, .55], [4.55, -.75], [4.05, -1.9]]) { m.cyl(x, y, .27, .5, .55, 'white', { n: 16, w: 2 }); m.beam([x, y, .16], [x, y, .5], .05, 'iron'); for (const [i, j] of [[-.42, 0], [.42, 0]]) { m.isoBox(x + i - .11, y + j - .11, .16, x + i + .11, y + j + .11, .38, 'white', { w: 2, cast: false }); } } m.sit(4.55 - .42, -.75, .38, .6, '#b8735c'); m.sit(4.15 + .42, .55, .38, .6, '#5f7a8c');
      m.pool(4.2, -.6, 1.6, .5); m.pool(-2.2, 1.5, 1.2, .5);
      // the concrete box with its garden on top, and the wall along the way up
      m.isoBox(-5.7, -1.4, 0, -3.4, 2.5, 1.25, CON); m.formwork('y', 2.5, -5.7, -3.4, 0, 1.25); m.parapetTop(-5.7, -1.4, -3.4, 2.5, 1.25, .16, CON, { floor: 'leaf' }); m.isoBox(-5.2, -1, 1.25, -4.3, -.1, 1.85, 'white', { w: 2 }); m.hedge(-5.35, .4, -3.8, 1.05, 1.2, .3); m.hedge(-5.35, 1.5, -3.8, 2.1, 1.2, .26);
      m.windowBand('y', 2.5, -4.35, 0, -3.65, 1, { deep: .16, wall: CON, late: 0 }); m.isoBox(-3.4, 2.3, 0, -3.2, 4.1, .5, CON); m.formwork('x', -3.2, 2.3, 4.1, 0, .5);
      for (const [x, y, h, r] of [[-5.7, -3.4, 2.5, .75], [-3.6, -4.25, 2.2, .65], [-1.4, -4.2, 2.6, .72], [.9, -4.25, 2.3, .65], [3.2, -4.15, 2.7, .75], [5.3, -3.3, 2.1, .6], [1.9, 3.7, 1.7, .55]]) m.tree(x, y, 0, h, r); m.hedge(3.3, 2.3, 5.5, 2.8, 0, .4); m.bush(-.3, 3.3, .3, .5, .34); m.bush(.9, 3.6, .28, .42, .3); m.tree(-1.4, 3.8, 0, 1.5, .5);
      m.walker([[-2.7, 4.1], [-2.7, 2.2], [1.9, 1.4]], { s: .8, secs: 22 }); m.walker([[-6, 3.6], [-2.6, 3.6]], { s: .8, coat: '#5f7a8c', secs: 16, from: .5 }); m.walker([[3.6, .8], [3.6, -2.6]], { s: .8, coat: '#caa15a', secs: 20, from: .3 }); m.birds(-1, -1, 4.8, 4);
    },
  },

  /* Benesse House Museum, Naoshima (Tadao Ando, 1992): a hotel and a museum in one, on the high ground over the sea. A tall
     block of rough stone with one great square window; on its left two floors of rooms behind their balconies; on its
     right the round gallery, a wide low drum of concrete with a glass cone for its skylight. A lawn in front, the hill behind. */
  benesse: {
    seed: 33,
    build(m) {
      const CON = '#d3cec4', STONE = '#d5c6ab', F = .5;
      m.slab(-6.2, -4.3, 5.9, 4, { mat: 'grass' });
      m.lot([[-1.5, F], [1.2, F], [1.2, 1.4], [-1.5, 1.4]], 'paving'); m.lot([[-1.5, 1.4], [-.4, 1.4], [-4.4, 4], [-6, 4]], 'paving');
      // the hill
      for (const [x, y, r, h] of [[-5.4, -3.5, 1, 1.1], [-3.8, -3.7, 1.2, 1.5], [-2, -3.9, 1.3, 2], [0, -3.9, 1.4, 2.5], [2, -3.9, 1.35, 2.2], [3.9, -3.8, 1.2, 1.6], [5.2, -3.4, .8, 1]]) { m.bush(x, y, h * .8, r, h, { leaf: .17, near: -.7 }); m.casts.push([[[x - r * .6, y - .3], [x + r * .6, y - .3], [x + r * .6, y + .4], [x - r * .6, y + .4]], 0, h * 1.3]); }
      // the rooms: floors and piers, the glass set back behind the balconies
      m.isoBox(-5.4, -2.6, 0, -1.9, -.5, 2.2, { top: CON, left: 'white', right: CON }); for (let k = 0; k < 2; k++) for (let i = 0; i < 4; i++) { const x = -5.3 + i * .86; m.windowBand('y', -.5, x + .05, .14 + k * 1.05, x + .76, .98 + k * 1.05, { n: 2, deep: .04, wall: 'white', lit: .85, late: .06 + ((i * 3 + k * 2) % 5) * .1 }); }
      for (const z of [0, 1.02, 2.1]) m.isoBox(-5.5, -.5, z, -1.9, -.12, z + .1, CON, { w: 2 }); for (const x of row(-5.5, -2.05, 5)) m.isoBox(x, -.5, .1, x + .1, -.12, 2.1, CON, { w: 2, cast: false }); m.isoBox(-5.6, -2.7, 2.2, -1.9, -.06, 2.34, CON);
      for (const z of [.12, 1.14]) m.rail([[-5.45, -.14, z - .02], [-1.95, -.14, z - .02]], .3, { gap: .29 });
      // the stone block: the square window over the door
      m.isoBox(-1.9, -2.9, 0, 1.4, F, 3.9, STONE); const no = (x, z) => x > -.85 && x < .8 && (z < 1.2 || z > 1.45) && z < 3; rubble(m, 'y', F, -1.9, 1.4, 0, 3.9, no); rubble(m, 'x', 1.4, -2.9, F, 0, 3.9); m.parapetTop(-1.9, -2.9, 1.4, F, 3.9, .26, STONE);
      m.windowBand('y', F, -.75, 1.45, .75, 2.95, { n: 3, bars: [.34], deep: .24, wall: CON, late: 0 }); m.windowBand('y', F, -.75, 0, .75, 1.15, { n: 3, deep: .24, wall: CON, late: 0 });
      for (const [x, z, r, v] of [[-1.6, .7, .36, .7], [-1.3, 1.7, .26, .5], [1.15, 1.9, .22, .55]]) m.bush(x, F + .06, z, r * .8, v * .8, { near: .25 });
      // the round gallery and its glass cone
      const DX = 3.3, DY = -1.3, R = 2.25, DH = 1.7; m.cyl(DX, DY, R, 0, DH, CON, { n: 48 }); for (const z of [.57, 1.13]) m.path(Iso.ring(DX, DY, R, 48).map(p => [...p, z]), 3, true); for (const a of row(-.6, 2.2, 13)) m.edge([DX + (R + .01) * Math.cos(a), DY + (R + .01) * Math.sin(a), 0], [DX + (R + .01) * Math.cos(a), DY + (R + .01) * Math.sin(a), DH], 3, null, 2e-3); m.cyl(DX, DY, .92, DH, DH + .14, CON, { w: 2 });
      m.loft(DX, DY, Iso.ring(0, 0, .84), [[DH + .14, 1], [DH + 1.45, 0]], 'glass', { smooth: true, ribs: 4 }); m.glow([DX, DY, DH + .6], 1.5, .7, { core: false });
      for (let i = 1; i < 7; i++) { const a = i * Math.PI / 12, b = a + Math.PI / 12, q = t => [DX + .84 * Math.cos(t - Math.PI / 12), DY + .84 * Math.sin(t - Math.PI / 12), DH + .16]; m.lightOn([q(a), q(b), [DX, DY, DH + 1.44]], .1); }
      // the window by the door of the gallery, bent like the wall
      { const a = 2.02, b = 1.62, q = (t, z) => [DX + (R + .012) * Math.cos(t), DY + (R + .012) * Math.sin(t), z], P = [q(a, .02), q(b, .02), q(b, 1.15), q(a, 1.15)]; m.face(P, 'glass', { both: true, w: 2, bias: .22 }); m.lightOn(P.map(p => [p[0] + .12, p[1] + .12, p[2] + .12]), .1); m.edge(q((a + b) / 2, .02), q((a + b) / 2, 1.15), 2, null, .3); }
      // the wall that leads across the lawn, the terrace, the garden
      m.prism([[-5.3, 3.5], [-5.1, 3.66], [-1.4, 1.36], [-1.6, 1.2]], 0, .42, CON); for (const t of row(.06, .94, 12)) { const p = [-5.1 + 3.7 * t, 3.66 - 2.3 * t]; m.edge([...p, .02], [...p, .3], 2, null, .01); }
      m.pool(0, 1.2, 1.8, .55); m.pool(-3.6, .8, 1.5, .3); m.bush(5, 1.5, .34, .55, .4); m.bush(5.5, 1, .4, .4, .45); m.tree(5.1, 3, 0, 1.7, .55); m.tree(-5.5, 1.3, 0, 1.7, .55); m.bush(2.2, .85, .2, .3, .22);
      m.walker([[-4.9, 3.85], [-.7, 1.2], [1.6, 1.1]], { s: .8, secs: 24 }); m.walker([[4.4, 3.2], [.4, 2.2], [.4, .9]], { s: .8, coat: '#5f7a8c', secs: 26, from: .5 }); m.birds(0, -1, 5.8, 4);
    },
  },

  /* Hiroshi Sugimoto Gallery: Time Corridors, in Benesse House Park, Naoshima (Tadao Ando, 2006; the gallery 2022): the
     long low hotel by the shore, one of Ando's few in wood. Two floors of rooms with balconies towards the sea under one
     silver roof, on a stone-faced bank; before them the gallery's lounge, a concrete frame full of glass, a pond and a lawn with pines. */
  sugimoto: {
    seed: 34,
    build(m) {
      const CON = '#d3cec4', WOOD = '#c0a68a', SIL = '#c9cdd0', Z = 1.05, X0 = -4.7, X1 = 5, B = -3.1, F = -1.1, FL = .95, PINE = '#7f9c7a';
      m.slab(-6.2, -4, 6.1, 4.5, { mat: 'grass' });
      // the bank, and the rooms on it
      m.isoBox(-6.2, -4, 0, 6.1, -.55, Z, { top: 'grass', left: '#c9bfae', right: 'grass' }); rubble(m, 'y', -.55, -6.2, 6.1, 0, Z);
      m.isoBox(X0, B, Z, X1, F, Z + FL * 2 + .1, { top: CON, left: WOOD, right: WOOD }); planks(m, 'x', X1, B, F, Z, Z + FL * 2 + .1, .2); m.windowBand('x', X1, -2.4, Z + .3, -1.8, Z + 1.6, { n: 1, rows: 2, deep: .06, wall: WOOD, late: .3 });
      const n = 11, w = (X1 - X0) / n; for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) m.windowBand('y', F, X0 + i * w + .09, Z + k * FL + .08, X0 + (i + 1) * w - .07, Z + k * FL + .86, { n: 2, deep: .05, wall: WOOD, lit: .7 });
      for (const z of [Z, Z + FL]) { m.isoBox(X0 - .05, F, z - .03, X1 + .05, F + .34, z + .05, CON, { w: 2 }); m.face([[X0, F + .33, z + .05], [X1, F + .33, z + .05], [X1, F + .33, z + .3], [X0, F + .33, z + .3]], '#c5d5d6', { both: true, w: 2 }); for (let i = 1; i < n; i++) m.edge([X0 + i * w, F + .34, z + .05], [X0 + i * w, F + .34, z + .3], 2, null, 3e-3); }
      m.tileRoof(X0, B, X1, F, Z + FL * 2 + .1, .62, 'x', SIL, { over: .42, wall: WOOD, gap: .3, cap: false });
      // the gallery's lounge: a frame of concrete, tall glass behind it, open at its end
      const G = 1.3, H = 1.7, L0 = -4.3, L1 = 1.1, L2 = 2.6; m.isoBox(L0, -.55, 0, L1, G - .55, H, CON); m.isoBox(L0 - .1, -.6, H, L2, G + .1, H + .16, CON); m.onto(L0 - .1, -.6, L2, G + .1, H + .16);
      m.windowBand('y', G - .55, L0 + .2, 0, L1 - .1, H - .08, { n: 9, deep: .06, wall: CON, late: 0, shine: true }); for (const x of [...row(L0 - .02, L1 - .08, 8), L2 - .18]) m.isoBox(x, G - .12, 0, x + .13, G + .06, H, CON, { w: 2 });
      m.lot([L0 - .2, G - .55, L2, G + .4], 'paving'); m.formwork('x', L1, -.5, G - .55, 0, H); m.pool(-1.6, 1.9, 2.4, .6);
      // the pond, its kerb, a path along it
      m.lot([[-5.3, 2.05], [1.7, 2.05], [2.2, 2.6], [1.8, 3.6], [-.2, 4.1], [-4.6, 4.1], [-5.6, 3.4]], 'water', { w: 1 }); m.ripples(-5, 2.3, 1.6, 3.9, 0, 12);
      for (const [x, y, r] of [[-5.3, 2.5, .26], [-4.4, 4, .22], [.9, 3.85, .24], [2.05, 3.05, .3], [1.75, 2.15, .18]]) m.rock(x, y, 0, r, r * .9);
      m.lot([[2.2, 1.7], [2.9, 1.7], [4.9, 4.5], [4.1, 4.5]], 'paving');
      // pines on the lawn, the woods behind
      const pine = (x, y, h, r) => { m.beam([x, y, 0], [x + .1, y - .05, h * .8], .1, 'wood', { w: 2 }); for (const [i, j, t, k] of [[-.42, .1, .55, .62], [.45, -.1, .68, .6], [.05, 0, .92, .72]]) m.bush(x + i * r, y + j * r, h * t, r * k, r * .26, { mat: PINE }); m.casts.push([[[x - r * .6, y - r * .5], [x + r * .6, y - r * .5], [x + r * .6, y + r * .5], [x - r * .6, y + r * .5]], h * .55, h]); };
      pine(4.5, 1.1, 2.4, .95); pine(5.45, 3.7, 1.7, .65); pine(-5.6, 1, 2, .8);
      for (const [x, y, h, r] of [[-5.6, -3.4, 1.7, .6], [-4.2, -3.75, 1.5, .5], [5.7, -3.2, 1.7, .5]]) m.tree(x, y, Z, h, r); for (const x of [-3, -1.4, .2, 1.8, 3.4, 4.7]) m.bush(x, -3.8, Z + .7, .75, .85);
      m.bush(3.5, -.1, .3, .4, .34); m.bush(5.5, -.1, .3, .45, .36); m.bush(4.6, 3, .18, .24, .2);
      m.walker([[-5.4, 1.72], [2.3, 1.72], [4.3, 4.2]], { s: .72, secs: 28 }); m.walker([[-3.8, 1], [2.3, 1]], { s: .72, coat: '#5f7a8c', secs: 20, from: .4 }); m.birds(-1, -1, 5, 4);
    },
  },

  /* Lee Ufan Museum, Naoshima (Tadao Ando, 2010): half under the ground, in a small valley that opens to the sea. A long
     concrete wall before a square of pale gravel, with one tall thin pole; behind the wall a corridor open to the sky, and a
     three-cornered court cut into the hill. */
  leeufan: {
    seed: 35,
    build(m) {
      const CON = '#d3cec4', H = 1.75, GR = '#e6e2d9', TREE = '#8ea57e';
      m.slab(-6, -4.8, 5.8, 4.3, { mat: 'grass' });
      // the hill behind, and the slope at its end
      m.isoBox(-6, -4.8, 0, 2.2, -.3, H - .1, 'grass'); m.face([[2.2, -4.8, H - .1], [2.2, -.3, H - .1], [4.9, -.3, 0], [4.9, -4.8, 0]], 'grass', { both: true, w: 1 }); m.face([[2.2, -.3, 0], [2.2, -.3, H - .1], [4.9, -.3, 0]], 'grass', { both: true, w: 0 });
      // the long wall with its corridor, the second wall, the three-cornered court
      m.well([[-5.1, -1.35], [1.7, -1.35], [1.7, -.35], [-5.1, -.35]], H - .1, .8, { wall: CON, floor: GR, rim: .1, lit: .15, soft: .55 });
      m.isoBox(-5.7, -.3, 0, 3.5, 0, H, CON); m.formwork('y', 0, -5.7, 3.5, 0, H); m.formwork('x', 3.5, -.3, 0, 0, H);
      m.isoBox(-4.9, -1.6, H - .1, 1.8, -1.36, H + .24, CON, { w: 1 });
      m.well([[-4.8, -1.95], [1.3, -1.95], [-1.7, -4.4]], H - .1, 1.05, { wall: CON, floor: GR, rim: .16, lit: .1, soft: .55 });
      // the gravel square: the pole, young trees; the way in along a low wall, with its steps
      m.lot([-5.7, 0, 2.6, 3.6], GR, { w: 1 }); for (let k = 60; k--;) { const x = -5.5 + 7.9 * m.rnd(), y = .2 + 3.2 * m.rnd(); m.draw('z', 0, [[x, y], [x + .07, y]], 3); }
      m.isoBox(1.15, 1.5, 0, 1.31, 1.66, 5.3, CON);
      for (const [x, y, h] of [[-3.7, 2.7, 1.8], [-2.9, 3.2, 1.6], [-4.7, 2.2, 1.7]]) { m.beam([x, y, 0], [x, y, h * .6], .05, 'wood', { w: 2 }); m.bush(x, y, h * .8, .4, h * .24, { mat: TREE }); m.casts.push([Iso.ring(x, y, .32, 10), h * .55, h]); }
      m.lot([2.6, 2.35, 5.8, 2.95], 'paving'); m.isoBox(3.9, 1.95, 0, 5.8, 2.2, 1.15, CON); m.formwork('y', 2.2, 3.9, 5.8, 0, 1.15);
      for (let k = 0; k < 4; k++) m.isoBox(4 + k * .28, 2.35, k * .13, 5.8, 2.95, (k + 1) * .13, CON, { w: 2, cast: k === 3 });
      m.windowBand('y', 0, 2.4, 0, 2.95, 1.35, { deep: .2, wall: CON, glass: '#8b8f90', shine: false, late: 0 }); m.pool(2.7, .6, 1, .5);
      // the woods round it
      for (const [x, y, z, r, h] of [[-5.5, -4.2, H, .8, .9], [-4.2, -4.5, H, .75, .8], [-.1, -4.5, H, .7, .75], [1.3, -4.3, H, .8, .9], [3, -4.3, .9, .85, 1], [4.6, -3.9, .3, .8, .9], [5.2, -2.6, .1, .65, .75], [3.1, -2.7, 1.1, .5, .5]]) { m.bush(x, y, z + h * .7, r, h); m.casts.push([Iso.ring(x, y, r * .7, 8), z, z + h * 1.4]); }
      for (const [x, y, r] of [[-5.6, 4, .45], [-4.4, 4.05, .4], [.4, 4, .34], [4.6, .9, .5], [5.4, .3, .55], [4.4, 3.8, .38]]) m.bush(x, y, r * .6, r, r * .7);
      m.walker([[5.6, 2.65, .52], [4.9, 2.65, .52], [3.9, 2.65, 0], [2.4, 2.4, 0], [-1.6, 1.2, 0]], { s: .78, secs: 30 }); m.walker([[-4.6, .8], [2.6, .6]], { s: .78, coat: '#5f7a8c', secs: 26, from: .5 }); m.birds(-1.5, -1, 5, 4);
    },
  },

  /* Chichu Art Museum, Naoshima (Tadao Ando, 2004): "the museum in the earth". All that shows of it on its hill over the
     sea are the places where light goes in: a square court planted with horsetails, a three-cornered one with broken stone, a
     long slit, a white square, a frame of glass, a glass pyramid. */
  chichu: {
    seed: 36,
    build(m) {
      const CON = '#d3cec4', H = 1.7, hill = [[-5.4, -2.2], [-4.6, -3.7], [-2, -4.1], [1.6, -4], [4.4, -3.6], [5.4, -2], [5.3, .6], [4.2, 2.1], [1.2, 2.7], [-2.4, 2.8], [-4.7, 2.1], [-5.5, .3]];
      m.slab(-6.3, -4.8, 6.3, 4.7, { mat: 'grass' }); m.lot([-6.3, 3.9, 6.3, 4.7], 'water'); m.ripples(-6, 3.95, 6, 4.6, 0, 12);
      m.loft(0, -.3, hill.map(([x, y]) => [x, y + .3]), [[0, 1.08], [H * .6, 1.045], [H, 1]], 'grass', { smooth: true }); m.path(hill.map(p => [...p, H]), 1, true);
      const base = { wall: CON, rim: .14, edge: CON };
      // the square court: horsetails in rows; the three-cornered one: broken stone
      const sq = m.well([[-4.4, -.1], [-2.6, -.1], [-2.6, 1.7], [-4.4, 1.7]], H, .72, { ...base, floor: 'leaf', lit: .1, soft: .5 });
      for (let i = 0; i < 9; i++) for (let k = 0; k < 9; k++) { const x = -4.34 + i * .21 + m.rnd() * .08, y = -.02 + k * .2 + m.rnd() * .08, a = sq(x, y), b = sq(x, y, .26); if (b[0] < -2.66 && b[1] < 1.64 && a[0] < -2.66 && a[1] < 1.64 && b[0] > -4.3 && b[1] > 0) m.draw('z', H, [a, b], 2); }
      const tri = m.well([[-.5, 1.9], [2.7, 1.9], [1.5, -.9]], H, .75, { ...base, floor: '#d9d2c4', lit: .15, soft: .5 });
      for (let k = 170; k--;) { const [x, y] = tri(-.5 + 3.2 * m.rnd(), -.9 + 2.8 * m.rnd()), hole = (p, q) => q < 1.82 && p - 1.5 < (q + .9) * .428 - .08 && 1.5 - p < (q + .9) * .714 - .08; if (hole(x, y) && hole(x - .75, y - .75)) m.draw('z', H, [[x, y], [x + .07, y - .03], [x + .1, y + .04]], 2); }
      // the slit, the white square
      m.well([[-2.05, .75], [-.55, .75], [-.55, 1.15], [-2.05, 1.15]], H, .9, { ...base, floor: 'white', lit: .2 }); m.well([[-1.9, -2.9], [-.5, -2.9], [-.5, -1.5], [-1.9, -1.5]], H, .42, { ...base, wall: 'white', edge: 'white', floor: 'white', lit: 0, soft: .75 });
     
      // the frame of glass round a planted roof, and the pyramid
      const R = (a, b, c, d, mat, o) => m.rect('z', H, a, b, c, d, mat, o), glass = m.tone('glass', 't'), leaf = m.tone('leaf', 't'); R(3, -1.9, 4.9, 1.1, m.tone(CON, 't'), { w: 1 }); R(3.14, -1.76, 4.76, .96, glass, { w: 2 }); R(3.42, -1.48, 4.48, .68, leaf, { w: 2 }); R(3.72, -.95, 4.18, .15, m.tone(CON, 't'), { w: 2 }); R(3.8, -.87, 4.1, .07, glass, { w: 2 });
      for (const y of row(-1.5, .7, 8)) for (const x of [[3.14, 3.42], [4.48, 4.76]]) m.draw('z', H, [[x[0], y], [x[1], y]], 2); for (const P of [[3.14, -1.76, 4.76, -1.48], [3.14, .68, 4.76, .96], [3.14, -1.48, 3.42, .68], [4.48, -1.48, 4.76, .68], [3.8, -.87, 4.1, .07]]) m.light('z', H, [[P[0], P[1]], [P[2], P[1]], [P[2], P[3]], [P[0], P[3]]], .1);
      R(.5, -3.5, 2.3, -1.7, m.tone(CON, 't'), { w: 1 }); R(.64, -3.36, 2.16, -1.84, leaf, { w: 2 }); const pyr = [[-.46, -.46], [.46, -.46], [.46, .46], [-.46, .46]]; m.loft(1.4, -2.6, pyr, [[H + .02, 1], [H + .72, 0]], 'glass'); m.lightOn([[.94, -2.14, H + .02], [1.86, -2.14, H + .02], [1.4, -2.6, H + .72]], .05); m.lightOn([[1.86, -3.06, H + .02], [1.86, -2.14, H + .02], [1.4, -2.6, H + .72]], .05); m.glow([1.4, -2.6, H + .3], 1.1, .6, { core: false });
      // the hill's green, and the concrete way in at its foot
      for (const [x, y, r] of [[-5.1, -2.9, .7], [-3.6, -3.7, .75], [-2.2, -4, .6], [3.1, -3.75, .7], [4.6, -3.1, .75], [5.6, -1.4, .55]]) { m.bush(x, y, H + r * .4, r, r * .8); m.casts.push([Iso.ring(x, y, r * .7, 8), H, H + r]); } for (const [x, y, z, r] of [[-.9, 3.05, .3, .38], [.1, 3.15, .25, .3], [2.2, 2.9, .5, .5], [3.2, 2.75, .45, .48], [4.6, 2.1, .6, .55], [5.6, 1.1, .4, .5], [-5.75, 1.6, .5, .5], [-3, -.9, H + .12, .22], [.1, -.7, H + .12, .2], [2.6, -.6, H + .14, .24], [-1.2, 2.15, H + .1, .2]]) m.bush(x, y, z, r, r * .8);
      m.isoBox(-4.4, 2.4, 0, -1.6, 3.15, 1.2, CON); m.formwork('y', 3.15, -4.4, -1.6, 0, 1.2, x => x > -2.75 && x < -2); m.windowBand('y', 3.15, -2.65, 0, -2.1, 1, { deep: .18, wall: CON, glass: '#8b8f90', shine: false, late: 0 }); m.formwork('x', -1.6, 2.4, 3.15, 0, 1.2); m.lot([-5.9, 3.25, 5.9, 3.7], 'paving'); m.pool(-2.3, 3.4, 1.1, .6);
      m.walker([[5.7, 3.5], [-2.3, 3.5]], { s: .74, secs: 30 }); m.walker([[-5.7, 3.5], [-2.4, 3.5]], { s: .74, coat: '#5f7a8c', secs: 16, from: .5 }); m.birds(0, -1, 4.6, 4);
    },
  },

  /* Teshima Art Museum (Ryue Nishizawa and Rei Naito, 2010): a shell of white concrete shaped like a drop of water, 40 by
     60 metres and little more than four metres high, with no pillar in it. Two ovals open it to the sky. Round it the
     hill's grass, a winding path, the rice terraces of Karato, and the sea. */
  teshima: {
    seed: 37,
    build(m) {
      const W = '#f1eee6', H = 1.35, CX = .35, CY = -.35, RICE = '#c9c98f';
      m.slab(-6.3, -4.9, 6.3, 4.7, { mat: 'grass' }); m.lot([[-6.3, -4.9], [6.3, -4.9], [6.3, -4], [2, -4.25], [-3, -4.1], [-6.3, -4.4]], 'water'); m.ripples(-6, -4.85, 6, -4.4, 0, 9);
      // the drop: wide at one end, narrow at the other
      const drop = Array.from({ length: 48 }, (_, i) => { const t = -Math.PI / 4 + i / 48 * Math.PI * 2, c = Math.cos(t); return [4.75 * c, (2.6 + .85 * c - .25 * c * c) * Math.sin(t)]; });
      m.loft(CX, CY, drop, [[0, 1], [H * .3, .955], [H * .58, .87], [H * .8, .745], [H * .93, .57], [H * .99, .3], [H, 0]], W, { smooth: true });
      const oval = (x, y, a, b, turn) => Array.from({ length: 28 }, (_, i) => { const t = i / 28 * Math.PI * 2, p = a * Math.cos(t), q = b * Math.sin(t); return [x + p * Math.cos(turn) - q * Math.sin(turn), y + p * Math.sin(turn) + q * Math.cos(turn)]; });
      const sky = { wall: '#b3aea4', floor: '#dedad0', edge: 'white', w: 0, lit: .1, soft: .6 }; m.well(oval(CX + 2, CY + .25, 1.35, .98, .2), H + .02, .62, { ...sky, rim: .09 }); m.well(oval(CX - 2.05, CY - .1, .85, .58, -.15), H + .02, .5, { ...sky, rim: .08 });
      m.glow([CX + 2.3, CY + .5, H], 1.9, .5, { core: false }); m.glow([CX - 1.9, CY, H], 1.1, .4, { core: false });
      // the low way in, at the narrow end
      const arch = (r, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI; return [-3.1 + r * Math.cos(a), r * 1.15 * Math.sin(a)]; }); m.extrude('y', arch(.46), .9, 2.02, W, { smooth: true }); m.patch('y', 2.02, arch(.33), '#8d8a84', { w: 2 }); m.light('y', 2.02, arch(.32), .1, { soft: .7 }); m.pool(-3.1, 2.6, .9, .5);
      // the path that winds down from it
      const way = [[-3.1, 2.02], [-3.05, 2.6], [-2.4, 3.1], [-1.2, 3.15], [.2, 2.95], [1.6, 3.05], [2.7, 3.5], [3.5, 4.1], [3.9, 4.7]], fine = []; for (let i = 0; i + 1 < way.length; i++) { const p = way[Math.max(0, i - 1)], a = way[i], b = way[i + 1], q = way[Math.min(way.length - 1, i + 2)]; for (let k = 0; k < 5; k++) { const t = k / 5; fine.push([0, 1].map(j => .5 * (2 * a[j] + (b[j] - p[j]) * t + (2 * p[j] - 5 * a[j] + 4 * b[j] - q[j]) * t * t + (3 * a[j] - p[j] - 3 * b[j] + q[j]) * t * t * t))); } } fine.push(way[way.length - 1]);
      const side = s => fine.map((p, i) => { const a = fine[Math.max(0, i - 1)], b = fine[Math.min(fine.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - (b[1] - a[1]) / L * .2 * s, Math.min(4.7, p[1] + (b[0] - a[0]) / L * .2 * s)]; }), l = side(1), r = side(-1);
      for (let i = 0; i + 1 < fine.length; i++) m.lot([l[i], l[i + 1], r[i + 1], r[i]], 'concrete', { w: 0 }); for (const s of [l, r]) m.path(s.map(p => [...p, 0]), 2);
      // rice terraces at the corner, trees on the hill
      const field = (P, h) => { m.prism(P, 0, h, { top: RICE, left: '#a8a183' }, { w: 2 }); }; field([[-6.3, 2.4], [-5.2, 2.6], [-4.3, 3.3], [-3.9, 4.7], [-6.3, 4.7]], .14); field([[-6.3, 3.1], [-5.5, 3.3], [-5, 3.9], [-4.8, 4.7], [-6.3, 4.7]], .3);
      for (const [x, y, z] of [[-5.9, 2.75, .14], [-5.2, 3, .14], [-4.7, 3.6, .14], [-4.35, 4.3, .14], [-6, 3.5, .3], [-5.6, 3.9, .3], [-5.9, 4.3, .3], [-5.2, 4.4, .3]]) for (const k of [0, .16, .32]) m.path([[x + k, y + k * .4, z], [x + k + .02, y + k * .4 + .02, z + .1]], 2);
      for (const [x, y, h, q] of [[-5.7, -2.9, 2.2, .75], [-4.6, -3.6, 2.5, .85], [-3, -3.75, 2.2, .8], [-1.3, -3.85, 2, .7], [5.7, -3, 1.8, .6]]) m.tree(x, y, 0, h, q); for (const [x, y, q] of [[-5.9, -1.4, .55], [-5.6, -.3, .42], [5.75, 1.2, .5], [5.3, 2.2, .4], [.7, 3.8, .3], [-.6, 4.2, .26], [2, 4.2, .24], [5.6, 3.8, .4]]) m.bush(x, y, q * .55, q, q * .7);
      m.walker([[3.75, 4.4], [2.7, 3.5], [1.6, 3.05], [.2, 2.95], [-1.2, 3.15], [-2.4, 3.1], [-3.05, 2.4]], { s: .72, secs: 32 }); m.walker([[-2.6, 3.15], [-1.2, 3.15], [.2, 2.95], [1.6, 3.05]], { s: .72, coat: '#5f7a8c', secs: 24, from: .4 }); m.birds(0, -1.5, 4.2, 5);
    },
  },

  /* Kagawa Prefectural Government Office, East Building (Kenzo Tange, 1958): concrete put together as if it were timber. A
     tower with a balcony round every floor, its rails and the ends of its small beams; along the street a low long wing on
     tall open pillars; south of the tower a garden of stones, mounds and a pond. */
  kagawa: {
    seed: 38,
    build(m) {
      const CON = '#d8d0c2', DK = '#c5bcac', GL = '#8ea3ab', X0 = -4.5, X1 = .5, B = -4.9, F = .1, Z = 1.25, FL = .74, N = 8, O = .42;
      m.slab(-5.4, -5.8, 5.4, 4.2); m.lot([4, -5.8, 5.4, 4.2], 'road'); for (const y of row(-5, 3.4, 8)) m.draw('z', 0, [[4.7, y], [4.7, y + .5]], 3);
      // the tower: a glass hall between its pillars, then floor over floor
      m.isoBox(X0 + .5, B + .5, 0, X1 - .5, F - .5, Z, { top: CON, left: warm('#cdbda6'), right: DK }); m.windowBand('y', F - .5, X0 + .6, .04, X1 - .6, Z - .1, { n: 9, deep: .03, wall: CON, glass: GL, late: 0 });
      m.rect('y', F - .5, -2.65, .1, -1.35, .82, warm('#efe9dc'), { w: 2 }); m.patch('y', F - .5, Array.from({ length: 9 }, (_, i) => { const a = Math.PI + i / 8 * Math.PI; return [-2.3 + .24 * Math.cos(a), .55 + .26 * Math.sin(a)]; }), warm('#c4483e')); m.patch('y', F - .5, [[-1.95, .3], [-1.5, .42], [-1.6, .7], [-1.85, .6]], '#4d4a4a');
      for (const x of row(X0, X1 - .24, 4)) m.isoBox(x, F - .3, 0, x + .24, F, Z, CON, { w: 2 }); for (const y of row(B, F - .3, 4)) m.isoBox(X1 - .24, y, 0, X1, y + .3, Z, CON, { w: 2 });
      m.isoBox(X0, B, Z, X1, F, Z + N * FL, CON);
      for (let k = 0; k < N; k++) {
        const z = Z + k * FL; if (k < N - 1) { m.windowBand('y', F, X0 + .1, z + .1, X1 - .1, z + FL - .06, { n: 12, deep: .03, wall: DK, glass: GL, lit: .6, late: .08 + (k * 3 % 7) * .07, shine: false }); m.windowBand('x', X1, B + .1, z + .1, F - .1, z + FL - .06, { n: 12, deep: .03, wall: DK, glass: GL, lit: .5, late: .1 + (k * 5 % 7) * .07, shine: false }); }
        else { m.rect('y', F, X0 + .1, z + .1, X1 - .1, z + FL - .06, '#a39b8d'); m.rect('x', X1, B + .1, z + .1, F - .1, z + FL - .06, '#a39b8d'); }
        // the balcony: its floor on small beams, two rails
        m.isoBox(X0 - O, B - O, z, X1 + O, F + O, z + .09, CON, { w: 2, cast: k === 3 }); for (const x of row(X0 - .1, X1 - .1, 9)) m.isoBox(x, F, z - .13, x + .1, F + O + .05, z, CON, { w: 2, cast: false }); for (const y of row(B - .1, F - .1, 9)) m.isoBox(X1, y, z - .13, X1 + O + .05, y + .1, z, CON, { w: 2, cast: false });
        m.isoBox(X0 - O, F + O - .07, z + .21, X1 + O, F + O + .02, z + .3, CON, { w: 2, cast: false }); m.isoBox(X1 + O - .07, B - O, z + .21, X1 + O + .02, F + O - .07, z + .3, CON, { w: 2, cast: false }); for (const x of row(X0 - .2, X1 + .3, 7)) m.draw('y', F + O, [[x, z + .09], [x, z + .21]], 2); for (const y of row(B - .2, F + .2, 7)) m.draw('x', X1 + O, [[y, z + .09], [y, z + .21]], 2);
      }
      const T = Z + N * FL; m.isoBox(X0 - O - .05, B - O - .05, T, X1 + O + .05, F + O + .05, T + .16, CON); m.onto(X0 - O, B - O, X1 + O, F + O, T + .16); m.isoBox(-3.1, -3.5, T + .16, -.9, -1.4, T + .75, CON); m.isoBox(-3.3, -3.7, T + .75, -.7, -1.2, T + .87, CON, { w: 2 }); m.isoBox(-2.7, -3.1, T + .87, -1.5, -2, T + 1.3, CON); m.windowBand('y', -1.4, -2.9, T + .3, -1.1, T + .62, { n: 5, deep: .05, wall: CON, late: .5 }); m.beacon(-2.1, -2.5, T + 1.4);
      // the low wing along the street: open below, two floors over it, everything reaching out past the pillars
      const L0 = 1.55, L1 = 3.35, S = -5.4, E = 1.9, P = 1.3, U = 2.75; m.lot([L0 - .5, S, L1 + .5, E + .5], '#bdb7ab', { w: 0 });
      for (const y of row(S + .1, E - .4, 6)) for (const x of [L0, L1 - .26]) m.isoBox(x, y, 0, x + .26, y + .34, P, CON, { w: 2 }); m.isoBox(L0 + .4, S + 2.2, 0, L1 - .5, E - 2.6, P, warm('#cfc4b2'), { w: 2 }); m.light('x', L1 - .5, [[S + 2.3, .1], [E - 2.7, .1], [E - 2.7, P - .4], [S + 2.3, P - .4]], .1, { soft: .7 });
      m.isoBox(L0, S, P, L1, E, U, { top: CON, left: DK, right: DK }); m.windowBand('x', L1, S + .15, P + .2, E - .15, P + .62, { n: 16, deep: .04, wall: DK, glass: GL, lit: .7, late: .1 }); m.windowBand('x', L1, S + .15, P + .84, E - .15, U - .16, { n: 16, deep: .04, wall: DK, glass: GL, lit: .7, late: .25 }); m.windowBand('y', E, L0 + .12, P + .2, L1 - .12, P + .62, { n: 4, deep: .04, wall: DK, glass: GL, lit: .7, late: .2 }); m.windowBand('y', E, L0 + .12, P + .84, L1 - .12, U - .16, { n: 4, deep: .04, wall: DK, glass: GL, late: .15 });
      const R = .36; m.isoBox(L0 - R, S - R, P, L1 + R, E + R, P + .12, CON); m.isoBox(L0 - R - .06, S - R - .06, U, L1 + R + .06, E + R + .06, U + .17, CON);
      for (const y of row(S - .1, E, 17)) for (const z of [P - .16, U - .15]) m.isoBox(L1, y, z, L1 + R + .06, y + .12, z + .16, CON, { w: 2, cast: false }); for (const x of row(L0, L1 - .12, 6)) for (const z of [P - .16, U - .15]) m.isoBox(x, E, z, x + .12, E + R + .06, z + .16, CON, { w: 2, cast: false });
      for (const z of [P + .22, P + .38]) { m.isoBox(L1 + R - .07, S - R, z, L1 + R + .02, E + R + .02, z + .08, CON, { w: 2, cast: false }); m.isoBox(L0 - R, E + R - .07, z, L1 + R - .07, E + R + .02, z + .08, CON, { w: 2, cast: false }); } for (const y of row(S, E, 6)) m.draw('x', L1 + R, [[y, P + .12], [y, P + .22]], 2);
      m.onto(L0 - R, S - R, L1 + R, E + R, U + .17); m.isoBox(1, -2.6, P, L0, -1.4, U, CON, { w: 2 });
      // the south garden
      m.lot([-5.1, .75, .8, 3.9], '#cfc8b8', { w: 2 }); m.lot([[-4.9, .8], [.6, .8], [.5, 1.5], [-1.4, 1.75], [-3.2, 1.5], [-4.8, 1.7]], 'water', { w: 2 }); m.ripples(-4.7, .85, .3, 1.5, 0, 9);
      const mound = (x, y, a, b, h) => m.loft(x, y, Iso.ring(0, 0, a, 28, b), [[0, 1], [h * .6, .8], [h, .45], [h * 1.1, 0]], 'grass', { smooth: true, w: 2 }); mound(-4.1, 2.9, .95, .85, .55); mound(-.6, 3.3, 1.25, .5, .3); mound(-2.4, 3.5, .7, .35, .22);
      for (const [x, y, r, h] of [[-2.9, 1.3, .22, .75], [-2.45, 1.5, .28, .3], [-1.2, 1.2, .24, .3], [-.7, 1.9, .24, .5], [-.3, 2.2, .3, .3], [-1.9, 2.3, .4, .2], [-2.9, 2.4, .24, .25]]) m.rock(x, y, 0, r, h, '#c0a48f'); m.isoBox(-.02, 2.85, 0, .2, 3.07, .34, CON, { w: 2 }); m.isoBox(-.13, 2.74, .34, .31, 3.18, .44, CON, { w: 2 }); m.isoBox(-.02, 2.85, .44, .2, 3.07, .62, CON, { w: 2 }); m.glow([.09, 2.96, .52], .6, .7);
      m.tree(-5, 3.8, 0, 2, .55); m.tree(3.3, 3.4, 0, 1.8, .5); m.pool(-2, .9, 2.2, .45); m.pool(3.9, -1.6, 1.8, .4);
      m.walker([[3.85, 3.9], [3.85, -5.5]], { s: .74, secs: 32 }); m.walker([[-4.6, 2.05], [-1.4, 2.05], [.6, 2.4]], { s: .7, coat: '#5f7a8c', secs: 22, from: .4 }); m.vehicle('car', [[4.9, 4], [4.9, -5.6]], { mat: '#6f7f8b', s: 1, secs: 14, once: true }); m.birds(-2, -2, T + 2.2, 3);
    },
  },

  /* Takinomiya Station on the Kotoden Kotohira Line, Kagawa (1926): a small wooden station with a great roof of grey tiles,
     its gable ends cut back. Cream boards, pale blue frames, pink along the gables; over the door a gable of its own on
     brackets, with the name under it; a round red post box, and the yellow train behind. */
  takinomiya: {
    seed: 39,
    build(m) {
      const CR = '#efe7d0', BL = '#9fbccb', PK = '#dba79e', TILE = '#94979b', X0 = -2.6, X1 = 2.5, B = -2.4, F = .7, H = 1.95;
      m.slab(-5.4, -5.4, 5.4, 3.4); m.lot([-5.4, 2.5, 5.4, 3.4], 'road'); m.lot([-5.4, -5.2, 5.4, -4], '#c8bfb0'); for (const x of row(-5.2, 5.2, 27)) m.draw('z', 0, [[x, -5.02], [x, -4.16]], 3); for (const y of [-4.82, -4.38]) m.draw('z', 0, [[-5.4, y], [5.4, y]], 1);
      m.isoBox(-5.2, -3.95, 0, 5.2, -2.9, .3, 'concrete'); m.rect('z', .3, -5.2, -3.82, 5.2, -3.7, '#e2c35c', { w: 3 }); m.onto(-5.2, -3.95, 5.2, -2.9, .3);
      for (const x of [-4.6, 0, 4.6]) { m.beam([x, -5.3, 0], [x, -5.3, 2.3], .08, 'concrete', { w: 2 }); m.beam([x, -5.3, 2.1], [x, -4.5, 2.1], .05, 'iron'); } m.isoBox(3.7, -3.5, .3, 3.76, -3, 1.05, 'white', { w: 2 }); m.rect('x', 3.76, -3.5, .55, -3, .68, '#3f6aa5'); m.isoBox(4.2, -3.3, .3, 5, -3.08, .5, 'wood', { w: 2 });
      // the hall: boards, blue corner posts, windows
      m.isoBox(X0, B, 0, X1, F, H, CR); for (const z of row(.42, H - .12, 9)) { m.draw('y', F, [[X0, z], [X1, z]], 3); m.draw('x', X1, [[B, z], [F, z]], 3); } m.rect('y', F, X0, 0, X1, .34, BL, { w: 2 }); m.rect('x', X1, B, 0, F, .34, BL, { w: 2 });
      for (const x of [X0, -1.16, 1.04, X1 - .12]) m.rect('y', F, x, .34, x + .12, H - .1, BL, { w: 2 }); for (const y of [B, F - .12]) m.rect('x', X1, y, .34, y + .12, H, BL, { w: 2 });
      m.windowBand('y', F, -2.25, .72, -1.42, 1.42, { n: 3, rows: 2, deep: .06, wall: BL, late: .1 }); m.windowBand('y', F, 1.4, .72, 2.2, 1.42, { n: 3, rows: 2, deep: .06, wall: BL, late: .2 }); for (const y of [-1.75, -.25]) m.windowBand('x', X1, y - .38, .75, y + .38, 1.45, { n: 3, rows: 2, deep: .06, wall: BL, late: .15 });
      m.tileRoof(X0, B, X1, F, H, 1.35, 'x', TILE, { over: .22, clip: [.62, .4], wall: CR, gap: .2 });
      // the way in: an open door, small panes over it, the name; its gable stands on brackets
      m.rect('y', F, -1.04, 0, 1.04, 1.6, BL, { w: 2 }); m.rect('y', F, -.62, 0, .62, 1, warm('#8b8378'), { w: 1 }); m.light('y', F, [[-.62, .02], [.62, .02], [.62, 1], [-.62, 1]], 0); m.rect('y', F, -.5, .55, -.05, .86, warm('#cfd9da'), { w: 2 }); m.windowBand('y', F, -.8, 1.06, .8, 1.36, { n: 6, deep: .03, wall: BL, late: .05 });
      for (const x of [-1.1, 1.1]) { m.isoBox(x - .06, F, 1.62, x + .06, F + .34, 1.76, BL, { w: 2, cast: false }); m.beam([x, F + .02, 1.12], [x, F + .3, 1.64], .09, BL, { w: 2 }); }
      m.tileRoof(-1.35, -.12, 1.35, F + .3, 1.76, .92, 'y', TILE, { over: .1, clip: [.2, .3], wall: CR, gap: .2 });
      const G = F + .3; for (const z of [1.98, 2.14]) { const w = 1.35 * (2.68 - z) / .92; m.draw('y', G, [[-w, z], [w, z]], 3); } m.isoBox(-1.35, G, 1.7, 1.35, G + .05, 1.82, PK, { w: 2, cast: false }); m.rect('y', G, -.2, 2.1, .2, 2.34, '#8d8a84', { w: 2 }); for (const z of [2.16, 2.22, 2.28]) m.draw('y', G, [[-.18, z], [.18, z]], 2);
      { const s = .92 / 1.35, q = (k, d, e) => [k * (1.45 - d), G + .105, 1.785 - .1 * s + d * s - .1 - e]; for (const k of [-1, 1]) m.face([q(k, 0, 0), q(k, 1.01, 0), q(k, 1.01, .11), q(k, 0, .11)], PK, { both: true, w: 2 }); }
      m.isoBox(-.44, F, 1.4, .44, F + .07, 1.66, 'white', { w: 2, cast: false }); m.sign('y', F + .07, 0, 1.46, .13, '滝宮駅', { mat: '#33363a', night: '#e8dcc0' }); m.glow([0, F + .3, 1.62], .9, .75); m.pool(0, 1.4, 1.6, .6);
      // the Kotoden board, the post box, a bicycle
      m.isoBox(2.62, .5, .95, 3.62, .56, 1.42, 'white', { w: 2 }); m.rect('y', .56, 2.62, .95, 3.62, 1.18, '#3f6aa5', { w: 2 }); m.sign('y', .56, 3.12, 1.24, .11, 'ことでん', { mat: '#3f6aa5', night: '#b9cbe2' }); m.sign('y', .56, 3.12, 1.01, .11, '滝宮駅', { mat: '#ffffff', night: '#e8edf4' }); for (const x of [2.7, 3.54]) m.beam([x, .5, 0], [x, .5, .95], .06, 'steel');
      m.cyl(-3.05, 1.15, .15, 0, .62, '#c4483e', { n: 18, w: 2 }); m.dome(-3.05, 1.15, .18, .62, .14, '#c4483e', { n: 18, steps: 3, w: 2 }); m.rect('y', 1.31, -3.12, .5, -2.98, .53, '#3a3a3c');
      const wheel = (x, y) => m.draw('y', y, Iso.ring(x, .19, .19, 16), 2, true); for (const [x, y] of [[-4.35, 1.2], [-4.5, .75]]) { wheel(x, y); wheel(x + .62, y); m.draw('y', y, [[x, .19], [x + .2, .5], [x + .5, .5], [x + .62, .19], [x + .28, .19], [x + .2, .5]], 2); m.draw('y', y, [[x + .28, .19], [x + .5, .5], [x + .47, .62], [x + .36, .62]], 2); m.draw('y', y, [[x + .12, .56], [x + .27, .56]], 1); }
      for (const [x, y, h, r] of [[-4.6, -2.1, 1.9, .6], [4.7, -1.8, 1.7, .5]]) m.tree(x, y, 0, h, r); m.hedge(-5.1, -1.2, -3.1, -.8, 0, .42); m.bush(4.4, .1, .25, .35, .3); m.bush(5, -.4, .3, .4, .34);
      m.vehicle('train', [[-5.8, -4.6, .02], [5.9, -4.6, .02]], { mat: '#e0b64a', s: 1.02, secs: 13, once: true }); m.walker([[-5, 2.1], [4.9, 2.1]], { s: .84, secs: 28 }); m.walker([[.05, .9], [.2, 2], [-3, 2.2]], { s: .84, coat: '#5f7a8c', secs: 18, from: .4 }); m.vehicle('car', [[5, 2.95], [-5, 2.95]], { mat: '#8fae6c', s: 1.1, secs: 15, from: .5, once: true }); m.birds(0, -1, 4.9, 3);
    },
  },

  /* Marugame Genichiro-Inokuma Museum of Contemporary Art, MIMOCA (Yoshio Taniguchi, 1991): in front of the station, one
     great concrete frame open to the square like a stage. In it a white wall with Inokuma's line drawings cut into the
     marble (Plaza of Creation); a small square hole in its side wall; galleries behind; rows of boulders on the square. */
  mimoca: {
    seed: 40,
    build(m) {
      const CON = '#c9c5bd', DK = '#a9a59d', X0 = -4.4, X1 = 2.9, F = 1.3, D = -.4, B = -3.9, H = 4.6, T = .22, S = .28;
      m.slab(-5.3, -5, 5.2, 4.9); m.lot([-5.3, 2.3, 5.2, 4.9], '#d5cdbe', { w: 2 }); for (const y of [3.05, 3.9]) m.lot([-5.3, y, 5.2, y + .3], '#b9b1a4', { w: 2 }); m.lot([4.1, -5, 5.2, 2.3], 'road');
      // the stage, its back wall and the drawings, the frame round it
      m.isoBox(X0 - .1, F, 0, X1 + .1, F + .42, S, DK); m.isoBox(X0, D, 0, X1, F, S, { top: '#bdb8ae', left: DK, right: CON }); m.draw('z', S, [[X0, .45], [X1, .45]], 3);
      m.isoBox(X0, B, 0, X1 - T, D, H - .3, { top: CON, left: '#8f8b84', right: CON }); const M0 = -2.75, M1 = 2.45, MT = 3.05; m.isoBox(M0, D, S, M1, D + .1, MT, 'white', { w: 1, cast: false });
      for (const x of row(M0, M1, 8).slice(1, -1)) m.draw('y', D + .1, [[x, S], [x, MT]], 3); for (const z of [.95, 1.6, 2.3]) m.draw('y', D + .1, [[M0, z], [M1, z]], 3);
      const ink = (x, z, k, ...L) => { for (const P of L) m.draw('y', D + .1, P.map(([a, b]) => [x + a * k, z + b * k]), 2); }, dot = (a, b, r) => Array.from({ length: 9 }, (_, i) => [a + r * Math.cos(i * Math.PI / 4), b + r * Math.sin(i * Math.PI / 4)]);
      const horse = (x, z, k) => ink(x, z, k, [[0, 0], [.05, .5], [0, .75], [.9, .72], [1.15, 1.15], [1.4, 1.05], [1.2, .9], [1.05, .55], [1, 0]], [[.15, 0], [.2, .48], [.82, .48], [.85, 0]], [[0, .75], [-.18, .4]]), man = (x, z, k) => ink(x, z, k, dot(.2, 1.05, .14), [[.2, .9], [.2, .42], [0, 0]], [[.2, .42], [.42, 0]], [[-.08, .62], [.2, .8], [.5, .66]]), bird = (x, z, k) => ink(x, z, k, [[0, .2], [.3, 0], [.75, .1], [1, .35], [.62, .32], [.35, .5], [.3, .24], [0, .2]], [[.4, .03], [.36, -.2]], [[.52, .05], [.52, -.2]]), house = (x, z, k) => ink(x, z, k, [[0, 0], [0, .5], [.4, .85], [.8, .5], [.8, 0], [0, 0]], [[.3, 0], [.3, .3], [.5, .3], [.5, 0]]), face = (x, z, k) => ink(x, z, k, dot(.4, .4, .4), dot(.26, .5, .06), dot(.54, .5, .06), [[.25, .24], [.4, .16], [.56, .24]]), boat = (x, z, k) => ink(x, z, k, [[0, .25], [.2, 0], [.9, 0], [1.1, .25], [0, .25]], [[.5, .25], [.5, .9], [.9, .35], [.5, .35]]), table = (x, z, k) => ink(x, z, k, [[0, 0], [.1, .4], [1.1, .4], [1.2, 0]], dot(.35, .5, .1), dot(.75, .53, .13));
      horse(-2.5, .72, .48); man(-1.72, .5, .5); table(-1.35, .42, .5); horse(-.5, .44, .42); man(.2, .42, .44); bird(.55, .62, .42); table(1.05, .4, .46); man(1.75, .46, .46); house(2.05, .42, .36); bird(-2.45, 1.75, .4); face(-1.75, 1.3, .42); boat(-1.1, 1.25, .42); house(-.35, 1.3, .4); bird(1.7, 1.45, .44); face(2, 2.2, .34); man(-2.6, 2.25, .4);
      m.isoBox(X0, D, 0, X0 + T, F, H, { top: CON, left: CON, right: '#b7b2a8' }); m.isoBox(X1 - T, B, 0, X1, F, H, CON); m.formwork('x', X1, B, F, 0, H); m.isoBox(X0, B, H - .3, X1, F, H, CON); m.parapetTop(X0, B, X1, F, H, .2, CON); m.onto(X0, B, X1, F, H);
      m.formwork('x', X0 + T, D, F, S, H - .3); m.rect('x', X0 + T, .5, 2.1, .86, 2.46, '#dfe9ec', { w: 1 }); m.rect('y', D, X0 + T, S, M0, 1.35, warm('#a9a196'), { w: 2 }); m.light('y', D, [[X0 + T + .05, S + .02], [M0 - .05, S + .02], [M0 - .05, 1.3], [X0 + T + .05, 1.3]], 0);
      m.light('y', D + .1, [[M0, S], [M1, S], [M1, MT], [M0, MT]], .1, { soft: .42 }); for (const x of [-2.2, -.2, 1.8]) m.glow([x, D + .6, 1.6], 1.7, .45, { core: false }); m.pool(-.6, 2.4, 3.2, .5);
      // the galleries behind, over the street; the hedge at their foot
      m.isoBox(.1, B - .3, 0, 3.7, -2.5, 5.2, '#e3e0d9'); for (const z of row(.65, 4.55, 7)) { m.draw('x', 3.7, [[B - .3, z], [-2.5, z]], 3); m.draw('y', -2.5, [[2.9, z], [3.7, z]], 3); } for (const y of row(B + .2, -3, 3)) m.draw('x', 3.7, [[y, 0], [y, 5.2]], 3); m.parapetTop(.1, B - .3, 3.7, -2.5, 5.2, .16, '#e3e0d9'); m.windowBand('x', X1, -2.1, 1.7, -.6, 2.5, { n: 4, deep: .1, wall: CON, late: .2 }); m.windowBand('x', X1, -2, 0, -1.1, 1, { n: 3, deep: .12, wall: CON, late: 0 });
      for (const y of [-.55, .05, .65]) { m.beam([3.45, y, 0], [3.45, y, .3], .06, 'wood'); m.bush(3.45, y, .85, .36, .66, { mat: '#6f8f68' }); m.casts.push([Iso.ring(3.45, y, .3, 8), 0, 1.4]); } m.isoBox(3.05, -.95, 0, 3.85, 1.05, .22, '#c99f86', { w: 2 });
      // the square: boulders in rows
      for (const [y, off] of [[2.68, 0], [3.62, .55], [4.55, .1]]) for (const x of row(-4.7 + off, 4.1 + off, 7)) m.rock(x + (m.rnd() - .5) * .3, y + (m.rnd() - .5) * .16, 0, .26 + m.rnd() * .07, .28 + m.rnd() * .08, m.rnd() < .3 ? '#aba79f' : '#cdae7f', { deep: .7 });
      m.tree(-4.95, .4, 0, 1.9, .5);
      m.walker([[-5, 2.15], [3.9, 2.15]], { s: .74, secs: 27 }); m.walker([[-3.4, 1, S], [2.2, 1, S]], { s: .74, coat: '#5f7a8c', secs: 22, from: .4 }); m.walker([[4.9, 4.2], [-4.9, 4.2]], { s: .74, coat: '#caa15a', secs: 30, from: .6 }); m.vehicle('car', [[4.65, 1.8], [4.65, -4.8]], { mat: '#7a90a0', s: .95, secs: 12, once: true }); m.birds(-1, -1, 6, 3);
    },
  },

  /* The former Fukuoka Prefectural Public Hall guest house (1910, Eizaburo Sanjo), a French Renaissance house of timber with
     mortar finished like stone: an octagonal stair tower with a slate spire on the corner, a porch on paired columns, a
     mansard behind iron cresting, everything edged in green copper; a glazed veranda at its side, azaleas round its foot. */
  kihinkan: {
    seed: 41,
    build(m) {
      const ST = '#d3ccbc', SH = '#c3bba9', GR = '#6d9e8b', SL = '#6b727b', TI = '#f0ebdf', X0 = -3.6, X1 = 1.2, Y0 = -5, Y1 = 2.5, H = 4.5, C = -1.85, T = [1.15, 2.4];
      m.slab(-4.7, -6, 4.9, 5.4); m.lot([X1 + .1, -6, 4.9, 5.4], '#dcbfa9', { w: 0 }); m.lot([-4.7, 3.9, 4.9, 5.4], '#dcbfa9', { w: 0 }); m.grid(X1 + .1, -6, 4.9, 5.4, 0, .6); m.grid(-4.7, 3.9, X1 + .1, 5.4, 0, .6);
      const oct = r => Array.from({ length: 8 }, (_, i) => { const a = Math.PI / 8 + i * Math.PI / 4, q = r / Math.cos(Math.PI / 8); return [T[0] + q * Math.cos(a), T[1] + q * Math.sin(a)]; });
      // a window with its green frame, on the two straight fronts
      const win = (side, c, h, z, tall, w = .34, late) => { m.rect(side, c, h - w - .07, z - .07, h + w + .07, z + tall + .12, GR, { w: 2 }); m.windowBand(side, c, h - w, z, h + w, z + tall, { n: 2, bars: [.68], deep: .06, wall: GR, late }); };
      // the house: tiled foot, two storeys, the belt between them and the cornice
      m.isoBox(X0 - .05, Y0 - .05, 0, X1 + .05, Y1 + .05, .5, TI); for (const z of [.17, .34]) { m.draw('x', X1 + .05, [[Y0, z], [Y1, z]], 3); m.draw('y', Y1 + .05, [[X0, z], [X1, z]], 3); }
      m.isoBox(X0, Y0, .5, X1, Y1, H, ST); m.isoBox(X0 - .06, Y0 - .06, 2.42, X1 + .06, Y1 + .06, 2.56, GR, { w: 2, cast: false }); m.isoBox(X0 - .12, Y0 - .12, H - .02, X1 + .12, Y1 + .12, H + .16, GR, { w: 2, cast: false });
      for (const z of [.95, 1.4, 1.85, 2.95, 3.4, 3.85]) { m.draw('x', X1, [[Y0, z], [Y1, z]], 3); m.draw('y', Y1, [[X0, z], [X1, z]], 3); }
      for (const y of [C - 2.55, C - 1.55, C + 1.55, C + 2.45]) { win('x', X1, y, .85, 1.12); win('x', X1, y, 2.95, 1.12); }
      for (const x of [-2.9, -1.75, -.6]) win('y', Y1, x, 2.95, 1.12);
      m.hipRoof(X0, Y0, X1, Y1, H + .16, 1.35, 'y', SL, { over: .1, hip: 1, top: .6, gap: .34, eave: 0, deck: '#8a9096' });
      m.rail([[X0 + 1.5, Y1 - 1.5, H + 1.53], [X1 - 1.5, Y1 - 1.5, H + 1.53], [X1 - 1.5, Y0 + 1.5, H + 1.53]], .3, { gap: .22 });
      for (const y of [C - 2.1, C + 2.05]) { m.isoBox(X1 - .85, y - .2, H + .3, X1 - .3, y + .2, H + .72, GR, { w: 2 }); m.gable(X1 - .85, y - .2, X1 - .3, y + .2, H + .72, .22, 'x', GR, { wall: GR, over: .06, w: 2, cast: false }); }
      m.isoBox(-2, -3.9, H + 1, -1.5, -3.4, H + 2.1, ST, { w: 2 }); m.isoBox(-2.06, -3.96, H + 2.1, -1.44, -3.34, H + 2.22, GR, { w: 2 });
      // over the door: an arched window, a pediment, and a round-backed dormer with its vent
      const bow = (r, k) => Array.from({ length: 13 }, (_, i) => { const a = i / 12 * Math.PI; return [C + r * Math.cos(a), H + .1 + k * Math.sin(a)]; });
      m.extrude('x', bow(1.02, 1), X1 - 1.5, X1 - .12, SL, { smooth: true }); m.draw('x', X1 - .12, bow(.8, .78), 2);
      m.isoBox(X1 - .75, C - .22, H + 1.05, X1 - .3, C + .22, H + 1.5, GR, { w: 2 }); m.isoBox(X1 - .82, C - .29, H + 1.5, X1 - .23, C + .29, H + 1.6, GR, { w: 2 });
      m.isoBox(X1, C - 1, .5, X1 + .1, C + 1, H, ST, { cast: false }); m.isoBox(X1, C - 1.08, H, X1 + .24, C + 1.08, H + .16, GR, { w: 2, cast: false }); m.extrude('x', [[C - 1.12, H + .16], [C + 1.12, H + .16], [C, H + .72]], X1 - .1, X1 + .26, { side: GR, end: ST }, { w: 2, cast: false });
      m.rect('x', X1 + .1, C - .62, 2.86, C + .62, 3.1, GR, { w: 2 }); m.archWindow('x', X1 + .1, C - .56, 2.98, C + .56, 4.22, { n: 4, bars: [1], wall: GR, frame: .08, late: .15 });
      m.rect('x', X1 + .1, C - .62, .5, C + .62, 2, warm('#8d6a50'), { w: 2 }); m.windowBand('x', X1 + .1, C - .45, .5, C + .45, 1.85, { n: 3, bars: [.7], deep: .1, wall: '#6d5140', late: 0 });
      // the porch: paired columns, a flat roof with a green railing
      const PX = X1 + 2, a = C - 1.12, b = C + 1.12; m.isoBox(X1, a - .1, 0, PX + .12, b + .1, .16, 'slab', { w: 2 });
      m.columns([[PX - .1, a + .1], [PX - .1, a + .42], [PX - .45, a + .1], [PX - .1, b - .42], [PX - .45, b - .1], [PX - .1, b - .1]], .11, .16, 2.2, ST);
      m.isoBox(X1, a - .06, 2.2, PX + .08, b + .06, 2.44, ST); m.isoBox(X1, a - .16, 2.44, PX + .18, b + .16, 2.58, GR, { w: 2, cast: false }); m.onto(X1, a - .16, PX + .18, b + .16, 2.58);
      m.rail([[X1, b + .06, 2.58], [PX + .08, b + .06, 2.58], [PX + .08, a - .06, 2.58]], .34, { gap: .2, mid: true }); for (const y of [a - .06, b + .06]) m.isoBox(PX, y - .09, 2.58, PX + .18, y + .09, 3.02, GR, { w: 2, cast: false });
      m.glow([PX - .9, C, 1.9], .9, .9); m.pool(PX + .3, C, 1.4, .6); m.lot([[PX + .12, C - .7], [PX + .12, C + .7], [4.9, C + 1.2], [4.9, C - 1.2]], 'road', { w: 2 });
      // the veranda on the side
      m.isoBox(X0 - .3, Y1, 0, -.15, Y1 + 1, .3, 'wood', { w: 2 }); m.windowBand('y', Y1 + .05, X0 + .2, .5, -.4, 1.75, { n: 7, bars: [.3, .75], deep: .04, wall: GR, late: .1 });
      for (const x of row(X0 - .25, -.25, 5)) m.isoBox(x - .05, Y1 + .88, .3, x + .05, Y1 + .98, 1.85, GR, { w: 2 }); m.rail([[X0 - .25, Y1 + .95, .3], [-.25, Y1 + .95, .3]], .4, { gap: .2 });
      m.extrude('x', [[Y1, 2.35], [Y1 + 1.12, 1.95], [Y1 + 1.12, 1.84], [Y1, 2.24]], X0 - .4, -.05, '#86b3a1', { w: 2 }); for (const x of row(X0 - .1, -.35, 9)) m.path([[x, Y1, 2.35], [x, Y1 + 1.12, 1.95]], 3);
      // the tower on the corner: round windows under the eaves, the spire
      m.prism(oct(1.24), 0, .5, TI); m.prism(oct(1.16), .5, 5.6, ST); m.prism(oct(1.24), 2.42, 2.56, GR, { w: 2, cast: false }); m.prism(oct(1.24), 4.42, 4.6, GR, { w: 2, cast: false });
      const P = oct(1.16), L = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]);
      for (const k of [7, 0, 1]) { const [p, q] = [P[k], P[(k + 1) % 8]]; for (const z of [.85, 2.95]) { m.facet(p, q, L / 2 - .31, z - .06, L / 2 + .31, z + 1.24, { glass: GR, lit: false }); m.facet(p, q, L / 2 - .24, z, L / 2 + .24, z + 1.14, { n: 2, bars: [.66], late: .1 + k * .03 }); } m.facet(p, q, L / 2 - .26, 4.86, L / 2 + .26, 5.38, { glass: GR, lit: false, round: true }); m.facet(p, q, L / 2 - .19, 4.93, L / 2 + .19, 5.31, { round: true, late: 0 }); }
      m.prism(oct(1.3), 5.6, 5.76, GR, { w: 2, cast: false }); m.loft(T[0], T[1], oct(1.34).map(q => [q[0] - T[0], q[1] - T[1]]), [[5.76, 1], [8.15, .03]], SL); m.beam([...T, 8.1], [...T, 8.7], .05, 'iron'); m.ball(...T, 8.25, .08, GR);
      // azaleas, a kerb of low stone posts, a tree and two tables under white parasols
      const AZ = ['#cf6f9f', '#c95f95', '#d987ad', '#8fa87a'], bed = (x, y, r, h) => m.bush(x, y, h * .55, r, h * .7, { mat: AZ[Math.floor(m.rnd() * 4)] });
      m.lot([[1, 3.65], [2.4, 3.1], [2.6, 1.6], [3.4, 1.5], [3.3, 3.4], [2.3, 4.5], [.1, 4.6], [.1, 3.65]], 'soil', { w: 2 }); for (const [x, y] of [[.5, 4.05], [1.1, 4.2], [1.75, 4], [2.3, 3.7], [2.75, 3.15], [2.95, 2.5], [3, 1.95]]) bed(x, y, .42, .42);
      m.lot([1.3, -5.6, 2.1, -3.5], 'soil', { w: 2 }); for (const y of row(-5.35, -3.75, 4)) bed(1.7, y, .4, .4);
      for (const [x, y] of [[.1, 4.85], [1.2, 4.85], [2.45, 4.75], [3.3, 3.85], [3.65, 2.7], [3.65, 1.5]]) m.cyl(x, y, .09, 0, .36, 'slab', { n: 10, w: 2 });
      for (const x of [-3.4, -1.6]) { m.cyl(x, 4.35, .3, .34, .4, 'white', { n: 16, w: 2 }); m.beam([x, 4.35, 0], [x, 4.35, 1.35], .05, 'steel'); m.loft(x, 4.35, Iso.ring(0, 0, .68, 8), [[1.12, 1], [1.45, 0]], 'white', { w: 2 }); }
      m.lot([-4.5, -5.8, -3.85, 2.2], 'grass'); m.tree(-4.2, 1.2, 0, 3, .85); m.tree(4.25, -4.9, 0, 2.7, .75);
      m.walker([[4.3, -5.4], [4.3, 4.9]], { s: .74, secs: 26 }); m.walker([[4.3, 5, 0], [-4.3, 5, 0]], { s: .74, coat: '#5f7a8c', secs: 24, from: .4 }); m.walker([[4.6, C], [X1 + .7, C, .16]], { s: .74, coat: '#caa15a', secs: 14, from: .2 }); m.birds(-1, -1, 8, 3);
    },
  },

  /* Ohana, the villa of the Tachibana, lords of Yanagawa (1910): the iron gate between four stone pillars, a round bed of
     old cycads, the white Western guest house behind it, and at its side the dark roofs of the great Japanese hall. The
     town's canal passes along the wall, with a punt. */
  ohana: {
    seed: 42,
    build(m) {
      const W = '#f3f0e8', RF = '#6f8a86', RD = '#a8655a', ST = '#bdb6a8', IR = '#4a4d50', G = 3.1;
      m.slab(-5.9, -5.7, 4.9, 4.7); m.lot([-5.9, G + .5, 4.9, 4.7], '#b9b5ad', { w: 2 }); m.lot([3.7, -5.7, 4.9, G + .5], 'water', { w: 2 }); m.lot([-5.9, -5.7, 3.45, G - .2], '#dcd3c0', { w: 0 }); m.lot([-1, .8, 1, G + .5], 'paving', { w: 2 });
      m.isoBox(3.45, -5.7, 0, 3.7, G + .35, .16, ST, { w: 2 }); m.grid(-5.9, G + .5, 4.9, 4.7, 0, .54, .4);
      // the Western house: two storeys of white boards, a taller middle with a pediment, a slate-green roof over a red gutter
      const X0 = -2.7, X1 = 2.9, B = -5, F = -1.7, H = 3.9, E = F + .75;
      m.isoBox(X0, B, 0, X1, F, H, W); m.isoBox(X0 - .08, B - .08, 0, X1 + .08, F + .08, .35, ST, { w: 2 }); m.isoBox(X0 - .06, B - .06, 1.95, X1 + .06, F + .06, 2.07, W, { w: 2, cast: false }); m.isoBox(X0 - .2, B - .2, H, X1 + .2, F + .2, H + .12, W, { w: 2, cast: false }); m.isoBox(X0 - .24, B - .24, H + .12, X1 + .24, F + .24, H + .2, RD, { w: 2, cast: false });
      for (const z of row(.6, 1.8, 5).concat(row(2.3, 3.7, 6))) { m.draw('y', F, [[X0, z], [X1, z]], 3); m.draw('x', X1, [[B, z], [F, z]], 3); }
      const win = (s, c, h, z, t, w, n) => { m.rect(s, c, h - w - .08, z - .08, h + w + .08, z + t + .1, 'white', { w: 2 }); m.windowBand(s, c, h - w, z, h + w, z + t, { n, bars: [.36, .68], deep: .06, wall: 'white' }); };
      for (const x of [-1.95, 2.15]) { win('y', F, x, .65, 1.05, .34, 2); win('y', F, x, 2.4, 1.1, .34, 2); }
      for (const y of [-4.2, -3.3, -2.4]) { win('x', X1, y, .65, 1.05, .28, 2); win('x', X1, y, 2.4, 1.1, .28, 2); }
      m.hipRoof(X0, B, X1, F, H + .2, 1.25, 'x', RF, { over: .16, hip: 1, gap: .3, eave: 0, cap: .1 });
      m.isoBox(-.95, F, 0, 1.15, E, H + .45, W); m.isoBox(-1.03, F, 0, 1.23, E + .08, .35, ST, { w: 2 }); m.isoBox(-1.02, F, 1.95, 1.22, E + .07, 2.07, W, { w: 2, cast: false });
      for (const z of [2.3, 2.6, 2.9, 3.2, 3.5, 3.8]) { m.draw('y', E, [[-.95, z], [1.15, z]], 3); m.draw('x', 1.15, [[F, z], [E, z]], 3); }
      win('y', E, .1, 2.42, 1.15, .62, 4); m.archWindow('y', E, -.45, .35, .65, 1.8, { n: 2, bars: [.6, 1], wall: 'white', frame: .08, late: 0, rise: .5 }); m.isoBox(-1.05, F, H + .45, 1.25, E + .1, H + .57, W, { w: 2, cast: false });
      m.gable(-1.05, F - 1.6, 1.25, E + .06, H + .57, .82, 'y', RF, { over: .08, wall: W }); m.patch('y', E + .06, [[-.6, H + .7], [.8, H + .7], [.1, H + 1.16]], 'white', { w: 2 }); m.beam([.1, E + .1, H + 1.4], [.1, E + .1, H + 1.85], .06, RF); m.ball(.1, E + .1, H + 1.9, .07, RF);
      // the great hall of the Japanese house, on the left
      m.isoBox(-5.5, -4.7, 0, -3.6, 1.3, .3, ST, { w: 2 }); m.isoBox(-5.4, -4.6, .3, -3.7, 1.2, 1.75, '#7d6a5b'); m.windowBand('x', -3.7, -4.3, .4, 1, 1.5, { n: 12, bars: [.55], deep: .04, glass: '#eee7d6', wall: '#6a5a4d', shine: false, lit: .8, late: .2 }); m.windowBand('y', 1.2, -5.15, .5, -3.95, 1.4, { n: 4, deep: .04, glass: '#eee7d6', wall: '#6a5a4d', shine: false, late: .3 });
      m.hipRoof(-5.4, -4.6, -3.7, 1.2, 1.75, 1.35, 'y', '#7b8087', { over: .42, hip: .5, sag: .35, curl: .1, gap: .26, wall: '#ece6d8' });
      // the round bed of cycads
      m.cyl(0, .35, 1.15, 0, .16, ST, { n: 28, w: 2 }); m.lot(Iso.ring(0, .35, 1.05, 24), 'grass', { z: .16, w: 2 });
      for (const [x, y, h, r] of [[-.55, -.15, .85, .5], [.15, -.3, 1.5, .55], [.6, .1, 1, .5], [-.7, .55, .55, .46], [-.1, .4, 1.05, .52], [.55, .75, .6, .48], [-.15, 1, .4, .44]]) m.tree(x, y, .16, h, r, { kind: 'palm', trunk: .12, bark: '#8b7b68', mat: '#6f8f5f' });
      // the gate: pillars, two of them with a lamp, fixed iron panels between, the leaves standing open
      const post = (x, k, lamp) => { m.isoBox(x - .27, G - .27, 0, x + .27, G + .27, .4, ST, { w: 2 }); m.isoBox(x - .21, G - .21, .4, x + .21, G + .21, k, ST); m.isoBox(x - .29, G - .29, k, x + .29, G + .29, k + .13, ST, { w: 2 }); m.isoBox(x - .22, G - .22, k + .13, x + .22, G + .22, k + .24, ST, { w: 2 }); if (lamp) { m.beam([x, G, k + .24], [x, G, k + .46], .06, IR); m.ball(x, G, k + .6, .15, 'white'); m.glow([x, G, k + .6], 1.1, .9); m.pool(x, G + .5, 1, .4); } };
      const bars = (p, q, z0, z1) => { const n = Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / .13), at = (t, z) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, z]; for (let k = 0; k <= n; k++) m.path([at(k / n, z0), at(k / n, z1 + .1)], 2); for (const z of [z0 + .04, z0 + .5, z1]) m.path([at(0, z), at(1, z)], 1); };
      for (const s of [-1, 1]) { post(s * 1.05, 2.35, true); post(s * 2.45, 2.25); bars([s * 1.28, G], [s * 2.22, G], .12, 1.75); bars([s * .84, G - .1], [s * .84, G - 1.1], .12, 1.75); }
      for (const [a, b] of [[-5.9, -2.68], [2.68, 3.45]]) { m.isoBox(a, G - .16, 0, b, G + .16, .55, ST, { w: 2 }); bars([a + .06, G], [b - .06, G], .55, 1.35); }
      m.tree(3, -.6, 0, 2.5, .62, { mat: '#93ad68' }); m.tree(-3, 2, 0, 2.2, .58, { kind: 'round' }); m.hedge(1.6, 2.1, 3.2, 2.5, 0, .5); m.hedge(-5.6, 2.2, -3.6, 2.6, 0, .55);
      m.ripples(3.8, -5.5, 4.8, 3.4, 0, 7); m.vehicle('boat', [[4.3, 2.9], [4.3, -5]], { mat: '#a9714c', s: .62, secs: 24 });
      m.walker([[-5.4, 4.15], [4.5, 4.15]], { s: .74, secs: 26 }); m.walker([[0, 4], [0, 1.75], [1.9, 1.3], [1.9, -.6]], { s: .74, coat: '#5f7a8c', secs: 18, from: .3 }); m.birds(-1, -1, 6.6, 3);
    },
  },

  /* Kushida Shrine, the guardian of Hakata: a stone torii on the street, then the dark timber gate with its great red
     lantern, and beside it the house of the kazariyama, the decorated Yamakasa float that stands here the year round,
     thirteen metres high; the old ginkgo behind. */
  kushida: {
    seed: 43,
    build(m) {
      const WD = '#7a5d4a', DK = '#5d4739', TL = '#7c8b99', ST = '#c5bfb2', RED = '#c74a3d', GD = '#d3a94c', C = -2.1, F = .3, B = -1.9, Z = .5;
      m.slab(-6.3, -3.4, 5.95, 5.1); m.lot([-6.3, 4.4, 5.95, 5.1], 'road'); m.lot([-6.3, -3.4, 5.95, 4.4], '#d9d1c1', { w: 0 }); m.lot([C - 1, F + 1.1, C + 1, 4.4], 'paving', { w: 2 }); m.grid(C - 1, F + 1.1, C + 1, 4.4, 0, .5); m.draw('z', 0, [[-6.3, 4.4], [5.95, 4.4]], 2);
      // the gate: a stone terrace with steps, thick posts, lattice on both sides of the way in
      m.isoBox(-5.6, B - .3, 0, 1.4, F + .35, Z, ST); m.steps('y', F + .35, C - 1.35, C + 1.35, 0, 3, Z / 3, .75, ST);
      m.isoBox(C - 2, B, Z, C + 2, F, 3.05, { top: WD, left: WD, right: WD }); m.rect('y', F, C - .72, Z, C + .72, 2.45, '#3f342e', { w: 1 }); m.rect('y', F, C - .5, Z, C + .5, 1.95, warm('#cfa77a')); m.light('y', F, [[C - .5, Z], [C + .5, Z], [C + .5, 1.95], [C - .5, 1.95]], .2, { soft: .5 });
      for (const s of [-1, 1]) { const a = C + s * 1.36; m.rect('y', F, a - .5, 1.3, a + .5, 2.35, '#4a3a30', { w: 2 }); for (const x of row(a - .42, a + .42, 8)) m.draw('y', F, [[x, 1.3], [x, 2.35]], 2); m.draw('y', F, [[a - .56, 1.1], [a + .56, 1.1]], 2); m.draw('y', F, [[a - .56, .8], [a + .56, .8]], 3); }
      for (const y of [-1.5, -.8, -.1]) { m.draw('x', C + 2, [[y, Z], [y, 3.05]], 2); } m.draw('x', C + 2, [[B, 1.1], [F, 1.1]], 2); m.draw('x', C + 2, [[B, 2.45], [F, 2.45]], 2);
      for (const x of [-2, -.8, .8, 2]) m.isoBox(C + x - .11, F, Z, C + x + .11, F + .2, 2.7, WD, { w: 2 }); m.isoBox(C - 2.2, F, 2.45, C + 2.2, F + .24, 2.75, DK, { w: 2 });
      m.isoBox(C - .36, F + .24, 2.3, C + .36, F + .32, 2.74, DK, { w: 2, cast: false }); m.rect('y', F + .32, C - .28, 2.36, C + .28, 2.68, '#d9b45c', { w: 2 });
      m.hipRoof(C - 2, B, C + 2, F + .1, 3.05, 1.6, 'x', TL, { over: .62, hip: .52, sag: .42, curl: .3, gap: .25, wall: WD, cap: .22, horn: .16 });
      // its red lantern, the straw rope, and a white one on each side
      m.loft(C, F + .5, Iso.ring(0, 0, .46, 24), [[1.2, .5], [1.36, .9], [1.65, 1], [1.94, .9], [2.1, .5]], warm(RED), { smooth: true }); m.cyl(C, F + .5, .24, 1.12, 1.2, DK, { n: 16, w: 2, cast: false }); m.sign('y', F + .84, C + .32, 1.52, .24, '神燈', { mat: '#2f2a28' }); m.glow([C, F + .8, 1.75], 1.3, .9); m.pool(C, F + 1.6, 1.5, .5);
      m.beam([C - .75, F + .26, 2.38], [C + .75, F + .26, 2.38], .1, '#d8bd84'); for (const x of [-.42, 0, .42]) m.beam([C + x, F + .3, 2.36], [C + x, F + .3, 2.14], .07, '#d8bd84');
      for (const x of [-1, 1]) { m.loft(C + x, F + .4, Iso.ring(0, 0, .17, 14), [[1.4, .7], [1.5, 1], [1.95, 1], [2.05, .7]], warm('#f4eee0'), { smooth: true, w: 2 }); m.glow([C + x, F + .5, 1.7], .8, .8); }
      // the low corridors on both sides
      for (const [a, b] of [[-5.5, C - 2], [C + 2, 1.05]]) { m.isoBox(a, B + .5, Z, b, F - .5, 1.85, WD); for (const x of row(a + .15, b - .15, Math.round((b - a) / .2))) m.draw('y', F - .5, [[x, .75], [x, 1.6]], 2); m.hipRoof(a, B + .5, b, F - .5, 1.85, .7, 'x', TL, { over: .3, hip: 0, sag: .25, gap: .25, wall: WD }); }
      // the torii on the street and the tall banners beside it
      m.torii('y', 3.65, C, 2.5, 3.3, .19, ST, { up: .18, plaque: '#8f897d' }); const nobori = (x, y, h, ink) => { m.beam([x, y, 0], [x, y, h], .05, 'steel'); m.face([[x + .06, y, h - .1], [x + .5, y, h - .1], [x + .5, y, h - 2.4], [x + .06, y, h - 2.4]], '#f6f3ea', { both: true, w: 2 }); for (const z of row(h - .4, h - 2.1, 6)) m.path([[x + .18, y + .01, z], [x + .38, y + .01, z - .06]], 1); m.casts.push([[[x, y - .03], [x + .5, y - .03], [x + .5, y + .03], [x, y + .03]], h - 2.4, h - .1]); };
      nobori(-4.75, 3.3, 4.1); nobori(-5.55, 2.7, 4.1); m.guardian(-4, 1.9, 0, 1.15); m.guardian(-.2, 1.9, 0, 1.15); m.stoneLantern(.75, 2.1, 0, 1.35); m.isoBox(-5.95, 3.5, 0, -5.6, 3.85, 2.1, ST, { w: 2 }); [...'櫛田神社'].forEach((c, k) => m.sign('y', 3.85, -5.775, 1.65 - k * .4, .17, c, { mat: '#4b463f' }));
      /* the float in its house: two white legs that lean in, with the names of those who give it, a curtain and a gabled roof.
         The house is open in front and deep, so its left wall, floor and back can be seen behind the float */
      const L = 1.45, R = 5.5, G = 1.3, K = -.95, H = 7.2; m.isoBox(L - .16, K, 0, R + .16, G + .15, .3, ST); m.steps('y', G + .15, L + .1, R - .1, 0, 2, .15, .5, ST);
      m.isoBox(L + .1, K, .3, R - .1, K + .1, H, { left: warm('#c3bbad') }, { w: 2 }); for (const [a, b, c, d] of [[L - .06, L + .5, L + .42, L + .04], [R - .5, R + .06, R - .04, R - .42]]) { m.extrude('y', [[a, .3], [b, .3], [c, H], [d, H]], K + .1, G, '#f1eee5');
        m.patch('y', G, [[a, .3], [b, .3], [b - .012, 1.3], [a + .015, 1.3]], '#8e949b', { w: 2 }); for (const k of [0, 1, 2]) { m.draw('y', G, [[a + .02, .3 + k * .33], [b - .02, .63 + k * .33]], 2); m.draw('y', G, [[b - .02, .3 + k * .33], [a + .02, .63 + k * .33]], 2); } }
      m.face([[L + .5, K + .1, .3], [L + .5, G - .03, .3], [L + .42, G - .03, H], [L + .42, K + .1, H]], warm('#c4baaa', .3), { both: true, bias: .01 });
      for (const z of row(1.3, H - .7, 6)) { const x = R + .06 - (z - .3) / (H - .3) * .1; m.path([[x, K + .1, z], [x, G, z]], 3); }
      const names = (x, t) => { [...'奉納山笠'].forEach((c, k) => m.sign('y', G, x, 6.25 - k * .48, .28, c, { mat: k < 2 ? RED : '#2f2c2b' })); [...t].forEach((c, k) => m.sign('y', G, x, 4 - k * .26, .155, c, { mat: '#2f2c2b' })); }; names(L + .22, '博多祇園山笠振興会'); names(R - .22, '九州朝日放送KBC');
      m.face([[L + .42, G - .04, H], [R - .42, G - .04, H], [R - .42, G - .04, H - .36], [L + .42, G - .04, H - .36]], '#6f5790', { both: true, w: 2 }); for (const x of [2.7, 3.48, 4.26]) m.patch('y', G - .04, Iso.ring(x, H - .18, .11, 12), 'white'); m.gable(L + .02, K, R - .02, G, H, .9, 'y', '#8b9199', { over: .3, wall: '#f1eee5' });
      /* The float of the year I saw, "One arrow takes out the sun": the battle of Yashima. Nasu no Yoichi rides his white horse
         into the waves and draws his bow at the fan that the Heike hold up in their boat. It is a hill of things in the round:
         a stand with the poles that carry it, rows of waves that go back and up, a mountain of rocks, halls on its ledges */
      const v = c => c.t ? c : warm(c, .42), X = 2.95, S = { w: 3, cast: false }, F0 = { w: 0, cast: false }, SM = { smooth: true, w: 3, cast: false }, B2 = { w: 2, cast: false }, SQ = [[-1, -1], [1, -1], [1, 1], [-1, 1]], O = (a, b = a, n = 12) => Iso.ring(0, 0, a, n, b);
      const BL = { t: '#6f9bd0', l: '#2f62a0', r: '#22477a', nt: '#4a6f9c', nl: '#3a5f8f', nr: '#2a466e' }, PALE = '#f1f3ef', OC = '#b98c38', GO = '#e0b850', GR = '#2f6b57', SK = '#ecd3b4', HR = '#2d2828', BW = '#8d4a3a';
      // what is painted on a thing: it lies only a hair in front of it, so what stands before it hides it
      const lay = (side, c, pts, mat, bias = .008) => m.face(pts.map(p => m.at(side, c, p[0], p[1])), v(mat), { both: true, bias }), line = (...P) => P.slice(1).forEach((p, i) => m.edge(P[i], p, 2, null, .02)), box = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]];
      // a scale: half a round, as thick as th, with bands of colour in it (a wave, or a fan of rock). It stands on the wall `side` at c
      const scale = (side, c, h, z, r, t, C, th = .08) => { const arc = k => Array.from({ length: 9 }, (_, i) => { const u = i / 8 * Math.PI, x = r * k * Math.cos(u), y = r * 1.2 * k * Math.sin(u); return [h + x * Math.cos(t) - y * Math.sin(t), z + x * Math.sin(t) + y * Math.cos(t)]; }); m.extrude(side, arc(1), c, c + th, v(C[0]), F0); arc(1).slice(1).forEach((p, i, A) => m.edge(m.at(side, c + th, ...(i ? A[i - 1] : arc(1)[0])), m.at(side, c + th, ...p), 3, null, .01)); [.8, .56, .34].forEach((k, i) => lay(side, c + th, arc(k), C[i + 1], .006 * (i + 1))); };
      const WAVE = [PALE, BL, PALE, BL], ROCK = [HR, GR, GO, BW];
      // the poles that carry it, its body with a red cloth and crests, the stand of green bamboo tied with gold, pine round its edge
      for (const x of [2.36, 2.76, 3.14, 3.54]) { m.loft(x, .52, O(.055, .055, 10), [[0, 1]], 'wood', F0); m.beam([x, -.3, .56], [x, G + .02, .56], .11, v('#a99b87'), { w: 3 }); m.face(Iso.ring(x, .56, .068, 12).map(p => [p[0], G + .03, p[1]]), v('#dccfb8'), { both: true, w: 2 }); }
      m.isoBox(X - .62, -.2, .3, X + .62, .92, .7, v('#6b5444'), S); m.isoBox(X - .66, -.24, .66, X + .66, .96, 1.02, v('#b2312e'), B2);
      for (const x of [-.38, 0, .38]) { lay('y', .96, Iso.ring(X + x, .84, .11, 14), PALE); lay('y', .96, Iso.ring(X + x, .84, .045, 10), '#b2312e', .016); } for (const y of [.1, .6]) { lay('x', X + .66, Iso.ring(y, .84, .11, 14), PALE); lay('x', X + .66, Iso.ring(y, .84, .045, 10), '#b2312e', .016); }
      const st = (t, k) => [X + k * (.68 + .166 * t), .36 + .62 + .152 * t, 1.02 + .58 * t], sx = (t, k) => [X + .68 + .167 * t, .36 + k * (.62 + .152 * t), 1.02 + .58 * t], strap = (f, k, w, c) => m.face([f(0, k - w), f(0, k + w), f(1, k + w), f(1, k - w)], v(c), { both: true, bias: c === GO ? .008 : .012 });
      m.loft(X, .36, SQ.map(p => [p[0] * .68, p[1] * .62]), [[1.02, 1], [1.6, 1.245]], v('#7a9a4d'), B2); for (const f of [st, sx]) {  for (const k of f === st ? [-.75, -.38, .38, .75] : [-.6, 0, .6]) strap(f, k, .035, GO); } strap(st, 0, .15, '#b2312e');
      m.isoBox(X - .9, -.44, 1.6, X + .9, 1.14, 1.7, v('#48664a'), B2);
      // the sea: every row of waves stands a step behind the one in front of it, and a step higher; it turns the corner on the right
      for (let k = 0; k < 10; k++) { const y = 1.02 - k * .09, z = 1.7 + k * .19, a = X - .8 - [0, .04, .1, .16, .2, .22, .24, .24, .22, .2][k], b = X + (k < 3 ? .3 : .84 - Math.max(0, k - 4) * .05); if (k < 3) m.isoBox(X + .3, -.3, z, X + .8, .6, z + .19, BL, F0); m.isoBox(a, y - .1, z, b, y, z + .19, BL, F0); m.isoBox(a + .02, -.3, z, b - .02, y - .1, z + .185, BL, F0);
        const n = Math.round((b - a) / .36), g = (b - a) / n; for (let i = 0; i < n + (k % 2); i++) { const h = a + g * (i + (k % 2 ? 0 : .5)); scale('y', y, Math.max(a + .1, Math.min(b - .1, h)), z - .02, .19 + .05 * m.rnd(), (m.rnd() - .5) * .5 + (h < X ? .15 : -.2), WAVE); }
        for (let h = Math.min(.44, y - .2) - (k % 2) * .16; h > -.3 && h > (k < 3 ? X + .8 : b) - 3.98; h -= .34) scale('x', k < 3 ? X + .8 : b, h, z - .02, .19 + .03 * m.rnd(), -.15, WAVE, .06); }
      // the mountain: three ledges of ochre rock, with fans of gold and green round their edges
      for (const [a, b, y, z0, z1] of [[-.92, .5, .12, 3.5, 3.94], [-.78, .34, -.04, 3.94, 4.28], [-.62, .14, -.18, 4.28, 4.56]]) { m.isoBox(X + a, -.5, z0, X + b, y, z1, v(OC), S); const w = b - a; for (const k of [0, .5, 1]) scale('y', y, X + a + w * (.06 + .88 * k), z0 + .1 + .1 * Math.abs(k - .5), .19, (.5 - k) * 1.1, ROCK, .06); for (const h of [y - .16, y - .42]) scale('x', X + b, h, z0 + .1, .17, -.2, ROCK, .06); }
      for (const [x, y, z, r, h] of [[-.5, .2, 3.5, .14, .46], [.36, .2, 3.52, .16, .4], [-.18, .02, 3.94, .12, .34]]) m.loft(X + x, y, O(r, r * .8, 6), [[z, 1], [z + h * .6, .8], [z + h, .15]], v(GO), S);
      // its halls, red and gold, with roofs on all four sides
      const hall = (x, y, z, s, c, rf, n = 2) => { for (let k = 0; k < n; k++) { const b = s * (1 - .16 * k), t = z + k * s * .72; m.isoBox(x - b * .5, y - b * .4, t, x + b * .5, y + b * .4, t + s * .46, v(c), S); for (const q of [-.32, 0, .32]) { lay('y', y + b * .4, box(x + b * (q - .06), t, x + b * (q + .06), t + s * .4), PALE); if (q) lay('x', x + b * .5, box(y + b * (q * .8 - .05), t, y + b * (q * .8 + .05), t + s * .4), PALE); } m.loft(x, y, SQ.map(p => [p[0] * b * .5, p[1] * b * .42]), [[t + s * .42, 1.62], [t + s * .5, 1.6], [t + s * .74, .84]], v(rf), S); } m.loft(x, y, O(s * .12, s * .12, 8), [[z + n * s * .72, 1], [z + n * s * .72 + s * .22, .2]], v(GO), S); };
      hall(X - .16, .25, 3.56, .42, '#c43c33', '#8a5a40'); hall(X + .2, .1, 3.94, .3, GO, '#a5673c'); hall(X - .24, -.26, 4.56, .3, '#c43c33', '#8a5a40'); for (const [k, t] of [[-2, .55], [-1, .25], [0, 0], [1, -.25], [2, -.55]]) { const x = X - .24 + k * .17, z = 4.98 - k * k * .05, T = (a, b) => [x + a * Math.cos(t) - b * Math.sin(t), z + a * Math.sin(t) + b * Math.cos(t)]; m.extrude('y', [T(-.07, -.09), T(.07, -.09), T(.08, .08), T(-.08, .08)], -.5, -.42, v(GO), S); m.extrude('y', [T(-.03, .08), T(.03, .08), T(.04, .14), T(-.04, .14)], -.49, -.43, v('#c43c33'), S); }
      // the general on the left ledge, in a golden helmet; peonies on both sides
      const helmet = (x, y, z, r) => { m.dome(x, y, r * 1.15, z, r * 1.2, v(HR), { n: 12, steps: 3, w: 3, cast: false }); for (const k of [-1, 1]) m.beam([x + k * r * .3, y + r, z + r * .5], [x + k * r * 1.3, y + r, z + r * 2], .04, v(GO), { w: 1 }); m.face([[x - r * .5, y + r * 1.1, z + r * .3], [x + r * .5, y + r * 1.1, z + r * .3], [x + r * 1.3, y + r, z + r * 2.1], [x, y + r, z + r * .9], [x - r * 1.3, y + r, z + r * 2.1]].slice(0, 3), v(GO), { both: true, w: 3 }); m.face([[x - r * .5, y + r * 1.1, z + r * .3], [x + r * .5, y + r * 1.1, z + r * .3], [x - r * 1.3, y + r, z + r * 2.1]], v(GO), { both: true, w: 3 }); };
      m.loft(X - .74, .3, O(.13, .1), [[3.5, .8], [3.74, 1], [3.78, .9]], v(HR), SM); m.loft(X - .74, .3, O(.15, .11), [[3.74, 1.15], [3.9, .85], [4.06, 1], [4.14, .5]], v('#a5563c'), SM); m.ball(X - .74, .32, 4.2, .07, v(SK), { w: 3 }); helmet(X - .74, .32, 4.23, .07); m.beam([X - .86, .36, 4.04], [X - .68, .46, 3.9], .09, v('#7fa35a'), { w: 3 });
      for (const [x, y, z, c] of [[-1.08, .2, 4.02, RED], [-1, .26, 3.92, RED], [-1.02, .2, 4.12, '#a8372f'], [.5, .2, 4.06, RED], [.58, .24, 3.98, PALE], [.54, .18, 4.16, '#a8372f']]) m.ball(X + x, y, z, .065, v(c), { w: 3 });
      // two of the Heike's boats with roofs, far off on the left; then the great one, with a noble in cream and his tall hat, a lady in
      // white and scarlet who holds out a fan, and at the bow the fan on its pole, a red sun on gold
      const LENS = Array.from({ length: 20 }, (_, i) => { const u = i / 20 * Math.PI * 2, c = Math.cos(u); return [Math.sign(c) * Math.abs(c) ** .8, Math.sign(Math.sin(u)) * Math.abs(Math.sin(u)) ** 1.5]; }), hull = (x, y, z, l, w, h) => { m.loft(x, y, LENS.map(p => [p[0] * l, p[1] * w]), [[z, .5], [z + h * .5, .82], [z + h, 1]], v(BW), { ...SM, w: l > .5 ? 2 : 3, top: v('#c98a5c') }); lay('z', z + h, LENS.map(p => [x + p[0] * l * .84, y + p[1] * w * .7]), '#6b3a2c'); };
      for (const [x, y, z] of [[-.86, .48, 3.24], [-.84, .76, 2.84]]) { hull(X + x, y, z, .34, .12, .12); m.isoBox(X + x - .2, y - .07, z + .12, X + x + .2, y + .07, z + .2, v(BW), S); m.gable(X + x - .22, y - .08, X + x + .22, y + .08, z + .2, .08, 'x', v('#d9ab5c'), { over: .02, w: 3, cast: false, wall: v('#d9ab5c') }); }
      const by = .84, bz = 2.98, bx = X - .14; hull(bx + .5, by, bz, .86, .25, .26); m.beam([bx + 1.24, by, bz + .24], [bx + 1.52, by, bz + .4], .1, v(GO), { w: 3 }); m.beam([bx - .26, by, bz + .24], [bx - .42, by, bz + .42], .1, v(GO), { w: 3 });
      m.loft(bx + .22, by, O(.19, .15), [[bz + .24, 1.1], [bz + .34, 1.15], [bz + .56, .72], [bz + .68, .45]], v('#ece0b8'), SM); m.beam([bx + .1, by + .08, bz + .56], [bx + .16, by + .2, bz + .4], .09, v('#d8c893'), { w: 3 }); m.ball(bx + .22, by + .02, bz + .75, .07, v(SK), { w: 3 }); m.loft(bx + .21, by, O(.062, .062, 10), [[bz + .79, 1], [bz + .86, .9], [bz + 1.02, .5]], v(HR), SM); m.loft(bx + .23, by + .07, O(.035, .03, 8), [[bz + .58, .2], [bz + .71, 1]], v(HR), F0);
      m.loft(bx + .74, by, O(.16, .13), [[bz + .24, 1.05], [bz + .66, .6]], v('#c8324a'), SM); m.loft(bx + .74, by, O(.12, .1), [[bz + .64, .85], [bz + .8, 1.05], [bz + .92, .4]], v('#f7f4ee'), SM); m.beam([bx + .67, by + .02, bz + .84], [bx + .54, by + .02, bz + 1.04], .1, v('#f7f4ee'), { w: 3 }); m.beam([bx + .84, by + .04, bz + .84], [bx + .88, by + .1, bz + .6], .1, v('#f7f4ee'), { w: 3 }); m.ball(bx + .73, by - .02, bz + 1, .085, v(HR), { w: 3 }); m.ball(bx + .74, by + .06, bz + .98, .055, v('#fbf3e8'), { w: 3 });
      const fanAt = (x, y, z, r, t, c) => m.extrude('y', [[x, z], ...Array.from({ length: 9 }, (_, i) => { const u = t + (i / 8 - .5) * 2.3; return [x + r * Math.sin(u), z + r * Math.cos(u)]; })], y, y + .03, v(c), S); fanAt(bx + .53, by + .02, bz + 1.02, .19, -.15, '#e8b7a0'); m.beam([bx + 1.18, by + .04, bz + .28], [bx + 1.3, by + .04, bz + .84], .04, v(HR), { w: 1 }); fanAt(bx + 1.3, by + .03, bz + .8, .24, .12, '#e9bf4f'); lay('y', by + .06, Iso.ring(bx + 1.32, bz + .95, .055, 12), '#d2352b', .016);
      // Yoichi on his horse, which leaps out of the waves in front: its round body, neck, head and legs; red cords, a bow drawn at the fan
      const hx = X - .3, hy = 1.14, hz = 2.44, W = v('#f6f2e8'), PU = v('#7d5a94'), leg = (...P) => { for (let i = 0; i + 1 < P.length; i++) m.beam(P[i], P[i + 1], .115 - i * .02, W, { open: true, w: 3, n: [0, .75, .66] }); };
      leg([hx - .24, hy - .1, hz], [hx - .52, hy - .08, hz - .06], [hx - .56, hy - .08, hz - .28]); m.beam([hx + .38, hy, hz + .1], [hx + .54, hy, hz + .22], .12, PU, { w: 3, n: [0, .9, .4] }); m.beam([hx + .5, hy, hz + .22], [hx + .68, hy, hz + .1], .13, PU, { w: 3, n: [0, .9, .4] });
      m.loft(hy, hz, O(.16, .18), [[hx - .42, .55, 0, .06], [hx - .36, .88, 0, .03], [hx - .24, 1.02], [hx, .94], [hx + .2, 1.04, 0, .02], [hx + .34, .88, 0, .03], [hx + .41, .55, 0, .04], [hx + .44, .1, 0, .04]], W, { ...SM, along: 'x' });
      m.loft(hx - .3, hy, O(.15, .1), [[hz + .02, 1.05], [hz + .18, .9, -.07], [hz + .32, .74, -.14], [hz + .42, .66, -.18], [hz + .5, .4, -.19]], W, SM); m.loft(hy + .02, hz + .4, O(.07, .09), [[hx - .84, .5, 0, -.26], [hx - .78, .7, 0, -.23], [hx - .64, .84, 0, -.11], [hx - .5, 1.02, 0, .01], [hx - .42, .8, 0, .04]], W, { ...SM, along: 'x' });
      for (const k of [-.05, .05]) m.face([[hx - .5, hy + k + .02, hz + .48], [hx - .42, hy + k + .02, hz + .48], [hx - .47, hy + k + .02, hz + .62]], W, { both: true, w: 3 }); m.beam([hx - .4, hy + .06, hz + .5], [hx - .2, hy + .08, hz + .2], .09, v('#d9cda8'), { w: 3 }); m.ball(hx - .54, hy + .12, hz + .43, .017, HR, { w: 3 });
      leg([hx + .24, hy + .15, hz - .04], [hx + .36, hy + .16, hz - .24], [hx + .24, hy + .17, hz - .42]); leg([hx - .26, hy + .16, hz - .04], [hx - .5, hy + .17, hz - .1], [hx - .5, hy + .17, hz - .34]);
      m.loft(hy, hz, O(.175, .195), [[hx - .27, 1.02], [hx - .1, 1]], PU, { ...SM, along: 'x' }); m.loft(hy, hz + .01, O(.18, .2), [[hx - .33, .98], [hx - .27, 1.02]], v('#c43c33'), { ...SM, along: 'x' });
      m.loft(hy, hz + .01, O(.175, .195), [[hx - .04, 1], [hx + .15, 1]], v('#b98c38'), { ...SM, along: 'x' });
      m.beam([hx + .02, hy + .16, hz + .16], [hx - .06, hy + .22, hz - .1], .13, v('#8f3f35'), { w: 3 }); m.beam([hx - .06, hy + .22, hz - .1], [hx - .1, hy + .24, hz - .18], .09, v(HR), { w: 3 }); m.loft(hx, hy, O(.17, .14), [[hz + .14, 1.15], [hz + .3, .8]], v('#8f3f35'), SM); m.loft(hx, hy, O(.14, .11), [[hz + .28, .9], [hz + .42, 1], [hz + .54, 1.1], [hz + .62, .5]], v('#8a8652'), { ...SM, rings: [1, 2] });
      m.ball(hx, hy + .02, hz + .7, .072, v(SK), { w: 3 }); helmet(hx, hy + .02, hz + .72, .075); m.beam([hx + .1, hy + .04, hz + .54], [hx + .4, hy + .08, hz + .66], .11, v('#c0573f'), { w: 3 }); m.beam([hx - .1, hy + .06, hz + .54], [hx - .26, hy + .12, hz + .58], .12, v('#c0573f'), { w: 3 }); m.beam([hx - .26, hy + .12, hz + .58], [hx - .02, hy + .16, hz + .6], .08, v('#c0573f'), { w: 3 });
      const bow = Array.from({ length: 9 }, (_, i) => { const u = (i / 8 - .5) * 2.2 + .35; return [hx + .12 + .34 * Math.cos(u), hy + .13, hz + .62 + .44 * Math.sin(u)]; }); line(...bow); line(bow[0], [hx - .02, hy + .17, hz + .6], bow[8]); line([hx - .02, hy + .17, hz + .6], [hx + .6, hy + .13, hz + .82]);
      // in front on the right a shrine among golden rocks, the board with the title; in the middle a white wand of paper
      for (const [x, y, z, r, h] of [[.44, 1.0, 1.7, .14, .34], [.76, .98, 1.7, .16, .44], [.4, .84, 1.7, .16, .56], [.78, .8, 1.7, .16, .66], [.6, .7, 1.7, .2, .7]]) m.loft(X + x, y, O(r, r * .85, 6), [[z, 1], [z + h * .6, .8], [z + h, .12]], v(x === .6 ? OC : GO), S);
      m.isoBox(X + .46, .82, 1.7, X + .74, 1.04, 1.94, v('#c9c4b8'), S); hall(X + .6, .93, 1.94, .26, '#c43c33', '#8a5a40'); m.isoBox(X + .2, 1.06, 1.7, X + .33, 1.1, 2.44, v('#d9a869'), S); [...'鏑矢一箭抜日輪'].forEach((c, k) => m.sign('y', 1.1, X + .265, 2.35 - k * .1, .07, c, { mat: '#3a2a22' }));
      m.loft(X, 1.1, O(.12, .06, 8), [[1.7, 1], [2.05, .5], [2.3, .06]], v('#fbf8f0'), S);
      // the red fence in front, and its light at night
      for (const x of row(L + .62, R - .62, 15)) m.extrude('y', [[x - .06, .3], [x + .06, .3], [x + .06, .78], [x, .86], [x - .06, .78]], G + .04, G + .09, RED, { w: 2, cast: false }); m.isoBox(L + .62, G, .56, R - .62, G + .04, .63, RED, { w: 2, cast: false }); m.pool(3.4, G + .9, 1.8, .5); m.glow([3.6, G, 3.8], 2.4, .4, { ry: 3, core: false });
      m.tree(1.4, -2.7, 0, 5.4, 1.25, { mat: '#9dbb72', trunk: .34 }); m.tree(5.3, -2.8, 0, 3.6, .8); m.tree(-5.5, -3, 0, 4, .95);
      m.walker([[C, 4.9], [C, 1.7]], { s: .74, secs: 14 }); m.walker([[-5.6, 4.75], [5.4, 4.75]], { s: .74, coat: '#5f7a8c', secs: 26, from: .3 }); m.walker([[4.4, 2.6], [.7, 2.3], [.4, 3.9]], { s: .74, coat: '#caa15a', secs: 20, from: .5 }); m.birds(-1, -1, 7.4, 3);
    },
  },

  /* The Starbucks on the way to Dazaifu Tenmangu (Kengo Kuma, 2011): one tall storey on a deep, narrow plot, pressed in
     between two older shops. Its front is a plain frame, two concrete walls and a flat dark roof; inside it about two
     thousand sticks of cedar cross in rows on the walls and the ceiling and point out at the street. An upright slab with
     the name, horsetails along the way in, the glass set back, a long table and log stools. */
  starbucks: {
    seed: 44,
    build(m) {
      const CON = '#b9b2a6', WD = '#d9a163', END = '#f0c58c', DK = '#4b4946', TL = '#7f868d', X0 = -2.75, X1 = 2.75, F = 1.5, B = -3.5, H = 3.8, T = .17, IN = '#4d4239';
      m.slab(-5, -4, 5, 4.1); m.lot([-5, 2, 5, 4.1], '#c3beb6', { w: 2 }); m.grid(-5, 2, 5, 4.1, 0, .6, .42); m.lot([-5, -4, 5, 2], 'paving', { w: 0 }); m.draw('z', 0, [[-5, 2.1], [5, 2.1]], 2);
      // the frame: two walls, a dark ceiling and the back of the room, seen under the sticks
      const G0 = .05, GY = F - .95; m.isoBox(X0, B, 0, X0 + T, F, H, { top: CON, left: CON, right: '#9d968b' }); m.isoBox(X1 - T, B, 0, X1, F, H, CON); m.isoBox(X0 + T, B, 0, X1 - T, F, .06, '#ddd8cd', { w: 2, cast: false });
      m.isoBox(X0 + T, B, .06, X1 - T, F - 1.9, H, { top: CON, left: warm(IN), right: CON }, { w: 2 }); m.rect('y', F - 1.9, X0 + .55, .06, G0 - .2, 2.1, warm('#6a5c4e'), { w: 2 }); m.light('y', F - 1.9, [[X0 + T, .08], [G0, .08], [G0, 2.6], [X0 + T, 2.6]], .1, { soft: .8 });
      // the glass on the right half: a corner post, shelves and the counter behind it
      m.isoBox(G0, F - 1.9, .06, X1 - T, GY, H, { top: CON, left: warm('#8a7a68'), right: CON }, { w: 2 }); m.windowBand('y', GY, G0, .06, X1 - T, 2.5, { n: 3, bars: [], deep: 0, glass: warm('#9fb2b3'), late: 0 }); m.isoBox(G0 - .05, GY - .05, .06, G0 + .05, GY + .05, H, DK, { w: 2, cast: false });
      m.isoBox(.3, GY + .14, .46, 1.75, GY + .54, .52, warm('#d3a063'), { w: 2, cast: false }); for (const [x, y] of [[.38, GY + .48], [1.68, GY + .48], [1.68, GY + .2]]) m.beam([x, y, .06], [x, y, .46], .05, DK); for (const [x, y] of [[.5, GY + .76], [1.02, GY + .8], [1.52, GY + .76]]) m.cyl(x, y, .13, .06, .36, warm('#dba459'), { n: 14, w: 2, cast: false });
      // the sticks: every node is a cross of two, one row over another. Each row hangs a little lower and further in, and they come down the walls
      const stick = (p, q, t = .077) => { m.beam(p, q, t, warm(WD)); m.beam([q[0] - (q[0] - p[0]) * .1, q[1] - (q[1] - p[1]) * .1, q[2] - (q[2] - p[2]) * .1], q, t, warm(END)); }, j = k => (m.rnd() - .5) * k;
      const at = x => Math.max(X0 + T + .04, Math.min(X1 - T - .04, x)); for (let r = 5; r >= 0; r--) { const d = .05 + r * .09, z = H - .34 - r * .3, n = r % 2 ? 9 : 10, L = X0 + T + .2, R = X1 - T - .2; for (let k = 0; k < n; k++) { const x = L + (R - L) * (k + (r % 2 ? .5 : 0)) / 9, mid = Math.abs(x) / R; if (r > 4 && mid < .3) continue; for (const s of [-1, 1]) stick([at(x - s * (.3 + j(.08))), F - d - .22 - j(.06), z + .24 + j(.05)], [at(x + s * (.27 + j(.08))), F - d + .06 + j(.05), z - .17 + j(.06)]); } }
      for (const z of row(.34, H - .8, 9)) for (const y of [F - 1.3, F - .72, F - .16]) for (const s of [-1, 1]) stick([X0 + T + .02, y - s * .3, z - .11], [X0 + T + .22, y + s * .24, z + .1]);
      for (const [k, z] of row(.3, H - .9, 9).entries()) { const e = z < 1.5 ? .17 : .28, x = X1 - T - e - .06 - (k % 2 ? 0 : e * .7); for (const s of [-1, 1]) stick([at(x - s * e), F - .24, z - .1], [at(x + s * e), F - .03 + j(.05), z + .1]); }
      m.glow([.1, F - .3, 1.7], 2.6, .5, { core: false }); m.pool(0, F + .9, 2.4, .6);
      // the flat roof: a thin dark edge that comes out over the walls, seams, two skylights
      m.isoBox(X0 - .12, B - .05, H, X1 + .12, F + .14, H + .1, { top: '#a3a5a4', left: DK, right: DK }); for (const x of row(X0 + .2, X1 - .2, 11)) m.draw('z', H + .1, [[x, B - .05], [x, F + .14]], 3); for (const y of [-2.7, -1.2]) { m.isoBox(-.8, y, H + .1, .8, y + .7, H + .24, { top: warm('#b9cdd2'), left: '#8d8f8e', right: '#8d8f8e' }, { w: 2 }); m.light('z', H + .24, [[-.74, y + .06], [.74, y + .06], [.74, y + .64], [-.74, y + .64]], .2, { soft: .7 }); }
      // the name, written up a dark slab that stands in the opening, and the two round signs
      m.isoBox(X0 + T + .16, F - .06, 0, X0 + T + .6, F + .06, 2.95, '#55565a'); m.sign('y', F + .06, X0 + T + .455, 1.4, .2, 'STARBUCKS COFFEE', { mat: '#f4f1ea', up: true, fit: 2.45, night: '#fff6e2' }); m.glow([X0 + .6, F + .1, 1.25], 1, .35, { ry: 1.5, core: false });
      const mark = (x, y, z, r) => { const GN = { t: '#2f7a56', l: '#2f7a56', r: '#2f7a56', nt: '#2f8f62', nl: '#2f8f62', nr: '#2f8f62' }, P = (q, k = 20) => Iso.ring(x, z, r * q, k), poly = L => L.map(([a, b]) => [x + a * r, z + b * r]), WH = { t: '#f7f5ee', l: '#f7f5ee', r: '#f7f5ee', nt: '#fbf6e6', nl: '#fbf6e6', nr: '#fbf6e6' }; m.beam([x, y - .06, z + r], [x, y - .06, H - .3], .04, DK); m.face(P(1).map(p => [p[0], y, p[1]]), GN, { both: true, w: 1 }); m.patch('y', y, P(.88), WH); m.patch('y', y, P(.8), GN);
        const oval = (dz, a, b) => Array.from({ length: 14 }, (_, i) => [x + r * a * Math.cos(i * Math.PI / 7), z + r * (dz + b * Math.sin(i * Math.PI / 7))]); m.patch('y', y, oval(.06, .34, .4), WH); m.patch('y', y, oval(.08, .2, .25), GN); m.patch('y', y, oval(.08, .15, .2), WH); m.patch('y', y, poly([[-.24, .38], [-.3, .62], [-.12, .54], [0, .74], [.12, .54], [.3, .62], [.24, .38]]), WH); m.patch('y', y, poly([[-.12, -.3], [.12, -.3], [.2, -.76], [-.2, -.76]]), WH); for (const s of [-1, 1]) m.patch('y', y, poly([[s * .26, -.7], [s * .52, -.52], [s * .7, 0], [s * .56, .3], [s * .46, .02], [s * .4, -.3]]), WH); m.glow([x, y + .05, z], r * 2.4, .22, { core: false }); };
      mark(-.75, F - .3, 1.55, .25); mark(2.02, F + .04, 2.3, .33);
      // horsetails in their strip of gravel, along the wall
      m.lot([X0 + T + .02, F - 1.5, X0 + T + .62, F - .12], '#8f8b83', { z: .06, w: 2 }); for (let k = 0; k < 22; k++) { const x = X0 + T + .28 + m.rnd() * .4, y = F - .95 + m.rnd() * .76; m.beam([x, y, .06], [x + j(.05), y, .85 + m.rnd() * .5], .076, k % 3 ? '#6f9460' : '#54774a', { w: 0 }); }
      // the shop on the left: white plaster, two storeys, its gable to the street
      const WH = '#ece7db'; m.isoBox(-4.8, -3.3, 0, X0 - .3, 1.45, 4, WH); m.tileRoof(-4.8, -3.3, X0 - .3, 1.45, 4, .7, 'y', TL, { over: .2, gap: .26, wall: WH }); m.windowBand('y', 1.45, -4.5, 2.6, -3.35, 3.35, { n: 4, wall: WH, lit: .5 }); m.rect('y', 1.45, -4.68, .04, -3.16, 1.45, warm('#7d6250'), { w: 2 }); for (const x of row(-4.5, -3.35, 8)) m.draw('y', 1.45, [[x, .04], [x, 1.45]], 2); m.light('y', 1.45, [[-4.64, .06], [-3.2, .06], [-3.2, 1.42], [-4.64, 1.42]], .3, { soft: .6 });
      m.tileRoof(-4.8, 1.45, X0 - .36, 2, 1.62, .26, 'x', TL, { over: .05, gap: .24, cap: false }); for (const [a, b] of [[-4.5, -4.12], [-4.08, -3.7], [-3.66, -3.28]]) m.face([[a, 1.78, 1.5], [b, 1.78, 1.5], [b, 1.78, 1.05], [a, 1.78, 1.05]], '#5d7a8c', { both: true, w: 2 });
      // the shop on the right: a tiled roof along the street, a red awning, boxes of sweets
      const CR = '#ddd3c1', Q = X1 + .36, E = 4.78; m.isoBox(Q, -2.4, 0, E, 1.3, 3.1, CR); m.tileRoof(Q, -2.4, E, 1.3, 3.1, .66, 'x', TL, { over: .18, gap: .26, wall: CR }); m.windowBand('y', 1.3, Q + .2, 2.1, E - .2, 2.7, { n: 4, wall: CR, lit: .6 }); for (const z of [.75, 2.05]) m.windowBand('x', E, -1.4, z, -.1, z + .7, { n: 3, wall: CR, lit: .6 });
      m.rect('y', 1.3, Q + .1, .04, E - .1, 1.35, warm('#a98a69'), { w: 2 }); m.light('y', 1.3, [[Q + .12, .06], [E - .12, .06], [E - .12, 1.33], [Q + .12, 1.33]], .1, { soft: .7 }); m.face([[Q - .04, 1.3, 1.76], [E + .04, 1.3, 1.76], [E + .04, 1.92, 1.44], [Q - .04, 1.92, 1.44]], '#c9503f', { both: true, w: 1 }); m.face([[Q - .04, 1.92, 1.44], [E + .04, 1.92, 1.44], [E + .04, 1.92, 1.28], [Q - .04, 1.92, 1.28]], '#f3ece0', { both: true, w: 2 }); for (const x of row(Q + .15, E - .15, 8)) m.path([[x, 1.3, 1.76], [x, 1.92, 1.44]], 2);
      for (const [x, c] of [[Q + .08, '#d9b45c'], [Q + .6, '#c97a5a'], [Q + 1.12, '#8fa77a']]) { m.isoBox(x, 1.42, 0, x + .44, 1.8, .42, warm('#b98d64'), { w: 2, cast: false }); m.isoBox(x + .05, 1.47, .42, x + .39, 1.75, .5, warm(c), { w: 2, cast: false }); } m.pool(3.9, 2.1, 1.3, .45);
      m.tree(3.9, -3.1, 0, 3, .75, { mat: '#9ab573' });
      m.walker([[-4.6, 2.6], [4.6, 2.6]], { s: .8, secs: 25 }); m.walker([[4.6, 3.3], [-4.6, 3.3]], { s: .8, coat: '#5f7a8c', secs: 28, from: .35 }); m.walker([[-3.4, 3], [-1, 2.4], [-1, .7]], { s: .8, coat: '#caa15a', secs: 17, from: .2 }); m.walker([[-4.4, 3.75], [4.4, 3.75]], { s: .8, coat: '#7d9a78', secs: 31, from: .7 }); m.birds(-1, -2, 5.6, 3);
    },
  },

  /* The temporary hall of Dazaifu Tenmangu (Sou Fujimoto, May 2023 to May 2026), where the god stayed while the main hall
     was repaired: a black platform and a dark room, and over them one thin round sheet, low in front and swept up high at
     the back like the old hall's own roof, on slim posts. A forest from the shrine's own woods grows on it, about sixty
     kinds of plants. Taken down since. */
  karidono: {
    seed: 45,
    build(m) {
      const BK = '#45423f', BR = '#33302d', GD = '#d8ae4a', V = '#c4604a', CX = -.35, CY = -.9, RX = 4.35, RY = 3.35, LOW = 2.16, UP = 3, T = .13, P = .34;
      // the height of the sheet: it depends only on how far back you are
      const zf = y => LOW + UP * Math.pow(Math.max(0, (CY + RY - y) / (2 * RY)), 2.5), rim = (a, k = 1) => [CX + RX * k * Math.cos(a), CY + RY * k * Math.sin(a)];
      m.slab(-5.8, -5.3, 5.3, 5.3); m.lot([-5.8, -5.3, 5.3, 5.3], '#ddd2bd', { w: 0 }); m.lot([CX - 1.35, 2.2, CX + 1.35, 5.3], 'paving', { w: 2 }); m.grid(CX - 1.35, 2.2, CX + 1.35, 5.3, 0, .54);
      // the platform, as wide as the roof, its steps and the two rails in front
      const X0 = CX - 3.95, X1 = CX + 3.95, B = -3.3, F = 2.05, A = 1.12; m.isoBox(X0, B, 0, X1, F, P, BK); m.steps('y', F, CX - .75, CX + .75, 0, 3, P / 3, .55, BK);
      for (const s of [-1, 1]) m.rail([[CX + s * 1.75, F + .02, 0], [CX + s * 1.75, F + .85, 0]], .42, { gap: .28, mid: true }); m.rail([[CX + 2.6, F - .05, P], [X1 - .06, F - .05, P], [X1 - .06, .4, P]], .34, { gap: .3 });
      // the room: black side walls that rise with the roof, open in front
      const W0 = CX - 2.85, W1 = CX + 2.85, ys = row(B + .2, F - .55, 9), top = (x, y) => zf(y) - T;
      m.prism([[W1 - .14, B + .2], ...ys.map(y => [W1, y]), [W1 - .14, F - .55]], P, top, BK, { w: 0 }); m.path(ys.map(y => [W1, y, top(0, y)]), 2); m.draw('x', W1, [[F - .55, P], [F - .55, top(0, F - .55)]], 1); for (const y of row(B + .7, F - 1, 6)) m.draw('x', W1, [[y, P], [y, top(0, y)]], 3);
      m.isoBox(W0, A - .5, P, W0 + .14, F - .55, 2.1, BK); m.isoBox(W0, A - .3, P, W1 - .14, A, 2.1, { top: BK, left: '#3b3835', right: BK }, { w: 2 }); m.lot([W0 + .14, A, W1 - .14, F], '#54504c', { z: P, w: 0 }); m.grid(W0 + .14, A, W1 - .14, F, P, .5);
      // the long silk curtain in the colours of plum blossom, dark seams and gold pins; the mirror and the paper wands of gold; tables of white wood
      const C0 = CX - 2.3, C1 = CX + 2.3; for (const [k, c] of ['#cdbcb8', '#d6c3c3', '#dccaca', '#dccaca', '#d6c3c3', '#cdbcb8'].entries()) { const w = (C1 - C0) / 6; m.rect('y', A, C0 + k * w, P + .06, C0 + (k + 1) * w, 1.72, warm(c), { w: 2 }); m.rect('y', A, C0 + (k + .5) * w - .03, P + .06, C0 + (k + .5) * w + .03, 1.72, warm('#efe4dd')); }
      m.light('y', A, [[C0, P + .06], [C1, P + .06], [C1, 1.72], [C0, 1.72]], .05, { soft: .8 });
      const wand = (x, z, s) => { m.beam([x, A + .1, P], [x, A + .1, z], .04, warm('#d9b07a')); for (const k of [0, 1, 2, 3]) m.patch('y', A + .12, [[x - .13 * s, z + (k * .11 - .02) * s], [x, z + (k * .11 - .08) * s], [x + .13 * s, z + (k * .11 - .02) * s], [x + .13 * s, z + (k * .11 + .07) * s], [x, z + (k * .11 + .01) * s], [x - .13 * s, z + (k * .11 + .07) * s]], warm(GD)); };
      m.isoBox(CX - 1.5, A, P, CX + 1.5, A + .1, P + .22, BK, { w: 2, cast: false }); m.isoBox(CX - .5, A + .1, P + .16, CX + .5, A + .3, P + .24, warm('#dcb27c'), { w: 2, cast: false }); m.isoBox(CX - .17, A + .08, P + .24, CX + .17, A + .2, P + .42, warm(GD), { w: 2, cast: false }); m.face(Iso.ring(CX, P + .58, .17, 18).map(p => [p[0], A + .2, p[1]]), warm(GD), { both: true, w: 2 }); m.patch('y', A + .2, Iso.ring(CX, P + .58, .11, 16), '#5d6a78');
      for (const s of [-1, 1]) { wand(CX + s * 1.25, P + .42, 1.1); m.isoBox(CX + s * 1.25 - .32, A + .16, P + .12, CX + s * 1.25 + .32, A + .34, P + .18, warm('#dcb27c'), { w: 2, cast: false }); m.isoBox(CX + s * .74 - .05, A + .24, P + .1, CX + s * .74 + .05, A + .3, P + .62, warm('#3f8f62'), { w: 2, cast: false });
        m.isoBox(CX + s * 2.42 - .28, A + .36, P + .05, CX + s * 2.42 + .28, A + .4, P + .55, warm('#b9c4ae'), { w: 2, cast: false }); m.isoBox(CX + s * 2.42 - .32, A + .35, P + .55, CX + s * 2.42 + .32, A + .41, P + .59, warm('#8d6f9e'), { w: 2, cast: false }); m.isoBox(CX + s * .5 - .05, A + .44, P + .1, CX + s * .5 + .05, A + .54, P + .3, warm('#f6ead0'), { w: 2, cast: false }); m.glow([CX + s * .5, A + .55, P + .22], .6, .85); }
      m.pool(CX, F + .7, 2.7, .55); m.glow([CX, A + .4, 1], 2.4, .45, { core: false });
      // slim round posts: two on the ground in front of the platform, the others on it, under the edge of the sheet
      for (const a of [1.0, Math.PI - 1.0]) { const [x, y] = rim(a, .955); m.cyl(x, y, .055, 0, zf(y) - T, BR, { n: 12, w: 2 }); } for (const a of [.38, Math.PI - .38, -.12]) { const [x, y] = rim(a, .9); m.cyl(x, y, .07, P, zf(y) - T, BR, { n: 12, w: 2 }); } for (const x of [-1.5, 1.5]) m.cyl(CX + x, F - .3, .05, P, zf(F - .3) - T, BR, { n: 10, w: 2, cast: false });
      // the sheet: strips that climb to the back, a thin dark edge round it, grass to the very rim
      const N = 72, R = Array.from({ length: N }, (_, i) => { const p = rim(i / N * Math.PI * 2); return [...p, zf(p[1])]; }), half = t => RX * Math.sqrt(Math.max(0, 1 - t * t)), ts = Array.from({ length: 33 }, (_, i) => -Math.cos(i / 32 * Math.PI));
      for (let i = 0; i < 32; i++) { const [a, b] = [ts[i], ts[i + 1]], ya = CY + RY * a, yb = CY + RY * b, ha = half(a), hb = half(b), q = [[CX - ha, ya, zf(ya)], [CX + ha, ya, zf(ya)], [CX + hb, yb, zf(yb)], [CX - hb, yb, zf(yb)]].filter((p, k, L) => !k || Math.hypot(p[0] - L[k - 1][0], p[1] - L[k - 1][1]) > 1e-6); m.face(q, { t: '#a3b573', l: '#a3b573', r: '#a3b573', nt: '#2c3a36', nl: '#2c3a36', nr: '#2c3a36' }, { both: true }); }
      R.forEach((p, i) => { const q = R[(i + 1) % N], out = [p[0] + q[0] - 2 * CX, (p[1] + q[1] - 2 * CY) * (RX * RX) / (RY * RY), 0]; const f = m.face([p, q, [q[0], q[1], q[2] - T], [p[0], p[1], p[2] - T]], BR, { out }); m.edge(p, q, 1); if (f) m.edge([p[0], p[1], p[2] - T], [q[0], q[1], q[2] - T], 1); });
      m.casts.push([R.map(p => [p[0], p[1]]), LOW - T, LOW + UP * .5]);
      // from the rim to the back: grass and white flowers, ferns and shrubs, then the trees, close together
      const G = ['#93b26f', '#7f9f66', '#a7c27c', '#728f63', '#b9cb7f', '#86a878'], g = () => G[Math.floor(m.rnd() * G.length)], on = (x, d) => { const y = CY + RY * Math.sqrt(Math.max(0, 1 - (x / RX) ** 2)) - d; return [CX + x, y, zf(y)]; };
      const tuft = ([x, y, z], h = .3) => { for (let j = 0; j < 7; j++) { const t = (j - 3) * .055; m.path([[x + t * .3, y - t * .3, z], [x + t * 1.6, y - t * 1.6, z + h * (1 - Math.abs(j - 3) * .13)]], 2); } };
      for (const x of row(-3.9, 3.95, 30)) { const p = on(x + (m.rnd() - .5) * .12, .2 + m.rnd() * .12), k = m.rnd(); if (k < .3) tuft(p, .3 + m.rnd() * .1); else m.bush(p[0], p[1], p[2] + .07, .2 + m.rnd() * .1, .1 + m.rnd() * .05, { mat: k > .9 ? '#f1eee2' : g(), leaf: .06, plain: true }); }
      for (const x of row(-3.7, 3.7, 19)) { const p = on(x, .62 + m.rnd() * .2), k = m.rnd(); m.bush(p[0], p[1], p[2] + .17, .3 + m.rnd() * .12, .2 + m.rnd() * .1, { mat: k > .9 ? '#f1eee2' : k > .82 ? '#c98f8f' : g(), leaf: .08 }); }
      for (const x of row(-3.4, 3.4, 13)) { const p = on(x, 1.15 + m.rnd() * .25); m.bush(p[0], p[1], p[2] + .26, .4 + m.rnd() * .14, .3 + m.rnd() * .12, { mat: g() }); if (m.rnd() > .5) tuft(on(x + .25, 1), .4); }
      for (const a of row(-1.1, .15, 8)) { const [x, y] = rim(a, .93); m.bush(x, y, zf(y) + .1, .24 + m.rnd() * .1, .14 + m.rnd() * .06, { mat: g(), leaf: .07, plain: true }); }
      for (let k = 0; k < 26; k++) { const x = -3 + 6 * m.rnd(), y = CY - 2.6 + 3.9 * m.rnd(); if ((x / RX) ** 2 + ((y - CY) / RY) ** 2 < .72) m.bush(CX + x, y, zf(y) + .2, .42 + m.rnd() * .16, .26 + m.rnd() * .12, { mat: g(), plain: true }); }
      for (const [x, y, h, r] of [[-2.1, -3.2, 1.7, .72], [-.9, -3.75, 1.7, .8], [.5, -3.8, 1.8, .8], [1.8, -3.35, 1.7, .74], [-3.1, -2.15, 1.8, .76], [-1.75, -2.35, 2.1, .84], [-.2, -2.7, 2.2, .9], [1.3, -2.45, 2.1, .86], [2.7, -2.2, 1.8, .74], [-3.45, -.95, 1.9, .74], [-2.35, -1.05, 2.2, .86], [-.95, -1.4, 2.4, .95], [.5, -1.45, 2.3, .92], [1.85, -1.2, 2.2, .86], [3.15, -1.05, 1.8, .72], [-2.75, .05, 1.9, .76], [-1.5, -.1, 2.2, .88], [-.05, -.2, 2.3, .94], [1.25, -.1, 2.1, .84], [2.45, .05, 1.8, .74], [-.75, .85, 1.7, .68], [.75, .85, 1.7, .7], [3.4, -.1, 1.3, .5]]) m.tree(CX + x, y, zf(y), h, r, { mat: g(), bark: '#7d6854', o: { near: r * .5 } });
      // the court round it: the red corridor, the flying plum tree in its fence, a bronze lantern, people waiting their turn
      m.isoBox(-5.6, -5.1, 0, -4.95, 1.2, 1.05, '#f1ece0'); for (const y of row(-4.9, 1.1, 10)) m.isoBox(-4.95, y - .05, 0, -4.88, y + .05, .96, V, { w: 2 }); m.hipRoof(-5.6, -5.1, -4.95, 1.2, 1.05, .5, 'y', '#8b776a', { over: .2, hip: 0, sag: .2, gap: .26, wall: V });
      m.isoBox(1.8, -5.15, 0, 5.05, -4.5, 1.05, '#f1ece0'); for (const x of row(1.95, 4.95, 7)) m.isoBox(x - .05, -4.5, 0, x + .05, -4.43, .96, V, { w: 2 }); m.hipRoof(1.8, -5.15, 5.05, -4.45, 1.05, .5, 'x', '#8b776a', { over: .2, hip: 0, sag: .2, gap: .26, wall: V });
      m.isoBox(2.9, 3.2, 0, 4.3, 4.6, .1, 'slab', { w: 2 }); m.rail([[2.95, 4.55, .1], [4.25, 4.55, .1], [4.25, 3.25, .1]], .42, { gap: .14, mid: true }); m.tree(3.6, 3.9, .1, 1.6, .6, { mat: '#8fae74' }); m.stoneLantern(-4.7, 3.3, 0, 1.4, '#7f978c');
      const CO = ['#b8735c', '#5f7a8c', '#caa15a', '#e6e0d3', '#7d9a78', '#8d6f8f', '#4f5b66']; for (let k = 0; k < 11; k++) { const x = CX - 1.9 + (k % 4) * 1.2 + m.rnd() * .5, y = 3.35 + Math.floor(k / 4) * .7 + m.rnd() * .2; m.walker([[x, y + .3], [x + (m.rnd() - .5) * .5, y - .2]], { s: .72, secs: 16 + k * 2, from: m.rnd(), coat: CO[k % 7] }); }
      m.walker([[-5.3, 5], [4.9, 5]], { s: .72, secs: 28, from: .2 }); m.birds(-1, -1, 7.6, 4);
    },
  },

  /* Homangu Kamado Shrine, at the foot of Mount Homan: up the stone steps the hall of worship (1927), cypress under a copper
     roof, its curved gable to the front; on the right the amulet office (2012, Masamichi Katayama of Wonderwall), a glass
     room under a grey hipped roof, with its terrace over the town and the stone benches of Jasper Morrison. */
  kamado: {
    seed: 46,
    build(m) {
      const WD = '#a98e72', DK = '#7d6552', CU = '#74868a', ST = '#c7c2b6', RF = '#8d959b', GD = '#d3a94c', P = .75, C = -3.1;
      m.slab(-5.8, -5.2, 5.5, 4.9, { mat: 'grass' }); m.lot([C - .8, 2.4, C + .8, 4.9], 'paving', { w: 2 });
      // the terrace it stands on, in rough stone, and the steps up to it
      m.isoBox(-5.6, -5, 0, 5.3, 2.4, P, { top: '#ded3bd', left: ST, right: ST }); rubble(m, 'y', 2.4, -5.6, C - .8, .04, P - .06); rubble(m, 'y', 2.4, C + .8, 5.3, .04, P - .06); rubble(m, 'x', 5.3, -5, 2.4, .04, P - .06); m.onto(-5.6, -5, 5.3, 2.4, P); m.steps('y', 2.4, C - .8, C + .8, 0, 5, P / 5, 1.15, ST);
      m.lot([C - .7, -.6, C + .7, 2.4], 'paving', { z: P, w: 2 }); m.grid(C - .7, -.6, C + .7, 2.4, P, .47);
      // the hall: a wooden floor on posts, lattice doors, four posts in front, the rope, the plaque in the gable
      const X0 = C - 1.5, X1 = C + 1.5, F = -1.5, B = -4.2, Z = P + .4, H = Z + 1.85;
      m.isoBox(X0 - .3, B, P, X1 + .3, F + .75, Z, DK); m.steps('y', F + .75, C - .8, C + .8, P, 2, .2, .5, WD); m.isoBox(X0, B, Z, X1, F, H, WD); m.rail([[X1 + .25, B + .2, Z], [X1 + .25, F + .7, Z]], .4, { gap: .25, mid: true });
      m.rect('y', F, C - .55, Z, C + .55, Z + 1.3, warm('#5b4a3e'), { w: 2 }); m.light('y', F, [[C - .5, Z + .03], [C + .5, Z + .03], [C + .5, Z + 1], [C - .5, Z + 1]], .1, { soft: .7 }); for (const k of [0, 1, 2, 3, 4]) m.patch('y', F, [[C - .53 + k * .21, Z + 1.28], [C - .33 + k * .21, Z + 1.28], [C - .33 + k * .21, Z + 1], [C - .53 + k * .21, Z + 1]], k % 2 ? '#d98a94' : '#f6f1e6', { w: 2 });
      const lattice = (s, c, a, b) => { m.rect(s, c, a, Z + .3, b, Z + 1.3, warm('#6a5747'), { w: 2 }); for (const h of row(a, b, 7).slice(1, -1)) m.draw(s, c, [[h, Z + .3], [h, Z + 1.3]], 3); for (const z of row(Z + .3, Z + 1.3, 8).slice(1, -1)) m.draw(s, c, [[a, z], [b, z]], 3); m.light(s, c, [[a, Z + .3], [b, Z + .3], [b, Z + 1.3], [a, Z + 1.3]], .3, { soft: .6 }); };
      for (const s of [-1, 1]) lattice('y', F, C + s * 1.02 - .34, C + s * 1.02 + .34); for (const y of [-3.75, -2.9, -2.05]) lattice('x', X1, y - .32, y + .32); m.draw('x', X1, [[B, Z + 1.45], [F, Z + 1.45]], 2);
      for (const x of [-1.4, -.72, .72, 1.4]) m.isoBox(C + x - .09, F + .5, Z, C + x + .09, F + .68, H - .1, WD, { w: 2 }); m.isoBox(X0 - .06, F + .46, H - .4, X1 + .06, F + .72, H - .14, WD, { w: 2 });
      m.beam([X0 + .1, F + .74, H - .3], [C, F + .74, H - .42], .1, '#dcc48e'); m.beam([C, F + .74, H - .42], [X1 - .1, F + .74, H - .3], .1, '#dcc48e'); for (const x of [-.9, -.3, .3, .9]) { m.beam([C + x, F + .76, H - .4], [C + x, F + .76, H - .66], .07, '#dcc48e'); m.patch('y', F + .8, [[C + x + .14, H - .4], [C + x + .26, H - .4], [C + x + .22, H - .55], [C + x + .3, H - .7], [C + x + .16, H - .7]], 'white', { w: 2 }); }
      m.hipRoof(X0, B, X1, F + .7, H, 1.75, 'y', CU, { over: .72, ends: .34, hip: 0, sag: .5, gap: .22, wall: DK, cap: .2, eave: .16, rim: '#6b5a4d', set: .2 }); m.isoBox(C - .2, F + .84, H + .3, C + .2, F + .92, H + .94, GD, { w: 2, cast: false }); [...'竈門'].forEach((c, k) => m.sign('y', F + .92, C, H + .66 - k * .24, .15, c, { mat: '#4a3a24' }));
      for (const s of [-1, 1]) { m.beam([C - s * .1, F + .94, H + 1.8], [C + s * .38, F + .94, H + 2.5], .09, '#6b5a4d'); } for (const y of [-3.9, -2.6, -1.3]) m.beam([C - .3, y, H + 2.02], [C + .3, y, H + 2.02], .14, '#6b5a4d');
      m.isoBox(C - .6, F + 1.3, P, C + .6, F + 1.65, P + .42, '#b98d63', { w: 2 }); m.guardian(C - 1.6, F + 2.1, P, 1.3); m.guardian(C + 1.6, F + 2.1, P, 1.3); m.stoneLantern(C - 2.1, .9, P, 1.3); m.glow([C, F + .8, H - .7], 1.2, .6); m.pool(C, F + 2.2, 1.4, .4);
      // the amulet office: posts, glass all round the corner, pink marble inside; its long wing behind
      const A0 = .5, A1 = 4.3, O0 = -1.5, O1 = 1, K = P + .12, L = K + 1.75, gl = warm('#c3d3d2');
      m.isoBox(A0 - .35, O0, P, A1 + .7, O1 + .7, K, ST, { w: 2 }); m.isoBox(A0, O0, K, A1, O1, L, { top: ST, left: gl, right: gl }, { w: 2 });
      for (const [s, c, a, b] of [['y', O1, A0, A1], ['x', A1, O0, O1]]) { m.rect(s, c, a + .1, K, b - .1, K + .55, warm('#dfc4b8'), { w: 2 }); for (const h of row(a, b, 9)) m.draw(s, c, [[h, K], [h, L]], 3); m.light(s, c, [[a, K], [b, K], [b, L], [a, L]], .05, { soft: .75 }); }
      for (const x of row(A0, A1 + .32, 5)) m.isoBox(x - .06, O1 + .26, K, x + .06, O1 + .38, L - .2, '#8c5f45', { w: 2 }); for (const y of row(O0 + .3, O1 - .5, 3)) m.isoBox(A1 + .26, y - .06, K, A1 + .38, y + .06, L - .2, '#8c5f45', { w: 2 });
      m.hipRoof(A0, O0 - .2, A1, O1, L + .12, 1.05, 'x', RF, { over: .6, hip: 1, gap: .2, eave: .05, rim: '#dfe5da', cap: .1 });
      m.isoBox(1.5, -4.5, K, 4.9, O0 - .7, L - .2, '#efe9dc'); m.windowBand('x', 4.9, -4.2, K + .1, -2.6, L - .45, { n: 5, bars: [.7], deep: .05, wall: '#8c5f45', late: .2 }); m.hipRoof(1.5, -4.5, 4.9, O0 - .7, L - .2, .85, 'x', RF, { over: .35, hip: .4, gap: .2, wall: '#efe9dc', cap: .1 });
      // the terrace over the town: a rail, stone benches and stools
      m.rail([[A0 - .5, 2.32, P], [5.22, 2.32, P], [5.22, -1.2, P]], .4, { gap: .2 }); m.isoBox(1.2, 1.95, P, 2.1, 2.15, P + .22, ST, { w: 2 }); m.isoBox(2.9, 1.95, P, 3.8, 2.15, P + .22, ST, { w: 2 }); m.sit(1.6, 2.05, P + .22, .6, '#5f7a8c');
      // maples and cedars of the hill
      for (const [x, y, h, r, k, c] of [[-5.1, -4.4, 3.4, .75, 'cone'], [-1.05, -4.4, 3.6, .8, 'cone'], [.2, -4.5, 3, .7, 'cone'], [-5.2, -2.6, 2.6, .7, 'round', '#9dbb72'], [-.6, -2.4, 2.4, .68, 'round', '#a8c47a']]) m.tree(x, y, P, h, r, { kind: k, mat: c }); m.tree(-5.1, 3.6, 0, 2.2, .7, { mat: '#9dbb72' }); m.tree(-.9, 3.7, 0, 1.9, .6); m.hedge(.4, 3, 4.9, 3.5, 0, .55); m.tree(4.5, 4.1, 0, 1.9, .6, { mat: '#9dbb72' });
      m.walker([[C, 4.7], [C, 3.6], [C, 2.4, P], [C, .5, P]], { s: .74, secs: 20 }); m.walker([[C + .3, .9, P], [-.2, 1.5, P], [-.2, .2, P]], { s: .74, coat: '#caa15a', secs: 18, from: .4 }); m.walker([[-5.2, 1.6, P], [-.4, 1.8, P]], { s: .74, coat: '#5f7a8c', secs: 20, from: .7 }); m.birds(-1, -1, 7, 3);
    },
  },

  /* Shikashima Cycle, the bicycle rental and cafe by the ferry on Shikanoshima: an old two-storey shop painted black, four
     panes of yellow wood upstairs, brown tiles below, a window that folds open on the coffee bar, ivy along the eave. */
  shikashima: {
    seed: 47,
    build(m) {
      const BK = '#4c4a49', WD = '#d9a24c', TL = '#9a5f49', X0 = -2.6, X1 = 2.3, B = -2.6, F = 1.1, H = 2.35, K = 2.55, T = 4.45, IN = warm('#9a6a48');
      m.slab(-4.7, -4, 4.6, 4.4); m.lot([-4.7, 2.6, 4.6, 4.4], '#a6a39c', { w: 2 }); m.lot([-4.7, -4, 4.6, 2.6], '#d3cdc1', { w: 0 }); for (const x of row(-3.9, 3.6, 6)) m.lot([x - .35, 3.44, x + .35, 3.52], 'white', { w: 0 });
      // downstairs: the bar behind its open window, the glass beside it, the door
      m.isoBox(X0, B, 0, X1, -.5, H, BK); m.rect('y', -.495, X0 + .14, .08, X1 - .14, H - .02, IN, { w: 2 }); m.isoBox(X0, -.5, 0, X0 + .14, F, H, { top: BK, left: BK, right: IN }); m.isoBox(X1 - .14, -.5, 0, X1, F, H, BK); m.lot([X0 + .14, -.5, X1 - .14, F], warm('#b98f68'), { z: .08, w: 2 });
      m.light('y', -.5, [[X0 + .14, .1], [X1 - .14, .1], [X1 - .14, H], [X0 + .14, H]], .15, { soft: .5 }); for (const z of row(.35, 2.1, 7)) m.draw('y', -.49, [[X0 + .14, z], [X1 - .14, z]], 3);
      m.rect('y', -.49, -1.9, 1.4, -.75, 2.05, '#3a3d3b', { w: 2 }); for (const z of [1.55, 1.68, 1.81, 1.94]) m.draw('y', -.49, [[-1.8, z], [-.95 - m.rnd() * .4, z]], 3); m.isoBox(-1.9, -.45, .08, .1, .02, .92, warm('#8a5a3c'), { w: 2, cast: false }); m.isoBox(-.9, -.38, .92, -.45, -.08, 1.24, 'steel', { w: 2, cast: false }); m.cyl(-1.3, -.2, .07, .92, 1.05, 'white', { n: 12, w: 2, cast: false }); m.steam(-1.3, -.2, 1.1, .5);
      m.isoBox(X0, F - .16, 0, .35, F, .78, TL); for (const z of row(0, .78, 7).slice(1, -1)) m.draw('y', F, [[X0, z], [.35, z]], 3); for (const [k, z] of row(.06, .72, 6).entries()) for (const x of row(X0 + .2 + (k % 2) * .1, .25, 12)) if (m.rnd() > .35) m.draw('y', F, [[x, z - .05], [x, z + .05]], 3);
      m.isoBox(X0, F - .16, .78, X0 + .42, F, H, TL); for (const z of row(.9, H - .1, 12)) m.draw('y', F, [[X0, z], [X0 + .42, z]], 3); m.isoBox(X0 + .4, F - .2, .78, .02, F + .06, .88, WD, { w: 2 }); for (const x of [X0 + .42, -.06]) m.isoBox(x, F - .1, .88, x + .08, F, H - .16, WD, { w: 2, cast: false });
      for (const [x, y] of [[X0 + .5, 0], [X0 + .62, .05], [X0 + .74, .1]]) m.isoBox(x, F - .02, .9, x + .05, F + .4 - y, H - .2, WD, { w: 2, cast: false }); m.isoBox(-1.35, F - .75, .08, -.55, F - .3, .72, warm(WD), { w: 2, cast: false }); m.cyl(-.8, F - .5, .06, .72, .84, 'white', { n: 10, w: 2, cast: false }); m.isoBox(-1.2, F - .62, .72, -.98, F - .45, .84, '#8a4f3c', { w: 2, cast: false }); m.steam(-.8, F - .5, .9, .45); m.sit(-.2, F - .62, .5, .8, '#5f7a6c');
      m.isoBox(.02, F - .12, .78, .1, F, H, BK, { w: 2 }); m.rect('y', F - .06, .1, .78, .72, H - .12, warm('#7b8a8a'), { w: 2 }); m.light('y', F - .06, [[.1, .8], [.72, .8], [.72, H - .14], [.1, H - .14]], .15, { soft: .7 }); m.draw('y', F - .05, Iso.ring(.41, 1.75, .19, 16), 2, true); m.isoBox(.35, F - .16, 0, .82, F, .78, TL, { w: 2 }); m.isoBox(.72, F - .16, .78, .86, F, H, TL, { w: 2 });
      m.isoBox(1.4, F - .1, .06, 2.1, F - .02, 1.62, WD, { w: 2 }); m.rect('y', F - .02, 1.5, .7, 2, 1.5, warm('#a9bfc2'), { w: 2 }); m.light('y', F - .02, [[1.5, .7], [2, .7], [2, 1.5], [1.5, 1.5]], .15); m.isoBox(.86, F - .12, 1.62, X1 - .14, F, H, BK, { w: 2 }); m.sign('y', F, 1.53, 1.75, .13, 'シカシマサイクル', { mat: '#e6b660', lit: true });
      m.windowBand('x', X1, -2.1, .9, -.9, 1.8, { n: 2, wall: BK, deep: .05 }); for (const z of row(.25, 2.2, 9)) m.draw('x', X1, [[B, z], [F, z]], 3);
      // the little eave, its ivy
      m.isoBox(X0 - .12, B, H, X1 + .05, F, K, BK, { cast: false }); m.face([[X0 - .1, F + .26, H], [X1 + .06, F + .26, H], [X1 + .06, F - .05, K + .06], [X0 - .1, F - .05, K + .06]], '#8c8a86', { both: true }); m.isoBox(X0 - .1, F + .2, H - .06, X1 + .06, F + .28, H + .02, '#8c8a86', { w: 2 }); for (let k = 0; k < 11; k++) m.bush(-.75 + k * .16 + m.rnd() * .06, F + .22, H + .05 + m.rnd() * .12, .19 + m.rnd() * .06, .13 + m.rnd() * .06, { mat: k % 3 ? '#7f9a62' : '#93ab6e', leaf: .07 }); for (const [x, z] of [[2.05, .16], [2.2, .08]]) m.bush(x, F + .22, H + z, .18, .14, { mat: '#7f9a62', leaf: .07 });
      // upstairs: black boards, the long yellow window with its stools
      m.isoBox(X0, B, K, X1, F - .06, T, BK); planks(m, 'y', F - .06, X0, X1, K, T, .34); for (const z of row(K + .2, T, 9)) m.draw('x', X1, [[B, z], [F - .06, z]], 3); m.isoBox(-1.85, F - .1, K + .28, 1.55, F + .02, T - .28, WD, { w: 2 });
      for (const [k, x] of row(-1.76, .65, 4).entries()) { m.rect('y', F + .02, x, K + .4, x + .79, T - .4, warm('#a9c0cb'), { w: 2 }); m.light('y', F + .02, [[x, K + .4], [x + .79, K + .4], [x + .79, T - .4], [x, T - .4]], k * .2); m.draw('y', F + .03, [[x + .24, K + .4], [x + .27, K + .85], [x + .55, K + .85], [x + .58, K + .4]], 2); m.draw('y', F + .03, [[x + .25, K + .58], [x + .57, K + .58]], 3); }
      m.windowBand('x', X1, -2, K + .6, -1, T - .5, { n: 2, wall: BK, deep: .05 }); m.tileRoof(X0, B, X1, F - .06, T, .95, 'x', '#7b7f83', { over: .3, gap: .26, wall: BK });
      m.acUnit('x', X1, -2.3, .1, .95);
      // for rent, and the board with the menu
      m.bicycle('y', 1.3, -3.2, .02, 1.05, '#4f8f94'); m.bicycle('y', 1.8, -2.75, .02, 1.05, '#c9574a'); m.bicycle('y', 2.3, -2.3, .02, 1.05, '#d9a83c'); m.bicycle('x', 2.85, -.6, .02, 1.05, '#4f8f94'); m.bicycle('x', 3.4, -.3, .02, 1.05, '#7b8f5f');
      m.prism([[.62, 1.45], [1.12, 1.45], [1.12, 1.75], [.62, 1.75]], 0, .02, '#5b5650', { w: 2 }); m.face([[.62, 1.76, .02], [1.12, 1.76, .02], [1.12, 1.6, .92], [.62, 1.6, .92]], '#8a6a4c', { both: true }); m.face([[.68, 1.765, .12], [1.06, 1.765, .12], [1.06, 1.635, .84], [.68, 1.635, .84]], '#3a3d3b', { both: true, w: 2 });
      // the neighbours, the pines by the harbour
      m.isoBox(-4.5, -3.4, 0, -3, .4, 2.6, '#d8d2c4'); m.windowBand('y', .4, -4.3, 1.1, -3.2, 2, { n: 2, wall: '#d8d2c4' }); m.tileRoof(-4.5, -3.4, -3, .4, 2.6, .7, 'y', '#8d959b', { over: .2, gap: .26, wall: '#d8d2c4' });
      for (const [x, y, h, r] of [[3.4, -3.2, 2.7, .7], [4.1, -2.4, 2, .55], [-1.8, -3.5, 5, .7], [1, -3.6, 5.1, .75]]) m.tree(x, y, 0, h, r, { mat: '#86a86f' }); m.lampPost(3.9, 2.35, 0, 2.6); m.pool(-.6, 2, 1.9, .5);
      m.cyclist([[-4.4, 3], [4.3, 3]], { s: 1, secs: 14 }); m.cyclist([[4.3, 3.95], [-4.4, 3.95]], { s: 1, secs: 17, from: .35, coat: '#5f7a8c' }); m.walker([[1.75, 1.4], [1.75, 2.2], [3.6, 2.2]], { s: .86, coat: '#4f5b66', secs: 18, from: .3 }); m.birds(-1, -1, 6.4, 3);
    },
  },

  /* Shikaumi Shrine on Shikanoshima, the head shrine of the sea gods: up a flight of granite steps, between two wooden
     lanterns on stone posts, the dark hall of worship, its gable to the front, a rope across it, camphors all round. */
  shikaumi: {
    seed: 48,
    build(m) {
      const WD = '#816b59', DK = '#66544a', RF = '#877268', CU = '#84a99c', ST = '#c4bfb2', GD = '#d3a94c', P = 1.15, C = -.7, Y = .7;
      m.slab(-5.6, -5.4, 5, 4.9); m.lot([-5.6, -5.4, 5, 4.9], '#d9ccb2', { w: 0 }); m.lot([-5.6, 1.2, -3.1, 4.9], 'grass', { w: 2 }); m.lot([3.2, 2.9, 5, 4.9], 'grass', { w: 2 });
      // the terrace behind its rough wall, the steps and their stone cheeks
      m.isoBox(-5.6, -5.4, 0, 5, Y, P, { top: '#d5c7ab', left: ST, right: ST }); rubble(m, 'y', Y, -5.6, C - 1.6, .04, P - .1); rubble(m, 'y', Y, C + 1.6, 5, .04, P - .1); rubble(m, 'x', 5, -5.4, Y, .04, P - .1); m.onto(-5.6, -5.4, 5, Y, P); m.isoBox(C - 1.9, Y, 0, C + 1.9, 3.1, .12, ST, { w: 2 }); m.steps('y', Y, C - 1.35, C + 1.35, .12, 8, (P - .12) / 8, 2.1, ST);
      for (const s of [-1, 1]) { const x = C + s * 1.5; m.extrude('x', [[Y, .12], [Y + 2.2, .12], [Y + 2.2, .34], [Y, P + .22]], x - .14, x + .14, ST); m.isoBox(x - .17, Y + 2.2, .12, x + .17, Y + 2.5, .72, ST, { w: 2 }); } m.rail([[C + 1.05, Y + 2, .2], [C + 1.05, Y, P]], .55, { gap: 1.1, mid: true });
      m.lot([C - .8, -.35, C + .8, Y], 'paving', { z: P, w: 2 });
      // the hall of worship: open in front, three wooden windows on its side
      const X0 = C - 1.4, X1 = C + 1.4, F = -1.5, B = -4, Z = P + .22, H = Z + 2.05; m.isoBox(X0 - .3, B, P, X1 + .3, F + 1, Z, ST, { w: 2 }); m.isoBox(X0, B, Z, X1, F, H, WD);
      m.rect('y', F, C - .75, Z, C + .75, Z + 1.5, warm('#4d4038'), { w: 2 }); m.light('y', F, [[C - .72, Z + .02], [C + .72, Z + .02], [C + .72, Z + 1.35], [C - .72, Z + 1.35]], .1, { soft: .62 }); for (const s of [-1, 1]) { m.rect('y', F, C + s * 1.07 - .25, Z + .1, C + s * 1.07 + .25, Z + 1.35, '#a9835f', { w: 2 }); for (const x of row(-.25, .25, 5).slice(1, -1)) m.draw('y', F, [[C + s * 1.07 + x, Z + .1], [C + s * 1.07 + x, Z + 1.35]], 3); }
      for (const y of [-3.55, -2.75, -1.95]) { m.rect('x', X1, y - .32, Z + .45, y + .32, Z + 1.25, warm('#c49a66'), { w: 2 }); m.light('x', X1, [[y - .32, Z + .45], [y + .32, Z + .45], [y + .32, Z + 1.25], [y - .32, Z + 1.25]], .25, { soft: .6 }); for (const h of row(y - .32, y + .32, 6).slice(1, -1)) m.draw('x', X1, [[h, Z + .45], [h, Z + 1.25]], 3); for (const z of [.7, .95]) m.draw('x', X1, [[y - .32, Z + z], [y + .32, Z + z]], 3); } m.draw('x', X1, [[B, Z + 1.55], [F, Z + 1.55]], 2);
      for (const x of [-1.3, -.8, .8, 1.3]) m.isoBox(C + x - .1, F + .72, Z, C + x + .1, F + .92, H - .12, WD, { w: 2 }); m.isoBox(X0 - .05, F + .7, H - .42, X1 + .05, F + .94, H - .16, WD, { w: 2 });
      m.isoBox(C - .86, F + .95, H - .78, C + .86, F + 1.03, H - .56, '#e2cc98', { w: 2, cast: false }); for (const x of row(C - .82, C + .82, 26)) m.draw('y', F + 1.03, [[x, H - .57], [x, H - .84]], 3); for (const x of [-.6, -.2, .2, .6]) m.patch('y', F + 1.05, [[C + x - .06, H - .58], [C + x + .06, H - .58], [C + x + .02, H - .74], [C + x + .1, H - .92], [C + x - .04, H - .92]], 'white', { w: 2 });
      m.hipRoof(X0, B, X1, F + .95, H, 1.85, 'y', RF, { over: .8, ends: .4, hip: 0, sag: .42, gap: .3, wall: DK, cap: .2, eave: .17, rim: '#6b594f', set: .25 }); m.isoBox(C - .2, F + 1.12, H + .2, C + .2, F + 1.2, H + .98, GD, { w: 2, cast: false }); [...'志賀宮'].forEach((c, k) => m.sign('y', F + 1.2, C, H + .76 - k * .22, .14, c, { mat: '#4a3a24' }));
      m.isoBox(C - .42, F + 1.15, Z, C + .42, F + 1.45, Z + .4, '#b98d63', { w: 2 }); for (const s of [-1, 1]) m.rail([[C + s * .5, F + 1.5, P], [C + s * 1.75, F + 1.5, P]], .5, { gap: .13, mid: true }); m.rail([[X1 + .45, F + 1.5, P], [X1 + .45, B + .2, P]], .5, { gap: .16, mid: true });
      m.glow([C, F + .6, Z + .9], 1.3, .6);
      // the main hall behind
      m.isoBox(C - 1, -5.2, P, C + 1, -4.25, H - .1, WD); m.hipRoof(C - 1, -5.2, C + 1, -4.25, H - .1, 1.2, 'x', '#8a8f93', { over: .3, hip: 0, sag: .4, gap: .22, wall: DK, cap: .16 });
      // two wooden lanterns under small copper roofs, two of stone
      for (const s of [-1, 1]) { const x = C + s * 2.45, y = 3.3; m.isoBox(x - .24, y - .24, 0, x + .24, y + .24, .16, ST, { w: 2 }); m.isoBox(x - .13, y - .13, .16, x + .13, y + .13, 1.5, '#d3cec2', { w: 2 }); m.isoBox(x - .27, y - .27, 1.5, x + .27, y + .27, 1.62, WD, { w: 2 }); m.isoBox(x - .19, y - .19, 1.62, x + .19, y + .19, 2.12, warm('#e9d9b4'), { w: 2 }); for (const q of [-.06, .06]) { m.draw('y', y + .19, [[x + q, 1.62], [x + q, 2.12]], 2); m.draw('x', x + .19, [[y + q, 1.62], [y + q, 2.12]], 2); } m.draw('y', y + .19, [[x - .19, 1.87], [x + .19, 1.87]], 2); m.draw('x', x + .19, [[y - .19, 1.87], [y + .19, 1.87]], 2); m.hipRoof(x - .19, y - .19, x + .19, y + .19, 2.12, .5, 'y', CU, { over: .27, hip: .35, sag: .35, curl: .1, gap: 0, wall: WD, cap: .07, eave: .07 }); m.glow([x, y + .2, 1.85], .95, .9); m.stoneLantern(C + s * 2.3, 1.35, 0, 1.35); }
      // the amulet office on the right, a small red shrine on the left
      m.isoBox(2.9, -2.6, P, 4.6, -.4, P + 1.45, '#efeae0'); m.windowBand('y', -.4, 3.1, P + .55, 4.4, P + 1.2, { n: 3, bars: [.5], wall: WD, late: .2 }); m.windowBand('x', 4.6, -2.3, P + .5, -.8, P + 1.15, { n: 3, bars: [.5], wall: WD }); m.hipRoof(2.9, -2.6, 4.6, -.4, P + 1.45, 1, 'y', CU, { over: .38, hip: .3, sag: .35, curl: .1, gap: .2, wall: '#efeae0', cap: .13 });
      m.isoBox(-3.95, -.95, P, -3.25, -.35, P + .85, '#c4604a'); m.rect('y', -.35, -3.8, P + .15, -3.4, P + .7, '#efe2cc', { w: 2 }); m.hipRoof(-3.95, -.95, -3.25, -.35, P + .85, .4, 'x', CU, { over: .18, hip: 0, sag: .3, gap: .16, wall: '#c4604a', cap: .07 });
      // camphors and pines
      const G = ['#8aa968', '#7a9c66', '#9db872']; for (const [x, y, z, h, r, k] of [[-4.9, -4.5, P, 3.6, 1, 0], [-3.3, -4.7, P, 3.9, .95, 1], [-4.8, -2.4, P, 3.2, .95, 2], [2.2, -4.7, P, 3.7, .95, 1], [3.8, -4.4, P, 3.3, .95, 0], [-2.95, -2.7, P, 2.7, .7, 0], [-4.7, .1, P, 2.2, .7, 1]]) m.tree(x, y, z, h, r, { mat: G[k] });
      for (const [x, y, h, r, k] of [[-4.7, 2.2, 2.6, .85, 2], [-4.4, 4.1, 2.1, .7, 0], [4.2, 3.9, 1.9, .65, 1]]) m.tree(x, y, 0, h, r, { mat: G[k] }); m.hedge(1.7, 1, 4.7, 1.5, 0, .45); m.bush(-3.3, 1.7, .22, .4, .3); m.rock(-3.5, 3, 0, .35, .4);
      m.pool(C, 3.6, 1.8, .4); m.walker([[C - .4, 4.6], [C - .4, 3.2], [C - .4, 2.8, .12], [C - .4, Y, P], [C - .4, -.1, P]], { s: .74, secs: 24 }); m.walker([[C + .5, -.1, P], [C + .5, Y, P], [C + .5, 2.8, .12], [C + .5, 4.4]], { s: .74, coat: '#5f7a8c', secs: 26, from: .3 }); m.walker([[2, 4.3], [3, 2.3], [4.7, 2.2]], { s: .74, coat: '#caa15a', secs: 22, from: .6 }); m.birds(-1, -1, 7, 3);
    },
  },

  /* Uminonakamichi Seaside Park, the Flower Hill in the last week of April: a hill of blue nemophila with a path and a
     footbridge, a shelter, the Ferris wheel, and the green photo frame of the Kyushu infrastructure cards in the grass. */
  uminonakamichi: {
    seed: 49,
    build(m) {
      const BL = '#a4bde6', FL = ['#8dabdf', '#a9c1ea', '#7f9fd7', '#bccdef'], GN = '#3a7355', BR = '#8d6f58';
      m.slab(-5.8, -5.4, 5.7, 5.2, { mat: 'grass' });
      // two hills under one sheet of flowers, down to the edge of the lawn
      const H = [[-2.4, -1.9, 3.1, 2.7, 2.35], [2.3, -1.5, 2.6, 2.3, 1.45]], ell = Iso.ring(0, 0, 1, 40), up = k => .5 + .5 * Math.cos(Math.PI * Math.min(1, k)), high = (x, y) => Math.max(...H.map(([a, b, p, q, h]) => .06 + h * up(Math.hypot((x - a) / p, (y - b) / q))));
      const edge = ell.map(e => [-.1 + e[0] * (5.25 + .25 * Math.sin(Math.atan2(e[1], e[0]) * 3)), -.95 + e[1] * 2.95]); const O = [-.1, -.95], hill = (i, k) => { const e = edge[i % 40], x = O[0] + (e[0] - O[0]) * k, y = O[1] + (e[1] - O[1]) * k; return [x, y, high(x, y)]; };
      for (let j = 0; j < 11; j++) for (let i = 0; i < 40; i++) { const a = j / 11, b = (j + 1) / 11, Q = [hill(i, a), hill(i, b), hill(i + 1, b), hill(i + 1, a)]; m.face(j ? Q : Q.slice(0, 3), BL); }
      // the path between them, and a bridge over the dip
      const way = [[.35, 2.1], [.1, 1.2], [-.45, .3], [-.2, -.7], [.25, -1.7], [.1, -2.9], [-.3, -4]];
      const near = (x, y) => way.slice(1).some((q, i) => { const p = way[i], t = Math.max(0, Math.min(1, ((x - p[0]) * (q[0] - p[0]) + (y - p[1]) * (q[1] - p[1])) / Math.hypot(q[0] - p[0], q[1] - p[1]) ** 2)); return Math.hypot(x - p[0] - t * (q[0] - p[0]), y - p[1] - t * (q[1] - p[1])) < .6; });
      for (let i = 0; i + 1 < way.length; i++) for (let j = 0; j < 4; j++) { const f = t => [way[i][0] + (way[i + 1][0] - way[i][0]) * t, way[i][1] + (way[i + 1][1] - way[i][1]) * t], a = f(j / 4), b = f((j + 1) / 4 + .04), z = (x, y) => high(x, y) + .11; m.face([[a[0] - .26, a[1], z(a[0] - .26, a[1])], [a[0] + .26, a[1], z(a[0] + .26, a[1])], [b[0] + .26, b[1], z(b[0] + .26, b[1])], [b[0] - .26, b[1], z(b[0] - .26, b[1])]], '#e3d3b0', { both: true, w: 0 }); }
      m.isoBox(-1.9, -3.75, 1.75, 2, -3.35, 1.9, BR); for (const x of [-1.5, 0, 1.5]) m.isoBox(x - .06, -3.65, 0, x + .06, -3.45, 1.75, BR, { w: 2 }); m.rail([[-1.9, -3.37, 1.9], [2, -3.37, 1.9]], .42, { gap: .16, mid: true });
      // the flowers: tufts along the edge and here and there, and small eyes of white and blue between them
      const field = (x, y) => !near(x, y) && Math.hypot((x + .1) / 5.1, (y + .95) / 2.8) < 1, tuft = (x, y) => m.bush(x, y, high(x, y) + .08, .27 + m.rnd() * .07, .15 + m.rnd() * .05, { mat: FL[Math.floor(m.rnd() * 4)], leaf: .1, plain: true, w: 2, near: .06 });
      for (let i = 0; i < 40; i++) for (const t of [0, .5]) { const p = edge[i], q = edge[(i + 1) % 40], x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t; if (!near(x, y)) tuft(x, y); }
      for (let y = -3.1; y < 1.6; y += .74) for (let x = -4.8 + (Math.round(y / .74) % 2) * .5; x < 4.8; x += 1) { const u = x + (m.rnd() - .5) * .7, v = y + (m.rnd() - .5) * .5; if (field(u, v)) tuft(u, v); }
      for (let k = 0; k < 340; k++) { const x = -5.2 + m.rnd() * 10.4, y = -3.7 + m.rnd() * 5.6; if (field(x, y)) m.face(Iso.ring(x, y, .035 + m.rnd() * .035, 5).map(([a, b]) => [a, b, high(a, b) + .09]), k % 3 ? FL[k % 4] : '#fbfbf8', { both: true }); }
      // the wheel, the shelter, the trees behind
      m.lot([2.4, -5.2, 5.5, -3.7], '#d9cdb6', { z: .02 }); m.ferris('y', -4.5, 4, 3, 2.45, { n: 20 }); m.isoBox(3.2, -4.3, 0, 4.8, -3.85, .4, 'white', { w: 2 }); m.glow([4, -4.4, 3], 2.6, .5, { core: false });
      for (const [x, y] of [[-5.3, -4.9], [-4.1, -4.9], [-5.3, -3.9], [-4.1, -3.9]]) m.beam([x, y, 0], [x, y, 1.3], .09, BR); m.hipRoof(-5.3, -4.9, -4.1, -3.9, 1.3, .5, 'x', '#8b9096', { over: .2, hip: 1, gap: .2 });
      for (const [x, y, h, r] of [[-3.2, -5, 1.9, .6], [-2.1, -5.1, 2.1, .65], [-1, -5, 1.8, .6], [.2, -5.1, 2.1, .65], [1.4, -4.9, 1.8, .55]]) m.tree(x, y, 0, h, r, { mat: '#86a86f' });
      // the frame to be photographed in: you sit in the grass, the hill is behind
      const X0 = -1.9, X1 = 1.7, Y = 3.55, Z = 2.65, G = { w: 1 }; m.isoBox(X0, Y, .25, X1, Y + .14, .85, GN, G); m.isoBox(X0, Y, 2.35, X1, Y + .14, Z, GN, G); m.isoBox(X0, Y, .85, X0 + .26, Y + .14, 2.35, GN, G); m.isoBox(X1 - .26, Y, .85, X1, Y + .14, 2.35, GN, G); for (const x of [X0 + .3, X1 - .3]) m.isoBox(x - .08, Y - .1, 0, x + .08, Y + .24, .25, '#5b6470', { w: 2 });
      m.draw('y', Y + .14, [[X0 + .26, .85], [X1 - .26, .85], [X1 - .26, 2.35], [X0 + .26, 2.35]], 2, true); m.sign('y', Y + .14, -.72, .47, .165, '九州地方整備局', { mat: '#e6c65c' }); m.sign('y', Y + .14, .62, .48, .14, '89-4-1', { mat: '#e9ece6' }); m.patch('y', Y + .14, Iso.ring(1.36, .56, .2, 18), '#d9dcdb', { w: 2 }); for (const [a, b] of [[-.07, .06], [.07, .06], [-.07, -.06], [.07, -.06]]) m.draw('y', Y + .14, [[1.36 + a - .04, .56 + b - .04], [1.36 + a + .04, .56 + b - .04], [1.36 + a + .04, .56 + b + .04], [1.36 + a - .04, .56 + b + .04]], 3, true); m.lamp('y', Y + .14, -.1, .3, { body: false, r: 1.2, a: .4 });
      m.sit(-.1, 3.1, .3, .78, '#f0ece4'); for (const [x, y] of [[-4.6, 3], [3.6, 2.9]]) m.lampPost(x, y, 0, 1.7); for (const [x, y, r] of [[-4.9, 4.4, .4], [4.8, 4.3, .4], [4.2, 4.7, .3]]) m.bush(x, y, .25, r, r * .8);
      m.lot([[-5.8, 4.1], [5.7, 4.1], [5.7, 5.2], [-5.8, 5.2]], '#e3d9c4', { z: .005, w: 2 });
      const CO = ['#b8735c', '#5f7a8c', '#caa15a', '#f0ece4', '#7d9a78', '#8d6f8f']; const zed = L => L.map(([x, y]) => [x, y, high(x, y)]); m.walker(zed([[.3, 2.2], [.1, 1.2], [-.4, .3], [-.2, -.7], [.25, -1.7]]), { s: .6, secs: 26 }); m.walker(zed([[.25, -1.7], [-.1, -.7], [-.35, .3], [.2, 1.2]]), { s: .6, secs: 24, from: .4, coat: CO[1] });
      m.walker([[-1.6, -3.5, 1.9], [1.7, -3.5, 1.9]], { s: .56, secs: 16, coat: CO[4] }); m.walker([[-4.6, 2.6], [-2.6, 2.7]], { s: .64, secs: 20, coat: CO[2], from: .5 }); m.walker([[2.4, 2.6], [4.6, 2.3]], { s: .64, secs: 20, coat: CO[5], from: .2 }); m.walker([[-5.4, 4.6], [5.3, 4.6]], { s: .66, secs: 30, coat: CO[3] }); m.walker([[5.3, 4.9], [-5.4, 4.9]], { s: .66, secs: 32, coat: CO[1], from: .6 }); m.birds(-2, -2, 5, 4);
    },
  },

  /* Mojiko Station (1914), a wooden Neo-Renaissance terminus finished in mortar like stone, brought back in 2019 to how it
     was: two corner pavilions with green copper crowns, a clock between them, long low wings, a fountain on the square. */
  mojiko: {
    seed: 50,
    build(m) {
      const CR = '#dccfb0', GP = '#cbc6b8', BR = '#7c594a', SL = '#7d858d', CU = '#83ac97', F = 0, H = 4.5, W = 2.75;
      m.slab(-6.9, -4, 6.9, 5.5); m.lot([-6.9, -4, 6.9, 5.5], '#d3c3b1', { w: 0 }); m.lot([-6.9, .9, 6.9, 1.7], '#e2dccf', { w: 2 }); m.grid(-6.9, 1.7, 6.9, 5.5, 0, .7);
      // a window in its brown frame
      const win = (s, c, h, z, tall, w = .3) => { m.rect(s, c, h - w - .06, z - .06, h + w + .06, z + tall + .06, BR, { w: 2 }); m.windowBand(s, c, h - w, z, h + w, z + tall, { n: 2, bars: [.35, .68], deep: .06, wall: BR }); };
      // the wings: one storey, windows in threes, a brown canopy on posts, a hipped slate roof with a small dormer
      for (const s of [-1, 1]) { const [a, b] = s < 0 ? [-6.4, -W] : [W, 6.4]; m.isoBox(a, -2.6, 0, b, -.4, 2.05, CR); m.isoBox(a - .04, -2.6, 0, b + .04, -.36, .3, GP, { w: 2, cast: false }); for (const x of row(a + .45, b - .45, 5)) win('y', -.4, x, .6, .85, .23); if (s > 0) for (const y of [-2.1, -1.5, -.9]) win('x', b, y, .6, .85, .2);
        m.isoBox(a - .1, -.4, 1.66, b + .1, .42, 1.76, BR, { w: 2 }); for (const x of row(a + .1, b - .1, 6)) m.beam([x, .3, 0], [x, .3, 1.66], .07, BR); m.isoBox(a - .08, -2.68, 2.02, b + .08, -.3, 2.16, BR, { w: 2, cast: false }); m.hipRoof(a, -2.6, b, -.4, 2.16, 1.05, 'x', SL, { over: .16, hip: 1, gap: .3, cap: .1, rim: '#666d74' });
        const c = (a + b) / 2; m.isoBox(c - .2, -1.2, 2.55, c + .2, -.75, 2.86, CU, { w: 2 }); m.gable(c - .2, -1.2, c + .2, -.75, 2.86, .18, 'y', CU, { wall: CU, over: .05, w: 2, cast: false }); m.isoBox(c + s * .9 - .13, -1.9, 2.7, c + s * .9 + .13, -1.64, 3.55, '#b98d74', { w: 2 }); }
      // the middle: the porch, three windows over it, one with a balcony
      m.isoBox(-W, -2.9, 0, W, F, H, CR); for (const z of [.9, 2.3, 3.75]) m.draw('y', F, [[-1.5, z], [1.5, z]], 3); m.isoBox(-1.5, F, 2.05, 1.5, F + .14, 2.24, GP, { w: 2, cast: false }); for (const x of [-.85, .85]) m.draw('y', F + .01, Iso.ring(x, 1.9, .1, 12), 2, true);
      m.rect('y', F, -1.25, 0, 1.25, 1.72, warm('#6a5143'), { w: 2 }); m.light('y', F, [[-1.22, .02], [1.22, .02], [1.22, 1.7], [-1.22, 1.7]], .05, { soft: .7 }); for (const x of row(-1, 1, 7)) m.draw('y', F, [[x, 0], [x, 1.25]], 2); m.draw('y', F, [[-1.25, 1.25], [1.25, 1.25]], 2); m.glow([0, .3, 1.3], 1.2, .7);
      for (const y of [-2.35, -1.35]) win('x', W, y, 3.05, .95, .24); m.isoBox(-W - .1, -2.98, H, W + .1, -.8, H + .16, CU, { w: 2 }); for (const x of [-.95, 0, .95]) win('y', F, x, 2.55, 1.05); m.isoBox(-.48, F, 2.36, .48, F + .34, 2.48, CU, { w: 2 }); m.rail([[-.46, F + .32, 2.48], [.46, F + .32, 2.48]], .26, { gap: .11 });
      // the pavilions on the corners, their pilasters
      for (const s of [-1, 1]) { const [a, b] = s < 0 ? [-W - .1, -1.5] : [1.5, W + .1], c = (a + b) / 2, D = F + .55; m.isoBox(a, -.75, 0, b, D, H, CR); m.isoBox(a - .05, -.8, 0, b + .05, D + .05, .45, GP, { w: 2, cast: false }); for (const z of [1.1, 1.7, 2.25, 2.9, 3.5, 4.1]) m.draw('y', D, [[a, z], [b, z]], 3);
        const p = s < 0 ? b - .3 : a; m.isoBox(p, D, 0, p + .3, D + .14, H, GP, { w: 2, cast: false }); m.isoBox(p - .05, D, 0, p + .35, D + .2, .55, GP, { w: 2, cast: false }); const q = c - s * -.12; win('y', D, q, .75, 1.05, .24); win('y', D, q, 2.6, 1.05, .24); if (s > 0) { win('x', b, -.1, .75, 1.05, .2); win('x', b, -.1, 2.6, 1.05, .2); }
        m.isoBox(a - .12, -.87, H, b + .12, D + .14, H + .18, CU, { w: 2 }); m.isoBox(a + .06, -.7, H + .18, b - .06, D - .05, H + .85, CU, { w: 2 }); m.archWindow('y', D - .05, c - .34, H + .26, c + .34, H + .74, { n: 3, wall: CU, deep: .05, rise: .9 }); if (s > 0) m.archWindow('x', b - .06, -.38, H + .26, .16, H + .7, { n: 3, wall: CU, deep: .05, rise: .9 });
        m.isoBox(a, -.76, H + .85, b, D + .02, H + .95, CU, { w: 2 }); m.hipRoof(a, -.76, b, D + .02, H + .95, .62, 'x', SL, { over: .04, hip: 1, sag: .35, top: .62, gap: .24, eave: 0, deck: CU, curl: 0 }); m.isoBox(a + .36, -.4, H + 1.56, b - .36, D - .34, H + 1.66, CU, { w: 2 }); for (const [x, y] of [[a + .4, D - .38], [b - .4, D - .38], [b - .4, -.36]]) m.beam([x, y, H + 1.66], [x, y, H + 2.02], .05, 'iron'); }
      // between them: the pediment, the clock, the slate roof with its cresting
      m.isoBox(-1.5, F - .4, H, 1.5, F + .14, H + .18, CU, { w: 2 }); m.extrude('y', [[-.95, H + .18], [.95, H + .18], [0, H + .66]], F - .2, F + .16, { side: CU, end: '#d8c9a8' }, { w: 2 }); m.rail([[-1.5, F + .05, H + .18], [-.95, F + .05, H + .18]], .3, { gap: .1 }); m.rail([[.95, F + .05, H + .18], [1.5, F + .05, H + .18]], .3, { gap: .1 });
      m.hipRoof(-W + .15, -2.8, W - .15, F - .15, H + .18, 1.5, 'x', SL, { over: 0, hip: 1, sag: .1, top: .58, gap: .24, eave: 0, deck: CU }); m.rail([[-W + 1.05, F - .98, H + 1.7], [W - 1.05, F - .98, H + 1.7], [W - 1.05, -1.95, H + 1.7]], .3, { gap: .16 });
      m.isoBox(-.42, F - .75, H + .18, .42, F - .3, H + 1.02, CU, { w: 2 }); m.extrude('y', Array.from({ length: 9 }, (_, i) => { const a = i / 8 * Math.PI; return [.46 * Math.cos(a), H + 1.02 + .3 * Math.sin(a)]; }), F - .75, F - .26, CU, { smooth: true, w: 2 }); m.patch('y', F - .26, Iso.ring(0, H + .92, .28, 20), warm('#f6f2e6'), { w: 1 }); m.draw('y', F - .25, [[0, H + 1.1], [0, H + .92], [.13, H + .84]], 1); m.light('y', F - .25, Iso.ring(0, H + .92, .26, 18), .05, { soft: .7 });
      // the square: a round basin and its jets, lamps, low posts with chains
      m.lot(Iso.ring(0, 3.6, 1.9, 32), '#d9cbb9', { w: 2 }); m.cyl(0, 3.6, 1.55, 0, .1, '#cbbcab', { w: 2, cast: false }); m.face(Iso.ring(0, 3.6, 1.35, 32).map(p => [...p, .115]), 'water', { out: [0, 0, 1], w: 2 }); m.ripples(-.9, 2.9, .9, 4.4, .14, 9); for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, L = Array.from({ length: 6 }, (_, i) => { const t = i / 5; return [Math.cos(a) * (1.28 - t * .85), 3.6 + Math.sin(a) * (1.28 - t * .85), .12 + 2.1 * t * (1 - t)]; }); m.path(L, 2); } m.loft(0, 3.6, Iso.ring(0, 0, .24, 12), [[.1, .7], [.3, 1], [.42, .95], [.62, .45], [.95, .3], [1.02, 0]], '#e6f0f2', { smooth: true, w: 2, cast: false });
      for (const s of [-1, 1]) { for (const x of [1.9, 2.5, 3.1]) m.cyl(s * x, .82, .05, 0, .34, 'white', { n: 8, w: 2, cast: false }); m.path([[s * 1.9, .82, .3], [s * 2.2, .82, .2], [s * 2.5, .82, .3], [s * 2.8, .82, .2], [s * 3.1, .82, .3]], 2); m.lampPost(s * 4.6, 2.2, 0, 1.9); }
      for (const [x, y, h, r] of [[-6.3, 3.9, 2, .6], [6.3, 1.6, 2.1, .55], [-6.4, -3.4, 2.4, .6], [-4.8, -3.5, 2.6, .7], [6.4, -3.3, 2.2, .55]]) m.tree(x, y, 0, h, r);
      m.pool(0, 1.3, 2, .5); m.walker([[-2.6, 5.3], [-2.3, 3], [-.4, .2]], { s: .72, secs: 24 }); m.walker([[-6.5, 1.3], [6.5, 1.3]], { s: .72, coat: '#5f7a8c', secs: 34 }); m.walker([[.5, .3], [2.3, 2.6], [4, 5.1]], { s: .72, coat: '#caa15a', secs: 24, from: .4 }); m.walker([[-5.6, 5], [-2.4, 4.4]], { s: .72, coat: '#7d9a78', secs: 18, from: .6 }); m.walker([[6.4, 3.2], [2.6, 3.9]], { s: .72, coat: '#8d6f8f', secs: 20, from: .2 }); m.birds(-1, -1, 7, 4);
    },
  },

  /* Karato Market in Shimonoseki (2001, Yoshiro Ikehara): a brick block and a long glass hall whose roof slopes down to the
     strait, hung from white masts and cables; people eat their sushi up there. In front the quay, the boardwalk, the fish pens. */
  karato: {
    seed: 51,
    build(m) {
      const BK = '#b5795a', GL = '#8d999c', DK = '#5b6467', WH = '#e9e9e4', P = .4, X0 = -2.5, X1 = 4.1, F = -1.1, B = -4.2;
      m.slab(-6.5, -4.7, 6.5, 5.3, { mat: 'water' }); m.ripples(-.2, 1.4, 6.3, 5.1, .02, 16);
      // the quay, and the boardwalk out over the water
      m.isoBox(-6.5, -4.7, 0, 6.5, .9, P, { top: '#b9b5ad', left: '#c7c2b6', right: '#c7c2b6' }); m.onto(-6.5, -4.7, 6.5, .9, P); m.lot([-6.5, -.9, 6.5, -.45], '#d8d3c8', { z: P, w: 2 }); m.isoBox(-6.5, .9, 0, -.6, 5.3, P, { top: '#c9bda9', left: '#8a7a6a', right: '#8a7a6a' }); m.onto(-6.5, .9, -.6, 5.3, P); m.grid(-6.5, .9, -3.4, 5.3, P, .42, .3);
      m.lot([-3.4, .9, -.6, 5.3], '#a38f7c', { z: P + .002, w: 2 }); for (const y of row(1.1, 5.1, 21)) m.path([[-3.4, y, P + .004], [-.6, y, P + .004]], 3); m.rail([[-.68, 1, P], [-.68, 5.2, P]], .62, { gap: 1.05, mid: true, t: .06 }); for (const y of row(1, 5.2, 5)) m.isoBox(-.76, y - .06, P, -.62, y + .06, P + .7, '#7a6a5b', { w: 2 }); m.isoBox(-.78, .95, P + .68, -.6, 5.25, P + .76, '#8d7b6a', { w: 2, cast: false });
      // the hall: the roof comes down in a long curve; glass above, open bays below
      const top = x => { const t = (x - X0) / (X1 - X0); return P + 3.15 - .95 * t ** 1.35; }, xs = row(X0, X1, 13), roof = xs.map(x => [x, top(x)]);
      m.extrude('y', [[X0, P], [X1, P], ...roof.slice().reverse()], B, F, { side: '#c4c8c2', end: GL }, { smooth: true }); m.extrude('y', [...roof.map(([x, z]) => [x, z + .14]).reverse(), ...roof.map(([x, z]) => [x, z - .02])], B - .1, F + .1, { side: '#d3d8cc', end: WH }, { smooth: true, cast: false });
      for (const x of row(X0, X1, 26).slice(1, -1)) m.draw('y', F, [[x, P + 1.15], [x, top(x)]], 3); for (const k of [.45, .75]) m.draw('y', F, xs.map(x => [x, P + 1.15 + (top(x) - P - 1.15) * k]), 3);
      m.rect('y', F, X0, P, X1, P + 1.15, DK, { w: 2 }); for (const [a, b] of [[-2.3, -1.5], [-.1, 1.2], [2.9, 3.8]]) { m.rect('y', F, a, P, b, P + .95, '#86a0ae', { w: 2 }); for (const x of row(a, b, 6).slice(1, -1)) m.draw('y', F, [[x, P], [x, P + .95]], 3); } for (const [a, b] of [[-1.4, -.2], [1.3, 2.8]]) { m.rect('y', F, a, P, b, P + .95, warm('#6d5a4c'), { w: 2 }); m.light('y', F, [[a, P + .02], [b, P + .02], [b, P + .92], [a, P + .92]], .05, { soft: .75 }); m.pool((a + b) / 2, F + .9, 1.1, .5); }
      // the walkway that climbs across the glass
      m.face([[X0, F + .02, P + 1.05], [X1, F + .02, P + 1.75], [X1, F + .5, P + 1.75], [X0, F + .5, P + 1.05]], WH, { both: true, w: 2 }); m.face([[X0, F + .5, P + .97], [X1, F + .5, P + 1.67], [X1, F + .5, P + 1.75], [X0, F + .5, P + 1.05]], '#cfd2cd', { both: true, w: 2 }); m.rail([[X0, F + .47, P + 1.05], [X1, F + .47, P + 1.75]], .3, { gap: .42, mid: true });
      m.sign('y', F, -.45, P + 1.98, .4, '唐戸市場', { mat: '#ffffff', night: '#f6ead0', lit: true }); m.sign('y', F, -1.83, P + 2.02, .17, '活きいき', { mat: '#ffffff', night: '#f6ead0', lit: true }); m.sign('y', F + .01, 3.2, P + 1.88, .2, '唐戸市場', { mat: '#ffffff', night: '#f6ead0', lit: true });
      { const x = .86, z = P + 2.06; m.patch('y', F, Iso.ring(x, z, .33, 20), '#7cc0e0', { w: 2 }); m.patch('y', F, Iso.ring(x + .02, z - .04, .2, 16), '#f3f5f3'); m.patch('y', F, [[x + .2, z + .2], [x + .46, z + .4], [x + .33, z + .06]], '#7cc0e0', { w: 2 }); for (const d of [-.07, .09]) m.draw('y', F, [[x + d, z + .02], [x + d, z + .05]], 1); m.draw('y', F, Iso.ring(x + .01, z - .08, .035, 8), 2, true); m.light('y', F, Iso.ring(x, z, .33, 16), .1, { soft: .75 }); }
      // the brick: the big block on the left, a low one at the end
      const brick = (s, c, a, b, z0, z1) => { for (const z of row(z0, z1, Math.round((z1 - z0) / .19) + 1).slice(1, -1)) m.draw(s, c, [[a, z], [b, z]], 3); };
      m.isoBox(-6.1, B, P, X0, F + .3, P + 3.4, BK); brick('y', F + .3, -6.1, X0, P + 1.6, P + 3.4); brick('x', X0, F - .1, F + .3, P + 1.6, P + 3.4); m.rect('y', F + .3, -6.1, P, X0, P + 1.05, '#6b615b', { w: 2 }); m.windowBand('y', F + .3, -5.8, P + .1, -4.3, P + .9, { n: 4, wall: DK, late: .1 }); m.windowBand('y', F + .3, -4, P + .1, -2.8, P + .9, { n: 3, wall: DK, late: .2 }); m.isoBox(-6.2, F + .3, P + 1.05, X0 + .02, F + .75, P + 1.17, WH, { w: 2 }); m.rail([[-6.15, F + .72, P + 1.17], [X0, F + .72, P + 1.17]], .32, { gap: .4, mid: true }); m.windowBand('y', F + .3, -5.9, P + 1.25, -3.9, P + 1.85, { n: 6, wall: DK });
      m.windowBand('y', F + .3, -3.1, P + 2.5, -2.7, P + 2.8, { n: 1, wall: DK, lit: false }); m.isoBox(-6.18, B - .06, P + 3.4, X0 + .06, F + .36, P + 3.5, WH, { w: 2 }); m.isoBox(-5.6, -3.6, P + 3.5, -4.4, -2.7, P + 4, 'steel', { w: 2 }); m.beam([-3.2, -2, P + 3.5], [-3.2, -2, P + 4.7], .05, 'steel');
      m.isoBox(X1, B + .3, P, 6.1, F + .1, P + 1.75, BK); brick('y', F + .1, X1, 6.1, P, P + 1.75); brick('x', 6.1, B + .3, F + .1, P, P + 1.75); m.windowBand('y', F + .1, 4.5, P + .8, 5.6, P + 1.35, { n: 3, wall: DK }); m.windowBand('x', 6.1, -3.4, P + .5, -1.6, P + 1.3, { n: 5, wall: DK }); m.isoBox(X1 - .02, B + .24, P + 1.75, 6.16, F + .16, P + 1.85, WH, { w: 2 }); m.rail([[X1 + .1, F + .1, P + 1.85], [6.1, F + .1, P + 1.85], [6.1, B + .3, P + 1.85]], .32, { gap: .35, mid: true });
      // the roof: a rail along the edge, people up there; the masts and their cables
      m.rail(xs.map(x => [x, F + .02, top(x) + .12]), .32, { gap: .4, mid: true }); for (const y of [-3.9, -3, -2.1]) { const T = [3.7, y, P + 4.75]; for (const x of [3.1, 4.05]) m.beam([x, y, P + 2.2], T, .1, WH); for (const x of [.4, 1.2, 2]) m.beam([x, y, top(x) + .12], T, .035, WH, { w: 2 }); for (const x of [5, 5.9]) m.beam([x, y, P + 1.85], T, .035, WH, { w: 2 }); } m.beam([3.7, -3.9, P + 4.75], [3.7, -2.1, P + 4.75], .07, WH);
      for (const [x, y] of [[-1.7, -2.1], [-.5, -2.6], [.7, -2.1]]) { const z = top(x) + .12; m.isoBox(x - .3, y - .1, z, x + .3, y + .1, z + .18, '#b99a78', { w: 2, cast: false }); } m.sit(-1.85, -2.1, top(-1.85) + .3, .55, '#caa15a'); m.sit(-1.55, -2.1, top(-1.55) + .3, .55, '#b8735c'); m.sit(-.5, -2.6, top(-.5) + .3, .55, '#7d9a78'); m.sit(.75, -2.1, top(.75) + .3, .55, '#5f7a8c'); for (const y of [-3.4, -2.7, -2]) m.path(xs.map(x => [x, y, top(x) + .145]), 3); m.walker([[-2, -1.8, top(-2) + .14], [2.4, -1.8, top(2.4) + .14]], { s: .56, secs: 26, coat: '#5f7a8c' });
      // lamps along the quay, a van, the fish pens with their orange floats
      m.lampPost(-3.9, 1.6, P, 2.1); m.lampPost(1.6, .55, P, 1.9); m.lampPost(5.4, .55, P, 1.9); for (const x of row(.2, 6.1, 8)) m.cyl(x, .78, .05, P, P + .2, 'iron', { n: 8, w: 2, cast: false });
      for (const [a, b] of [[1.5, 2.3], [3.3, 2.3]]) { for (const y of [0, .85, 1.7]) m.isoBox(a, b + y - .05, .06, a + 1.6, b + y + .05, .16, '#6f5e50', { w: 2 }); for (const x of [0, .8, 1.6]) m.isoBox(a + x - .05, b, .06, a + x + .05, b + 1.7, .16, '#6f5e50', { w: 2 }); for (const y of [0, .85, 1.7]) for (const x of [.4, 1.2]) m.cyl(a + x, b + y, .13, .02, .24, '#dd7a3e', { n: 10, w: 2, cast: false }); }
      m.vehicle('boat', [[5.6, 4.6, .02], [.5, 4.6, .02]], { s: .95, secs: 26, mat: '#5f8fa8' }); m.vehicle('car', [[6, -.05, P], [-5.8, -.05, P]], { mat: 'white', s: .95, secs: 18, once: true }); m.walker([[-2, 5.1, P], [-2, 1.2, P], [-1, -.7, P]], { s: .72, secs: 26 }); m.walker([[-1.3, -.6, P], [-1.4, 1.4, P], [-1.3, 4.9, P]], { s: .72, coat: '#5f7a8c', secs: 28, from: .4 }); m.walker([[-6.2, 1.4, P], [-3.8, 2.6, P], [-3, 5, P]], { s: .72, coat: '#caa15a', secs: 26, from: .6 }); m.walker([[2.2, -.7, P], [5.8, -.7, P]], { s: .72, coat: '#8d6f8f', secs: 20 }); m.birds(1, 2, 4, 5);
    },
  },

  /* Kameyama Hachimangu, above the strait at Karato: a granite torii of 1933, said to be the largest there is of that stone,
     a long flight of steps between red banners, a hill held by stone walls, and on top the hall under green copper. */
  kameyama: {
    seed: 52,
    build(m) {
      const ST = '#cfc9bb', RW = '#c0ae98', CU = '#8fb6a4', WD = '#8a6f5b', PL = '#eae1cf', P = 2.5, C = .3, Y = -.3;
      m.slab(-5.7, -5.4, 5.5, 5.3); m.lot([-5.7, 4.1, 5.5, 5.3], '#a3a19b', { w: 2 }); for (const x of row(-4.9, 4.7, 7)) m.lot([x - .35, 4.72, x + .35, 4.79], 'white', { w: 0 }); m.lot([-5.7, 3.65, 5.5, 4.1], '#d9d4c8', { w: 2 });
      // the hill behind its walls of rough stone
      m.isoBox(-5.7, -5.4, 0, 5.5, Y, P, { top: '#ddd3bf', left: RW, right: RW }); m.onto(-5.7, -5.4, 5.5, Y, P); rubble(m, 'y', Y, -5.7, C - 1.6, .04, P - .16); rubble(m, 'y', Y, C + 1.6, 5.5, .04, P - .16); rubble(m, 'x', 5.5, -5.4, Y, .04, P - .16); m.isoBox(-5.7, Y - .08, P - .14, C - 1.4, Y + .06, P, ST, { w: 2 }); m.isoBox(C + 1.4, Y - .08, P - .14, 5.5, Y + .06, P, ST, { w: 2 });
      for (const [a, b] of [[-5.6, C - 1.6], [C + 1.6, 5.4]]) { for (const x of row(a + .1, b - .1, Math.round((b - a) / .5))) m.isoBox(x - .06, Y - .1, P, x + .06, Y + .02, P + .42, ST, { w: 2 }); m.isoBox(a, Y - .1, P + .42, b, Y + .02, P + .52, ST, { w: 2 }); } m.isoBox(5.34, -5.3, P + .42, 5.46, Y, P + .52, ST, { w: 2 }); for (const y of row(-5.2, Y - .4, 10)) m.isoBox(5.34, y - .06, P, 5.46, y + .06, P + .42, ST, { w: 2 });
      // the steps, and the stone on both sides of them
      m.steps('y', Y, C - 1.25, C + 1.25, 0, 14, P / 14, 3.1, ST); for (const s of [-1, 1]) { const x = C + s * 1.4; m.extrude('x', [[Y, 0], [Y + 3.2, 0], [Y + 3.2, .16], [Y, P + .14]], x - .15, x + .15, ST); m.isoBox(x - .18, Y + 3.2, 0, x + .18, Y + 3.5, .55, ST, { w: 2 }); for (const y of [.5, 1.3, 2.1, 2.9]) { const z = P * (1 - (y - Y) / 3.2) + .1; m.beam([x + s * .3, y, 0], [x + s * .3, y, z + 1.15], .04, 'steel'); m.face([[x + s * .34, y, z + 1.12], [x + s * .34 + .3, y, z + 1.12], [x + s * .34 + .3, y, z + .1], [x + s * .34, y, z + .1]], '#cf4f48', { both: true, w: 2 }); m.path([[x + s * .34 + .15, y + .01, z + .98], [x + s * .34 + .15, y + .01, z + .25]], 2); } } m.beam([C, Y + 3, .55], [C, Y, P + .45], .045, 'steel'); for (const q of [0, .33, .66, 1]) m.beam([C, Y + 3 - 3 * q, .1 + (P - .1) * q], [C, Y + 3 - 3 * q, .55 + (P - .1) * q], .045, 'steel');
      // the great torii, the festival banner across it, the name on a stone
      m.torii('y', 3.25, C, 3.2, 4.3, .25, '#d6d0c2', { up: .34, plaque: '#aaa598' }); m.sign('y', 3.25 + .17, C, 3.28, .17, '亀山宮', { mat: '#4a4742' }); m.face([[C - 1.3, 3.3, 2.32], [C + 1.3, 3.3, 2.32], [C + 1.3, 3.3, 1.92], [C - 1.3, 3.3, 1.92]], '#8fcf62', { both: true, w: 2 }); m.sign('y', 3.31, C, 2.03, .2, '先帝祭・関の八丁浜', { mat: '#2f4a7c' });
      m.isoBox(C - 2.35, 3.3, 0, C - 2.02, 3.5, 1.65, '#e4dfd3', { w: 2 }); [...'亀山八幡宮'].forEach((c, k) => m.sign('y', 3.5, C - 2.185, 1.3 - k * .26, .17, c)); for (const x of [C - 3.1, C + 2.75]) m.stoneLantern(x, 3, 0, 1.6); m.pool(C, 3.6, 1.9, .4);
      // the hall of worship: a curved gable over the way in, the purple curtain with its white crests
      const Z = P + .3, H = Z + 1.45, F = -3.1; m.isoBox(-2.5, -4.9, P, 3.1, -2.2, Z, ST, { w: 2 }); m.steps('y', -2.2, C - 1.4, C + 1.4, P, 2, .15, .45, ST); m.isoBox(-2.2, -4.8, Z, 2.8, F, H, PL); for (const x of row(-2.2, 2.8, 8)) m.isoBox(x - .06, F, Z, x + .06, F + .05, H, WD, { w: 2, cast: false }); m.rect('y', F, C - .6, Z, C + .6, Z + 1.1, warm('#5a4438'), { w: 2 }); m.light('y', F, [[C - .58, Z + .02], [C + .58, Z + .02], [C + .58, Z + 1.05], [C - .58, Z + 1.05]], .05, { soft: .7 });
      for (const x of [C - 1.35, C + 1.35]) { m.rect('y', F, x - .3, Z + .1, x + .3, Z + 1, warm('#9a6a48'), { w: 2 }); m.light('y', F, [[x - .3, Z + .1], [x + .3, Z + .1], [x + .3, Z + 1], [x - .3, Z + 1]], .2, { soft: .7 }); for (const q of [-.15, .15]) m.patch('y', F, [[x + q, Z + .68], [x + q + .1, Z + .55], [x + q, Z + .42], [x + q - .1, Z + .55]], '#e0b95c'); } m.windowBand('x', 2.8, -4.5, Z + .5, -3.4, Z + 1.05, { n: 3, bars: [.5], wall: WD });
      m.hipRoof(-2.2, -4.8, 2.8, F, H, 1.55, 'x', CU, { over: .55, hip: .5, sag: .42, curl: .22, gap: .24, wall: PL, cap: .18, horn: .2, set: .15 }); for (const s of [-1, 1]) m.isoBox(C + s * 1 - .08, -2.55, Z, C + s * 1 + .08, -2.4, H - .1, WD, { w: 2 }); m.isoBox(C - 1.1, -2.56, H - .34, C + 1.1, -2.4, H - .12, PL, { w: 2, cast: false });
      m.hipRoof(C - 1, -3.6, C + 1, -2.4, H - .1, .95, 'y', CU, { over: .42, ends: .3, hip: 0, sag: .45, gap: .24, wall: PL, cap: .15, horn: .18, set: .14, eave: .14 }); const V = '#5e4a86'; m.face([[C - 1, -2.38, H - .34], [C + 1, -2.38, H - .34], [C + 1, -2.38, H - .82], [C + .5, -2.38, H - .72], [C + .15, -2.38, H - .5], [C, -2.38, H - .42], [C - .15, -2.38, H - .5], [C - .5, -2.38, H - .72], [C - 1, -2.38, H - .82]], V, { both: true, w: 2 }); for (const s of [-1, 1]) m.patch('y', -2.37, Iso.ring(C + s * .62, H - .55, .12, 12), '#f2eee6', { w: 2 });
      m.beam([C - .5, -2.3, H - .2], [C + .5, -2.3, H - .2], .08, '#e2cc98'); m.glow([C, -2.5, Z + .8], 1.4, .8);
      // its low wings, the puffer fish in bronze on its stone, the pines
      for (const [a, b] of [[-4.6, -2.5], [3.1, 4.9]]) { m.isoBox(a, -4.7, P, b, -3.3, P + 1.25, PL); m.windowBand('y', -3.3, a + .3, P + .45, b - .3, P + 1, { n: 4, bars: [.5], wall: WD }); if (b > 0) m.windowBand('x', b, -4.4, P + .45, -3.6, P + 1, { n: 2, bars: [.5], wall: WD }); m.hipRoof(a, -4.7, b, -3.3, P + 1.25, .75, 'x', CU, { over: .3, hip: .4, sag: .3, curl: .1, gap: .24, wall: PL, cap: .12 }); }
      { const x = -3.7, y = -1.5, z = P + .7; m.isoBox(x - .6, y - .4, P, x + .6, y + .4, P + .45, ST, { w: 2 }); m.loft(x, y, Iso.ring(0, 0, .46, 20, .36), [[z - .25, .5], [z - .1, .86], [z + .12, 1], [z + .34, .84], [z + .5, .45], [z + .55, 0]], '#7f9385', { smooth: true, w: 2 }); m.face([[x - .42, y, z + .16], [x - .82, y, z + .42], [x - .82, y, z - .04]], '#6d7f72', { both: true, w: 2 }); m.face([[x + .02, y + .36, z + .16], [x - .16, y + .56, z + .3], [x - .14, y + .54, z + .02]], '#6d7f72', { both: true, w: 2 }); for (const [p, q] of [[.17, .33], [.42, .06]]) m.ball(x + p, y + q, z + .3, .05, '#3f4a44', { w: 2 }); }
      for (const [x, y, z, h, r, k] of [[-5.1, -4.6, P, 2.6, .7], [5, -2.2, P, 2.2, .6, 'cone'], [4, -1.2, P, 1.9, .6], [-5.1, -2.3, P, 2, .6], [-2, -1, P, 1.7, .5]]) m.tree(x, y, z, h, r, { kind: k }); for (const [x, y, h, r, k] of [[-4.6, 1.5, 3, .8, 'cone'], [3.6, 1.2, 3, .8, 'round'], [4.8, 2.5, 2.4, .7, 'round']]) m.tree(x, y, 0, h, r, { kind: k }); for (const [x, y, c] of [[-2.5, .5, '#cf6f9f'], [-3.1, .35, '#8fa87a'], [2.6, .4, '#d987ad'], [-3.2, 2, '#8fa87a'], [3.9, 3.2, '#8fa87a']]) m.bush(x, y, .3, .45, .34, { mat: c });
      m.walker([[C - .5, 3.9], [C - .5, Y + 3.1, .1], [C - .5, Y, P], [C - .5, -1.8, P]], { s: .7, secs: 28 }); m.walker([[C + .6, -1.6, P], [C + .6, Y, P], [C + .6, Y + 3.1, .1], [C + .6, 3.8]], { s: .7, coat: '#5f7a8c', secs: 30, from: .45 }); m.walker([[-1.3, -1.2, P], [2.9, -1.5, P]], { s: .7, coat: '#caa15a', secs: 22 }); m.vehicle('car', [[-6, 4.95], [5.8, 4.95]], { mat: '#c9574a', s: 1, secs: 14, once: true }); m.walker([[5.2, 3.85], [-5.4, 3.85]], { s: .7, coat: '#7d9a78', secs: 30, from: .3 }); m.birds(-1, -2, 7.5, 3);
    },
  },

  /* The Sino-Japanese Peace Memorial House in Shimonoseki (1937), beside the inn where the treaty of 1895 was made: a Japanese
     hall in reinforced concrete, ochre walls on a granite foot, a row of barred windows under the eaves, a tiled porch. */
  nisshin: {
    seed: 53,
    build(m) {
      const OC = '#d9b67f', GR = '#cfcbc1', TL = '#7f868d', BR = '#a5835a', DK = '#4a4d51', X0 = -3.1, X1 = 2.7, B = -3.4, F = .7, G = .85, H = 4;
      m.slab(-5, -5, 4.9, 4.9); m.lot([-5, -5, 4.9, 4.9], '#ddd6c6', { w: 0 }); m.lot([-1.2, 2.4, 1.2, 4.9], 'paving', { w: 2 }); m.grid(-1.2, 2.4, 1.2, 4.9, 0, .6);
      // granite courses, ochre walls, flat posts, two bands
      m.isoBox(X0 - .08, B - .08, 0, X1 + .08, F + .08, G, GR); for (const z of [.3, .58]) { m.draw('y', F + .08, [[X0, z], [X1, z]], 3); m.draw('x', X1 + .08, [[B, z], [F, z]], 3); } for (const [k, z] of [0, .3, .58].entries()) { for (const x of row(X0 + .3 + (k % 2) * .4, X1 - .2, 8)) m.draw('y', F + .08, [[x, z], [x, z + .28]], 3); for (const y of row(B + .3 + (k % 2) * .4, F - .3, 5)) m.draw('x', X1 + .08, [[y, z], [y, z + .28]], 3); }
      m.isoBox(X0, B, G, X1, F, H, OC); for (const [s, c, a, b, L] of [['y', F, X0, X1, row(X0 + .1, X1 - .1, 5)], ['x', X1, B, F, row(B + .1, F - .1, 4)]]) { for (const h of L) m.isoBox(...(s === 'y' ? [h - .1, c, G, h + .1, c + .07, H - .1] : [c, h - .1, G, c + .07, h + .1, H - .1]), OC, { w: 2, cast: false }); m.draw(s, c, [[a, 2.42], [b, 2.42]], 2);
        for (let k = 0; k + 1 < L.length; k++) for (const t of [.3, .7]) { const h = L[k] + (L[k + 1] - L[k]) * t; m.windowBand(s, c, h - .24, 2.55, h + .24, 3.25, { n: 2, bars: [.7], deep: .06, wall: OC }); for (const q of row(-.24, .24, 7).slice(1, -1)) m.draw(s, c, [[h + q, 2.55], [h + q, 3.25]], 3); } }
      m.windowBand('x', X1, -2.35, 1.25, -1.75, 2.1, { n: 2, bars: [.5], wall: OC }); m.windowBand('x', X1, -1, 1.25, -.4, 2.1, { n: 2, bars: [.5], wall: OC });
      // brackets under the eaves, the great roof of tiles made for it
      for (const x of row(X0, X1, 9)) m.isoBox(x - .07, F, H - .42, x + .07, F + .28, H - .28, BR, { w: 2, cast: false }); for (const y of row(B, F, 7)) m.isoBox(X1, y - .07, H - .42, X1 + .28, y + .07, H - .28, BR, { w: 2, cast: false });
      m.hipRoof(X0, B, X1, F, H, 1.85, 'x', TL, { over: .42, hip: .5, sag: .36, curl: .12, gap: .2, wall: '#e8ddc6', cap: .24, horn: .26, eave: .13, set: .14 });
      // the porch: ochre piers on granite, a tiled roof with demon tiles at its ends, dark doors, a barred window, a bench
      const D = F + 1.3; m.isoBox(-1.55, F, 0, 1.55, D, .5, GR, { w: 2 }); m.steps('y', D, -1.05, 1.05, 0, 4, .125, .72, GR); for (const s of [-1, 1]) { m.isoBox(s * 1.3 - .25, D - .42, .5, s * 1.3 + .25, D, 1.05, GR, { w: 2 }); m.isoBox(s * 1.3 - .21, D - .38, 1.05, s * 1.3 + .21, D - .04, 1.72, OC, { w: 2 }); m.isoBox(s * 1.2 - .12, D, 0, s * 1.2 + .12, D + .74, .28, GR, { w: 2 }); }
      m.rect('y', F + .08, -.98, .5, .98, 1.72, OC, { w: 2 }); for (const s of [-1, 1]) { m.rect('y', F + .09, s * .7 - .24, .5, s * .7 + .24, 1.65, DK, { w: 2 }); } m.rect('y', F + .09, -.32, .9, .32, 1.62, 'glass', { w: 2 }); m.light('y', F + .09, [[-.32, .9], [.32, .9], [.32, 1.62], [-.32, 1.62]], .1); for (const x of row(-.32, .32, 8)) m.draw('y', F + .1, [[x, .9], [x, 1.62]], 2);
      m.bench(-1, F + .5, -.35, F + .72, .5, .2, DK); m.isoBox(-1.6, F, 1.7, 1.6, D + .04, 1.82, OC, { w: 2 }); for (const x of row(-1.5, 1.5, 11)) m.isoBox(x - .05, D + .04, 1.66, x + .05, D + .2, 1.76, BR, { w: 2, cast: false });
      { const a = -1.85, b = 1.85, at = (x, t) => [x, F + .06 + t * (D + .36 - F), 2.36 - .6 * t + .16 * t * t]; for (let j = 0; j < 4; j++) m.face([at(a, j / 4), at(b, j / 4), at(b, (j + 1) / 4), at(a, (j + 1) / 4)], TL, { both: true }); for (const x of row(a, b, 20)) m.path(row(0, 1, 5).map(t => { const p = at(x, t); return [p[0], p[1], p[2] + .02]; }), x === a || x === b ? 1 : 3); const e = at(0, 1); m.isoBox(a, e[1] - .06, e[2] - .1, b, e[1] + .02, e[2] + .02, TL, { w: 2 }); m.face([at(b, 0), at(b, .5), at(b, 1), [b, e[1], e[2] - .1], [b, F + .06, 1.8]], OC, { both: true, w: 2 }); for (const x of [a, b - .16]) m.isoBox(x, F + .5, 2.12, x + .16, F + .72, 2.5, TL, { w: 2, cast: false }); m.isoBox(a, F, 2.3, b, F + .16, 2.44, TL, { w: 2, cast: false }); }
      m.glow([0, F + .7, 1.4], 1.2, .75); m.pool(0, 3, 1.6, .5);
      // in front: the two busts, a stone with the name; pines and azaleas round it
      for (const [x, y] of [[2.7, 3.5], [3.9, 3.5]]) { m.isoBox(x - .3, y - .3, 0, x + .3, y + .3, .14, GR, { w: 2 }); m.isoBox(x - .2, y - .2, .14, x + .2, y + .2, 1.05, GR, { w: 2 }); m.loft(x, y, Iso.ring(0, 0, .2, 14), [[1.05, .7], [1.15, 1], [1.28, .8], [1.32, .3]], '#6f7d74', { smooth: true, w: 2 }); m.ball(x, y, 1.42, .1, '#6f7d74'); }
      m.rock(-2.7, 3, 0, .5, 1.25, '#a9a597', { deep: .4 }); m.isoBox(-3.4, 2.7, 0, -2, 3.3, .1, GR, { w: 2 });
      for (const [x, y, h, r, k, c] of [[-4.4, -4.3, 3.6, .9, 'round', '#86a56e'], [-2.4, -4.5, 3.9, .9, 'round', '#7a9c66'], [0, -4.5, 3.8, .85, 'round', '#8fae74'], [2, -4.4, 3.6, .8, 'round', '#7a9c66'], [4.1, -3.6, 3, .8, 'round', '#86a56e'], [-4.4, .8, 2.7, .8, 'cone'], [4.2, .3, 2.4, .65, 'cone'], [-4.3, 4.1, 2, .65, 'round', '#9dbb72']]) m.tree(x, y, 0, h, r, { kind: k, mat: c });
      for (const [x, y, c] of [[-4, 1.9, '#8fa87a'], [-3.5, 2.2, '#cf6f9f'], [-2.4, 1.6, '#8fa87a'], [2.2, 1.5, '#8fa87a'], [2.9, 1.5, '#d987ad'], [3.7, 1.6, '#8fa87a'], [3.2, 2.9, '#8fa87a'], [4.4, 2.9, '#cf6f9f']]) m.bush(x, y, .26, .42, .3, { mat: c });
      m.walker([[.2, 4.7], [.2, D + .8], [.2, D, .5], [.2, F + .6, .5]], { s: .74, secs: 20 }); m.walker([[-4.6, 3.6], [-1.6, 4.3], [3, 3.6]], { s: .74, coat: '#5f7a8c', secs: 26, from: .4 }); m.walker([[4.5, 4.4], [1.9, 4.2], [.8, 3]], { s: .74, coat: '#caa15a', secs: 22, from: .7 }); m.birds(-1, -1, 7, 3);
    },
  },

  /* Akama Shrine in Shimonoseki, for the child emperor Antoku lost in the strait in 1185: the Suitenmon, a gate like the Dragon
     Palace under the sea, white and rounded below, vermilion above, green copper and gold dolphins on top, corridors on both sides. */
  akama: {
    seed: 54,
    build(m) {
      const V = '#cb5146', WH = '#f1ede5', CU = '#8aa99c', GD = '#dcb553', ST = '#cbc5b7', RW = '#9b958a', P = 1.6, C = .1, F = -.9, B = -3, Y = .5;
      m.slab(-5.9, -5.2, 5.7, 5.3); m.lot([-5.9, -5.2, 5.7, 5.3], '#ded6c6', { w: 0 }); m.lot([-5.9, 4.5, 5.7, 5.3], 'paving', { w: 2 });
      // the terrace on its dark rocks, a red rail along the edge; the steps on the left
      const S0 = -4.5, S1 = -2.7; m.isoBox(-5.9, -5.2, 0, 5.7, Y, P, { top: '#dcd3c1', left: RW, right: RW }); m.onto(-5.9, -5.2, 5.7, Y, P); rubble(m, 'y', Y, S1, 5.7, .04, P - .1); rubble(m, 'x', 5.7, -5.2, Y, .04, P - .1); m.steps('y', Y, S0, S1, 0, 10, P / 10, 2.7, ST); for (const x of [S0 - .12, S1 + .12]) m.extrude('x', [[Y, 0], [Y + 2.8, 0], [Y + 2.8, .14], [Y, P + .1]], x - .12, x + .12, ST); m.rail([[S1 + .12, Y + 2.7, .2], [S1 + .12, Y, P + .1]], .55, { gap: .8 });
      const fence = (s, c, a, b) => { const bx = (p, z0, q, z1, t = .04) => m.isoBox(...(s === 'y' ? [p, c - t, z0, q, c + t, z1] : [c - t, p, z0, c + t, q, z1]), V, { w: 2, cast: false }); for (const h of row(a, b, Math.max(2, Math.round(Math.abs(b - a) / .75) + 1))) bx(h - .05, P, h + .05, P + .56, .05); bx(a, P + .42, b, P + .5); bx(a, P + .2, b, P + .26); }; fence('y', Y - .12, S1 + .3, 5.55); fence('x', 5.55, -5, Y - .12); fence('y', Y - .12, -5.8, S0 - .3);
      // the gate below: white plaster, wider at the foot, a round arch, a red door standing open
      const Q = P + 1.85, foot = [[C - 1.85, P], [C + 1.85, P], [C + 1.62, P + .9], [C + 1.42, Q - .22], [C + 1.3, Q], [C - 1.3, Q], [C - 1.42, Q - .22], [C - 1.62, P + .9]]; m.extrude('y', foot, B + .3, F, WH, { smooth: true });
      m.archWindow('y', F, C - .62, P, C + .62, P + 1.5, { glass: warm('#6b5a50'), wall: WH, deep: .22, lit: false }); m.rect('y', F, C + .26, P, C + .58, P + 1.05, warm('#b5463c'), { w: 2 }); m.patch('y', F + .01, Iso.ring(C + .42, P + .62, .1, 12), GD, { w: 2 }); m.light('y', F, [[C - .4, P + .02], [C + .24, P + .02], [C + .24, P + 1.1], [C - .4, P + 1.1]], .1, { soft: .6 }); m.glow([C, F + .2, P + .9], 1.3, .6);
      // above: brackets, the balcony, the red storey with its white panels, brackets again, the curved roof and its dolphins
      const tier = (z, a, n) => { for (let k = 0; k < n; k++) { const e = a + k * .13; m.isoBox(C - 1.35 - e, B + .25 - e, z + k * .13, C + 1.35 + e, F - .05 + e, z + k * .13 + .1, k % 2 ? V : '#e8c9a0', { w: 2, cast: false }); } }; tier(Q, 0, 3);
      const K = Q + .4; m.isoBox(C - 1.8, B - .2, K, C + 1.8, F + .4, K + .1, V, { w: 2 }); for (const [s, c, a, b] of [['y', F + .36, C - 1.76, C + 1.76], ['x', C + 1.76, B - .16, F + .36]]) { const bx = (p, z0, q, z1) => m.isoBox(...(s === 'y' ? [p, c - .03, z0, q, c + .03, z1] : [c - .03, p, z0, c + .03, q, z1]), V, { w: 2, cast: false }); for (const h of row(a, b, s === 'y' ? 8 : 6)) bx(h - .035, K + .1, h + .035, K + .5); bx(a, K + .42, b, K + .48); bx(a, K + .24, b, K + .28); }
      const R0 = K + .1, R1 = K + 2, bay = (s, c, a, b, n) => { const L = row(a, b, n + 1); for (let k = 0; k < n; k++) { const p = L[k] + .09, q = L[k + 1] - .09, mid = s === 'y' && k === (n - 1) / 2; m.rect(s, c, p, R0 + .16, q, R0 + 1.05, mid ? warm('#7a4a3c') : warm(WH), { w: 2 }); if (!mid) for (const h of row(p, q, 6).slice(1, -1)) m.draw(s, c, [[h, R0 + .2], [h, R0 + 1.01]], 3); m.light(s, c, [[p, R0 + .16], [q, R0 + .16], [q, R0 + 1.05], [p, R0 + 1.05]], .15 + k * .1, { soft: .65 }); m.rect(s, c, p, R0 + 1.16, q, R0 + 1.38, WH, { w: 2 }); } };
      m.isoBox(C - 1.3, B + .3, R0, C + 1.3, F - .1, R1, V); bay('y', F - .1, C - 1.3, C + 1.3, 3); bay('x', C + 1.3, B + .3, F - .1, 2); for (const s of ['y', 'x']) for (const h of s === 'y' ? row(C - 1.25, C + 1.25, 7) : row(B + .35, F - .15, 5)) m.isoBox(...(s === 'y' ? [h - .06, F - .1, R1 - .4, h + .06, F + .22, R1 - .28] : [C + 1.3, h - .06, R1 - .4, C + 1.62, h + .06, R1 - .28]), '#e8c9a0', { w: 2, cast: false });
      m.hipRoof(C - 1.3, B + .3, C + 1.3, F - .1, R1, 1.5, 'x', CU, { over: .62, hip: .42, sag: .45, curl: .34, gap: .2, wall: V, cap: .16, horn: .36, horns: GD, eave: .13, rim: '#5f7a70', set: .14 });
      m.isoBox(C - .2, F - .08, R0 + .2, C + .2, F + .02, R0 + .92, '#4a4038', { w: 2, cast: false }); [...'水天門'].forEach((c, k) => m.sign('y', F + .02, C, R0 + .77 - k * .21, .15, c, { mat: GD }));
      // the corridors, a small hall at the left end
      for (const [a, b] of [[-5.6, C - 1.95], [C + 1.95, 5.3]]) { m.isoBox(a, -2.6, P, b, -1.5, P + 1.35, WH); for (const x of row(a + .06, b - .06, 6)) m.isoBox(x - .06, -1.5, P, x + .06, -1.42, P + 1.27, V, { w: 2, cast: false }); const L = row(a + .06, b - .06, 6); for (let k = 0; k < 5; k++) { m.rect('y', -1.5, L[k] + .12, P + .45, L[k + 1] - .12, P + 1.12, '#5d8a72', { w: 2 }); for (const h of row(L[k] + .12, L[k + 1] - .12, 6).slice(1, -1)) m.draw('y', -1.5, [[h, P + .45], [h, P + 1.12]], 3); } m.isoBox(a, -1.5, P + .3, b, -1.43, P + .4, V, { w: 2, cast: false }); if (b > 4) { m.isoBox(b, -2.6, P + .3, b + .06, -1.5, P + .4, V, { w: 2, cast: false }); m.isoBox(b, -1.62, P, b + .06, -1.5, P + 1.27, V, { w: 2, cast: false }); } m.hipRoof(a, -2.6, b, -1.5, P + 1.35, .7, 'x', CU, { over: .34, hip: 0, sag: .3, gap: .2, wall: V, cap: .12, rim: '#5f7a70' }); }
      // the clipped mound in front of the gate, more along the steps; pines and the wooded hill behind
      for (const [x, y, z, r, h] of [[-1.6, 1.4, .7, .85, .75], [-.6, 1.7, .62, .9, .7], [.5, 1.9, .5, .9, .6], [1.6, 1.9, .42, .8, .5], [-1.7, 2.4, .45, .8, .55], [-.6, 2.8, .4, .85, .5], [.6, 2.9, .32, .75, .4]]) m.bush(x, y, z, r, h, { mat: '#7fa35f', leaf: .1 }); for (const [x, y, z, r, h] of [[-5.3, 1.3, .7, .6, .75], [-5.3, 2.4, .5, .6, .6], [2.8, 1.4, .3, .5, .34], [3.7, 1.3, .32, .55, .36], [4.8, 1.3, .3, .5, .34]]) m.bush(x, y, z, r, h, { mat: '#8fb06e' });
      for (const [x, y, r, h] of [[2.4, .85, .4, .7], [3.3, .85, .45, .85], [4.3, .85, .42, .7], [5.1, .85, .4, .8]]) m.rock(x, y, 0, r, h, RW);
      for (const [x, y, h, r, k, c] of [[-5.2, -4.4, 4.2, 1, 'round', '#6f9060'], [-3.5, -4.6, 4.6, 1, 'round', '#7f9f66'], [-1.8, -4.7, 4.3, .9, 'round', '#6f9060'], [2.2, -4.5, 4.2, .95, 'round', '#7f9f66'], [3.8, -4.4, 4.5, 1, 'round', '#6f9060'], [5, -3.7, 3.4, .75, 'cone', '#7f9f66']]) m.tree(x, y, P, h * .82, r, { kind: k, mat: c }); m.tree(4.7, 3.2, 0, 2.7, .8, { mat: '#7f9f66' }); m.tree(-5.2, 3.8, 0, 2, .6, { mat: '#9dbb72' }); m.stoneLantern(2.6, 3.6, 0, 1.5); m.stoneLantern(-2, 3.9, 0, 1.5); m.pool(-3.4, 3.9, 1.5, .4);
      m.walker([[-3.6, 5], [-3.6, Y + 2.7], [-3.6, Y, P], [-3.4, -.4, P], [C - .2, -.5, P]], { s: .72, secs: 28 }); m.walker([[C + .2, -.4, P], [-3.1, -.1, P], [-3.1, Y, P], [-3.1, Y + 2.7], [-1.2, 4.8]], { s: .72, coat: '#5f7a8c', secs: 30, from: .4 }); m.walker([[-5.6, 4.95], [5.4, 4.95]], { s: .72, coat: '#caa15a', secs: 30, from: .3 }); m.walker([[2, -.2, P], [5, -.2, P]], { s: .72, coat: '#e6e0d3', secs: 18 }); m.birds(-1, -2, 8.5, 3);
    },
  },

  /* The former Moji branch of Osaka Shosen, the shipping line to Korea, China and Taiwan (1917, Ikuji Kawai): two street fronts
     of orange tile banded with grey stone, a tall arched window on each, an octagonal tower on the corner once used as a light. */
  oskmoji: {
    seed: 55,
    build(m) {
      const OR = '#cf8552', GS = '#c6c2b8', GD = '#aaa69c', DK = '#46484b', SL = '#7b828b', CU = '#7fa695', X0 = -4.3, B = -4.3, E = 2, H = 4, CUT = .95, T = [E - .72, E - .72];
      m.slab(-5.1, -5.1, 4.8, 4.8); m.lot([-5.1, -5.1, 4.8, 4.8], '#a6a39d', { w: 0 }); m.lot([[-5.1, -5.1], [3.1, -5.1], [3.1, 2.3], [2.3, 3.1], [-5.1, 3.1]], '#dcd6ca', { w: 2 }); for (const y of row(-4.6, 1.6, 6)) m.lot([3.86, y, 3.94, y + .6], 'white', { w: 0 }); for (const x of row(-4.6, 1.6, 6)) m.lot([x, 3.86, x + .6, 3.94], 'white', { w: 0 }); for (const k of row(3.25, 4.65, 6)) { m.lot([k, 2.5, k + .14, 3.1], 'white', { w: 0 }); m.lot([2.5, k, 3.1, k + .14], 'white', { w: 0 }); }
      // the walls: a cut corner between two fronts
      const plan = d => [[X0, B], [E + d, B], [E + d, E - CUT], [E - CUT, E + d], [X0, E + d]]; m.prism(plan(0), 0, H, OR);
      const band = (z0, z1, mat, d = .03) => m.prism(plan(d), z0, z1, mat, { w: 2, cast: false }); band(0, .45, GS, .06); for (const z of [.72, 1.12, 1.52]) band(z, z + .17, GS); band(1.86, 2.02, GS, .06); band(2.4, 2.52, GS, .04); band(H - .3, H - .12, GS, .05); band(H - .12, H + .04, GS, .16); m.prism(plan(.02), H + .04, H + .14, GS, { w: 2 });
      // each front: shops below, tall windows between tiled piers above
      for (const s of ['y', 'x']) { const c = E, a0 = X0 + .25, a1 = E - CUT - .1; for (const h of row(a0 + .35, a1 - .4, 5)) { m.rect(s, c + .065, h - .34, 0, h + .34, 1.72, DK, { w: 2 }); m.windowBand(s, c + .07, h - .28, .3, h + .28, 1.3, { n: 2, wall: DK, deep: .06, late: .1 }); m.windowBand(s, c + .07, h - .28, 1.38, h + .28, 1.68, { n: 2, wall: DK, deep: .04, late: .1 }); }
        for (const h of row(a0 + .1, a1 - 1.35, 9)) { m.windowBand(s, c, h - .13, 2.56, h + .13, 3.62, { n: 1, bars: [.62], wall: DK, deep: .08 }); m.rect(s, c + .01, h - .16, 3.62, h + .16, 3.7, GS, { w: 2 }); }
        // the arch near the corner, its grey stone frame through the cornice, its copper hood
        const q = a1 - .52, r = .5, zs = 4.02, arch = k => [[q - r * k - .02, 2.02], [q + r * k + .02, 2.02], ...Array.from({ length: 13 }, (_, i) => { const t = i / 12 * Math.PI; return [q + r * k * Math.cos(t), zs + r * k * Math.sin(t)]; })]; { const A = arch(1.45), [l, k] = A; m.isoBox(...(s === 'y' ? [l[0], c - .5, 2.02, k[0], c + .17, zs] : [c - .5, l[0], 2.02, c + .17, k[0], zs]), GS, { cast: false }); m.extrude(s, A.slice(2), c - .5, c + .17, { side: CU, end: GS }, { smooth: true }); } m.archWindow(s, c + .17, q - r, 2.2, q + r, zs + r, { n: 4, bars: [.25, .5, .75], wall: DK, deep: .07, late: .2 }); }
      // the cut corner: plain stone, three slits, a board by the door
      { const a = [E + .03, E - CUT], b = [E - CUT, E + .03], L = Math.hypot(a[0] - b[0], a[1] - b[1]); m.facet(a, b, .04, 0, L - .04, 1.86, { glass: GS, lit: false }); for (const h of [-.26, 0, .26]) m.facet(a, b, L / 2 + h - .06, 1.05, L / 2 + h + .06, 1.62, { glass: DK, lit: false }); m.facet(a, b, L / 2 - .2, .04, L / 2 + .2, .8, { glass: '#3f5b78', lit: false }); m.facet(a, b, L / 2 - .3, 2.62, L / 2 + .3, 3.5, { n: 3, bars: [.6], glass: 'glass', late: .3 }); }
      // the parapet, the slate mansard set back behind it, its dormers
      for (const [p, q] of [[[X0, E - .02], [E - CUT - 1.45, E - .02]], [[E - .02, B], [E - .02, E - CUT - 1.45]]]) { m.rail([[...p, H + .14], [...q, H + .14]], .4, { gap: .16 }); const y = p[1] === q[1]; m.isoBox(...(y ? [p[0], p[1] - .08, H + .5, q[0], p[1] + .06, H + .6] : [p[0] - .08, p[1], H + .5, p[0] + .06, q[1], H + .6]), GS, { w: 2 }); for (const h of row(0, 1, 5)) { const x = p[0] + (q[0] - p[0]) * h, z = p[1] + (q[1] - p[1]) * h; m.isoBox(x - .1, z - .1, H + .14, x + .08, z + .08, H + .66, GS, { w: 2, cast: false }); } }
      m.hipRoof(X0 + .3, B + .3, E - .55, E - .55, H + .14, 1.5, 'x', SL, { over: 0, hip: 1, top: .5, sag: .1, gap: .26, eave: 0, deck: CU }); for (const [s, h] of [['y', -3.1], ['y', -1.7], ['x', -3.1], ['x', -1.7]]) { const c = E - .72, b = s === 'y' ? [h - .28, c - .45, H + .3, h + .28, c, H + .85] : [c - .45, h - .28, H + .3, c, h + .28, H + .85]; m.isoBox(...b, GS, { w: 2 }); m.windowBand(s, c, h - .18, H + .4, h + .18, H + .78, { n: 2, wall: DK, deep: .04 }); m.gable(b[0], b[1], b[3], b[4], H + .85, .28, s === 'y' ? 'y' : 'x', CU, { wall: GS, over: .07, w: 2, cast: false }); }
      // the tower: tiled drum with grey triangles, an open lantern, a copper dome
      const oct = (r, x = 0, y = 0) => Array.from({ length: 8 }, (_, i) => { const a = Math.PI / 8 + i * Math.PI / 4, q = r / Math.cos(Math.PI / 8); return [x + q * Math.cos(a), y + q * Math.sin(a)]; }), at = r => oct(r, ...T), P = at(.94), L = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]), mid = L / 2; m.prism(P, H, H + 1, GS); m.prism(at(1), H + .98, H + 1.1, GS, { w: 2, cast: false }); m.prism(at(.9), H + 1.1, H + 1.75, OR); m.prism(at(1.06), H + 1.75, H + 1.92, GS, { w: 2 }); m.prism(at(.78), H + 1.92, H + 2.95, GS); m.prism(at(.98), H + 2.95, H + 3.1, GS, { w: 2 });
      for (const k of [6, 7, 0, 1, 2]) { const p = P[k], q = P[(k + 1) % 8], p2 = at(.78)[k], q2 = at(.78)[(k + 1) % 8], L2 = Math.hypot(p2[0] - q2[0], p2[1] - q2[1]); for (const z of [.12, .52]) for (const h of [.2, .5, .8]) { const u = L * h, f = (h, z) => [p[0] + (q[0] - p[0]) * h / L, p[1] + (q[1] - p[1]) * h / L, z]; m.path([f(u - L * .14, H + z), f(u + L * .14, H + z), f(u, H + z + .36)], 3, true); } m.facet(p2, q2, L2 / 2 - .2, H + 2.05, L2 / 2 + .2, H + 2.8, { n: 2, bars: [.7], late: .05 }); }
      m.loft(...T, oct(1), [[H + 3.1, .9], [H + 3.4, .82], [H + 3.7, .58], [H + 3.88, .28], [H + 3.94, .12]], CU); m.cyl(...T, .1, H + 3.92, H + 4.15, CU, { n: 10, w: 2 }); m.beam([...T, H + 4.15], [...T, H + 4.75], .05, 'iron'); m.glow([...T, H + 2.45], 1.5, .7, { core: false });
      // street things: lamps on the walls, a red post box, plants in pots, a traffic light
      for (const h of [-3.6, -2.1, -.6]) { m.lamp('y', E + .06, h, 2.2, { r: .5 }); m.lamp('x', E + .06, h, 2.2, { r: .5 }); } m.isoBox(-4.5, 2.55, 0, -4.15, 2.85, .8, '#c4483e', { w: 2 }); for (const x of [-3.4, -1.9, -.4]) { m.cyl(x, 2.42, .15, 0, .28, '#8d8378', { n: 12, w: 2 }); m.bush(x, 2.42, .52, .26, .3); }
      m.beam([2.85, 2.85, 0], [2.85, 2.85, 2.9], .08, 'steel'); m.beam([2.85, 2.85, 2.8], [1.9, 3.3, 2.8], .05, 'steel'); m.isoBox(1.35, 3.24, 2.6, 2.1, 3.38, 2.92, DK, { w: 2 }); for (const [k, c] of ['#6fc1a3', '#6a6148', '#6b4541'].entries()) m.patch('y', 3.38, Iso.ring(1.49 + k * .235, 2.76, .09, 12), k ? c : { ...warm(c), nl: '#7fe0bd' }, { w: 2 });
      m.tree(-4.6, -4.7, 0, 2.2, .5); m.tree(2.7, -4.3, 0, 2.3, .55); m.pool(1.9, 1.9, 1.3, .5);
      m.walker([[-4.7, 2.75], [2.3, 2.75]], { s: .74, secs: 26 }); m.walker([[2.7, -4.6], [2.7, 2.2]], { s: .74, coat: '#5f7a8c', secs: 26, from: .4 }); m.walker([[2.8, 2.6], [2.8, 4.7]], { s: .74, coat: '#caa15a', secs: 14, from: .2 }); m.vehicle('car', [[-5, 4.35], [4.8, 4.35]], { mat: '#c9574a', s: 1.05, secs: 15, once: true }); m.vehicle('car', [[4.35, -5], [4.35, 4.6]], { mat: 'white', s: 1.05, secs: 17, from: .5, once: true }); m.birds(-1, -1, 7.5, 3);
    },
  },

  /* Tochoji in Hakata, said to be the first temple Kukai founded in Japan: a long hall under green copper, its columns standing
     free along the front, an old hexagonal hall of books, and since 2011 a pagoda of cypress, 25.9 m to the tip. */
  tochoji: {
    seed: 56,
    build(m) {
      const WD = '#7a5548', PL = '#eee5d4', CU = '#8fb9a5', TL = '#747b82', ST = '#cdc7ba', V = '#d2543f', GD = '#e0b54f', S = .55;
      m.slab(-6.7, -5.6, 6.2, 5); m.lot([-6.7, -5.6, 6.2, 5], '#e6ddca', { w: 0 }); m.lot([-6.7, 4.3, 6.2, 5], 'paving', { w: 2 }); m.lot([-3.4, 1, -1.8, 4.3], 'paving', { w: 2 }); m.grid(-3.4, 1, -1.8, 4.3, 0, .53);
      // the main hall on its podium: a wall of lattice doors and white plaster, a row of round columns in front
      const x0 = -5.7, x1 = .5, B = -4.5, F = -1.9, C = -1.15, H = S + 2.65; m.isoBox(x0 - .5, B - .4, 0, x1 + .5, C + .5, S, ST); for (const x of row(x0 - .4, x1 + .4, 12)) m.draw('y', C + .5, [[x, .04], [x, S - .12]], 3); m.isoBox(x0 - .56, B - .46, S - .12, x1 + .56, C + .56, S, ST, { w: 2 }); m.steps('y', C + .56, -3.5, -1.7, 0, 4, S / 4, .85, ST); for (const x of [-3.6, -1.6]) m.extrude('x', [[C + .56, 0], [C + 1.4, 0], [C + 1.4, .12], [C + .56, S + .06]], x - .1, x + .1, ST);
      m.isoBox(x0, B, S, x1, F, H - .2, PL); const L = row(x0, x1, 8), M = row(B, F, 4); for (const [s, c, Q] of [['y', F, L], ['x', x1, M]]) for (let k = 0; k + 1 < Q.length; k++) { const a = Q[k] + .1, b = Q[k + 1] - .1; m.isoBox(...(s === 'y' ? [Q[k] - .07, c, S, Q[k] + .07, c + .05, H] : [c, Q[k] - .07, S, c + .05, Q[k] + .07, H]), WD, { w: 2, cast: false }); m.rect(s, c, a, S, b, S + 1.05, warm('#8a6048'), { w: 2 }); for (const h of row(a, b, 5).slice(1, -1)) m.draw(s, c, [[h, S + .35], [h, S + 1.05]], 3); m.draw(s, c, [[a, S + .35], [b, S + .35]], 3); m.light(s, c, [[a + .02, S + .35], [b - .02, S + .35], [b - .02, S + 1.02], [a + .02, S + 1.02]], .1 + .1 * (k % 4), { soft: .7 }); m.isoBox(...(s === 'y' ? [Q[k], c, S + 1.1, Q[k + 1], c + .06, S + 1.2] : [c, Q[k], S + 1.1, c + .06, Q[k + 1], S + 1.2]), WD, { w: 2, cast: false }); }
      m.columns(L.map(x => [x, C]), .1, S, H - .12, WD); m.columns([[x1, C]], .1, S, H - .12, WD); m.isoBox(x0 - .1, C - .08, H - .26, x1 + .1, C + .08, H - .1, WD, { w: 2, cast: false }); m.rail([[x0, C - .2, S], [-3.6, C - .2, S]], .34, { gap: .5, mid: true }); m.rail([[-1.6, C - .2, S], [x1, C - .2, S]], .34, { gap: .5, mid: true });
      m.hipRoof(x0, B, x1, C, H, 2.3, 'x', CU, { over: .62, hip: .5, sag: .42, curl: .24, gap: .24, wall: PL, cap: .24, horn: .3, horns: TL, eave: .13, set: .16, rim: '#7ba491' });
      // the pagoda in the corner: five storeys, each a little smaller, red under tiles, a gold spire
      const X = 4.1, Y = -3.5; m.isoBox(X - 1.35, Y - 1.35, 0, X + 1.35, Y + 1.35, .32, ST); m.steps('y', Y + 1.35, X - .4, X + .4, 0, 2, .16, .4, ST);
      const at = k => 1.02 - k * .085, ev = [1.84, 3.17, 4.48, 5.77, 7.04], fl = [.32, ...ev.map(z => z + .24)]; for (let k = 0; k < 5; k++) { const r = at(k), z = fl[k], e = ev[k], o = .5 - k * .015; m.isoBox(X - r, Y - r, z - (k ? .3 : 0), X + r, Y + r, e, V);
        for (const s of ['y', 'x']) { const c = (s === 'y' ? Y : X) + r, h = s === 'y' ? X : Y; if (!k) { for (const q of [-.68, .68]) { m.rect(s, c, h + q - .24, z + .1, h + q + .24, z + .45, PL, { w: 2 }); m.rect(s, c, h + q - .2, z + .52, h + q + .2, z + .82, '#3d7a5c', { w: 2 }); } m.rect(s, c, h - .3, z + .06, h + .3, z + .85, warm('#b9432f'), { w: 2 }); m.draw(s, c, [[h, z + .06], [h, z + .85]], 2); for (const q of [.25, .45, .65]) for (const d of [-.15, .15]) m.patch(s, c, Iso.ring(h + d, z + q, .035, 6), GD); } else { for (const q of [-.6, -.2, .2, .6]) m.rect(s, c, h + q * r - .1, z + .08, h + q * r + .1, z + .26, PL, { w: 2 }); const w = r + .16; m.isoBox(...(s === 'y' ? [X - w, Y + w - .04, z + .12, X + w, Y + w, z + .18] : [X + w - .04, Y - w, z + .12, X + w, Y + w, z + .18]), V, { w: 2, cast: false }); for (const q of row(-w, w, 6)) m.isoBox(...(s === 'y' ? [X + q - .025, Y + w - .04, z - .06, X + q + .025, Y + w, z + .12] : [X + w - .04, Y + q - .025, z - .06, X + w, Y + q + .025, z + .12]), V, { w: 2, cast: false }); } }
        m.hipRoof(X - r, Y - r, X + r, Y + r, e, k < 4 ? .11 : 1.05, 'x', TL, { over: o, hip: 1, sag: .4, curl: .2, gap: .17, eave: .12, rim: V, ...(k < 4 ? { top: .42, deck: TL } : { cap: 0 }) }); }
      const T = 8.14; m.isoBox(X - .16, Y - .16, T, X + .16, Y + .16, T + .2, GD, { w: 2 }); m.cyl(X, Y, .05, T + .2, T + 1.95, GD, { n: 8, w: 2, cast: false }); for (let k = 0; k < 9; k++) m.cyl(X, Y, .15 - k * .007, T + .34 + k * .12, T + .4 + k * .12, GD, { n: 12, w: 2, cast: false }); m.ball(X, Y, T + 1.98, .08, GD, { w: 2 }); m.glow([X, Y + 1.4, 1.2], 1.5, .6); for (const [k, z] of [2.6, 3.95, 5.25].entries()) m.glow([X + 1, Y + 1, z], 1.1 - k * .1, .42, { core: false });
      // the hexagonal hall: dark wood on a stone foot, six slopes of round tiles meeting under a jewel
      const HX = 4.15, HY = 1.5, hex = (r, x = 0, y = 0) => Array.from({ length: 6 }, (_, i) => { const a = Math.PI / 12 + i * Math.PI / 3; return [x + r * Math.cos(a), y + r * Math.sin(a)]; }), P = hex(1.02, HX, HY); m.prism(hex(1.45, HX, HY), 0, .42, ST); m.prism(P, .42, 2, '#8a6656'); for (const k of [5, 0, 1, 2]) { const a = P[k], b = P[(k + 1) % 6], W = Math.hypot(a[0] - b[0], a[1] - b[1]); m.facet(a, b, .12, .5, W - .12, 1.5, { n: 4, bars: [.35], glass: '#6b4c40', late: .3 }); }
      m.columns(P, .07, .42, 2, WD); m.loft(HX, HY, hex(1), [[1.95, 1.72], [2.06, 1.74], [2.24, 1.2], [2.55, .68], [2.95, .22], [3.02, .16]], TL); m.cyl(HX, HY, .15, 3, 3.18, TL, { n: 10, w: 2 }); m.ball(HX, HY, 3.32, .13, GD, { w: 2 }); m.steps('y', HY + 1.4, HX - .5, HX + .5, 0, 2, .2, .4, ST);
      // the yard: cycads by the podium, a cherry on its props, a stone lantern
      const cycad = (x, y, r) => { for (const [a, b, q] of [[0, 0, 1], [-.5, .25, .7], [.45, .3, .75]]) m.bush(x + a * r, y + b * r, .3 * r + .14, r * q * .62, r * q * .72, { mat: '#6f9464', leaf: .16 }); }; cycad(-5.2, .1, .8); cycad(-.6, .15, 1); cycad(.9, .1, .7); m.tree(1.8, -1.3, 0, 2, .75, { mat: '#93b277' }); for (const [a, b] of [[-.5, .3], [.5, .2]]) m.beam([1.8 + a, -1.3 + b, 0], [1.8 + a * .6, -1.3 + b * .6, 1.4], .05, 'wood');
      m.stoneLantern(-4.3, 1.5, 0, 1.6); m.stoneLantern(-.9, 1.5, 0, 1.6); for (const [x, y, h, r] of [[1.9, -4.9, 3.4, .85], [5.8, -5.1, 2.6, .55], [2.2, -3.1, 2.4, .6], [-6.1, 3.6, 2.2, .65]]) m.tree(x, y, 0, h, r); m.bush(5.6, 3.5, .3, .5, .36); m.bush(5, 3.9, .26, .42, .3, { mat: '#cf6f9f' }); m.pool(-2.6, .5, 1.8, .5); m.pool(HX - .5, HY + 1.8, 1.2, .4);
      m.walker([[-2.6, 4.6], [-2.6, .4], [-2.6, C + .3, S]], { s: .74, secs: 24 }); m.walker([[-5.8, 3], [.4, 2.4], [2.2, 3.4]], { s: .74, coat: '#5f7a8c', secs: 28, from: .4 }); m.walker([[5.8, 4.6], [-6.2, 4.6]], { s: .74, coat: '#caa15a', secs: 32, from: .2 }); m.walker([[1.2, 4], [-.2, 2.2], [-1.7, .7]], { s: .74, coat: '#e6e0d3', secs: 20, from: .6 }); m.birds(-2, -2, 7, 4);
    },
  },

  /* Engakuji in Hakata, a small temple of Rinzai Zen that keeps the Nambo school of tea: a wooden gate with a carved beam,
     a granite post with the name, and behind it a long stone path between two cream walls, all the way to the green. */
  engakuji: {
    seed: 57,
    build(m) {
      const WD = '#a9714c', DW = '#7b5442', CR = '#e9d9b4', TL = '#7a7f84', ST = '#cfcabf', G = 1.6, W = 1.75, HW = 1.35, B = -5.5;
      m.slab(-5.2, -5.9, 5.2, 4.2); m.lot([-5.2, -5.9, 5.2, G], '#d9d8bf', { w: 0 }); m.lot([-5.2, 3.3, 5.2, 4.2], '#a6a39d', { w: 2 }); m.lot([-5.2, G + .1, 5.2, 3.3], '#d6d1c6', { w: 2 }); m.isoBox(-5.2, 3.1, 0, 5.2, 3.3, .1, ST, { w: 2 }); m.grid(-5.2, G + .1, 5.2, 3.1, 0, .72);
      // the path: warm stone between two strips of white pebbles
      m.lot([-W, B + .3, W, G], '#ece9e0', { w: 2 }); m.lot([-1, B + .3, 1, G + 1.5], '#e0c79d', { w: 2 }); for (const [k, y] of row(B + .3, G, 16).entries()) { m.path([[-1, y, .004], [1, y, .004]], 3); for (const x of k % 2 ? [-.35, .4] : [0]) if (k < 15) m.path([[x, y, .004], [x, y + (G - B - .3) / 15, .004]], 3); }
      // walls of cream plaster with fine lines, a stone foot and a roof of tiles
      const wall = (s, c, a, b, z = HW) => { const bx = (p, q, r, t, e) => s === 'y' ? [p, c - e, q, r, c + e, t] : [c - e, p, q, c + e, r, t]; m.isoBox(...bx(a, 0, b, .24, .19), ST, { w: 2 }); m.isoBox(...bx(a, .24, b, z, .14), CR); for (const h of [.5, .76, 1.02]) m.draw(s, c + .14, [[a, h], [b, h]], 3); m.hipRoof(...(s === 'y' ? [a, c - .14, b, c + .14] : [c - .14, a, c + .14, b]), z, .3, s === 'y' ? 'x' : 'y', TL, { over: .2, ends: .02, hip: 0, sag: .15, gap: .17, wall: CR, cap: .12, eave: .07, w: 2 }); };
      wall('x', -W - .1, B, G - .35); wall('y', G, -5.1, -2.5); wall('y', G, 3.35, 5.1);
      // a house of the temple and its garden; the wall on the right of the path comes after them, nearer to us
      m.isoBox(2.7, -5.5, 0, 5, -3.2, 1.7, CR); for (const [s, c, a, b] of [['y', -3.2, 2.9, 4.8], ['x', 5, -5.3, -3.4]]) { m.windowBand(s, c, a, .5, b, 1.2, { n: 4, bars: [.5], wall: DW }); m.isoBox(...(s === 'y' ? [2.7, c, .28, 5, c + .3, .38] : [c, -5.5, .28, c + .3, -3.2, .38]), DW, { w: 2 }); } m.hipRoof(2.7, -5.5, 5, -3.2, 1.7, 1.25, 'x', TL, { over: .42, hip: .45, sag: .25, curl: .06, gap: .18, wall: CR, cap: .18, horn: .12, set: .1 });
      m.lot([2.2, -2.5, 5, 1.1], '#a9b887', { w: 2 }); for (const [x, y, r, h] of [[3, -1.2, .35, .6], [3.5, -.8, .25, .35], [4.4, .3, .3, .4]]) m.rock(x, y, 0, r, h); wall('x', W + .1, B, G - .35);
      for (const [x, y, h, r, k, c] of [[4.3, -1.6, 2.1, .7, 'round', '#8fae74'], [2.7, .3, 1.7, .5, 'cone'], [-3, -4.6, 3, .85, 'round', '#86a56e'], [-4.4, -3, 2.6, .8], [-3.2, -1.6, 2.2, .7, 'round', '#9dbb72'], [-4.5, .1, 2.4, .7, 'cone'], [-.6, B + .1, 2, .6, 'round', '#8fae74'], [.8, B, 1.8, .55]]) m.tree(x, y, 0, h, r, { kind: k, mat: c }); for (const [x, y, c] of [[-1, B + .5, '#7fa35f'], [0, B + .45, '#8fb06e'], [.9, B + .5, '#7fa35f'], [-2.7, -.2, '#8fa87a'], [3.9, .7, '#8fa87a'], [-3.6, .7, '#cf6f9f']]) m.bush(x, y, .28, .46, .34, { mat: c });
      // the gate: two great posts on granite, two behind, the doors folded back, the dragon beam, rafters with white ends
      const H = 3.25; m.isoBox(-1.75, G - 1, 0, 1.75, G + .55, .14, ST, { w: 2 }); m.steps('y', G + .55, -1.3, 1.3, 0, 1, .14, .35, ST); for (const s of [-1, 1]) { m.isoBox(s * 1.3 - .24, G - .24, .14, s * 1.3 + .24, G + .24, .28, ST, { w: 2 }); m.isoBox(s * 1.3 - .17, G - .15, .28, s * 1.3 + .17, G + .15, H - .1, WD, { w: 1 }); m.isoBox(s * 1.3 - .1, G - .92, .14, s * 1.3 + .1, G - .72, H - .15, DW, { w: 2 }); m.isoBox(s * 1.3 - .06, G - .75, .9, s * 1.3 + .06, G - .1, 1.05, DW, { w: 2 }); m.isoBox(s * 1.1 - .04, G - .95, .18, s * 1.1 + .04, G - .15, 2, WD, { w: 2 }); }
      m.isoBox(-1.75, G - .13, 2.26, 1.75, G + .13, 2.5, WD, { w: 2 }); m.isoBox(-1.13, G - .08, 1.86, 1.13, G + .06, 2.26, DW, { w: 2 }); { const D = Array.from({ length: 15 }, (_, i) => [-1 + i * 2 / 14, 2.05 + .07 * Math.sin(i * 1.3)]); m.draw('y', G + .06, D, 2); m.draw('y', G + .06, D.map(([x, z]) => [x, z - .06]), 3); for (const x of [-.7, -.2, .35, .8]) m.draw('y', G + .06, [[x, 2.06], [x + .08, 2.17], [x + .14, 2.08]], 2); m.patch('y', G + .06, Iso.ring(1, 2.08, .05, 8), '#e2c98f'); }
      m.isoBox(-1.8, G + .2, H - .34, 1.8, G + .32, H - .2, WD, { w: 2, cast: false }); for (const s of [-1, 1]) m.isoBox(s * 1.3 - .09, G - .95, H - .2, s * 1.3 + .09, G + .34, H - .06, WD, { w: 2, cast: false });
      m.hipRoof(-1.75, G - 1, 1.75, G + .36, H, 1, 'x', TL, { over: .3, ends: .38, hip: 0, sag: .26, gap: .17, wall: WD, cap: .22, horn: .18, eave: .12, set: .2 }); for (const x of row(-1.95, 1.95, 17)) m.isoBox(x - .04, G + .57, H - .48, x + .04, G + .64, H - .4, '#efe8da', { w: 2, cast: false });
      [...'圓覺寺'].forEach((c, k) => m.sign('y', G + .15, 1.3, 1.72 - k * .26, .2, c, { mat: '#f4efe2' }));
      // on its right a small side door, on its left a lattice, the notice board, the granite post
      for (const [a, b, d] of [[1.75, 3.2, 1], [-2.45, -1.75, 0]]) { m.isoBox(a, G - .12, 0, b, G + .12, 1.5, CR); if (d) { m.rect('y', G + .12, a + .3, .05, b - .2, 1.3, WD, { w: 2 }); for (const x of row(a + .3, b - .2, 6).slice(1, -1)) m.draw('y', G + .12, [[x, .05], [x, 1.3]], 3); for (const z of [.3, .65, 1]) m.draw('y', G + .12, [[a + .3, z], [b - .2, z]], 3); } else { m.rect('y', G + .12, a + .08, .55, b - .08, 1.25, DW, { w: 2 }); for (const x of row(a + .08, b - .08, 7).slice(1, -1)) m.draw('y', G + .12, [[x, .55], [x, 1.25]], 2); } m.hipRoof(a, G - .12, b, G + .12, 1.5, .34, 'x', TL, { over: .24, ends: .04, hip: 0, sag: .15, gap: .17, wall: CR, cap: .13, eave: .08, w: 2 }); }
      m.isoBox(-2.95, 2.1, 0, -2.4, 2.65, .16, ST, { w: 2 }); m.isoBox(-2.86, 2.19, .16, -2.49, 2.56, 1.95, '#d3cfc6'); [...'臨濟宗'].forEach((c, k) => m.sign('y', 2.56, -2.675, 1.8 - k * .15, .11, c)); [...'圓覺禪寺'].forEach((c, k) => m.sign('y', 2.56, -2.675, 1.24 - k * .275, .2, c)); m.beam([-3.4, 2, 0], [-3.4, 2, 1.5], .06, DW); m.isoBox(-3.68, 1.96, .75, -3.12, 2.06, 1.45, '#b08a66', { w: 2 }); for (const z of [.95, 1.1, 1.25]) m.draw('y', 2.06, [[-3.58, z], [-3.22, z]], 3); m.gable(-3.74, 1.9, -3.06, 2.12, 1.45, .14, 'x', DW, { over: .04, w: 2, cast: false });
      m.glow([0, G + .3, 2.2], 1.2, .7); m.pool(0, 2.4, 1.7, .55); for (const y of [-3.8, -1.4]) { m.cyl(-1.4, y, .06, 0, .4, 'iron', { n: 8, w: 2, cast: false }); m.pool(-1.2, y, .8, .5); }
      m.walker([[.3, 3.8], [.3, 2.4], [.3, 1.4, .14], [.3, .4], [.3, -4.6]], { s: .74, secs: 30 }); m.walker([[-.4, -4.4], [-.4, .3], [-.4, 1.4, .14], [-.4, 3.7]], { s: .74, coat: '#5f7a8c', secs: 32, from: .5 }); m.walker([[-5, 2.9], [5, 2.9]], { s: .74, coat: '#caa15a', secs: 26 }); m.cyclist([[5, 3.75], [-5, 3.75]], { secs: 14 }); m.birds(-1, -2, 6, 3);
    },
  },

  /* JR Hakata City (2011), the station of Fukuoka and the shops over it: a long front of white louvres, a clock in a wall of
     glass, a wave of white steel over the square, and on the roof a garden with a little train drawn by Eiji Mitooka. */
  hakata: {
    seed: 58,
    build(m) {
      const LV = '#eeece6', GY = '#8d8f91', GL = '#9db4bb', DK = '#575d61', SV = '#c9cccb', X0 = -6.2, X1 = 6.2, B = -3.7, F = -1, L = 1.5, H = 6.2;
      m.slab(-6.9, -4.2, 6.9, 5.4); m.lot([-6.9, -4.2, 6.9, 3.6], '#d8d2c7', { w: 0 }); m.grid(-6.9, F, 6.9, 3.2, 0, .8); m.lot([-6.9, 3.6, 6.9, 5.4], '#a3a19d', { w: 2 }); for (const x of row(-6.4, 6, 10)) m.lot([x, 4.46, x + .55, 4.53], 'white', { w: 0 });
      // the shops and the concourse at the foot, set back, with a deck along the first floor
      m.isoBox(X0 + .1, B, 0, X1 - .1, F - .25, L, DK); m.windowBand('y', F - .25, X0 + .3, .12, X1 - .3, .85, { n: 24, wall: DK, late: .15 }); m.windowBand('y', F - .25, X0 + .3, .98, X1 - .3, L - .06, { n: 24, wall: DK, late: .25 }); m.windowBand('x', X1 - .1, B + .3, .12, F - .5, 1.3, { n: 6, bars: [.5], wall: DK }); for (const x of row(X0 + .2, X1 - .2, 12)) m.isoBox(x - .06, F - .12, 0, x + .06, F, L, SV, { w: 2, cast: false }); m.isoBox(X0, F - .25, .86, X1, F + .35, .96, SV, { w: 2 }); m.rail([[X0, F + .32, .96], [X1, F + .32, .96]], .26, { gap: .5, mid: true });
      // the body: grey behind, tall white louvres in front, one bay of glass from top to bottom
      m.isoBox(X0, B, L, X1, F, H, GY); const louvre = (s, c, a, b) => { for (const h of row(a, b, Math.round((b - a) / .3) + 1)) m.isoBox(...(s === 'y' ? [h - .05, c, L + .04, h + .05, c + .14, H - .2] : [c, h - .05, L + .04, c + .14, h + .05, H - .2]), LV, { w: 2, cast: false }); for (const z of row(L + .5, H - .8, 8)) m.draw(s, c, [[a, z], [b, z]], 3); };
      louvre('y', F, X0 + .08, -2.9); louvre('y', F, -.4, 1.5); louvre('y', F, 2, X1 - .06); louvre('x', X1, B + .1, F - .1); for (const [a, b] of [[X0 + .1, -2.9], [-.3, 1.5], [2.1, X1 - .1]]) for (const x of row(a, b, Math.round((b - a) / .3) + 1).slice(0, -1)) if ((Math.round(x * 10) & 3) !== 1) m.light('y', F, [[x + .06, H - 1.15], [x + .24, H - 1.15], [x + .24, H - .6], [x + .06, H - .6]], .4, { soft: .7 });
      for (const [a, b, n] of [[L + .1, 2.35, 1], [2.35, 3.85, 3], [3.85, H - .25, 4]]) m.windowBand('y', F, -2.75, a, -.55, b, { n: 8, bars: row(0, 1, n + 2).slice(1, -1), wall: DK, deep: .1, late: .1 }); m.windowBand('y', F + .14, 3, L + .4, 4.4, L + 1.5, { n: 5, bars: [.33, .66], wall: DK, deep: .02, late: .2 });
      // the clock, the names, the mast, the roof edge of silver leaning out
      { const x = -1.65, z = 3.1; m.patch('y', F + .02, Iso.ring(x, z, .62, 32), warm('#f0e2b4'), { w: 1 }); m.patch('y', F + .02, Iso.ring(x, z, .4, 28), warm('#8fa9b1'), { w: 2 }); m.light('y', F + .02, Iso.ring(x, z, .6, 28), .02, { soft: .75 }); for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; m.draw('y', F + .03, [[x + .44 * Math.cos(a), z + .44 * Math.sin(a)], [x + .58 * Math.cos(a), z + .58 * Math.sin(a)]], 1); } m.draw('y', F + .03, [[x, z + .34], [x, z], [x + .24, z + .13]], 1); }
      const nm = { mat: '#3a3431', night: '#f6e6c4', lit: true }; m.sign('y', F + .16, .72, 4.3, .24, 'JR博多シティ', { ...nm }); m.sign('y', F + .16, -4.4, 4.3, .36, 'アミュプラザ', { ...nm }); m.sign('y', F + .16, 4.9, 4.4, .55, '阪急', { mat: '#7d3527', night: '#ffd3a0', lit: true });
      m.isoBox(1.62, F, .96, 1.82, F + .3, H + 1, SV, { w: 2 }); m.face([[X0 - .25, F - .3, H], [X1 + .35, F - .3, H], [X1 + .35, F + .75, H + .34], [X0 - .25, F + .75, H + .34]], '#dfe2e1', { both: true }); m.isoBox(X0 - .25, F + .7, H + .26, X1 + .35, F + .8, H + .36, SV, { w: 2 }); m.isoBox(X0 - .1, B - .1, H - .12, X1 + .2, F, H + .06, SV, { w: 2 }); for (const x of row(X0, X1, 9)) m.beam([x, F, H - .5], [x, F + .68, H + .22], .05, SV);
      // the garden on the roof: lawn, trees, a ring of rail for the little train, a red torii
      const R = H + .06; m.isoBox(X0 + .1, B + .1, R, X1 - .1, F - .4, R + .06, '#a3b884', { w: 2 }); const Z = R + .06; m.lot([X0 + .4, B + .35, 1.4, B + .75], '#d9d0bd', { z: Z, w: 2 }); m.lot([X0 + .4, F - 1.05, 1.4, F - .65], '#d9d0bd', { z: Z, w: 2 }); for (const y of [F - .95, F - .76]) m.path([[X0 + .4, y, Z + .01], [1.4, y, Z + .01]], 2); for (const x of row(X0 + .5, 1.3, 26)) m.path([[x, F - 1, Z + .01], [x, F - .7, Z + .01]], 3); m.vehicle('train', [[X0 + .9, F - .85, Z], [.9, F - .85, Z]], { mat: '#7a3f35', s: .3, secs: 16 });
      for (const [x, y, h, r] of [[-5.2, -2.6, 1, .36], [-4, -2.9, .9, .34], [-2.6, -2.6, 1.05, .38], [-1.2, -2.9, .9, .32], [.3, -2.6, 1, .36], [2.3, -3.2, 1, .34], [5.5, -3.2, .9, .32]]) m.tree(x, y, Z, h, r); m.torii('y', -2.3, 3, .7, .75, .05, '#cf5a48', { z: Z }); m.isoBox(3.8, -3.4, Z, 5, -2.2, Z + .5, '#d8d5cc', { w: 2 }); m.rail([[X0 + .2, F - .5, Z], [X1 - .2, F - .5, Z], [X1 - .2, B + .2, Z]], .28, { gap: .5, mid: true });
      // the wave over the square, on steel that branches like trees
      const wx = row(.6, 6.7, 25), wz = x => 2.55 + .6 * Math.sin((x - .3) * 1.12) - .06 * (x - .6), Y0 = .25, Y1 = 2.35, lift = y => .28 * Math.sin((y - Y0) / (Y1 - Y0) * Math.PI), wy = row(Y0, Y1, 6); for (let k = 0; k + 1 < wx.length; k++) for (let j = 0; j + 1 < wy.length; j++) { const p = (x, y) => [x, y, wz(x) + lift(y)]; m.face([p(wx[k], wy[j]), p(wx[k + 1], wy[j]), p(wx[k + 1], wy[j + 1]), p(wx[k], wy[j + 1])], (k + j) % 4 === 0 ? '#c9dce0' : '#f1f1ed', { both: true }); }
      for (const y of wy) m.path(wx.map(x => [x, y, wz(x) + lift(y) + .02]), y === Y0 || y === Y1 ? 1 : 3); for (const x of wx) m.path(wy.map(y => [x, y, wz(x) + lift(y) + .02]), x === wx[0] || x === wx[24] ? 1 : 3); m.path(wx.map(x => [x, Y1, wz(x) - .14]), 1); for (const x of wx) m.path([[x, Y1, wz(x) - .14], [x + .12, Y1, wz(x + .12)]], 3);
      for (const [x, y] of [[1.9, 1.9], [5, 1.9], [1.9, .6], [5, .6]]) { const z = 1.25; m.beam([x, y, 0], [x, y, z], .12, LV); for (const [a, b] of [[-.8, -.3], [.8, -.3], [-.7, .35], [.7, .35]]) m.beam([x, y, z - .05], [x + a, y + b, wz(x + a) + lift(Math.min(Y1, Math.max(Y0, y + b))) - .04], .06, LV); } m.pool(3.4, 1.4, 2.4, .5); m.glow([1.9, 2.1, 1.6], .8, .5, { core: false }); m.glow([5, 2.1, 1.5], .8, .5, { core: false });
      // the footbridge on the left: dark steel, sides of glass, the stair down to the pavement
      m.isoBox(-6.5, F + .35, 1.4, -5.6, 5.1, 1.52, DK, { w: 1 }); for (const y of [.6, 2.4, 3.4, 4.95]) for (const x of [-6.35, -5.75]) m.isoBox(x - .06, y - .06, 0, x + .06, y + .06, 1.4, DK, { w: 2 }); for (const x of [-6.48, -5.62]) { m.face([[x, F + .4, 1.52], [x, 5.1, 1.52], [x, 5.1, 1.98], [x, F + .4, 1.98]], '#b9d3d2', { both: true, w: 2 }); m.beam([x, F + .4, 2], [x, 5.1, 2], .05, SV); for (const y of row(F + .4, 5.1, 8)) m.beam([x, y, 1.52], [x, y, 2], .04, SV); }
      // the square and the road: trees, lamps, taxis, a bus
      for (const [x, y, h, r] of [[-4.6, 1.3, 2.1, .65], [-3.2, 1.6, 2.2, .7], [-1.7, 1.3, 2, .62], [-.4, 1.7, 2.1, .62], [-3.9, 2.7, 1.9, .55], [-1, 2.8, 1.9, .55], [6.4, 3, 1.9, .5]]) m.tree(x, y, 0, h, r); for (const x of [-2.4, 2.6]) m.lampPost(x, 3.15, 0, 2.1);
      m.vehicle('bus', [[7, 4.1], [-6.6, 4.1]], { mat: '#e9e4d8', s: 1, secs: 17, once: true }); m.vehicle('car', [[-6.8, 4.95], [6.8, 4.95]], { mat: '#3f4850', s: 1, secs: 12, from: .3, once: true }); m.walker([[-6.05, 4.8, 1.52], [-6.05, -.4, 1.52]], { s: .7, secs: 22 }); m.walker([[-6.2, -.86, .96], [6, -.86, .96]], { s: .66, coat: '#5f7a8c', secs: 34 }); for (const [p, q, c, f] of [[[-5, 3.3], [6.4, 3.3], '#caa15a', .1], [[3.3, 3.2], [3.4, -.6], '#b8735c', .5], [[6.5, 2.7], [.2, .4], '#7d9a78', .7], [[.2, 3.2], [.2, -.5], '#8d6f8f', .3]]) m.walker([p, q], { s: .7, coat: c, secs: 26, from: f }); m.birds(-2, -1, 9, 4);
    },
  },

  /* Hablamos, a Spanish bar by the Hachijo side of Kyoto Station, on a wet evening in May: old wooden windows full of
     light, a black canopy with a string of bulbs, a wooden deck with small tables, and beside it white tiled stairs
     under one big paper lantern. */
  hablamos: {
    seed: 71,
    build(m) {
      const F = 0, WD = '#96603c', TI = '#ece8df', CO = '#c9c4ba', BK = '#3a3735', IN = warm('#d99a55'), X0 = -4, X1 = 1.7, H = 5.15;
      m.slab(-4.7, -3.4, 4.5, 4.6); m.lot([-4.7, 0, 4.5, 3.6], 'paving', { w: 0 }); m.grid(-4.7, 0, 4.5, 3.6, 0, .72); m.lot([-4.7, 3.6, 4.5, 4.6], 'road'); m.lot([-.6, 2.8, 4.5, 3.15], '#d8c27c', { w: 2 });
      // the floors above the bar, and the house next door behind the stairs
      m.isoBox(X0, -3.2, 0, X1, F, H, CO); m.parapetTop(X0, -3.2, X1, F, H, .16, CO); m.isoBox(X1, -3.2, 0, 4.1, -1.7, 4.4, '#a9a7a2'); m.parapetTop(X1, -3.2, 4.1, -1.7, 4.4, .14, '#a9a7a2'); m.windowBand('y', -1.7, 2.3, 3.1, 3.5, 3.95, { n: 2, late: .5 });
      for (const z of [3.7]) { for (const x of [-3.5, -1.75, 0]) m.windowBand('y', F, x, z, x + 1.2, z + 1, { n: 2, lit: .6, sill: true }); m.windowBand('x', X1, -2.6, z, -1, z + 1, { n: 2, lit: .5 }); m.draw('y', F, [[X0, z - .32], [X1, z - .32]], 2); m.draw('x', X1, [[-3.2, z - .32], [F, z - .32]], 2); }
      m.acUnit('x', X1, -.75, 3.7, .8);
      // the front: small white tiles at both ends, four old wooden windows and doors, and the room behind them
      m.rect('y', F, X0, 0, X1, 2.75, '#6f4a33'); for (const [a, b] of [[X0, X0 + .5], [X1 - .42, X1]]) { m.rect('y', F, a, 0, b, 2.75, TI, { w: 2 }); for (const z of row(.2, 2.6, 13)) m.draw('y', F, [[a, z], [b, z]], 3); for (const x of row(a, b, 5).slice(1, -1)) m.draw('y', F, [[x, 0], [x, 2.75]], 3); }
      const bays = [[-3.44, -2.52], [-2.4, -1.35], [-1.23, -.2], [-.08, 1.22]]; for (const [k, [a, b]] of bays.entries()) { const low = k === 1 || k === 2 ? .34 : .75; m.rect('y', F, a, low, b, 2.5, IN, { w: 1 }); m.light('y', F, [[a, low], [b, low], [b, 2.5], [a, 2.5]], 0, { soft: .82 });
        for (const z of [1.72, 2.02]) { m.draw('y', F, [[a + .04, z], [b - .04, z]], 2); for (const x of row(a + .1, b - .1, 8)) if ((x * 10 + z * 7) % 3 > .7) m.rect('y', F, x - .03, z, x + .03, z + .17, warm(['#7c8b4e', '#a8372f', '#6b4a35'][Math.round((x + 9) * 8) % 3]), { w: 3 }); }
        m.draw('y', F, [[(a + b) / 2, low], [(a + b) / 2, 2.5]], 1); m.draw('y', F, [[a, 1.45], [b, 1.45]], 2); }
      // guests at the counter, a red poster, a coat; Spain's colours in the window
      const guest = (x, z, c) => { m.patch('y', F, [[x - .16, z], [x + .16, z], [x + .13, z + .42], [x - .13, z + .42]], warm(c), { w: 2 }); m.patch('y', F, Iso.ring(x, z + .55, .11, 12), warm('#6f5445'), { w: 2 }); }; guest(-3.2, .78, '#efe9dc'); guest(-2.1, .8, '#3f4650'); guest(-.95, .8, '#5b6b74'); guest(.35, .8, '#a8503f');
      m.rect('y', F, -1.86, 1.5, -1.42, 2.42, warm('#c8372d'), { w: 2 }); m.rect('y', F, -1.86, 1.78, -1.42, 2.12, warm('#e9b83e')); m.rect('y', F, .72, .95, 1.12, 1.75, warm('#c8372d'), { w: 2 }); m.rect('y', F, .2, 1.95, .6, 2.36, warm('#f3ecdb'), { w: 2 });
      // the black canopy with its name, the bulbs along its edge
      const C = F + .85; m.isoBox(X0 - .1, F, 3.05, 3.55, C, 3.32, BK); for (const x of [-3.7, -1.3, 1.45]) m.beam([x, F, 2.6], [x, C - .08, 3.05], .08, BK); m.sign('y', C, 2.62, 3.12, .15, 'Hablamos', { mat: '#efe9dc', lit: true, weight: 600 });
      const sag = x => 2.86 - .1 * Math.abs(Math.sin((x + 4) * 1.75)); const B = row(-3.95, 1.75, 21); m.path(B.map(x => [x, C - .04, sag(x)]), 2); for (const [k, x] of B.entries()) { m.ball(x, C - .02, sag(x) - .07, .045, warm('#ffe3a6'), { w: 2 }); if (k % 2 === 0) m.glow([x, C, sag(x) - .07], .42, .75, { core: true }); }
      // the deck: two tall tables, round ones with stools, the bucket of umbrellas, the blackboard
      m.isoBox(-3.95, F, 0, 1.35, F + 1.55, .3, WD); for (const y of row(F + .2, F + 1.4, 7)) m.path([[-3.95, y, .3], [1.35, y, .3]], 3); m.onto(-3.95, F, 1.35, F + 1.55, .3); m.pool(-1.4, 1.6, 3.2, .75); m.pool(-2.6, 2.4, 1.6, .4); m.pool(.6, 2.3, 1.6, .4);
      const tall = (x, y) => { for (const [a, b] of [[-.3, -.2], [.3, -.2], [-.3, .2], [.3, .2]]) m.beam([x + a, y + b, .3], [x + a, y + b, 1.12], .08, '#8d9aa3'); m.isoBox(x - .38, y - .27, 1.1, x + .38, y + .27, 1.18, '#a9b6be', { w: 2 }); }, stool = (x, y, z = .3, h = .5) => { for (const a of [0, 2.1, 4.2]) m.beam([x + .16 * Math.cos(a), y + .16 * Math.sin(a), z], [x + .07 * Math.cos(a), y + .07 * Math.sin(a), z + h], .04, 'iron'); m.cyl(x, y, .19, z + h, z + h + .06, WD, { n: 16, w: 2 }); };
      tall(-3.1, .95); tall(.45, .85); m.cyl(-1.75, 1.05, .05, .3, 1, 'iron', { n: 8, w: 2 }); m.cyl(-1.75, 1.05, .36, 1, 1.06, WD, { n: 20, w: 2 }); stool(-2.4, 1.2); stool(-1.2, 1.25); stool(-1.7, .45, .3, .4); stool(-3.6, 1.3);
      m.cyl(-.55, .55, .2, .3, .72, BK, { n: 14, w: 2 }); for (const [a, b] of [[-.12, .3], [.02, .42], [.12, .28], [-.04, .36]]) m.beam([-.55 + a * .6, .55, .7], [-.55 + a * 1.5, .5, .72 + b], .05, '#e8e4da', { w: 1 });
      m.face([[1.15, 2.05, 0], [1.85, 2.05, 0], [1.8, 1.8, 1.35], [1.2, 1.8, 1.35]], '#3b4440', { both: true, w: 1 }); m.face([[1.85, 2.05, 0], [1.8, 1.8, 1.35], [1.85, 1.5, 0]], '#6b4a35', { both: true, w: 2 }); for (const [k, w] of [.3, .4, .34, .42, .28].entries()) { const z = 1.12 - k * .19, y = 1.8 + (1.35 - z) * .185 + .01; m.path([[1.5 - w / 2, y, z], [1.5 + w / 2, y, z]], 2); }
      // a wooden bench out on the pavement
      m.isoBox(-2.6, 2.65, .42, -.9, 3.15, .52, WD); for (const y of [2.78, 2.9, 3.02]) m.path([[-2.6, y, .52], [-.9, y, .52]], 2); for (const x of [-2.5, -1.12]) for (const y of [2.68, 3]) m.isoBox(x, y, 0, x + .12, y + .12, .42, WD, { w: 2 });
      // the stairs: steps up between tiled walls, a black handrail, and the lantern that hangs over them
      for (let k = 0; k < 5; k++) m.isoBox(X1, -1.7, k * .24, 3.3, .5 - k * .42, (k + 1) * .24, '#8f8c87', { w: 2 }); m.rect('y', -1.7, 2, 1.2, 2.9, 2.75, warm('#caa06a'), { w: 1 }); m.light('y', -1.7, [[2, 1.2], [2.9, 1.2], [2.9, 2.75], [2, 2.75]], .3, { soft: .6 });
      m.extrude('x', [[-1.7, 0], [.62, 0], [.62, .75], [-1.7, 2.2]], 3.3, 3.55, TI); for (const z of row(.2, 2, 10)) m.draw('x', 3.55, [[-1.7, z], [Math.min(.62, .62 - (z - .75) * 1.6), z]], 3); m.beam([3.42, .62, .95], [3.42, -1.7, 2.4], .09, BK); for (const [y, z] of [[.5, .8], [-1.5, 2.1]]) m.beam([3.42, y, z], [3.42, y, z + .2], .06, BK);
      m.beam([2.75, .78, 3.05], [2.75, .78, 2.8], .04, BK); m.chochin(2.75, .78, 1.66, .31, 1.12, { mat: warm('#f7f1df'), ribs: 6, glow: 1.9, late: 0, soft: 1 }); m.pool(2.7, 1.3, 1.7, .7);
      // the lit menu at the foot of the stairs, a potted tree, the flag
      m.isoBox(3.85, 1, 0, 3.95, 1.55, 1.25, BK, { w: 2 }); m.rect('x', 3.95, 1.05, .22, 1.5, 1.18, '#8fb6cc', { w: 2 }); m.light('x', 3.95, [[1.05, .22], [1.5, .22], [1.5, 1.18], [1.05, 1.18]], 0); m.planter(-4.55, .25, -4.15, 1.1, 0, .35, { tall: .5 });
      m.flag(3.75, -1.2, 2.2, 1.75, { bands: ['#c8372d', '#e9b83e', '#e9b83e', '#c8372d'], s: 1.05 });
      m.walker([[-4.5, 3.35], [4.3, 3.35]], { s: 1.12, coat: '#5f7a8c', secs: 18, umbrella: '#e6e2d8' }); m.walker([[4.2, 2.45], [2.1, 2.45], [-.2, 2.35]], { s: 1.12, coat: '#caa15a', secs: 16, from: .5 }); m.cyclist([[4.4, 4.1], [-4.6, 4.1]], { s: 1.25, secs: 11, coat: '#7a8b6a' });
    },
  },

  /* Kiyomizu-dera on its hill, from the south-west as on the temple's own map. On the right the main hall and its stage,
     which stands over the valley on a lattice of posts and beams, about 13 m high, under a great roof of cypress bark;
     behind the middle the three-storey pagoda; on the left the red West Gate at the top of its steps, and the bronze
     dragon at their foot. The sutra hall and the founder's hall between them are left out. */
  kiyomizu: {
    seed: 72,
    build(m) {
      const V = '#d2512f', BARK = '#75685c', WD = '#8a7566', DK = '#5d4c42', ST = '#bdb6a8', PL = '#efe6d5', Z = 2.7, X = .4, GD = '#d9ab4a';
      m.slab(-5, -7, 5, 7.6); m.lot([-5, -7, 5, 7.6], '#b9bfa0', { w: 0 }); m.lot([[2.9, -7], [4.1, -7], [4.1, 5.4], [5, 5.4], [5, 7.6], [-5, 7.6], [-5, 6.4], [2.9, 6.4]], '#d5ccbc', { w: 2 });
      // the hill: its south side is a wall of rough stone, its west end the terrace of the gate
      m.isoBox(-5, -7, 0, X, 4.7, Z, { top: '#cfc7b2', left: ST, right: ST }); rubble(m, 'x', X, -7, 4.7, .04, Z - .1); rubble(m, 'y', 4.7, -5, X, .04, Z - .1); m.onto(-5, -7, X, 4.7, Z);
      // the main hall: open wooden bays under a wide hipped roof, two small roofs over the wings of the stage
      const Y0 = -6.5, Y1 = -.5, F = Z + .35, E = F + 1.45; m.isoBox(-4, Y0, Z, X, Y1, F, DK, { w: 2 }); m.isoBox(-3.6, Y0 + .3, F, -.3, Y1 - .3, E, WD); const yy = row(Y0 + .3, Y1 - .3, 9), xx = row(-3.6, -.3, 6);
      for (let k = 0; k + 1 < yy.length; k++) { const a = yy[k] + .07, b = yy[k + 1] - .07; m.lattice('x', -.3, a, F + .06, b, E - .35, 5, { back: warm('#6b5344'), late: .1 * (k % 4), rows: 3, soft: .6, pen: 3 }); m.rect('x', -.3, a, E - .3, b, E - .08, PL, { w: 2 }); } for (let k = 0; k + 1 < xx.length; k++) m.lattice('y', Y1 - .3, xx[k] + .07, F + .06, xx[k + 1] - .07, E - .35, 5, { back: warm('#6b5344'), late: .3, rows: 3, soft: .5, pen: 3 });
      m.columns(yy.map(y => [X - .1, y]), .06, F, E, DK, { cap: 0 });
      // the stage: a floor over the valley, a white-capped rail, and below it the posts, tied by beams at every height
      const S = 2.5; m.isoBox(X, Y0 + .4, F - .22, S, Y1 - .4, F, { top: '#b79f86', left: DK, right: DK }); for (const x of row(X, S, 10).slice(1, -1)) m.path([[x, Y0 + .4, F], [x, Y1 - .4, F]], 3); m.rail([[X, Y1 - .45, F], [S - .05, Y1 - .45, F], [S - .05, Y0 + .45, F]], .4, { gap: .5, mid: true });
      const P = row(Y0 + .62, Y1 - .62, 8), Q = row(X + .35, S - .12, 4), T = .13; for (const x of Q) for (const y of P) if (x === Q[3] || y === P[7]) m.isoBox(x - T / 2, y - T / 2, 0, x + T / 2, y + T / 2, F - .22, '#a08b7a', { w: 2 });
      m.rect('x', X, Y0 + .3, 0, Y1 - .3, F - .24, '#4b3f39'); for (const z of row(.5, F - .62, 4)) { m.isoBox(S - .12 - .04, P[0] - .3, z, S - .12 + .1, P[7] + .3, z + .12, WD, { w: 2, cast: false }); m.isoBox(X, P[7] - .04, z + .13, S + .16, P[7] + .1, z + .25, WD, { w: 2, cast: false }); }
      m.hipRoof(-4, Y0 - .05, X + .1, Y1 + .1, E, 2.2, 'y', BARK, { over: .4, hip: .8, sag: .42, curl: .2, gap: .42, wall: DK, cap: .2, horn: .1, eave: .16, rim: '#574b42' });
      for (const y of [Y0 + .3, Y1 - .85]) { m.columns([[S - .5, y + .05], [S - .5, y + .5]], .05, F, E - .15, DK, { cap: 0 }); m.hipRoof(X, y - .05, S - .45, y + .6, E - .15, .62, 'x', BARK, { over: .24, hip: .35, sag: .4, curl: .08, gap: 0, wall: PL, cap: .08, eave: .1, rim: '#574b42' }); }
      for (const y of [-5.6, -4, -2.4]) { m.glow([S, y, F + .3], .8, .7); m.pool(S + .55, y, 1.1, .55); } for (const y of [-5.3, -3.2, -1.3]) m.glow([S - .1, y, 1.3], 1.3, .34, { core: false });
      // the pagoda: three red storeys, a tall spire
      const px = -2.7, py = 1.15; m.isoBox(px - 1.05, py - 1.05, Z, px + 1.05, py + 1.05, Z + .22, ST); const ev = [1.4, 2.72, 3.98]; for (let k = 0; k < 3; k++) { const r = .78 - k * .09, z = Z + (k ? ev[k - 1] + .2 : .22), e = Z + ev[k]; m.isoBox(px - r, py - r, z - (k ? .3 : 0), px + r, py + r, e, V); for (const [s, c, h] of [['y', py + r, px], ['x', px + r, py]]) { m.rect(s, c, h - .22, z + .06, h + .22, e - .34, warm('#9c3a28'), { w: 2 }); for (const q of [-1, 1]) m.rect(s, c, h + q * r * .66 - .15, z + .12, h + q * r * .66 + .15, e - .4, k ? PL : '#3d7a5c', { w: 2 }); m.rect(s, c, h - r, e - .24, h + r, e - .1, PL, { w: 2 }); const w = r + .13; if (k) m.isoBox(...(s === 'y' ? [px - w, py + w - .04, z + .1, px + w, py + w, z + .16] : [px + w - .04, py - w, z + .1, px + w, py + w, z + .16]), V, { w: 2, cast: false }); }
        m.hipRoof(px - r, py - r, px + r, py + r, e, k < 2 ? .12 : .95, 'x', '#7d7a78', { over: .33, hip: 1, sag: .4, curl: .17, gap: .2, eave: .1, rim: V, ...(k < 2 ? { top: .42, deck: '#7d7a78' } : { cap: 0 }) }); }
      const T1 = Z + 4.95; m.cyl(px, py, .045, T1, T1 + 1.35, '#5f6a66', { n: 8, w: 2, cast: false }); for (let k = 0; k < 7; k++) m.cyl(px, py, .13 - k * .009, T1 + .2 + k * .12, T1 + .26 + k * .12, '#5f6a66', { n: 12, w: 2, cast: false }); m.ball(px, py, T1 + 1.38, .06, GD, { w: 2 }); m.glow([px + .8, py + .8, Z + .9], 1.1, .5, { core: false });
      // the West Gate: red posts, open in the middle, a rail, bands of colour under a bark roof
      const gx = -2.5, gy = 3.35, W = 1.32, D = .75, G = Z + .3, GE = G + 1.35; m.isoBox(gx - W - .3, gy - D - .3, Z, gx + W + .3, gy + D + .3, G, ST, { w: 2 }); m.isoBox(gx - W, gy - D, G, gx + W, gy - D + .1, GE, '#8f3a28'); m.rect('y', gy - D + .1, gx - .42, G, gx + .42, GE - .3, warm('#b98a5e'), { w: 2 }); for (const s of [-1, 1]) m.isoBox(gx + s * (W - .42) - .36, gy - D + .1, G, gx + s * (W - .42) + .36, gy + .1, GE, V, { w: 2 });
      m.columns([-W, -.5, .5, W].flatMap(x => [[gx + x, gy + D - .05]]).concat([[gx + W, gy - .1]]), .07, G, GE, V, { cap: 0 }); m.isoBox(gx - W - .1, gy + D - .14, GE - .34, gx + W + .1, gy + D + .04, GE - .1, '#4f8a78', { w: 2 }); for (const x of row(gx - W + .1, gx + W - .1, 9)) m.rect('y', gy + D + .04, x - .05, GE - .3, x + .05, GE - .14, GD, { w: 3 }); m.isoBox(gx + W - .04, gy - D, GE - .34, gx + W + .1, gy + D, GE - .1, '#4f8a78', { w: 2 });
      for (const [a, b] of [[-W - .22, -.45], [.45, W + .22]]) m.rail([[gx + a, gy + D + .22, G], [gx + b, gy + D + .22, G]], .3, { gap: .22, mid: true }); m.hipRoof(gx - W, gy - D, gx + W, gy + D, GE, 1.15, 'x', BARK, { over: .48, hip: .55, sag: .45, curl: .26, gap: .4, wall: V, cap: .14, horn: .1, eave: .14, rim: V }); m.glow([gx, gy + .9, G + .8], 1.6, .9); m.glow([gx - 1, gy + .9, G + .5], .9, .5, { core: false }); m.glow([gx + 1, gy + .9, G + .5], .9, .5, { core: false });
      // the steps with their stone cheeks, hedges and lanterns on the terrace
      m.steps('y', 4.7, gx - .62, gx + .62, 0, 11, Z / 11, 1.95, '#cfc8ba'); for (const s of [-1, 1]) m.extrude('x', [[4.7, 0], [6.7, 0], [6.7, .16], [4.7, Z + .14]], gx + s * .72 - .09, gx + s * .72 + .09, ST); for (const [a, b] of [[-5.3, gx - .85], [gx + .85, X]]) { m.hedge(a + .1, 4.28, b - .1, 4.55, Z, .3, { mat: '#8fae5f' }); m.rail([[a, 4.62, Z], [b, 4.62, Z]], .34, { gap: .2 }); }
      m.stoneLantern(gx - 1.35, 5.2, 0, 1.15); m.stoneLantern(gx + 1.25, 5.15, 0, 1.15);
      // the dragon: a dark coil of bronze on a pale stone
      const dx = -.5, dy = 5.6; m.isoBox(dx - .42, dy - .36, 0, dx + .42, dy + .36, .42, '#cdc8bd', { w: 1 }); m.loft(dx, dy, Iso.ring(0, 0, .2, 12), [[.42, 1.2, 0, 0], [.7, .9, .08, 0], [.98, 1, -.08, .03], [1.26, .78, .06, 0], [1.5, .66, -.02, .06], [1.66, .9, .02, .12], [1.8, .3, .02, .16]], '#56615e', { smooth: true, w: 1, rings: [1, 2, 3, 4] }); for (const k of [-1, 1]) m.beam([dx + k * .06, dy + .1, 1.76], [dx + k * .2, dy, 2.02], .05, '#56615e'); m.rail([[dx - .75, dy + .7, 0], [dx + .75, dy + .7, 0], [dx + .75, dy - .5, 0]], .34, { gap: .3, mid: true });
      // May: young green maples in the valley, darker trees on the mountain
      const MG = ['#9dba68', '#88a85c', '#a9c26f', '#6f8f5c']; for (const [x, y, z, h, r, k] of [[1.45, .55, 0, 2, .85, 0], [2.1, 1.9, 0, 1.9, .85, 2], [1.3, 3.1, 0, 2.2, .9, 1], [2, 4.4, 0, 1.6, .7, 0], [4.5, -5.4, 0, 1.7, .55, 1], [4.55, 2.9, 0, 1.6, .5, 2], [1.6, -5.75, 0, 1.7, .55, 3], [-4.6, .3, Z, 2.4, .6, 3], [-4.6, 2.4, Z, 1.9, .5, 1], [-.35, 1.3, Z, 1.5, .5, 2]]) m.tree(x, y, z, h, r, { mat: MG[k] });
      for (const [x, y, h, r, k] of [[-4.7, -6.6, 3.4, .7, 3], [-4.75, -4.4, 3, .6, 1], [-4.75, -2.2, 2.8, .6, 3]]) m.tree(x, y, Z, h, r, { mat: MG[k] }); for (const [x, y, r] of [[1.2, 5.6, .32], [2.4, -5.3, .3], [2.5, 3.4, .3]]) m.bush(x, y, r * .6, r, r * .7, { mat: MG[3] });
      m.walker([[-2.7, 7.1], [-2.7, 6.7], [-2.7, 4.7, Z], [-2.6, 4.2, Z]], { s: .56, coat: '#3f4650', umbrella: '#e0408f', secs: 20 }); m.walker([[-2.2, 4.5, Z], [-2.2, 6.7], [.8, 7], [4.4, 6.9]], { s: .56, coat: '#caa15a', umbrella: '#e8e4da', secs: 26, from: .4 }); m.walker([[3.5, -5.8], [3.5, 5.6]], { s: .56, coat: '#5f7a8c', umbrella: '#c9d2d6', secs: 24 }); m.walker([[3.8, 6], [3.8, -5.6]], { s: .56, coat: '#b8735c', secs: 28, from: .5 }); m.walker([[2.2, -1.3, F], [2.2, -4.7, F]], { s: .5, coat: '#e6e0d3', secs: 16 }); m.walker([[1.6, -4.6, F], [1.6, -1.4, F]], { s: .5, coat: '#7a8b6a', secs: 19, from: .3 });
      m.birds(1, -4, 8.2, 4);
    },
  },

  /* Ryozen Kannon: a white Kannon of concrete, about 24 m tall, sitting behind a low hall with three small gables and a
     dome at each end. In front of it a gravel court, a pond, and the long wall and gate with green copper roofs, over
     which it looks from the street. */
  ryozen: {
    seed: 73,
    build(m) {
      const W = { t: '#f3eee1', l: '#e9e2d2', r: '#cfc6b4', nt: '#566173', nl: '#4a5567', nr: '#374152' }, CU = '#7fb39c', CO = '#c9c5b9', HL = '#e6cda6', VM = '#c2573f', WD = '#6d5547', C = -.4;
      m.slab(-5.6, -5, 5, 5.4); m.lot([-5.6, -5, 5, 5.4], '#d9d2c3', { w: 0 }); m.lot([-5.6, 4.1, 5, 5.4], 'road', { w: 2 }); m.lot([C - .75, -.2, C + .75, 3.1], 'paving', { w: 2 }); m.grid(C - .75, -.2, C + .75, 3.1, 0, .5);
      // the wooded hill behind
      const G = ['#7d9a62', '#6f8f5c', '#8fae68']; for (const [x, y, h, r, k] of [[-5, -4.4, 3.8, .85, 0], [-3.7, -4.6, 4.7, .95, 1], [-2.3, -4.7, 5.2, .9, 2], [-1, -4.75, 5.4, .95, 0], [.6, -4.75, 5.3, .95, 1], [2, -4.7, 5, .95, 2], [3.3, -4.5, 4.4, .95, 1], [4.4, -4, 3.7, .8, 0], [-5.1, -2.9, 3, .7, 2], [4.45, -2.4, 2.9, .65, 2], [-5.1, -1.4, 2.3, .6, 1]]) m.tree(x, y, 0, h, r, { mat: G[k] });
      // the hall: a wide podium with steps, three gables over the doors, a tower with a dome at each end
      const B = -4, F = -1.7, H = 1.85; m.isoBox(C - 3.5, B, 0, C + 3.5, F + .45, .3, CO, { w: 2 }); m.steps('y', F + .45, C - 2.2, C + 2.2, 0, 3, .1, .7, CO); m.isoBox(C - 2.3, B, .3, C + 2.3, F, H, HL); m.parapet(C - 2.3, B, C + 2.3, F, H, .16, .12, HL, { w: 2 });
      for (const x of [-1.45, 0, 1.45]) { m.rect('y', F, C + x - .5, .3, C + x + .5, 1.22, warm('#8a5a40'), { w: 1 }); m.light('y', F, [[C + x - .5, .3], [C + x + .5, .3], [C + x + .5, 1.22], [C + x - .5, 1.22]], .1, { soft: .75 }); m.rect('y', F, C + x - .16, .45, C + x + .16, 1.1, warm('#d9ab4a'), { w: 2 }); for (const s of [-1, 1]) m.isoBox(C + x + s * .56 - .06, F, .3, C + x + s * .56 + .06, F + .08, 1.3, VM, { w: 2 }); m.extrude('y', [[C + x - .74, 1.3], [C + x + .74, 1.3], [C + x + .74, 1.4], [C + x, 1.78], [C + x - .74, 1.4]], F, F + .22, HL); m.patch('y', F + .23, Iso.ring(C + x, 1.52, .09, 10), '#d9ab4a'); }
      for (const s of [-1, 1]) { const x = C + s * 2.95; m.isoBox(x - .72, B + .4, .3, x + .72, F + .15, H + .15, HL); m.isoBox(x - .76, B + .36, H + .08, x + .76, F + .19, H + .2, HL, { w: 2 }); m.dome(x, F - .55, .55, H + .2, .42, '#b9b3a6'); m.rect('y', F + .15, x - .25, .3, x + .25, 1.2, VM, { w: 2 }); m.windowBand('y', F + .15, x - .17, .38, x + .17, 1.1, { n: 2, late: .2 }); } m.windowBand('x', C + 3.67, -3.1, .75, -2.1, 1.35, { n: 3, late: .4 });
      // Kannon: crossed legs wrapped in the robe, sleeves that fall into the lap, the bust, the face under a long hood. It is turned a little to us
      const y = -3.15, A = .42, at = (a, b, z) => [C + a * Math.cos(A) + b * Math.sin(A), y - a * Math.sin(A) + b * Math.cos(A), z], O = (a, b, n = 28) => Iso.ring(0, 0, a, n, b).map(p => at(...p)).map(p => [p[0] - C, p[1] - y]), body = (a, b, P, lv, mat = W, o = {}) => { const q = at(a, b); m.loft(q[0], q[1], P, lv.map(([z, k, da = 0, db = 0]) => { const e = at(da, db); return [z, k, e[0] - C, e[1] - y]; }), mat, { smooth: true, w: 1, ...o }); };
      body(0, .1, O(2.1, 1.12, 36), [[1.5, .92], [1.75, 1], [2.05, 1], [2.36, .86], [2.6, .6]]); body(0, -.1, O(1, .7), [[2.3, 1.14], [2.8, 1], [3.6, .96], [4.15, 1.02], [4.45, .92], [4.72, .62], [4.86, .4]]); for (const s of [-1, 1]) body(s * 1.02, .22, O(.52, .56, 20), [[2.3, 1.05], [2.6, 1.08], [3.2, .92, -s * .02, -.08], [3.8, .72, -s * .06, -.2], [4.2, .48, -s * .12, -.28]], W, { w: 2 }); body(0, .82, O(.5, .3, 20), [[2.4, .9], [2.62, 1], [2.86, .7]], W, { w: 2 });
      body(0, -.14, O(.6, .56), [[4.45, 1.35], [4.8, 1.12], [5.3, 1.04], [5.9, 1], [6.4, .98], [6.75, .86], [6.98, .56], [7.06, .2]]); const FC = { t: '#fbf8f0', l: '#f6f1e5', r: '#e2dac9', nt: '#5e697b', nl: '#525d6f', nr: '#3d4758' }; body(0, .1, O(.45, .46), [[4.72, .62], [4.86, .62], [4.98, .8], [5.2, .97], [5.55, 1.03], [5.95, .99], [6.12, .94]], FC, { w: 2 }); body(0, .12, O(.47, .47), [[6.02, 1], [6.3, .98], [6.52, .8], [6.62, .5]], W, { w: 2 });
      // its face, crown and necklace, and the folds of the robe: ink on the stone
      const f = (a, z, k = .02) => at(a, .1 + .47 * Math.sqrt(Math.max(0, 1 - (a / .47) ** 2)) + k, z), L = (w, ...P) => m.path(P, w); for (const s of [-1, 1]) { L(1, f(s * .08, 5.56), f(s * .18, 5.53), f(s * .29, 5.57)); L(2, f(s * .06, 5.7), f(s * .18, 5.75), f(s * .31, 5.69)); } L(2, f(.03, 5.66), f(.06, 5.36), f(-.04, 5.34)); L(1, f(-.1, 5.18), f(0, 5.16), f(.1, 5.18));
      for (const z of [6.1, 6.3]) L(2, ...row(-.38, .38, 7).map(a => f(a, z, .06))); for (const a of row(-.3, .3, 5)) L(2, f(a, 6.11, .06), f(a * .9, 6.3, .06)); m.ball(...f(0, 6.44, .02), .05, '#d9ab4a', { w: 2 }); L(2, ...row(-1, 1, 9).map(t => at(t * .62, .42 + .18 * (1 - t * t), 4.5 - .5 * (1 - t * t)))); L(2, at(0, .64, 4), at(0, .66, 3.7));
      const g = (a, z, r, q) => at(r * Math.sin(a), q * Math.cos(a), z); for (const z of [3.7, 3.3, 2.95]) L(2, ...row(-.6, .6, 7).map(a => g(a, z - .3 * Math.cos(a) + .1, 1, .68))); for (const [r, q, z] of [[1.95, 1.13, 2.34], [2.12, 1.24, 2], [2.12, 1.24, 1.72]]) L(2, ...row(-1.5, 1.5, 17).map(a => g(a, z - .1 * Math.cos(a * 3), r, q)));
      m.glow([C, y + 1.4, 3.4], 2.6, .24, { core: false });
      // the pond in the court with a fountain, an incense burner under its small roof, lanterns on both sides
      const pond = [[C + 1.3, .4], [C + 3.6, .4], [C + 3.6, 2.1], [C + 1.3, 2.1]]; m.lot(pond, 'water', { w: 1 }); m.ripples(C + 1.4, .5, C + 3.5, 2, 0, 7); m.cyl(C + 2.45, 1.25, .22, 0, .3, CO, { n: 14, w: 2 }); m.steam(C + 2.45, 1.25, .34, .7);
      m.cyl(C, .55, .22, 0, .42, '#6f7a72', { n: 14, w: 2 }); m.columns([[C - .34, .3], [C + .34, .3], [C - .34, .85], [C + .34, .85]], .035, 0, .95, VM, { cap: 0 }); m.hipRoof(C - .34, .3, C + .34, .85, .95, .32, 'x', CU, { over: .16, hip: 1, sag: .3, curl: .06, gap: 0, cap: 0, eave: .05 }); m.steam(C, .55, 1.4, 1);
      for (const s of [-1.35, 1.05]) for (const k of [.1, 1.3, 2.5]) { if (s > 0 && k > .2 && k < 2.3) continue; m.isoBox(C + s - .06, k - .06, 0, C + s + .06, k + .06, .5, CO, { w: 2 }); m.isoBox(C + s - .13, k - .13, .5, C + s + .13, k + .13, .8, warm('#f3e6c8'), { w: 2 }); m.hipRoof(C + s - .13, k - .13, C + s + .13, k + .13, .8, .18, 'x', CU, { over: .1, hip: 1, gap: 0, cap: 0, eave: .04 }); m.glow([C + s, k + .13, .66], .6, .8); }
      for (const [x, k, r] of [[-4.6, .6, .4], [-3.9, 1.9, .36], [-2.6, 1.2, .3], [4.2, 1.1, .4], [4.2, 2.2, .3]]) m.bush(x, k, r * .6, r, r * .7, { mat: G[2] }); m.tree(-4.8, 2, 0, 1.7, .55, { mat: G[2] });
      // the wall along the street under its copper roof, and the gate
      const Y = 3.35, D = .5; for (const [a, b] of [[-5.5, C - 1.25], [C + 1.25, 4.9]]) { m.isoBox(a, Y - D / 2, 0, b, Y + D / 2, 1.2, CO); for (const x of row(a, b, Math.round((b - a) / 1.15) + 1).slice(1, -1)) m.isoBox(x - .06, Y + D / 2, 0, x + .06, Y + D / 2 + .05, 1.08, CO, { w: 2, cast: false }); for (const z of [.36, .7]) m.draw('y', Y + D / 2, [[a, z], [b, z]], 3); m.tileRoof(a, Y - D / 2, b, Y + D / 2, 1.2, .34, 'x', CU, { over: .18, gap: .3, wall: CO }); }
      m.isoBox(C - 1.25, Y - .45, 0, C - .72, Y + .45, 1.6, CO); m.isoBox(C + .72, Y - .45, 0, C + 1.25, Y + .45, 1.6, CO); m.isoBox(C - .72, Y - .45, 1.32, C + .72, Y + .45, 1.6, WD, { w: 2 }); m.columns([-.68, .68, -1.2, 1.2].map(x => [C + x, Y + .56]), .07, 0, 1.45, VM, { cap: 0 }); m.tileRoof(C - 1.25, Y - .45, C + 1.25, Y + .62, 1.6, .62, 'x', CU, { over: .34, gap: .26, wall: CO }); m.isoBox(C - .46, Y + .6, 1.3, C + .46, Y + .66, 1.52, '#efe6d2', { w: 2, cast: false }); m.pool(C, Y + .5, 1.1, .7); for (const s of [-1, 1]) m.lamp('y', Y + .45, C + s * .98, .98, { r: .8 });
      m.isoBox(2.6, Y + .62, .5, 3.9, Y + .67, 1.02, '#f2eee4', { w: 2 }); for (const x of [2.75, 3.75]) m.beam([x, Y + .64, 0], [x, Y + .64, .5], .05, 'steel'); m.patch('y', Y + .67, [[3.45, .66], [3.45, .74], [3.05, .74], [3.05, .82], [2.8, .7], [3.05, .58], [3.05, .66]], '#c8372d');
      m.walker([[C - .1, 5], [C - .1, 3], [C - .3, -.4]], { s: .56, coat: '#5f7a8c', umbrella: '#e6e2d8', secs: 22 }); m.walker([[C + .4, .1], [C + .4, 3], [C + .5, 4.8], [4.4, 4.9]], { s: .56, coat: '#caa15a', secs: 26, from: .5 }); m.walker([[-5.2, 4.6], [4.6, 4.6]], { s: .56, coat: '#b8735c', umbrella: '#d98a9c', secs: 28, from: .2 }); m.birds(0, -2, 8.3, 4);
    },
  },

  /* Kodai-ji: the founder's hall (Kaisan-do) among its ponds. On the left a roofed walk stands over the pond, with a small
     cusped gable for looking at the moon; behind the hall the Reclining Dragon Corridor climbs the hill to the mausoleum.
     In front the lawn with its round mounds and stones, along a path of dark gravel edged with bamboo. */
  kodaiji: {
    seed: 74,
    build(m) {
      const TL = '#787e85', DK = '#54463d', WD = '#7d6552', PL = '#f0ebdf', ST = '#c6c0b3', BARK = '#75685c', k2 = ['#8fae68', '#7d9a62', '#a3bb6c'], MOSS = { t: '#b7c77c', l: '#a3b56a', r: '#86984f', nt: '#3f5a48', nl: '#34493e', nr: '#283a33' };
      m.slab(-5.6, -5.4, 5.3, 5.5); m.lot([-5.6, -5.4, 5.3, 5.5], MOSS, { w: 0 }); m.lot([[-5.6, 4.1], [-1.4, 4.1], [1.4, 4.6], [5.3, 4.6], [5.3, 5.5], [-5.6, 5.5]], '#8e8c88', { w: 2 });
      m.beam([-5.6, 4.1, .05], [-1.4, 4.1, .05], .09, '#c9b765'); m.beam([-1.4, 4.1, .05], [1.4, 4.6, .05], .09, '#c9b765'); m.beam([1.4, 4.6, .05], [5.3, 4.6, .05], .09, '#c9b765'); const post = [[-5.2, 3.85], [-3.6, 3.85], [-2, 3.85], [-.6, 4.05], [.9, 4.3], [2.6, 4.38], [4.6, 4.38]]; post.forEach(([x, y]) => m.isoBox(x - .05, y - .05, 0, x + .05, y + .05, .46, '#3c3835', { w: 2 })); post.slice(1).forEach((p, i) => { const q = post[i]; m.path([[q[0], q[1], .4], [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, .28], [p[0], p[1], .4]], 3); });
      // the hill, and the mausoleum at its top
      m.prism([[2.7, -5.4], [5.3, -5.4], [5.3, -2.5], [4.2, -2.6], [2.9, -3.3]], 0, 2.2, MOSS, { w: 2 }); m.prism([[1.4, -5.4], [2.8, -5.4], [3, -3.1], [2, -3.2], [1.5, -3.9]], 0, 1.2, MOSS, { w: 2 });
      const T = [4.1, -4.1], R = .82; m.isoBox(T[0] - R - .15, T[1] - R - .15, 2.2, T[0] + R + .15, T[1] + R + .15, 2.42, ST, { w: 2 }); m.isoBox(T[0] - R, T[1] - R, 2.42, T[0] + R, T[1] + R, 3.45, DK); for (const [s, c, h] of [['y', T[1] + R, T[0]], ['x', T[0] + R, T[1]]]) { m.lattice(s, c, h - .3, 2.5, h + .3, 3.3, 4, { back: warm('#7d5a44'), rows: 3, late: .3, pen: 3 }); for (const q of [-.56, .56]) m.rect(s, c, h + q - .16, 2.75, h + q + .16, 3.25, PL, { w: 2 }); } m.hipRoof(T[0] - R, T[1] - R, T[0] + R, T[1] + R, 3.45, 1.15, 'x', BARK, { over: .42, hip: 1, sag: .42, curl: .16, gap: .34, cap: 0, eave: .12 }); m.isoBox(T[0] - .13, T[1] - .13, 4.58, T[0] + .13, T[1] + .13, 4.7, '#6b6f72', { w: 2 }); m.ball(T[0], T[1], 4.8, .1, '#6b6f72', { w: 2 });
      for (const [x, y, z, r] of [[5, -2.7, 1.7, .4], [4.4, -2.55, 1.2, .42], [3.6, -2.9, 1.5, .34], [5.1, -2.4, .4, .45], [4.3, -2.3, .3, .4], [5.25, -3.6, 1.6, .4], [5.3, -4.5, 1, .45], [5.3, -3.2, .6, .4], [1.7, -3.5, .7, .34], [2.4, -3.1, .4, .32]]) m.bush(x, y, z, r, r * .72, { mat: k2[Math.round(x * 7 + r * 90) % 3], near: .5 });
      // the corridor that climbs to it, its roof like the back of a dragon
      m.gallery([1.4, -2.2, .4], [3.2, -2.75, 1.45], TL, { w: .72, h: .95, r: .34, post: DK, floor: WD, rail: .3, gap: .55, over: .2 }); m.gallery([3.1, -2.75, 1.45], [4.1, -3.05, 2.35], TL, { w: .72, h: .95, r: .34, post: DK, floor: WD, rail: .3, gap: .5, over: .2 });
      // the pond on the left, its banks of stone
      const pond = [[-5.6, -2.6], [-3.6, -2.8], [-2.9, -1.2], [-2.6, .4], [-1.6, 1.5], [-1.9, 2.6], [-3.2, 3.1], [-4.6, 2.7], [-5.6, 2.9]]; m.lot(pond, 'water', { w: 1 }); m.ripples(-5.3, -2, -3.1, 2.4, 0, 9); for (const [x, y, r] of [[-3.5, -2.8, .3], [-2.85, -1, .26], [-1.55, 1.6, .3], [-1.95, 2.7, .26], [-3.3, 3.15, .3], [-4.7, 2.8, .24], [-2.5, 2.95, .2], [-5.2, 2.95, .26], [-3.9, 1.7, .26]]) m.rock(x, y, 0, r, r * 1.05, '#a9a398');
      // the walk over it, and the little house for the moon in the middle, under its cusped gable
      const WO = { w: .85, h: 1.15, r: .36, post: DK, floor: WD, rail: .34, gap: .62, over: .24 }; m.gallery([-5.5, .5, .5], [-4.35, .5, .5], TL, WO); m.gallery([-3.15, .5, .5], [-1.9, .5, .5], TL, WO); m.isoBox(-4.4, -.1, .36, -3.1, 1.25, .5, WD, { w: 2 }); for (const x of [-4.32, -3.18]) for (const y of [0, 1.17]) m.isoBox(x - .05, y - .05, 0, x + .05, y + .05, 1.9, DK, { w: 2 }); m.rail([[-4.32, 1.2, .5], [-3.18, 1.2, .5]], .32, { gap: .3, mid: true }); m.isoBox(-4.4, -.1, 1.8, -3.1, 1.25, 1.92, DK, { w: 2 }); m.karahafu(-.3, 1.48, -3.75, 1.74, 1.98, .42, TL, { wall: DK, t: .12, rim: '#5f646a', gold: '#d3a94c', gap: .24 });
      // the founder's hall: white walls, a dark door and bell-shaped windows, a grey roof with a gable over its hips
      const X0 = -1.95, X1 = 1.35, F = .55, B = -2.6, Z = .4, H = 2.05; m.isoBox(X0 - .35, B - .3, 0, X1 + .35, F + .4, Z, ST); for (const x of row(X0 - .2, X1 + .2, 8)) m.draw('y', F + .4, [[x, 0], [x, Z]], 3); m.steps('y', F + .4, -.75, .15, 0, 2, .2, .45, ST); m.isoBox(X0, B, Z, X1, F, H, PL);
      const bell = (s, c, h) => { const P = [[-.2, 0], [.2, 0], [.19, .3], [.15, .46], [.07, .56], [0, .64], [-.07, .56], [-.15, .46], [-.19, .3]].map(([a, b]) => [h + a, Z + .55 + b]); m.patch(s, c, P, warm('#8a6a4e'), { w: 1 }); m.light(s, c, [[h - .17, Z + .57], [h + .17, Z + .57], [h + .12, Z + 1.03], [h - .12, Z + 1.03]], .2, { soft: .85 }); for (const q of [-.07, .07]) m.draw(s, c, [[h + q, Z + .56], [h + q, Z + 1.07]], 2); };
      for (const [s, c, a, b, n] of [['y', F, X0, X1, 4], ['x', X1, B, F, 4]]) { for (const h of row(a, b, n)) m.isoBox(...(s === 'y' ? [h - .06, c, Z, h + .06, c + .05, H] : [c, h - .06, Z, c + .05, h + .06, H]), DK, { w: 2, cast: false }); for (const z of [Z + .3, H - .2]) m.isoBox(...(s === 'y' ? [a, c, z, b, c + .06, z + .09] : [c, a, z, c + .06, b, z + .09]), DK, { w: 2, cast: false }); const q = row(a, b, n); q.slice(1).forEach((h, i) => { const k = (h + q[i]) / 2; if (s === 'y' && i === 1) { m.rect('y', c, k - .36, Z, k + .36, Z + 1.3, warm('#6d5240'), { w: 1 }); m.light('y', c, [[k - .34, Z + .02], [k + .34, Z + .02], [k + .34, Z + 1.28], [k - .34, Z + 1.28]], .1, { soft: .6 }); m.rect('y', c, k - .3, Z, k - .04, Z + 1.24, DK, { w: 2 }); } else bell(s, c, k); }); }
      m.hipRoof(X0, B, X1, F, H, 1.65, 'x', TL, { over: .55, hip: .5, sag: .45, curl: .24, gap: .22, wall: PL, cap: .2, horn: .14, eave: .13, set: .14 }); m.pool(-.3, 1.5, 1.3, .5);
      // the lawn: two mounds, stones that stand and lie, the red pine
      m.loft(2.6, 1.9, Iso.ring(0, 0, 1.9, 30, 1.35), [[0, 1], [.22, .9], [.46, .66], [.6, .36], [.67, 0]], MOSS, { smooth: true, w: 2 }); m.loft(-.6, 2.75, Iso.ring(0, 0, .95, 24, .62), [[0, 1], [.16, .82], [.28, .44], [.33, 0]], MOSS, { smooth: true, w: 2 });
      for (const [x, y, z, r, h] of [[.9, 3.1, 0, .22, .5], [2, 3.55, 0, .3, .24], [3.3, 3.5, 0, .26, .3], [4.5, 2.4, 0, .22, .62], [1.5, 1.7, .4, .18, .24], [4.6, 3.6, 0, .24, .2]]) m.rock(x, y, z, r, h, '#a9a59d'); m.beam([-1.2, 2.2, 0], [-1.25, 2.15, .8], .16, '#8a857c', { w: 1 });
      cloudPine(m, 2.7, 1.5, .6, 2.3, { bark: '#a5654a', mat: '#86a866' }); cloudPine(m, -2.3, 3.4, 0, 1.3, { mat: '#6f9160', lean: -1 }); m.tree(4.6, .2, 0, 1.9, .65, { mat: '#b9c86e' }); m.tree(3.2, -.6, 0, 1.6, .55, { mat: '#93b45f' });
      for (const [x, y, z, h, r, k] of [[-5, -4.8, 0, 3.3, .8, 0], [-3.4, -4.9, 0, 3.6, .85, 1], [-1.8, -4.8, 0, 3.4, .85, 0], [-.2, -4.9, 0, 3.7, .85, 1], [1.8, -5, 1.2, 2.8, .75, 0], [3, -5.1, 2.2, 1.9, .55, 1], [5, -5, 2.2, 1.7, .45, 1], [-5, -3.4, 0, 2.6, .65, 1]]) m.tree(x, y, z, h, r, { mat: ['#7d9a62', '#6f8f5c'][k] }); for (const [x, y, r] of [[4.9, -1.2, .34], [2.1, -1.5, .3], [-2.7, -2.6, .34]]) m.bush(x, y, r * .6, r, r * .7);
      // small lamps in the garden after dark
      for (const [x, y, z] of [[1.4, 2.9, .1], [4.1, 3, .1], [-1.9, 3.1, .1], [3.6, .9, .5]]) { m.isoBox(x - .06, y - .06, 0, x + .06, y + .06, z + .1, '#3c3835', { w: 2, cast: false }); m.glow([x, y, z + .14], .7, .7); } for (const x of [-4.9, -3.75, -2.5]) m.glow([x, .95, 1.4], .75, .6);
      m.walker([[-5.2, 4.8], [-1.2, 4.8], [1.2, 5.1], [5, 5.1]], { s: .6, coat: '#5f7a8c', umbrella: '#e6e2d8', secs: 26 }); m.walker([[4.8, 5], [1.4, 5], [-1, 4.6], [-5, 4.5]], { s: .6, coat: '#caa15a', secs: 30, from: .4, umbrella: '#d98a9c' }); m.walker([[-5.3, .6, .5], [-2, .6, .5]], { s: .6, coat: '#b8735c', secs: 14, from: .2 }); m.birds(1, -3, 6.4, 3);
    },
  },

  /* Yasaka Shrine in Gion on a rainy day: the dance stage (Maidono), open on all four sides, with three rows of white paper
     lanterns under its eaves, each with the name of a teahouse or a restaurant; behind it the great bark roof of the main hall. */
  yasaka: {
    seed: 75,
    build(m) {
      const V = '#c9533a', BARK = '#75685c', DK = '#4f423a', WD = '#6b574a', CU = '#7d8a80', ST = '#c6c1b6', PL = '#f0e9da', GD = '#d9ab4a', CX = .55, CY = 1.1, R = 1.75;
      m.slab(-5, -5.8, 4.8, 5.1); m.lot([-5, -5.8, 4.8, 5.1], '#d3cdc1', { w: 0 }); m.grid(-5, -1.4, 4.8, 5.1, 0, .82);
      // the main hall: red posts, white walls, green lattice, a long roof that comes down over the steps
      const X0 = -4, X1 = 3.6, B = -5.2, F = -3.05, S = .55, H = S + 1.9; m.isoBox(X0 - .35, B - .3, 0, X1 + .35, F + .85, S, ST); m.steps('y', F + .85, -1.3, 1.3, 0, 3, S / 3, .7, ST); m.isoBox(X0, B, S, X1, F, H, PL); const q = row(X0, X1, 8);
      for (let k = 0; k < 7; k++) { const a = q[k] + .1, b = q[k + 1] - .1; if (k > 1 && k < 5) { m.rect('y', F, a, S, b, S + 1.4, warm('#8a4a38'), { w: 2 }); m.light('y', F, [[a, S], [b, S], [b, S + 1.4], [a, S + 1.4]], .1, { soft: .6 }); } else m.lattice('y', F, a, S + .35, b, S + 1.35, 6, { back: '#4f8a6e', lit: false }); } for (const h of row(B, F, 3)) m.isoBox(X1, h - .07, S, X1 + .05, h + .07, H, V, { w: 2, cast: false }); m.lattice('x', X1, B + .2, S + .4, B + .95, S + 1.35, 5, { back: '#4f8a6e', lit: false }); m.lattice('x', X1, F - .95, S + .4, F - .2, S + 1.35, 5, { back: '#4f8a6e', lit: false });
      m.columns(q.map(x => [x, F + .62]), .075, S, H - .3, V, { cap: 0 }); m.isoBox(X0 - .1, F + .56, H - .46, X1 + .1, F + .7, H - .28, V, { w: 2, cast: false }); m.rail([[X0, F + .75, S], [-1.4, F + .75, S]], .32, { gap: .35, mid: true }); m.rail([[1.4, F + .75, S], [X1, F + .75, S]], .32, { gap: .35, mid: true });
      m.hipRoof(X0, B, X1, F + .5, H, 2.45, 'x', BARK, { over: .5, hip: .42, sag: .42, curl: .22, gap: .42, wall: V, cap: .22, horn: .14, eave: .17, rim: '#5f5248', set: .16 }); for (const x of row(X0 + 1.1, X1 - 1.1, 5)) m.isoBox(x - .06, (B + F + .5) / 2 - .16, H + 2.56, x + .06, (B + F + .5) / 2 + .16, H + 2.72, GD, { w: 2, cast: false });
      // the dance stage: a stone foot with a wooden fence round it, a floor with a rail, sixteen posts
      const Z = .95, E = 3.95; m.isoBox(CX - R - .55, CY - R - .55, 0, CX + R + .55, CY + R + .55, .16, ST, { w: 1 }); m.isoBox(CX - R, CY - R, .16, CX + R, CY + R, Z - .12, DK, { w: 2 }); m.isoBox(CX - R - .22, CY - R - .22, Z - .12, CX + R + .22, CY + R + .22, Z, { top: '#a38c76', left: WD, right: WD }); m.onto(CX - R, CY - R, CX + R, CY + R, Z);
      for (const s of ['y', 'x']) { const c = (s === 'y' ? CY : CX) + R + .4, h = s === 'y' ? CX : CY, a = h - R - .4, b = h + R + .4; m.isoBox(...(s === 'y' ? [a, c - .05, .16, b, c, .72] : [c - .05, a, .16, c, b, .72]), '#8c7c6c', { w: 2, cast: false }); for (const k of row(a, b, 24).slice(1, -1)) m.draw(s, c, [[k, .18], [k, .72]], 3); m.draw(s, c, [[a, .3], [b, .3]], 2); }
      const P = row(-R + .1, R - .1, 4); m.isoBox(CX - R + .1, CY - R + .1, E - .16, CX + R - .1, CY + R - .1, E, DK, { w: 0, cast: false }); m.columns(P.flatMap(a => P.map(b => [CX + a, CY + b])), .075, Z, E, WD, { cap: 0 }); for (const t of [1, -1]) { m.rail([[CX - R - .16, CY + t * (R + .16), Z], [CX + R + .16, CY + t * (R + .16), Z]], .32, { gap: .3, mid: true }); m.rail([[CX + t * (R + .16), CY - R - .16, Z], [CX + t * (R + .16), CY + R + .16, Z]], .32, { gap: .3, mid: true }); }
      m.hipRoof(CX - R, CY - R, CX + R, CY + R, E, 1.6, 'y', CU, { over: .62, hip: .5, sag: .44, curl: .28, gap: .3, wall: DK, cap: .2, horn: .16, eave: .15, set: .16, rim: '#6a766d' }); m.patch('y', CY + R - .55, Iso.ring(CX, E + .95, .12, 12), GD);
      // the lanterns: three rows on every side that we see
      for (const s of ['y', 'x']) { const c = (s === 'y' ? CY : CX) + R + .3, h = s === 'y' ? CX : CY; for (let r = 0; r < 3; r++) { const z = 3.06 - r * .47, n = 11, w = R + .32; m.beam(m.at(s, c, h - w - .12, z + .47), m.at(s, c, h + w + .12, z + .47), .06, WD, { w: 1 }); row(h - w, h + w, n).forEach((k, i) => { const p = m.at(s, c, k, z); m.chochin(...p, .135, .4, { mat: warm('#f8f4ea'), mark: true, crest: (i + r) % 3 ? null : '#c8372d', late: .04 * i + .1 * r, soft: 1 }); }); } }
      m.glow([CX - .6, CY + R + .4, 2.8], 1.7, .42, { core: false }); m.glow([CX + 1, CY + R + .4, 2.8], 1.7, .42, { core: false }); m.glow([CX + R + .4, CY - .5, 2.8], 1.8, .42, { core: false }); m.pool(CX, CY + R + 1.1, 2.4, .6); m.pool(CX + R + 1.1, CY, 2, .5);
      // the banner that points to the prayer desk, stone lanterns, the trees of Maruyama behind
      m.rect('x', CX + R + .4, CY - .9, .2, CY - .1, .68, '#f5f1e6', { w: 2 }); m.patch('x', CX + R + .4, [[CY - .3, .48], [CY - .62, .48], [CY - .62, .55], [CY - .82, .44], [CY - .62, .33], [CY - .62, .4], [CY - .3, .4]], '#c8372d'); m.rect('x', CX + R + .4, CY - 1.95, .2, CY - .95, .68, '#f5f1e6', { w: 2 }); for (const z of [.32, .42, .52]) m.draw('x', CX + R + .4, [[CY - 1.85, z], [CY - 1.05, z]], 3);
      for (const [x, y] of [[-2.6, -1], [3.9, -1.1], [-2.7, 3.6]]) m.stoneLantern(x, y, 0, 1.5); const G = ['#7d9a62', '#6f8f5c', '#8fae68']; for (const [x, y, h, r, k] of [[-4.5, -5.3, 3.4, .75, 0], [-4.5, -3.9, 3, .7, 1], [-4.4, -2, 2.6, .7, 2], [-4.4, .1, 2.8, .75, 0], [4.35, -5, 3, .65, 1], [4.3, -3.4, 2.3, .55, 2]]) m.tree(x, y, 0, h, r, { mat: G[k] }); m.bush(-4.4, 1.6, .26, .42, .3, { mat: G[2] });
      m.walker([[-1.3, 4.7], [-1.9, 3.4], [-2, .3], [-.4, -1.6]], { s: .72, coat: '#efece4', umbrella: '#f4efe0', secs: 24 }); m.walker([[-4.6, 4.2], [1, 4.4], [4.4, 4.3]], { s: .72, coat: '#3f4650', secs: 22, from: .3, umbrella: '#cdd6da' }); m.walker([[4.2, 3.9], [4.1, -.6], [2.6, -1.4], [.3, -1.7]], { s: .72, coat: '#7a4a68', umbrella: '#d9849a', secs: 24, from: .6 }); m.walker([[-3.6, 2.6], [-3.4, -1.2], [-.5, -1.5]], { s: .72, coat: '#5f7a8c', secs: 20, from: .1 });
      m.birds(-1, -2, 6.9, 3);
    },
  },

  /* Minamiza, the kabuki theatre at the corner of Shijo and Kawabata, in the Momoyama style of 1929: a great gable to the
     street with the turret on its ridge, a cusped gable over the balcony, red window frames and rails, and at the door a
     purple curtain between two red lanterns. In front, Shijo Street with its green city buses and the crossing. */
  minamiza: {
    seed: 76,
    build(m) {
      const TL = '#5f656c', W = '#cabfa9', TR = '#e9e1cf', RD = '#94322c', GD = '#d9ab4a', F = .9, B = -4.4, X0 = -2.9, X1 = 2.9, DK = '#4a423c', CR = '#ddd5c5';
      m.slab(-6, -5, 5.6, 5.8); m.lot([-6, -5, 5.6, 2.3], 'paving', { w: 0 }); m.lot([-6, 2.3, 5.6, 5.8], 'road', { w: 1 }); m.path([[-6, 4.05, 0], [3.1, 4.05, 0]], 2); for (const x of row(-5.6, 2.6, 8)) m.lot([x, 3.13, x + .6, 3.2], 'white', { w: 0 }); for (const y of row(2.5, 5.5, 9)) m.lot([3.5, y, 5.2, y + .2], 'white', { w: 0 });
      // the house: rows of red-framed windows between pale pilasters, on both sides
      m.isoBox(X0, B, 0, X1, F, 5.05, W); const win = (s, c, h, z, w = .4, t = .5) => { m.rect(s, c, h - w / 2 - .09, z - .1, h + w / 2 + .09, z + t + .1, TR, { w: 2 }); m.windowBand(s, c, h - w / 2, z, h + w / 2, z + t, { deep: .04, wall: RD, lit: .75, glass: '#e4ddcc', shine: false }); m.draw(s, c, [[h - w / 2 + .04, z + .04], [h + w / 2, z + .04], [h + w / 2, z + t], [h - w / 2 + .04, z + t]], 1, true); };
      for (const x of row(-2.35, 2.35, 7)) win('y', F, x, 1.98); for (const x of [-2.35, -1.57]) for (const k of [1, -1]) win('y', F, k * x, 2.98); m.windowBand('y', F, -.85, 2.98, .85, 3.5, { n: 6, deep: .05, wall: RD, lit: 1, glass: '#e4ddcc', shine: false }); for (const x of [-2.35, -1.57, 1.57, 2.35]) win('y', F, x, 4.1); for (const y of row(B + .45, F - .5, 7)) for (const z of [1.98, 2.98, 4.1]) win('x', X1, y, z);
      for (const x of row(X0, X1, 8)) m.rect('y', F, x - .05, 1.75, x + .05, 4.9, TR); for (const z of [2.72, 3.76]) { m.isoBox(X0 - .04, F, z, X1 + .04, F + .1, z + .1, TR, { w: 2, cast: false }); m.isoBox(X1, B, z, X1 + .1, F + .1, z + .1, TR, { w: 2, cast: false }); }
      // the balcony with its red rail, the cusped gable above it
      m.isoBox(X0 + .1, F, 2.76, X1 - .1, F + .34, 2.84, TR, { w: 2 }); const RAIL = (z, a, b, c) => { for (const k of [.12, .26]) m.beam([a, c, z + k], [b, c, z + k], .076, RD, { w: 2 }); for (const x of row(a, b, Math.round((b - a) / .36) + 1)) m.isoBox(x - .025, c - .025, z, x + .025, c + .025, z + .32, RD, { w: 2, cast: false }); }; RAIL(2.84, X0 + .12, X1 - .12, F + .3);
      m.karahafu(F, F + .72, 0, 2.84, 3.72, .52, TL, { t: .15, rim: GD, gold: GD, wall: '#e9dcc0', gap: .2 }); for (const s of [-1, 1]) m.isoBox(s * 1.24 - .06, F, 3.3, s * 1.24 + .06, F + .55, 3.42, TR, { w: 2, cast: false });
      // the great roof with its gable to the street, the turret with the crest on the ridge
      m.hipRoof(X0, B, X1, F, 5.05, 2.6, 'y', TL, { over: .6, hip: .3, sag: .36, curl: .22, gap: .24, wall: '#dcc491', cap: .24, horn: .2, eave: .16, set: .2, rim: '#4f555b' }); const gy = F - .27; m.isoBox(-.24, gy, 5.95, .24, gy + .12, 6.55, '#c23a32', { w: 2 }); m.patch('y', gy + .12, Iso.ring(0, 6.25, .15, 10), 'white', { w: 2 }); for (const s of [-1, 1]) m.patch('y', gy + .02, [[s * .5, 5.95], [s * 1.35, 5.95], [s * .5, 6.6]], GD, { w: 2 });
      m.isoBox(-.34, F - .25, 7.6, .34, F + .3, 7.68, DK, { w: 2 }); m.isoBox(-.26, F - .18, 7.68, .26, F + .22, 8.1, '#f2ede0', { w: 2 }); m.patch('y', F + .22, Iso.ring(0, 7.89, .12, 10), DK); m.tileRoof(-.26, F - .18, .26, F + .22, 8.1, .18, 'y', TL, { over: .1, gap: .2, wall: DK, cap: .04 });
      // the door: a tiled canopy, the purple curtain with the crest, glass doors full of light, posters, two red lanterns
      m.rect('y', F, X0 + .15, 0, X1 - .15, 1.1, warm('#e2b878'), { w: 1 }); m.light('y', F, [[X0 + .15, .02], [X1 - .15, .02], [X1 - .15, 1.1], [X0 + .15, 1.1]], 0, { soft: .8 }); for (const x of row(X0 + .15, X1 - .15, 13).slice(1, -1)) m.draw('y', F, [[x, 0], [x, 1.1]], 2); for (const [x, c] of [[-2.45, '#c8372d'], [-1.95, '#e9b83e'], [2.2, '#4f7f8c']]) m.rect('y', F, x - .17, .3, x + .17, .9, warm(c), { w: 2 }); m.columns(row(X0 + .2, X1 - .2, 6).map(x => [x, F + .52]), .05, 0, 1.45, RD, { cap: 0 });
      m.tileRoof(X0, F - .6, X1, F + .5, 1.55, .3, 'x', TL, { over: .2, gap: .24, cap: false }); m.noren('y', F + .58, X0 + .15, .98, X1 - .15, 1.5, 9, warm('#4b3aa0', .12), { gap: 0, wave: .06, soft: .3 }); m.patch('y', F + .6, Iso.ring(0, 1.22, .13, 10), '#f2ede0');
      for (const x of [-3.05, 3.05]) { m.beam([x, F + .85, 1.86], [x, F + .85, 1.72], .05, DK); m.isoBox(x - .26, F + .6, 1.86, x + .26, F + 1.1, 1.92, DK, { w: 2 }); m.chochin(x, F + .85, .88, .26, .86, { mat: warm('#cf3b30'), glow: 1.4, late: 0, soft: .75, ribs: 4 }); m.sign('y', F + 1.05, x, 1.32, .2, '南', { mat: '#241f1e' }); m.sign('y', F + 1.05, x, 1.02, .2, '座', { mat: '#241f1e' }); }
      m.pool(0, F + 1.1, 2.6, .7);
      // the small tower on the left with its own red rails, the pale wing on the right along the river
      m.isoBox(-4.9, -2.2, 0, X0, F - .1, 3.5, W); for (const z of [1.45, 2.5]) { for (const x of [-4.5, -3.9, -3.3]) win('y', F - .1, x, z, .32, .55); m.isoBox(-4.95, F - .1, z - .3, X0, F + .16, z - .22, TR, { w: 2, cast: false }); RAIL(z - .24, -4.92, X0 - .05, F + .12); } m.rect('y', F - .1, -4.75, 0, -3.1, .95, warm('#c99a5e'), { w: 1 }); m.light('y', F - .1, [[-4.75, .02], [-3.1, .02], [-3.1, .95], [-4.75, .95]], .1, { soft: .7 }); for (const x of [-4.2, -3.65]) m.draw('y', F - .1, [[x, 0], [x, .95]], 2); m.hipRoof(-4.9, -2.2, X0, F - .1, 3.5, .85, 'x', TL, { over: .34, hip: 1, sag: .35, curl: .14, gap: .24, cap: .12, eave: .1 });
      m.isoBox(X1, B, 0, 4.6, -.4, 4.1, CR); for (const z of [1.5, 2.45, 3.4]) { m.windowBand('y', -.4, X1 + .25, z, 4.4, z + .5, { n: 3, wall: CR, lit: .6 }); m.windowBand('x', 4.6, B + .3, z, -.7, z + .5, { n: 6, wall: CR, lit: .5 }); } m.windowBand('x', 4.6, B + .3, .2, -.7, 1, { n: 5, wall: DK, lit: .8 }); m.isoBox(X1, B, 1.15, 4.75, -.25, 1.27, DK, { w: 2 }); m.parapet(X1, B, 4.6, -.4, 4.1, .16, .1, CR, { w: 2 });
      // the street: a signal, a lamp, a red letterbox-coloured vending machine, the traffic
      m.beam([-5.6, 2, 0], [-5.6, 2, 2.9], .08, 'iron'); m.beam([-5.6, 2, 2.75], [-4.7, 2.5, 2.75], .06, 'iron'); m.isoBox(-5.1, 2.42, 2.5, -4.35, 2.56, 2.76, DK, { w: 2 }); for (const [k, c] of ['#4f9e86', '#d9ab4a', '#d8453a'].entries()) m.patch('y', 2.56, Iso.ring(-4.95 + k * .23, 2.63, .08, 10), c); m.glow([-4.49, 2.6, 2.63], .4, .9, { red: true }); m.lampPost(4.9, 1.9, 0, 2.7, { r: 1.2 }); m.isoBox(3.5, F - .35, 0, 3.95, F - .05, 1, '#c8372d', { w: 2 }); m.rect('y', F - .05, 3.55, .5, 3.9, .92, '#dbe6e8', { w: 2 }); m.light('y', F - .05, [[3.55, .5], [3.9, .5], [3.9, .92], [3.55, .92]], 0);
      for (const x of row(-5.4, 2.7, 10)) m.bollard(x, 2.15, 0, .3);
      m.vehicle('car', [[-5.4, 2.72], [4.8, 2.72]], { s: 1, mat: '#efece4', secs: 9, from: .6 }); m.vehicle('bus', [[-5, 3.6], [4.4, 3.6]], { s: 1.15, mat: '#d6e3c6', band: '#2f6b4f', secs: 13 }); m.vehicle('bus', [[4.6, 5.05], [-5, 5.05]], { s: 1.15, mat: '#efe9d8', band: '#9c3f36', secs: 15, from: .5 });
      m.walker([[4.3, 1.9], [4.3, 5.5]], { s: .58, coat: '#5f7a8c', umbrella: '#e6e2d8', secs: 13 }); m.walker([[4.7, 5.6], [4.7, 1.6], [4.8, -3.8]], { s: .58, coat: '#caa15a', secs: 24, from: .4 }); m.walker([[-5.6, 1.6], [3.4, 1.6]], { s: .58, coat: '#7a4a68', umbrella: '#d9849a', secs: 26, from: .2 }); m.birds(0, -2, 8.9, 3);
    },
  },

  /* The summer decks over the Kamogawa (Noryo-yuka), seen from the east bank: a row of wooden platforms on thin posts built
     out from the houses of Pontocho every May, with bamboo blinds between them and lamps along the rail; under them the
     river path and its grass, and the wide shallow river. */
  kamoyuka: {
    seed: 77,
    build(m) {
      const TL = '#747a81', WD = '#a57f5c', DK = '#5d4a3e', PO = '#8d6f55', BL = '#c79a5f', ST = '#bdb7aa', P = .5, D = 2.15, BK = '#453c37', GR = '#8fae5f';
      m.slab(-6.4, -4.3, 5.6, 5); m.lot([-6.4, 2.75, 5.6, 5], { t: '#93b4b6', l: '#8fb0b8', r: '#7a9aa3', nt: '#2b4659', nl: '#233749', nr: '#1b2b3a' }, { w: 0 }); m.ripples(-6, 3, 5.4, 4.9, 0, 22);
      // the bank: a path of trodden earth, grass, and a slope of set stones down to the water
      m.isoBox(-6.4, -4.3, 0, 5.6, 2, P, { top: '#d5c7a8', left: ST, right: ST }); m.onto(-6.4, -4.3, 5.6, 2, P); m.extrude('x', [[2, 0], [2.75, 0], [2, P]], -6.4, 5.6, { side: ST, end: ST }); for (const t of [.25, .5, .75]) m.path([[-6.4, 2 + .75 * t, P * (1 - t)], [5.6, 2 + .75 * t, P * (1 - t)]], 3); for (const x of row(-6.1, 5.3, 20)) m.path([[x, 2, P], [x, 2.75, 0]], 3); m.rect('z', P, -6.4, 1.5, 5.6, 2, 'grass', { w: 2 }); m.rect('z', P, -6.4, -.1, 5.6, .35, 'grass', { w: 2 });
      for (const [x, y, r] of [[-5.7, 2.75, .3], [-4.9, 2.8, .24], [-3, 2.75, .26], [-1.2, 2.8, .3], [-.4, 2.78, .22], [1.9, 2.75, .3], [2.7, 2.82, .24], [4.6, 2.75, .28]]) m.bush(x, y, r * .5, r, r * .55, { mat: GR, plain: true }); m.lot([[.9, 4.9], [1.2, 4.2], [2.6, 3.95], [4, 4.3], [4.2, 4.85], [2.6, 5]], 'grass', { w: 2 }); for (const [x, y, r] of [[1.7, 4.5, .24], [2.7, 4.4, .28], [3.5, 4.6, .22]]) m.bush(x, y, r * .6, r, r * .6, { mat: GR, plain: true });
      // the houses: each of its own height, wood and plaster, open towards the river
      const F = -1.95, HO = [[-6.3, -4.2, 4.7, '#e9dfca'], [-4.1, -1.9, 5.5, '#8a6a52'], [-1.8, .4, 4.9, '#d8c9ad'], [.5, 3, 5.8, '#7a6050'], [3.1, 5.5, 4.8, '#e4d6bb']]; for (const [i, [a, b, h, c]] of HO.entries()) {
        m.isoBox(a, -4.2, P, b, F, h, c); m.rect('y', F, a + .15, D, b - .15, D + 1.12, warm('#d8a765'), { w: 1 }); m.light('y', F, [[a + .17, D + .02], [b - .17, D + .02], [b - .17, D + 1.1], [a + .17, D + 1.1]], .1 * i, { soft: .75 }); for (const x of row(a + .15, b - .15, 5).slice(1, -1)) m.draw('y', F, [[x, D], [x, D + 1.12]], 1); m.draw('y', F, [[a + .15, D + .4], [b - .15, D + .4]], 2);
        if (i % 2) { m.lattice('y', F, a + .2, D + 1.62, b - .2, h - .22, 14, { back: warm('#b98a5e'), pen: 3, rows: 2, late: .3 }); } else { m.rect('y', F, a + .25, D + 1.6, b - .25, h - .25, warm('#efe2c4'), { w: 1 }); m.light('y', F, [[a + .25, D + 1.6], [b - .25, D + 1.6], [b - .25, h - .25], [a + .25, h - .25]], .5, { soft: .6 }); for (const x of row(a + .25, b - .25, 7).slice(1, -1)) m.draw('y', F, [[x, D + 1.6], [x, h - .25]], 2); m.draw('y', F, [[a + .25, D + 2], [b - .25, D + 2]], 3); }
        m.extrude('x', [[F, D + 1.34], [F + .5, D + 1.18], [F + .5, D + 1.26], [F, D + 1.52]], a, b, TL); for (const x of row(a, b, 9).slice(1, -1)) m.path([[x, F, D + 1.53], [x, F + .5, D + 1.27]], 3); m.tileRoof(a, -4.2, b, F, h, [.75, .95, .8, .9, .7][i], 'x', TL, { over: .22, gap: .24, wall: c }); } m.windowBand('x', 5.5, -3.6, 1.2, -2.6, 2, { n: 2, late: .3 }); m.windowBand('x', 5.5, -3.6, 3.1, -2.6, 3.9, { n: 2, late: .6 });
      // the decks on their posts, one for each house, not quite in line
      for (const [i, [a, b]] of HO.entries()) { const x0 = a + .05, x1 = b - .05, y1 = [.75, 1.05, .7, 1.1, .85][i], z = D - [0, .08, .02, .1, 0][i], light = i % 2 ? '#c9a878' : '#b58d66';
        for (const x of row(x0 + .1, x1 - .1, 4)) for (const y of [F + .5, (F + y1) / 2 + .2, y1 - .1]) m.beam([x, y, P], [x, y, z - .12], .085, PO, { w: 2 }); for (const y of [y1 - .1]) { m.beam([x0 + .1, y, P + .75], [x1 - .1, y, P + .75], .08, PO, { w: 2 }); const q = row(x0 + .1, x1 - .1, 4); m.path([[q[0], y, P + .05], [q[1], y, z - .2]], 2); m.path([[q[3], y, P + .05], [q[2], y, z - .2]], 2); }
        m.isoBox(x0, F, z - .14, x1, y1, z, { top: light, left: PO, right: PO }); for (const x of row(x0, x1, 9).slice(1, -1)) m.path([[x, F, z], [x, y1, z]], 3); m.onto(x0, F, x1, y1, z);
        // blinds of split bamboo at the side towards the next one, low tables and cushions
        m.isoBox(x1 - .05, F + .35, z, x1, y1 - .1, z + .72, BL, { w: 1 }); for (const k of row(.09, .63, 7)) m.draw('x', x1, [[F + .35, z + k], [y1 - .1, z + k]], 3); for (const y of row(F + .35, y1 - .1, 5).slice(1, -1)) m.draw('x', x1, [[y, z], [y, z + .72]], 2); m.beam([x1 - .02, F + .35, z + .74], [x1 - .02, y1 - .1, z + .74], .08, BK, { w: 2 });
        for (const [k, x] of row(x0 + .5, x1 - .55, 2).entries()) { const y = F + 1.05 + (k ? .55 : .1); m.isoBox(x - .3, y - .18, z, x + .3, y + .18, z + .15, '#7a5340', { w: 2 }); m.rect('z', z + .152, x - .1, y - .08, x + .1, y + .06, '#f2ece0'); for (const s of [-1, 1]) { m.isoBox(x - .14, y + s * .4 - .1, z, x + .14, y + s * .4 + .1, z + .04, ['#b5483c', '#4f6f8c', '#8a5a84'][(i + k) % 3], { w: 2, cast: false }); if ((i * 2 + k + (s > 0 ? 1 : 0)) % 3) m.sit(x, y + s * .4, z + .04, .46, ['#5f7a8c', '#caa15a', '#8c5f6a', '#6f8a6a'][(i * 3 + k + (s > 0 ? 2 : 0)) % 4]); } }
        m.rail([[x0 + .05, y1 - .05, z], [x1 - .05, y1 - .05, z]], .4, { gap: .3, mid: true }); for (const x of row(x0 + .12, x1 - .12, 4)) { m.beam([x, y1 - .05, z], [x, y1 - .05, z + .6], .05, BK); m.isoBox(x - .07, y1 - .12, z + .6, x + .07, y1 + .02, z + .78, warm('#f6e7c2'), { w: 2, cast: false }); m.light('y', y1 + .02, [[x - .06, z + .61], [x + .06, z + .61], [x + .06, z + .77], [x - .06, z + .77]], .08 * i, {}); m.glow([x, y1, z + .69], .52, .75); } m.pool((x0 + x1) / 2, y1 + .6, 1.1, .3); }
      // a string of paper lanterns over the widest deck
      for (const [k, x] of row(.75, 2.75, 6).entries()) m.chochin(x, .9, 3.05 - .05 * Math.sin(k / 5 * Math.PI), .085, .24, { mat: warm('#d8503f'), late: .1 }); m.path(row(.55, 2.95, 7).map((x, k) => [x, .9, 3.34 - .08 * Math.sin(k / 6 * Math.PI)]), 2);
      // a willow at the water, a white heron, people on the path
      m.tree(-6, 1.75, P, 2, .5, { mat: '#a9c26f' }); const hx = -2.6, hy = 3.9, hr = [[-.1, .3], [.08, .28], [.2, .36], [.1, .46], [-.08, .46], [-.24, .34]]; for (const k of [-.02, .06]) m.path([[hx + k, hy - k, 0], [hx + k, hy - k, .32]], 2); m.patch('y', hy, hr.map(([a, b]) => [hx + a, b]), 'white', { w: 1 }); m.path([[hx + .14, hy, .42], [hx + .2, hy, .58], [hx + .13, hy, .7], [hx + .19, hy, .78], [hx + .34, hy, .74]], 1);
      m.walker([[-6.1, .9, P], [5.3, .9, P]], { s: .6, coat: '#5f7a8c', secs: 28 }); m.walker([[5.3, 1.25, P], [-6.1, 1.25, P]], { s: .6, coat: '#caa15a', secs: 32, from: .3 }); m.cyclist([[-6.2, 1.3, P], [5.4, 1.3, P]], { s: .72, secs: 12, coat: '#b8735c' }); m.walker([[4.6, 1.1, P], [-2, 1.1, P]], { s: .6, coat: '#7a8b6a', secs: 24, from: .7, umbrella: '#e6e2d8' }); m.birds(1, 2, 4.6, 4, { span: 7 });
    },
  },

  /* Shinpuhkan, opened towards us so that its courtyard can be seen: on the left the old telephone office of 1926, brick
     with arched windows and a small bay over its door; at the back Kengo Kuma's block, floor over floor of tilted red-brown
     louvres, crossed cedar beams at its foot; on the right the black terraces with their plants; a garden in the middle. */
  shinpuhkan: {
    seed: 78,
    build(m) {
      const BR = '#a9705a', ST = '#d8cdb9', DK = '#4a4543', CN = '#8d8b88', CE = '#c99866', BK = '#3d3a39', LV = ['#8e5040', '#a5624b', '#7c4637'], G = ['#8fae5f', '#a9c26f', '#7d9a62', '#9dba68'], wm = warm('#c98f55');
      m.slab(-6, -5.4, 5.2, 4.7); m.lot([-6, -5.4, 5.2, 4.7], 'paving', { w: 0 }); m.lot([-1.75, -.9, 4.9, 3.5], { t: '#a9bd84', l: '#8da26b', r: '#71864f', nt: '#36504c', nl: '#2b403e', nr: '#203130' }, { w: 2 }); m.lot([[1.9, 3.5], [3, 3.5], [2.4, 1.9], [1.2, .9], [1.1, -.4], [1.4, -.9], [.4, -.9], [.1, -.3], [.3, 1.3], [1.5, 2.3]], 'paving', { w: 2 });
      // Kuma's block: grey concrete, a band of glass on every floor, a louvre over each band, no two of them at the same angle
      const X0 = -1.8, X1 = 4.7, B = -5, F = -2.35, H = 6.35; m.isoBox(X0 - 2.6, B, 0, X1, F, H, CN); m.parapetTop(X0 - 2.6, B, X1, F, H, .14, CN); m.isoBox(-.6, -4.6, H, 2.2, -3.4, H + .5, DK, { w: 2 }); m.acUnit('y', -3.4, 1, H, .8);
      for (let k = 0; k < 6; k++) { const z = 1.72 + k * .76; m.windowBand('y', F, X0 + .02, z - .1, X1 - .12, z + .3, { n: 11, deep: .05, wall: CN, lit: .62, odd: k }); const cut = [X0, X0 + 1.5 + (k * 5 % 3) * .4, X0 + 3.4 + (k * 7 % 4) * .3, X0 + 5.1 - (k % 3) * .3, X1]; for (let i = 0; i < 4; i++) { const t = [.16, .3, .22, .34, .2][(i * 2 + k) % 5], lo = z + .66 - t * 1.1, [a, b] = [cut[i] + .02, cut[i + 1] - .02]; m.extrude('x', [[F, z + .66], [F + t, lo], [F + t, lo - .05], [F, z + .58]], a, b, LV[(i + k) % 3], { cast: false }); for (const x of row(a, b, Math.round((b - a) / .13) + 1).slice(1, -1)) m.path([[x, F, z + .665], [x, F + t, lo + .005]], 3); } }
      for (let k = 0; k < 6; k++) { const z = 1.72 + k * .76; for (const [i, y] of row(B + .35, F - .4, 5).entries()) { if ((i + k) % 3 === 0) { m.rect('x', X1, y - .17, z - .16, y + .17, z + .56, LV[1], { w: 2 }); for (const h of [-.08, 0, .08]) m.draw('x', X1, [[y + h, z - .16], [y + h, z + .56]], 3); } else m.windowBand('x', X1, y - .16, z - .1, y + .16, z + .42, { lit: .5, wall: CN }); } }
      // the cedar beams under the lowest louvre, laid across each other
      for (const k of [0, 1, 2]) { const y = F + .2 + k * .24, z = 1.3 + k * .2; for (const x of row(X0 + .3, 1.5 + k * .15, 6 + k)) m.isoBox(x - .045, F, z - .1, x + .045, y + .16, z, CE, { w: 2, cast: false }); m.isoBox(X0 + .02, y - .05, z, 1.7 + k * .2, y + .05, z + .1, CE, { w: 2, cast: k === 2 }); } m.rect('y', F, X0, .08, X1, 1.02, wm, { w: 1 }); m.light('y', F, [[X0 + .05, .1], [1.4, .1], [1.4, 1], [X0 + .05, 1]], .1, { soft: .8 }); for (const x of row(X0, 1.4, 7).slice(1, -1)) m.draw('y', F, [[x, .08], [x, 1.02]], 1);
      m.glow([-.4, F + .5, 1.1], 1.5, .45, { core: false });
      // the black wing: a cafe under a deep eave, plants hanging over the edge of each step
      m.isoBox(1.4, F, 0, X1, -1.25, 1.28, BK); m.rect('y', -1.25, 1.6, .06, 4.5, .9, wm, { w: 1 }); m.light('y', -1.25, [[1.6, .06], [4.5, .06], [4.5, .9], [1.6, .9]], .05, { soft: .9 }); for (const x of row(1.6, 4.5, 8).slice(1, -1)) m.draw('y', -1.25, [[x, .06], [x, .9]], 1); m.windowBand('x', X1, -2.1, .3, -1.5, .9, { n: 2, late: .2 }); m.isoBox(1.2, F, 1.28, X1 + .1, -.95, 1.56, BK); m.sign('y', -.95, 3.3, 1.42, .17, 'Café Kitsuné', { mat: 'white' });
      m.hedge(1.3, -1.35, X1, -1.02, 1.56, .34, { mat: G[2] }); m.isoBox(1.75, F, 1.56, X1, -1.75, 2.3, BK); m.windowBand('y', -1.75, 1.95, 1.66, 4.5, 2.1, { n: 6, lit: .8, wall: BK }); m.isoBox(1.6, F, 2.3, X1 + .06, -1.62, 2.42, BK, { w: 2 }); m.hedge(1.65, -2, X1, -1.68, 2.42, .3, { mat: G[0] }); m.pool(3, -.4, 1.5, .5);
      // the old telephone office: three floors, a stone foot, arched windows at the top, a bay with a tower's head over the arched door
      const OX = -5.6, OY = 2.9, h = 3.75; m.isoBox(OX, B, 0, X0, OY, h, BR); m.isoBox(OX - .04, B, h, X0 + .06, OY + .06, h + .12, ST, { w: 2 }); m.parapet(OX, B, X0, OY, h + .12, .16, .12, BR, { w: 2 }); for (const [s, c, a, b] of [['y', OY, OX, X0], ['x', X0, F + .02, OY]]) { m.rect(s, c, a, 0, b, .24, ST, { w: 2 }); m.rect(s, c, a, 1.24, b, 1.31, ST, { w: 2 }); for (const z of row(.24, h, 26).slice(1, -1)) m.draw(s, c, [[a, z], [b, z]], 3); }
      for (const x of [-5.22, -4.72, -2.62, -2.14]) { m.windowBand('y', OY, x - .15, .5, x + .15, 1.08, { bars: [.5], late: .3, wall: BR }); m.windowBand('y', OY, x - .15, 1.58, x + .15, 2.22, { bars: [.5], late: .5, wall: BR }); m.archWindow('y', OY, x - .16, 2.56, x + .16, 3.3, { wall: BR }); }
      for (const y of row(F + .6, OY - .45, 7)) { m.windowBand('x', X0, y - .17, .4, y + .17, 1.1, { bars: [.5], late: .1, wall: BR }); m.windowBand('x', X0, y - .16, 1.58, y + .16, 2.22, { bars: [.5], wall: BR }); m.archWindow('x', X0, y - .17, 2.56, y + .17, 3.3, { wall: BR }); }
      const c = -3.7, bay = [[c - .62, OY], [c - .36, OY + .42], [c + .36, OY + .42], [c + .62, OY]]; m.archWindow('y', OY, c - .5, .02, c + .5, 1.22, { wall: ST, n: 2, late: .05 }); m.prism(bay, 1.36, 4.05, BR); m.prism(bay.map(([x, y], i) => [x + (i < 2 ? -.05 : .05), y + (i % 3 ? .05 : 0)]), 1.28, 1.42, ST, { w: 2 }); m.prism(bay.map(([x, y], i) => [x + (i < 2 ? -.05 : .05), y + (i % 3 ? .05 : 0)]), 4.05, 4.18, ST, { w: 2 }); for (const z of [1.6, 2.55]) { m.windowBand('y', OY + .42, c - .22, z, c + .22, z + .66, { n: 2, bars: [.5], wall: BR, late: .2 }); m.facet(bay[2], bay[3], .1, z, .38, z + .66, { bars: [.5], late: .3 }); } m.lamp('y', OY, c - .72, 1, { r: .8 }); m.lamp('y', OY, c + .72, 1, { r: .8 }); m.pool(c, OY + .7, 1.2, .6);
      // the tall sculpture of faceted stones, one on another
      const sx = -.55, sy = 2.55; m.cyl(sx, sy, .42, 0, .12, 'white', { n: 24, w: 2 }); const lv = [[.12, .5]]; [[.5, .9], [1.02, .3], [1.32, 1], [1.62, .26], [2.05, .8], [2.45, .26], [2.72, .92], [3, .24], [3.4, .66], [3.78, .2], [4.02, .74], [4.24, .1]].forEach(q => lv.push(q)); m.loft(sx, sy, Iso.ring(0, 0, .3, 6), lv, '#b3a49f', { w: 1, rings: [1, 3, 5, 7, 9, 11] });
      // the garden: maples and low bushes on both sides of the path
      for (const [x, y, hh, r, k] of [[-1.3, -.3, 1.7, .5, 0], [-.2, -.1, 1.9, .55, 3], [-1.1, 1.3, 1.5, .5, 1], [2.3, .2, 1.8, .6, 0], [3.4, -.1, 1.6, .55, 1], [4.3, .6, 1.8, .55, 2], [2.9, 1.3, 1.5, .55, 3], [4.2, 2.1, 1.6, .55, 0], [.8, 3, 1.2, .42, 1], [3.6, 3, 1.3, .45, 2]]) m.tree(x, y, 0, hh, r, { mat: G[k] }); for (const [x, y, r, k] of [[-1.5, .5, .3, 2], [-.6, .6, .34, 0], [-1.4, 2.1, .32, 0], [-1.4, 3.1, .3, 2], [.2, 2.4, .3, 1], [.1, 3.2, .3, 0], [1.9, 1, .3, 2], [3.5, .7, .34, 0], [2.7, 2.1, .3, 1], [3.3, 2.3, .32, 0], [4.5, 1.4, .3, 1], [4.5, 2.9, .3, 0], [3.1, 3.1, .26, 2]]) m.bush(x, y, r * .55, r, r * .66, { mat: G[k] });
      for (const [x, y] of [[1.65, 1.95], [.15, .4], [2.75, 2.9]]) { m.isoBox(x - .05, y - .05, 0, x + .05, y + .05, .28, BK, { w: 2, cast: false }); m.glow([x, y, .3], .6, .75); }
      m.walker([[2.5, 4], [2.4, 3.2], [1.9, 2.1], [.7, 1], [.6, -.8]], { s: .56, coat: '#5f7a8c', secs: 20 }); m.walker([[.9, -.7], [.8, .9], [2, 2.1], [2.6, 3.4], [4.8, 4.1]], { s: .56, coat: '#caa15a', secs: 26, from: .4 }); m.walker([[-5.6, 4.2], [4.8, 4.2]], { s: .56, coat: '#b8735c', secs: 28, from: .2 }); m.cyclist([[-5.7, 4.45], [4.9, 4.45]], { s: .66, secs: 13, from: .5, coat: '#7a8b6a' }); m.birds(0, -2, 7.6, 3);
    },
  },

  /* The Hachijo side of Kyoto Station after dark, from the crossing on Hachijo-dori: the long glass front under the
     Shinkansen platforms, white with light behind its rails, 「JR 京都駅」 over the taxi rank, a glass lift tower with a
     covered stair in front, and a Shinkansen that leaves at the end of the building. */
  hachijo: {
    seed: 79,
    build(m) {
      const GY = '#8b8e91', DK = '#54575b', FR = '#a48e74', LT = '#e9edec', WH = warm('#dfe6e6', .35), X0 = -5.8, X1 = 3.7, B = -4, F = -1.55, L1 = 1.35, L2 = 2.15, L3 = 4.1;
      m.slab(-6.2, -4.4, 6, 5); m.lot([-6.2, -4.4, 6, 5], 'paving', { w: 0 }); m.lot([-6.2, 1.75, 6, 5], 'road', { w: 1 }); m.lot([[-1.3, -.75], [6, -.75], [6, .55], [-1.3, .55]], 'road', { w: 2 }); for (const x of row(-6, 2.2, 14)) m.lot([x, 2.05, x + .3, 3.15], 'white', { w: 0 }); m.path([[-6.2, 4.05, 0], [6, 4.05, 0]], 2); for (const x of row(-5.6, 5, 8)) m.lot([x, 3.62, x + .7, 3.69], 'white', { w: 0 });
      // the viaduct with its track where the building ends
      m.isoBox(X1, B + .3, L2 - .35, 6, F - .25, L2, '#b6b3ac'); m.onto(X1, B + .3, 6, F - .25, L2); for (const x of [4.2, 5.5]) m.isoBox(x - .16, B + .6, 0, x + .16, F - .55, L2 - .35, '#b6b3ac', { w: 2 }); for (const y of [-2.98, -2.62]) m.path([[X1, y, L2 + .01], [6, y, L2 + .01]], 2); m.isoBox(X1, F - .33, L2, 6, F - .25, L2 + .28, '#c6c3bc', { w: 2 }); for (const x of [4.3, 5.7]) { m.beam([x, B + .4, L2], [x, B + .4, L2 + 2], .07, 'steel'); m.beam([x, B + .4, L2 + 1.8], [x, F - .5, L2 + 1.8], .05, 'steel'); } m.path([[X1, -2.8, L2 + 1.62], [6, -2.8, L2 + 1.62]], 2);
      // the building: an open ground floor full of light, the band with the name, the tall screen of glass and rails, the roof
      m.isoBox(X0, B, 0, X1, F, L3, GY); m.isoBox(X0 - .1, B - .1, L3, X1 + .1, F + .42, L3 + .16, LT); for (const x of row(X0, X1, 16).slice(1, -1)) m.path([[x, B, L3 + .165], [x, F + .42, L3 + .165]], 3);
      m.rect('y', F, X0 + .05, .05, X1 - .05, L1 - .15, warm('#e8d9b8'), { w: 1 }); m.light('y', F, [[X0 + .05, .05], [X1 - .05, .05], [X1 - .05, L1 - .15], [X0 + .05, L1 - .15]], 0, { soft: 1 }); for (const x of row(X0 + .05, X1 - .05, 24).slice(1, -1)) m.draw('y', F, [[x, .05], [x, L1 - .15]], 2); m.rect('y', F, X0, L1 - .15, X1, L2, DK, { w: 1 });
      const S = F + .2; m.isoBox(X0, F, L2, X1, S, L2 + .08, LT, { w: 2 }); m.rect('y', F + .01, X0, L2 + .08, X1, L3, warm('#cfdadd'), { w: 1 }); m.light('y', F + .011, [[X0, L2 + .1], [X1, L2 + .1], [X1, L3], [X0, L3]], 0, { soft: .8 }); for (const x of row(X0, X1, 13)) m.isoBox(x - .035, F + .01, L2 + .08, x + .035, S, L3, LT, { w: 2, cast: false }); for (const z of row(L2 + .28, L3 - .14, 9)) m.isoBox(X0, S - .03, z, X1, S, z + .055, LT, { w: 2, cast: false }); for (const x of row(X0 + .9, X1 - .9, 6)) m.rect('y', F + .02, x - .16, L2 + .12, x + .16, L2 + .85, DK, { w: 2 });
      m.sign('y', F + .01, -.35, 1.68, .36, 'JR 京都駅', { mat: warm('#fbfaf2', .02) }); m.sign('y', F + .01, 2.2, 1.67, .2, 'KYOTO STATION', { mat: warm('#fbfaf2', .02) }); m.glow([.9, F + .2, 1.7], 1.5, .42, { core: false });
      // its end, where the trains come out
      m.rect('x', X1, B + .35, L2, F - .3, L3 - .3, warm('#8fa3ad'), { w: 1 }); m.light('x', X1, [[B + .4, L2 + .05], [F - .35, L2 + .05], [F - .35, L3 - .35], [B + .4, L3 - .35]], .1, { soft: .6 }); m.windowBand('x', X1, B + .4, .3, F - .4, 1.3, { n: 4, wall: GY, late: .1 });
      // the canopy of the taxi rank, a row of lamps under its edge
      m.isoBox(-1.4, F, L1 - .1, X1 + .1, -.5, L1, LT); m.columns(row(-1.1, X1 - .2, 6).map(x => [x, -.62]), .05, 0, L1 - .1, 'steel', { cap: 0 }); for (const x of row(-.9, X1 - .3, 9)) m.glow([x, -.48, L1 - .13], .42, .85); m.pool(1.2, .1, 2.6, .6); m.pool(-3, -.5, 1.8, .5);
      // the lift tower and the covered stair that comes down from it
      const T = [-5.1, .1, -3.7, 1.3], H = 2.75; m.isoBox(-4.8, F, 1.62, -4, T[1], 1.74, LT, { w: 2 }); m.isoBox(...T.slice(0, 2), 0, ...T.slice(2), H, FR); for (const [s, c, a, b, n] of [['y', T[3], T[0], T[2], 4], ['x', T[2], T[1], T[3], 3]]) { m.windowBand(s, c, a + .1, 1.62, b - .1, H - .14, { n, bars: [.5], deep: .05, wall: FR, lit: 1, late: 0 }); m.windowBand(s, c, a + .1, .1, b - .1, 1.42, { n, bars: [.55], deep: .05, wall: FR, lit: 1, late: 0 }); } m.hipRoof(...T, H, .16, 'x', '#6b6f73', { over: .28, hip: 1, gap: 0, cap: 0, eave: .1, top: .5, deck: '#7a7e82' });
      const U = .28, W = 1.12, P = [[-3.7, 1.5], [-.9, 0]], st = 12; for (let k = 0; k < st; k++) { const a = -3.7 + 2.8 * k / st, z = 1.5 * (1 - k / st); m.isoBox(a, U, 0, a + 2.8 / st, W, z, '#cdc8bf', { w: 2, cast: false }); } m.extrude('y', [[-3.7, 0], [-3.7, 1.9], [-.9, .4], [-.9, 0]], W, W + .06, '#a7a3b4'); m.face([[-3.7, W + .02, 1.9], [-.9, W + .02, .4], [-.9, W + .02, 1.08], [-3.7, W + .02, 2.58]], warm('#e6cfa4'), { both: true, w: 1 }); m.light('y', W + .021, [[-3.7, 1.9], [-.9, .4], [-.9, 1.08], [-3.7, 2.58]], 0, { soft: .7 }); for (const x of row(-3.7, -.9, 11)) { const z = 1.9 - (x + 3.7) * 1.5 / 2.8; m.draw('y', W + .03, [[x, z], [x, z + .68]], 1); }
      m.extrude('y', [[-3.7, 2.58], [-.75, 1], [-.75, 1.1], [-3.7, 2.68]], U - .12, W + .16, '#7a6c5e'); for (const x of row(-3.3, -1.1, 7)) m.path([[x, U - .12, 2.68 - (x + 3.7) * 1.58 / 2.95], [x, W + .16, 2.68 - (x + 3.7) * 1.58 / 2.95]], 3); m.glow([-.8, 1, .7], 1, .7);
      // the island between the rank and the street: trees, a fence, the tall lamp and the sign with the name of the exit
      m.isoBox(.4, .75, 0, 6, 1.5, .12, 'paving', { w: 2 }); m.hedge(.6, .9, 3, 1.35, .12, .3); m.hedge(3.6, .9, 5.8, 1.35, .12, .3); for (const [x, h, r] of [[1.1, 1.9, .5], [2.4, 2.05, .55], [4, 1.9, .52], [5.3, 2, .5]]) m.tree(x, 1.12, .12, h, r, { mat: '#6f8f5c' }); m.rail([[-3.6, 1.62, 0], [.2, 1.62, 0]], .32, { gap: .18, mid: true }); m.rail([[-6, 1.62, 0], [-5.2, 1.62, 0]], .32, { gap: .18, mid: true });
      m.beam([.05, 1.55, 0], [.05, 1.55, 4.6], .1, 'iron'); for (const s of [-1, 1]) { m.beam([.05, 1.55, 4.5], [.05 + s * .42, 1.55, 4.6], .05, 'iron'); m.isoBox(.05 + s * .52 - .16, 1.48, 4.56, .05 + s * .52 + .16, 1.62, 4.64, 'white', { w: 2, cast: false }); m.glow([.05 + s * .52, 1.55, 4.54], 1.1, 1); } m.isoBox(-1, 1.52, 3.02, .4, 1.58, 3.34, '#3f6fa8', { w: 2 }); m.sign('y', 1.58, -.3, 3.18, .17, '京都駅八条口', { mat: 'white' }); m.isoBox(.1, 1.5, 3.42, .95, 1.62, 3.64, DK, { w: 2 }); for (const [k, c] of ['#4f9e86', '#d9ab4a', '#d8453a'].entries()) m.patch('y', 1.62, Iso.ring(.28 + k * .24, 3.53, .075, 10), c); m.glow([.76, 1.66, 3.53], .4, .9, { red: true }); m.pool(0, 2.3, 2, .45); m.lampPost(-5.8, 1.5, 0, 2.4, { r: 1 });
      // the taxis, the Shinkansen, travellers
      m.vehicle('shinkansen', [[X1 - 4.6, -2.8, L2], [10.4, -2.8, L2]], { s: .92, mat: '#f1f2ee', secs: 12, from: .55, once: true, clip: [[X1, B + .35, L2 - .1], [X1, F - .25, L2 - .1], [6, F - .25, L2 - .1], [6, F - .25, L2 + 1.2], [6, B + .35, L2 + 1.2], [X1, B + .35, L2 + 1.2]] });
      m.vehicle('car', [[5.4, .15], [-.9, .15]], { s: .9, mat: '#3f4348', secs: 13 }); m.vehicle('car', [[5.4, -.35], [-.9, -.35]], { s: .9, mat: '#d9ab4a', secs: 17, from: .5 }); m.vehicle('car', [[-5.6, 3.35], [5.5, 3.35]], { s: 1, mat: '#efece4', secs: 9 }); m.vehicle('bus', [[5, 4.5], [-5.2, 4.5]], { s: 1.05, mat: '#d6e3c6', band: '#2f6b4f', secs: 14, from: .3 });
      m.walker([[-5.4, 1.65], [-5.2, 4.8]], { s: .6, coat: '#5f7a8c', secs: 12 }); m.walker([[-2.3, 4.7], [-2.2, 1.7], [-.6, 1.35], [-.7, .8]], { s: .6, coat: '#caa15a', secs: 18, from: .4 }); m.walker([[.5, 1.65], [5.8, 1.65]], { s: .6, coat: '#b8735c', secs: 18, from: .2 }); m.walker([[-3.9, 1.7], [-4, 4.8]], { s: .6, coat: '#8c5f6a', secs: 13, from: .6 });
    },
  },

  /* The bamboo path at Sagano in the early morning: a grey path that bends between two fences of dry twigs, the bamboo
     high over it on both sides, and on the left a small gate with a thatched roof. */
  sagano: {
    seed: 80,
    build(m) {
      const TW = '#8d6d55', PO = '#c8b183', WD = '#6b5344', TH = '#8a735c', EARTH = { t: '#b9ac84', l: '#a3966f', r: '#877b59', nt: '#33443f', nl: '#2b3937', nr: '#212c2d' };
      m.slab(-5, -5, 5, 5); m.lot([-5, -5, 5, 5], EARTH, { w: 0 });
      // the path with its edges of set stones
      const L = [[-.9, 5], [-.95, 3.2], [-.8, 1.4], [-.35, -.2], [.5, -1.35], [1.8, -1.9], [3.4, -2.1], [5, -2.15]], R = [[1.5, 5], [1.45, 3.2], [1.6, 1.7], [2, .8], [2.8, .3], [3.8, .12], [5, .1]], off = (P, d) => P.map(([x, y], i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [x - (b[1] - a[1]) / l * d, y + (b[0] - a[0]) / l * d]; });
      m.lot([...L, ...R.slice().reverse()], '#a9a59d', { w: 2 }); m.lot([...off(L, .3), ...off(R, -.3).reverse()], '#d6d1c6', { w: 2 }); for (const [P, d] of [[L, .15], [R, -.15]]) { const Q = off(P, d); for (let i = 0; i + 1 < Q.length; i++) { const [a, b] = [Q[i], Q[i + 1]], n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / .2); for (let k = 0; k < n; k++) { const t = (k + .5) / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; m.path(Iso.ring(x, y, .07 + m.rnd() * .03, 6).map(p => [...p, 0]), 3, true); } } }
      // a fence of dry twigs tied to poles of bamboo; it is a little ragged at the top
      const fence = (P, H = .95) => { for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; let n = [-d[1], d[0]]; if (n[0] + n[1] < 0) n = [-n[0], -n[1]]; const t = .1, at = (h, k, z) => [a[0] + d[0] * h + n[0] * k, a[1] + d[1] * h + n[1] * k, z]; m.prism([at(0, -t), at(l, -t), at(l, t), at(0, t)].map(p => p.slice(0, 2)), 0, H, TW, { w: 2 });
        for (let h = .06; h < l; h += .15) { const e = (m.rnd() - .5) * .1; m.path([at(h, t, .06), at(h + e, t, H), at(h + e * 1.6, 0, H + .02 + m.rnd() * .12)], 3); } for (const z of [.22, .66]) m.beam(at(0, t + .05, z), at(l, t + .05, z), .085, PO, { w: 2 }); m.beam(at(0, t + .05, 0), at(0, t + .05, H * .8), .075, PO, { w: 2 }); } };
      fence(off(L, -.22).slice(2)); fence(off(L, -.22).slice(0, 1).concat([[-1.12, 4.3]])); fence(off(R, .24), .8);
      // the gate: four posts, a thick roof of thatch, a low door of bamboo, the notices
      const gx = -2, gy = 2.9; m.lot([-3.1, 1.95, -.95, 4.05], '#c4bda9', { w: 2 }); m.columns([[gx - .8, gy - .8], [gx + .7, gy - .8], [gx - .8, gy + .8], [gx + .7, gy + .8]], .065, 0, 1.75, WD, { cap: 0 }); m.isoBox(gx - .85, gy - .9, 1.55, gx + .78, gy + .9, 1.68, WD, { w: 2, cast: false }); m.hipRoof(gx - .8, gy - .8, gx + .7, gy + .8, 1.72, .72, 'y', TH, { over: .38, hip: .5, sag: .16, gap: .12, eave: .2, cap: .1, wall: WD, rim: '#6f5c4a' });
      m.lattice('x', gx + .72, gy - .72, .06, gy + .72, .95, 12, { back: '#b49a6c', rows: 3, lit: false }); m.rect('x', gx + .74, gy + .12, 1.02, gy + .5, 1.5, 'white', { w: 2 }); m.patch('x', gx + .74, Iso.ring(gy + .31, 1.32, .09, 10), '#c8453b'); fence([[-3.05, 4.2], [-3.05, 5]]); fence([[-3.05, 1.7], [-1.2, 1.7]].map(p => [p[0], p[1] - .05]), .85);
      for (const [x, y, z] of [[-.95, 4.2, 0], [2.95, -2.2, 0]]) { m.isoBox(x - .03, y - .28, z, x + .03, y + .28, .95, 'white', { w: 2 }); for (const h of [.4, .55, .7]) m.draw('x', x + .03, [[y - .2, h], [y + .2, h]], 3); }
      // the bamboo: dense behind the path and on the left, a few on our side so that the path stays in view
      const B = (x, y, h, r, n) => m.tree(x, y, 0, h, r, { kind: 'bamboo', n }); for (const [x, y, h] of [[-4.3, -4.4, 7.4], [-3, -4.5, 7.6], [-1.7, -4.4, 7.2], [-.3, -4.5, 7.5], [1, -4.4, 7.1], [2.4, -4.5, 6.8], [3.7, -4.4, 6.6], [4.6, -4.2, 6.3], [-4.4, -3, 7.2], [-3.1, -3.1, 7.5], [-1.8, -3, 7.3], [-.4, -3.1, 7], [1, -3.2, 6.8], [2.3, -3.3, 6.5], [3.8, -3.2, 6.2], [-4.4, -1.6, 7.1], [-3.1, -1.6, 7.2], [-1.8, -1.6, 7], [-4.4, -.2, 6.9], [-3.1, -.2, 6.8], [-1.9, 0, 6.6], [-4.4, 1.2, 6.6], [-3.6, 2.6, 6.2], [-4.5, 3.6, 5.8]]) B(x, y, h, .8, 4);
      for (const [x, y, h] of [[4.4, 4.3, 3.1]]) B(x, y, h, .6, 3); for (const [x, y, r] of [[2.5, 2.2, .34], [3.4, 1.3, .3], [2.3, 4, .36], [3.6, 3.2, .3], [4.5, 1.2, .3], [2.3, 3.1, .24], [-4.5, 4.6, .4]]) m.bush(x, y, r * .5, r, r * .6, { mat: '#8fa862' });
      // low lamps at the foot of the fence
      for (const [x, y] of [[-.6, 1.5], [.1, -.35], [1.5, -1.45], [3.6, -1.7], [-.7, 4.6]]) { m.isoBox(x - .05, y - .05, 0, x + .05, y + .05, .26, '#4a4038', { w: 2, cast: false }); m.glow([x, y, .28], .95, .8); m.pool(x + .2, y + .2, .7, .5); } m.glow([gx + .7, gy, 1.2], 1, .5);
      m.walker([[.4, 4.7], [.35, 1.7], [.9, -.1], [2.2, -.9], [4.8, -1.1]], { s: .72, coat: '#5f7a8c', secs: 30, from: .28 }); m.cat(.75, 3.6, 0, .34); m.birds(-1, -3, 7.4, 4);
    },
  },

  /* Otagi Nenbutsu-ji at the end of Sagano, on the side of a hill that falls from the left to the right. Below, at the road, the
     red gate; from it a stair goes up past three bells to a long court. At the back of the court is the Kamakura hall, to its
     left behind it a small red pagoda; at the front the Fureai Kannon hall and, on stilts over the slope, the Jizo hall. On all
     the banks sit the 1,200 rakan, stone disciples of the Buddha carved by visitors from 1981 on, green with moss. Here about
     a hundred stand for all of them, larger than they are so that each has a face. */
  otagi: {
    seed: 81,
    build(m) {
      m.fine = 2e-5;
      const TL = '#868b91', TD = '#6b747a', DK = '#5a4639', WD = '#75594a', WL = '#8f6f58', PL = '#efe8d9', ST = '#b9b4a6', V = '#c5503a', GR = '#3f7a5c', GV = '#cdc7bb', GD = '#d9ab4a', MOSS = { t: '#a3b56a', l: '#93a55d', r: '#77894a', nt: '#3f5a48', nl: '#34493e', nr: '#283a33' }, G = ['#9dba68', '#88a85c', '#a9c26f', '#6f8f5c'], C = 1.5, EX = 2.7, TX = 4.3, SY = 3.9, TY = 5.2;
      m.slab(-5.6, -5.4, 6.9, 5.7); m.lot([-5.6, -5.4, 6.9, 5.7], MOSS, { w: 0 }); m.lot([6.3, -5.4, 6.9, 5.7], 'road', { w: 2 }); m.lot([[4.35, -.7], [4.9, -.7], [4.9, 1.7], [5.4, 1.7], [6.3, 1.7], [6.3, 5.2], [4.35, 5.2]], 'paving', { w: 2 });
      // the hill: a flat court, a slope of grass down to the road
      m.isoBox(-5.6, -5.4, 0, EX, SY, C, MOSS, { w: 0 }); m.face([[EX, -5.4, C], [TX, -5.4, 0], [TX, TY, 0], [EX, SY, C]], MOSS, { out: [1, 0, 1], w: 2 }); m.face([[-5.6, SY, C], [EX, SY, C], [TX, TY, 0], [-5.6, TY, 0]], MOSS, { out: [0, 1, 1], w: 2 }); m.rect('z', C, -2.75, -5.4, EX - .1, SY - .08, GV, { w: 2 }); m.onto(-2.75, -5.4, EX, SY, C); const down = x => x < EX ? C : Math.max(0, C * (TX - x) / (TX - EX));
      // the hall: dark boards and lattice on a white plinth, a veranda round it, a hipped roof with a small gable
      const X0 = -1.95, X1 = 1.35, B = -4.75, F = -2.25, Z = C + .5, H = C + 2.25; m.isoBox(X0 - .1, B, C, X1 + .1, F + .1, Z - .1, PL, { w: 2 }); for (const x of row(X0 - .35, X1 + .35, 7)) m.isoBox(x - .05, F + .38, C, x + .05, F + .48, Z - .1, WD, { w: 2, cast: false }); for (const y of row(B + .3, F + .3, 5)) m.isoBox(X1 + .32, y - .05, C, X1 + .42, y + .05, Z - .1, WD, { w: 2, cast: false }); m.isoBox(X0 - .5, B, Z - .1, X1 + .5, F + .5, Z, { top: '#a58a72', left: WD, right: WD }); m.isoBox(X0, B, Z, X1, F, H, DK);
      const q = row(X0, X1, 6); for (let k = 0; k < 5; k++) { const [a, b] = [q[k] + .06, q[k + 1] - .06]; if (k === 0 || k === 4) { m.rect('y', F, a, Z + .05, b, Z + 1.12, WL, { w: 2 }); planks(m, 'y', F, a, b, Z + .05, Z + 1.12, .13); } else m.lattice('y', F, a, Z + (k === 2 ? 0 : .1), b, Z + 1.12, 7, { back: warm(k === 2 ? '#a87a54' : '#7d5f49'), rows: 6, late: .05 + k * .08, soft: .75, pen: 3 }); m.rect('y', F, a, Z + 1.2, b, Z + 1.4, PL, { w: 2 }); } const p = row(B, F, 5); for (let k = 0; k < 4; k++) { m.rect('x', X1, p[k] + .07, Z + .08, p[k + 1] - .07, Z + 1.12, k > 1 ? WL : PL, { w: 2 }); m.rect('x', X1, p[k] + .07, Z + 1.2, p[k + 1] - .07, Z + 1.4, PL, { w: 2 }); } planks(m, 'x', X1, p[2] + .07, p[4] - .07, Z + .08, Z + 1.12, .13);
      m.hipRoof(X0, B, X1, F, H, 1.35, 'x', TL, { over: .66, hip: .62, sag: .42, curl: .26, gap: .2, wall: DK, cap: .16, horn: .14, eave: .13, set: .14 }); m.steps('y', F + .5, -.75, .15, C, 4, .125, .6, ST); for (const x of [-.78, .18]) m.rail([[x, F + .52, Z], [x, F + 1.1, C + .1]], .26, { gap: .6 }); for (const x of [-1.15, .55]) m.stoneLantern(x, F + 1.2, C, .85); m.glow([-.3, F + .4, Z + .7], 1.6, .5, { core: false });
      /* A rakan: a body that sits, a round head, shut eyes, a mouth; the hands joined, or holding something, or a hat; the light
         side of the stone is moss */
      const stone = [{ t: '#b2ba7e', l: '#b3ae98', r: '#8f8c78', nt: '#4d5b55', nl: '#465160', nr: '#364151' }, { t: '#a3b56a', l: '#a5a983', r: '#828766', nt: '#465a4c', nl: '#40504f', nr: '#313d42' }, { t: '#bdbda0', l: '#c0bbab', r: '#9a9688', nt: '#535f69', nl: '#4c5867', nr: '#3a4555' }], moss = '#9fb163', u = .92;
      const rakan = (x, y, z, look, k) => { const s = u * (.92 + m.rnd() * .16), mt = stone[k % 3], hy = look === 'y', f = (a, b, c) => hy ? [x + a * u, y + b * u, z + c * s] : [x + b * u, y - a * u, z + c * s]; m.loft(x, y, Iso.ring(0, 0, .17 * s, 10), [[z - .05, 1.04], [z + .2 * s, 1.04], [z + .38 * s, .5]], mt, { smooth: true, w: 2 }); const tip = (m.rnd() - .5) * .07, c = f(tip, .03, .48); m.ball(...c, .115 * s, k % 5 === 1 ? moss : mt.l, { w: 1 });
        // its face is drawn on the page, a little to the side it looks: eyes shut, a smile, some laugh aloud
        const near = p => p.map(v => v + .07), on = (h, v) => { const d = (h + (hy ? -.03 : .03)) * s / Math.sqrt(3); return near([c[0] + d, c[1] - d, c[2] - (v + .015) * s]); }, arc = (h, v, w, t) => m.path([on(h - w, v), on(h - w * .4, v + t), on(h + w * .4, v + t), on(h + w, v)], 2); for (const e of [-.05, .05]) arc(e, -.02, .026, .014); arc(0, .045, k % 4 === 2 ? .05 : .03, k % 4 === 2 ? .034 : .012); if (k % 4 === 2) m.path([on(-.05, .045), on(.05, .045)], 2); if (k % 3 === 0) m.path([f(-.06, .19, .16), f(0, .2, .27), f(.06, .19, .16)].map(near), 2); else if (k % 3 === 1) m.ball(...f(0, .2, .17), .05, mt.t, { w: 2 }); else m.path([f(-.09, .19, .2), f(0, .2, .14), f(.09, .19, .2)].map(near), 2); if (k % 7 === 3) m.loft(c[0], c[1], Iso.ring(0, 0, .11, 12), [[c[2] + .05, 1.05], [c[2] + .14, .1]], moss, { smooth: true, w: 2 }); };
      // the bank over the court: five walls of mossy stones, a row of rakan on each
      const R = .34; for (let k = 4; k >= 0; k--) { const x = -2.75 - k * .46, y = SY - .1 - k * .22, z = C + k * R; m.isoBox(-5.6, -2.65, C, x, y, z + R, { top: MOSS, left: ST, right: ST }, { w: 2 }); rubble(m, 'x', x, -2.65, y, z + .02, z + R - .02); rubble(m, 'y', y, -5.6, x, z + .02, z + R - .02); for (const [i, v] of row(-2.4, y - .26, 13 - k).entries()) rakan(x - .22, v, z + R, 'x', i * 4 + k * 2); }
      m.isoBox(-5.6, -5.4, C, -4.75, -2.65, C + 1.7, MOSS, { w: 2 }); m.isoBox(-4.75, -5.4, C, -2.75, -2.65, C + .85, { top: GV, left: ST, right: ST }, { w: 2 }); rubble(m, 'x', -2.75, -5.4, -2.65, C + .02, C + .83);
      // the red pagoda: two roofs with corners that curl up, a golden spire; a stone Buddha sits under it
      const tx = -3.8, ty = -4.1, P = C + .85; m.isoBox(tx - .6, ty - .6, P, tx + .6, ty + .6, P + .12, ST, { w: 2 }); m.columns([[-.4, -.4], [.4, -.4], [-.4, .4], [.4, .4]].map(([a, b]) => [tx + a, ty + b]), .06, P + .12, P + 1.2, V, { cap: 0 }); m.isoBox(tx - .24, ty - .24, P + .12, tx + .24, ty + .24, P + .34, ST, { w: 2 }); m.loft(tx, ty, Iso.ring(0, 0, .19, 14), [[P + .34, 1], [P + .5, 1], [P + .74, .6]], '#e8e2d4', { smooth: true, w: 2 }); m.ball(tx, ty, P + .84, .1, '#e8e2d4'); for (const z of [P + .9, P + 1.04]) m.isoBox(tx - .46, ty - .46, z, tx + .46, ty + .46, z + .08, V, { w: 2, cast: false });
      m.hipRoof(tx - .46, ty - .46, tx + .46, ty + .46, P + 1.2, .34, 'x', TD, { over: .36, hip: 1, top: .8, deck: TD, sag: .36, curl: .24, gap: .15, eave: .09, rim: V }); m.isoBox(tx - .22, ty - .22, P + 1.5, tx + .22, ty + .22, P + 2, V, { w: 2 }); for (const [s, c, h] of [['y', ty + .22, tx], ['x', tx + .22, ty]]) m.rect(s, c, h - .12, P + 1.66, h + .12, P + 1.9, '#7fb27a', { w: 2 }); m.hipRoof(tx - .24, ty - .24, tx + .24, ty + .24, P + 2, .44, 'x', TD, { over: .4, hip: 1, sag: .36, curl: .2, gap: .15, eave: .08, rim: V }); m.cyl(tx, ty, .03, P + 2.42, P + 3.15, GD, { n: 8, w: 2, cast: false }); for (const z of [2.54, 2.66, 2.78, 2.9, 3.02]) m.cyl(tx, ty, .075 - (z - 2.54) * .06, P + z, P + z + .045, GD, { n: 12, w: 2, cast: false }); m.glow([tx + .2, ty + .3, P + .8], .8, .7);
      // the Fureai Kannon hall: all of wood, two roofs, a low railing under the window with a lattice
      const kx = -.95, ky = 2.75, K = .52; m.isoBox(kx - K - .08, ky - K - .08, C, kx + K + .08, ky + K + .08, C + .08, ST, { w: 2 }); m.isoBox(kx - K, ky - K, C + .08, kx + K, ky + K, C + 1.32, WL); for (const [s, c, h] of [['y', ky + K, kx], ['x', kx + K, ky]]) { planks(m, s, c, h - K, h + K, C + .1, C + 1, .13); m.rect(s, c, h - K, C + 1, h + K, C + 1.06, WD, { w: 2 }); for (const [a, b] of [[-K + .06, -.2], [-.14, .14], [.2, K - .06]]) m.rect(s, c, h + a, C + 1.09, h + b, C + 1.23, PL, { w: 2 }); } m.rect('y', ky + K, kx - .2, C + .08, kx + .2, C + .94, warm('#6b4f3e'), { w: 2 }); m.light('y', ky + K, [[kx - .2, C + .08], [kx + .2, C + .08], [kx + .2, C + .94], [kx - .2, C + .94]], .12, { soft: .8 }); m.lattice('x', kx + K, ky - .15, C + .36, ky + .15, C + .84, 5, { back: warm('#5b463a'), rows: 4, late: .2, soft: .7 }); m.rail([[kx + K + .1, ky - .34, C], [kx + K + .1, ky + .34, C]], .26, { gap: .22, mid: true });
      m.hipRoof(kx - K, ky - K, kx + K, ky + K, C + 1.36, .3, 'x', '#857a70', { over: .3, hip: 1, top: .56, deck: '#857a70', sag: .4, curl: .16, gap: .16, eave: .09, rim: WD }); m.isoBox(kx - .27, ky - .27, C + 1.58, kx + .27, ky + .27, C + 1.9, WD, { w: 2 }); m.rail([[kx - .4, ky + .4, C + 1.66], [kx + .4, ky + .4, C + 1.66], [kx + .4, ky - .4, C + 1.66]], .13, { gap: .2 }); m.hipRoof(kx - .27, ky - .27, kx + .27, ky + .27, C + 1.9, .42, 'y', '#857a70', { over: .32, hip: .55, sag: .42, curl: .16, gap: .15, eave: .08, wall: WD, rim: WD, cap: .08, horn: .06 });
      // the Jizo hall: white walls between brown posts under a roof with a jewel; its veranda stands on stilts over the slope
      const jx = 2.35, jy = 2.35, J = .6, L = C + .22; m.isoBox(jx - .85, jy - .85, L - .08, jx + 1.05, jy + 1, L, { top: '#b39a82', left: WD, right: WD }); for (const x of [2.8, 3.08, 3.36]) for (const y of row(jy - .8, jy + .94, 5)) if (x > 3.3 || y > jy + .9) m.isoBox(x - .04, y - .04, down(x) - .03, x + .04, y + .04, L - .08, WL, { w: 2, cast: false }); for (const z of [.95, 1.3]) m.isoBox(3.34, jy - .8, z, 3.38, jy + .96, z + .06, WL, { w: 2, cast: false }); m.rail([[jx - .82, jy + .97, L], [jx + 1.02, jy + .97, L], [jx + 1.02, jy - .85, L]], .24, { gap: .26, mid: true });
      m.isoBox(jx - J, jy - J, L, jx + J, jy + J, C + 1.72, PL); for (const [s, c, h] of [['y', jy + J, jx], ['x', jx + J, jy]]) { for (const a of [-J, -.22, .16, J - .07]) m.rect(s, c, h + a, L, h + a + .07, C + 1.72, WD, { w: 2 }); for (const z of [.36, .98, 1.26]) m.rect(s, c, h - J, L + z - .1, h + J, L + z - .03, WD, { w: 2 }); m.rect(s, c, h - .15, L + .33, h + .16, L + .88, warm('#8a6a52'), { w: 2 }); m.light(s, c, [[h - .15, L + .33], [h + .16, L + .33], [h + .16, L + .88], [h - .15, L + .88]], .15, { soft: .7 }); for (const a of [-.5, .25]) m.lattice(s, c, h + a, L + .36, h + a + .25, L + .86, 5, { back: warm('#7d5f49'), late: .3, soft: .55, pen: 3 }); }
      m.hipRoof(jx - J, jy - J, jx + J, jy + J, C + 1.72, .74, 'x', TL, { over: .38, hip: 1, sag: .4, curl: .16, gap: .17, eave: .11 }); m.isoBox(jx - .11, jy - .11, C + 2.42, jx + .11, jy + .11, C + 2.54, TL, { w: 2, cast: false }); m.ball(jx, jy, C + 2.63, .09, TL); m.cyl(jx, jy, .025, C + 2.7, C + 2.82, TL, { n: 6, w: 2, cast: false }); m.columns([[jx - 1.25, jy - .35], [jx - 1.25, jy + .2]], .035, C, C + .95, WD, { cap: 0 }); m.hipRoof(jx - 1.3, jy - .4, jx - .62, jy + .25, C + .95, .2, 'y', TD, { over: .12, hip: 0, gap: .14, eave: .05, wall: WD, cap: .04 });
      // the stair up the slope, and beside it the three bells: Buddha, his teaching, those who follow it
      m.steps('x', EX - .1, -.55, .3, 0, 10, C / 10, 1.85, ST); for (const y of [-.6, .35]) m.rail([[EX, y, C], [EX + 1.75, y, .1]], .3, { gap: .45 }); const bx = 3.62, by = -1.5, bz = .78; m.isoBox(3.1, -2.15, 0, 4.2, -.85, bz, ST); rubble(m, 'x', 4.2, -2.15, -.85, .02, bz - .02); rubble(m, 'y', -.85, 3.1, 4.2, .02, bz - .02);
      m.columns([[-.34, -.5], [.34, -.5], [-.34, .5], [.34, .5]].map(([a, b]) => [bx + a, by + b]), .05, bz, bz + 1.2, WD, { cap: 0 }); m.isoBox(bx - .06, by - .55, bz + 1.06, bx + .06, by + .55, bz + 1.16, WD, { w: 2, cast: false }); for (const y of [-.31, 0, .31]) m.loft(bx, by + y, Iso.ring(0, 0, .12, 14), [[bz + .62, 1], [bz + .66, 1.02], [bz + .9, .84], [bz + 1.02, .4]], '#b08d4a', { smooth: true, w: 2, rings: [1] }); m.hipRoof(bx - .34, by - .5, bx + .34, by + .5, bz + 1.2, .5, 'y', TL, { over: .28, hip: .5, sag: .35, curl: .1, gap: .16, wall: DK, cap: .08, eave: .08 }); m.glow([bx + .2, by, bz + .8], .8, .6);
      // rakan on the slopes, and along the edge of the court
      const free = (x, y) => !(y > -.95 && y < .7) && !(x < 4.4 && y > -2.4 && y < -.5) && !(y > 1.35 && y < 3.55 && x < 3.6); let n = 0; for (const [j, x] of [2.98, 3.4, 3.82, 4.16].entries()) for (const y of row(-4.9, 3.9 + j * .35, 16)) if (free(x, y) && (j + Math.round(y * 5)) % 3) rakan(x, y + (j % 2) * .2, down(x), 'x', n++ * 5 + j); for (const [j, y] of [4.22, 4.58, 4.94].entries()) for (const x of row(-5.2, 2.8, 14)) if ((Math.round(x * 3) + j) % 4) rakan(x + (j % 2) * .22, y, C * (TY - y) / (TY - SY), 'y', n++ * 3 + j); for (const [i, y] of row(-4.6, -.9, 8).entries()) rakan(2.48, y, C, 'x', i * 5 + 1);
      // the gate at the road: red posts, green boards, a guardian in the dark on each side; its name on a tall stone
      const gx = 5.35, gy = 3.05, W = 1.2, S = .3, E = 2.05, D = 4.55; m.isoBox(D - .2, gy - W - .3, 0, gx + .32, gy + W + .3, S, ST); m.steps('x', gx + .32, gy - .45, gy + .45, 0, 3, S / 3, .45, ST); for (const s of [-1, 1]) { const a = gy + s * .81 - .39, b = a + .78; m.isoBox(D, a, S, gx, b, E, V); m.rect('x', gx, a + .08, S + .06, b - .08, S + .5, GR, { w: 2 }); planks(m, 'x', gx, a + .08, b - .08, S + .06, S + .5, .08); m.rect('x', gx, a + .08, S + .56, b - .08, S + 1.18, GR, { w: 2 }); m.rect('x', gx, a + .16, S + .62, b - .16, S + 1.14, warm('#3f302a'), { w: 2 }); m.light('x', gx, [[a + .16, S + .62], [b - .16, S + .62], [b - .16, S + 1.14], [a + .16, S + 1.14]], .1, { soft: .35 }); m.path([[gx, a + .3, S + .64], [gx, a + .33, S + .9], [gx, a + .39, S + 1.06], [gx, a + .45, S + .9], [gx, a + .48, S + .64]], 2); m.rect('x', gx, a + .06, S + 1.28, b - .06, S + 1.44, PL, { w: 2 }); }
      m.rect('y', gy + 1.2, D + .1, S + .5, gx - .1, S + 1.4, PL, { w: 2 }); m.isoBox(D, gy - W, E - .3, gx, gy + W, E, V, { w: 2 }); m.rect('x', gx, gy - .4, E - .28, gy + .4, E - .06, '#a5422f', { w: 2 }); m.rect('x', D + .02, gy - .4, S, gy + .4, E - .3, warm('#c9b48c'), { w: 2 }); for (const y of [-.24, .24]) m.chochin(gx - .12, gy + y, S + .92, .08, .24, { mat: GD, glow: .8 }); m.hipRoof(D, gy - W, gx, gy + W, E, .68, 'y', '#9a9d98', { over: .24, ends: .34, hip: 0, sag: .42, gap: .12, wall: V, cap: .13, horn: .1, eave: .13, set: .12 }); m.glow([gx + .1, gy, 1.1], 1.3, .7); m.pool(gx + .7, gy, 1, .5);
      for (const [a, b] of [[gy - W - .85, gy - W - .1], [gy + W + .1, gy + W + .62]]) { m.isoBox(gx - .3, a, 0, gx - .24, b, .8, V, { w: 2 }); for (const y of row(a, b, 5).slice(1, -1)) m.draw('x', gx - .24, [[y, .05], [y, .75]], 2); } m.isoBox(5.7, 5.04, 0, 6.06, 5.46, .16, ST, { w: 2 }); m.isoBox(5.78, 5.12, .16, 5.98, 5.38, 1.4, '#a9a59b'); for (const [i, t] of ['愛', '宕', '寺'].entries()) m.sign('x', 5.98, 5.25, 1.06 - i * .25, .19, t, { mat: '#3a3431' });
      for (const [x, y, z, h, r, k] of [[-5.1, -4.9, C + 1.7, 1.9, .6, 3], [-5.2, -3.3, C + 1.7, 1.6, .5, 0], [-1.6, -5.25, C, 4.5, .6, 1], [-.6, -5.25, C, 4.8, .65, 0], [.5, -5.25, C, 4.5, .65, 3], [1.75, -5, C, 3.4, .7, 2], [2.35, -5, C, 2.4, .5, 0], [3.7, -4.9, .5, 2.6, .65, 1], [5.4, -4.7, 0, 2.6, .7, 0], [5.6, -3, 0, 2.3, .65, 2], [5.5, -.2, 0, 1.8, .5, 1], [-5.2, -1.4, C + 1.7, 1.8, .6, 2], [-5.25, 1.7, C + 1.7, 1.7, .55, 0], [-2.2, 3.5, C, 2.1, .5, 2]]) m.tree(x, y, z, h, r, { mat: G[k] });
      for (const [x, y, r] of [[4.7, 5.42, .22], [5.5, .9, .26], [5.2, -1.6, .3], [5.8, -4, .26], [4.7, -3.2, .24]]) m.bush(x, y, r * .55, r, r * .66, { mat: G[1] }); m.cat(1.95, -.95, C, .3);
      m.walker([[6, gy, 0], [5.4, gy, S], [4.6, gy, 0], [4.65, -.12, 0], [2.6, -.12, C], [.6, -.6, C]], { s: .52, coat: '#5f7a8c', secs: 26 }); m.walker([[-2.3, -.9, C], [-.6, -.5, C], [1.9, -.7, C]], { s: .52, coat: '#caa15a', secs: 16, from: .4 }); m.walker([[.6, 3.4, C], [.5, .2, C], [-.3, -.9, C]], { s: .52, coat: '#7a4a68', secs: 18, from: .2 }); m.birds(1, -3, 6.4, 3);
    },
  },

  /* Daikaku-ji, once an emperor's villa, laid out as on the temple's own plan: the Shinden under its great bark roof in front of
     a court of white gravel; the corridor of Murasame, which goes with a right angle at every turn to the hall of the Heart
     Sutra; the Godaido with its deck over the Osawa pond; in the south wall, between the stone stage and the moat, the gate
     for the emperor's messenger; on the left the entrance with a green gable and a white curtain. */
  daikakuji: {
    seed: 82,
    build(m) {
      const TL = '#80868d', BARK = '#a0705a', CU = '#5f9f86', DK = '#54443a', WD = '#8a6a52', PL = '#f4eee1', ST = '#c4bfb2', GD = '#d9ab4a', COR = '#8d9a93', MOSS = { t: '#b3bd78', l: '#a0aa64', r: '#828c50', nt: '#3f5a48', nl: '#34493e', nr: '#283a33' }, GAL = { w: .54, h: .88, r: .2, over: .15, gap: .5, deep: .09, post: DK, floor: WD, rail: .26, line: .2, t: .07 }, FZ = .4;
      m.slab(-6.4, -5, 7.2, 5.1); m.lot([-6.4, -5, 7.2, 5.1], MOSS, { w: 0 });
      // the court of white gravel, raked from side to side; the way in, paved; the moat and the pond
      const court = [[-3.7, 1.5], [-.7, 1.5], [.3, .9], [1.1, -.8], [3.9, -.8], [4, 1.4], [5.5, 1.6], [5.5, 2.7], [4.1, 3.2], [-2.6, 3.2], [-3.7, 2.7]]; m.lot(court, '#f1ede2', { w: 2 }); for (const y of row(-.65, 3.1, 30)) { const X = []; court.forEach((p, i) => { const q = court[(i + 1) % court.length]; if ((p[1] - y) * (q[1] - y) < 0) X.push(p[0] + (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1])); }); X.sort((a, b) => a - b); for (let i = 0; i + 1 < X.length; i += 2) m.path([[X[i] + .1, y, 0], [X[i + 1] - .1, y, 0]], 3); }
      m.lot([-6.4, 1.1, -4.1, 5.1], '#d3cec2', { w: 0 }); m.lot([[-5.6, 1.4], [-4.7, 1.4], [-4.7, 2], [-5.1, 3.2], [-5.1, 5.1], [-6, 5.1], [-6, 3], [-5.6, 2.2]], 'paving', { w: 2 }); for (const y of row(2.2, 4.9, 8)) m.path([[y > 3.1 ? -6 : -5.55 - (y - 2.2) * .4, y, 0], [y > 3.2 ? -5.1 : -4.75 - (y - 2) * .3, y, 0]], 3);
      m.lot([[-4.1, 4.05], [6.1, 4.05], [5.75, 2.4], [6, .4], [5.8, -1.6], [6.3, -3.4], [6.1, -5], [7.2, -5], [7.2, 5.1], [6.3, 5.1], [6.3, 4.7], [-4.1, 4.7]], 'water', { w: 1 }); m.ripples(6.3, -4.8, 7.1, 4.8, 0, 10); m.ripples(-3.9, 4.15, 1.4, 4.6, 0, 5); for (const [x, y, r] of [[5.82, 2.5, .17], [6.02, -.9, .15], [5.9, -1.7, .2], [6.32, -3.4, .22], [6.15, -4.3, .16]]) m.rock(x, y, 0, r, r, '#a9a398');
      /* A hall: a floor on posts with a railing round it, screens over dark lattice between the posts, a door and steps in the
         middle of its south side, a hipped roof with a gable. dark: wooden doors between its white screens */
      const hall = (x0, y0, x1, y1, H, h, mat, o = {}) => {
        const c = (x0 + x1) / 2, v = .36; m.isoBox(x0, y0, 0, x1, y1, FZ - .08, '#6f6258', { w: 2 }); for (const x of row(x0 - v + .06, x1 + v - .06, 6)) m.isoBox(x - .04, y1 + v - .1, 0, x + .04, y1 + v - .02, FZ - .08, WD, { w: 2, cast: false }); for (const y of row(y0, y1 + .1, 4)) m.isoBox(x1 + v - .1, y - .04, 0, x1 + v - .02, y + .04, FZ - .08, WD, { w: 2, cast: false });
        m.isoBox(x0 - v, y0 - v, FZ - .08, x1 + v, y1 + v, FZ, { top: '#b49c84', left: WD, right: WD }); m.isoBox(x0, y0, FZ, x1, y1, H, DK); const top = H - .36;
        for (const [s, k, a, b, n] of [['y', y1, x0, x1, o.n || 5], ['x', x1, y0, y1, o.e || 3]]) { const q = row(a, b, n + 1); for (let i = 0; i < n; i++) { const l = q[i] + .045, r = q[i + 1] - .045, mid = s === 'y' && i === (n - 1) / 2; m.rect(s, k, l, H - .3, r, H - .1, PL, { w: 2 });
          if (mid) { m.rect(s, k, l, FZ, r, top, warm('#c9a77c'), { w: 2 }); m.light(s, k, [[l, FZ], [r, FZ], [r, top], [l, top]], .05, { soft: .9 }); for (const [e, f] of [[l, l + (r - l) * .24], [r - (r - l) * .24, r]]) { m.rect(s, k, e, FZ, f, top, o.dark ? '#5d4b40' : '#4a3c35', { w: 2 }); for (const z of [.3, .7]) m.rect(s, k, e + .02, FZ + (top - FZ) * z, f - .02, FZ + (top - FZ) * z + .07, GD, { w: 0 }); } }
          else { const wood = o.dark && i % 2 === 1; m.rect(s, k, l, FZ + .34, r, top, wood ? '#7d6453' : warm('#f0e8d6'), { w: 2 }); if (!wood) m.light(s, k, [[l, FZ + .34], [r, FZ + .34], [r, top], [l, top]], .1 + .12 * (i % 4), { soft: .75 }); m.draw(s, k, [[(l + r) / 2, FZ + .34], [(l + r) / 2, top]], 2); m.lattice(s, k, l, FZ + .03, r, FZ + .32, 6, { back: '#6d5a4d', lit: false, rows: 3, pen: 3 }); } } }
        const w = o.step || .42; m.steps('y', y1 + v, c - w, c + w, 0, 4, FZ / 4, .5, o.stone || WD); m.rail([[x0 - v + .04, y1 + v - .04, FZ], [c - w, y1 + v - .04, FZ]], .2, { gap: .3, mid: true }); m.rail([[c + w, y1 + v - .04, FZ], [x1 + v - .04, y1 + v - .04, FZ], [x1 + v - .04, y0 - v, FZ]], .2, { gap: .3, mid: true });
        m.hipRoof(x0, y0, x1, y1, H, h, 'x', mat, { over: .46, hip: o.hip || .52, sag: .42, curl: .18, gap: o.gap || .17, wall: o.wall || PL, cap: .15, horn: .1, eave: .12, set: .14, rim: o.rim }); m.glow([c, y1 + .3, .9], 1.2, .5, { core: false }); };
      // behind: the Shoshinden, also under bark; then the Shinden, the largest, with an orange tree and a plum in front of it
      m.isoBox(-4.9, -4.1, 0, -3.3, -2.9, 1.5, DK); m.hipRoof(-4.9, -4.1, -3.3, -2.9, 1.5, 1.05, 'x', BARK, { over: .42, hip: .5, sag: .42, curl: .16, gap: .12, wall: '#8a5a48', cap: .14, horn: .08, eave: .11, set: .12, rim: '#6b5548' });
      hall(-3.7, -1.2, -.95, .85, 1.98, 1.5, BARK, { n: 7, e: 4, dark: true, gap: .12, rim: '#6b5548', wall: '#94624c', step: .5 }); for (const [x, c] of [[-3.35, '#c2bd62'], [-1.2, '#8fae5f']]) { m.isoBox(x - .22, 1.72, 0, x + .22, 2.16, .2, '#e4dfd2', { w: 2 }); m.rail([[x - .24, 2.18, 0], [x + .24, 2.18, 0], [x + .24, 1.7, 0]], .26, { gap: .1 }); m.bush(x, 1.94, .5, .27, .28, { mat: c }); } for (const [x, y] of [[-3.5, 1.95], [-3.32, 2.02], [-3.2, 1.9]]) m.ball(x, y + .1, .52, .035, '#e2963a', { w: 3 });
      // the octagon of the Heart Sutra, 1925, after the Yumedono at Horyu-ji: pale walls, steps, a jewel on its roof
      const ox = 3.5, oy = -4.3; m.cyl(ox, oy, .82, 0, .3, ST, { n: 8, smooth: false, w: 2 }); m.cyl(ox, oy, .54, .3, 1.42, '#e6dfcf', { n: 8, smooth: false }); m.loft(ox, oy, Iso.ring(0, 0, .98, 8), [[1.42, 1], [1.5, .98], [1.7, .6], [2.05, .12]], '#8a9a92', { w: 1 }); m.ball(ox, oy, 2.14, .1, GD, { w: 2 });
      // the hall of the Heart Sutra (Mieido); then the Yasuido and the Godaido, the main hall of today, by the pond
      hall(1.35, -3.2, 3.85, -1.55, 1.92, 1.25, TL, { n: 7, e: 3, step: .46, stone: ST }); for (const x of [1.75, 3.45]) { m.cyl(x, -.55, .16, 0, .14, ST, { n: 6, smooth: false, w: 2 }); m.cyl(x, -.55, .055, .14, .55, '#6f8a80', { n: 8, w: 2 }); m.cyl(x, -.55, .11, .55, .74, '#6f8a80', { n: 6, smooth: false, w: 2 }); m.loft(x, -.55, Iso.ring(0, 0, .19, 6), [[.74, 1], [.86, .2]], '#6f8a80', { w: 2 }); if (x < 2) m.glow([x, -.5, .65], .45, .6); }
      m.isoBox(4.6, -3.1, 0, 5.45, -2.1, 1.4, PL); for (const x of row(4.65, 5.4, 4)) m.isoBox(x - .03, -2.1, 0, x + .03, -2.06, 1.4, DK, { w: 2, cast: false }); for (const y of row(-3.05, -2.13, 4)) m.isoBox(5.45, y - .03, 0, 5.49, y + .03, 1.4, DK, { w: 2, cast: false }); m.isoBox(5.45, -3.1, .55, 5.48, -2.1, .62, DK, { w: 2, cast: false }); m.rect('x', 5.451, -3, .05, -2.18, .5, '#8a7260', { w: 2 }); m.hipRoof(4.6, -3.1, 5.45, -2.1, 1.4, .7, 'x', TL, { over: .36, hip: .5, sag: .36, curl: .12, gap: .17, wall: PL, cap: .11, horn: .06, eave: .1 });
      hall(4.35, -.75, 5.6, .6, 1.72, 1, TL, { n: 5, e: 3, step: .34, wall: '#a5744f' }); m.isoBox(5.95, -.95, FZ - .08, 6.7, .9, FZ, { top: '#c2ad94', left: WD, right: WD }); for (const y of row(-.85, .8, 4)) m.isoBox(6.57, y - .04, 0, 6.65, y + .04, FZ - .08, WD, { w: 2, cast: false }); m.isoBox(6.05, .8, 0, 6.13, .88, FZ - .08, WD, { w: 2, cast: false }); m.rail([[5.95, .86, FZ], [6.66, .86, FZ], [6.66, -.95, FZ]], .22, { gap: .3, mid: true });
      // the corridor of Murasame, turn by turn, and the walks on the far side
      const go = (...P) => { for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], k = .27, x = Math.sign(b[0] - a[0]) * k, y = Math.sign(b[1] - a[1]) * k; m.gallery([a[0] - (i ? x : 0), a[1] - (i ? y : 0), FZ], [b[0] + (i + 2 < P.length ? x : 0), b[1] + (i + 2 < P.length ? y : 0), FZ], COR, GAL); } };
      go([-.58, .6], [.05, .6], [.05, -.55], [.62, -.55], [.62, -1.75], [.98, -1.75]); m.gallery([4.22, -2.6, FZ], [4.6, -2.6, FZ], COR, GAL); m.gallery([4.95, -1.12, FZ], [4.95, -2.05, FZ], COR, GAL); for (const p of [[.05, .6], [.05, -.2], [.62, -.55], [.62, -1.2]]) m.glow([p[0] + .35, p[1] + .35, 1], .7, .8);
      // the entrance: a long tiled house; its porch with a green gable, a cusped eave and a white curtain with two chrysanthemums
      m.isoBox(-6.3, -.7, 0, -4.2, .55, 1.4, PL); for (const x of row(-6.25, -4.25, 6)) m.isoBox(x - .035, .55, 0, x + .035, .59, 1.4, DK, { w: 2, cast: false }); for (const z of [.42, .9]) m.isoBox(-6.3, .55, z, -4.2, .59, z + .06, DK, { w: 2, cast: false }); for (const y of row(-.5, .35, 3)) m.isoBox(-4.2, y - .03, 0, -4.16, y + .03, 1.4, DK, { w: 2, cast: false }); m.hipRoof(-6.3, -.7, -4.2, .55, 1.4, .85, 'x', TL, { over: .28, hip: .4, sag: .3, curl: .08, gap: .17, wall: PL, cap: .13, horn: .08, eave: .1 });
      const gx = -5.2, gh = 1.62; m.isoBox(gx - .55, .4, 0, gx + .55, 1.15, gh, PL); for (const e of [-1, 1]) m.isoBox(gx + e * .55 - .05, 1.1, 0, gx + e * .55 + .05, 1.2, gh, DK, { w: 2 }); m.rect('y', 1.151, gx - .5, 0, gx + .5, 1.2, warm('#6d5444'), { w: 2 }); m.light('y', 1.152, [[gx - .5, 0], [gx + .5, 0], [gx + .5, .7], [gx - .5, .7]], .1, { soft: .7 }); m.patch('y', 1.21, [[gx - .5, .5], [gx - .3, .56], [gx - .12, .68], [gx, .8], [gx + .12, .68], [gx + .3, .56], [gx + .5, .5], [gx + .5, 1.4], [gx - .5, 1.4]], warm('#fdfbf4', .1), { w: 2 }); for (const x of [-.27, .27]) { m.patch('y', 1.212, Iso.ring(gx + x, .86, .125, 14), '#4a4340'); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4; m.draw('y', 1.214, [[gx + x - .1 * Math.cos(a), .86 - .1 * Math.sin(a)], [gx + x + .1 * Math.cos(a), .86 + .1 * Math.sin(a)]], 3); } }
      m.hipRoof(gx - .6, -.1, gx + .6, 1.15, gh, .82, 'y', CU, { over: .26, hip: .34, sag: .3, curl: .08, gap: .16, wall: '#94624c', cap: .12, horn: .08, eave: .09, set: .12, rim: '#4a8570' }); m.karahafu(1.1, 1.46, gx, .95, gh - .08, .22, CU, { t: .08, rim: '#4a8570', gold: GD, gap: .15, set: .1 }); m.glow([gx, 1.4, .7], 1, .6); m.pool(gx, 2, 1, .5);
      // the stage: a floor of stone on a bank of moss, steps on the north and the south
      const sx = 2.6, sy = 1.2; m.loft(sx, sy, [[-1.2, -.85], [1.2, -.85], [1.2, .85], [-1.2, .85]], [[0, 1], [.2, .84]], MOSS, { w: 2 }); m.isoBox(sx - .85, sy - .52, .2, sx + .85, sy + .52, .29, '#a39c92', { w: 2 }); m.grid(sx - .85, sy - .52, sx + .85, sy + .52, .292, .34, .26); m.steps('y', sy + .52, sx - .3, sx + .3, 0, 4, .0725, .5, ST); m.onto(sx - .85, sy - .52, sx + .85, sy + .52, .29);
      // the south wall and the wall beside the way in: plaster with white lines on stones, tiles on top
      const wall = (a, b) => { m.isoBox(a, 3.5, 0, b, 3.72, .7, '#e8d6a8'); m.rect('y', 3.72, a, 0, b, .12, ST, { w: 2 }); for (const z of [.26, .38, .5]) m.draw('y', 3.72, [[a, z], [b, z]], 3); m.tileRoof(a, 3.5, b, 3.72, .7, .18, 'x', TL, { over: .13, gap: .15, wall: PL, cap: .05 }); }; m.isoBox(-4.1, 1.7, 0, -3.88, 3.6, .7, '#e8d6a8'); m.rect('x', -3.88, 1.7, 0, 3.5, .12, ST, { w: 2 }); m.tileRoof(-4.1, 1.7, -3.88, 3.72, .7, .18, 'y', TL, { over: .13, gap: .15, wall: PL, cap: .05 }); wall(-4.1, 1.85); wall(3.35, 5.6);
      // the messenger's gate: dark wood and gold, a gabled roof with a cusped eave to both sides; the stone bridge before it
      m.columns([[2.02, 3.34], [3.18, 3.34], [2.02, 3.88], [3.18, 3.88]], .065, 0, 1.4, DK, { cap: 0 }); m.isoBox(2, 3.54, 0, 3.2, 3.66, 1.4, DK, { w: 2 }); for (const [a, b] of [[2.1, 2.59], [2.61, 3.1]]) { m.rect('y', 3.66, a, .04, b, 1.02, '#6b5245', { w: 2 }); m.rect('y', 3.661, a + .05, .72, b - .05, .94, GD, { w: 2 }); m.patch('y', 3.662, Iso.ring((a + b) / 2, .83, .085, 12), '#f3e3ae', { w: 2 }); m.draw('y', 3.662, [[a, .4], [b, .4]], 2); } m.isoBox(1.9, 3.3, 1.3, 3.3, 3.94, 1.42, DK, { w: 2 });
      m.hipRoof(2, 3.2, 3.2, 4.02, 1.42, .55, 'x', '#93a09b', { over: .2, ends: .3, hip: 0, sag: .3, curl: .06, gap: .14, wall: DK, cap: .13, horn: .08, eave: .1, rim: '#6d7a76' }); m.karahafu(3.66, 4.28, 2.6, 1.7, 1.38, .42, '#93a09b', { t: .11, rim: '#6d7a76', gold: GD, wall: DK, gap: .14, set: .16 }); for (const x of [-.66, .66]) m.rect('y', 4.285, 2.6 + x - .1, 1.31, 2.6 + x + .1, 1.38, GD, { w: 0 }); m.glow([2.6, 4, .8], 1, .5);
      m.extrude('x', [[3.95, 0], [4.05, .1], [4.38, .18], [4.7, .1], [4.8, 0]], 2.2, 3, { side: '#d6d1c5', end: ST }, { smooth: true }); for (const x of [2.2, 3]) { m.rail([[x, 4, .06], [x, 4.38, .18], [x, 4.76, .06]], .24, { gap: .36, mid: true }); for (const y of [4, 4.76]) m.isoBox(x - .05, y - .05, 0, x + .05, y + .05, .36, ST, { w: 2, cast: false }); }
      // the low, wide pine beside the way in; pines round the court, trees behind
      for (const [x, y, z, a, b] of [[-4.5, 1.9, .3, .4, .28], [-4.55, 2.4, .36, .46, .32], [-4.6, 2.95, .34, .46, .3], [-4.5, 3.4, .24, .38, .24]]) m.bush(x, y, z, a, b, { mat: '#8aa65a' }); for (const [x, y, h, r, k] of [[-3.1, 3.05, 1.3, .6, 1], [4.9, 2.55, 1.35, .6, -1], [.5, 2.95, 1.1, .5, -1], [.75, .4, 1, .45, 1]]) cloudPine(m, x, y, 0, h, { lean: k, mat: '#6f9160' });
      for (const [x, y, h, r, k] of [[-6, -4.3, 2.7, .6, 0], [-5.4, -2.5, 2, .55, 1], [-2.1, -4.6, 2.8, .65, 1], [-.9, -4.4, 2.6, .6, 0], [.3, -4.7, 2.7, .6, 2], [1.4, -4.75, 2.6, .55, 1], [4.7, -4.6, 2.5, .6, 0], [5.6, -4.2, 2.2, .55, 1], [-.5, -2.7, 1.5, .5, 2]]) m.tree(x, y, 0, h, r, { mat: ['#7d9a62', '#6f8f5c', '#9dba68'][k] }); for (const [x, y, r] of [[1.55, 3.2, .22], [3.7, 3.25, .24], [-2.1, 3.3, .22], [3.95, -.3, .22]]) m.bush(x, y, r * .5, r, r * .7, { mat: '#8aa65a' });
      m.walker([[-.55, .6, FZ], [.05, .6, FZ], [.05, -.55, FZ], [.62, -.55, FZ], [.62, -1.6, FZ]], { s: .5, coat: '#5f7a8c', secs: 15, from: .2 }); m.walker([[-5.6, 5], [-5.5, 3], [-5.1, 1.7]], { s: .52, coat: '#7a4a68', secs: 16, from: .3 }); m.walker([[-5.3, 5], [-5.3, 3.1], [-5, 1.75]], { s: .52, coat: '#e6e0d3', secs: 16, from: .34 }); m.walker([[-3.8, 4.9], [6.1, 4.9]], { s: .52, coat: '#caa15a', secs: 30 }); m.walker([[6.15, -.7, FZ], [6.5, .6, FZ]], { s: .5, coat: '#d9a13a', secs: 12 }); m.birds(1, -3, 4.6, 3);
    },
  },

  /* The river path under Mount Kameyama: an old hut of smoked boards on the way, with a lattice door, two wooden signs, a
     fence of bamboo and a row of pink lanterns under its eaves; on the left the wide green Oi river with its roofed boats. */
  kamenoo: {
    seed: 83,
    build(m) {
      const BD = '#5b483d', DK = '#3f3431', PO = '#d0ba85', TL = '#83817e', ST = '#b3ada1', G = ['#7d9a62', '#8fae5f', '#6f8f5c', '#a9c26f'], P = .5, WT = { t: '#9dbba0', l: '#8fb0a0', r: '#7a9a8f', nt: '#2b4a55', nl: '#233c46', nr: '#1b2e37' };
      m.slab(-5.2, -4.4, 4.8, 5); m.lot([-5.2, 2.3, 4.8, 5], WT, { w: 0 }); m.ripples(-4.9, 2.7, 4.6, 4.9, 0, 18);
      // the bank: a path along the river, its edge of grass and stone; the hill behind
      m.isoBox(-5.2, -4.4, 0, 4.8, 1.9, P, { top: '#c9c3b4', left: ST, right: ST }); m.onto(-5.2, -4.4, 4.8, 1.9, P); rubble(m, 'x', 4.8, -4.4, 1.9, .03, P - .03); m.extrude('x', [[1.9, 0], [2.35, 0], [1.9, P]], -5.2, 4.8, { side: '#a3b56a', end: ST }); m.rect('z', P, -5.2, 1.6, 4.8, 1.9, 'grass', { w: 2 }); m.rect('z', P, -5.2, -4.4, 4.8, -2.9, 'grass'); for (const x of row(-4.9, 4.5, 13)) m.bush(x + (m.rnd() - .5) * .4, 2.02, P - .08, .26 + m.rnd() * .12, .16, { mat: G[1 + Math.floor(m.rnd() * 3)], plain: true });
      // the hut: a low roof over dark boards, green sheet metal and a hedge towards the river
      const X0 = -3.5, X1 = 2.1, B = -2.9, F = -.3, H = P + 2.5; m.isoBox(X0, B, P, X1, F, H, BD); planks(m, 'y', F, X0, X1, P, H, .15); m.rect('y', F, -.6, P, 1, H - .2, '#4f6b52', { w: 2 }); planks(m, 'y', F, -.6, 1, P, H - .2, .2); m.windowBand('y', F, -2.9, P + .95, -1.1, P + 1.65, { n: 5, bars: [.5], wall: BD, late: .1, lit: 1 });
      m.tileRoof(X0, B, X1, F, H, 1.1, 'x', TL, { over: .42, gap: .22, wall: BD, cap: .1 }); planks(m, 'x', X1, B, F, H, H + .02, .15);
      // the front: a wide lattice door with a dark foot, a lamp, the boards with the two names, a towel on a peg
      for (const y of row(B, F, 4)) m.isoBox(X1, y - .06, P, X1 + .06, y + .06, H, DK, { w: 2, cast: false }); m.isoBox(X1, B, H - .22, X1 + .08, F, H - .1, DK, { w: 2, cast: false }); for (const [a, b] of [[-2.76, -2.06], [-2.04, -1.34]]) { m.rect('x', X1 + .01, a, P + .02, b, P + .72, DK, { w: 2 }); m.lattice('x', X1 + .01, a, P + .74, b, H - .24, 5, { back: warm('#8d6a4b'), rows: 6, late: .05, soft: .9 }); } m.rect('x', X1 + .01, -1.24, P, -.38, H - .24, BD, { w: 2 }); planks(m, 'x', X1 + .01, -1.24, -.38, P, H - .24, .12); m.steps('x', X1 + .06, -2.62, -1.3, P, 1, .1, .42, ST); 
      const sg = (y, z0, z1, text, t) => { m.isoBox(X1 + .06, y - .14, z0, X1 + .11, y + .14, z1, '#dcb67a', { w: 1, cast: false }); [...text].forEach((c, i) => m.sign('x', X1 + .11, y, z1 - t * .8 - i * t, t * .7, c, { mat: '#2f2a27' })); }; sg(-.5, P + .85, P + 1.95, '松籟庵', .33); sg(-1.24, P + .5, P + 1.85, '嵐山祐斎亭', .25); m.lamp('x', X1 + .08, -.95, H - .3, { r: 1 }); m.pool(X1 + 1, -1.6, 1.3, .6);
      // pink lanterns under the eaves
      for (const [i, x] of row(X0 + .1, X1 - .2, 11).entries()) m.chochin(x, F + .5, H - .98, .15, .4, { mat: warm('#ee8fa6'), late: .03 * i, soft: .95, ribs: 2 }); m.path([[X0 - .1, F + .5, H - .5], [X1 + .1, F + .5, H - .5]], 2); m.glow([-1.6, F + .5, H - .4], 1.5, .4, { core: false }); m.glow([.6, F + .5, H - .4], 1.5, .4, { core: false });
      // the bamboo fence at the corner and the hedge along the path
      const fy = .15; for (const x of row(.65, 2.05, 9)) m.beam([x, fy, P], [x, fy, P + .85], .08, PO, { w: 2 }); for (const z of row(.12, .75, 5)) m.beam([.6, fy + .04, P + z], [2.1, fy + .04, P + z], .078, PO, { w: 2 }); m.hedge(X0 - .1, 0, .55, .35, P, .55, { mat: G[1] }); for (const x of row(-3.4, 2.2, 15)) m.rock(x, .5, P, .13, .1, '#aaa498');
      m.beam([-4.3, .4, P], [-4.3, .4, P + 3.8], .1, '#6f5c4c'); m.beam([-4.3, .05, P + 3.55], [-4.3, .75, P + 3.55], .07, '#6f5c4c'); m.isoBox(-4.4, .45, P + 2.7, -4.18, .67, P + 3.05, 'steel', { w: 2 }); m.lamp('y', .45, -4.3, P + 2.3, { r: 1.2 }); m.pool(-4.2, .9, 1.2, .45);
      for (const [x, y, h, r, k] of [[-4.6, -4, 4, .9, 0], [-3.3, -4.1, 4.6, .95, 2], [-1.9, -4.1, 4.9, 1, 1], [-.5, -4.1, 5, 1, 0], [.9, -4.1, 4.8, 1, 2], [2.3, -4.1, 4.4, .95, 1], [3.7, -4, 4, .9, 0], [-4.6, -2.7, 3.3, .8, 1], [-4.3, -1.4, 2.6, .65, 3], [3.9, -2.9, 2.8, .7, 3], [4.4, -1.7, 1.9, .5, 1]]) m.tree(x, y, P, h, r, { mat: G[k] }); for (const [x, y, r] of [[-4.6, -.4, .42], [-3.8, -.3, .36], [3.7, -2, .34], [4.4, -.6, .3]]) m.bush(x, y, P + r * .55, r, r * .7, { mat: G[1] });
      m.vehicle('boat', [[-4.3, 3.4], [3.9, 3.4]], { s: 1.05, mat: '#a9714c', secs: 30, from: .5 }); m.vehicle('boat', [[3.6, 4.45], [-4.2, 4.45]], { s: .9, mat: '#8a6a52', secs: 34, from: .15 });
      m.walker([[-4.9, 1.05, P], [4.5, 1.05, P]], { s: .95, coat: '#5f7a8c', secs: 26, from: .3 }); m.walker([[-4.9, .85, P], [4.5, .85, P]], { s: .95, coat: '#caa15a', secs: 26, from: .36 }); m.walker([[4.5, 1.3, P], [-4.9, 1.3, P]], { s: .95, coat: '#b8735c', secs: 30, umbrella: '#e6e2d8' }); m.birds(-1, 1, 5.4, 4);
    },
  },

  /* Snow Peak Land Station Kyoto Arashiyama: an old inn of 1926 with black tiles and ochre walls, and in its yard a golden
     tarp on black poles over folding chairs and low tables. Bamboo along the way in, a lane with its power pole beside it. */
  snowpeak: {
    seed: 84,
    build(m) {
      const TL = '#5d6269', OC = '#d9c193', PL = '#f0e9da', DK = '#54443a', SAND = '#dbc79b', TP = { t: '#e8b64c', l: '#dfa93e', r: '#c08f33', nt: '#6b5433', nl: '#5d4a30', nr: '#4a3c2a' }, TB = '#b98a68', BK = '#3a3836', CO = '#c9c5bb', G = ['#8fae5f', '#7d9a62', '#a9c26f'];
      m.slab(-5.2, -5, 5, 5); m.lot([-5.2, -5, 5, 5], SAND, { w: 0 }); m.lot([-5.2, 4, 5, 5], 'road', { w: 1 }); m.lot([3.3, -5, 5, 4], 'road', { w: 2 }); m.path([[-5.2, 4.2, 0], [5, 4.2, 0]], 2); for (let i = 0; i < 25; i++) for (let j = 0; j < 3; j++) { const x = -5.2 + i * .34, y = 2.98 + j * .34, k = (i * 7 + j * 5 + (i * j) % 3) % 4; m.lot([x, y, x + .34, y + .34], ['#8d8f92', '#d8d5cd', '#6f7276', '#c2bfb7'][k], { w: 0 }); } m.path([[-5.2, 2.98, 0], [3.3, 2.98, 0]], 2); m.path([[-5.2, 4, 0], [3.3, 4, 0]], 2);
      // the old house: a wide gable to the street, an upper floor set back under its own roof
      const F = -1.25; m.isoBox(-4.2, -4.6, 0, 1.2, F, 1.75, OC); m.isoBox(-3, -4.5, 1.75, .9, -2.3, 3.35, OC); for (const x of [-4.2, -2.85, -1.5, -.15, 1.2]) m.isoBox(x - .06, F, 0, x + .06, F + .05, 1.75, DK, { w: 2, cast: false }); m.rect('y', F, -2.75, 0, -1.6, 1.55, '#efe3c4', { w: 2 }); m.rect('y', F, -1.38, .02, -.27, 1.45, warm('#d8b27c'), { w: 1 }); m.light('y', F, [[-1.38, .02], [-.27, .02], [-.27, 1.45], [-1.38, 1.45]], .1, { soft: .85 }); for (const x of [-1.1, -.82, -.55]) m.draw('y', F, [[x, .02], [x, 1.45]], 2); m.windowBand('y', F, -3.95, .5, -3.1, 1.4, { n: 3, bars: [.5], wall: OC, late: .2 }); m.windowBand('y', F, .05, .5, 1, 1.4, { n: 3, bars: [.5], wall: OC, late: .3 }); m.windowBand('x', 1.2, -4.1, .5, -3, 1.4, { n: 4, wall: OC, late: .4 }); m.windowBand('x', 1.2, -2.5, .5, -1.7, 1.4, { n: 3, wall: OC, late: .2 });
      m.windowBand('y', -2.3, -2.6, 2.45, -.4, 3.12, { n: 7, wall: OC, late: .2 }); m.windowBand('x', .9, -4, 2.45, -2.7, 3.12, { n: 4, wall: OC, late: .5 }); m.hipRoof(-3, -4.5, .9, -2.3, 3.35, 1, 'x', TL, { over: .5, hip: .55, sag: .2, curl: .06, gap: .2, wall: PL, cap: .13, horn: .08, eave: .1, set: .12 }); m.tileRoof(-4.2, -4.6, 1.2, F, 1.75, 1.35, 'y', TL, { over: .46, gap: .24, wall: PL, cap: .1 }); m.isoBox(-1.6, F, 1.75, -1.4, F + .04, 2.95, DK, { w: 2, cast: false }); m.isoBox(-3.4, F, 1.98, .4, F + .05, 2.1, DK, { w: 2, cast: false });
      // the tarp: a ridge between two poles, four corners pulled down by ropes
      const A = [-3.5, 1, 2.35], Z = [.55, .9, 2.35], c = [[-4.6, 2, 1.5], [-1.5, 2.25, 1.28], [1.5, 1.95, 1.5], [1.45, -.35, 1.6], [-1.5, -.6, 1.4], [-4.45, -.3, 1.6]], mid = [-1.5, .95, 2.14]; const tri = (a, b, d, mt = TP) => m.face([a, b, d], mt, { out: [0, 0, 1], w: 3 }); tri(A, c[0], c[5]); tri(A, c[0], c[1]); tri(A, c[1], mid); tri(mid, c[1], Z); tri(Z, c[1], c[2]); tri(Z, c[2], c[3]); tri(A, c[5], c[4]); tri(A, c[4], mid); tri(mid, c[4], Z); tri(Z, c[4], c[3]);
      m.path([...c, c[0]], 1); m.path([A, mid, Z], 2); m.casts.push([c.map(p => p.slice(0, 2)), 1.7, 1.8]); for (const [a, b] of [[c[0], c[1]], [c[1], c[2]]]) m.face([a, b, [b[0], b[1] - .22, b[2] + .13], [a[0], a[1] - .22, a[2] + .13]], TB, { out: [0, 0, 1], on: true, w: 2 });
      m.beam([-3.5, 1, 0], A, .085, BK, { w: 2 }); m.beam([.55, .9, 0], Z, .085, BK, { w: 2 }); for (const [a, b] of [[c[0], [-5, 2.7, 0]], [c[2], [2.2, 2.6, 0]], [c[1], [-1.5, 2.85, 0]], [c[3], [2.2, -.8, 0]]]) m.path([a, b], 2); for (const p of [[-3.5, 1], [.55, .9]]) { m.chochin(p[0], p[1] + .16, 1.25, .09, .24, { mat: warm('#f5ecd8'), cap: '#6f7477', glow: 1.3 }); m.pool(p[0] + .3, p[1] + .6, 1.3, .55); } for (const x of [-3.6, -1.4, .9]) m.pool(x, 1.7, 1.5, .6);
      // the folding chairs round low tables
      const chair = (x, y, d, col) => { const [ax, ay] = d, bx = -ay, by = ax, q = (a, b, z) => [x + ax * a + bx * b, y + ay * a + by * b, z]; for (const s of [-1, 1]) { m.path([q(-.17, s * .17, 0), q(.17, s * .17, .3)], 2); m.path([q(.17, s * .17, 0), q(-.17, s * .17, .3)], 2); m.beam(q(-.2, s * .19, .4), q(.17, s * .19, .4), .07, 'wood', { w: 1 }); } m.face([q(-.17, -.17, .24), q(-.17, .17, .24), q(.17, .17, .28), q(.17, -.17, .28)], col, { both: true, w: 2 }); m.face([q(-.19, -.17, .26), q(-.19, .17, .26), q(-.27, .17, .66), q(-.27, -.17, .66)], col, { both: true, w: 2 }); };
      const tb = (x, y) => { for (const [a, b] of [[-.3, -.18], [.3, -.18], [-.3, .18], [.3, .18]]) m.path([[x + a, y + b, 0], [x + a, y + b, .3]], 2); m.isoBox(x - .36, y - .24, .3, x + .36, y + .24, .35, '#b9784f', { w: 2 }); m.cyl(x + .1, y, .045, .35, .44, 'white', { n: 10, w: 2, cast: false }); }; const cl = ['#cdb48a', '#4a4743', '#e6e0d2', '#a98a66'];
      for (const [i, [x, y]] of [[-4.05, 1.55], [-2.55, 1.6], [-1, 1.75], [.35, 1.5], [1.75, 1.1], [2.1, 2.3]].entries()) { tb(x, y); chair(x - .02, y - .52, [0, 1], cl[i % 4]); chair(x + .02, y + .55, [0, -1], cl[(i + 2) % 4]); if (i % 3 === 1) m.sit(x, y - .5, .28, .6, ['#5f7a8c', '#8c5f6a'][i > 2 ? 1 : 0]); }
      // a wall of ribbed concrete along the street, a rock, the boards at the way in, stepping stones
      m.isoBox(-5.1, 2.72, 0, -2.6, 2.9, .72, CO); planks(m, 'y', 2.9, -5.1, -2.6, 0, .72, .11); for (const x of [-3.5, -3.15]) m.rect('y', 2.905, x - .12, .28, x + .12, .58, ['#4f7f9c', '#e6e0d2'][x < -3.3 ? 0 : 1], { w: 2 }); m.rock(-2.2, 2.6, 0, .34, .24, '#b5aea2'); m.bush(-4.8, 2.4, .2, .4, .26, { mat: G[0] });
      m.lot([1.15, -1.2, 1.95, 2.95], '#bdb8ac', { w: 2 }); m.grid(1.15, -1.2, 1.95, 2.95, 0, .8, .4); for (const [x, y, c1, c2] of [[2.62, 2.6, '#3f3b39', '#d97b3f'], [2.95, 2.35, '#4f93b0', '#e9c65a']]) { m.isoBox(x - .24, y - .03, .06, x + .24, y + .03, 1.12, BK, { w: 1 }); m.rect('y', y + .03, x - .2, .12, x + .2, .62, c2, { w: 2 }); m.rect('y', y + .03, x - .2, .62, x + .2, 1.06, c1, { w: 2 }); m.light('y', y + .031, [[x - .2, .12], [x + .2, .12], [x + .2, 1.06], [x - .2, 1.06]], .1, { soft: .35 }); } m.isoBox(3.12, 1.7, 0, 3.32, 2.95, .8, CO); m.sign('x', 3.32, 2.32, .46, .15, 'snow peak', { mat: '#4a4743' });
      m.tree(2.45, -.9, 0, 4.6, .55, { kind: 'bamboo', n: 5 }); m.tree(2.7, .3, 0, 4.3, .5, { kind: 'bamboo', n: 5 }); m.tree(2.6, -2.3, 0, 4.4, .55, { kind: 'bamboo', n: 4 }); m.tree(-4.7, -.4, 0, 3, .4, { kind: 'bamboo', n: 3 }); for (const [x, y, r, k] of [[2.3, .9, .3, 1], [2.9, 1.2, .3, 0], [1.7, -1.6, .34, 1], [2.5, -3.4, .4, 0], [-4.8, .5, .3, 2]]) m.bush(x, y, r * .6, r, r * .75, { mat: G[k] }); m.tree(2.4, -4.3, 0, 2.6, .7, { mat: G[1] });
      // the lane: a white wall, the pole with its transformer and wires
      m.isoBox(4.7, -5, 0, 4.95, 2.6, .85, PL); m.tileRoof(4.7, -5, 4.95, 2.6, .85, .14, 'y', TL, { over: .08, gap: .22, wall: PL, cap: .05 }); const p = [3.5, 3.35]; m.beam([...p, 0], [...p, 5.6], .13, '#a9a49a', { w: 2 }); for (const z of [5.35, 5.05]) m.beam([p[0] - .5, p[1], z], [p[0] + .5, p[1], z], .07, 'steel'); m.cyl(p[0] + .22, p[1] + .1, .16, 4.1, 4.55, 'steel', { n: 14, w: 2 }); for (const k of [-.45, 0, .45]) { m.path([[p[0] + k, p[1], 5.38], [p[0] + k - .02, -.8, 5.12], [p[0] + k, -4.5, 5.38]], 2); } m.beam([p[0], -4.5, 0], [p[0], -4.5, 5.6], .13, '#a9a49a', { w: 2 }); m.beam([p[0] - .5, -4.5, 5.35], [p[0] + .5, -4.5, 5.35], .07, 'steel'); m.path([[p[0], p[1], 5.05], [2.2, .4, 3.9], [.75, -2.4, 3.4]], 2); m.lamp('y', p[1] + .06, p[0], 3.3, { r: 1.3 }); m.pool(p[0], p[1] + .5, 1.2, .5);
      m.cyclist([[-5, 4.55], [4.8, 4.55]], { s: .95, secs: 12, coat: '#5f7a8c' }); m.walker([[4.1, 3.4], [4.1, -4.6]], { s: .8, coat: '#caa15a', secs: 20 }); m.walker([[-5, 3.4], [1.5, 3.4], [1.55, .4]], { s: .8, coat: '#b8735c', secs: 24, from: .35 }); m.vehicle('car', [[4.2, 4.72], [-4.4, 4.72]], { s: 1.15, mat: '#efece4', secs: 11, from: .55 }); m.birds(-1, -3, 5.4, 3);
    },
  },

  /* Three HORSES, a cafe on the ground floor of a block of flats where the Shirakawa meets the Lake Biwa canal: bare grey plaster, black
     window frames under a dark awning, long tables of slate and oak on the terrace, balconies of pale green glass above. The great
     torii of Heian Shrine stands across the water, so it is seen here as people see it from the lane: in the cafe's glass. */
  threehorses: {
    seed: 98,
    build(m) {
      const TN = '#c4ae92', CC = '#c9cac5', GY = '#c3c5c3', BK = '#34373a', GL = '#a9d2ca', SL = '#5c6468', OAK = '#b98250', PK = '#cdb3a0', PV = '#e3ddd1', AS = '#b9b6b0', DK = '#4d4a47', ST = '#c6bfb2', G = ['#a9c26f', '#8fae5f', '#7d9a62'], WT = { t: '#9dbba0', l: '#8fb0a0', r: '#7a9a8f', nt: '#2b4a55', nl: '#233c46', nr: '#1b2e37' };
      const E = .3, P = .58, F = -1.1, B = -3.3, L = -4.1, R = 2.9, H = P + 2.45, U = .84, z = k => H + k * U, T = z(4), Q = F + .45;
      // the river, low between its banks, and the bridge that carries the street
      m.slab(-4.7, -3.8, 4.8, 4.1); m.lot([-4.7, 2.95, 3.5, 4.1], WT, { w: 0 }); m.ripples(-4.4, 3.2, 3.3, 4, 0, 12); m.isoBox(-4.7, -3.8, 0, 4.8, 2.95, E, { top: '#d6cfc1', left: ST, right: ST }); m.isoBox(3.5, 2.95, 0, 4.8, 4.1, E, { top: AS, left: ST, right: ST }); m.onto(-4.7, -3.8, 4.8, 2.95, E); rubble(m, 'y', 2.95, -4.7, 3.5, .02, E - .02);
      m.rect('z', E, -4.7, 1.8, 3.6, 2.8, AS, { w: 2 }); m.rect('z', E, 3.6, -3.8, 4.8, 4.1, AS, { w: 2 }); for (let y = -3.5; y < 3.8; y += .9) m.rect('z', E, 4.17, y, 4.23, y + .45, '#efe9dc'); m.rail([[3.55, 2.95, E], [3.55, 4.05, E]], .42, { gap: .3, mid: true, mat: 'iron' });
      // the flats: tiles the colour of sand, thin eaves, a dark hall on the ground floor
      m.isoBox(L, B, E, R, F, T, TN); m.windowBand('y', F, L + .12, P + .04, -2.4, H - .2, { n: 4, rows: 2, bars: [.72], deep: .06, late: .1, glass: '#8a9a98' });
      for (let k = 0; k < 4; k++) {
        const a = z(k); m.isoBox(-.95, F, a - .1, R - .32, Q, a, '#e6e1d6', { w: 2 }); m.windowBand('y', F, -.75, a + .05, 2.45, a + .72, { n: 5, deep: .04, lit: .5, late: .25 + k * .1 }); m.isoBox(-.95, Q - .04, a, R - .32, Q, a + .38, GL, { w: 2 }); for (const x of row(-.4, 2.05, 5)) m.draw('y', Q + .001, [[x, a], [x, a + .38]], 3);
        for (const [i, x] of [-3.95, -2.95, -1.95].entries()) if ((i + k) % 2) m.windowBand('y', F, x, a + .26, x + .72, a + .64, { n: 2, deep: .05, lit: .45, late: .3 }); else { m.windowBand('y', F, x, a + .12, x + .72, a + .68, { n: 2, deep: .06, lit: .5, late: .4 }); m.isoBox(x - .04, F, a + .06, x + .76, F + .1, a + .36, GL, { w: 2 }); }
        m.windowBand('x', R, -1.6, a + .3, -1.32, a + .54, { n: 1, deep: .05, lit: .3 }); if (k) { m.windowBand('x', R, -2.95, a + .1, -1.95, a + .72, { n: 3, deep: .04, lit: .4 }); m.isoBox(R, -3.05, a - .06, R + .34, -1.85, a + .36, CC, { w: 2 }); m.draw('x', R + .341, [[-3.05, a + .16], [-1.85, a + .16]], 3); } else { m.rect('x', R, -3, a, -1.9, a + .6, DK, { w: 2 }); }
      }
      m.isoBox(-1.1, F, H, -.95, Q, T, TN, { w: 2 }); m.isoBox(R - .32, F, P, R, Q, T, TN); m.isoBox(L - .15, F, z(1) - .08, R + .2, Q + .28, z(1) - .02, '#d9d6cd', { w: 2 }); m.isoBox(R, B, z(1) - .08, R + .3, Q + .28, z(1) - .02, '#d9d6cd', { w: 2 }); m.isoBox(L - .25, B - .2, T, R + .42, Q + .25, T + .12, '#d9d3c6'); m.onto(L - .25, B - .2, R + .42, Q + .25, T + .12);
      m.isoBox(-2.9, -2.9, T + .12, -1.6, -1.95, T + .6, '#d3cbbb'); m.isoBox(.4, -2.8, T + .12, 2, -1.95, T + .46, '#bfc2c1', { w: 1 }); for (let i = 1; i < 6; i++) m.draw('y', -1.949, [[.4 + i * .267, T + .14], [.4 + i * .267, T + .44]], 3);
      // the terrace of pale stone, its steps to the lane
      m.isoBox(L, F, E, 3.25, 1.25, P, { top: PV, left: PK, right: PK }); m.onto(L, F, 3.25, 1.25, P); m.grid(L, F, 3.25, 1.25, P, .62, .4); m.steps('y', 1.25, -1.75, -.05, E, 3, .093, .42, { top: PV, left: PK, right: PK });
      // the cafe: grey plaster with its name, a window, the glass door and the wall of glass
      const V = F + .002; m.rect('y', V, -2.2, P, R - .32, H - .1, GY, { w: 2 });
      m.sign('y', V, -1.62, P + 1.12, .17, 'Three', { mat: '#5b5f61', font: 'Georgia, serif', weight: 400 }); m.sign('y', V, -1.62, P + .88, .17, 'HORSES', { mat: '#5b5f61', font: 'Georgia, serif', weight: 700, gap: .04 }); m.draw('y', V + .002, [[-2.06, P + .96], [-1.2, P + .96]], 2);
      const pane = (a, c, b, d) => { m.rect('y', V, a - .04, c - .04, b + .04, d + .04, BK, { w: 2 }); m.rect('y', V + .002, a, c, b, d, { t: '#7d8f8f', l: '#7d8f8f', r: '#7d8f8f', nt: '#e2a159', nl: '#e2a159', nr: '#e2a159' }); m.light('y', V + .004, [[a, c], [b, c], [b, d], [a, d]], .04, { soft: .95 }); };
      pane(-.86, P + .52, -.36, P + 1.5); pane(-.16, P + .06, .22, P + 1.62); m.rect('y', V + .003, -.16, P + .72, .22, P + .77, BK); pane(.34, P + .06, 1.2, P + 1.62); pane(1.28, P + .06, 2.28, P + 1.62);
      // the torii in the glass, half lost in the leaves
      const tx = 1.36, tz = P + .42, red = '#d9583a', V2 = V + .006; for (const x of [.16, .62]) m.rect('y', V2, tx + x, tz - .3, tx + x + .09, tz + .68, red); m.rect('y', V2, tx + .06, tz + .46, tx + .81, tz + .52, red); m.rect('y', V2, tx + .41, tz + .52, tx + .46, tz + .68, red); m.patch('y', V2, [[tx - .04, tz + .78], [tx + .22, tz + .68], [tx + .65, tz + .68], [tx + .91, tz + .78], [tx + .9, tz + .87], [tx + .6, tz + .78], [tx + .27, tz + .78], [tx - .03, tz + .87]], red); for (const [a, b, q] of [[-.02, -.06, .1], [.38, -.12, .12], [.78, -.04, .1]]) m.patch('y', V2 + .001, Iso.ring(tx + a + .06, tz + b, q, 12), '#8fa77c');
      m.extrude('x', [[F, H - .02], [F + .62, H - .2], [F + .62, H - .27], [F, H - .12]], -.2, 2.42, BK);
      // the tables: slate on legs of oak, two iced coffees; people in the shade
      const bench = (x0, x1, y0, y1, h) => { m.isoBox(x0, y0, h - .07, x1, y1, h, SL, { w: 2 }); for (const x of [x0 + .16, x1 - .16]) for (const y of [y0 + .05, y1 - .05]) m.beam([x, y, P], [x, y, h - .07], .06, OAK, { w: 2 }); m.beam([x0 + .16, (y0 + y1) / 2, P + .12], [x1 - .16, (y0 + y1) / 2, P + .12], .05, OAK, { w: 2 }); };
      bench(.62, 1.98, -.98, -.74, P + .34); m.sit(.82, -.86, P + .34, .82, '#3d4347', { front: true }); m.sit(1.24, -.86, P + .34, .82, '#f4f1ea', { front: true, legs: '#6f8fa8' }); bench(.6, 2, -.6, -.12, P + .56); bench(.62, 1.98, .06, .3, P + .34); for (const [x, y] of [[.85, -.3], [1.72, -.28]]) { m.cyl(x, y, .05, P + .56, P + .7, '#a9764f', { n: 10, w: 2, cast: false }); m.path([[x, y, P + .7], [x + .03, y, P + .82]], 2); }
      m.isoBox(-2, F + .1, P, -1.08, F + .34, P + .34, SL, { w: 2 }); for (const [x, y] of [[-2.05, .55], [.1, .5]]) { m.cyl(x, y, .11, P, P + .2, '#c98362', { n: 12, w: 2 }); m.tree(x, y, P + .2, .8, .2, { mat: G[1], trunk: .03 }); } m.isoBox(.32, -.72, P, .36, -.5, P + .42, BK, { w: 2 });
      // green: vines on frames of concrete by the flats, a hedge along the edge, light trees
      for (const [a, b] of [[-4.05, -3.2], [-3.1, -2.25]]) { m.hedge(a + .1, .7, b - .05, .86, P + .05, 1.15, { mat: G[1] }); } for (const x of [-4.1, -3.2, -2.3]) m.isoBox(x, .72, P, x + .11, .86, P + 1.45, CC, { w: 2 }); m.isoBox(-4.1, .72, P + 1.45, -2.19, .86, P + 1.56, CC, { w: 2 });
      for (const [x0, y0, x1] of [[-4.15, .9, -1.95], [.2, .86, 3.2]]) { m.isoBox(x0, y0, P, x1, 1.25, P + .12, PK, { w: 2 }); m.hedge(x0, y0, x1, 1.25, P + .12, .24, { mat: G[0] }); } for (const x of [.42, 1.5]) m.isoBox(x, .98, P, x + .13, 1.11, P + 1.5, CC, { w: 2 }); m.isoBox(.42, .98, P + 1.5, 1.63, 1.11, P + 1.63, CC, { w: 2 }); m.cyl(3.02, .5, .11, P, P + .2, '#c98362', { n: 12, w: 2 }); m.tree(3.02, .5, P + .2, .75, .2, { mat: G[1], trunk: .03 }); m.tree(-2.05, 1.05, P + .1, 2.1, .42, { mat: G[0], trunk: .05 });
      // the side to the street: a gate of black bars and a wall of bare concrete round the garden
      m.lattice('x', R, -1.8, P, -1.4, P + 1.5, 6, { back: '#5d5a55', lit: false }); m.isoBox(3.2, B, E, 3.34, -1.6, E + 1.05, CC); m.formwork('x', 3.34, B, -1.6, E, E + 1.05); m.lampPost(-4.4, 1.6, E, 2.3, { r: 1.2 });
      // the river bank, wild
      for (let i = 0; i < 17; i++) { const x = -4.5 + i * .47; m.bush(x, 2.95 + (i % 3) * .05, .16 + (i % 2) * .08, .27 + (i % 4) * .03, .2 + (i % 3) * .05, { mat: G[(i * 7) % 3] }); }
      // after dark: light under the eaves and on the pale stone
      for (const x of [-3.4, -1.5, .1, 1.6]) { m.glow([x, F + .3, H - .16], .8, .55, { core: false }); m.glow([x, F + .7, P], 1.2, .5, { core: false }); } m.glow([3.02, .5, P + .8], .5, .35, { core: false }); m.glow([-2.05, 1.05, P + 1.2], .7, .35, { core: false });
      m.cyclist([[-4.4, 2.15, E], [3.3, 2.15, E]], { s: 1, coat: '#d9a13a', secs: 13 }); m.walker([[3.2, 2.55, E], [-4.3, 2.55, E]], { s: .82, coat: '#8c5f6a', secs: 30, from: .3, dog: true }); m.walker([[-.95, 2.1, E], [-.95, 1.7, E], [-.95, 1.25, P], [-.6, .1, P]], { s: .82, coat: '#4f6b82', secs: 11, from: .5 });
      m.vehicle('car', [[4.5, -3.6, E], [4.5, 3.9, E]], { s: .9, mat: '#efece4', secs: 11, once: true }); m.birds(-1.5, -2, 7.8, 3);
    },
  },

  /* Kyoto City KYOCERA Museum of Art (Maeda Kenjiro, 1933; Aoki Jun and Nishizawa Tezzo, 2020): long and low, of yellow brick.
     Two wings round two courts, the north one under a roof of glass, the south one open to the sky; a hall in the middle that
     stands forward, with a small white gable, and a porch with a black lid. Its tiled roofs are almost flat: from the ground
     only their edge can be seen. In front the square runs down to a ribbon of glass, the way in since 2020. At the pond is
     Murakami Takashi's golden Flower Parent and Child on its trunk (2024). The pond is really behind the south end of the
     building; here it is moved round the corner, where it can be seen. */
  kyocera: {
    seed: 85,
    build(m) {
      const BR = '#cfa268', PN = '#c39455', ST = '#d8d2c5', WH = '#eeebe2', TL = '#85898e', CO = '#d3d2cc', CU = '#4f9aa0', BK = '#38342f', GO = { t: '#f3cf6b', l: '#e2ac38', r: '#bd8726', nt: '#7d6536', nl: '#6b542c', nr: '#524022' }, GD = '#e2ac38', HI = '#fbe7a4', LO = '#a8741f', PK = '#e0c0b2', G = ['#8fae5f', '#7d9a62', '#a9c26f'];
      const X0 = -5.7, X1 = 2, Y0 = -4.9, F = -1.2, C = -1.85, A = C - 1.1, B = C + 1.1, M = -.35, T = .1, S = 6.4;
      m.slab(-6.4, -5.2, S, 5.2); m.lot([-6.4, -5.2, S, 5.2], 'grass', { w: 0 }); m.lot([[-6.4, 5.2], [2.35, 5.2], [2.35, 2.5], [2.1, .8], [2.1, -.9], [-6, -.9], [-6.4, -.4]], PK, { w: 2 }); m.lot([[2.1, -.9], [2.1, .8], [2.5, .3], [3, -1.5], [3.1, -5.2], [2.35, -5.2], [2.35, -.9]], PK, { w: 2 });
      /* the square is a hollow: level with the street at its edges, lowest at the glass. It lies under the ground, so it is painted
         on the ground where it would be seen: a point z under it, at x - z, y - z */
      const c2 = t => Math.abs(t) > 1 ? 0 : (1 + Math.cos(Math.PI * t)) / 2, E = x => -.6 + 1.4 * c2((x - C) / 2.75), s = x => c2((x - C) / 4.05), D = x => .1 + .72 * s(x), R = x => E(x) + D(x) + 3.5 * s(x), at = (x, y, z) => [x - z, y - z], X = row(X0 + .1, X1 - .1, 31), paint = (P, mat, k, w) => m.patch('z', 0, P, m.tone(mat, k), { w: w || 0 });
      for (let i = 0; i < 30; i++) { const [a, b] = [X[i], X[i + 1]]; paint([at(a, E(a), -D(a)), at(b, E(b), -D(b)), [b, R(b)], [a, R(a)]], '#d2ab9b', 't'); } for (const k of row(.12, .9, 7)) m.path(X.map(x => { const p = at(x, E(x), -D(x)); return [p[0] + (x - p[0]) * k, p[1] + (R(x) - p[1]) * k, 0]; }), 3); for (const x of [-4.3, -3.1, -1.85, -.6, .6]) m.path([[...at(x, E(x), -D(x)), 0], [x, R(x), 0]], 2); m.path(X.map(x => [x, R(x), 0]), 3); for (const y of row(3.9, 5, 5)) m.path(X.filter(x => R(x) < y).length > 28 ? [[-6.3, y, 0], [2.3, y, 0]] : [[-6.3, y, 0], [X.find(x => R(x) > y), y, 0]], 3); for (const [x, y] of [[-3.5, 2.6], [-.3, 2.6]]) m.rail([[x, y, 0], [x, y + 1.3, 0]], .3, { gap: 1.3 });
      // the ribbon: glass with white curtains behind it, between the square and the terrace
      for (let i = 0; i < 30; i++) { const [a, b] = [X[i], X[i + 1]], q = [at(a, E(a), -D(a)), at(b, E(b), -D(b)), at(b, E(b), -.05), at(a, E(a), -.05)], open = Math.abs((a + b) / 2 - C) < .42; paint(q, open ? '#a9b4b2' : '#eef1ee', 'l'); m.light('z', 0, q, .04 + .008 * i, { soft: .95 }); if (D(a) > .3) { m.path([[...q[0], 0], [...q[3], 0]], 2); if (!open) for (const t of [.33, .66]) m.path([[q[0][0] + (q[1][0] - q[0][0]) * t, q[0][1] + (q[1][1] - q[0][1]) * t, 0], [q[3][0] + (q[2][0] - q[3][0]) * t, q[3][1] + (q[2][1] - q[3][1]) * t, 0]], 3); } } m.path(X.map(x => [...at(x, E(x), -D(x)), 0]), 2);
      for (let i = 0; i < 30; i++) { const [a, b] = [X[i], X[i + 1]]; paint([at(a, E(a), -.06), at(b, E(b), -.06), [b, E(b)], [a, E(a)]], CO, 'l'); } m.path(X.map(x => [...at(x, E(x), -.06), 0]), 2); m.prism([[X0 + .1, F - .4], ...X.map(x => [x, E(x)]), [X1 - .1, F - .4]], 0, T, CO, { smooth: true }); m.rail(X.map(x => [x, E(x) - .06, T]), .24, { gap: .55 }); m.glow([C, E(C) + .7, -.4], 2.2, .5, { core: false }); for (const x of [-4, .3]) m.glow([x, E(x) + .4, -.2], 1.1, .35, { core: false });
      /* a brick wall on a stone foot: tall blind panels, each with a window at its foot; over them a cornice on brackets, a row of
         small windows, and the thin white eaves */
      const wall = (S, c, a, b, h, n, mid) => { const w = (b - a) / n; for (const z of row(T, h, 17).slice(1, -1)) m.draw(S, c, [[a, z], [b, z]], 3); m.rect(S, c, a, T, b, T + .13, ST, { w: 2 }); for (let i = 0; i < n; i++) { const x = a + w * (i + .5); if (mid) continue; m.rect(S, c, x - w * .29, T + .2, x + w * .29, h - .2, PN, { w: 2 }); m.windowBand(S, c, x - w * .24, T + .2, x + w * .24, T + .66, { n: 3, bars: [.5], wall: ST, deep: .02, lit: .55, shine: false }); } };
      const crown = (x0, y0, x1, y1, h, k, over) => { m.isoBox(x0 - .07, y0, h - .1, x1 + .07, y1 + .07, h, WH, { w: 2, cast: false }); m.isoBox(x0, y0, h, x1, y1, h + .3, WH, { w: 2, cast: false }); for (const [S, c, a, b, n] of [['y', y1, x0, x1, k[0]], ['x', x1, y0, y1, k[1]]]) { const w = (b - a) / n; for (let i = 0; i < n; i++) { const p = a + w * i, q = [p + w * .16, p + w * .54]; for (const l of q) { m.rect(S, c, l, h + .07, l + w * .3, h + .23, '#56606a', { w: 2 }); m.light(S, c, [[l, h + .07], [l + w * .3, h + .07], [l + w * .3, h + .23], [l, h + .23]], .3 + .05 * (i % 5), { soft: .5 }); } } for (const p of row(a, b, n + 1)) m.isoBox(...(S === 'y' ? [p - .035, c, h - .2, p + .035, c + .06, h - .1] : [c, p - .035, h - .2, c + .06, p + .035, h - .1]), WH, { w: 2, cast: false }); } m.isoBox(x0 - over, y0 - over, h + .3, x1 + over, y1 + over, h + .35, WH, { w: 2, cast: false }); m.isoBox(x0 - over, y0 - over, h + .35, x1 + over, y1 + over, h + .4, TL, { w: 2, cast: false }); };
      const H = 1.66, e = H + .4, r = e + .2, V = .15, W0 = .75, O = [X0 - V, Y0 - V, X1 + V, F + V], K = [X0 + .3, Y0 + .3, X1 - .3, F - .3], I = [X0 + W0, Y0 + W0, X1 - W0, F - W0];
      m.isoBox(X0, Y0, T, X1, F, H, BR); wall('y', F, X0, A, H, 7); wall('y', F, B, X1, H, 7); wall('x', X1, Y0, F, H, 9); crown(X0, Y0, X1, F, H, [21, 10], V); for (const x of [X0 + .8, 1.2]) m.isoBox(x - .015, F, T, x + .015, F + .03, H - .1, '#6f5a48', { w: 2, cast: false });
      // the roofs of the wings, up to a ridge and down again to the courts
      const slope = (P, k) => { m.face(P, TL, { out: [0, 0, 1], w: 2 }); const n = Math.round(Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]) / .17); for (let i = 1; i < n; i++) { const t = i / n, q = [0, 1, 2].map(j => P[0][j] + (P[1][j] - P[0][j]) * t), L = P.map(p => k ? p[1] : p[0]), v = k ? q[1] : q[0], lo = Math.min(L[2], L[3]), hi = Math.max(L[2], L[3]), f = v < lo ? 1 - (lo - v) / Math.max(1e-6, lo - Math.min(L[0], L[1])) : v > hi ? 1 - (v - hi) / Math.max(1e-6, Math.max(L[0], L[1]) - hi) : 1; const up = [0, 1, 2].map(j => (P[3][j] + P[2][j] - P[0][j] - P[1][j]) / 2); m.path([q, [k ? q[0] + up[0] * f : q[0], k ? q[1] : q[1] + up[1] * f, q[2] + up[2] * f]], 3); } }; const ring = (a, za, b, zb) => { const P = (q, z) => [[q[0], q[1], z], [q[2], q[1], z], [q[2], q[3], z], [q[0], q[3], z]], p = P(a, za), q = P(b, zb); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; slope([p[i], p[j], q[j], q[i]], i % 2); } }; ring(O, e, K, r); ring(I, e + .02, K, r);
      m.lot(I, m.tone(ST, 't'), { w: 1, z: e + .02 });
      // the north court under glass; the south court, open, with its round white wall
      m.isoBox(-3.5, I[1], e, A, I[3], e + .06, TL, { w: 2, cast: false }); m.isoBox(I[0], I[1], e, -3.5, I[3], e + .08, WH, { w: 2, cast: false }); const gl = [I[0] + .04, I[1] + .04, -3.54, I[3] - .04]; m.hipRoof(...gl, e + .02, .34, 'y', { t: '#cfe8e0', l: '#bcdcd3', r: '#a9cdc4', nt: '#c9b98f', nl: '#bfa97a', nr: '#a89368' }, { hip: 1, gap: .16, eave: .03, cap: 0, cast: false }); m.glow([(gl[0] + gl[2]) / 2, (gl[1] + gl[3]) / 2, e + .3], 1.3, .5, { core: false });
      m.isoBox(B, I[1], e, -.2, I[3], e + .06, TL, { w: 2, cast: false }); const q = m.well([[-.12, I[1] + .06], [1.2, I[1] + .06], [1.2, I[3] - .06], [-.12, I[3] - .06]], e + .02, 1.02, { wall: BR, floor: '#dedad0', lit: .2, soft: .4 }), bx = I[1] + .06; for (const x of [-.02, .19, .4]) m.patch('z', e + .02, [q(x, bx, .5), q(x + .12, bx, .5), q(x + .12, bx, .84), q(x, bx, .84)], '#56606a', { w: 2 }); m.patch('z', e + .02, row(0, 1, 9).map(t => q(.1 + .36 * Math.sin(t * Math.PI), -3.55 + .7 * t, .3)), '#f6f3ea', { w: 2 });
      // the hall in the middle: higher, with round windows, tall windows over the porch, and the gable over them
      const h = 2, z = h + .4; m.isoBox(A, -4.5, T, B, M, h, BR); wall('y', M, A, B, h, 1, 1); wall('x', B, F, M, h, 1, 1); crown(A, -4.5, B, M, h, [6, 11], V); m.hipRoof(A - V, -4.5 - V, B + V, M + V, z - .02, .56, 'y', TL, { hip: 1, gap: .17, eave: .02, cap: .08 });
      for (const x of [-.36, 0, .36]) m.windowBand('y', M, C + x - .1, 1.24, C + x + .1, h - .2, { n: 2, bars: [.33, .66], wall: ST, deep: .04, lit: 1, late: .15 }); for (const x of [-.8, .8]) { m.patch('y', M, Iso.ring(C + x, 1.5, .12, 16), ST, { w: 2 }); m.patch('y', M, Iso.ring(C + x, 1.5, .085, 16), '#56606a', { w: 2 }); } for (const y of [-.95, -.6]) for (const [a, b] of [[.34, .84], [1.16, h - .2]]) m.windowBand('x', B, y - .085, a, y + .085, b, { n: 2, bars: [.33, .66], wall: ST, deep: .03, lit: .9, late: .3 });
      m.isoBox(C - .46, M - .3, h + .1, C + .46, M + .2, z + .08, WH, { w: 2, cast: false }); m.hipRoof(C - .46, M - .9, C + .46, M + .2, z + .06, .62, 'y', TL, { over: .16, ends: .08, hip: 0, sag: .4, curl: .06, gap: .15, eave: .07, wall: WH, rim: { t: '#aeb1b0', l: '#f1eee6', r: '#c9c7c0', nt: '#4a5460', nl: '#3d4653', nr: '#323a46' }, cap: .08, horn: .1, set: .07 }); m.patch('y', M + .211, Iso.ring(C, z + .27, .1, 12), CO, { w: 2 }); for (const d of [-1, 1]) m.patch('y', M + .211, Iso.ring(C + d * .19, z + .16, .07, 10), CO, { w: 2 }); m.rect('y', M + .2, C - .34, h + .16, C + .34, z - .06, CO, { w: 2 }); for (const [x, y, k] of [[A - .05, M + .05, z], [B + .05, M + .05, z], [X0 + .1, F, e + .06], [X1 - .1, F, e + .06]]) { m.cyl(x, y, .045, k, k + .1, '#8a6a52', { n: 8, w: 2, cast: false }); m.ball(x, y, k + .14, .045, '#8a6a52'); }
      // the porch: a black lid with gold ornaments on thick stone pillars, two bronze jars on it, bronze doors behind
      for (const x of [-.4, 0, .4]) { m.rect('y', M, C + x - .15, T, C + x + .15, .84, warm('#8a6a45'), { w: 2 }); m.light('y', M, [[C + x - .15, T], [C + x + .15, T], [C + x + .15, .84], [C + x - .15, .84]], .1, { soft: .8 }); m.draw('y', M, [[C + x, T], [C + x, .84]], 2); } m.isoBox(C - .92, M, T, C + .92, M + .92, T + .06, ST, { w: 2 }); for (const x of [-.72, .72]) for (const y of [.12, .74]) m.isoBox(C + x - .09, M + y - .09, T + .06, C + x + .09, M + y + .09, .96, ST, { w: 2 });
      m.isoBox(C - .86, M, .9, C + .86, M + .88, .97, WH, { w: 2, cast: false }); m.isoBox(C - .98, M, .97, C + .98, M + 1, 1.14, BK); for (const x of [-.86, -.44, 0, .44, .86]) m.rect('y', M + 1, C + x - .1, 1.01, C + x + .1, 1.1, GD, { w: 2 }); for (const y of [.14, .5, .86]) m.rect('x', C + .98, M + y - .1, 1.01, M + y + .1, 1.1, GD, { w: 2 }); for (const x of [-.72, .72]) { m.cyl(C + x, M + .76, .1, 1.14, 1.19, CU, { n: 10, w: 2 }); m.loft(C + x, M + .76, Iso.ring(0, 0, .1, 12), [[1.19, .7], [1.27, 1], [1.36, .8], [1.42, .4], [1.52, .1]], CU, { smooth: true, w: 2 }); m.glow([C + x, M + 1.02, .8], .5, .8); } m.glow([C, M + .8, .6], 1.3, .5, { core: false });
      // the south door, in a block of stone of its own; the glass triangle at the corner of the square, over a small gallery
      m.isoBox(X1, -3.6, 0, X1 + .42, -2.5, .86, ST); m.isoBox(X1, -3.66, .86, X1 + .48, -2.44, .95, WH, { w: 2 }); m.windowBand('x', X1 + .42, -3.25, .1, -2.85, .68, { n: 2, wall: ST, deep: .04, lit: 1, late: .2 }); m.isoBox(X1 + .42, -3.4, 0, X1 + .6, -2.7, .08, ST, { w: 2 });
      const tr = [[-6.2, 2.75], [-5, 2.75], [-6.2, 3.95]]; m.prism(tr, 0, .62, { top: '#cfe8e0', left: warm('#dbe8e4') }); m.lightOn([[-5, 2.75, .02], [-6.2, 3.95, .02], [-6.2, 3.95, .56], [-5, 2.75, .56]], .1); for (const t of row(0, 1, 7).slice(1, -1)) m.path([[-5 - 1.2 * t, 2.75 + 1.2 * t, 0], [-5 - 1.2 * t, 2.75 + 1.2 * t, .62]], 2); m.path([[-5, 2.75, .56], [-6.2, 3.95, .56]], 2); m.glow([-5.5, 3.5, .3], .8, .6, { core: false });
      // the pond among stones and bushes
      const W = [[3, 4], [2.75, 2.8], [3.2, 1.5], [2.95, .3], [3.6, -.6], [4.8, -1], [5.9, -.6], [6.15, 1], [5.95, 2.9], [6, 4], [4.6, 4.5]]; m.lot(W, { t: '#7f9f9a', l: '#8fb0b8', r: '#7a9aa3', nt: '#2b4659', nl: '#233749', nr: '#1b2b3a' }, { w: 1 }); m.ripples(3.3, 1.4, 5.9, 4, 0, 9); for (const [x, y, r] of [[2.98, 3.95, .22], [2.75, 2.9, .26], [3.15, 1.65, .24], [2.95, .3, .22], [3.55, -.6, .24], [5.95, -.6, .22], [4.65, 4.48, .22], [6.05, 2.9, .2]]) m.rock(x, y, 0, r, r * 1.1, '#a9a59b');
      // the trunk: white, with small marks in colours, edges of gold leather, a black lock
      const J = .78, px = x => 4.95 + (x - 4.35) * J, py = y => .5 + (y - 1) * J, x0 = px(3.35), x1 = px(5.35), y0 = py(.45), y1 = py(1.55), Z = 1.55 * J, on = (x, y, z) => [px(x), py(y), Z + z * J]; m.isoBox(x0, y0, .06, x1, y1, Z, '#f6f2e9'); for (const [s, c, a, b] of [['y', y1, x0, x1], ['x', x1, y0, y1]]) { const n = Math.round((b - a) / .17); for (let i = 0; i < n; i++) for (let k = 0; k < 7; k++) if ((i + k) % 2) { const h = a + (i + .5) * (b - a) / n, z = .17 + k * .148; m.rect(s, c, h - .03, z - .03, h + .03, z + .03, ['#7fb0a8', '#d98aa0', '#8aa3cf', '#d9b45a', '#9a8a7a'][(i * 3 + k) % 5]); } for (const z of [.06, .37, .68, Z - .22]) m.rect(s, c, a, z, b, z + .06, '#d9a24a', { w: 2 }); m.rect(s, c, a, Z - .08, b, Z, '#d9a24a', { w: 2 }); for (const h of [a, b - .07]) m.rect(s, c, h, .06, h + .07, Z, '#d9a24a', { w: 2 }); for (const h of s === 'y' ? [a + .24, b - .24] : []) m.rect(s, c, h - .04, Z - .26, h + .04, Z - .06, BK, { w: 2 }); } m.rect('y', y1, px(4.24), Z - .28, px(4.46), Z - .05, BK, { w: 2 }); m.rect('x', x1, py(.85), .76, py(1.15), .84, BK, { w: 2 });
      // a flower with a face: twelve round petals, each with its light and its shade
      const disc = (p, r, k, mat, w) => { const c = [(p[0] - p[1]) * Math.cos(Math.PI / 6), (p[0] + p[1]) / 2 - p[2]], n = r > .2 ? 20 : 12; m.sheet(Array.from({ length: n }, (_, i) => [c[0] + r * Math.cos(i / n * Math.PI * 2), c[1] + r * Math.sin(i / n * Math.PI * 2)]), p[0] + p[1] + p[2] + k, mat, w); }, gold = m.tone(GO, 'l'), hi = m.tone({ ...GO, l: HI, nl: '#a3854c' }, 'l'), lo = m.tone({ ...GO, l: LO, nl: '#4a3a20' }, 'l');
      const flower = (x, y, z, R, N = 12) => { const at = (h, v) => [x + h, y, z + v]; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2 + .13, r = R * .3, c = at(R * .78 * Math.cos(a), R * .78 * Math.sin(a)); disc(c, r, .3 + i * .002, lo, 2); disc([c[0] - r * .1, c[1], c[2] + r * .12], r * .82, .302 + i * .002, gold, 0); if (R > .3) disc([c[0] - r * .3, c[1], c[2] + r * .26], r * .3, .304 + i * .002, hi, 0); } disc(at(0, 0), R * .56, .4, gold, 1); if (R > .3) { disc(at(-R * .2, R * .26), R * .16, .402, hi, 0); for (const s of [-1, 1]) m.path(row(0, 6, 7).map(k => { const a = k / 6 * Math.PI, p = at(s * R * .2 + R * .08 * Math.cos(a), R * .1 + R * .14 * Math.sin(a)); return p.map(v => v + .16); }), 1); m.path(row(0, 8, 9).map(k => { const a = Math.PI + k / 8 * Math.PI, p = at(R * .34 * Math.cos(a), -R * .06 + R * .32 * Math.sin(a)); return p.map(v => v + .16); }), 1, true); } };
      const SM = { smooth: true, w: 1 }, body = (x, y, z, s, k) => { for (const d of [-1, 1]) { m.loft(x + d * .2 * s, y + .1 * s, Iso.ring(0, 0, .17 * s, 14, .25 * s), [[z, 1], [z + .08 * s, .98], [z + .17 * s, .5]], GO, { smooth: true, w: 2 }); m.loft(x + d * .2 * s, y, Iso.ring(0, 0, .13 * s, 14), [[z + .06 * s, .9, d * .03 * s], [z + .4 * s, 1.05], [z + .7 * s, 1.2, -d * .06 * s]], GO, SM); } m.loft(x, y, Iso.ring(0, 0, .36 * s, 20, .28 * s), [[z + .6 * s, .9], [z + .82 * s, 1], [z + 1.05 * s, .9], [z + 1.35 * s, .66], [z + 1.62 * s, .5]], GO, SM); void k; };
      body(px(4.55), py(.95), Z, 1.12 * J); body(px(3.72), py(1), Z, .52 * J); for (const [a, b, t] of [[on(4.25, 1.1, 1.62), on(3.98, 1.2, 1.16), .12], [on(3.98, 1.2, 1.16), on(3.8, 1.2, .84), .1], [on(4.8, 1.1, 1.6), on(5.05, 1.25, 1.22), .12], ...[-.1, 0, .1].map(q => [on(5.1 + q * .5, 1.28, .78), on(5.12 + q * 2.2, 1.3, 1.5), .076])]) m.beam(a, b, t, GO, { w: 2 });
      for (const [x, y, z, R, N] of [[4.55, 1.05, 2.62, .98, 12], [3.72, 1.1, 1.18, .42, 10], [4.98, 1.34, 1.62, .2, 8], [5.34, 1.34, 1.56, .21, 8], [5.16, 1.34, 1.9, .21, 8]]) flower(...on(x, y, z), R * J, N);
      // its reflection, broken by the water; two small lamps for the night
      for (const [x, y, w, c] of [[3.6, 1.85, 1.6, '#e6dfcf'], [3.75, 2.1, 1.3, '#e6dfcf'], [3.95, 2.4, 1, '#dcb04c'], [3.7, 2.62, .7, '#dcb04c'], [4.2, 2.85, .9, '#dcb04c'], [3.9, 3.1, 1.1, '#dcb04c'], [4.15, 3.36, .8, '#dcb04c'], [4, 3.62, .6, '#dcb04c']]) m.lot([px(x), py(y), px(x + w), py(y) + .06], c, { w: 0 }); for (const x of [3.5, 5.2]) m.glow(on(x, 1.7, .2), .95, .6, { core: false }); m.glow(on(4.6, 1.2, 2.5), 1.35, .45, { core: false }); m.glow([px(4.4), py(2.2), .1], 1, .4, { core: false });
      for (const [x, y, h, r, k] of [[-6.1, -4.7, 2.2, .45, 1], [3.7, -4.6, 2.5, .65, 0], [4.9, -4.5, 2.8, .75, 1], [5.9, -3.7, 2.5, .6, 0], [5.8, -2.2, 2, .55, 2]]) m.tree(x, y, 0, h, r, { mat: G[k] }); cloudPine(m, 4.3, -2.2, 0, 1.6, { mat: '#6f9160' }); for (const [x, y, r] of [[2.85, 2.2, .24], [3.5, 4.6, .26], [3.3, -1.2, .26], [5.1, -1.5, .28], [2.75, -4.4, .28], [5.9, 4.6, .3]]) m.bush(x, y, r * .55, r, r * .7, { mat: G[0] }); m.hedge(X0 + .1, F + .06, A - .1, F + .3, T, .16, { mat: G[0] }); m.hedge(B + .1, F + .06, X1 - .2, F + .3, T, .16, { mat: G[0] });
      m.walker([[-5.6, 4.9], [-3.4, 3.4, -.15], [-2.1, 1.7, -.66]], { s: .48, coat: '#3f4650', secs: 18 }); m.walker([[1.6, 4.9], [-.4, 3.2, -.2], [-1.6, 1.75, -.66]], { s: .48, coat: '#e6e0d3', secs: 17, from: .3 }); m.walker([[-4.6, 2, -.2], [-1.85, 2.4, -.5], [.6, 2, -.3]], { s: .48, coat: '#4a4f57', umbrella: '#a9c3cf', secs: 24, from: .5 }); m.walker([[2.2, 5], [2.25, 1.2], [2.8, -1.4], [2.85, -4.8]], { s: .48, coat: '#d9a13a', secs: 26, from: .1 }); m.walker([[-4.9, -.75, T], [-3.4, -.5, T], [-2.6, .3, T]], { s: .48, coat: '#8c5f6a', secs: 12 }); m.walker([[-6.2, 4.9], [2.1, 4.9]], { s: .48, coat: '#5f7a8c', secs: 26, from: .6 }); m.birds(1, -2, 5.6, 3);
    },
  },

  /* Heian Shrine at Okazaki: the great torii over the road, 24.4 m high, so large that the city buses look like toys under it; then
     the Otenmon, the red two-storey gate with green glazed tiles, its corridors, and behind it the wide roof of the great
     hall. The park that lies between the torii and the gate is left out. */
  heianjingu: {
    seed: 86,
    build(m) {
      const V = '#d2532f', VD = '#b8442a', GN = { t: '#5f9a86', l: '#4f8a78', r: '#3d6f62', nt: '#33524f', nl: '#29423f', nr: '#1f3331' }, PL = '#f3ecdf', ST = '#c9c4b8', GD = '#d9ab4a', DK = '#4a3f39', PI = '#6f9160';
      m.slab(-5.5, -6.3, 5.5, 7.6); m.lot([-5.5, -6.3, 5.5, 7.6], '#e9e3d6', { w: 0 }); m.lot([-1.8, .9, 1.8, 7.6], 'road', { w: 2 }); m.lot([-5.5, .2, 5.5, 1.2], 'road', { w: 0 }); m.path([[-5.5, .2, 0], [5.5, .2, 0]], 2); for (const s of [-1, 1]) m.path([[s * 1.8, 7.6, 0], [s * 1.8, 1.2, 0], [s * 5.5, 1.2, 0]], 2); for (const y of row(1.6, 5.6, 9)) m.lot([-.03, y, .03, y + .28], 'white', { w: 0 }); for (const x of row(-1.65, 1.45, 10)) { m.lot([x, .35, x + .17, 1.05], 'white', { w: 0 }); m.lot([x, 6.4, x + .17, 7.1], 'white', { w: 0 }); } for (const s of [-1, 1]) { m.lot(s < 0 ? [-4.6, 1.5, -1.95, 7.6] : [1.95, 1.5, 4.6, 7.6], 'paving', { w: 2 }); }
      // the great hall at the back, wide under one green roof
      const X = 4, B = -6.1, F = -4.75; m.isoBox(-X - .3, B, 0, X + .3, F + .3, .3, ST); m.isoBox(-X, B, .3, X, F, 1.75, PL); m.columns(row(-X, X, 12).map(x => [x, F + .05]), .06, .3, 1.75, V, { cap: 0 }); for (const y of row(B, F, 4)) m.isoBox(X, y - .05, .3, X + .05, y + .05, 1.75, V, { w: 2, cast: false }); m.isoBox(-X, F, 1.5, X, F + .1, 1.68, V, { w: 2, cast: false }); m.isoBox(X, B, 1.5, X + .06, F, 1.68, V, { w: 2, cast: false }); m.hipRoof(-X, B, X, F, 1.75, 1.45, 'x', GN, { over: .4, hip: .7, sag: .36, curl: .14, gap: .22, wall: PL, cap: .15, horn: .16, horns: GD, eave: .12 });
      // the corridors on both sides of the gate
      const Y0 = -2.7, Y1 = -1.9, CH = 1.4; for (const s of [-1, 1]) { const [a, b] = s < 0 ? [-4.5, -2.2] : [2.2, 4.5]; m.isoBox(a, Y0 - .12, 0, b, Y1 + .12, .22, ST, { w: 2 }); m.isoBox(a, Y0, .22, b, Y1, CH, PL); for (const x of row(a + .05, b - .05, 5)) m.isoBox(x - .05, Y1, .22, x + .05, Y1 + .05, CH, V, { w: 2, cast: false }); for (const z of [.55, CH - .16]) m.isoBox(a, Y1, z, b, Y1 + .06, z + .08, V, { w: 2, cast: false }); const q = row(a + .05, b - .05, 5); for (let k = 0; k < 4; k++) m.lattice('y', Y1, q[k] + .1, .68, q[k + 1] - .1, CH - .22, 6, { back: '#4f8a6e', lit: false, pen: 3 }); if (s > 0) { m.rect('x', b, Y0, .22, Y1, CH, V, { w: 1 }); m.rect('x', b, Y0 + .12, .5, Y1 - .12, CH - .2, PL, { w: 2 }); } m.hipRoof(a, Y0, b, Y1, CH, .62, 'x', GN, { over: .32, ends: .2, hip: 0, sag: .25, gap: .2, wall: PL, cap: .11, horn: .06, eave: .1, rim: V }); }
      // the gate: a stone foot, five bays between red posts, two floors, two roofs
      const W = 2.05, D0 = -3.05, D1 = -1.45, S = .38, L = 2.3, U = 2.6, UE = 4.12; m.isoBox(-W - .4, D0 - .3, 0, W + .4, D1 + .4, S, ST); m.steps('y', D1 + .4, -1.25, 1.25, 0, 4, S / 4, .7, ST); for (const x of [-1.25, -.42, .42, 1.25]) m.beam([x, D1 + .4, S], [x, D1 + 1.1, .04], .09, ST, { w: 2 });
      m.isoBox(-W, D0, S, W, D0 + .1, L, PL); m.isoBox(-W, D0 + .6, S, W, D0 + .7, L, PL); for (const k of [-1, 0, 1]) m.rect('y', D0 + .7, k * .82 - .36, S, k * .82 + .36, L - .55, warm('#caa878'), { w: 1 }); for (const k of [-1, 0, 1]) { m.light('y', D0 + .7, [[k * .82 - .36, S], [k * .82 + .36, S], [k * .82 + .36, L - .55], [k * .82 - .36, L - .55]], .15, { soft: .7 }); m.rail([[k * .82 - .36, D0 + .75, S], [k * .82 + .36, D0 + .75, S]], .3, { gap: .12 }); } m.rect('x', W, D0, S, D1 - .5, L, PL, { w: 1 }); m.isoBox(W - .06, D0, S, W, D1 - .5, L, PL, { w: 2 });
      const P = row(-W, W, 6); m.columns(P.flatMap(x => [[x, D1]]), .1, S, L, V, { cap: 0 }); m.columns([[W, D1 - .55], [W, D1 - 1.1]], .09, S, L, V, { cap: 0 }); m.isoBox(-W - .1, D1 - .07, L - .34, W + .1, D1 + .07, L - .2, V, { w: 2, cast: false }); m.isoBox(W - .07, D0, L - .34, W + .07, D1, L - .2, V, { w: 2, cast: false }); m.isoBox(-W - .16, D0 - .1, L - .16, W + .16, D1 + .16, L, V, { w: 2 }); for (const x of row(-W, W, 22)) m.rect('y', D1 + .16, x - .025, L - .12, x + .025, L - .04, GD);
      const over = { sag: .34, curl: .2, gap: .2, cap: .16, eave: .13, rim: V }; m.hipRoof(-W, D0, W, D1, L, .12, 'x', GN, { ...over, over: .55, hip: 1, top: .53, deck: GN }); m.isoBox(-W + .12, D0 + .16, L + .1, W - .12, D1 - .16, UE, PL); m.isoBox(-W - .1, D0 - .02, U - .22, W + .1, D1 + .04, U - .12, VD, { w: 2 }); m.rail([[-W - .08, D1 + .02, U - .12], [W + .08, D1 + .02, U - .12], [W + .08, D0, U - .12]], .24, { gap: .22, mid: true });
      for (const [s, c, a, b, n] of [['y', D1 - .16, -W + .12, W - .12, 6], ['x', W - .12, D0 + .16, D1 - .16, 3]]) { const q = row(a, b, n); for (const h of q) m.isoBox(...(s === 'y' ? [h - .055, c, U - .12, h + .055, c + .05, UE] : [c, h - .055, U - .12, c + .05, h + .055, UE]), V, { w: 2, cast: false }); for (let k = 0; k + 1 < n; k++) m.lattice(s, c, q[k] + .13, U + .1, q[k + 1] - .13, UE - .8, 6, { back: '#4f8a6e', late: .2 + .1 * k, soft: .55, pen: 3 }); m.isoBox(...(s === 'y' ? [a, c, UE - .7, b, c + .07, UE - .58] : [c, a, UE - .7, c + .07, b, UE - .58]), V, { w: 2, cast: false }); } m.isoBox(-.15, D1 - .06, U + .2, .15, D1, UE - .75, '#3c5a50', { w: 2, cast: false });
      m.hipRoof(-W + .12, D0 + .16, W - .12, D1 - .16, UE, 1, 'x', GN, { ...over, over: .56, sag: .45, hip: .62, wall: PL, horn: .2, horns: GD, set: .14 });
      // the lanterns at its front, light on the gate; the white stone tubs
      for (const x of [-1.68, 1.68]) m.chochin(x, D1 + .3, S + .72, .15, .42, { mat: warm('#f7f3e8'), glow: 1.3, crest: '#4a4340' }); for (const x of [-1, 0, 1]) m.glow([x, D1 + .3, S + .6], 1.1, .6, { core: false }); m.glow([0, D1 + .4, U + .3], 1.8, .42, { core: false }); m.pool(0, -.2, 2.2, .55); for (const x of [-3.3, 3.3]) { m.glow([x, Y1 + .2, .9], 1.1, .5, { core: false }); m.pool(x, Y1 + .7, 1, .35); }
      // the torii, 24.4 m: its posts are 3.6 m thick, twice as wide as a person is tall, so whoever walks under it is tiny
      const TY = 5.1, TH = 8.6, TW = 6.2, TR = .61; m.torii('y', TY, 0, TW, TH, TR, V, { foot: '#5f5b57', top: { t: '#6f6a63', l: V, r: V, nt: '#333c49', nl: '#2c2f3a', nr: '#232732' }, plaque: V }); m.patch('y', TY + TR * .63, Iso.ring(0, TH * .795, .2, 16), GD, { w: 2 }); for (const s of [-1, 1]) { for (const y of s < 0 ? [2, 4, 7] : [7]) m.lampPost(s * 1.98, y, 0, 1.5, { r: .9 }); m.rail([[s * 1.95, 1.5, 0], [s * 1.95, 3.7, 0]], .22, { gap: .3, mid: true }); m.rail([[s * 1.95, 4.3, 0], [s * 1.95, 6.2, 0]], .22, { gap: .3, mid: true }); }
      m.beam([2.3, 6.9, 0], [2.3, 6.9, 1.7], .05, 'steel'); for (const z of [1.1, 1.26, 1.42, 1.58]) m.isoBox(2.05, 6.88, z, 2.6, 6.92, z + .13, '#eef1ef', { w: 2, cast: false }); for (const [x, y, h, r, k] of [[-3.4, -.6, 2.3, .8, 1], [3.5, -.7, 2.2, .75, -1], [-4.5, -3.6, 2.7, .7, 1], [4.7, -3.4, 2.4, .6, -1]]) cloudPine(m, x, y, 0, h, { lean: k, mat: PI }); for (const [x, y, h, r] of [[-4.9, 2, 1.8, .5], [-4.9, 3.3, 1.9, .5], [-5, 5.9, 1.8, .5], [-5, 7, 1.7, .45], [5, 2, 1.8, .5], [5, 3.2, 1.9, .5], [5, 4.5, 1.8, .5], [5, 5.8, 1.9, .5], [5, 7, 1.7, .45]]) m.tree(x, y, 0, h, r, { mat: '#7d9a62' }); for (const s of [-1, 1]) m.hedge(s < 0 ? -5.4 : 4.7, 1.5, s < 0 ? -4.7 : 5.4, 7.5, 0, .26, { mat: '#8fae5f' });
      const legs = [-TW / 2, TW / 2].map(x => { const r = TR * .72; return [[x + r, TY - r, 0], [x - r, TY + r, 0], [x - r, TY + r, TH * .86], [x + r, TY - r, TH * .86]]; }); m.vehicle('bus', [[.85, 1.4], [.85, 5.9]], { s: .78, mat: '#d6e3c6', band: '#2f6b4f', secs: 13, from: .4, behind: legs }); m.vehicle('car', [[-.6, 7.2], [-.6, 1.2]], { s: .62, mat: '#efece4', secs: 10, from: .15, behind: legs }); m.vehicle('car', [[-1.3, 5.6], [-1.3, 1.3]], { s: .62, mat: '#4a4f57', secs: 9, from: .6, behind: legs });
      for (const [x, y, c, u] of [[2.5, 6.4, '#5f7a8c'], [2.75, 6.15, '#4a4f57', '#3f4650'], [2.95, 6.45, '#e6e0d3'], [3.25, 6.2, '#8c5f6a'], [2.6, 5.95, '#caa15a'], [-2.4, 6.5, '#9fb0a0'], [-2.75, 6.3, '#d9a13a']]) m.stand(x, y, 0, .42, c, { umbrella: u }); m.walker([[1.6, 6.75], [-2.4, 6.75]], { s: .42, coat: '#d9a13a', secs: 18 }); m.walker([[-1.6, 6.6], [2.3, 6.6]], { s: .42, coat: '#5f7a8c', umbrella: '#e6e2d8', secs: 18, from: .4 }); m.walker([[-2.3, 5.9], [-2.3, 3.6]], { s: .42, coat: '#b8735c', secs: 14, from: .3 }); m.walker([[4.2, 1.7], [4.3, 6.6]], { s: .42, coat: '#7a4a68', secs: 26 }); m.walker([[.4, -.7], [.3, -1.3, .38], [.2, -2, .38]], { s: .5, coat: '#b8735c', secs: 10 }); m.walker([[-.6, -.4], [4.6, -.4]], { s: .46, coat: '#5f7a8c', secs: 26, from: .6 }); m.birds(-3, 1, 6.2, 4);
    },
  },

  /* Ogawa Coffee, Sakaimachi Nishiki: a machiya over a hundred years old with almost black walls. The shop front stands a
     little back under the tiled eave: a show window in the middle, a pair of glass doors on each side of it, a black wall on
     the left. Upstairs two wide windows with blinds between beams of dark red wood. Its side wall is left out at the court,
     so that one can see the mossy rock of the garden and the room behind it. */
  ogawa: {
    seed: 87,
    build(m) {
      const BK = '#484c56', WD = '#7e5140', GR = '#94979a', FR = '#4d4a48', TL = '#858a91', ST = '#c6c2b8', IN = '#c99a63', G = ['#8fae5f', '#7d9a62', '#a9c26f', '#6f8f5c'];
      m.slab(-3.1, -5.1, 3.1, 3.5); m.lot([-3.1, 1.9, 3.1, 3.5], 'road', { w: 1 }); m.lot([-3.1, 1.75, 3.1, 1.95], '#bcb8ae', { w: 2 }); m.lot([-3.1, -5.1, 3.1, 1.75], '#d8d2c5', { w: 0 });
      const X0 = -2.6, X1 = 2.6, B = -1.45, F = 1.15, R = F - .16, Z = .24, L = 2.2, H = 4.36; m.isoBox(X0 - .1, -4.85, 0, X1 + .1, F, Z, ST); m.steps('y', F, X0 - .1, X1 + .1, 0, 2, Z / 2, .5, ST);
      // the front house: its ground floor stands back between the black wall on the left and a pier on the right
      m.isoBox(X0, B, Z, X1, R, L, BK); m.isoBox(X0, R, Z, -1.24, F, L, BK, { w: 2 }); m.isoBox(2.42, R, Z, X1, F, L, BK, { w: 2 }); m.isoBox(X0, B, L, X1, F, H, BK); planks(m, 'x', X1, B, R, Z, L, .16); planks(m, 'x', X1, B, F, L, H, .16);
      m.isoBox(-1.24, R, Z, 2.42, R + .05, L, GR, { w: 2, cast: false }); m.rect('x', -1.24, R, Z, F, L, GR, { w: 2 });
      // two pairs of glass doors, each leaf in three panes, with a wooden plate to push; the light of the shop behind them
      const T = 1.9; for (const [a, b, late] of [[-1.02, -.04, .05], [1.25, 2.22, .12]]) { m.rect('y', R + .055, a, Z, b, T, warm('#a58a68'), { w: 1 }); m.light('y', R + .056, [[a, Z], [b, Z], [b, T], [a, T]], late, { soft: .95 }); if (a > 0) for (const [z, n] of [[.62, 5], [.98, 5], [1.5, 4]]) { m.rect('y', R + .058, a + .3, z - .04, b - .06, z, WD, { w: 3 }); for (let i = 0; i < n; i++) m.rect('y', R + .059, a + .34 + i * .12, z, a + .42 + i * .12, z + .15, ['#f3ecdf', '#d9a24a', '#e6cfa0', '#b8623f'][(i + n) % 4], { w: 3 }); } else { m.rect('y', R + .058, a + .1, .84, b - .1, .89, WD, { w: 3 }); for (const h of [a + .22, a + .5, a + .78]) { m.rect('y', R + .058, h - .07, .5, h + .07, .72, '#a5603c', { w: 3 }); m.glow([h, R + .1, 1.6], .3, .7); } }
        const c = (a + b) / 2, k = (c - a) / 3; for (const [p, q] of [[a, c], [c, b]]) { m.rect('y', R + .062, p, Z, q, Z + .09, FR, { w: 3 }); m.draw('y', R + .062, [[p, Z], [q, Z], [q, T], [p, T]], 2, true); for (const t of [1, 2]) m.draw('y', R + .062, [[p + k * t, Z + .09], [p + k * t, T]], 2); } m.rect('y', R + .064, c - .17, 1.02, c - .02, 1.12, '#d9a873', { w: 3 }); m.rect('y', R + .064, c + .02, 1.02, c + .17, 1.12, '#d9a873', { w: 3 }); }
      // the show window comes forward: tins, cups and books above, bread below, a grey panel at its foot
      const s0 = .05, s1 = 1.16, V = F - .02; m.isoBox(s0, R, Z, s1, V, L - .06, GR, { w: 1 }); m.rect('y', V, s0 + .1, Z + .1, s1 - .1, Z + .36, '#a3a6a8', { w: 2 }); for (const [p, q, late] of [[.68, 1.08, .02], [1.16, 1.92, .04]]) { m.rect('y', V + .002, s0 + .09, p, s1 - .09, q, warm(IN), { w: 2 }); m.light('y', V + .003, [[s0 + .09, p], [s1 - .09, p], [s1 - .09, q], [s0 + .09, q]], late, { soft: 1 }); m.patch('y', V + .004, [[s0 + .16, p], [s0 + .28, p], [s0 + .28 + (q - p) * .6, q], [s0 + .16 + (q - p) * .6, q]], 'shine'); }
      for (const z of [1.4, 1.64]) m.rect('y', V + .005, s0 + .09, z - .03, s1 - .09, z, '#f3ecdf', { w: 3 }); for (let i = 0; i < 5; i++) { const h = s0 + .16 + i * .17; m.rect('y', V + .006, h, 1.64, h + .1, 1.8, '#fbf7ec', { w: 3 }); m.rect('y', V + .007, h, 1.69, h + .1, 1.73, '#d08a4a', { w: 0 }); m.rect('y', V + .006, h, 1.4, h + .1, 1.52, ['#e6b93f', '#c8523c', '#e6b93f', '#f3ecdf', '#5a7f8c'][i], { w: 3 }); m.rect('y', V + .006, h - .02, 1.16, h + .11, 1.27, ['#f3ecdf', '#d9b074'][i % 2], { w: 3 }); } for (const [h, w, c] of [[.22, .16, '#b8743c'], [.42, .2, '#d9a05a'], [.66, .16, '#b8743c'], [.86, .14, '#e6c58a']]) m.rect('y', V + .006, h, .72, h + w, .72 + .2, c, { w: 3 }); 
      m.sign('y', V + .003, (s0 + s1) / 2, Z + .18, .085, 'OGAWA COFFEE', { mat: '#f3ecdf', night: '#d9c6a4' });
      m.isoBox(X0, F - .02, L - .05, X1, F + .05, L + .05, FR, { w: 2, cast: false }); pent(m, X0 - .1, X1 + .12, F, L + .42, .42, .26, TL, .13); m.isoBox(X0 - .1, F + .41, L + .06, X1 + .12, F + .47, L + .14, FR, { w: 2, cast: false });
      // upstairs: two windows with blinds between posts and beams of red-brown wood
      const u0 = L + .84, u1 = L + 1.66; for (const [z, t] of [[L + .46, .07], [L + .68, .13], [u1 + .02, .12]]) m.isoBox(X0, F, z, X1, F + .07, z + t, WD, { w: 2, cast: false }); for (const x of [-1.68, .24, 1.96]) { m.isoBox(x, F, u0 - .03, x + .11, F + .08, u1 + .02, WD, { w: 2, cast: false }); m.isoBox(x, F, L + .53, x + .11, F + .06, L + .68, WD, { w: 2, cast: false }); }
      for (const [a, b, late] of [[-1.57, .24, .15], [.35, 1.96, .22]]) { m.rect('y', F + .01, a, u0, b, u1, warm('#e9ebe6'), { w: 2 }); m.light('y', F + .011, [[a, u0], [b, u0], [b, u1], [a, u1]], late, { soft: .85 }); for (const z of row(u0 + .05, u1 - .05, 13)) m.draw('y', F + .012, [[a, z], [b, z]], 3); }
      // the gutter and its pipe of green copper on the right
      m.isoBox(X0 - .22, F + .34, H - .1, X1 + .26, F + .42, H, FR, { w: 2, cast: false }); m.beam([X1 - .1, F + .36, H - .06], [X1 - .1, F + .12, H - .4], .09, '#6f8a82', { w: 2 }); m.beam([X1 - .1, F + .12, H - .4], [X1 - .1, F + .12, L + .44], .09, '#6f8a82', { w: 2 });
      m.tileRoof(X0, B, X1, F, H, 1.02, 'x', TL, { over: .34, gap: .17, wall: BK, cap: .13 });
      // the room at the back, open to the court through tall panes
      const b0 = -4.75, b1 = -3.4, K = 2.55; m.isoBox(X0, b0, Z, X1, b1, K, BK); planks(m, 'x', X1, b0, b1, Z, K, .16); m.windowBand('y', b1, -2.3, Z + .06, 2.4, 2.1, { n: 6, bars: [.82], wall: FR, late: .1, lit: 1 }); m.tileRoof(X0, b0, X1, b1, K, .55, 'x', TL, { over: .24, gap: .17, wall: BK, cap: .1 });
      // the court: grey gravel, slabs of white concrete, on them a great rock grown over with moss and mountain plants
      m.rect('z', Z, X0, b1, X1, B, '#a19f9a', { w: 2 }); pebbles(m, 'z', Z, X0 + .1, X1 - .1, b1 + .1, B - .1); m.isoBox(X0, b1, Z, X0 + .1, B, 1.9, BK); m.isoBox(.9, -3.05, Z, 2.5, -2.15, Z + .2, '#d9d6ce', { w: 2 }); m.isoBox(1.7, -2.15, Z, 2.5, -1.8, Z + .12, '#d9d6ce', { w: 2 }); m.rock(1.85, -2.6, Z + .18, .5, .56, '#8f9a6a'); m.rock(.3, -2.4, Z, .3, .26, '#aaa59b'); m.rock(-1.6, -2.75, Z, .22, .2, '#aaa59b');
      m.tree(1.7, -2.75, Z + .55, 1.35, .42, { mat: G[2] }); for (const [x, y, z, r, k] of [[2.2, -2.45, .62, .2, 0], [1.5, -2.35, .62, .2, 3], [2.15, -2.8, .7, .18, 1], [-1.2, -2.5, Z + .16, .24, 1], [-.1, -2.75, Z + .14, .22, 3], [-1.9, -2.2, Z + .16, .22, 0], [2.3, -1.95, Z + .22, .16, 2]]) m.bush(x, y, z, r, r * .75, { mat: G[k] }); m.glow([2.5, -2.75, .75], .75, .75, { core: false }); m.glow([2.5, -2.1, .4], .45, .6, { core: false });
      // on the step: the stand with the rules of the house; light on the street
      m.beam([-1.95, 1.62, .12], [-1.95, 1.62, .72], .05, 'iron'); m.isoBox(-2.18, 1.6, .7, -1.74, 1.65, 1.24, '#f3ecdf', { w: 2 }); for (const z of [.98, 1.05, 1.12]) m.draw('y', 1.65, [[-2.1, z], [-1.82, z]], 3); for (const h of [-2.08, -1.96, -1.84]) m.patch('y', 1.65, Iso.ring(h, .84, .036, 10), '#c8523c'); m.pool(-.5, 2.2, 1.4, .8); m.pool(1.7, 2.2, 1.4, .8);
      m.walker([[-2.8, 2.6], [-.8, 2.5], [-.55, 1.6, .12]], { s: 1.1, coat: '#e6e0d3', secs: 14, from: .15 }); m.walker([[2.8, 2.35], [-2.8, 2.45]], { s: 1.1, coat: '#d9a13a', secs: 22, from: .3 }); m.cyclist([[-2.8, 3.1], [2.8, 3.1]], { s: 1.15, secs: 12, coat: '#8c5f6a' }); m.birds(-.5, -2, 5.8, 3);
    },
  },

  /* Ippodo Tea on Teramachi street, a tea house since 1717: one long, low, black front in three parts under tiled roofs. In the middle the
     shop: the crest (a gable over three discs) and the name in white between two wide paper windows, one eave from end to end, and
     two pairs of white cloths with the door between them. To its left a lower wing that stands forward, to its right the wing with
     the long lattice and a copper band; where they meet hangs the neon sign, a green tea jar with the name in red. It was the
     season of the new tea. The end of the right wing and the back are not known from pictures. */
  ippodo: {
    seed: 88,
    build(m) {
      const BK = '#45484f', DK = '#36373c', FR = '#54575f', BL = '#474d59', TL = '#88909b', CL = '#f6efe0', GT = '#5d4d44', CP = '#81938a', CU = '#b0694c', ST = '#c9c4b8', PAPER = '#eceae2', INK = '#2b2927', G = '#7d9a62';
      const X0 = -2.55, X1 = 1.55, XL = -3.95, XR = 4, B = -2.05, F = .55, L = 1.9, H = 3.56, W = F + .2, disc = (h, z, r, n = 14) => Array.from({ length: n }, (_, k) => [h + r * Math.cos(k * 2 * Math.PI / n), z + r * Math.sin(k * 2 * Math.PI / n)]);
      // the street: grey stone at the door, bricks in orange and blue, the road
      m.slab(-4.35, -2.45, 4.45, 3.15); m.lot([-4.35, F, 4.45, 2.15], '#d8b796', { w: 1 }); m.lot([-4.35, F, 4.45, 1.12], '#bfc1c0', { w: 2 }); for (let i = 0; i < 22; i++) for (let j = 0; j < 4; j++) if ((i * 3 + j * 5) % 7 < 3) m.lot([-4.35 + i * .4, 1.15 + j * .25, -3.95 + i * .4, 1.4 + j * .25], (i + j) % 3 ? '#a9b0b8' : '#c98f68'); m.grid(-4.35, 1.15, 4.45, 2.15, 0, .4, .25); m.lot([-4.35, 2.15, 4.45, 3.15], 'road', { w: 1 }); m.lot([-4.35, 2.15, 4.45, 2.22], ST, { w: 2 });
      // the walls of the three parts
      m.isoBox(X0, B, 0, X1, F, H, BK); m.isoBox(XL, B, 0, X0, F - .08, H - .32, BK); m.isoBox(XL, F - .08, 0, X0 + .02, W, L - .36, DK, { w: 1 }); m.isoBox(X1, B, 0, XR, F - .06, H - .32, BL);
      // the shop: a wide opening with warm light, the counter and its rows of tea, sliding doors
      const a = X0 + .72, b = X1 - .5, d0 = a + 1.02, d1 = b - 1.04, Z = 1.2; m.rect('y', F, X0 + .06, 0, X1 - .04, L - .3, DK, { w: 1 }); m.rect('y', F, a, .04, b, Z, warm('#8a5f3c'), { w: 1 }); m.light('y', F, [[a, .04], [b, .04], [b, Z], [a, Z]], .1, { soft: .95 }); m.rect('y', F + .002, d0, .04, d1, .5, '#5a3a28', { w: 2 });
      for (const [z, n, c] of [[.52, 6, 0], [.7, 6, 1], [.88, 5, 2]]) for (const x of row(d0 + .16, d1 - .12, n)) m.rect('y', F + .004, x - .05, z, x + .05, z + .13, ['#e9d3a0', '#d9b36a', '#c98f4e'][(c + Math.round(x * 9)) % 3 < 0 ? 0 : (c + Math.abs(Math.round(x * 9))) % 3], { w: 3 });
      for (const x of [a - .05, d0 - .02, d0 + .2, d1, b]) m.isoBox(x, F, 0, x + .05, F + .05, Z, x === d0 + .2 ? '#6b4630' : DK, { w: 2, cast: false }); m.isoBox(X0 + .06, F, Z, X1 - .04, F + .09, Z + .12, FR, { w: 2, cast: false });
      // the cloths, and what is written on them; the paper for the new tea
      const cloth = (x, w) => { const c = x + w / 2, y = F + .13, z = Z - .02; m.isoBox(x, y, .2, x + w, y + .02, z, CL, { w: 2, cast: false }); [...'茶一保堂'].forEach((t, i) => m.sign('y', y + .025, c, z - [.3, .5, .65, .83][i], i ? .14 : .24, t, { mat: INK, night: '#4a2f1a' })); m.light('y', y + .021, [[x, .2], [x + w, .2], [x + w, z], [x, z]], .05, { soft: .42 }); };
      for (const x of [a, a + .49]) cloth(x, .47); for (const x of [d1 + .06, d1 + .55]) cloth(x, .47);
      m.isoBox(X0 + .06, F, 0, a - .08, F + .04, .14, '#cfc6b4', { w: 2, cast: false }); m.isoBox(X0 + .2, F, .5, X0 + .56, F + .02, 1.04, CL, { w: 2, cast: false }); for (const [i, c] of [...'新茶'].entries()) m.sign('y', F + .03, X0 + .34, .83 - i * .19, .14, c, { mat: INK }); for (const [i, c] of [...'宇治本場'].entries()) m.sign('y', F + .03, X0 + .49, .93 - i * .085, .055, c, { mat: '#c8412f' });
      m.patch('y', F + .004, disc(X1 - .26, .98, .1), '#e0a030', { w: 2 }); m.rect('y', F + .004, X1 - .36, .52, X1 - .16, .8, CL, { w: 3 }); m.beam([X1 + .2, .87, 0], [X1 + .2, .84, .5], .03, 'iron', { w: 2 }); m.isoBox(X1 + .03, .82, .42, X1 + .37, .85, .74, CL, { w: 2, cast: false }); m.rect('y', .851, X1 + .03, .68, X1 + .37, .74, '#4f8a5a');
      // the left wing: panels, a low window behind bars, its railing
      m.isoBox(XL, W, .52, X0 + .02, W + .02, .58, FR, { w: 3, cast: false }); m.isoBox(XL, W, 1.2, X0 + .02, W + .02, 1.26, FR, { w: 3, cast: false }); for (const x of row(XL, X0 + .02, 4).slice(1, 3)) m.draw('y', W, [[x, 0], [x, 1.2]], 2); m.lattice('y', W, XL + .3, .68, XL + 1.02, 1.1, 9, { back: PAPER, late: .3 }); m.rail([[XL - .25, 1.16, 0], [X0 - .1, 1.16, 0], [X0 - .1, W + .02, 0]], .46, { gap: .16 }); m.rail([[X1 + .5, .5, 0], [X1 + .5, 1.1, 0], [XR + .1, 1.1, 0]], .46, { gap: .16 });
      // the right wing: windows behind bars below; a copper band, the long lattice above
      const R = F - .06; m.lattice('y', R, X1 + .42, .5, XR - .3, 1.16, 17, { back: '#b9cbb9', late: .25 }); m.rect('y', R, X1 + .1, .06, X1 + .34, 1.16, DK, { w: 2 }); m.isoBox(X1, R, L + .02, XR + .02, R + .03, L + .13, CU, { w: 2, cast: false }); m.isoBox(X1 + .5, R, L + .22, XR - .2, R + .05, H - .7, FR, { w: 2, cast: false }); m.lattice('y', R + .05, X1 + .56, L + .28, XR - .26, H - .76, 26, { back: '#8d9299', late: .35, soft: .5 });
      m.rect('x', XR, B, 0, R, L - .1, DK, { w: 1 }); planks(m, 'x', XR, B, R, 0, L - .1, .22); m.windowBand('x', XR, -1.3, L + .3, -.4, H - .72, { n: 4, bars: [], wall: DK, glass: PAPER, late: .4, shine: false });
      // the eave from end to end, tiled, with its gutter of old copper
      const eave = (x0, x1, y, z, out) => { pent(m, x0, x1, y, z, out, out * .6, TL, .13); m.beam([x0, y + out + .03, z - out * .6 - .06], [x1, y + out + .03, z - out * .6 - .06], .08, GT, { w: 2 }); }; eave(XL - .14, X0 - .02, F - .08, L - .08, .56); eave(X0, X1 + .02, F, L, .42); eave(X1 + .04, XR + .12, R, L, .42);
      m.isoBox(X0, F, L, X1, F + .025, L + .07, '#73605a', { w: 3, cast: false });
      // upstairs: wide paper windows in thick frames on both sides of the crest and the name
      const pane = (x0, x1, z0, z1, y, n = 2) => { m.isoBox(x0 - .1, y, z0 - .1, x1 + .1, y + .05, z1 + .08, FR, { w: 2, cast: false }); m.windowBand('y', y + .05, x0, z0, x1, z1, { n, bars: [], wall: DK, glass: PAPER, late: .2 + x0 * .05, lit: 1, shine: false, deep: .03 }); for (const z of [z0 + .1, z1 - .1]) m.draw('y', y + .055, [[x0 + .02, z], [x1 - .02, z]], 2); for (const x of [x0 + .1, x1 - .1]) m.draw('y', y + .055, [[x, z0 + .02], [x, z1 - .02]], 2); };
      const c = X0 + 1.95; pane(X0 + .62, X0 + 1.58, L + .24, H - .66, F); pane(X0 + 2.32, X0 + 3.38, L + .24, H - .66, F); pane(XL + .4, XL + 1, L + .16, H - .92, F - .08);
      const WM = warm('#f3ede0'), WH = { mat: '#f3ede0', night: '#d8c49a' }, w = F + .012; for (const P of [[[c - .22, 2.79], [c - .19, 2.75], [c + .02, 2.92], [c, 2.97]], [[c + .22, 2.79], [c + .19, 2.75], [c - .02, 2.92], [c, 2.97]]]) m.patch('y', w, P, WM, { w: 3 }); for (const [h, z] of [[c, 2.8], [c - .065, 2.69], [c + .065, 2.69]]) m.patch('y', w, disc(h, z, .058), WM, { w: 3 }); [...'一保堂'].forEach((t, i) => m.sign('y', w, c, [2.44, 2.24, 2][i], .19, t, WH));
      // the roofs: the middle one the highest
      const roof = (x0, x1, z, h, y) => { m.tileRoof(x0, B, x1, y, z, h, 'x', TL, { over: .3, gap: .15, wall: BK, cap: .1 }); }; roof(XL + .12, X0 - .32, H - .32, .58, F - .08); roof(X1 + .3, XR - .12, H - .32, .56, R); roof(X0, X1, H, .64, F);
      m.beam([X0 - .28, F + .33, H - .2], [X1 + .28, F + .33, H - .2], .08, GT, { w: 2 }); m.beam([X1 + .07, F + .06, H - .3], [X1 + .07, F + .06, L + .05], .09, CP, { w: 2 }); m.beam([X1 + .07, F + .5, L - .34], [X1 + .07, F + .06, L - .6], .08, CP, { w: 2 }); m.beam([X1 + .07, F + .06, L - .6], [X1 + .07, F + .06, 0], .08, CP, { w: 2 });
      // the neon sign, seen from the side: a tea jar and the name
      const N = X1 + .16, y0 = F + .14, y1 = F + .86, z0 = L + .12, z1 = H - .28, q = (y0 + y1) / 2, e = (u, v) => [N, y0 + (y1 - y0) * u, z0 + (z1 - z0) * v]; for (const [A, C] of [[e(0, 0), e(1, 0)], [e(1, 0), e(1, 1)], [e(1, 1), e(0, 1)], [e(0, 1), e(0, 0)]]) m.beam(A, C, .035, 'iron', { w: 3 }); for (const v of row(.12, .88, 7)) m.path([e(0, v), e(1, v)], 3);
      const jar = [[.34, .06], [.66, .06], [.86, .3], [.9, .58], [.8, .8], [.66, .86], [.68, .95], [.32, .95], [.34, .86], [.2, .8], [.1, .58], [.14, .3]].map(([u, v]) => e(u, v).slice(1)), GN = { t: '#4fae66', l: '#4fae66', r: '#4fae66', nt: '#86f5a4', nl: '#86f5a4', nr: '#86f5a4' }; jar.forEach((p, i) => { const o = jar[(i + 1) % jar.length], k = .13, n = v => [v[0] + (q - v[0]) * k, v[1] + ((z0 + z1) / 2 - v[1]) * k * .55]; m.patch('x', N, [p, o, n(o), n(p)], GN); m.draw('x', N, [p, o], 2); }); [...'一保堂'].forEach((t, i) => m.sign('x', N + .03, q, z0 + (z1 - z0) * [.63, .42, .19][i], .17, t, { mat: '#d63a2e', night: '#ff6a52', lit: true })); m.glow(e(.5, .5), .75, .75, { red: true, core: false }); m.glow(e(.5, .85), .5, .3, { core: false });
      // the street: bicycles, stone posts, ginkgo trees in their beds, the street's lanterns
      m.bicycle('y', 1.3, X0 - .05, 0, .72, '#c8463a'); m.bicycle('y', 1.42, X0 - 1.05, 0, .72, '#4f7f8c'); for (const x of [-1.6, .1, 1.8]) m.cyl(x, 1.95, .07, 0, .3, '#d3cfc6', { n: 10, w: 2 });
      for (const [x, h, k] of [[-3.8, 3.1, 0], [4.05, 2.35, 1]]) { m.isoBox(x - .28, 1.6, 0, x + .28, 2.05, .07, '#b5694c', { w: 2, cast: false }); m.tree(x, 1.82, .05, h, k ? .36 : .42, { kind: 'tall', mat: k ? '#8bab58' : '#94b45c', trunk: .11 }); m.bush(x, 1.88, .2, .24, .15, { mat: G }); }
      for (const x of [3.1]) { m.beam([x, 1.95, 0], [x, 1.95, 2.3], .08, 'iron'); m.isoBox(x - .09, 1.86, 2.3, x + .09, 2.04, 2.56, '#f2e3bd', { w: 2 }); m.isoBox(x - .14, 1.81, 2.56, x + .14, 2.09, 2.62, 'iron', { w: 2 }); m.glow([x, 1.95, 2.43], 1.2, .9); }
      m.pool((d0 + d1) / 2, 1.15, 1.25, .95); m.pool(3.1, 2.1, 1.1, .45);
      m.walker([[-4.1, 1.75], [(d0 + d1) / 2 - .3, 1.45], [(d0 + d1) / 2, .85]], { s: .8, coat: '#d9a13a', secs: 17, from: .3 }); m.walker([[4.2, 1.55], [(d0 + d1) / 2 + .4, 1.4], [(d0 + d1) / 2 + .1, .85]], { s: .8, coat: '#5f7a8c', secs: 18, from: .6 }); m.cyclist([[-4.2, 2.5], [4.3, 2.5]], { s: .85, secs: 13, coat: '#8c5f6a' }); m.vehicle('car', [[4.3, 2.85], [-4.2, 2.85]], { s: .8, secs: 11, from: .4 }); m.birds(0, -2, 5, 3);
    },
  },

  /* Aoi Matsuri, 15 May: the procession of the old court on Marutamachi street, in front of the Sakaimachi gate of the Kyoto
     Imperial Palace gardens. The Saio-dai in her palanquin, men in orange robes, the oxcart with its wisteria, riders, great
     red parasols with flowers. It goes by only by day; after dark there are the gate, the street and its lamps. */
  aoi: {
    seed: 89,
    build(m) {
      const WD = '#6b5446', TL = '#7c8187', ST = '#b9b3a7', PL = '#efe6d6', G = ['#7d9a62', '#8fae5f', '#6f8f5c'], OR = '#d5683a', L = 10.6, X0 = -5.3, SEC = 74;
      m.slab(-5.1, -4.4, 5.1, 4.5); m.lot([-5.1, -4.4, 5.1, 4.5], '#d9d2c3', { w: 0 }); m.lot([-5.1, .35, 5.1, 3.5], 'road', { w: 1 }); for (const x of row(-4.8, 4.2, 9)) m.lot([x, 1.9, x + .55, 1.98], 'white', { w: 0 }); m.lot([-5.1, 3.5, 5.1, 4.5], 'paving', { w: 2 });
      // the bank of the gardens: a low wall of stone, earth and grass above it, old trees
      const A = -1.55, B = 1.35; for (const [a, b] of [[-5.1, A - .55], [B + .55, 5.1]]) { m.isoBox(a, -4.4, 0, b, -.75, .62, { top: 'grass', left: ST, right: ST }); rubble(m, 'y', -.75, a, b, .03, .6); m.onto(a, -4.4, b, -.75, .62); m.lot([a, -.75, b, -.35], 'grass', { w: 0 }); } rubble(m, 'x', 5.1, -4.4, -.75, .03, .6); m.lot([A - .55, -4.4, B + .55, .35], '#e4dcc9', { w: 0 }); for (const x of [A - .55, B + .55]) m.path([[x, -.75, 0], [x, .35, 0]], 2);
      for (const [x, y, h, r, k] of [[-4.5, -3.8, 3.7, 1.05, 0], [-3.1, -3.9, 4.1, 1.15, 2], [-4.4, -2.3, 3.2, 1, 1], [-3, -2.4, 3.3, .95, 0], [2.8, -3.9, 4.1, 1.15, 0], [4.3, -3.8, 3.8, 1.05, 2], [2.9, -2.4, 3.3, .95, 1], [4.4, -2.2, 3.2, 1, 0]]) m.tree(x, y, .62, h, r, { mat: G[k] }); m.tree(-.6, -4.1, 0, 3.6, .95, { mat: G[1] }); m.tree(.9, -4.1, 0, 3.3, .9, { mat: G[2] }); cloudPine(m, 3.7, -1.2, .62, 1.7, { mat: '#6f9160' }); cloudPine(m, -3.7, -1.3, .62, 1.6, { lean: -1, mat: '#6f9160' }); for (const x of [-4.8, -2.7, 2.4, 4.8]) m.bush(x, -1.05, .82, .34, .24, { mat: G[1] });
      // the Sakaimachi gate: thick posts, two leaves with iron, a white wall on each side, tiles
      const Y = -1.3, H = 2.15; for (const x of [A, B]) { m.isoBox(x - .13, Y - .13, 0, x + .13, Y + .13, H, WD); m.isoBox(x - .09, Y - 1, 0, x + .09, Y - .82, H - .3, WD, { w: 2 }); m.isoBox(x - .06, Y - .9, H - .62, x + .06, Y, H - .48, WD, { w: 2 }); } m.isoBox(A - .3, Y - .1, H - .42, B + .3, Y + .1, H - .14, WD); m.isoBox(A - .2, Y - .2, H - .14, B + .2, Y + .2, H, WD, { w: 2 });
      m.isoBox(A + .13, Y - .95, .05, A + .2, Y - .08, H - .46, WD, { w: 1 }); m.isoBox(B - .2, Y - .95, .05, B - .13, Y - .08, H - .46, WD, { w: 1 }); for (const z of [.35, .95, 1.5]) m.rect('x', A + .2, Y - .92, z, Y - .1, z + .09, '#3c3532', { w: 3 }); for (const s of [[A - .55, A - .13], [B + .13, B + .55]]) { m.isoBox(s[0], Y - .08, 0, s[1], Y + .08, H - .62, PL); m.rect('y', Y + .08, s[0], 0, s[1], .22, ST, { w: 2 }); m.tileRoof(s[0], Y - .08, s[1], Y + .08, H - .62, .18, 'x', TL, { over: .12, gap: .16, wall: PL, cap: .06 }); }
      m.tileRoof(A - .3, Y - .5, B + .3, Y + .5, H, .72, 'x', TL, { over: .22, gap: .19, wall: PL, cap: .14 }); for (const x of [A, B]) m.chochin(x, Y + .28, H - .95, .13, .36, { mat: warm('#f4ecdc'), crest: '#4a4340', glow: 1.2 }); m.glow([-.1, Y + .3, 1.2], 1.8, .55, { core: false }); m.pool(-.1, -.2, 2.2, .7);
      m.rail([[-5, .2, 0], [A - .55, .2, 0]], .36, { gap: .32, mid: true }); m.rail([[B + .55, .2, 0], [5, .2, 0]], .36, { gap: .32, mid: true }); m.rail([[-5, 3.62, 0], [5, 3.62, 0]], .36, { gap: .32, mid: true }); for (const x of [-3.9, 3.9]) { m.lampPost(x, .02, 0, 2.2, { r: 1.2 }); m.pool(x, 1, 1.6, .5); } m.lampPost(0, 4.2, 0, 2, { r: 1.1 });
      // by day those who look on, behind the rails, and
      m.only('day', d => {
        const C = ['#5f7a8c', '#e6e0d3', '#caa15a', '#8c5f6a', '#4a4f57', '#9fb0a0', '#b8735c', '#d8d2c6']; for (const [i, x] of [-4.7, -4.35, -4.05, -3.55, -3.2, -2.85, -2.45, 2.2, 2.55, 2.85, 3.2, 3.6, 4.3, 4.65].entries()) d.stand(x, -.02 - (i % 2) * .12, 0, .66, C[i * 3 % 8]);
        // the procession: every part has its place on one long line and goes along it
        const go = (at, dy, o, kind) => { const w = [[X0, 1.93 + dy, 0], [X0 + L, 1.93 + dy, 0]], q = { secs: SEC, once: true, stay: true, from: ((at / L) % 1 + 1) % 1, ...o }; if (kind) d.vehicle(kind, w, q); else d.walker(w, { s: .74, ...q }); }, P0 = 5.5, bear = { robe: OR, hakama: '#f3efe6' };
        for (const [at, o] of [[P0 - 1, bear], [P0 - .5, bear], [P0 + .55, bear], [P0 + 1.05, bear], [9.7, { robe: '#3f7f86', hakama: '#8fd0c6' }], [7.9, { robe: '#f3efe6', parasol: '#a06bb8' }], [3.6, { robe: '#e9b53f', hakama: '#d5574a', hair: true }], [3, { robe: '#8fb04a', hakama: '#d5574a', hair: true }], [2.3, { robe: '#f3efe6', parasol: '#e58fa6' }], [.75, bear], [10.2, { robe: '#d98a95' }]]) go(at, -.62, o);
        go(P0, 0, { s: .98 }, 'palanquin'); go(.35, 0, { s: .92 }, 'oxcart'); go(8.75, 0, { s: .98, mat: '#33363d' }, 'rider'); go(7.25, .02, { robe: '#c94f47', hakama: '#d98a95', hair: true });
        for (const [at, o] of [[P0 - 1.05, bear], [P0 - .55, bear], [P0 + .5, bear], [P0 + 1, bear], [9.6, { robe: '#d98a95' }], [7.7, { robe: '#f3efe6', parasol: '#e0793a' }], [3.45, { robe: '#d5683a', hakama: '#c94f47', hair: true }], [2.85, { robe: '#e9b53f', hakama: '#c94f47', hair: true }], [.2, bear], [10.1, { robe: '#3f7f86', hakama: '#8fd0c6' }]]) go(at, .62, o);
        for (const [i, x] of [-4.6, -4.2, -3.5, -2.9, -2.5, -1.6, -1.1, -.5, .6, 1.2, 1.6, 2.4, 3, 3.4, 4.3].entries()) d.stand(x, 3.86 + (i % 3) * .14, 0, .66, C[i * 5 % 8], { umbrella: i === 4 ? '#e6e2d8' : i === 11 ? '#8fb0c0' : 0 });
      });
      // after dark the traffic is back
      m.only('night', n => { n.vehicle('car', [[5, 1.2], [-5, 1.2]], { s: 1.05, mat: '#efece4', secs: 9, once: true }); n.vehicle('bus', [[-5, 2.7], [5, 2.7]], { s: 1.05, mat: '#d6e3c6', band: '#2f6b4f', secs: 14, from: .35, once: true }); }); m.birds(1, -2, 5.6, 4);
    },
  },

  /* Kamigamo Shrine on the day of the Aoi Matsuri: the two cones of white sand before the Hosodono hall, the red two-storey
     gate of 1628 and the arched bridge over its stream; men in white wait beside a covered chest, and the banners, the red
     benches and the tent with its curtain in five colours are out for the day. */
  kamigamo: {
    seed: 90,
    build(m) {
      const BARK = '#7d6f63', RIM = '#5f5248', V = '#d95530', PL = '#f3ecdf', WD = '#5d4c42', ST = '#b7b1a6', SD = '#e6e1d6', GD = '#d9ab4a', WT = { t: '#9dbba0', l: '#8fb0a0', r: '#7a9a8f', nt: '#2b4a55', nl: '#233c46', nr: '#1b2e37' }, G = ['#7d9a62', '#6f8f5c', '#8fae5f', '#a9c26f'];
      m.slab(-6.1, -5, 6.1, 5); m.lot([-6.1, -5, 6.1, 5], '#ddd7ca', { w: 0 }); m.lot([-6.1, -5, 6.1, -3.4], 'grass', { w: 2 });
      // the hall: open on all sides, a red cloth under its eaves, a walk round it with gold on its posts
      const X0 = -4.3, X1 = -.3, B = -3.1, F = -1.5, Z = .42, E = 2.35; m.isoBox(X0 - .4, B - .4, 0, X1 + .4, F + .4, Z - .1, '#4c423c'); m.isoBox(X0 - .45, B - .45, Z - .1, X1 + .45, F + .45, Z, WD); m.isoBox(X0, B, Z, X1, B + .06, E, PL, { w: 2 }); const xs = row(X0, X1, 6); m.columns(xs.flatMap(x => [[x, F], [x, B]]), .07, Z, E, WD, { cap: 0 }); m.columns([[X1, (B + F) / 2]], .07, Z, E, WD, { cap: 0 });
      m.isoBox(X0 + .3, B + .5, Z, X1 - .3, F - .3, Z + .1, '#b8453a', { w: 2 }); for (let i = 0; i < 5; i++) m.rect('y', B + .5, xs[i] + .08, 1.05, xs[i + 1] - .08, 1.5, '#c94f3a', { w: 2 }); m.isoBox(X0, F - .05, 1.5, X1, F + .05, 1.62, WD, { w: 2, cast: false }); m.isoBox(X1 - .05, B, 1.5, X1 + .05, F, 1.62, WD, { w: 2, cast: false }); m.rail([[X0 - .4, F + .4, Z], [-2.85, F + .4, Z]], .28, { gap: .45, mid: true }); m.rail([[-1.75, F + .4, Z], [X1 + .4, F + .4, Z], [X1 + .4, B - .4, Z]], .28, { gap: .45, mid: true }); for (const p of [[X0 - .4, F + .4], [-2.85, F + .4], [-1.75, F + .4], [X1 + .4, F + .4]]) m.ball(...p, Z + .32, .05, GD); m.steps('y', F + .45, -2.8, -1.8, 0, 3, Z / 3, .55, WD);
      m.hipRoof(X0, B, X1, F, E, 1.55, 'x', BARK, { over: .62, hip: .5, sag: .42, curl: .22, gap: .42, wall: PL, cap: .18, horn: .12, eave: .16, rim: RIM, set: .16 }); for (const x of [-3.7, -.9]) { m.chochin(x, F + .1, 1, .13, .34, { mat: warm('#f4ecdc'), glow: 1.2 }); } m.glow([-2.3, F, .9], 1.7, .55, { core: false }); m.pool(-2.3, -.4, 2, .45);
      // the two cones, pine needles on their tips, sand raked in rings, a rope on low posts
      for (const x of [-3.5, -1.2]) { const y = .75; for (const r of [.78, .9, 1.02]) m.path(Iso.ring(x, y, r, 30).map(p => [...p, .01]), 3, true); m.loft(x, y, Iso.ring(0, 0, .66, 26), [[0, 1], [.5, .47], [.92, .06]], SD, { smooth: true }); for (const [a, b] of [[-.05, .16], [0, .2], [.05, .16]]) m.path([[x, y, .9], [x + a, y, .9 + b]], 2); } m.rail([[-4.8, -.35, 0], [.2, -.35, 0], [.2, 1.95, 0]], .2, { gap: 1.2 });
      // the gate and its corridors, white walls and green lattice between red posts
      romon(m, 2.5, 4.9, -3.2, -2, 0, 1.75, 3.45, 1.05, { mat: V, roof: BARK, rim: RIM }); for (const [a, b] of [[.75, 2.1], [5.3, 6]]) { m.isoBox(a, -3, 0, b, -2.3, .25, ST, { w: 2 }); m.isoBox(a, -2.95, .25, b, -2.35, 1.4, PL); const q = row(a, b, b - a > 1 ? 3 : 2); for (const x of q) m.isoBox(x - .05, -2.35, .25, x + .05, -2.3, 1.4, V, { w: 2, cast: false }); for (let i = 0; i + 1 < q.length; i++) m.lattice('y', -2.35, q[i] + .12, .62, q[i + 1] - .12, 1.12, 6, { back: '#4f8a6e', lit: false }); for (const z of [.5, 1.2]) m.isoBox(a, -2.35, z, b, -2.29, z + .07, V, { w: 2, cast: false }); m.rect('x', b, -2.95, .25, -2.35, 1.4, PL, { w: 1 }); m.hipRoof(a, -2.95, b, -2.35, 1.4, .55, 'x', BARK, { over: .3, ends: .12, hip: 0, sag: .3, gap: .36, wall: PL, cap: .1, eave: .12, rim: RIM }); }
      // the stream, and the bridge that only the gods may cross: closed with bamboo and white paper
      m.lot([[6.1, -1.25], [6.1, -.35], [2, -.35], [1.55, .1], [1.55, 5], [.75, 5], [.75, -.4], [1.4, -1.25]], WT, { w: 1 }); m.ripples(1.9, -1.15, 5.9, -.45, 0, 7); m.ripples(.85, .4, 1.45, 4.6, 0, 7); for (const [x, y] of [[1.6, .2], [1.62, 1.1], [1.6, 2.3], [1.63, 3.6], [.7, .8], [.68, 1.9], [.7, 3.1], [.68, 4.3], [2.4, -.3], [5.4, -.3], [2.2, -1.3], [5.6, -1.3]]) m.rock(x, y, 0, .13 + m.rnd() * .07, .14, '#a9a59b');
      const C = 3.7, ya = -1.55, yb = -.05, arc = t => .12 + .42 * Math.sin(t * Math.PI), pr = row(0, 1, 13).map(t => [ya + (yb - ya) * t, arc(t)]); m.extrude('x', [...pr, ...pr.map(([y, z]) => [y, z - .12]).reverse()], C - .42, C + .42, { side: '#caa27c', end: V }, { smooth: true }); for (const x of [C - .4, C + .4]) { const P = (t, u) => [x, ya + (yb - ya) * t, arc(t) + u]; for (let i = 0; i < 6; i++) m.beam(P(i / 6, .32), P((i + 1) / 6, .32), .07, '#dd6f4e', { w: 2 }); for (const t of [0, .33, .67, 1]) { m.beam(P(t, 0), P(t, t % 1 ? .32 : .42), .08, '#dd6f4e', { w: 2 }); if (!(t % 1)) m.ball(...P(t, .47), .055, GD); } } m.beam([C - .4, yb + .05, .42], [C + .4, yb + .05, .42], .05, '#cdb478', { w: 2 }); for (const h of [-.2, 0, .2]) m.patch('y', yb + .1, [[C + h - .03, .4], [C + h + .04, .4], [C + h + .01, .31], [C + h + .05, .31], [C + h + .02, .2], [C + h - .03, .2]], 'white', { w: 3 });
      // the chest under its orange cloth on a red pole, and those who carry it
      m.lot([-3.5, 2.95, -.9, 4.1], '#c9b184', { w: 2 }); m.isoBox(-2.85, 3.25, .14, -1.6, 3.8, .66, '#e0813c'); for (const z of [.25, .36, .47, .58]) { m.path(row(-2.85, -1.6, 15).map((x, i) => [x, 3.8, z + (i % 2) * .05]), 3); m.path(row(3.25, 3.8, 7).map((y, i) => [-1.6, y, z + (i % 2) * .05]), 3); } m.beam([-3.4, 3.52, .74], [-1, 3.52, .74], .09, '#b8322f', { w: 2 }); for (const [x, y] of [[-3.35, 3.95], [-2.95, 4.35], [-.95, 3.15], [-.75, 3.85]]) kneeler(m, x, y, 0, .7);
      // the tent for the guests: old shingles, a curtain in five colours, rows of folding chairs
      const TX = -5.85, TE = -4.95; m.isoBox(TX, -.5, .05, TE + .1, 4.1, .12, '#c9a878', { w: 2 }); ['#3f5f9e', '#e9bf4f', '#c94f3a', '#f3ecdf', '#5b4a86'].forEach((c, i, q) => { for (let k = 0; k < 2; k++) { const a = -.45 + (i + k * 5) * .452; m.rect('x', TX + .05, a, .12, a + .452, 1.15, warm(q[i], .05), { w: 2 }); } m.isoBox(TX + .05 + i * .175, 4.02, .12, TX + .05 + (i + 1) * .175, 4.06, 1.42, c, { w: 2, cast: false }); }); m.columns(row(-.45, 4.05, 4).map(y => [TE, y]), .045, .12, 1.35, '#b98f5f', { cap: 0 }); for (let i = 0; i < 9; i++) for (const x of [-5.45, -5.15]) { m.isoBox(x - .09, -.2 + i * .45, .3, x + .09, i * .45, .33, 'white', { w: 2, cast: false }); m.path([[x + .09, -.18 + i * .45, .12], [x + .09, -.02 + i * .45, .3]], 3); m.path([[x + .09, -.02 + i * .45, .12], [x + .09, -.18 + i * .45, .3]], 3); } m.tileRoof(TX, -.5, TE, 4.1, 1.35, .4, 'y', '#c3bcae', { over: .14, gap: .3, wall: '#b98f5f', cap: .04 }); m.glow([TE, 1.8, .9], 1.5, .5, { core: false });
      // benches with red cloth under the maples, a rock with a sacred rope, banners of the festival
      for (const [x, y] of [[2.5, 1.5], [3.7, 2.1]]) { m.isoBox(x, y, 0, x + .85, y + .42, .3, '#d5403a'); } m.sit(2.75, 1.7, .3, .62, '#5f7fae'); m.sit(3.95, 2.3, .3, .62, '#cfe0cf'); m.rock(5.3, 1.1, 0, .34, .46, '#a9a59b'); m.path([[5.02, 1.38, .26], [5.3, 1.46, .2], [5.58, 1.32, .26]], 1); const fl = (x, y) => { m.beam([x, y, 0], [x, y, 1.95], .045, 'steel'); m.beam([x, y, 1.9], [x + .52, y, 1.9], .035, 'steel'); m.isoBox(x + .04, y - .01, .5, x + .5, y + .01, 1.87, 'white', { w: 2 }); m.bush(x + .27, y + .02, 1.76, .1, .09, { mat: G[2], plain: true }); [...'賀茂祭'].forEach((c, i) => m.sign('y', y + .02, x + .27, 1.36 - i * .34, .22, c, { mat: '#2f2b2b' })); }; fl(2.2, 4.4); fl(3.4, 4.4); fl(4.6, 4.4);
      for (const [x, y, h, r, k] of [[-5.5, -4.4, 3.4, .95, 0], [-4.2, -4.5, 3.9, 1.05, 1], [-2.8, -4.5, 4.1, 1.05, 2], [-1.4, -4.5, 4, 1.05, 0], [0, -4.4, 3.7, 1, 1], [1.3, -4.4, 3.6, .95, 2], [2.6, -4.5, 4, 1, 0], [4, -4.5, 4.1, 1.05, 1], [5.4, -4.3, 3.7, .95, 0], [-5.6, -2.7, 2.6, .7, 2], [.35, -2.9, 2.3, .6, 1]]) m.tree(x, y, 0, h, r, { mat: G[k] }); m.tree(5.2, 2.3, 0, 2.6, .85, { mat: G[3] }); m.tree(2.1, 2.7, 0, 2, .62, { mat: G[3] }); for (const [x, y, r] of [[5.6, .3, .3], [2.3, .4, .28], [5.7, 3.4, .26]]) m.bush(x, y, r * .55, r, r * .7, { mat: G[2] }); m.stoneLantern(2.2, -1.62, 0, 1); m.stoneLantern(5.2, -1.62, 0, 1);
      m.walker([[-4.4, 2.4], [.1, 2.4]], { s: .6, coat: '#5f7a8c', secs: 24 }); m.walker([[5.8, .55], [4.6, .6], [4.55, 3.9]], { s: .6, coat: '#8c5f6a', secs: 22, from: .3 }); m.walker([[-.4, 4.7], [-4.6, 4.7]], { s: .6, coat: '#caa15a', secs: 22, from: .5, umbrella: '#e6e2d8' }); m.walker([[.3, -1.7], [.35, .2]], { s: .6, coat: '#7a4a68', secs: 12 }); m.birds(1, -3, 6.2, 4);
    },
  },

  /* Shimogamo Shrine on the day of the festival: the red two-storey gate of 1628 with white cloths, golden crests and great
     lanterns, the dancing hall behind it, on the right the Mitarashi pond with its stone steps and the little Inoue shrine at
     its end, on the left the old trees of the Tadasu forest and the earth path through them. */
  shimogamo: {
    seed: 91,
    build(m) {
      const BARK = '#7d6f63', RIM = '#5f5248', V = '#d2543a', PL = '#f3ecdf', WD = '#5d4c42', ST = '#c2bcb0', GD = '#dcae48', EA = '#cdbd9f', P = .42, WT = { t: '#93b0ab', l: '#8fb0a0', r: '#7a9a8f', nt: '#2b4a55', nl: '#233c46', nr: '#1b2e37' }, G = ['#7d9a62', '#6f8f5c', '#8fae5f', '#a9c26f'];
      m.slab(-6, -5, 6, 5); const L = 2, R = 5; for (const [a, b, c, d] of [[-6, -5, L, 5], [L, -5, R, -2.7], [R, -5, 6, 5]]) { m.isoBox(a, b, 0, c, d, P, { top: EA, left: ST, right: ST }); m.onto(a, b, c, d, P); } m.rect('z', P, -6, -5, L, -.1, '#e0dacc', { w: 2 });
      // the pond: steps of stone on both sides, a bed of round pebbles, clear water
      m.steps('x', L, -2.7, 5, 0, 3, P / 3, .6, ST); for (const i of [0, 1]) m.isoBox(R - .2 * (i + 1), -2.7, 0, R - .2 * i, 5, P * (2 - i) / 3, ST, { w: 2 }); m.lot([2.6, -2.7, 4.6, 5], '#bdb6a8', { w: 0 }); pebbles(m, 'z', 0, 2.62, 2.95, -2.6, 4.9); pebbles(m, 'z', 0, 4.28, 4.58, -2.6, 4.9); m.lot([2.98, -2.7, 4.24, 5], WT, { w: 2 }); m.ripples(3.05, -2.2, 4.2, 4.8, .01, 14);
      // the Inoue shrine over the spring, a red deck before it
      m.isoBox(3.1, -3.75, P, 4.1, -3.1, P + .2, ST, { w: 2 }); m.isoBox(3.2, -3.7, P + .2, 4, -3.15, 1.65, WD); m.lattice('y', -3.15, 3.32, P + .3, 3.88, 1.3, 6, { back: warm('#b98a5a'), late: .1, soft: .8 }); m.hipRoof(3.2, -3.7, 4, -3.15, 1.65, .62, 'x', BARK, { over: .34, hip: 0, sag: .4, curl: .1, gap: .3, wall: WD, cap: .1, eave: .11, rim: RIM }); m.karahafu(-3, -2.62, 3.6, 1.04, 1.5, .32, BARK, { t: .1, wall: WD, rim: RIM, gold: GD, gap: 0 }); for (const x of [3.18, 4.02]) m.beam([x, -2.7, P], [x, -2.7, 1.45], .06, WD, { w: 2 });
      m.isoBox(2.75, -2.95, P - .08, 4.45, -2.2, P, '#d97a55', { w: 2 }); m.rail([[2.78, -2.24, P], [4.42, -2.24, P], [4.42, -2.95, P]], .3, { gap: .28, mid: true }); m.beam([2.78, -2.22, P + .3], [4.42, -2.22, P + .3], .06, V, { w: 2 }); for (const x of [2.78, 3.33, 3.87, 4.42]) m.beam([x, -2.22, 0], [x, -2.22, P + .36], .07, V, { w: 2 }); for (const x of [3.3, 3.9]) m.chochin(x, -2.6, 1.05, .09, .22, { mat: warm('#f4ecdc'), glow: 1.1, soft: .9 }); m.glow([3.6, -2.4, .9], 1.2, .55, { core: false });
      // the red bridge at the near end
      const ya = 3.55, yb = 4.25, arc = t => P + .02 + .3 * Math.sin(t * Math.PI), pr = row(0, 1, 13).map(t => [L - .1 + (R - L + .2) * t, arc(t)]); m.extrude('y', [...pr, ...pr.map(([x, z]) => [x, z - .13]).reverse()], ya, yb, { side: '#caa27c', end: V }, { smooth: true }); for (const y of [ya, yb]) { const q = (t, u) => [L - .1 + (R - L + .2) * t, y, arc(t) + u]; for (let i = 0; i < 8; i++) m.beam(q(i / 8, .34), q((i + 1) / 8, .34), .07, V, { w: 2 }); for (const t of [0, .25, .5, .75, 1]) m.beam(q(t, 0), q(t, .4), .07, V, { w: 2 }); for (const t of [0, 1]) m.ball(...q(t, .45), .055, GD); }
      // the gate with its corridors
      const X0 = -3.6, X1 = -.7, F = -1; romon(m, X0, X1, -2.2, F, P, 1.95, 3.7, 1.1, { mat: V, roof: BARK, rim: RIM }); for (const [a, b] of [[-5.8, -4], [-.3, 1.6]]) { m.isoBox(a, -2.05, P, b, -1.3, P + .25, ST, { w: 2 }); m.isoBox(a, -2, P + .25, b, -1.35, P + 1.45, PL); const q = row(a + .05, b - .05, 4); for (const x of q) m.isoBox(x - .05, -1.35, P + .25, x + .05, -1.3, P + 1.45, V, { w: 2, cast: false }); for (let i = 0; i < 3; i++) m.lattice('y', -1.35, q[i] + .1, P + .62, q[i + 1] - .1, P + 1.15, 6, { back: '#6f9aa0', lit: false }); for (const z of [.5, 1.24]) m.isoBox(a, -1.35, P + z, b, -1.29, P + z + .07, V, { w: 2, cast: false }); m.rect('x', b, -2, P + .25, -1.35, P + 1.45, PL, { w: 1 }); m.hipRoof(a, -2, b, -1.35, P + 1.45, .55, 'x', BARK, { over: .3, ends: .12, hip: 0, sag: .3, gap: .36, wall: PL, cap: .1, eave: .12, rim: RIM }); }
      // dressed for the festival: white cloths with golden crests, lanterns, the black board, spears with a strip of gold cloth
      const xs = row(X0, X1, 4); for (let i = 0; i < 3; i++) { const a = xs[i] + .1, b = xs[i + 1] - .1; m.rect('y', F + .1, a, P + 1.02, b, P + 1.62, warm('#f7f2e6'), { w: 2 }); m.light('y', F + .101, [[a, P + 1.02], [b, P + 1.02], [b, P + 1.62], [a, P + 1.62]], .1, { soft: .4 }); m.patch('y', F + .105, Iso.ring((a + b) / 2, P + 1.32, .12, 14), GD); for (const h of [a + .12, b - .12]) m.draw('y', F + .105, [[h, P + 1.02], [h, P + 1.62]], 2); } for (const x of [-2.98, -1.32]) m.chochin(x, F + .22, P + .52, .17, .46, { mat: warm('#f4ecdc'), crest: '#3a3532', glow: 1.4 });
      m.isoBox(xs[2] - .11, F + .1, P + .62, xs[2] + .11, F + .14, P + 1.5, '#2f2b2b', { w: 2, cast: false }); [...'賀茂祭'].forEach((c, i) => m.sign('y', F + .15, xs[2], P + 1.27 - i * .25, .175, c, { mat: '#f7f2e6', night: '#e9d9b0' })); for (const x of [-4.1, -.2]) { m.isoBox(x - .16, -.55, P, x + .16, -.23, P + .4, V, { w: 2 }); m.beam([x, -.39, P], [x, -.39, P + 2.75], .06, '#2f2b2b', { w: 2 }); m.cyl(x, -.39, .12, P + 2.35, P + 2.42, GD, { n: 12, w: 2 }); m.loft(x, -.39, Iso.ring(0, 0, .06, 8), [[P + 2.75, 1], [P + 3.15, .1]], GD, { w: 2 }); m.isoBox(x + .04, -.36, P + 1.35, x + .18, -.34, P + 2.3, '#cfa84e', { w: 2, cast: false }); } m.pool(-2.15, .3, 2.2, .6);
      // the dancing hall behind the gate, the wood round everything
      m.isoBox(-3.3, -4.5, P, -.9, -3.3, P + .3, ST, { w: 2 }); m.columns(row(-3.2, -1, 4).flatMap(x => [[x, -3.4], [x, -4.4]]), .06, P + .3, 2.1, WD, { cap: 0 }); m.hipRoof(-3.2, -4.4, -1, -3.4, 2.1, 1.2, 'x', BARK, { over: .5, hip: .5, sag: .42, curl: .18, gap: .4, wall: PL, cap: .15, horn: .1, eave: .14, rim: RIM });
      for (const [x, y, h, r, k] of [[-5.4, -4.4, 3.6, .95, 0], [-4.2, -4.6, 3.9, .95, 1], [.1, -4.4, 3.7, 1, 2], [1.4, -4.5, 3.9, 1, 0], [2.6, -4.4, 3.7, .95, 1], [3.9, -4.6, 4, 1, 0], [5.2, -4.4, 3.8, 1, 2], [5.5, -3, 2.9, .7, 1], [5.55, -1.4, 2.3, .55, 3], [-5.5, .4, 4.2, 1.05, 1], [-5.4, 2, 4.4, 1.1, 0], [-4.1, 1.1, 4, 1, 2], [-5.3, 4.4, 4, 1, 1], [-3.7, 4.5, 3.4, .85, 0], [-2.3, 4.6, 3, .75, 2], [-.9, 4.6, 2.7, .7, 1], [.5, 4.5, 2.5, .65, 3], [-3.9, .3, 3.4, .8, 0]]) m.tree(x, y, P, h, r, { mat: G[k], trunk: .1 }); for (const [x, y, r] of [[1.6, 4.5, .3], [1.5, 2.6, .28], [1.6, 1, .26], [5.6, .4, .32], [5.5, 2, .3], [5.6, 3.3, .3], [-.6, 1.6, .3], [-.5, 3.4, .28]]) m.bush(x, y, P + r * .55, r, r * .72, { mat: G[2] });
      // the path with its low fence of bamboo and rope
      m.patch('z', P, [[-6, 2.5], [-2.9, 2.5], [-2.9, -.25], [-1.4, -.25], [-1.4, 3.75], [-6, 3.75]], '#e4d8bf', { w: 2 }); for (const w of [[[-6, 3.88, P], [-1.27, 3.88, P], [-1.27, .5, P]], [[-6, 2.38, P], [-3.02, 2.38, P], [-3.02, .5, P]]]) m.rail(w, .22, { gap: .6 }); m.stoneLantern(.75, .1, P, 1.1); m.stoneLantern(-3.4, 1.2, P, 1.1);
      m.sit(2.18, .4, P * .66, .56, '#5f7a8c'); m.sit(2.18, 1.1, P * .66, .56, '#e6e0d3'); m.sit(2.4, -1.1, P * .33, .56, '#caa15a'); m.sit(4.95, .6, P * .66, .56, '#8c5f6a'); m.sit(4.95, 2.4, P * .66, .56, '#9fb0a0'); m.walker([[2.75, 2.9], [2.75, -1.6]], { s: .6, coat: '#e6e0d3', secs: 22 }); m.walker([[-5.8, 3.3, P], [-1.8, 3.3, P], [-1.9, .2, P]], { s: .6, coat: '#d9a13a', secs: 32, from: .1 }); m.walker([[-2.4, .3, P], [-2.4, 2.9, P], [-5.8, 2.9, P]], { s: .6, coat: '#5f7a8c', secs: 34, from: .3 }); m.walker([[1.4, 0, P], [1.5, 3.2, P]], { s: .6, coat: '#7a4a68', umbrella: '#e6e2d8', secs: 18 }); m.walker([[5.3, 3, P], [5.2, -2, P]], { s: .6, coat: '#6f8f5c', secs: 24, from: .4 }); m.birds(1, -2, 6.6, 4);
    },
  },

  /* Kamiya, an izakaya in an old town house on Kiyamachi street by the narrow Takase river. The right half is left open, so
     that one sees the counter: menus in chalk, an old poster, glasses, pans on the wall. A guess from the photographs taken
     inside; there was none of the whole house. */
  kamiya: {
    seed: 92,
    build(m) {
      const WD = '#7a4f3a', DK = '#54443c', PL = '#ead9b8', TL = '#8b9094', ST = '#c6bfb2', IN = warm('#d9b483'), IF = warm('#c49a6a'), OAK = warm('#a86f45'), CL = '#f6efe0', BB = warm('#4a4340', .05), P = .34, WT = { t: '#9dbba0', l: '#8fb0a0', r: '#7a9a8f', nt: '#2b4a55', nl: '#233c46', nr: '#1b2e37' }, G = ['#a9c26f', '#8fae5f', '#7d9a62'];
      m.slab(-3.3, -3.5, 3.3, 3.7); m.lot([-3.3, 2.4, 3.3, 3.7], WT, { w: 0 }); m.ripples(-3, 2.6, 3.1, 3.55, 0, 12); m.isoBox(-3.3, -3.5, 0, 3.3, 2.4, P, { top: '#d6cfc1', left: ST, right: ST }); m.onto(-3.3, -3.5, 3.3, 2.4, P); rubble(m, 'y', 2.4, -3.3, 3.3, .02, P - .02); m.grid(-3.3, 1.2, 3.3, 2.4, P, .55, .4); m.isoBox(-3.3, 2.32, P, 3.3, 2.46, P + .08, ST, { w: 2 });
      // the left half, whole: a low upper floor with a barred window, tiles, the door behind its white cloth
      const X0 = -2.75, M = -.35, X1 = 2.75, B = -2.3, F = 1, f = P + .14, L = P + 2.3, H = P + 3.55; m.isoBox(X0 - .05, B - .05, P, X1 + .05, F + .1, f, ST); m.isoBox(X0, B, f, M, F, H, PL); for (const x of [X0, -1.95, M - .1]) m.isoBox(x, F, f, x + .1, F + .06, H - .02, WD, { w: 2, cast: false }); for (const z of [L - .06, L + .32]) m.isoBox(X0, F, z, M, F + .07, z + .1, WD, { w: 2, cast: false }); m.lattice('y', F, -2.45, L + .5, -.65, H - .42, 14, { back: warm('#caa676'), late: .3, soft: .8, mat: WD });
      m.rect('y', F, -1.8, f, -.5, L - .3, IN, { w: 1 }); m.light('y', F + .001, [[-1.8, f], [-.5, f], [-.5, L - .3], [-1.8, L - .3]], .05, { soft: .95 }); for (const x of [-1.8, -1.15, -.56]) m.isoBox(x, F, f, x + .06, F + .05, L - .3, WD, { w: 2, cast: false }); m.lattice('y', F, -2.62, f + .5, -2, L - .5, 6, { back: IN, late: .05, soft: .85, mat: WD }); m.rect('y', F + .005, -2.62, f + .04, -2, f + .44, WD, { w: 2 }); planks(m, 'y', F + .006, -2.62, -2, f + .04, f + .44, .12);
      m.noren('y', F + .14, -1.85, f + .95, -.45, L - .42, 4, CL, { late: .02, soft: .85 }); [...'かみや'].forEach((c, i) => m.sign('y', F + .19, -1.5 + i * .35, f + 1.2, .27, c, { mat: '#3a3230', night: '#4a2f1a' })); pent(m, X0 - .15, M + .12, F, L + .28, .5, .3, TL, .2); m.tileRoof(X0, B, M, F, H, .95, 'x', TL, { over: .26, ends: .12, gap: .2, wall: PL, cap: .12 });
      // a ball of cedar twigs, a board with the name, a lantern
      m.path([[-2.3, F + .42, L - .02], [-2.3, F + .42, L - .16]], 2); m.ball(-2.3, F + .42, L - .34, .19, '#8c8a58'); m.isoBox(-2.72, F + .3, f, -2.68, F + .55, f + .9, OAK, { w: 2 }); m.chochin(-.28, F + .34, f + 1.12, .15, .42, { mat: warm('#d9503a'), mark: '#2b2523', late: .02 }); m.lamp('y', F + .1, -1.9, L - .36, { r: 1 });
      // the right half, cut open: the wall with the menu and the poster, the kitchen, the counter
      m.rect('z', f, M, B, X1, F, IF, { w: 1 }); m.isoBox(M, B, f, X1, B + .1, L, { top: DK, left: IN, right: DK }); m.isoBox(M - .02, B, f, M + .08, F, L, { top: DK, left: DK, right: IN }, { w: 1 }); m.light('x', M + .081, [[B + .1, f], [F, f], [F, L], [B + .1, L]], .02, { soft: .5 }); m.light('y', B + .101, [[M + .1, f], [X1, f], [X1, L], [M + .1, L]], .02, { soft: .5 });
      const wx = M + .085; m.rect('x', wx, -.95, f + 1, .02, L - .12, BB, { w: 2 }); for (let k = 0; k < 2; k++) for (let i = 0; i < 9; i++) { const a = -.88 + k * .45, z = L - .24 - i * .1; m.draw('x', wx + .002, [[a, z], [a + .24 + m.rnd() * .08, z]], 3); m.rect('x', wx + .003, a, z - .012, a + .3, z + .012, warm('#e9e2d2'), {}); } m.rect('x', wx, .16, f + 1.05, .78, L - .14, warm('#e6b877'), { w: 2 }); m.rect('x', wx + .002, .16, L - .42, .78, L - .14, BB); m.rect('x', wx + .003, .26, L - .33, .68, L - .23, '#c8412f'); for (const [a, b] of [[.22, .42], [.52, .72]]) m.rect('x', wx + .003, a, f + 1.28, b, f + 1.58, '#5b4a40', { w: 3 }); m.rect('x', wx + .003, .22, f + 1.1, .72, f + 1.18, '#5b4a40');
      const by = B + .105; for (const z of [f + 1.15, f + 1.6]) m.isoBox(M + .3, by, z, 1.5, by + .24, z + .05, OAK, { w: 2, cast: false }); for (const [z, n, c] of [[f + 1.2, 9, ['#d9e2df', '#8a5f45', '#e9dcc2']], [f + 1.65, 9, ['#8a5f45', '#cfd8d5', '#6f8fa0']]]) for (let i = 0; i < n; i++) m.cyl(M + .4 + i * .165, by + .12, .055, z, z + .16 + (i % 3) * .05, warm(c[i % 3]), { n: 8, w: 3, cast: false }); for (const [x, r] of [[1.75, .15], [2.12, .19], [2.48, .13]]) { m.patch('y', by, Iso.ring(x, f + 1.35, r, 16), warm('#8b8e90'), { w: 2 }); m.draw('y', by + .002, [[x, f + 1.35 + r], [x, f + 1.9]], 2); } m.isoBox(M + .3, by, f, 2.55, by + .45, f + .85, warm('#c9ccc9')); m.cyl(1.9, by + .22, .17, f + .85, f + 1.1, 'steel', { n: 16, w: 2 }); m.steam(1.9, by + .22, f + 1.15, .8); m.isoBox(1, by + .06, f + .85, 1.5, by + .38, f + .9, 'steel', { w: 2 });
      m.isoBox(M + .55, -.75, f, 2.3, -.3, f + .95, OAK); m.isoBox(M + .45, -.9, f + .95, 2.4, -.18, f + 1.03, warm('#d3985f')); planks(m, 'y', -.3, M + .55, 2.3, f, f + .95, .16); for (const [i, x] of [.45, 1.05, 1.65, 2.2].entries()) { m.cyl(x, .22, .17, f + .5, f + .58, OAK, { n: 14, w: 2 }); m.cyl(x, .22, .04, f, f + .5, DK, { n: 8, w: 2, cast: false }); m.cyl(x - .1, -.42, .05, f + 1.03, f + 1.17, warm(['#e9dcc2', '#cfd8d5'][i % 2]), { n: 10, w: 2, cast: false }); m.cyl(x + .12, -.5, .11, f + 1.03, f + 1.07, warm('#8a5f45'), { n: 12, w: 2, cast: false }); } m.sit(.45, .3, f + .56, .8, '#d9a13a'); m.sit(1.05, .3, f + .56, .8, '#5f7a8c'); m.stand(1.35, -1.25, f, 1.12, '#33363d');
      for (const x of [.75, 1.75]) { m.path([[x, -.5, L + .35], [x, -.5, f + 1.85]], 2); m.cyl(x, -.5, .12, f + 1.72, f + 1.85, warm('#e9dcc2'), { n: 12, w: 2, cast: false }); m.glow([x, -.5, f + 1.68], 1, .9); } m.beam([M, -.5, L + .3], [X1, -.5, L + .3], .08, DK, { w: 2 }); m.glow([1.2, -.2, f + .9], 2, .55, { core: false }); for (const [a, b] of [[M + .04, F], [X1 - .06, F], [X1 - .06, B + .06]]) m.beam([a, b - .04, f], [a, b - .04, L + .3], .1, DK, { w: 2 }); m.beam([M, F - .04, L + .3], [X1, F - .04, L + .3], .1, DK, { w: 2 }); m.beam([X1 - .06, B, L + .3], [X1 - .06, F, L + .3], .1, DK, { w: 2 }); m.isoBox(M + .1, F - .06, f, X1, F, f + .32, DK, { w: 2 });
      // a small garden behind it
      m.isoBox(M, -3.35, P, X1, -3.22, P + 1.5, '#d3b98e'); m.tree(1.9, -2.8, P, 3.3, .75, { mat: G[1] }); m.tree(.5, -2.85, P, 2.8, .6, { mat: G[2] }); m.bush(2.6, -2.7, P + .2, .3, .24, { mat: G[0] });
      // the river's edge: willows, a lamp, a little bridge of stone
      const willow = (x, y, h) => { m.beam([x, y, P], [x + .06, y, P + h * .72], .13, '#8a6a52', { w: 2 }); for (const [a, b, z, r, t] of [[-.42, .1, .62, .2, .62], [.45, -.1, .6, .2, .6], [0, -.3, .7, .24, .55], [-.2, .3, .58, .2, .66], [.25, .3, .6, .2, .62], [0, 0, .86, .5, .26]]) m.bush(x + a, y + b, P + h * z, r, t * h / 2.6, { mat: G[t < .3 ? 1 : 0] }); }; willow(-2.75, 2.1, 2.3); willow(2.95, 1.95, 2.2); m.isoBox(-.35, 2.3, P - .02, .55, 3.7, P + .08, ST, { w: 1 }); for (const x of [-.33, .53]) m.rail([[x, 2.4, P + .08], [x, 3.65, P + .08]], .3, { gap: .6 }); m.lampPost(1.55, 2.2, P, 2.2, { r: 1.2 });
      m.pool(-1.15, 1.6, 1.4, .95); m.pool(1.3, 1.4, 1.7, .8); m.glow([-1.1, 2.9, 0], .9, .3, { core: false }); m.glow([1.4, 2.9, 0], .9, .3, { core: false });
      m.walker([[-1.75, 1.85, P], [1.2, 1.85, P]], { s: 1.12, coat: '#8c5f6a', secs: 16, from: .1 }); m.walker([[1.2, 1.45, P], [-1.1, 1.5, P], [-1.12, 1.12, P]], { s: 1.12, coat: '#4f6b82', secs: 20, from: .45 }); m.birds(-1, -2, 5.6, 3);
    },
  },

  /* Blue Bottle Coffee in Kyoto, by Jo Nagasaka (Schemata Architects): a town house over a hundred years old whose timber
     frame stands free behind two storeys of glass, paper screens with the blue bottle upstairs on the right, and a court of
     pale gravel that runs on into the room. Of the front house one sees only its porch; the house itself is cut low. */
  bluebottle: {
    seed: 93,
    build(m) {
      const WD = '#5e4a40', OL = '#8a6a50', TL = '#7f8488', OC = '#dfc592', CO = '#d4d1c9', GV = '#e0dace', LP = '#c98f58', IN = warm('#d9bd90'), BL = { t: '#3aa7d6', l: '#3aa7d6', r: '#2f8fb8', nt: '#2f7fa3', nl: '#2f7fa3', nr: '#2f7fa3' }, G = ['#8fae5f', '#7d9a62', '#a9c26f'];
      m.slab(-4.3, -4, 4.3, 5.2); m.lot([-4.3, -4, 4.3, 5.2], GV, { w: 0 }); pebbles(m, 'z', 0, -3.4, 4.1, -.2, 3); m.lot([-3.4, -1, 3.4, -.35], CO, { w: 2 }); m.lot([-2.3, 1.3, -1.6, 5.2], CO, { w: 2 });
      const X0 = -3.2, A = -1.15, C = .85, X1 = 3.2, B = -3.7, F = -1, H = 4.75, L = 2.55;
      // the glass on the left, two floors high: a dark grid, people at the tables behind it
      m.isoBox(X0, B, 0, A, F, H, WD); m.windowBand('y', F, X0 + .08, .1, A - .06, H - .42, { n: 3, bars: [.24, .49, .74], wall: WD, lit: 1, late: .1 }); m.rect('y', F + .004, X0 + .5, .72, A - .3, .78, warm('#efe9dc'), { w: 3 }); for (const [x, c] of [[-2.7, '#33363d'], [-2.25, '#5f7a8c'], [-1.7, '#b8735c']]) { m.rect('y', F + .003, x - .12, .5, x + .12, .98, c, { w: 3 }); m.patch('y', F + .003, Iso.ring(x, 1.08, .08, 10), '#6b564a'); m.path([[x - .1, F + .005, .5], [x - .1, F + .005, .12]], 3); m.path([[x + .1, F + .005, .5], [x + .1, F + .005, .12]], 3); }
      // the middle, open: the old frame, the white counter, the ring of light under the beams
      m.isoBox(A, B, 0, C, -2.75, H, { top: WD, left: IN, right: IN }); m.lot([A, -2.75, C, F], CO, { z: .02, w: 0 }); m.rect('x', A + .001, -2.75, 0, F - .1, H - .3, IN, { w: 1 }); m.light('x', A + .002, [[-2.75, 0], [F - .1, 0], [F - .1, H - .3], [-2.75, H - .3]], .05, { soft: .7 }); m.light('y', -2.75, [[A, 0], [C, 0], [C, H - .2], [A, H - .2]], .05, { soft: .7 }); for (let i = 0; i < 4; i++) m.isoBox(A + .2 + i * .42, -2.75, 1.55, A + .5 + i * .42, -2.7, 1.95, warm(['#c98f58', '#e9dfc9', '#8a6a50', '#d9b36a'][i]), { w: 3, cast: false }); m.isoBox(-.8, -2.1, .02, .62, -1.72, .92, warm('#f3f0e8')); m.cyl(-.5, -1.9, .1, .92, 1.16, warm('#d9d6cd'), { n: 12, w: 2 }); m.isoBox(-.1, -2.04, .92, .35, -1.8, 1.2, warm('#8b8e90'), { w: 2 }); m.steam(-.5, -1.9, 1.25, .6);
      for (const y of [-2.6, F - .06]) for (const z of y < -2 ? [L, 3.7] : [L]) m.isoBox(A, y - .06, z - .1, C, y + .06, z + .08, OL, { w: 2 }); for (const x of [-.5, .2]) m.isoBox(x - .05, -2.7, L - .04, x + .05, F, L + .06, OL, { w: 2, cast: false }); for (const x of [-.35, .3]) m.beam([x, F - .06, L + .1], [x, F - .06, H - .1], .09, OL, { w: 2 }); m.path([[-.85, F + .02, 3.05], [.55, F + .02, 3.05], [.55, F - .7, 3.05], [-.85, F - .7, 3.05]], 1, true); m.glow([-.15, F - .3, 3.05], 1.3, .7, { core: false }); for (const x of [A, C]) m.isoBox(x - .07, F - .08, 0, x + .07, F + .05, H, WD, { w: 1 }); m.glow([-.15, -1.6, 1.3], 1.7, .7, { core: false });
      // on the right: paper screens behind one large pane, the bottle; below, sliding doors of new wood under a little roof
      m.isoBox(C, B, 0, X1, F, H, WD); m.rect('y', F, C + .08, L + .28, X1 - .06, H - .42, warm('#f6f2e8'), { w: 1 }); m.lattice('y', F + .002, C + .14, L + .34, X1 - .12, H - .48, 12, { back: warm('#f6f2e8'), rows: 5, late: .1, soft: .75, pen: 3 }); m.rect('y', F + .006, C + .08, L + .06, X1 - .06, L + .28, LP, { w: 2 });
      const bx = 2.62, bz = 3.28, bt = [[-.15, 0], [.15, 0], [.15, .42], [.06, .56], [.06, .7], [.09, .7], [.09, .77], [-.09, .77], [-.09, .7], [-.06, .7], [-.06, .56], [-.15, .42]].map(([h, z]) => [bx + h, bz + z]); m.patch('y', F + .012, bt, BL, { w: 2 });
      for (const [i, x] of row(C + .1, X1 - .72, 4).entries()) { m.isoBox(x, F, .06, x + .56, F + .05, L - .34, i ? LP : WD, { w: 2, cast: false }); if (i !== 2) m.windowBand('y', F + .05, x + .06, .32, x + .5, L - .44, { n: 1, bars: [.5], wall: i ? LP : WD, lit: 1, late: .1 * i }); } m.windowBand('x', X1, -3, 2.95, -1.8, 3.8, { n: 3, bars: [.5], wall: WD, late: .3 }); planks(m, 'x', X1, B, F, 0, H, .18); pent(m, C, X1 + .12, F, L + .06, .42, .2, TL, .18);
      m.tileRoof(X0, B, X1, F, H, 1.05, 'x', TL, { over: .3, gap: .2, wall: OC, cap: .11 });
      // the court: benches with their guests, the queue between its ropes, white high tables under the porch
      for (const [x, y] of [[-2.7, .55], [-1.35, .75]]) { m.isoBox(x - .55, y - .14, .32, x + .55, y + .14, .4, LP, { w: 2 }); for (const h of [-.42, .36]) m.isoBox(x + h, y - .1, 0, x + h + .06, y + .1, .32, LP, { w: 2, cast: false }); } m.sit(-1.6, .75, .4, .86, '#3f4f6b'); m.sit(-1.1, .75, .4, .86, '#5f6f8c'); m.isoBox(-2.02, .6, .06, -1.84, .86, .5, '#3a3a3c', { w: 2 }); const pole = (x, y) => { m.cyl(x, y, .1, 0, .04, 'steel', { n: 12, w: 2, cast: false }); m.beam([x, y, 0], [x, y, .72], .05, 'steel', { w: 2 }); }; for (const p of [[-.25, .15], [.55, .15], [1.45, .2], [.55, .95], [1.45, 1]]) pole(...p); for (const [a, b] of [[[-.25, .15], [.55, .15]], [[.55, .15], [1.45, .2]], [[.55, .95], [1.45, 1]]]) m.path([[...a, .66], [...b, .66]], 1);
      for (const [x, y, c] of [[.15, -.5, '#e6e0d3'], [.75, .52, '#d9a13a'], [1.2, .58, '#5f7a8c'], [1.75, .62, '#8c5f6a']]) m.stand(x, y, 0, 1, c);
      // the porch of the front house, old posts under a tiled roof, and its ochre wall, cut
      m.lot([.9, 3.15, 3.3, 4.9], CO, { w: 2 }); m.isoBox(.9, 4.9, 0, 3.35, 5.1, 1.05, { top: '#8a6a50', left: OC, right: OC }); for (const x of [1.02, 2.1, 3.15]) for (const y of [3.27, 4.05]) m.isoBox(x - .06, y - .06, 0, x + .06, y + .06, 1.85, OL, { w: 2 }); m.isoBox(.9, 3.21, 1.75, 3.3, 3.33, 1.88, OL, { w: 2 }); m.isoBox(3.1, 3.21, 1.75, 3.22, 4.9, 1.88, OL, { w: 2 }); m.extrude('x', [[2.9, 1.85], [4.9, 2.4], [4.9, 2.5], [2.9, 1.95]], .75, 3.45, TL); for (const x of row(.95, 3.25, 13)) m.path([[x, 2.9, 1.952], [x, 4.9, 2.502]], 3); for (const x of [1.5, 2.55]) { m.isoBox(x - .3, 3.7, .8, x + .3, 3.95, .84, 'white', { w: 2 }); m.path([[x + .26, 3.9, 0], [x + .26, 3.9, .8]], 2); m.path([[x - .26, 3.9, 0], [x - .26, 3.9, .8]], 2); } m.glow([2.1, 3.45, 1.5], 1.3, .6, { core: false });
      // the walls of the neighbours, trees, light on the gravel
      m.isoBox(-4.3, -4, 0, -4.12, 5, 1.7, OC); m.tileRoof(-4.3, -4, -4.12, 5, 1.7, .14, 'y', TL, { over: .07, gap: .24, wall: OC, cap: .05 }); m.tree(-3.75, .1, 0, 3.6, .85, { mat: G[0] }); m.tree(-3.7, 2.9, 0, 2.8, .65, { mat: G[1] }); for (const [x, y, r, k] of [[-3.7, -.6, .34, 1], [-3.75, .9, .36, 0], [-3.8, 1.8, .32, 2], [-3.75, 4.3, .32, 0], [3.75, -.4, .3, 1], [3.85, .7, .28, 0], [3.8, 2, .3, 1], [3.8, 3.3, .28, 2]]) m.bush(x, y, r * .6, r, r * .85, { mat: G[k] }); m.pool(-2, .1, 1.9, .9); m.pool(1.6, -.1, 1.8, .85); m.pool(0, 0, 1.6, .7);
      m.walker([[-1.8, 5], [-1.8, 1.7], [-.6, 1], [.3, .55]], { s: 1, coat: '#7a4a68', secs: 14 }); m.walker([[-2.1, 5], [-2.1, 1.5], [-.7, .5], [-.5, -.5]], { s: 1, coat: '#6f8f5c', secs: 16, from: .5 }); m.birds(0, -2, 6.6, 3);
    },
  },

  /* Nanzen-ji: the Sanmon of 1628, 22 m of dark timber on great posts, with a stair house on each side; the stone lantern,
     over 6 m high; and behind it the Dharma Hall with its ochre walls, cusped windows and bells at the corners of its
     eaves. The way between them is shorter here than it is. */
  nanzenji: {
    seed: 94,
    build(m) {
      const WD = '#6c5d52', DK = '#55483f', TL = '#83878b', PL = '#ece4d4', OC = '#dfb968', ST = '#c1bbaf', G = ['#8fae5f', '#7d9a62', '#a9c26f', '#6f8f5c'], RF = { sag: .4, curl: .24, gap: .2, eave: .14, rim: '#6f7377' };
      m.slab(-6, -6, 6, 4.8); m.lot([-6, -6, 6, 4.8], '#ddd6c7', { w: 0 }); m.lot([-2.7, 1.6, -.3, 4.8], 'paving', { w: 2 }); m.grid(-2.7, 1.6, -.3, 4.8, 0, .6, .6); m.lot([[-.3, 3], [4.8, 3], [4.8, -2.2], [3.2, -2.2], [3.2, 1.8], [-.3, 1.8]], 'paving', { w: 2 });
      // the gate: six posts along its front, three ways through between walls of boards
      const X0 = -4, X1 = 1, D0 = -1.6, D1 = .55, S = .36, L = 2.75, U = 2.98, UE = 4.62; m.isoBox(X0 - .45, D0 - .35, 0, X1 + .45, D1 + .4, S, ST); m.steps('y', D1 + .4, -3, 0, 0, 3, S / 3, .6, ST); const P = row(X0, X1, 6), my = (D0 + D1) / 2 - .1;
      m.isoBox(X0, D0, S, X1, D0 + .08, L, DK, { w: 2 }); for (let i = 0; i < 5; i++) { const a = P[i] + .14, b = P[i + 1] - .14; if (i > 0 && i < 4) { m.rect('y', D0 + .081, a, S, b, 1.75, warm('#a9c477', .1), { w: 1 }); m.rect('y', D0 + .082, a, S, b, S + .28, '#d9cfae'); for (let k = 0; k < 5; k++) m.bush(a + .12 + k * (b - a - .24) / 4, D0 + .1, .98 + (k % 2) * .24, .14, .2, { mat: G[(k + i) % 3], plain: true, near: .01 }); } else { m.rect('y', D0 + .081, a, S, b, L - .7, WD, { w: 2 }); planks(m, 'y', D0 + .083, a, b, S, L - .7, .13); } }
      m.isoBox(X1 - .06, D0, S, X1, D1 - .7, L, WD); planks(m, 'x', X1, D0, D1 - .7, S, L - .4, .15); const post = (x, y) => { m.cyl(x, y, .2, S, S + .1, ST, { n: 20, w: 2 }); m.cyl(x, y, .135, S + .1, L - .3, WD, { n: 18, w: 1 }); }; for (const x of P) { post(x, D1); if (x > -3.9 && x < .9) post(x, my); } post(X1, my);
      for (const z of [1.9, L - .5]) { m.isoBox(X0 - .1, D1 - .07, z, X1 + .1, D1 + .07, z + .14, WD, { w: 2, cast: false }); m.isoBox(X1 - .07, D0, z, X1 + .07, D1, z + .14, WD, { w: 2, cast: false }); } m.isoBox(X0 - .2, D0 - .1, L - .3, X1 + .2, D1 + .2, L, DK, { w: 2 }); for (const x of row(X0, X1, 17)) m.isoBox(x - .05, D1 + .2, L - .26, x + .05, D1 + .34, L - .06, WD, { w: 3, cast: false }); for (const y of row(D0 + .1, D1, 7)) m.isoBox(X1 + .2, y - .05, L - .26, X1 + .34, y + .05, L - .06, WD, { w: 3, cast: false });
      m.hipRoof(X0, D0, X1, D1, L, .12, 'x', TL, { ...RF, over: .62, hip: 1, top: .5, deck: TL, cap: 0 }); m.isoBox(X0 + .15, D0 + .2, L + .1, X1 - .15, D1 - .2, UE, DK); m.isoBox(X0 - .12, D0 - .05, U - .12, X1 + .12, D1 + .06, U, WD, { w: 2 }); m.rail([[X0 - .08, D1 + .03, U], [X1 + .08, D1 + .03, U], [X1 + .08, D0, U]], .26, { gap: .24, mid: true });
      for (const [s, c, a, b, n] of [['y', D1 - .2, X0 + .15, X1 - .15, 6], ['x', X1 - .15, D0 + .2, D1 - .2, 3]]) { const q = row(a, b, n); for (const h of q) m.isoBox(...(s === 'y' ? [h - .06, c, U, h + .06, c + .05, UE] : [c, h - .06, U, c + .05, h + .06, UE]), WD, { w: 2, cast: false }); for (let k = 0; k + 1 < n; k++) m.lattice(s, c, q[k] + .12, U + .1, q[k + 1] - .12, UE - .92, 7, { back: PL, lit: false, pen: 3 }); m.isoBox(...(s === 'y' ? [a, c, UE - .84, b, c + .1, UE - .7] : [c, a, UE - .84, c + .1, b, UE - .7]), WD, { w: 2, cast: false }); }
      m.hipRoof(X0 + .15, D0 + .2, X1 - .15, D1 - .2, UE, 1.25, 'x', TL, { ...RF, over: .66, hip: .58, wall: PL, cap: .2, horn: .2, set: .16 }); m.glow([-1.5, -.2, 1.3], 2.2, .55, { core: false }); for (const x of [-2.5, -.5]) m.glow([x, .2, L - .6], 1, .5, { core: false }); m.pool(-1.5, 1.4, 2, .5);
      // the stair houses at its sides
      for (const [a, b] of [[-5.55, -4.75], [1.75, 2.55]]) { m.isoBox(a - .1, D0 + .1, 0, b + .1, .35, .2, ST, { w: 2 }); m.isoBox(a, D0 + .2, .2, b, .25, 1.55, PL); m.isoBox(a, D0 + .2, .2, b + .01, .26, .62, WD, { w: 2 }); for (const x of [a, b - .08]) m.isoBox(x, .25, .2, x + .08, .3, 1.55, WD, { w: 2, cast: false }); m.archWindow('y', .27, (a + b) / 2 - .15, .74, (a + b) / 2 + .15, 1.24, { n: 1, lit: .8 }); for (const y of row(D0 + .3, .15, 3)) m.isoBox(b, y - .04, .2, b + .04, y + .04, 1.55, WD, { w: 2, cast: false }); m.tileRoof(a, D0 + .2, b, .25, 1.55, .62, 'y', TL, { over: .24, gap: .2, wall: PL, cap: .1 }); }
      // the Dharma Hall: a skirt roof round a high one; ochre between dark posts, windows like flames
      const h0 = 1.7, h1 = 5.6, b0 = -5.5, b1 = -3.1, E1 = 1.62, E2 = 3; m.isoBox(h0 - .35, b0 - .3, 0, h1 + .3, b1 + .4, .3, ST); m.steps('y', b1 + .4, 3.1, 4.2, 0, 2, .15, .4, ST); m.isoBox(h0, b0, .3, h1, b1, E1, OC); for (const [s, c, a, b, n, sk] of [['y', b1, h0, h1, 6, 2], ['x', h1, b0, b1, 5, -1]]) { const q = row(a, b, n); for (const h of q) m.isoBox(...(s === 'y' ? [h - .05, c, .3, h + .05, c + .05, E1] : [c, h - .05, .3, c + .05, h + .05, E1]), DK, { w: 2, cast: false }); for (let k = 0; k + 1 < n; k++) { const u = (q[k] + q[k + 1]) / 2; m.rect(s, c + .001, q[k] + .05, .3, q[k + 1] - .05, .62, DK, { w: 2 }); if (k === sk) { m.rect(s, c + .002, q[k] + .08, .3, q[k + 1] - .08, 1.15, WD, { w: 2 }); planks(m, s, c + .003, q[k] + .08, q[k + 1] - .08, .3, 1.15, .1); } else m.archWindow(s, c + .002, u - .17, .7, u + .17, 1.24, { n: 2, lit: .9 }); } }
      m.hipRoof(h0, b0, h1, b1, E1, .3, 'x', TL, { ...RF, over: .45, hip: 1, top: .62, deck: TL, cap: 0, gap: .18 }); m.isoBox(h0 + .45, b0 + .4, E1 + .1, h1 - .45, b1 - .4, E2, DK); for (const x of row(h0 + .5, h1 - .5, 9)) m.isoBox(x - .05, b1 - .4, E2 - .75, x + .05, b1 - .28, E2 - .5, WD, { w: 3, cast: false }); m.hipRoof(h0 + .45, b0 + .4, h1 - .45, b1 - .4, E2, 1.15, 'x', TL, { ...RF, over: .55, hip: .55, wall: PL, cap: .17, horn: .16, gap: .18, set: .14 }); for (const p of [[h1 + .36, b1 + .36], [h0 - .36, b1 + .36], [h1 + .36, b0 - .36]]) m.ball(p[0], p[1], E1 - .28, .06, '#5f8a78'); m.glow([3.6, b1 + .2, .9], 1.5, .55, { core: false }); m.glow([h1 + .2, -4.3, .9], 1.3, .45, { core: false }); m.pool(3.6, -2.2, 1.4, .5);
      // the lantern, taller than three people, on its own stone steps
      m.isoBox(2.55, 2.95, 0, 3.75, 4.15, .16, ST); m.stoneLantern(3.15, 3.55, .16, 1.75);
      for (const [x, y, h, r, k] of [[-5.3, -5.2, 3.9, 1, 1], [-3.9, -5.3, 4.3, 1.05, 3], [-2.4, -5.2, 4.5, 1.1, 0], [-.9, -5.3, 4.3, 1.05, 1], [.5, -5, 3.6, .9, 2], [-5.4, -3.4, 3.4, .9, 0], [-3.6, -3.5, 3, .9, 2], [-1.6, -3.4, 3, .95, 0], [.2, -3.2, 2.6, .75, 1], [-5.4, 2, 2.8, .85, 0], [-4.6, 3.7, 2.6, .8, 2], [4.9, .4, 2.6, .8, 2], [5.3, 1.9, 2.4, .7, 0], [5.1, 3.7, 2.2, .65, 1]]) m.tree(x, y, 0, h, r, { mat: G[k] }); cloudPine(m, 4.5, -1.2, 0, 1.9, { mat: '#6f9160' }); for (const [x, y, r] of [[-5.3, 1.1, .32], [-3.4, 3.9, .3], [1.4, 4.2, .3], [4.3, 4.3, .28], [5.4, -.6, .3]]) m.bush(x, y, r * .55, r, r * .7, { mat: G[0] });
      m.walker([[-1.6, 4.6], [-1.5, 1.7], [-1.5, 1, S], [-1.5, -.9, S]], { s: .5, coat: '#e6e0d3', secs: 24, from: .2 }); m.walker([[-2.2, 1.9], [.3, 2.4], [4, 2.4], [4, -1.8]], { s: .5, coat: '#d9a13a', secs: 34, from: .15 }); m.walker([[4.4, -1.9], [4.4, 2.7], [.2, 2.7], [-1, 4.5]], { s: .5, coat: '#5f7a8c', secs: 34, from: .5 }); m.stand(-2.4, 1.65, 0, .5, '#4a4f57'); m.stand(-1, 1.75, 0, .5, '#caa15a'); m.walker([[-3.4, 1.8], [-5, 2.9]], { s: .5, coat: '#8c5f6a', umbrella: '#a9c3cf', secs: 14 }); m.birds(-3, -1, 7, 4);
    },
  },

  /* Suirokaku, the aqueduct of 1888 in the grounds of Nanzen-ji: red brick with bands of stone, a row of great arches, a
     small arch through every pier, one behind the other, and on top the water of Lake Biwa, still running. */
  suirokaku: {
    seed: 95,
    build(m) {
      const BR = { t: '#c08a70', l: '#b5705a', r: '#8f5344', nt: '#4d3f45', nl: '#46363c', nr: '#33292f' }, ST = '#bcb4a6', MO = '#93a864', EA = '#d3c4a4', G = ['#7d9a62', '#8fae5f', '#6f8f5c', '#a9c26f'], WT = { t: '#8fbcc4', l: '#8fb0a0', r: '#7a9a8f', nt: '#2f5568', nl: '#233c46', nr: '#1b2e37' };
      m.slab(-5.8, -4.4, 5.8, 3.6); m.lot([-5.8, -4.4, 5.8, 3.6], EA, { w: 0 }); m.lot([-5.8, 1.7, 5.8, 2.9], '#e0d6c0', { w: 2 });
      // the hill behind, and the steps that climb to Nanzen-in through the first arch
      m.isoBox(-5.8, -4.4, 0, 5.8, -2.6, 1.7, { top: 'grass', left: ST, right: ST }); rubble(m, 'y', -2.6, -3.6, 5.8, .03, 1.65); rubble(m, 'x', 5.8, -4.4, -2.6, .03, 1.65); m.onto(-5.8, -4.4, 5.8, -2.6, 1.7);
      // the piers and arches: each arch in short strips, so that one sees through it
      const y0 = -.85, y1 = .85, N = 5, W = 1.62, PW = .62, X0 = -5.55, Z = 1.9, R = W / 2, C = Z + R, T = C + .28, H = T + .5, step = W + PW;
      for (let i = 0; i <= N; i++) { const a = X0 + i * step, b = a + PW; m.isoBox(a, y0, 0, b, y1, Z, BR); m.isoBox(a - .06, y0 - .06, 0, b + .06, y1 + .06, .34, ST, { w: 2 }); m.isoBox(a - .07, y0 - .07, Z - .16, b + .07, y1 + .07, Z, ST, { w: 2 }); for (const z of row(.42, Z - .22, 11)) m.draw('y', y1, [[a, z], [b, z]], 3); }
      const arc = k => [R - R * Math.cos(k / 14 * Math.PI), Z + R * Math.sin(k / 14 * Math.PI)]; for (let i = 0; i < N; i++) { const a = X0 + PW + i * step; for (let k = 0; k < 14; k++) { const [h, z] = arc(k), [g, e] = arc(k + 1); m.face([[a + h, y1, z], [a + g, y1, e], [a + g, y1, T], [a + h, y1, T]], BR, { out: [0, 1, 0] }); if (k < 7) m.face([[a + h, y0, z], [a + g, y0, e], [a + g, y1, e], [a + h, y1, z]], BR, { out: [1, 0, -.2], both: true }); } m.path(row(0, 14, 15).map(k => { const [h, z] = arc(k); return [a + h, y1, z]; }), 1); const o = q => row(0, 14, 15).map(k => [a + R - (R + q) * Math.cos(k / 14 * Math.PI), y1 + .004, Z + (R + q) * Math.sin(k / 14 * Math.PI)]); m.path(o(.13), 2); for (let k = 1; k < 14; k++) { const t = k / 14 * Math.PI; m.path([[a + R - R * Math.cos(t), y1 + .004, Z + R * Math.sin(t)], [a + R - (R + .13) * Math.cos(t), y1 + .004, Z + (R + .13) * Math.sin(t)]], 3); } m.path([[a, y0, Z], [a, y1, Z]], 2); }
      for (let i = 0; i <= N; i++) { const a = X0 + i * step; m.face([[a, y1, Z], [a + PW, y1, Z], [a + PW, y1, T], [a, y1, T]], BR, { out: [0, 1, 0] }); } const XE = X0 + N * step + PW; m.face([[XE, y0, Z], [XE, y1, Z], [XE, y1, T], [XE, y0, T]], BR, { out: [1, 0, 0] }); m.path([[XE, y1, Z], [XE, y1, T]], 1);
      // the small arch in the end pier, and through it the next ones
      const small = (c, k, mat, w) => m.patch('x', XE + c, [...row(0, 10, 11).map(i => [-.36 * k * Math.cos(i / 10 * Math.PI) + (1 - k) * -.16, Z - .62 - (1 - k) * .28 + .36 * k * Math.sin(i / 10 * Math.PI)]), [.36 * k + (1 - k) * -.16, .36 + (1 - k) * .1], [-.36 * k + (1 - k) * -.16, .36 + (1 - k) * .1]], mat, { w }); small(.002, 1, '#6e4339', 1); small(.004, .72, '#8a5547', 2); small(.006, .5, '#5e3a33', 2); small(.008, .34, '#a9b98a', 2); for (const z of row(.42, Z - .22, 11)) { m.draw('x', XE, [[y0, z], [-.42, z]], 3); m.draw('x', XE, [[.42, z], [y1, z]], 3); } m.path(row(0, 10, 11).map(i => [XE + .005, -.48 * Math.cos(i / 10 * Math.PI), Z - .62 + .48 * Math.sin(i / 10 * Math.PI)]), 2);
      // on the top: bands of stone, parapets, and the channel with its water
      m.isoBox(X0 - .1, y0, T, XE, y1, H, BR); for (const z of [T + .14, T + .27, T + .4]) { m.draw('y', y1, [[X0 - .1, z], [XE, z]], 3); m.draw('x', XE, [[y0, z], [y1, z]], 3); } m.isoBox(X0 - .14, y0 - .1, T - .05, XE + .06, y1 + .1, T + .08, ST, { w: 2 }); m.isoBox(X0 - .1, y0 - .08, H, XE + .06, -.42, H + .2, ST, { w: 1 }); m.isoBox(X0 - .1, .42, H, XE + .06, y1 + .08, H + .2, ST, { w: 1 }); m.isoBox(X0 - .1, -.42, H - .02, XE + .05, .42, H + .06, WT, { w: 2, cast: false }); m.rect('x', XE + .001, -.42, T + .2, .42, H + .04, WT, { w: 2 }); m.ripples(X0 + .2, -.35, XE - .3, .35, H + .07, 20);
      // moss and the dark marks of water
      for (const [x, w, h] of [[-5.3, .3, .5], [-3.1, .24, .7], [-.85, .3, .45], [1.4, .26, .8], [3.6, .3, .5], [5.7, .1, .4]]) { m.rect('y', y1 + .002, x, T - h, x + w * .6, T - .05, '#7f4b3f'); m.rect('y', y1 + .003, x + .05, T - h * .5, x + w, T - .05, MO); } for (const x of [-4.9, -2.7, .1, 2.2, 4.4]) m.bush(x, y1 - .02, H + .22, .22, .08, { mat: MO, plain: true });
      const s0 = X0 + PW + .16, s1 = s0 + W - .32; for (let i = 0; i < 12; i++) { const y = 1 - i * .3; m.isoBox(s0, y - .3, 0, s1, y, .142 * (i + 1), ST, { w: 2, cast: false }); } m.path([[s0 - .06, 1.1, .5], [s0 - .06, -2.6, 2.2]], 1); for (const [y, z] of [[1.05, 0], [-.2, .6], [-1.4, 1.15], [-2.5, 1.65]]) m.path([[s0 - .06, y, z], [s0 - .06, y, z + .52]], 2);
      // trees above and below, the board that tells the story, lamps that shine up the bricks
      for (const [x, y, z, h, r, k] of [[-5.2, -3.8, 1.7, 2.6, .85, 0], [-3.7, -3.6, 1.7, 3, .95, 2], [-2.1, -3.7, 1.7, 3.2, 1, 1], [-.5, -3.6, 1.7, 3, .95, 0], [1.1, -3.7, 1.7, 3.2, 1, 2], [2.7, -3.6, 1.7, 3, .95, 1], [4.3, -3.7, 1.7, 2.8, .9, 0], [5.3, -2.95, 1.7, 1.7, .55, 3]]) m.tree(x, y, z, h, r, { mat: G[k] }); for (const [x, y, r, k] of [[-2.6, -1.9, .5, 1], [-.9, -2, .55, 0], [.9, -1.9, .5, 3], [2.5, -2, .5, 1], [4.4, -1.9, .5, 0], [-5.4, 2.3, .4, 1], [5.2, 2.1, .36, 0], [2.4, 3.2, .3, 3], [-.9, 3.25, .3, 1]]) m.bush(x, y, r * .6, r, r * .8, { mat: G[k] }); m.tree(-5.2, 3.1, 0, 2, .6, { mat: G[3] });
      for (const x of [-1.62, -1.12]) m.beam([x, 1.35, 0], [x, 1.35, 1.05], .06, 'steel'); m.isoBox(-1.66, 1.33, .5, -1.08, 1.38, 1.05, '#f1ead6', { w: 2 }); for (const z of [.94, .85, .76, .67]) m.draw('y', 1.38, [[-1.6, z], [-1.14, z]], 3); for (const x of [-3, .35, 3.7]) { m.cyl(x, 1.35, .07, 0, .14, 'iron', { n: 10, w: 2 }); m.glow([x, 1.2, .2], .5, .9); m.glow([x, .9, 1.1], 1.3, .6, { core: false }); m.pool(x, 1.3, 1.1, .5); }
      for (const [x, y, z, c] of [[-4.5, 1.35, 0, '#3f4650'], [-4.15, 1.2, 0, '#33363d'], [-3.95, 1.5, 0, '#e6e0d3'], [-4.3, .25, .42, '#3f4650']]) m.stand(x, y, z, .66, c); m.walker([[-5.5, 2.4], [5.4, 2.4]], { s: .66, coat: '#d9a13a', secs: 32, from: .35 }); m.walker([[5.4, 2.65], [-5.5, 2.65]], { s: .66, coat: '#5f7a8c', secs: 34, from: .2 }); m.walker([[1.2, 1.5], [1.25, 3.2]], { s: .66, coat: '#8c5f6a', secs: 12 }); m.birds(1, -2, 6.6, 3);
    },
  },

  /* Nanzen-ji Junsei: the garden seen from the path, a dark pond with carp and a small waterfall, moss, stones and clipped
     bushes, a hedge, and behind it the long tiled roofs of the house with its wide panes. */
  junsei: {
    seed: 96,
    build(m) {
      const TL = '#83888c', OC = '#d9bb80', DK = '#54463d', PL = '#eee4cf', MO = '#b5bd62', MD = '#a3b056', ST = '#a9a59b', PV = '#cfcac0', G = ['#7d9a62', '#8fae5f', '#a9c26f', '#6f8f5c'], WT = { t: '#6f8f86', l: '#8fb0a0', r: '#7a9a8f', nt: '#26414a', nl: '#233c46', nr: '#1b2e37' };
      m.slab(-5.4, -4.9, 5.4, 4.3); m.lot([-5.4, -4.9, 5.4, 4.3], MD, { w: 0 });
      // the house: a long low wing, a higher roof behind it, panes between dark posts under deep eaves
      const X0 = -4.6, X1 = 4.7, B = -4.3, F = -2.55, H = 1.95; m.isoBox(X0 - .15, B - .1, 0, X1 + .15, F + .25, .2, ST, { w: 2 }); m.isoBox(X0, B, .2, X1, F, H, OC); const q = [X0, -3.6, -2.4, -1.2, 0, 1.2, 2.4, 3.6, X1]; for (const x of q) m.isoBox(x - .045, F, .2, x + .045, F + .05, H, DK, { w: 2, cast: false }); for (let i = 1; i < 7; i++) m.windowBand('y', F, q[i] + .07, .3, q[i + 1] - .07, 1.3, { n: 2, bars: [.24], wall: DK, late: .08 * i, lit: 1 }); m.isoBox(X0, F, 1.32, X1, F + .06, 1.42, DK, { w: 2, cast: false }); for (const y of [B, -3.4, F]) m.isoBox(X1, y - .045, .2, X1 + .05, y + .045, H, DK, { w: 2, cast: false }); m.windowBand('x', X1, -3.3, .5, -2.7, 1.3, { n: 3, wall: DK, late: .3 });
      m.isoBox(-3.4, -4.5, 1.9, 1.7, -3.3, 2.95, PL); for (const x of row(-3.4, 1.7, 7)) m.isoBox(x - .04, -3.3, 1.9, x + .04, -3.26, 2.95, DK, { w: 2, cast: false }); m.windowBand('x', 1.7, -4.3, 2.35, -3.5, 2.8, { n: 4, wall: PL, late: .4 }); m.tileRoof(X0, B, X1, F, H, .8, 'x', TL, { over: .34, gap: .2, wall: PL, cap: .13 }); m.hipRoof(-3.4, -4.5, 1.7, -3.3, 2.95, .95, 'x', TL, { over: .4, hip: .4, sag: .15, curl: .06, gap: .2, wall: PL, cap: .15, horn: .08, eave: .11, set: .12 });
      m.hedge(X0, -2, X1 - .3, -1.6, 0, .6, { mat: G[1] });
      // moss that swells down to the water, the pond with stones round it
      m.loft(.9, -.95, Iso.ring(0, 0, 2.5, 26, .62), [[0, 1], [.16, .86], [.27, .55], [.32, 0]], MO, { smooth: true, w: 2, cast: false }); m.loft(-2.4, -1.05, Iso.ring(0, 0, 1.2, 20, .45), [[0, 1], [.14, .8], [.24, 0]], '#a9b858', { smooth: true, w: 2, cast: false });
      const W = [[-4.3, -.5], [-3.7, -.75], [-2.8, -.45], [-1.6, -.4], [-.2, -.12], [1.4, -.12], [2.7, -.3], [3.5, .1], [3.6, .9], [2.7, 1.6], [1.3, 1.75], [.3, 2.1], [-1.2, 2.2], [-2.6, 2], [-3.9, 1.4], [-4.4, .5]]; m.lot(W, WT, { w: 1 }); m.ripples(-3.6, 0, 2.8, 1.5, 0, 16);
      for (let i = 0; i < W.length; i++) { const a = W[i], b = W[(i + 1) % W.length], n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / .42); for (let k = 0; k < n; k++) { const t = (k + .5) / n, r = .13 + m.rnd() * .11; m.rock(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0, r, r * (.8 + m.rnd() * .5), m.rnd() < .5 ? ST : '#b9b2a4'); } }
      // the waterfall at the left end
      m.isoBox(-4.75, -1.35, 0, -3.95, -.85, .5, ST, { w: 2 }); for (const [x, y, r, h] of [[-4.75, -.9, .26, .62], [-3.9, -.95, .24, .6], [-4.8, -1.4, .3, .8], [-3.8, -1.4, .28, .72]]) m.rock(x, y, 0, r, h, ST); m.rect('z', .505, -4.55, -1.35, -4.15, -.85, '#dcebea'); m.rect('y', -.848, -4.55, .04, -4.15, .5, '#e6f0ee', { w: 2 }); for (const x of [-4.45, -4.35, -4.25]) m.draw('y', -.846, [[x, .06], [x, .48]], 3); m.steam(-4.35, -.6, .12, .35);
      // clipped bushes, ferns, stepping stones, the flat stones of the path at the right
      m.bush(-1.9, 2.8, .4, .72, .52, { mat: G[1], leaf: .07 }); for (const [x, y, r, k] of [[-3.3, 2.7, .42, 1], [-4.4, 2.2, .46, 2], [-4.9, 3.2, .4, 0], [-4.9, .9, .34, 1], [.9, 2.7, .26, 2], [2.4, 2.4, .32, 1], [3.2, 1.75, .34, 2], [3.95, .5, .32, 0], [3.85, -.7, .34, 1], [-2.9, -1.2, .3, 2], [2.9, 3.3, .3, 0]]) m.bush(x, y, r * .6, r, r * .8, { mat: G[k] }); for (const [x, y] of [[-.9, 2.75], [-.3, 2.85], [.25, 3], [-1, 3.4], [.7, 3.35], [1.4, 2.95], [1.9, 3.15]]) m.lot(Iso.ring(x, y, .2, 9, .15), PV, { w: 2 });
      m.lot([[3.6, 4.3], [3.5, 2.7], [4.25, 1.2], [4.4, -1.4], [5.3, -1.4], [5.3, 4.3]], PV, { w: 2 }); for (const y of row(-1.1, 4, 10)) m.path([[4.42 - Math.max(0, y - 1) * .3, y, 0], [5.3, y, 0]], 3); for (const [x, y] of [[4.7, -.6], [4.9, .7], [4.6, 1.8], [4.4, 2.9], [4.9, 3.6]]) m.path([[x, y, 0], [x, y + .45, 0]], 3); m.isoBox(2.75, 2.75, 0, 3.05, 2.9, .3, 'white', { w: 2 });
      // a pine before the house, maples at the sides, garden lamps
      cloudPine(m, 1.5, -1.35, .15, 3.1, { mat: '#6f9160', bark: '#a08670' }); for (const [x, y, h, r, k] of [[-4.8, -2.4, 2.9, .85, 2], [-5, -1.6, 2.3, .6, 1], [-5, 4, 2.2, .6, 2], [5, -2.1, 2.5, .6, 2], [-4.6, -4.6, 3.6, .8, 0], [3, -4.6, 3.6, .9, 3], [4.6, -4.6, 3.2, .75, 0]]) m.tree(x, y, 0, h, r, { mat: G[k] }); for (const [x, y] of [[-2.6, 2.4], [2.6, 2.1], [3.95, 1.9], [-.2, -.5], [4.2, -.4]]) { m.cyl(x, y, .06, 0, .3, 'iron', { n: 8, w: 2, cast: false }); m.glow([x, y, .34], .9, .85); m.pool(x, y, .9, .6); } m.pool(-1, -2.2, 2.4, .5);
      m.koi([[-2.6, .5], [-.4, .9], [1.2, .6], [-.2, .25], [-2.6, .5]], { secs: 26, coat: '#e2703a' }); m.koi([[1.8, 1.1], [-.2, 1.5], [-2, 1.3], [-.4, 1.1], [1.8, 1.1]], { secs: 30, coat: '#f3ead9', from: .4 }); m.koi([[-3.2, 1], [-1.6, .3], [.4, .3], [-1.2, .8], [-3.2, 1]], { secs: 28, coat: '#d9a13a', from: .7, s: .44 }); m.koi([[2.6, .5], [.8, 1.1], [-.8, .8], [1, .5], [2.6, .5]], { secs: 32, coat: '#c94f3a', from: .2, s: .46 });
      m.walker([[4.9, -1.2], [4.85, 1.1], [4.5, 2.4], [4.4, 4.1]], { s: .8, coat: '#d9a13a', secs: 24 }); m.walker([[4.7, 4.1], [4.8, 2.4], [5.05, 1], [5.05, -1.2]], { s: .8, coat: '#5f7a8c', secs: 26, from: .4 }); m.birds(-1, -2, 5.2, 3);
    },
  },

  /* Pontocho Kaburenjo, the theatre of the Pontocho geiko (1927), seen from across the Kamo river: brown scratched brick,
     a band of green tiles, six-sided and eight-sided windows, and the white cloths "Kamogawa Odori" for the dances of
     spring, one red letter on each. */
  kaburenjo: {
    seed: 97,
    build(m) {
      const BR = '#9c7a5e', BD = '#86664e', CR = '#dccaa4', TL = { t: '#6fa08a', l: '#5f8f7a', r: '#4a7363', nt: '#33524f', nl: '#29423f', nr: '#1f3331' }, WD = '#54443c', RD = '#cf3f33', ST = '#b5afa3', EA = '#d9c8a2', G = ['#8fae5f', '#7d9a62', '#a3b56a'], P = 1.05, Q = .62, WT = { t: '#8fb5b8', l: '#8fb0a0', r: '#7a9a8f', nt: '#2b4a5a', nl: '#233c46', nr: '#1b2e37' };
      m.slab(-5.4, -3.9, 5.4, 4.7); m.lot([-5.4, 2.6, 5.4, 4.7], WT, { w: 0 }); m.ripples(-5, 2.9, 5.2, 4.6, 0, 26);
      // the bank: the wall under the house, the green strip, the path, grass, the slope of set stones down to the river
      m.isoBox(-5.4, -3.9, 0, 5.4, -.75, P, { top: '#cdc6b8', left: ST, right: ST }); rubble(m, 'y', -.75, -5.4, 5.4, Q, P); m.onto(-5.4, -3.9, 5.4, -.75, P); m.isoBox(-5.4, -.75, 0, 5.4, 1.2, Q, { top: EA, left: ST, right: ST }); m.onto(-5.4, -.75, 5.4, 1.2, Q); m.rect('z', Q, -5.4, .85, 5.4, 1.2, G[2], { w: 2 }); m.hedge(-5.2, -.7, 5.2, -.35, Q, .3, { mat: G[1] }); m.extrude('x', [[1.2, 0], [2.75, 0], [1.2, Q]], -5.4, 5.4, { side: '#c9c3b6', end: ST }); const sl = y => Q * (2.75 - y) / 1.55; for (const y of [1.55, 1.9, 2.25, 2.55]) m.path([[-5.4, y, sl(y) + .01], [5.4, y, sl(y) + .01]], 3); for (let i = 0; i < 27; i++) for (let k = 0; k < 4; k++) { const x = -5.3 + i * .4 + (k % 2) * .2, a = 1.22 + k * .37; if (x < 5.35) m.path([[x, a, sl(a) + .01], [x, a + .33, sl(a + .33) + .01]], 3); } for (const x of [-2.4, 2.4]) m.isoBox(x - .06, 1.2, 0, x + .06, 2.6, .5, ST, { w: 2 }); for (const x of row(-5, 5, 9)) m.rock(x + m.rnd() * .5, 2.85, 0, .14, .12, ST);
      // the main house: brick with a pale frieze; six lines of narrow windows, a row of six-sided ones at their foot
      const X0 = -1.7, X1 = 3.9, B = -3.6, F = -1.05, H = P + 4.6, K = P + 3.05; m.isoBox(X0, B, P, X1, F, H, BR); for (const z of row(P + .25, H - .1, 24)) { m.draw('y', F, [[X0, z], [X1, z]], 3); m.draw('x', X1, [[B, z], [F, z]], 3); } m.isoBox(X0, F, P, X1, F + .08, P + .22, ST, { w: 2 }); const hexa = (h, z, r) => [[h - r, z], [h - r * .5, z - r * .62], [h + r * .5, z - r * .62], [h + r, z], [h + r * .5, z + r * .62], [h - r * .5, z + r * .62]], xs = row(X0 + .5, X1 - .5, 6);
      for (const [i, x] of xs.entries()) { m.patch('y', F + .004, hexa(x, P + .5, .24), CR, { w: 2 }); m.patch('y', F + .006, hexa(x, P + .5, .15), 'glass', { w: 2 }); for (const [a, b] of [[P + .86, P + 1.16], [P + 2.4, P + 2.72]]) { m.rect('y', F + .003, x - .15, a - .06, x + .15, b + .05, CR, { w: 2 }); m.windowBand('y', F + .004, x - .1, a, x + .1, b, { n: 1, wall: CR, lit: .6 }); } if (!i) { m.rect('y', F + .003, x - .1, P + 1.24, x + .1, P + 2.3, CR, { w: 2 }); m.windowBand('y', F + .004, x - .05, P + 1.3, x + .05, P + 2.24, { n: 1, bars: [.33, .66], wall: CR, lit: .6 }); } else { m.isoBox(x - .24, F, P + 1.42, x + .24, F + .04, P + 2.08, '#fbf8f0', { w: 2, cast: false }); m.sign('y', F + .045, x, P + 1.75, .32, '鴨川をどり'[i - 1], { mat: RD, night: '#a5473e' }); } }
      // the band of green tiles and, above it, the gallery: red lanterns in a row, the name of the house on white boards
      m.isoBox(X0, F, K - .22, X1 + .02, F + .06, K - .1, CR, { w: 2 }); pent(m, X0 - .1, X1 + .1, F, K + .2, .32, .22, TL, .16); const ga = row(X0 + .25, X1 - .25, 5); m.isoBox(X0, F, K + .24, X1, F + .1, K + .34, CR, { w: 2, cast: false }); for (let i = 0; i < 4; i++) { const a = ga[i] + .1, b = ga[i + 1] - .1; m.rect('y', F + .003, a, K + .4, b, H - .3, warm('#5b4a40', .05), { w: 1 }); m.light('y', F + .004, [[a, K + .4], [b, K + .4], [b, H - .3], [a, H - .3]], .05, { soft: .55 }); for (const x of row(a + .14, b - .14, 5)) m.chochin(x, F + .1, H - .62, .075, .2, { mat: RD, soft: .95, cap: '#2f2a28', ribs: 1 }); m.isoBox(a + .1, F, K + .42, b - .1, F + .07, K + .78, '#fbf8f0', { w: 2, cast: false }); [...['先斗', '町歌', '舞練', '場'][i]].forEach((c, k, t) => m.sign('y', F + .075, (a + b) / 2 + (t.length > 1 ? (k - .5) * .44 : 0), K + .6, .23, c, { mat: '#2f2a28' })); } m.isoBox(X0 - .04, B - .04, H - .16, X1 + .04, F + .06, H, CR, { w: 2 });
      m.windowBand('x', X1, -3.1, P + 1, -2.6, P + 1.7, { n: 2, bars: [.5], wall: CR, lit: .6 }); m.windowBand('x', X1, -2.1, P + 1, -1.6, P + 1.7, { n: 2, bars: [.5], wall: CR, lit: .6 }); m.windowBand('x', X1, -3.1, P + 2.4, -2.6, P + 2.9, { n: 2, wall: CR, lit: .6 }); m.windowBand('x', X1, -2.1, P + 2.4, -1.6, P + 2.9, { n: 2, wall: CR, lit: .6 }); m.hipRoof(X0, B, X1, F, H, .75, 'x', TL, { over: .22, hip: .9, gap: .2, wall: BR, cap: .1, eave: .1 });
      // the tower on the left, eight-sided windows between tall ones; the terrace below with its lanterns
      const T0 = -4.5, T1 = -1.7, TF = -.95, TH = P + 5.5; m.isoBox(T0, B, P, T1, TF, TH, BD); for (const z of row(P + .25, TH - .1, 28)) { m.draw('y', TF, [[T0, z], [T1, z]], 3); m.draw('x', T1, [[B, z], [TF, z]], 3); } const oct = (h, z, r) => row(0, 7, 8).map(k => [h + r * Math.cos((k + .5) * Math.PI / 4), z + r * Math.sin((k + .5) * Math.PI / 4)]); for (const z of [P + 2.05, P + 3.35, TH - .42]) m.isoBox(T0, TF, z, T1, TF + .06, z + .13, CR, { w: 2, cast: false }); for (const [z, h] of [[P + 2.35, .8], [P + 3.62, .92]]) { for (const x of [-4.05, -3.5]) { m.rect('y', TF + .003, x - .2, z - .06, x + .2, z + h + .06, CR, { w: 2 }); m.windowBand('y', TF + .004, x - .15, z, x + .15, z + h, { n: 2, bars: [.33, .66], wall: CR, lit: .7, late: .2 }); } m.patch('y', TF + .003, oct(-2.45, z + h * .5, .42), CR, { w: 2 }); m.patch('y', TF + .005, oct(-2.45, z + h * .5, .3), 'glass', { w: 2 }); m.light('y', TF + .006, oct(-2.45, z + h * .5, .3), .3, { soft: .8 }); m.draw('y', TF + .008, [[-2.75, z + h * .5], [-2.15, z + h * .5]], 2); m.draw('y', TF + .008, [[-2.45, z + h * .5 - .28], [-2.45, z + h * .5 + .28]], 2); }
      m.hipRoof(T0, B, T1, TF, TH, .95, 'x', TL, { over: .3, hip: 1, gap: .2, cap: 0, eave: .11 }); m.rect('y', TF + .003, T0 + .2, P + .5, T1 - .2, P + 1.75, warm('#5b4a40', .05), { w: 1 }); m.light('y', TF + .004, [[T0 + .2, P + .5], [T1 - .2, P + .5], [T1 - .2, P + 1.75], [T0 + .2, P + 1.75]], .02, { soft: .7 }); m.isoBox(T0 + .05, TF, P + .36, T1 - .05, TF + .6, P + .46, WD); m.rail([[T0 + .08, TF + .57, P + .46], [T1 - .08, TF + .57, P + .46], [T1 - .08, TF + .05, P + .46]], .3, { gap: .2, mid: true }); m.isoBox(T0 + .05, TF, P + 1.75, T1 - .05, TF + .62, P + 1.82, WD, { w: 2 }); for (const x of row(T0 + .25, T1 - .25, 9)) m.chochin(x, TF + .5, P + 1.42, .085, .23, { mat: RD, soft: .95, cap: '#2f2a28', ribs: 1 }); for (const [i, x] of [-4.1, -3.7, -3.3, -2.8, -2.4].entries()) m.stand(x, TF + .3, P + .46, .62, ['#8c5f6a', '#e6e0d3', '#5f7a8c', '#caa15a', '#7a4a68'][i]); for (const x of [-3.6, -2.4]) m.glow([x, TF + .6, P + 1.5], 1.1, .5, { core: false });
      // the short wing at the right, neighbours' eaves, trees, lamps along the path
      m.isoBox(X1, B, P, 4.9, F - .25, P + 3.4, BD); m.windowBand('y', F - .25, 4.15, P + 2.3, 4.65, P + 2.95, { n: 2, bars: [.5], wall: CR, lit: .7 }); m.isoBox(4.02, F - .25, P + 1.2, 4.8, F + .1, P + 1.28, WD, { w: 2 }); m.rail([[4.04, F + .08, P + 1.28], [4.78, F + .08, P + 1.28], [4.78, F - .25, P + 1.28]], .28, { gap: .16 }); m.windowBand('y', F - .25, 4.15, P + 1.35, 4.65, P + 1.95, { n: 2, bars: [.5], wall: CR, lit: 1 }); m.isoBox(X1, B, P + 3.4, 4.94, F - .21, P + 3.55, CR, { w: 2 }); m.tree(5.1, -.9 - .4, P, 2.1, .5, { mat: G[0] }); m.tree(-5.05, -1.4, P, 2.2, .5, { mat: G[1] }); for (const x of [-3.9, .3, 4.4]) { m.lampPost(x, .95, Q, 1.5, { r: 1 }); m.pool(x, .4, 1.3, .5); }
      m.glow([1.1, F + .3, H - .5], 2, .35, { core: false }); for (const x of [-3, 0, 2.4]) m.glow([x, 3.3, 0], .9, .28, { core: false });
      m.walker([[-5.1, .3, Q], [5.1, .3, Q]], { s: .62, coat: '#e6e0d3', secs: 30, from: .3 }); m.walker([[-5.1, .5, Q], [5.1, .5, Q]], { s: .62, coat: '#5f7a8c', secs: 30, from: .325 }); m.cyclist([[5.1, .1, Q], [-5.1, .1, Q]], { s: .66, secs: 16, coat: '#d9a13a' }); m.walker([[4.9, .7, Q], [-4.9, .7, Q]], { s: .62, coat: '#8c5f6a', secs: 32, from: .6, dog: true }); m.birds(0, 2, 5.4, 4);
    },
  },

  /* A five-storey Taipei walk-up: the building of the design sheet (Option B), kept as the example of the parts a building
     is dressed with (README 3.3); no day uses it. In front (+y) two bays of windows with brick
     between the floors, over a glass ground floor and its canopy; on the right (+x) smaller windows, air conditioners, a
     drain pipe, and a steel Z stair up to the stair house. On the roof hedges, a pergola with a table, a water tank. */
  walkup: {
    seed: 5,
    build(m, o) {
      const W = 6, D = 6.6, F = 2.2, H = 1.92, N = 4, TOP = F + H * N + .5, BRICK = 'brick';
      m.slab(-.7, -D - .75, W + 1.4, 1.5, { deep: .26 });
      m.isoBox(0, -D, 0, W, 0, TOP, 'concrete');
      // front: two recessed bays, window over brick over window
      const bay = (x0, x1, n) => {
        const z0 = F + .32, r = .14, z1 = z0 + r + (N - 1) * H + 1.02, a = x0 + r;
        m.rect('y', 0, x0, z0, x1, z1, 'concrete');
        m.patch('y', 0, [[x0, z0], [a, z0 + r], [a, z1], [x0, z1]], m.tone('concrete', 'r'));
        m.patch('y', 0, [[x0, z0], [x1, z0], [x1, z0 + r], [a, z0 + r]], m.tone('concrete', 't'));
        for (let k = 0; k < N; k++) {
          const w0 = z0 + r + k * H, w1 = w0 + 1.02;
          if (k) m.rect('y', 0, a, w1 - H, x1, w0, BRICK);
          m.windowBand('y', 0, a, w0, x1, w1, { n, deep: .09, late: .1 + .12 * k + x0 * .03, odd: k });
        }
        m.draw('y', 0, [[a, z0 + r], [a, z1]]); m.draw('y', 0, [[a, z0 + r], [x1, z0 + r]]);
        m.draw('y', 0, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], 1, true);
      };
      bay(.4, 2.2, 3); bay(2.62, 5.55, 5);
      // the ground floor: a low window and its planter on the left, the glass doors on the right, a canopy over them round the corner
      m.windowBand('y', 0, .5, 1.12, 2.15, 1.82, { n: 3, deep: .12, late: .2 });
      m.windowBand('y', 0, 2.72, 0, 5.5, 1.86, { n: 4, deep: .26, bars: [.84], late: 0 });
      for (const x of [4.22, 4.42]) m.draw('y', 0, [[x, .8], [x, 1.15]], 1);
      m.isoBox(-.14, 0, F - .02, 2.34, .22, F + .2, 'concrete');
      m.prism([[2.34, 0], [2.34, .7], [6.5, .7], [6.5, -2.75], [W, -2.75], [W, 0]], F - .26, F, 'concrete');
      m.isoBox(-.05, .38, 0, 1.95, .98, .46, 'concrete', { w: 1 }); m.hedge(.02, .44, 1.88, .92, .46, .4);
      m.lamp('y', 0, 2.42, 1.3, { r: .8 }); m.lamp('y', 0, 5.78, 1.3, { r: .8 });
      m.pool(4.1, 1, 1.5, .55); m.pool(6.8, -1.2, .9, .35);
      // right: the glass corner, one window a floor, air conditioners, the drain pipe
      m.windowBand('x', W, -2.35, 0, -.42, 1.86, { n: 3, deep: .2, bars: [.72], late: 0 });
      for (let k = 0; k < N; k++) m.windowBand('x', W, -2.4, F + .62 + k * H, -.68, F + 1.66 + k * H, { n: 3, deep: .13, late: .15 + .13 * k, odd: k + 1 });
      m.acUnit('x', W, -2.72, F + .02 + 1 * H, .95); m.acUnit('x', W, -2.72, F + .02 + 3 * H, .95);
      m.acUnit('x', W, -3.45, .95, .95, { stand: 0 });
      m.beam([W + .06, -2.92, F], [W + .06, -2.92, TOP - .1], .1, 'concrete');
      for (const z of [3.4, 5.6, 7.8]) m.draw('x', W + .07, [[-2.98, z], [-2.86, z]], 1);
      // the stair house on the roof, flush with the right wall; the Z stair climbs to its door
      const PY0 = -6.05, PY1 = -3.4, PX = 3.6, PT = TOP + 1.55;
      m.isoBox(PX, PY0, TOP, W, PY1, PT, 'concrete');
      m.isoBox(PX, -D, TOP, W, PY0, TOP + .45, 'concrete');
      m.parapetTop(PX, PY0, W, PY1, PT, .16, 'concrete');
      m.door('y', PY1, 3.95, TOP, 4.5, TOP + 1.12, {}); m.isoBox(3.8, PY1, TOP + 1.2, 4.72, PY1 + .4, TOP + 1.3, 'concrete', { w: 2 });
      m.windowBand('y', PY1, 5.15, TOP + .62, 5.6, TOP + 1.02, { deep: .06, late: .5 });
      const floors = [0, F + .02, F + .02 + H, F + .02 + 2 * H, F + .02 + 3 * H, F + .02 + 4 * H];
      floors.slice(1).forEach((z, k) => { const top = k === 4, h = top ? -5.95 : -4.1; m.door('x', W, h, z, h + .55, z + 1.2, { deep: .05, lamp: top ? 0 : .75 }); });
      m.fireEscape('x', W, -6.45, -3.35, floors, { out: 1.05, rail: .5, top: -5.3 });
      m.rooftopTank(4.85, -4.72, PT, .66, 1.4, { leg: .85 });
      // the roof garden
      m.onto(0, -D, W, 0, TOP);
      const E = .1;
      // (the leaves stay behind the rail)
      m.isoBox(.22, -6.35, TOP, .85, -1.3, TOP + .2, 'wood', { w: 2 }); m.hedge(.3, -6.2, .78, -1.45, TOP + .16, .42);
      m.hedge(.95, -.86, 5.1, -.44, TOP, .4); m.hedge(5.02, -2.8, 5.44, -1.15, TOP, .38);
      m.tree(.5, -.62, TOP, 1.5, .4, { kind: 'cone' }); m.tree(1.35, -.62, TOP, .95, .28, { kind: 'cone' }); m.tree(5.25, -.62, TOP, 1.1, .32, { kind: 'cone' });
      m.pergola(1.5, -5.5, 3.2, -2.5, TOP, 1.55, { vine: true, slats: 7 });
      m.table(2.45, -3.9, TOP, .95);
      m.rail([[E, -D + E, TOP], [E, -E, TOP], [W - E, -E, TOP], [W - E, PY1, TOP]], .5, { gap: .55, w: 1 });
      m.scooter(6.95, -1.3, 0, .95);
      m.walker([[-.2, 1.25], [6.9, 1.25], [6.95, -6.9]], { secs: 30, coat: '#6f8796' });
      if (o.shiba) m.animal('shiba', [[6.95, -6.4], [6.95, 1.1], [.4, 1.2]], { secs: 22, from: .3 });
      m.birds(1.5, -6, TOP + 2.6, 3);
    },
  },

  /* The samurai residence on Shiomi Nawate, the street along the north moat of Matsue Castle (rebuilt after the fire of 1733,
     restored in 2016). The house is modest, its gardens are not. On the street the long gate, its way in at its west end; behind
     the low wall west of it the main garden, made to be seen from the reception room: gravel, moss, pines, an old crape myrtle, a stone
     lantern; behind the house the family's garden with a pond at the foot of the hill, its trees and bamboo. */
  bukeyashiki: {
    seed: 61,
    build(m) {
      m.fine = 2e-5;
      const TL = '#89929a', RG = '#94806a', WD = '#6b5546', DK = '#54453c', PL = '#f3eee2', OLD = '#a18c74', SA = ['#d3b88a', '#c9ab7a', '#dcc59c', '#c2a27a'], P = '#ece4d2', MO = '#a3b27c', GR = '#8ea771', ST = ['#b1aa9b', '#a39d90', '#bdb5a4', '#97938a'], AZ = ['#6f9a63', '#7fa56c', '#5f8c5c'], pick = L => L[Math.floor(m.rnd() * L.length)];
      const X0 = -7.3, X1 = 4.7, Y0 = -7.3, Y1 = 5, F = 3.3; m.slab(X0, Y0, X1, Y1); m.lot([X0, Y0, X1, 3.3], P, { w: 0 }); m.lot([X0, 3.3, X1, 4], 'paving', { w: 2 }); m.grid(X0, 3.3, X1, 4, 0, .5, .35); m.lot([X0, 4, X1, Y1], 'road', { w: 2 }); for (const y of [4.08, 4.31, 4.54, 4.77, 5]) m.lot([-2.1, y, .2, y + .12], 'white', { w: 0 });
      const gravel = (a, b, c, d, n) => { for (let k = 0; k < n; k++) { const x = a + (c - a) * m.rnd(), y = b + (d - b) * m.rnd(); m.draw('z', 0, [[x, y], [x + .11, y + .02]], 3); } };
      const blob = (x, y, r, ry, mat, w = 2) => m.lot(Array.from({ length: 14 }, (_, i) => { const a = i / 14 * Math.PI * 2, k = .86 + m.rnd() * .24; return [x + r * k * Math.cos(a), y + ry * k * Math.sin(a)]; }), mat, { w });
      // boards with battens on the lower wall, plaster and posts over them
      const boards = (s, c, a, b, z0, z1, n) => m.boarding(s, c, a, b, z0, z1, n, WD), roof = (x0, y0, x1, y1, z, h, along, over, cap, rows) => m.matsueRoof(x0, y0, x1, y1, z, h, along, TL, { over, cap, rows, wall: PL, ridge: RG });

      // the hill behind, its trees and bamboo; the family's garden with its pond at the foot of it
      m.lot([X0, Y0, .8, -3.2], MO, { w: 0 }); m.extrude('x', [[Y0, 0], [-5.85, 0], [-6.1, .22], [-6.45, .62], [-6.8, .9], [Y0, 1.02]], X0, 3.7, GR, { smooth: true, w: 2 });
      const POND = [[-6.3, -4.6], [-6, -5.15], [-5.3, -5.45], [-4.6, -5.2], [-3.9, -5.55], [-3, -5.6], [-2.3, -5.35], [-1.95, -4.8], [-2.4, -4.4], [-3.3, -4.55], [-4, -4.2], [-4.9, -4.15], [-5.7, -4.1]]; m.lot(POND, '#8fb2b4', { w: 1 }); m.ripples(-5.8, -5.05, -4.5, -4.4, 0, 4);
      POND.forEach(([x, y], i) => { const [u, v] = POND[(i + 1) % POND.length]; m.rock(x, y, 0, .15 + .07 * m.rnd(), .13 + .17 * m.rnd(), pick(ST)); if (i % 3) m.rock((x + u) / 2, (y + v) / 2, 0, .11 + .05 * m.rnd(), .1 + .07 * m.rnd(), pick(ST)); });
      m.isoBox(-4.12, -5.62, .12, -3.82, -4.05, .2, '#b9b2a2', { w: 2 }); for (const [x, y, z, r, h] of [[-5.05, -5.8, 0, .26, .6], [-4.7, -5.85, 0, .2, .38], [-2.5, -5.8, 0, .28, .5], [-4.45, -6.2, .3, .24, .4], [-5.3, -6.25, .35, .22, .34], [-1.6, -6.15, .25, .22, .36], [-1.2, -6.05, .2, .16, .22]]) m.rock(x, y, z, r, h, pick(ST)); m.stoneLantern(-1.5, -5.35, 0, .85); m.stoneLantern(-6.75, -4.9, 0, .8);
      // a thread of water comes down between the stones
      m.bough([[-4.84, -6.5, .72], [-4.88, -6.2, .4], [-4.82, -5.95, .2], [-4.78, -5.6, .02]], .07, .2, '#c9dcdc');
      for (const [x, y, z, r] of [[-6.5, -5.8, .02, .28], [-6, -6.05, .15, .3], [-5.75, -5.75, 0, .2], [-3.6, -6.1, .22, .3], [-3.1, -6.3, .4, .28], [-3.2, -5.95, .05, .18], [-2, -6.1, .2, .26], [-.7, -5.7, 0, .32], [-.1, -5.45, 0, .22], [.3, -5.75, 0, .28], [-6.9, -4.1, 0, .26], [-6.75, -3.6, 0, .18], [-1.5, -4.2, 0, .18], [-6.6, -6.6, .72, .24]]) m.bush(x, y, z + r * .75, r * 1.15, r * .9, { mat: pick(AZ) });
      for (const [x, y] of [[-3.6, -3.5], [-3.95, -3.72], [-1, -3.75], [-1.3, -3.5], [-.65, -4.05], [-.35, -4.4], [-.6, -4.75], [-1, -5]]) m.lot(Iso.ring(x, y, .14, 9, .11), '#c0b8a6', { w: 2 });
      for (const [x, y, z, h, r, c, k] of [[-6.95, -6.95, .9, 2.1, .5, '#7d9a6d'], [-6.05, -7.05, .95, 2.5, .58], [-5.05, -7.05, .95, 2.1, .52, '#8aa873'], [-4.15, -7, .95, 2.7, .3, '#b1bd63', 'tall'], [-3.62, -7.05, .95, 3, .3, '#a5b765', 'tall'], [-3.1, -7, .95, 2.6, .28, '#bcc56d', 'tall'], [-2.55, -7.05, .95, 2.9, .3, '#a9ba66', 'tall'], [-1.65, -6.95, .9, 2.5, .58], [-.6, -7, .95, 2.6, .58, '#7d9a6d'], [.4, -7, .95, 2.8, .3, '#b1bd63', 'tall'], [.95, -7.05, .95, 2.5, .28, '#a5b765', 'tall'], [1.8, -6.95, .9, 2.5, .56], [3, -6.9, .85, 2.2, .52, '#8aa873']]) m.tree(x, y, z, h, r, { mat: c || '#829f7e', kind: k, trunk: k ? .05 : .09 });

      // the house: one storey, white plaster over boards; its wing for tea behind
      const HX = -4.05, HB = -2.75, HE = 2.7, HF = -.2, HZ = 1.18; m.isoBox(1, -4.8, 0, HE, HB, 1.05, PL); boards('x', HE, -4.8, HB, .05, .5, 7); for (const y of row(-4.8, HB, 4)) m.rect('x', HE, y - .03, 0, y + .03, 1.05, DK, { w: 2 }); m.windowBand('x', HE, -4.4, .5, -3.3, .92, { n: 4, bars: [.5], deep: .02, wall: WD, glass: '#efe8d6', shine: false, late: .4 }); roof(1, -4.8, HE, HB, 1.05, .66, 'y', .22, .06, 5);
      m.isoBox(HX, HB, 0, HE, HF, HZ, PL); m.rect('y', HF, HX, HZ - .1, HE, HZ - .05, DK, { w: 2 }); boards('x', HE, HB, HF, .05, .48, 9); for (const y of row(HB, HF, 5)) m.rect('x', HE, y - .03, 0, y + .03, HZ, DK, { w: 2 }); m.draw('x', HE, [[HB, .86], [HF, .86]], 2); m.windowBand('x', HE, -2.3, .52, -1, .84, { n: 5, bars: [.5], deep: .02, wall: WD, glass: '#efe8d6', shine: false, late: .3 });
      // the reception room, open to the garden: paper doors, one pushed back on its mats; the long eave on a round post
      m.rect('y', HF, HX + .05, .24, -2.45, .88, warm('#c9a97c', .1), { w: 2 }); m.light('y', HF, [[HX + .05, .24], [-2.45, .24], [-2.45, .88], [HX + .05, .88]], .15, { soft: .85 }); for (const [a, b] of [[HX + .05, -3.7], [-3.7, -3.4], [-2.8, -2.45]]) { m.rect('y', HF + .02, a, .24, b, .88, warm('#f1ebdc', .1), { w: 2 }); m.rect('y', HF + .02, a, .24, b, .36, '#a8845f', { w: 2 }); for (const h of row(a, b, 4).slice(1, -1)) m.draw('y', HF + .02, [[h, .36], [h, .88]], 3); for (const z of [.49, .62, .75]) m.draw('y', HF + .02, [[a, z], [b, z]], 3); m.light('y', HF + .02, [[a, .37], [b, .37], [b, .87], [a, .87]], .15, { soft: .9 }); }
      m.sit(-3.1, HF + .16, .24, .36, '#6b6152', { front: true }); for (const x of [-3.25, -2.42]) m.draw('y', HF, [[x, .9], [x, HZ - .07]], 2); m.draw('y', HF, [[HX, .9], [-2.4, .9]], 2);
      m.isoBox(HX - .05, HF, .17, -2.42, .28, .24, '#a88a6b', { w: 2 }); for (const y of [-.08, .04, .16]) m.path([[HX - .05, y, .24], [-2.42, y, .24]], 3); for (const x of [-4, -3.25, -2.5]) m.isoBox(x, .16, 0, x + .07, .24, .17, DK, { w: 2 }); m.isoBox(-3.45, .3, 0, -2.85, .52, .12, '#b3aa99', { w: 2 }); m.cyl(HX + .02, .3, .05, 0, 1, '#86705c', { n: 10, w: 2 });
      // the washroom at its corner with a stone basin, a fence of bamboo
      m.isoBox(-4.8, -1.1, .1, HX, -.4, .82, PL); boards('y', -.4, -4.8, HX, .1, .46, 3); roof(-4.8, -1.1, HX, -.4, .82, .26, 'y', .13, .04, 3); m.cyl(-4.6, .2, .13, 0, .3, '#a39d90', { n: 12, w: 2 }); m.lot(Iso.ring(-4.6, .2, .08, 10), '#8fb2b4', { z: .302, w: 2 }); for (const [x, y] of [[-4.85, .22], [-4.75, .42], [-4.42, .42]]) m.rock(x, y, 0, .1, .12, pick(ST));
      // the way in for guests: a wide porch with steps, ribbed boards beside it; the one for the family, half open; the kitchen's lattice
      const E = .32; m.isoBox(-2.36, HF, 0, -1, E - .1, .1, '#c8b290', { w: 2 }); m.isoBox(-2.3, HF, .1, -1.06, .04, .2, OLD, { w: 2 }); m.rect('y', HF, -2.36, .1, -1, .84, OLD, { w: 2 }); for (let z = .16; z < .84; z += .055) for (const [a, b] of [[-2.36, -2.05], [-1.31, -1]]) m.draw('y', HF, [[a, z], [b, z]], 3); m.rect('y', HF, -2.05, .2, -1.31, .84, '#3a312d', { w: 2 }); m.light('y', HF, [[-2.02, .22], [-1.34, .22], [-1.34, .82], [-2.02, .82]], .1, { soft: .7 }); m.rect('y', HF + .01, -1.95, .22, -1.7, .8, warm('#efe8d6', .1), { w: 2 });
      m.rect('y', HF, -.95, .04, -.36, .8, '#7a6251', { w: 2 }); planks(m, 'y', HF, -.95, -.36, .04, .8, .1); m.rect('y', HF, -.36, .04, .34, .8, '#3a312d', { w: 2 }); m.light('y', HF, [[-.33, .06], [.31, .06], [.31, .78], [-.33, .78]], .1, { soft: .6 }); m.isoBox(-1, HF, 0, .38, E - .1, .05, '#c8b290', { w: 2 }); for (let x = -.98; x < .1; x += .18) { m.path([[x, HF, .05], [x + .36, E - .1, .05]], 3); m.path([[x + .36, HF, .05], [x, E - .1, .05]], 3); }
      boards('y', HF, .4, HE, .05, .36, 9); m.rect('y', HF, .42, .37, 1.95, .82, warm('#efe8d6', .1), { w: 2 }); m.light('y', HF, [[.44, .38], [1.93, .38], [1.93, .8], [.44, .8]], .1, { soft: .75 }); m.rect('y', HF, 1.95, .37, 2.66, .82, '#4a3d36', { w: 2 }); for (const x of row(.46, 2.64, 23)) m.rect('y', HF + .02, x - .017, .37, x + .017, .82, DK, { w: 3 }); for (const x of [-2.4, -.97, .37, 1.95, HE - .03]) m.rect('y', HF + .03, x - .035, .02, x + .035, HZ - .08, DK, { w: 2 });
      // little roofs over the doors: shingles over the porch, tiles over the rest
      const pent = (a, b, z, out, mat, n) => { m.face([[a, HF + out, z - out * .38], [b, HF + out, z - out * .38], [b, HF, z], [a, HF, z]], mat, { both: true, w: 1 }); for (const h of row(a, b, n)) m.path([[h, HF + out, z - out * .38], [h, HF, z]], 3); m.isoBox(a, HF + out - .03, z - out * .38 - .05, b, HF + out, z - out * .38, DK, { w: 2, cast: false }); };
      pent(-2.5, -.92, .99, .6, '#a59480', 12); pent(-.9, .4, .92, .38, TL, 10); pent(.42, 2.75, .9, .26, TL, 18); for (const x of [-2.36, -1.03]) m.isoBox(x, .24, 0, x + .07, .31, .78, DK, { w: 2 });
      roof(HX, HB, HE, HF, HZ, .96, 'x', .36, .08, 7);
      // the well under its roof, the rain jar
      for (const [x, y] of [[3.35, -2.5], [4.15, -2.5], [3.35, -1.8], [4.15, -1.8]]) m.isoBox(x, y, 0, x + .07, y + .07, .92, DK, { w: 2 }); m.cyl(3.78, -2.12, .22, 0, .3, '#b3aa99', { n: 16, w: 2 }); m.lot(Iso.ring(3.78, -2.12, .15, 12), '#46525a', { z: .302, w: 2 }); roof(3.35, -2.5, 4.22, -1.73, .92, .34, 'x', .14, .04, 3); m.cyl(-2.62, .5, .11, 0, .26, '#8a5a3c', { n: 12, w: 2 });

      // the main garden, made for the room: gravel, islands of moss, rocks, pines, the old crape myrtle, a clipped azalea, a lantern
      m.lot([X0, -3.2, -1.55, 2.97], '#f4efe3', { w: 0 }); gravel(X0 + .1, .55, -1.7, 2.9, 190); gravel(X0 + .1, -3, -5.2, .5, 70); gravel(-1.3, .5, 4.4, 1.9, 110); blob(-6.35, 1.35, .75, 1.3, MO); blob(-4.35, 2, 1.05, .6, MO); blob(-2.35, 2.45, .6, .4, MO); blob(-6.5, -1.9, .6, 1, MO); blob(-5.5, -.75, .45, .4, MO);
      for (const [x, y, r, h] of [[-6.75, .45, .22, .4], [-6.4, .2, .14, .2], [-5.75, 1.05, .2, .32], [-5.6, 1.35, .11, .15], [-5.15, 2.05, .2, .34], [-4.85, 2.35, .12, .18], [-3.5, 1.7, .17, .26], [-2.75, 2.15, .19, .32], [-2.55, 1.95, .1, .14], [-6.8, -1.3, .2, .36], [-6.1, -1.5, .15, .22], [-5.6, -.55, .15, .26]]) m.rock(x, y, 0, r, h, pick(ST));
      const BK = '#9a7a62', pine = (x, y, h, s, lean = .16) => { const L = [[0, 0, 0], [lean, -lean, h * .36], [-lean * .5, lean * .5, h * .68], [lean * .4, 0, h * .95]].map(([a, b, c]) => [x + a, y + b, c]); m.bough(L, .15, .06, BK); for (const [a, b, z, r] of [[.42, -.1, .52, .36], [-.4, .14, .66, .36], [.24, -.26, .8, .32], [0, 0, 1.02, .34]]) { if (z < 1) m.bough([[x + lean * (z - .6), y, z * h - .16], [x + a * s * .5, y + b * s * .5, z * h - .1], [x + a * s, y + b * s, z * h]], .07, .04, BK); m.bush(x + a * s, y + b * s, z * h, r * s, r * s * .44, { mat: '#6d8f66', leaf: .075, near: .16 }); } m.casts.push([Iso.ring(x, y, .45 * s, 8), h * .5, h]); };
      pine(-6.75, 2.3, 1.95, 1.1); pine(-6.3, 1.25, 1.5, 1, -.16); pine(-2.3, 2.5, 1.45, .9, -.12); pine(-6.75, -2.1, 1.9, 1.1);
      { const B = '#d3bfa0', x = -4.5, y = 1.95, A = [[0, 0, 0], [.12, .02, .3], [.04, -.04, .52], [.3, -.1, .8]].map(([a, b, c]) => [x + a, y + b, c]); m.bough(A, .22, .11, B); for (const [a, b, c, r] of [[.8, -.25, 1.12, .27], [.5, .25, 1.3, .26], [-.28, .08, 1.22, .28], [.24, -.32, 1.42, .28]]) { m.bough([A[3], [x + .3 + (a - .3) * .6, y + b * .4, .8 + (c - .8) * .45], [x + a, y + b, c]], .09, .04, B); m.bush(x + a, y + b, c + .08, r, .14, { mat: '#93ad6e', leaf: .07, near: .14 }); } m.casts.push([Iso.ring(x + .25, y, .5, 8), 1, 1.4]); }
      m.bush(-3.75, 1.95, .24, .4, .28, { mat: '#6f9a63', leaf: .07 }); m.bush(-5.55, 2.55, .2, .32, .24, { mat: '#5f8c5c', leaf: .07 }); m.bush(-6.95, 1.55, .2, .28, .24, { mat: '#7fa56c', leaf: .07 }); m.bush(-5.85, -.95, .17, .3, .2, { mat: '#6f9a63', leaf: .07 }); m.stoneLantern(-4.95, 1.55, 0, .95); m.stoneLantern(-3.1, 2.5, 0, .72); for (const [x, y] of [[-3.15, .75], [-3.5, 1], [-3.95, 1.1], [-4.4, 1], [-4.85, .85], [-5.3, .6], [-5.55, .2], [-5.5, -.2]]) m.lot(Iso.ring(x, y, .15, 9, .12), '#bdb4a2', { w: 2 });

      // the fence between the garden and the court, a tiled cap on its boards; in the court a clipped azalea, a sign, trees
      m.isoBox(-1.55, .55, 0, -1.45, 2.95, .62, OLD); planks(m, 'x', -1.45, .55, 2.95, 0, .62, .12); m.tileRoof(-1.55, .5, -1.45, 2.95, .62, .06, 'y', TL, { over: .12, gap: .14, wall: PL, cap: .025 }); for (const x of [-2.35, -1.95]) m.isoBox(x, .55, 0, x + .05, .6, .5, OLD, { w: 2 }); m.isoBox(-2.4, .55, .42, -1.55, .6, .47, OLD, { w: 2, cast: false });
      m.bush(1.9, .85, .22, .55, .3, { mat: '#7fa95f', leaf: .07 }); m.bush(2.7, 1.1, .16, .34, .22, { mat: '#6f9a63', leaf: .06 }); m.rock(-1, .75, 0, .1, .2, ST[0]); m.isoBox(-.72, .62, 0, -.68, .66, .34, OLD, { w: 2 }); m.isoBox(-.86, .6, .3, -.54, .68, .5, '#d9bd8a', { w: 2 });
      for (const [x, y, h, r, c] of [[4.2, .1, 1.6, .38], [4.25, -3.7, 2.1, .46, '#8aa873'], [3.6, -4.9, 1.8, .4, '#93ad6e']]) m.tree(x, y, 0, h, r, { mat: c || '#829f7e', trunk: .08 });

      // the long gate: a panel west of the way in, a long row of rooms east of it, lattice windows, boards and plaster on sandstone
      const B = 2.35, S = .2, H = 1.28, G0 = -.85, G1 = .3, W0 = -1.35, W1 = 3.9; for (const [a, b, n] of [[W0, G0, 2], [G1, W1, 12]]) {
        m.isoBox(a, B, S, b, F, H - .02, PL); m.isoBox(a - .03, B - .03, 0, b + .03, F + .03, S, { top: SA[0], left: SA[0], right: SA[1] }); ashlar(m, [[a - .03, F + .03, 0], [b + .03, F + .03, 0], [b + .03, F + .03, S], [a - .03, F + .03, S]], 1, SA, 1.6); boards('y', F, a, b, S, .74, n); boards('x', b, B, F, S, .74, 3); for (const h of [a + .035, b - .035]) m.rect('y', F, h - .035, S, h + .035, H - .05, DK, { w: 2 }); m.rect('y', F, a, H - .1, b, H - .05, DK, { w: 2 }); }
      ashlar(m, [[W1 + .03, F + .03, 0], [W1 + .03, B - .03, 0], [W1 + .03, B - .03, S], [W1 + .03, F + .03, S]], 1, SA, 1.6);
      for (const [a, b, z0] of [[.42, .88, .5], [1.2, 1.55, .5], [1.95, 2.55, .56], [2.95, 3.75, .74]]) { m.isoBox(a, F, z0, b, F + .07, 1.04, '#4a3d36', { w: 2 }); for (const x of row(a + .03, b - .03, Math.round((b - a) / .075))) m.rect('y', F + .07, x - .018, z0, x + .018, 1.04, '#a59480', { w: 3 }); m.isoBox(a - .05, F, 1.04, b + .05, F + .13, 1.08, OLD, { w: 2, cast: false }); m.light('y', F + .07, [[a, z0], [b, z0], [b, 1.03], [a, 1.03]], .35, { soft: .5 }); }
      m.isoBox(G0 + .03, B, 0, G1 - .03, F - .08, .13, { top: '#c9bda8', left: SA[1], right: SA[1] }, { w: 2 }); m.isoBox(G0 + .03, F - .08, 0, G1 - .03, F + .1, .07, SA[0], { w: 2 }); for (const x of [G0 + .16, G1 - .24]) m.isoBox(x, 2.75, .13, x + .09, 2.84, H - .05, DK, { w: 2 }); m.isoBox(G0, 2.75, .92, G1, 2.84, H, DK, { w: 2 }); m.isoBox(G0, F - .07, H - .14, G1, F, H - .05, DK, { w: 2 }); for (const [a, b] of [[G0 + .02, G0 + .07], [G1 - .07, G1 - .02]]) m.isoBox(a, 2.4, .13, b, 2.75, .92, '#7a6251', { w: 2 });
      for (const x of [G0 + .27, G1 - .27]) { m.loft(x, F - .13, Iso.ring(0, 0, .105, 14), [[.55, .72], [.6, 1], [.86, 1], [.91, .72]], warm('#f4eee0'), { smooth: true, w: 2 }); for (const k of [-.045, 0, .045]) m.patch('y', F - .02, [[x + k - .018, .64], [x + k + .018, .64], [x + k + .013, .73], [x + k, .81], [x + k - .013, .73]], '#33302e'); m.glow([x, F, .73], .55, .9); } m.pool(-.28, 3.7, .9, .5); m.glow([-3.4, .1, .5], 1.1, .5, { core: false });
      roof(W0, B, W1, F, H, .52, 'x', .17, .06, 4); m.isoBox(-1.16, 3.42, 0, -1.05, 3.53, 1, '#b9a88e', { w: 2 }); [...'武家屋敷'].forEach((c, k) => m.sign('y', 3.53, -1.105, .81 - k * .18, .095, c, { mat: '#2f2a28' }));
      // the low walls on both sides of it, tiles on top
      for (const [a, b, n] of [[X0, W0 - .03, 17], [W1 + .03, X1, 3]]) { m.isoBox(a, 2.98, 0, b, 3.14, .66, PL); m.isoBox(a, 2.96, 0, b, 3.17, .13, { top: SA[0], left: SA[0], right: SA[1] }, { w: 2 }); ashlar(m, [[a, 3.17, 0], [b, 3.17, 0], [b, 3.17, .13], [a, 3.17, .13]], 1, SA, 1.6); boards('y', 3.14, a, b, .13, .4, n); m.tileRoof(a, 2.98, b, 3.14, .66, .05, 'x', TL, { over: .13, gap: .14, wall: PL, cap: .025 }); }

      m.vehicle('car', [[X0 + .4, 4.35], [X1 - .4, 4.35]], { s: .75, secs: 14, mat: '#d9d5ca', once: true }); m.cyclist([[X1 - .3, 4.95], [X0 + .3, 4.95]], { s: .7, secs: 17, from: .4 }); m.walker([[-.28, 3.85], [-.28, 3.2, .1], [-.28, 2.5, .13], [-.28, 1.6], [-1.1, .9], [-1.6, .55]], { s: .52, secs: 18 }); m.walker([[X0 + .3, 3.75], [X1 - .3, 3.75]], { s: .52, coat: '#5f7a8c', secs: 30, from: .3 }); m.walker([[-6.6, -.4], [-5.8, .5], [-4.6, .62], [-2.6, .7]], { s: .52, coat: '#caa15a', secs: 20, from: .1 }); m.walker([[-.3, -3.9], [-1.4, -3.75], [-6.3, -3.7]], { s: .52, coat: '#b8735a', secs: 24, from: .5 }); m.birds(0, -3, 5, 3);
    },
  },

  /* The Lafcadio Hearn Memorial Museum (opened in 1934, rebuilt in 1984 in the style of the street, renewed in 2016), next to the house where he
     lived, on the corner where Shiomi Nawate turns north. A black and white wall goes round the corner in a curve, on a bank of grass
     and round green stones; behind it, one behind the other, three long roofs, each higher than the one before, their sandstone
     ridges curled up like horns. A gate with black doors; in the court the yellow banner of the show about his wife, Koizumi Setsu. */
  hearn: {
    seed: 62,
    build(m) {
      m.fine = 2e-5;
      const TL = '#a0a9af', RG = '#85705c', CU = '#a9705a', BK = '#42403f', PL = '#f6f2e8', BE = '#d4c39f', GR = '#9db574', P = '#efe9dc', SL = '#a8aaa8', ST = ['#93a69a', '#a5b1a3', '#7f9489', '#b7bcae', '#9aa3a0'], pick = L => L[Math.floor(m.rnd() * L.length)];
      const X0 = -6.8, X1 = 4.3, Y0 = -6.4, Y1 = 5.1, CX = -2.9, CY = 1.05, Q = Math.PI / 2;
      // where the street turns the corner: the line r outside the wall, from the east end of the street to the north
      const turn = (r, x = X1, y = Y0, n = 12) => [[x, CY + r], ...Array.from({ length: n + 1 }, (_, i) => [CX - r * Math.sin(Q * i / n), CY + r * Math.cos(Q * i / n)]), [CX - r, y]];
      const between = (r, q, mat, w = 0) => { const A = turn(r), B = turn(q); for (let i = 0; i + 1 < A.length; i++) m.lot([A[i], A[i + 1], B[i + 1], B[i]], mat, { w: 0 }); if (w) { m.path(A.map(p => [...p, 0]), w); m.path(B.map(p => [...p, 0]), w); } }, R = 1.95;
      m.slab(X0, Y0, X1, Y1); m.lot([X0, Y0, X1, Y1], 'road', { w: 0 }); m.lot([CX, Y0, X1, CY], P, { w: 0 }); m.lot([CX, CY, X1, CY + R], P, { w: 0 }); m.lot([CX - R, Y0, CX, CY], P, { w: 0 }); { const A = turn(R).slice(1, -1); for (let i = 0; i + 1 < A.length; i++) m.lot([A[i], A[i + 1], [CX, CY]], P, { w: 0 }); }
      m.lot([3.12, Y0, X1, 2.9], '#c9d2a8', { w: 2 }); between(R + .5, R + 1.2, '#e2d8c7', 2); between(R, R + .5, GR); { const A = turn(R + .5), B = turn(R + 1.2); for (let k = 1; k < 24; k++) { const x = X1 - k * .32; if (x > CX) m.path([[x, CY + R + .5, 0], [x, CY + R + 1.2, 0]], 3); } for (let i = 1; i < 14; i++) m.path([[...A[i], 0], [...B[i], 0]], 3); for (let y = CY - .32; y > Y0; y -= .32) m.path([[CX - R - .5, y, 0], [CX - R - 1.2, y, 0]], 3); }
      { const L = turn(R + 1.36).map(p => [...p, 0]); for (let i = 0; i + 1 < L.length; i++) m.path([L[i], L[i + 1]], 2); } for (const x of [-4.6, -3.2, -1.8, -.4, 1, 2.4, 3.7]) m.lot([x, 4.76, x + .55, 4.82], 'white', { w: 0 });

      // the wall round the corner: black boards, white plaster, a cap of tiles; under it the bank with its stones
      const W = .8, wall = (pts, cut = 1) => { const at = (i, k) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L]; return [pts[i][0] - n[0] * k, pts[i][1] - n[1] * k]; };
        for (let i = 0; i + 1 < pts.length; i++) for (const k of [.07, -.07]) { const [a, b] = k > 0 ? [at(i, k), at(i + 1, k)] : [at(i + 1, k), at(i, k)], s = k > 0 ? -1 : 1, out = [s * (pts[i + 1][1] - pts[i][1]), s * (pts[i][0] - pts[i + 1][0]), 0], q = (z0, z1, mat, o) => m.face([[...a, z0], [...b, z0], [...b, z1], [...a, z1]], mat, { out, ...o }); if (out[0] + out[1] <= 1e-6) continue;
          q(0, .07, BE, { w: 0 }); q(.07, .5, BK, { w: [2, 0, 2, 0] }); q(.5, W, PL, { w: 0 }); const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / .26)); for (let j = 0; j <= n; j++) { const p = [a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]; m.edge([...p, .07], [...p, .5], 2, null, .02); } for (const z of [.18, .29, .4]) m.edge([...a, z], [...b, z], 3, null, .02); }
        for (let i = 0; i + 1 < pts.length; i++) { for (const k of [.2, -.2]) { const e = [at(i, k), at(i + 1, k)], c = [pts[i + 1], pts[i]]; m.face([[...e[0], W], [...e[1], W], [...c[0], W + .1], [...c[1], W + .1]], TL, { out: [0, 0, 1], w: [1, 0, 0, 0] }); m.face([[...e[0], W - .05], [...e[1], W - .05], [...e[1], W], [...e[0], W]], m.tone(TL, 'l'), { both: true, w: [2, 0, 0, 0] }); const n = Math.max(1, Math.round(Math.hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]) / .14)); for (let j = 0; j < n; j++) { const f = j / n, mix = (a, b) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; m.edge([...mix(e[0], e[1]), W], [...mix(c[1], c[0]), W + .1], 3, null, .02); } } m.edge([...pts[i], W + .12], [...pts[i + 1], W + .12], 1, null, .03); }
        for (let i = 0; i + 1 < pts.length; i++) m.casts.push([[at(i, .1), at(i + 1, .1), at(i + 1, -.1), at(i, -.1)], 0, W]); };
      wall(turn(R - .08, -.75, Y0 + .1)); wall([[X1, CY + R - .08], [2.35, CY + R - .08]]);
      const stones = (pts, low) => pts.forEach(([x, y]) => m.rock(x, y, 0, (low ? .075 : .1) + .035 * m.rnd(), (low ? .07 : .15) + .07 * m.rnd(), pick(ST), { deep: .7 })); for (const [n, k, z] of [[19, .4, 0], [18, .47, 1]]) stones(Array.from({ length: n }, (_, i) => [.72 - (i + z * .5) * .2, CY + R + k + .04 * m.rnd()]), z); for (const [n, k, z] of [[17, .4, 0], [17, .47, 1]]) stones(Array.from({ length: n }, (_, i) => { const a = Q * (i + .5 + z * .5) / 17; return [CX - (R + k) * Math.sin(a), CY + (R + k) * Math.cos(a)]; }), z); for (const [n, k, z] of [[10, .4, 0], [9, .47, 1]]) stones(Array.from({ length: n }, (_, i) => [2.48 + (i + z * .5) * .19, CY + R + k + .04 * m.rnd()]), z);

      // three long roofs, one behind the other: the hall and the theatre, the first room, the two storeys of the others
      const hall = (x0, y0, x1, y1, H, h, o) => { m.isoBox(x0, y0, 0, x1, y1, H - .02, PL); for (const [s, c, a, b] of [['y', y1, x0, x1], ['x', x1, y0, y1]]) { m.rect(s, c, a, 0, b, .09, BE, { w: 2 }); m.boarding(s, c, a, b, .09, o.dado, Math.round((b - a) / .3), BK, 4); for (const k of row(a + .035, b - .035, Math.max(2, Math.round((b - a) / o.bay) + 1))) m.rect(s, c, k - .035, .09, k + .035, H - .06, BK, { w: 2 }); m.rect(s, c, a, H - .13, b, H - .06, BK, { w: 2 }); if (o.mid) m.rect(s, c, a, o.mid, b, o.mid + .05, BK, { w: 2 }); }
        m.matsueRoof(x0, y0, x1, y1, H, h, 'x', TL, { over: .28, cap: o.cap, rows: o.rows, gap: .18, wall: PL, ridge: RG, gutter: CU }); m.beam([x1 + .02, y1 + .14, .02], [x1 + .02, y1 + .14, H - .28], .08, CU, { w: 2 }); };
      hall(-4.35, -6.05, 2.95, -3.75, 2.4, 1.05, { dado: .75, bay: 1.05, mid: 1.42, cap: .12, rows: 8 }); m.isoBox(-1.7, -3.75, 0, 1.2, -3.2, 1.2, PL); m.lot([-1.7, -3.75, 1.2, -3.2], '#9aa0a2', { z: 1.202, w: 2 });
      hall(-3.35, -3.2, 2.3, -1.35, 1.72, .85, { dado: .7, bay: 1.12, cap: .12, rows: 7 }); m.isoBox(-2.4, -1.35, 0, 1.2, -.85, .95, PL); m.lot([-2.4, -1.35, 1.2, -.85], '#9aa0a2', { z: .952, w: 2 });
      hall(-3.35, -.85, 2.3, .5, 1.24, .62, { dado: .52, bay: .94, cap: .1, rows: 5 });
      m.windowBand('x', 2.95, -5.5, 1.55, -4.3, 2.1, { n: 4, bars: [.5], deep: .03, wall: BK, glass: '#7d888d', late: .35 }); m.windowBand('x', 2.3, -2.75, .82, -1.8, 1.25, { n: 5, deep: .03, wall: BK, glass: '#7d888d', late: .1 }); m.windowBand('x', 2.3, -.55, .6, .2, .98, { n: 4, deep: .03, wall: BK, glass: '#7d888d', late: .2 });
      // its front in the court: the glass doors, the lattice with paper behind it, the banners
      const F = .5; m.rect('y', F, -1.35, .02, -.05, 1.02, '#3a3634', { w: 2 }); for (const [a, b] of [[-1.3, -.72], [-.68, -.1]]) { m.rect('y', F, a, .04, b, .98, warm('#c9b28e', .1), { w: 2 }); m.light('y', F, [[a, .05], [b, .05], [b, .97], [a, .97]], .05, { soft: .9 }); m.draw('y', F, [[(a + b) / 2, .04], [(a + b) / 2, .98]], 2); m.draw('y', F, [[a, .36], [b, .36]], 2); } m.glow([-.7, F + .3, .5], .9, .55, { core: false });
      m.rect('y', F, .22, .54, 2.1, 1, warm('#f2eddf', .1), { w: 2 }); m.light('y', F, [[.24, .55], [2.08, .55], [2.08, .99], [.24, .99]], .1, { soft: .8 }); for (const x of row(.27, 2.05, 21)) m.rect('y', F + .02, x - .016, .54, x + .016, 1, BK, { w: 3 });
      const ban = (a, b, c, draw) => { m.face([[a, F + .4, .06], [b, F + .4, .06], [b, F + .4, .92], [a, F + .4, .92]], c, { both: true, w: 1 }); m.isoBox(a - .03, F + .38, .91, b + .03, F + .42, .95, '#8b8580', { w: 2, cast: false }); draw((a + b) / 2, F + .41); };
      ban(-2.98, -2.42, warm('#edcb3f', .1), (x, y) => { m.patch('y', y, [[x - .2, .07], [x + .21, .07], [x + .15, .34], [x + .06, .44], [x - .06, .44], [x - .13, .34]], '#dcbfa6', { w: 2 }); m.patch('y', y, Iso.ring(x, .51, .075, 12), '#f0d9c0', { w: 2 }); m.patch('y', y, [[x - .09, .51], [x + .09, .51], [x + .1, .58], [x, .64], [x - .1, .58]], '#3a322f'); m.sign('y', y, x, .7, .15, 'セツ', { mat: '#35569b' }); });
      ban(-2.22, -1.72, warm('#cfd3d0', .1), (x, y) => { m.patch('y', y, [[x - .19, .28], [x + .19, .28], [x + .13, .48], [x - .13, .48]], '#7f8587', { w: 2 }); m.patch('y', y, Iso.ring(x, .6, .09, 12), '#e9e0d2', { w: 2 }); m.patch('y', y, [[x - .1, .62], [x + .1, .62], [x + .07, .72], [x - .07, .72]], '#6d7072'); m.sign('y', y, x, .12, .085, 'HEARN', { mat: '#4b5052' }); });

      // the court: a way of slate from the gate to the doors, white gravel, the stone tower over a lock of his hair, the footing of his school
      m.lot([[1.08, CY + R + .5], [1.08, 2.0], [-1.4, 2.0], [-1.4, F], [.1, F], [.1, 1.25], [2.27, 1.25], [2.27, CY + R + .5]], SL, { w: 2 }); for (const y of [1.55, 1.85, 2.15, 2.45, 2.75, 3.05]) m.path([[y < 2 ? -1.4 : 1.08, y, 0], [2.27, y, 0]], 3); for (const y of [.8, 1.05, 1.25]) m.path([[-1.4, y, 0], [.1, y, 0]], 3); for (const x of [-1.03, -.66, -.29, .1, .46, .84, 1.2, 1.56, 1.92]) m.path([[x, x > .1 ? 1.25 : F, 0], [x, x > 1.08 ? CY + R + .5 : 2, 0]], 3);
      m.lot([[-4.6, .6], [-1.5, .6], [-1.5, 2.1], [-.85, 2.1], [-.85, 2.85], [-3, 2.85], [-3.7, 2.65], [-4.35, 2.05], [-4.65, 1.3]], '#fbf9f3', { w: 0 }); for (let k = 0; k < 110; k++) { const x = -4.5 + 3.5 * m.rnd(), y = .65 + 1.5 * m.rnd(); m.draw('z', 0, [[x, y], [x + .1, y + .03]], 3); } for (let k = 0; k < 60; k++) { const x = -4.75 + 1.2 * m.rnd(), y = -5.8 + 6.2 * m.rnd(); m.draw('z', 0, [[x, y], [x + .1, y + .03]], 3); } m.lot([-1.35, .55, 0, .7], '#c9c5bb', { w: 2 });
      m.lot(Iso.ring(-2.1, 2, .42, 14, .36), GR, { w: 2 }); for (let k = 0; k < 11; k++) { const a = k / 11 * Math.PI * 2; m.rock(-2.1 + .42 * Math.cos(a), 2 + .36 * Math.sin(a), 0, .075, .09, pick(ST)); } m.isoBox(-2.25, 1.86, 0, -1.95, 2.14, .1, '#b9b4a8', { w: 2 }); m.isoBox(-2.19, 1.92, .1, -2.01, 2.08, .52, '#c8c3b7', { w: 2 }); m.loft(-2.1, 2, [[-.13, -.13], [.13, -.13], [.13, .13], [-.13, .13]], [[.52, 1], [.64, .15]], '#aaa599', { w: 2 }); m.isoBox(2.5, 1.35, 0, 2.78, 1.62, .22, '#c3bcae', { w: 2 });

      // the room beside the gate, lower, with a black lattice; the gate, one of its doors open; the post with the name
      const G = CY + R, H1 = 1.2, H2 = 1.52; m.isoBox(-.75, 2.1, 0, 1.08, G, H1 - .02, PL); m.rect('y', G, -.75, 0, 1.08, .08, BE, { w: 2 }); m.boarding('y', G, -.75, 1.08, .08, .54, 7, BK, 4); m.rect('y', G, -.68, .56, .18, 1.02, BK, { w: 2 }); m.light('y', G, [[-.66, .58], [.16, .58], [.16, 1], [-.66, 1]], .1, { soft: .35 }); for (const x of row(-.62, .12, 9)) m.rect('y', G + .02, x - .016, .56, x + .016, 1.02, '#2f2d2c', { w: 3 }); for (const x of [-.72, .24, 1.04]) m.rect('y', G + .02, x - .035, .08, x + .035, H1 - .08, BK, { w: 2 }); m.boarding('x', 1.08, 2.1, G, .08, .54, 3, BK, 4); m.rect('x', 1.08, G - .09, .08, G, H1, BK, { w: 2 });
      m.matsueRoof(-.75, 2.1, 1.08, G, H1, .42, 'x', TL, { over: .2, cap: .08, rows: 4, gap: .15, wall: PL, ridge: RG, gutter: CU }); m.beam([-.8, G + .1, .02], [-.8, G + .1, H1 - .24], .08, CU, { w: 2 });
      for (const [a, b] of [[1.08, 1.17], [2.18, 2.27]]) for (const y of [2.18, G - .09]) m.isoBox(a, y, 0, b, y + .09, H2 - .06, BK, { w: 2 }); m.isoBox(2.18, 2.27, 0, 2.27, G - .09, .54, BK, { w: 2 }); m.isoBox(2.18, 2.27, .54, 2.27, G - .09, H2 - .06, PL, { w: 2 }); m.boarding('x', 2.27, 2.27, G - .09, .04, .54, 3, BK, 4); m.isoBox(1.08, G - .09, 1.12, 2.27, G, 1.28, BK, { w: 2 }); m.isoBox(1.17, G - .06, 1.28, 2.18, G - .02, H2 - .04, PL, { w: 2 }); m.isoBox(1.19, 2.45, .03, 1.24, 2.93, 1.1, BK, { w: 1 }); for (const y of [2.57, 2.69, 2.81]) m.draw('x', 1.24, [[y, .03], [y, 1.1]], 3); m.isoBox(1.24, 2.5, .56, 1.27, 2.9, .62, '#a48a6d', { w: 2, cast: false }); m.isoBox(2.12, 2.45, .03, 2.17, 2.93, 1.1, BK, { w: 1 });
      m.matsueRoof(1.0, 2.1, 2.35, G, H2, .46, 'x', TL, { over: .3, cap: .1, rows: 4, gap: .15, wall: PL, ridge: RG, gutter: CU }); m.pool(1.7, 3.5, .9, .5);
      m.isoBox(.62, 3.12, 0, .74, 3.24, 1.02, '#c3b49c', { w: 2 }); m.loft(.68, 3.18, [[-.06, -.06], [.06, -.06], [.06, .06], [-.06, .06]], [[1.02, 1.1], [1.09, .1]], '#b8655a', { w: 2 }); [...'小泉八雲記念館'].forEach((c, k) => m.sign('y', 3.24, .68, .88 - k * .125, .072, c, { mat: '#2c2927' }));

      // the low spreading tree behind the curve, the great evergreen by the gate, trees behind; the traffic light at the corner
      const spread = (x, y, h, s, c, B) => { const L = [[0, 0, 0], [.06, -.04, h * .3], [-.04, .05, h * .55]].map(([a, b, z]) => [x + a, y + b, z]); m.bough(L, .15, .1, B); for (const [a, b, z, r] of [[.6, -.15, .72, .36], [-.55, .2, .78, .36], [.1, .5, .84, .34], [.15, -.45, .98, .36], [-.2, 0, 1.04, .38]]) { m.bough([L[2], [x + a * s * .5, y + b * s * .5, h * (.55 + (z - .55) * .6)], [x + a * s, y + b * s, z * h]], .08, .04, B); m.bush(x + a * s, y + b * s, z * h + .04, r * s, r * s * .45, { mat: c, leaf: .08, near: .16 }); } m.casts.push([Iso.ring(x, y, .7 * s, 8), h * .7, h]); };
      spread(-3.55, 1.5, 1.35, 1, '#93ab66', '#8f7863'); m.bush(-4.35, .7, .2, .3, .24, { mat: '#7fa562', leaf: .07 }); m.bush(-1.35, 2.45, .18, .28, .2, { mat: '#7fa562', leaf: .07 }); m.bush(-3, 2.5, .17, .26, .2, { mat: '#6f9a5c', leaf: .07 });
      m.tree(3.5, 1.75, 0, 2.5, .68, { mat: '#7fa65c', trunk: .12 }); for (const [x, y, h, r, c] of [[3.75, -1.2, 1.9, .42, '#8fae72'], [3.8, -3.1, 2.4, .46, '#829f7e'], [3.75, -5.6, 2.8, .48, '#829f7e'], [-4.55, -6.15, 1.5, .26, '#8fae72']]) m.tree(x, y, 0, h, r, { mat: c, trunk: .08 }); for (const [x, y, q] of [[3.55, .45, .24], [3.9, .1, .18], [3.6, -2.2, .2], [3.95, -4.4, .24], [3.5, -4.7, .18]]) m.bush(x, y, q * .7, q * 1.15, q * .85, { mat: pick(['#7fa562', '#8fae72', '#6f9a5c']), leaf: .07 });
      { const x = -5.12, y = 3.42, C = '#a4574b'; m.isoBox(x - .09, y - .09, 0, x + .09, y + .09, .38, C, { w: 2 }); m.isoBox(x - .045, y - .045, .38, x + .045, y + .045, 1.72, C, { w: 2 }); m.isoBox(x + .02, y - .05, 1.12, x + .28, y + .1, 1.6, '#7d443b', { w: 2 }); m.patch('y', y + .1, Iso.ring(x + .15, 1.48, .075, 12), warm('#e2574a', 0), { w: 2 }); m.patch('y', y + .1, Iso.ring(x + .15, 1.25, .075, 12), '#4b5a52', { w: 2 }); m.glow([x + .15, y + .12, 1.48], .3, .9, { red: true }); }

      m.walker([[1.68, 3.85], [1.68, 2.6], [1.5, 1.65], [-.6, 1.55], [-.7, .75]], { s: .52, secs: 18 }); m.walker([[4, 3.9], [-2.9, 3.9], [-4.4, 3.4], [-5.35, 2.2], [-5.75, .9], [-5.75, -4.5]], { s: .52, coat: '#5f7a8c', secs: 38, from: .3 }); m.walker([[-3.9, .85], [-2.9, 1.1], [-2.6, 1.6]], { s: .52, coat: '#caa15a', secs: 12, from: .6 }); m.vehicle('car', [[4, 4.62], [-5.9, 4.62]], { s: .72, secs: 15, from: .5, mat: '#8fa3ad', once: true }); m.birds(0, -3, 6, 3);
    },
  },

  /* Matsue Castle (1611, a National Treasure): four roofs and five floors on a base of rough stone. Black boards below, white
     plaster above; over the second floor a great hipped gable to the left, on the right a dormer with a bell-shaped window and
     its own gable; on top a small lookout with a fish on each end of its ridge. In front on the right the entrance tower. */
  matsuejo: {
    seed: 63,
    build(m) {
      const TL = '#8b949b', BK = '#4b484b', BD = '#5c585a', PL = warm('#f1ede3', .2), ST = ['#c9ac78', '#b9a07a', '#a99c89', '#d3bd93', '#9d9184', '#bda77f'], X0 = -4.5, X1 = 1.3, Y0 = -4.3, Y1 = 1.9, Z = 1.6, H1 = 1.45, H2 = 1.3;
      m.slab(-6.2, -5.8, 6, 5.4, { mat: 'grass' }); m.lot([[-6.2, 3.7], [1.6, 3.4], [2.4, 2.2], [4.6, 1.4], [6, -2], [6, 5.4], [-6.2, 5.4]], '#d5c7ab', { w: 2 }); m.lot([[4.5, -3], [6, -3], [6, 0], [4.5, 1.4]], '#d5c7ab', { w: 0 });
      // a wall of boards: upright battens, boards across, a row of small windows
      const boards = (s, c, a, b, z0, z1, n = 3) => { m.rect(s, c, a, z0, b, z1, BK, { w: 2 }); for (const h of row(a, b, Math.round((b - a) / .36) + 1)) m.draw(s, c, [[h, z0], [h, z1]], 2); for (const z of row(z0, z1, Math.round((z1 - z0) / .16) + 1).slice(1, -1)) m.draw(s, c, [[a, z], [b, z]], 3); for (const h of row(a + .7, b - .7, n)) { m.rect(s, c, h - .2, z0 + (z1 - z0) * .42, h + .2, z0 + (z1 - z0) * .78, '#2e2c2e', { w: 2 }); m.light(s, c, [[h - .17, z0 + (z1 - z0) * .45], [h + .17, z0 + (z1 - z0) * .45], [h + .17, z0 + (z1 - z0) * .75], [h - .17, z0 + (z1 - z0) * .75]], .2 + .6 * m.rnd()); } };
      const base = (a, b, c, d, z, o) => { m.loft((a + c) / 2, (b + d) / 2, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(p => [p[0] * (c - a) / 2, p[1] * (d - b) / 2]), [[0, 1 + o], [z, 1]], ST[2]); const X = (c - a) / 2 * o, Y = (d - b) / 2 * o, n = Math.round(z / .3); ashlar(m, [[a - X, d + Y, 0], [c + X, d + Y, 0], [c, d, z], [a, d, z]], n, ST, 1.35); ashlar(m, [[c + X, d + Y, 0], [c + X, b - Y, 0], [c, b, z], [c, d, z]], n, ST, 1.35); };
      base(X0 + .1, Y0 + .1, X1 - .1, Y1 - .1, Z, .1);
      // first and second floor, black, a narrow roof between them
      m.isoBox(X0, Y0, Z, X1, Y1, Z + H1, BD); boards('y', Y1, X0, X1, Z, Z + H1, 4); boards('x', X1, Y0, Y1, Z, Z + H1, 4); m.hipRoof(X0, Y0, X1, Y1, Z + H1, .3, 'y', TL, { over: .36, top: .2, hip: 1, gap: .2, eave: .09, sag: .1, curl: .1 });
      const A = .22, Z2 = Z + H1 + .1; m.isoBox(X0 + A, Y0 + A, Z2, X1 - A, Y1 - A, Z2 + H2, BD); boards('y', Y1 - A, X0 + A, X1 - A, Z2 + .15, Z2 + H2, 3); boards('x', X1 - A, Y0 + A, Y1 - A, Z2 + .15, Z2 + H2, 3);
      m.hipRoof(X0 + A, Y0 + A, X1 - A, Y1 - A, Z2 + H2, 2.3, 'y', TL, { over: .44, hip: .42, gap: .2, sag: .28, curl: .2, eave: .1, wall: BK, cap: .14, set: .22, rim: '#e4dfd3' });
      // the third floor's dormer, white, with a bell-shaped window
      const D0 = -2.6, D1 = .3, DX = .42, D = 5.05, dm = (D0 + D1) / 2; m.isoBox(-2, D0, D - .5, DX, D1, D + .95, PL); for (const y of [D0 + .5, D1 - .5]) { m.rect('x', DX, y - .16, D + .25, y + .16, D + .68, '#2e2c2e', { w: 2 }); m.light('x', DX, [[y - .13, D + .28], [y + .13, D + .28], [y + .13, D + .65], [y - .13, D + .65]], .2); }
      const bell = [[dm - .32, D + .14], [dm + .32, D + .14], [dm + .27, D + .5], [dm + .2, D + .68], [dm, D + .84], [dm - .2, D + .68], [dm - .27, D + .5]]; m.patch('x', DX, bell, '#2e2c2e', { w: 1 }); m.light('x', DX, bell.map(p => [dm + (p[0] - dm) * .84, D + .48 + (p[1] - D - .48) * .84]), .05); m.isoBox(-2, D0 + .1, D - .5, DX - .1, D1 + .001, D + .9, PL, { w: 0, cast: false }); m.windowBand('y', D1, -1.4, D + .3, -.6, D + .7, { n: 2, deep: .03, wall: PL, glass: '#3b393b', shine: false });
      m.hipRoof(-1.6, D0, DX, D1, D + .95, 1.05, 'x', TL, { over: .4, hip: .3, gap: .2, sag: .3, curl: .2, eave: .09, wall: PL, cap: .1, set: .16, rim: '#e4dfd3' }); m.rect('x', DX + .06, dm - .17, D + 1.28, dm + .17, D + 1.52, '#2e2c2e', { w: 2 });
      // the fourth floor and the lookout
      const T0 = -3, T1 = -.35, U0 = -2.55, U1 = .15, V = 6.35; m.isoBox(T0, U0, D, T1, U1, V + .35, PL); m.windowBand('y', U1, T0 + .6, V - .15, T1 - .6, V + .2, { n: 3, deep: .03, wall: PL, glass: '#3b393b', shine: false }); m.hipRoof(T0, U0, T1, U1, V + .35, .28, 'y', TL, { over: .32, top: .24, hip: 1, gap: .2, eave: .09, sag: .1, curl: .14 });
      const W = V + .5, q = .16; m.isoBox(T0 + q, U0 + q, W, T1 - q, U1 - q, W + 1.15, BD); for (const [s, c, a, b] of [['y', U1 - q, T0 + q, T1 - q], ['x', T1 - q, U0 + q, U1 - q]]) { m.rect(s, c, a, W + .98, b, W + 1.15, PL, { w: 2 }); m.windowBand(s, c, a + .2, W + .3, b - .2, W + .8, { n: 5, deep: .05, wall: BK, glass: '#3b393b', shine: false, late: .05 }); m.draw(s, c, [[a, W + .16], [b, W + .16]], 2); }
      m.hipRoof(T0 + q, U0 + q, T1 - q, U1 - q, W + 1.15, 1.1, 'y', TL, { over: .4, hip: .45, gap: .2, sag: .28, curl: .12, eave: .1, wall: BK, cap: .14, set: .14, rim: '#e4dfd3' });
      const c = (T0 + T1) / 2, r = W + 2.37; for (const [y, k] of [[U1 - .72, 1], [U0 + .72, -1]]) m.extrude('x', [[y, r], [y + .3 * k, r], [y + .34 * k, r + .16], [y + .16 * k, r + .3], [y + .12 * k, r + .5], [y + .3 * k, r + .8], [y + .02 * k, r + .74], [y - .06 * k, r + .5], [y - .06 * k, r + .24]], c - .06, c + .06, '#6f7276', { w: 2 });
      // the entrance tower, its door in the stone base
      const E0 = X1 - .4, E1 = 4.1, F0 = -1.7, F1 = 1.2, Q = 1.2; base(E0, F0 + .08, E1 - .08, F1 - .08, Q, .07); m.isoBox(E0, F0, Q, E1, F1, Q + 1.5, PL); for (const [s, cc, a, b, n] of [['y', F1, E0, E1, 2], ['x', E1, F0, F1, 0]]) boards(s, cc, a, b, Q, Q + .95, n); for (const y of [F0 + .55, F1 - .55]) { m.face([[E1 + .02, y - .38, Q + .85], [E1 + .02, y + .38, Q + .85], [E1 + .26, y + .38, Q + .3], [E1 + .26, y - .38, Q + .3]], BK, { both: true, w: 1 }); for (const k of [.25, .5, .75]) m.path([[E1 + .02 + .24 * k, y - .38, Q + .85 - .55 * k], [E1 + .02 + .24 * k, y + .38, Q + .85 - .55 * k]], 3); }
      m.hipRoof(E0, F0, E1, F1, Q + 1.5, 1.25, 'x', TL, { over: .36, hip: .4, gap: .2, sag: .28, curl: .2, eave: .1, wall: BK, cap: .13, set: .2, rim: '#e4dfd3' });
      { const y = -.25, x = E1 + .05; m.face([[x + .02, y - .36, 0], [x + .02, y + .36, 0], [x, y + .33, 1.05], [x, y - .33, 1.05]], '#3a322e', { both: true, w: 1, bias: .02 }); m.lightOn([[x + .03, y - .3, 0], [x + .03, y + .3, 0], [x + .02, y + .28, .95], [x + .02, y - .28, .95]], .05); m.pool(x + .7, y, 1.2, .6); }
      // floodlights from below; the clipped hedges, the pines
      for (const [x, y, z, R] of [[-1.6, Y1 + .3, 1.6, 2.6], [X1 + .4, -3, 2.2, 1.8], [.8, -1.1, 5.4, 1.5], [-1.6, 0, 7.6, 1.6]]) m.glow([x, y, z], R, .3, { core: false });
      m.hedge(-5.9, 3.2, -1.2, 3.6, 0, .42); m.hedge(-.9, 3, 1.3, 3.35, 0, .42); for (const [x, y, h, R] of [[5.3, -4.4, 4.2, .85], [4.4, -5.2, 3.4, .7], [-5.6, -4.8, 4, .85], [-5.6, 1.6, 2.4, .6], [5.4, -2.9, 2, .5]]) m.tree(x, y, 0, h, R, { mat: '#6f8f68' }); m.tree(4.9, 3.4, 0, 2.5, .7, { mat: '#d79a5b' });
      m.stand(4.9, .9, 0, .56, '#c9574a'); m.stand(5.1, 1.25, 0, .56, '#3d4048'); m.walker([[-5.8, 4.5], [2, 4.4], [4.9, 2.4], [4.9, -.2]], { s: .56, secs: 30 }); m.walker([[5.5, 4.9], [5.4, -2.6]], { s: .56, coat: '#5f7a8c', secs: 24, from: .4 }); m.walker([[-5.2, 5], [3.6, 4.9]], { s: .56, coat: '#caa15a', secs: 26, from: .6 }); m.birds(-1, -1, 11, 3);
    },
  },

  /* The Kaguraden of Izumo Taisha (rebuilt in 1981), from the photographs of the shrine: two great gables of copper one behind
     the other, the edge of their roofs as deep as a person is tall, their ridges ending in the crest between curling clouds. The
     front one is a porch: two pillars of black stone on rough granite, a beam clad in copper, and hung from a log below it the
     straw rope, 13.6 m long and 5.2 tonnes, with three tassels. Under the porch, left and right of the doors, the two counters
     for charms and prayers, each with a small copper roof. The forecourt is gravel; the woods of the hill stand behind. */
  kaguraden: {
    seed: 59,
    build(m) {
      m.fine = 1e-5;
      const WD = '#6b5144', DK = '#4a3b34', CU = '#9cc4b4', ED = '#7b6863', E2 = '#6d5c57', TL = '#33616a', BK = '#33363c', ST = '#d3cfc4', RG = '#aaa79e', RAF = '#c3a47c', P = .3, X = 5.2, B = -5.1, F = .4;
      m.slab(-7.2, -6.9, 7.2, 6.8, { mat: '#a9bf8f' }); m.lot([-7.2, -3.4, 7.2, 6.8], '#d9d6cd', { w: 2 }); for (let k = 0; k < 420; k++) { const x = -7.1 + 14.2 * m.rnd(), y = 5.75 + m.rnd(); m.draw('z', 0, [[x, y], [x + .1, y + .02]], 3); } for (let k = 0; k < 160; k++) { const x = (m.rnd() < .5 ? -1 : 1) * (6.45 + .7 * m.rnd()), y = -3.3 + 9 * m.rnd(); m.draw('z', 0, [[x, y], [x + .1, y + .02]], 3); }
      // the terrace: two long steps of stone
      m.isoBox(-6.4, B - .3, 0, 6.4, 5.65, P / 2, ST); m.isoBox(-6.2, B - .2, P / 2, 6.2, 5.35, P, { top: '#dcd8ce', left: ST, right: ST }); m.grid(-6.2, F, 6.2, 5.35, P, .9); m.grid(X, B - .2, 6.2, F, P, .9); m.onto(-6.2, B - .2, 6.2, 5.35, P); for (const x of row(-5.4, 5.4, 7)) { m.draw('y', 5.65, [[x, 0], [x, P / 2]], 3); m.draw('y', 5.35, [[x + .7, P / 2], [x + .7, P]], 3); }
      // the hall: posts, paper screens, boards above them
      m.isoBox(-X, B, P, X, F, 4.2, WD); m.isoBox(X, B, P, X + .12, F, P + .2, ST, { w: 2, cast: false }); const bay = row(B, F, 7); for (let k = 0; k < 6; k++) { const a = bay[k] + .1, b = bay[k + 1] - .1; m.windowBand('x', X, a, P + .42, b, P + 1.75, { n: 2, bars: [.25, .5, .75], deep: .05, wall: WD, glass: '#eae4d3', shine: false, late: .08 + .1 * (k % 3) }); planks(m, 'x', X, a, b, P + 2.15, 3.9, .15); } m.isoBox(X, B, P + 1.84, X + .09, F, P + 2.06, DK, { w: 2, cast: false }); for (const y of bay) m.isoBox(X - .05, y - .09, P, X + .13, y + .09, 3.9, DK, { w: 2, cast: false });
      // a ridge: a box with a row of small squares, a flat cap, clouds and the crest at its end
      const ridge = (y0, y1, z, s, k) => { m.isoBox(-.19 * s, y0, z - .1, .19 * s, y1, z + .2 * s, '#4d6d69', { w: 2 }); m.isoBox(-.26 * s, y0, z + .2 * s, .26 * s, y1, z + .3 * s, '#7fa79b', { w: 2, cast: false }); for (const y of row(y0 + .2, y1 - .4, Math.round((y1 - y0) / .3))) m.rect('x', .19 * s, y, z + .02, y + .1, z + .12 * s, '#2f4a48'); m.ridgeEnd(0, y1 + .06, z, s, '#879b97', k); };
      // the pendant under the top of a gable: a board with a wavy edge and one crest
      const pendant = (y, z, s) => { m.extrude('y', [[-.62 * s, z + .1 * s], [.62 * s, z + .1 * s], [.6 * s, z - .14 * s], [.42 * s, z - .12 * s], [.3 * s, z - .3 * s], [.14 * s, z - .3 * s], [0, z - .5 * s], [-.14 * s, z - .3 * s], [-.3 * s, z - .3 * s], [-.42 * s, z - .12 * s], [-.6 * s, z - .14 * s]], y - .06, y, '#5d7d76', { w: 2, cast: false }); m.crest('y', y + .01, 0, z - .1 * s, .17 * s, '#e2c26a', '#5d7d76'); };
      const EDGE = [[.36, 0, ED], [.34, .07, E2], [.06, .1, TL]], J = [.14, .32, .5, .68, .86];
      // the great roof behind, its gable of boards and beams
      const GY = F + .35, Y1 = 2, big = m.shrineRoof(0, 6.7, B - .8, Y1, 4, 4.1, CU, { sag: .2, lift: .14, drop: .06, plates: .34, bands: EDGE, joints: J, under: RAF, wall: { y: GY, mat: DK, z: 3.6 } });
      planks(m, 'y', GY, -5.4, 5.4, 3.5, 4.3, .2); for (const [z, a] of [[4.3, 4.7], [5.4, 3]]) { m.isoBox(-a, GY, z, a, GY + .2, z + .26, TL, { w: 2, cast: false }); planks(m, 'y', GY, -a + .6, a - .6, z + .3, z + .95, .2); } m.isoBox(-.16, GY, 4.4, .16, GY + .26, 7, TL, { w: 2, cast: false });
      pendant(Y1 - .12, big(1, 1, 0, .76)[2] - .16, 1.05); ridge(B - .7, Y1 - .1, big(1, 1, 0)[2], .92, .56);
      // the porch before it: pillars on rough granite, a beam clad in plates of copper, its own roof with pale rafters below
      const PF = 4.3, PX = 3.3, PY = 5.3, porch = m.shrineRoof(0, 5, GY, PY, 3.05, 3.05, CU, { sag: .2, lift: .1, drop: .06, verge: .4, plates: .34, bands: EDGE, joints: J, under: RAF, wall: { y: PF - .5, mat: '#2c2f33', z: 3.35 } });
      m.path([0, .08, .18, .3, .44, .58, .72, .86, 1].map(t => porch(1, t, GY + .02)), 2); m.path([0, .08, .18, .3, .44, .58, .72, .86, 1].map(t => porch(-1, t, GY + .02)), 2); pendant(PY - .12, porch(1, 1, 3, .76)[2] - .16, 1); ridge(GY, PY - .1, porch(1, 1, 3)[2], .9, .54);
      for (const x of [-PX, PX]) for (const y of [PF - .3, 2.1]) { m.loft(x, y, [[-.4, -.36], [.36, -.4], [.4, .34], [-.35, .4]], [[P, 1], [P + .26, .96]], RG, { w: 2 }); m.loft(x, y, [[-.27, -.27], [.27, -.27], [.27, .27], [-.27, .27]], [[P + .26, 1.12], [P + .5, .98], [P + .82, .86]], '#c4c0b6', { w: 2, cast: false }); for (let k = 0; k < 7; k++) { const h = -.18 + .36 * m.rnd(), z = P + .32 + .4 * m.rnd(); m.draw('y', y + .27, [[x + h, z], [x + h + .05, z - .05]], 3); m.draw('x', x + .27, [[y + h, z], [y + h + .05, z - .05]], 3); } m.isoBox(x - .21, y - .21, P + .82, x + .21, y + .21, 3, BK); for (const z of [P + 1.4, P + 1.95]) { m.draw('y', y + .21, [[x - .21, z], [x + .21, z]], 3); m.draw('x', x + .21, [[y - .21, z], [y + .21, z]], 3); } }
      m.isoBox(-PX - .4, PF - .5, 2.86, PX + .4, PF - .12, 3.3, TL); for (const x of row(-PX, PX, 11)) m.draw('y', PF - .12, [[x, 2.86], [x, 3.3]], 3); m.isoBox(-.2, PF - .5, 3.3, .2, PF - .16, 5.2, TL, { w: 2, cast: false }); for (const x of [-PX, PX]) m.isoBox(x - .2, 1.6, 2.86, x + .2, PF + .5, 3.2, TL, { w: 2, cast: false });
      const straw = warm('#e0cb9c', .24); m.greatRope(PF + .32, 0, 2.02, 5.5, .6, { pole: 3.02, sag: .62, mat: straw, tuft: warm('#cdb588', .26), cord: warm('#f1e6cc', .12), log: warm('#d6b48c', .2), paper: warm('#fbf8ef', .08) }); for (const x of row(-2.1, 2.1, 4)) m.edge([x, PF + .1, 3.24], [x, PF + .32, 3.1], 1, null, .08);
      // a chain of cups leads the rain down at each corner of the porch
      for (const x of [-4.75, 4.75]) for (let k = 0; k < 9; k++) m.loft(x, PY - .35, Iso.ring(0, 0, .085, 10), [[P + .24 * k, .6], [P + .24 * k + .2, 1]], '#6f7c78', { smooth: true, w: 2, cast: false });
      // under the porch: the doors, white paper hung over them, the offering box, wide low steps
      m.rect('y', F, -2.5, P, 2.5, P + 2.2, '#33291f', { w: 2 }); m.light('y', F, [[-2.4, P], [2.4, P], [2.4, P + 1.9], [-2.4, P + 1.9]], .1, { soft: .6 }); m.steps('y', F, -2.6, 2.6, P, 3, .1, .75, WD); m.isoBox(-.8, 2.3, P, .8, 2.8, P + .5, warm('#8a6d55'), { w: 2 }); m.crest('y', 2.8, 0, P + .27, .13, '#4a3b34', '#8a6d55');
      // the two counters: a row of charms, a name board, a hipped roof of copper with white rafter ends
      for (const [a, b] of [[-5.75, -2.75], [2.75, 5.75]]) {
        const y1 = F + 1.35, z1 = P + 1.5; m.isoBox(a + .3, F, P, b - .3, y1, P + .66, WD); m.isoBox(a + .24, F, P + .66, b - .24, y1 + .1, P + .74, warm('#a57b58'), { w: 2, cast: false }); m.isoBox(a + .4, F, P + .74, b - .4, y1 - .5, z1, '#3b2f29', { w: 2, cast: false }); for (const x of [a + .38, (a + b) / 2, b - .38]) m.isoBox(x - .06, y1 - .14, P + .74, x + .06, y1 - .02, z1, WD, { w: 2, cast: false });
        m.isoBox(a + .3, y1 - .14, z1 - .3, b - .3, y1 - .02, z1, WD, { w: 2, cast: false }); m.light('y', y1 - .5, [[a + .45, P + .76], [b - .45, P + .76], [b - .45, z1 - .3], [a + .45, z1 - .3]], .1, { soft: .7 }); m.light('x', b - .4, [[F + .1, P + .8], [y1 - .55, P + .8], [y1 - .55, z1 - .3], [F + .1, z1 - .3]], .1, { soft: .7 });
        for (const x of row(a + .55, b - .55, 7)) { m.isoBox(x - .13, y1 - .32, P + .74, x + .13, y1 - .04, P + .79, warm('#f6f1e4'), { w: 2, cast: false }); m.rect('z', P + .79, x - .07, y1 - .26, x + .07, y1 - .1, warm(x > 0 ? '#c9574a' : '#e0b25c')); }
        m.hipRoof(a + .3, F + .1, b - .3, y1, z1, .42, 'x', CU, { over: .4, hip: .55, sag: .25, curl: .08, gap: .3, eave: .09, rim: '#5d7d76', cap: .1 }); for (const x of row(a + .05, b - .05, 17)) m.rect('y', y1 + .3, x - .03, z1 - .13, x + .03, z1 - .06, '#f6f1e4'); m.isoBox((a + b) / 2 - .62, y1 - .02, z1 - .32, (a + b) / 2 + .62, y1 + .04, z1 - .06, warm('#b98f64'), { w: 2, cast: false });
      }
      // the woods of the hill, a stone lantern
      for (const [x, y, h, r, k] of [[-6.6, -6.4, 5.2, .9, 'cone'], [-5.3, -6.5, 6.2, .95, 'cone'], [-3.9, -6.5, 5.6, .9, 'cone'], [-6.6, -5, 4.4, .8, 'cone'], [-6.75, -3.8, 3, .6], [5.9, -6.45, 5, .85, 'cone'], [4.6, -6.5, 5.8, .9, 'cone'], [6.75, -5.4, 3, .62]]) m.tree(x, y, 0, h, r, { kind: k, mat: k ? '#7d9a77' : '#829f7e' }); m.stoneLantern(6.8, -2.6, 0, 1.3); m.stoneLantern(-6.8, 4.9, 0, 1.3);
      m.glow([0, PF + .4, 2.1], 3.1, .55, { core: false, ry: 1.7 }); m.glow([4.4, F + 1.4, 1.3], 1.5, .5, { core: false }); m.glow([-4.4, F + 1.4, 1.3], 1.5, .45, { core: false }); m.pool(0, 5.4, 2.8, .55); m.pool(6, -2.4, 1.7, .3);
      // people: they look up at the rope, pray, buy a charm, take a photograph from the gravel
      for (const [x, y, z, c] of [[-1.7, 3.1, P, '#8a5b52'], [-1.3, 3.15, P, '#d9c9a6'], [.35, 3.2, P, '#3d4048'], [2, 6.05, 0, '#2f3a4a'], [2.42, 6.2, 0, '#d9c9a6'], [2.84, 6.1, 0, '#6f8796'], [3.26, 6.25, 0, '#4f5b66'], [3.7, 2.35, P, '#a7674f'], [4.8, 2.4, P, '#5f7a8c'], [-4.4, 2.4, P, '#6b7a5c']]) m.stand(x, y, z, .62, c);
      m.walker([[-.5, 6.7], [-.5, 5.7], [-.5, 3.4, P]], { s: .62, secs: 18 }); m.walker([[-6.9, 6.45], [6.9, 6.45]], { s: .62, coat: '#5f7a8c', secs: 34, from: .3 }); m.walker([[5.85, -4.8, P], [5.85, 4.9, P]], { s: .62, coat: '#caa15a', secs: 26, from: .55 }); m.birds(-2, -2, 9.6, 3);
    },
  },

  /* The main hall of Izumo Taisha (1744, a National Treasure), from the photographs of the shrine and an engraving of 1881: a square
     hall of bare wood, high up on its posts over a plinth of stone, with a veranda and its rail all round. Its roof of cypress bark is
     as thick as a step is high; on the gable green and black boards with golden crests, on the ridge three logs and two pairs of
     long crossed boards with slots, their tips 24 m over the ground. The stairs, right of the middle, have a roof of their own.
     In front of it the gate with two storeys and the gate at which people pray; east of it two small halls of the same
     shape. Two fences stand round it: the outer one has a lattice under a mossy roof, and people walk along it. */
  izumotaisha: {
    seed: 64,
    build(m) {
      m.fine = 1e-5;
      const WD = '#8f7966', DK = '#66564a', BD = '#7c6858', RF = '#b48c69', EG = '#6e4636', LT = '#d2965a', BL = '#38475a', GR = '#4f9685', GD = '#ecd9a0', ST = '#cbc6ba', MO = '#a59b73', C = -1.5, X0 = -3.5, X1 = .5, Y0 = -5, Y1 = -1, Z = 1.85, T = 4.15, G = .2;
      m.slab(-6, -7, 7.6, 6.9); m.lot([-6, -7, 7.6, 6.9], '#d9d2c3', { w: 0 }); m.lot([-5.3, -6.5, 5.9, 5], '#e3ddcf', { w: 0 });
      // the way round the fence: large slabs of granite, no two of one size
      m.lot([6.5, -7, 7.6, 6.9], 'paving', { w: 2 }); m.lot([-6, 5.75, 6.5, 6.9], 'paving', { w: 2 }); for (let y = -7; y < 6.8;) { const e = y + .5 + .35 * m.rnd(), x = 6.85 + .45 * m.rnd(); m.draw('z', 0, [[6.5, Math.min(e, 6.9)], [7.6, Math.min(e, 6.9)]], 3); m.draw('z', 0, [[x, y], [x, Math.min(e, 6.9)]], 3); y = e; } for (let x = -6; x < 6.4;) { const e = x + .55 + .4 * m.rnd(), y = 6.1 + .45 * m.rnd(); m.draw('z', 0, [[Math.min(e, 6.5), 5.75], [Math.min(e, 6.5), 6.9]], 3); m.draw('z', 0, [[x, y], [Math.min(e, 6.5), y]], 3); x = e; }
      for (let k = 0; k < 520; k++) { const x = -5.1 + 10.8 * m.rnd(), y = -6.3 + 11 * m.rnd(); m.draw('z', 0, [[x, y], [x + .1, y + .02]], 3); }
      // a roof in this style: bark, its thick edge with a pale strip under it, boards with crests on the gable, a black ridge
      const roof = (c, R, y0, y1, z, H, o = {}) => {
        const q = o.q || 1, at = m.shrineRoof(c, R, y0, y1, z, H, o.mat || RF, { sag: o.sag == null ? .42 : o.sag, lift: .16 * q, drop: .1 * q, verge: .5 * q, under: '#9a7f69', courses: o.courses || [.04, .09], bands: [[.27 * q, 0, EG], [.05 * q, .02, LT], [.31 * q, .1, o.barge || [[.2, GR], [.72, BL], [1, GR]]]], wall: o.wall, T: o.T });
        for (const k of [-1, 1]) for (const [t, r] of o.crests || []) { const p = at(k, t, y1 - .1, .48 * q); m.crest('y', y1 - .085, p[0], p[2], r, GD, BL); }
        const zr = at(1, 1, (y0 + y1) / 2)[2], w = .15 * q; m.isoBox(c - w * 1.5, y0 + .12, zr - .2 * q, c + w * 1.5, y1 - .16, zr - .02, EG, { w: 2, cast: false }); m.isoBox(c - w, y0 + .1, zr - .03, c + w, y1 - .14, zr + .16 * q, BL, { w: 2 }); m.isoBox(c - w * 1.35, y0 + .08, zr + .16 * q, c + w * 1.35, y1 - .12, zr + .22 * q, BL, { w: 2, cast: false }); m.ridgeEnd(c, y1 - .06, zr - .04, o.end || .62 * q, BL, H * 1.4 / R, GD, BL);
        for (let k = 0; k < 90 * q * q; k++) { const u = .03 + .9 * m.rnd(), y = y0 + .3 + (y1 - y0 - .9) * m.rnd(); m.edge(at(1, u, y), at(1, u, y + .16 + .2 * m.rnd()), 3, null, .08); }
        return [at, zr + .22 * q];
      };
      const log = (c, y, z, r, half) => { m.extrude('x', Iso.ring(y, z + r, r, 16), c - half, c + half, BL, { smooth: true, w: 2 }); m.draw('x', c + half, Iso.ring(y, z + r, r * .62, 12), 3, true); };
      const plate = (side, c, h, z, r) => m.patch(side, c, [[h - r, z - .05], [h - r * .7, z - .09], [h + r * .7, z - .09], [h + r, z - .05], [h + r, z + .05], [h + r * .7, z + .09], [h - r * .7, z + .09], [h - r, z + .05]], '#33403f', { w: 2 });
      // the plinth: two courses of stone, cobbles round it
      m.isoBox(X0 - 1, Y0 - .95, 0, X1 + 1, Y1 + 1.05, .1, ST, { w: 2 }); m.isoBox(X0 - .9, Y0 - .85, .1, X1 + .9, Y1 + .95, G, { top: '#ddd6c8', left: ST, right: ST }, { w: 2 }); for (const x of row(X0 - .5, X1 + .5, 8)) m.draw('y', Y1 + .95, [[x, .1], [x, G]], 3); for (const y of row(Y0 - .4, Y1 + .6, 8)) m.draw('x', X1 + .9, [[y, .1], [y, G]], 3);
      // below the floor: the hall's own posts, braced; the posts of the veranda, one beam round them
      const V0 = X0 - .75, V1 = X1 + .75, W0 = Y0 - .7, W1 = Y1 + .8, PO = { n: 14, w: 2, cast: false };
      m.isoBox(X0 + .1, Y0 + .1, G, X1 - .1, Y1 - .1, Z - .15, DK, { w: 0 }); for (const z of [.75, 1.3]) { m.rect('y', Y1 - .1, X0 + .1, z, X1 - .1, z + .1, BD, { w: 2 }); m.rect('x', X1 - .1, Y0 + .1, z, Y1 - .1, z + .1, BD, { w: 2 }); } for (const [x, y] of [[X0, Y1], [C, Y1], [X1, Y1], [X1, Y0], [X1, (Y0 + Y1) / 2]]) m.cyl(x - (x === X1 ? .12 : x === X0 ? -.12 : 0), y - (y === Y1 ? .12 : y === Y0 ? -.12 : 0), .15, G, Z - .15, WD, PO);
      for (const x of row(V0 + .12, V1 - .12, 6)) m.cyl(x, W1 - .14, .085, G, Z - .2, WD, PO); for (const y of row(W0 + .12, W1 - .14, 7).slice(0, -1)) m.cyl(V1 - .14, y, .085, G, Z - .2, WD, PO); for (const z of [1.15]) { m.isoBox(V0, W1 - .18, z, V1, W1 - .1, z + .1, WD, { w: 2, cast: false }); m.isoBox(V1 - .18, W0, z, V1 - .1, W1, z + .1, WD, { w: 2, cast: false }); }
      m.isoBox(V0 + .04, W0 + .04, Z - .22, V1 - .04, W1 - .04, Z - .1, BD, { w: 2 }); m.isoBox(V0, W0, Z - .1, V1, W1, Z, { top: '#a8937e', left: WD, right: WD }); for (const x of row(V0 + .3, V1 - .3, 16)) m.draw('z', Z, [[x, Y1], [x, W1]], 3); for (const y of row(W0 + .3, W1 - .3, 18)) m.draw('z', Z, [[X1, y], [V1, y]], 3);
      // the walls: upright boards between round posts, two beams with plates of black metal
      m.isoBox(X0, Y0, Z, X1, Y1, T, BD); planks(m, 'x', X1, Y0, Y1, Z, T, .17); planks(m, 'y', Y1, X0, X1, Z, T, .17); const MY = (Y0 + Y1) / 2, B2 = 3.32;
      m.rect('y', Y1, C + .25, Z + .1, X1 - .3, B2, '#3a302a', { w: 2 }); m.light('y', Y1, [[C + .3, Z + .14], [X1 - .35, Z + .14], [X1 - .35, B2 - .06], [C + .3, B2 - .06]], .05, { soft: .7 }); m.rect('y', Y1, X0 + .32, Z + .3, C - .25, B2 - .06, '#4b4038', { w: 2 }); for (const x of row(X0 + .32, C - .25, 15)) m.draw('y', Y1, [[x, Z + .3], [x, B2 - .06]], 3); for (const z of row(Z + .3, B2 - .06, 9)) m.draw('y', Y1, [[X0 + .32, z], [C - .25, z]], 3); m.light('y', Y1, [[X0 + .36, Z + .34], [C - .29, Z + .34], [C - .29, B2 - .1], [X0 + .36, B2 - .1]], .2, { soft: .35 });
      for (const [x, y] of [[X0 + .1, Y1], [C, Y1], [X1 - .02, Y1 - .02], [X1, MY], [X1, Y0 + .1]]) m.cyl(x, y, .15, Z, T, WD, PO);
      for (const z of [Z + .04, B2]) { m.isoBox(X0 - .08, Y1, z, X1 + .2, Y1 + .2, z + .19, WD, { w: 2, cast: false }); m.isoBox(X1, Y0 - .08, z, X1 + .2, Y1 + .2, z + .19, WD, { w: 2, cast: false }); for (const x of [X0 + .16, C, X1 + .02]) plate('y', Y1 + .2, x, z + .095, .2); for (const y of [Y0 + .16, MY, Y1 + .02]) plate('x', X1 + .2, y, z + .095, .2); }
      // the rail: three bars, posts with black caps, its corner crossing over
      const bars = (a, b) => { const n = Math.max(1, Math.round(Math.hypot(a[0] - b[0], a[1] - b[1]) / .62)); for (const [h, w] of [[.1, .05], [.24, .05], [.4, .078]]) m.beam([a[0], a[1], Z + h], [b[0], b[1], Z + h], w, WD, { w: 2 }); for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n; m.isoBox(x - .035, y - .035, Z, x + .035, y + .035, Z + (k === 0 || k === n ? .5 : .38), WD, { w: 2, cast: false }); if (k === 0 || k === n) m.isoBox(x - .05, y - .05, Z + .5, x + .05, y + .05, Z + .57, '#33403f', { w: 2, cast: false }); } };
      const S0 = -1.15, S1 = .35, E = W1 + 2; bars([V0 + .06, W1 - .07], [S0 - .12, W1 - .07]); bars([S1 + .12, W1 - .07], [V1 - .07, W1 - .07]); bars([V1 - .07, W1 - .07], [V1 - .07, W0 + .06]); m.beam([V1 - .3, W1 - .07, Z + .4], [V1 + .16, W1 - .07, Z + .44], .078, WD, { w: 2 }); m.beam([V1 - .07, W1 - .3, Z + .4], [V1 - .07, W1 + .16, Z + .44], .078, WD, { w: 2 });
      // the roof and what stands under it: rafters, beams with their heads out, a strut
      const GW = Y1 + .1, YF = Y1 + 1.25, [big, zr] = roof(C, 3.2, Y0 - 1.15, YF, 3.735, 3.5, { wall: { y: GW, mat: '#7f6b5a', z: T - .2 }, crests: [[.07, .13], [.3, .13], [.53, .13], [.74, .13]] });
      planks(m, 'y', GW, C - 1.8, C + 1.8, T, 5, .17); m.isoBox(C - 2.1, GW, T + .02, C + 2.1, GW + .18, T + .24, WD, { w: 2, cast: false }); m.isoBox(C - 1.1, GW, 5.2, C + 1.1, GW + .2, 5.42, WD, { w: 2, cast: false }); m.cyl(C, GW + .08, .13, T + .24, 6.6, WD, PO); for (const x of [C - 1.55, C + 1.55]) m.isoBox(x - .13, GW, T + .3, x + .13, YF - .3, T + .52, DK, { w: 2, cast: false });
      const rf = row(Y0 - 1, YF - .3, 44); for (const y of rf) { const p = big(1, .012, y, .3); m.isoBox(p[0] - .05, y - .035, p[2] - .1, p[0] + .03, y + .035, p[2] - .02, '#4a4a46', { w: 3, cast: false }); }
      const tp = big(1, 1, YF, .62)[2]; m.crest('y', YF - .08, C, big(1, 1, YF, .34)[2] - .2, .17, GD, BL); m.extrude('y', [[C - .3, tp - .06], [C + .3, tp - .06], [C + .36, tp - .5], [C + .16, tp - .5], [C, tp - .78], [C - .16, tp - .5], [C - .36, tp - .5]], YF - .16, YF - .11, BL, { w: 2, cast: false }); m.crest('y', YF - .1, C, tp - .34, .12, GR, BL);
      // three logs, two pairs of crossed boards, the thin rods that hold them
      const A1 = YF - 1, A2 = Y0 - .5; for (const y of [A1 - .5, (A1 + A2) / 2, A2 + .55]) log(C, y, zr - .01, .15, 1.12); for (const y of [A1, A2]) m.longChigi(C, y, zr, 1.55, .95, BL); for (const k of [-1, 1]) m.edge([C + k * .6, A1, zr + .85], [C + k * .25, A1 - .7, zr], 2, null, .05);
      // the stairs and their roof
      m.steps('y', W1, S0, S1, G - .06, 12, (Z - G + .06) / 12, 2, WD); for (const x of [S0 - .08, S1 + .08]) { m.beam([x, W1, Z - .06], [x, E, G + .02], .13, WD, { w: 2 }); for (const h of [.16, .3, .44]) m.beam([x, W1, Z + h], [x, E, G + h], h > .4 ? .08 : .05, WD, { w: 2 }); for (const y of row(W1 + .1, E, 5)) m.isoBox(x - .035, y - .035, Z - (y - W1) / 2 * (Z - G) - .06, x + .035, y + .035, Z - (y - W1) / 2 * (Z - G) + .5, WD, { w: 2, cast: false }); m.isoBox(x - .08, E - .02, 0, x + .08, E + .14, 2.8, WD, { w: 2 }); m.isoBox(x - .08, W1 + .72, G, x + .08, W1 + .88, 2.8, WD, { w: 2 }); m.isoBox(x - .05, Y1, 2.62, x + .05, E + .25, 2.8, WD, { w: 2, cast: false }); m.isoBox(x - .04, W1 - .1, 2.25, x + .04, E, 2.36, WD, { w: 2, cast: false }); }
      m.isoBox(S0 - .3, E, 2.55, S1 + .3, E + .12, 2.72, WD, { w: 2, cast: false }); const SC = (S0 + S1) / 2, [st] = roof(SC, 1.42, Y1 + .02, E + .45, 2.72, 1.12, { q: .62, sag: .34, wall: { y: E + .06, mat: BD, z: 2.72 }, crests: [[.16, .075], [.6, .075]], end: .46 }); m.path([0, .2, .44, .72, 1].map(t => st(1, t, Y1 + .03)), 2);
      // the two small halls on the east, each with its own stairs, logs and crossed boards
      for (const x of [3.25, 4.95]) {
        const y0 = -3.9, y1 = -2.4, w = .62, z = .85, t = 1.95; m.isoBox(x - w - .35, y0 - .3, 0, x + w + .35, y1 + .5, .1, ST, { w: 2 }); m.isoBox(x - w + .05, y0, .1, x + w - .05, y1 - .05, z, DK, { w: 0 }); for (const [a, b] of [[-w - .2, y1 + .22], [0, y1 + .22], [w + .2, y1 + .22], [w + .2, (y0 + y1) / 2], [w + .2, y0]]) m.cyl(x + a, b, .05, .1, z, WD, PO); m.isoBox(x - w - .28, y0 - .2, z, x + w + .28, y1 + .3, z + .08, WD, { w: 2 });
        m.isoBox(x - w, y0, z + .08, x + w, y1, t, BD, { w: 2 }); planks(m, 'x', x + w, y0, y1, z + .08, t, .15); for (const y of [y0 + .05, (y0 + y1) / 2, y1 - .05]) m.rect('x', x + w, y - .06, z + .08, y + .06, t, WD, { w: 2 }); m.rect('y', y1, x - .32, z + .1, x + .32, t - .2, '#3f342d', { w: 2 }); m.light('y', y1, [[x - .28, z + .14], [x + .28, z + .14], [x + .28, t - .25], [x - .28, t - .25]], .15, { soft: .6 }); m.steps('y', y1 + .3, x - .3, x + .3, .1, 5, (z - .02) / 5, .7, WD);
        m.rail([[x - w - .24, y1 + .26, z + .08], [x - .34, y1 + .26, z + .08]], .26, { gap: .25, mid: true }); m.rail([[x + .34, y1 + .26, z + .08], [x + w + .24, y1 + .26, z + .08], [x + w + .24, y0 - .16, z + .08]], .26, { gap: .3, mid: true });
        const [, zt] = roof(x, 1.12, y0 - .5, y1 + .55, t - .16, 1.28, { q: .5, mat: '#a98c72', barge: BD, wall: { y: y1 + .04, mat: BD, z: t - .1 }, end: .34, T: [0, .14, .32, .54, .78, 1] }); log(x, (y0 + y1) / 2, zt, .06, .42); log(x, y0 + .22, zt, .06, .42); log(x, y1 - .22, zt, .06, .42); m.longChigi(x, y1 + .02, zt, .62, .36, BL); m.longChigi(x, y0 - .1, zt, .62, .36, BL);
      }
      // the inner fence on its stone foot, close round the hall
      const inner = (x0, y0, x1, y1, side) => { const X = side === 'y', a = X ? x0 : y0, b = X ? x1 : y1, c = X ? y1 : x1; m.isoBox(x0 - .05, y0 - .05, 0, x1 + .05, y1 + .05, .16, ST, { w: 2 }); m.isoBox(x0, y0, .16, x1, y1, .72, BD, { w: 2 }); for (const h of row(a + .06, b - .06, Math.round((b - a) / .55))) m.rect(side, c, h - .04, .16, h + .04, .72, WD, { w: 3 }); planks(m, side, c, a, b, .16, .52, .13); m.draw(side, c, [[a, .54], [b, .54]], 2); m.isoBox(x0 - .07, y0 - .07, .72, x1 + .07, y1 + .07, .78, WD, { w: 2, cast: false }); };
      inner(-4.95, -6.2, 2.1, -6.08, 'y'); inner(-5.05, -6.2, -4.93, 2.85, 'x'); inner(-4.95, 2.75, -3.1, 2.87, 'y'); inner(.1, 2.75, 2.1, 2.87, 'y'); inner(2, -6.2, 2.12, 2.87, 'x');
      // the gate with two storeys: open below, a rail, doors and a lattice above, a roof with its ridge along the front
      const gate = (y, w, d) => { m.isoBox(C - w - .15, y - d - .15, 0, C + w + .15, y + d + .15, .14, ST, { w: 2 }); };
      gate(2.8, 1.5, .62); for (const x of row(C - 1.4, C + 1.4, 4)) for (const y of [2.26, 2.8, 3.34]) m.cyl(x, y, .08, .14, 1.35, WD, PO); m.rect('y', 2.8, C - .42, .14, C + .42, 1.2, '#5a4a40', { w: 2 }); m.isoBox(C - 1.5, 2.2, 1.2, C + 1.5, 3.42, 1.35, WD, { w: 2 }); m.isoBox(C - 1.75, 2, 1.35, C + 1.75, 3.62, 1.45, WD, { w: 2 }); m.rail([[C - 1.7, 3.57, 1.45], [C + 1.7, 3.57, 1.45], [C + 1.7, 2.05, 1.45]], .28, { gap: .42, mid: true }); m.isoBox(C - 1.4, 2.28, 1.45, C + 1.4, 3.3, 2.25, BD, { w: 2 }); for (const [a, b] of [[-1.3, -.5], [-.4, .4], [.5, 1.3]]) { m.rect('y', 3.3, C + a, 1.52, C + b, 2.05, '#4b4038', { w: 2 }); for (const h of row(C + a, C + b, 7).slice(1, -1)) m.draw('y', 3.3, [[h, 1.52], [h, 2.05]], 3); } planks(m, 'x', C + 1.4, 2.28, 3.3, 1.45, 2.25, .15); m.isoBox(C - 1.46, 2.22, 2.1, C + 1.46, 3.36, 2.25, WD, { w: 2, cast: false });
      m.hipRoof(C - 1.4, 2.28, C + 1.4, 3.3, 2.52, .62, 'x', '#a98c72', { over: .62, hip: .42, sag: .34, curl: .14, gap: 0, eave: .16, wall: BD, rim: EG, cap: .1, horn: .12, horns: BL }); for (const x of row(C - 1.85, C + 1.85, 26)) m.rect('y', 3.86, x - .025, 1.9, x + .025, 1.96, WD);
      // the outer fence: rough stone, boards, an open lattice, a roof of mossy bark with a board on its ridge
      const outer = (x0, y0, x1, y1, side, far) => {
        const X = side === 'y', a = X ? x0 : y0, b = X ? x1 : y1, c = X ? y1 : x1; m.isoBox(x0 - .06, y0 - .06, 0, x1 + .06, y1 + .06, .15, '#a9a598', { w: 2 }); for (let h = a + .2; h < b - .1; h += .22 + .2 * m.rnd()) m.draw(side, c + .06, [[h, .01], [h + .03 * (m.rnd() - .5), .14]], 2); m.isoBox(x0, y0, .15, x1, y1, .92, DK, { w: 2 }); const n = Math.round((b - a) / .72), g = (b - a) / n;
        for (let k = 0; k < n; k++) { const h = a + g * k; m.rect(side, c, h + .06, .4, h + g - .06, .7, far ? '#c9bda8' : '#dfd6c4', { w: 3 }); const s = Math.round((g - .12) / .085); for (let i = 0; i < s; i++) { const u = h + .06 + (g - .12) * (i + .5) / s; m.rect(side, c, u - .02, .4, u + .02, .7, DK); } m.rect(side, c, h - .045, .15, h + .045, .8, BD, { w: 3 }); } m.rect(side, c, a, .31, b, .38, BD, { w: 3 }); m.rect(side, c, a, .71, b, .78, BD, { w: 3 });
        m.hipRoof(x0, y0, x1, y1, 1, .08, X ? 'x' : 'y', MO, { over: .2, ends: .2, hip: 1, sag: .1, gap: 0, eave: .08, rim: EG, cap: .06 }); };
      outer(-5.3, -6.75, 6.1, -6.6, 'y', 1); outer(-5.45, -6.75, -5.3, 5, 'x', 1); outer(-5.45, 4.85, -2.95, 5, 'y'); outer(-.05, 4.85, 6.1, 5, 'y'); outer(5.95, -6.75, 6.1, 5, 'x');
      // the gate where people pray: eight posts, a rope, a roof with its gables to the sides
      gate(4.92, 1.45, .5); for (const x of [C - 1.35, C - .55, C + .55, C + 1.35]) for (const y of [4.55, 5.3]) m.cyl(x, y, .075, .14, 1.45, WD, PO); m.rect('y', 4.7, C - .5, .14, C + .5, 1.3, warm('#a9805e'), { w: 2 }); m.draw('y', 4.7, [[C, .14], [C, 1.3]], 2); for (const y of [4.55, 5.3]) m.isoBox(C - 1.5, y - .06, 1.28, C + 1.5, y + .06, 1.45, WD, { w: 2 }); m.isoBox(C - .55, 5.42, .14, C + .55, 5.62, .42, DK, { w: 2 });
      m.hipRoof(C - 1.45, 4.55, C + 1.45, 5.3, 1.7, .5, 'x', '#a98c72', { over: .48, ends: .35, hip: 0, sag: .34, curl: .1, gap: 0, eave: .15, wall: BD, rim: EG, cap: .11, horn: .1, horns: BL }); m.shimenawa(5.46, C, 1.12, 1, .09, { turns: 2, tassels: [-.4, 0, .4], shide: [-.2, .2] });
      // the low posts with a rope, outside
      const P = [[-5.4, 5.5], [-4.1, 5.5], [.6, 5.5], [1.9, 5.5], [3.2, 5.5], [4.5, 5.5], [6.35, 5.5], [6.35, 4.1], [6.35, 2.7], [6.35, 1.3], [6.35, -.1], [6.35, -1.5], [6.35, -2.9], [6.35, -4.3], [6.35, -5.7]]; P.forEach((p, i) => { m.isoBox(p[0] - .03, p[1] - .03, 0, p[0] + .03, p[1] + .03, .34, '#a08c6a', { w: 2, cast: false }); const q = P[i + 1]; if (q && i !== 1) for (const h of [.3, .16]) m.path([0, .25, .5, .75, 1].map(t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, h - .2 * t * (1 - t)]), 3); });
      m.glow([X0 + .9, Y1 + .3, 2.6], 1.2, .45, { core: false }); m.glow([C, 5.6, 1], 1.3, .7, { core: false }); m.pool(C, 6.1, 1.5, .5); for (const [x, y] of [[-3.7, 5.75], [.75, 5.75], [6.55, 5.7]]) m.stoneLantern(x, y, 0, .95);
      for (const [x, y, H1, r, k] of [[-5.7, -6.7, 4.6, .85, 'cone'], [-4.2, -6.85, 5.6, .95, 'cone'], [1.7, -6.8, 4.8, .85, 'cone'], [3.1, -6.85, 5.4, .9, 'cone'], [4.7, -6.8, 4.4, .8, 'cone'], [-5.75, -3, 2.8, .55], [-5.75, 0, 2.5, .5], [7.2, -6.4, 3.6, .8]]) m.tree(x, y, 0, H1, r, { kind: k, mat: k ? '#7d9a77' : '#829f7e' });
      for (const [x, y, c] of [[C - .3, 6, '#d9c9a6'], [C + .1, 6.05, '#8a5b52'], [C + .6, 6.15, '#3d4048'], [7.05, 1.2, '#33363d'], [2.9, 6.2, '#6f8796'], [3.2, 6.25, '#a7674f']]) m.stand(x, y, 0, .54, c); m.walker([[7.05, 6.4], [6.95, -6.8]], { s: .54, secs: 34, from: .2 }); m.walker([[7.3, -6], [7.3, 6.5], [-5.6, 6.5]], { s: .54, coat: '#5f7a8c', secs: 50, from: .6 }); m.walker([[-5.7, 6.3], [2.5, 6.4], [6.9, 6.3]], { s: .54, coat: '#caa15a', secs: 34, from: .4 }); m.birds(-1, -2, 10, 3);
    },
  },

  /* The Izumo Hinomisaki Lighthouse (1903), 43.65 m, the tallest stone lighthouse in Japan: a round tower of white stone,
     narrower towards the top, two galleries and a glass lantern; at its foot the white keepers' house with a stone door frame
     and shuttered windows, and the steps we sat on. It stands on a headland of brown rock over the sea. */
  hinomisaki: {
    seed: 65,
    build(m) {
      const W = '#f3f1ea', W2 = '#e6e4dc', RK = ['#a88f72', '#97806a', '#b8a081', '#8c7763', '#c0ab8c'], G = 1.35, X = -.9, Y = -1.5;
      m.slab(-5.4, -5.2, 5.4, 5.2, { mat: 'water' }); const land = [[-5.4, -5.2], [3.1, -5.2], [3.9, -3.4], [3.2, -1.5], [3.8, .3], [3.1, 1.9], [1.7, 2.9], [.6, 4], [-1.1, 3.7], [-2.6, 4.4], [-4.2, 3.9], [-5.4, 4.2]];
      const foam = land.map(([x, y], i) => i && i < 11 ? [x + .42 * Math.sign(x - X) * (i < 6 ? 1 : .3), y + (i > 4 ? .45 : .1)] : i ? [x, y + .45] : [x, y]); m.lot(foam.map((p, i) => i === 1 ? [3.5, -5.2] : p), '#e9f0ec', { w: 0 });
      // the headland: two steps of rock with upright cracks, grass and paving on top
      const up = land.map(([x, y], i) => i === 0 ? [x, y] : i === 11 ? [x, y - .35] : i === 1 ? [x - .3, y] : [x - .32 * Math.sign(x - X), y - (y > 1 ? .4 : 0)]);
      for (const [P, a, b] of [[land, 0, .62], [up, .62, G]]) { m.prism(P, a, b, { top: a ? '#b9b58c' : RK[2], left: RK[0] }, { w: 1 }); for (let i = 1; i < 11; i++) { const p = P[i], q = P[i + 1], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(L / .28); for (let k = 0; k < n; k++) { const t = (k + .2 + .6 * m.rnd()) / n, e = (k + 1) / n, at = (t, z) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, z]; if (m.rnd() > .45) m.face([at(k / n, a), at(e, a), at(e, a + (b - a) * (.5 + .5 * m.rnd())), at(k / n, a + (b - a) * (.4 + .5 * m.rnd()))], RK[1 + Math.floor(m.rnd() * 4)], { out: [p[1] - q[1] < 0 ? -(p[1] - q[1]) : 1, 1, 0], bias: .003 }); m.edge(at(t, a), at(t + .03, a + (b - a) * (.4 + .6 * m.rnd())), 2, null, .02); } } }
      m.onto(-5.2, -5, 3, 2.4, G); m.lot([[-3.9, -3.9], [2.3, -3.9], [2.3, 1.7], [-3.9, 1.7]], '#ddd6c6', { z: G, w: 2 }); m.lot([[-1.7, 1.7], [-.1, 1.7], [-.4, 3], [-2, 3.3]], '#ddd6c6', { z: G, w: 0 }); for (const [x, y, r, h] of [[4.4, -2.2, .4, .4], [4.5, 1.4, .34, .3], [2.6, 3.7, .42, .4], [3.2, 3.2, .26, .24], [-3, 4.9, .3, .26], [1.4, 4.6, .3, .26]]) { m.lot(Iso.ring(x, y, r * 1.5, 14, r * 1.2), '#e9f0ec', { w: 0 }); m.rock(x, y, 0, r, h, RK[0]); }
      // the house at its foot: a base course, a cornice, a stone door frame, windows with their shutters open
      const x0 = -3.2, x1 = 1.4, y0 = -2.7, y1 = .1, z = G + .5, t = G + 2; m.isoBox(x0 - .1, y0, G, x1 + .1, y1 + .1, z, W2); m.isoBox(x0, y0, z, x1, y1, t, W); m.isoBox(x0 - .1, y0, t, x1 + .1, y1 + .1, t + .14, W2); m.parapet(x0, y0, x1, y1, t + .14, .2, .12, W, { w: 2 });
      for (const [s, c, a, b] of [['y', y1, x0, x1], ['x', x1, y0, y1]]) for (const k of row(z + .2, t - .2, 6)) for (let h = a + .1 + .2 * m.rnd(); h < b - .3; h += .35 + .5 * m.rnd()) m.draw(s, c, [[h, k], [h + .16, k + .01]], 3);
      const D = X; m.isoBox(D - .52, y1, z, D - .36, y1 + .1, z + 1.12, W2, { w: 2 }); m.isoBox(D + .36, y1, z, D + .52, y1 + .1, z + 1.12, W2, { w: 2 }); m.isoBox(D - .6, y1, z + 1.12, D + .6, y1 + .16, z + 1.26, W2, { w: 2 }); m.rect('y', y1, D - .36, z, D + .36, z + 1.05, '#8d9694', { w: 2 }); m.draw('y', y1, [[D, z], [D, z + 1.05]], 2); m.light('y', y1, [[D - .33, z + .55], [D + .33, z + .55], [D + .33, z + 1], [D - .33, z + 1]], .05);
      for (const x of [-2.5, .7]) { m.windowBand('y', y1, x - .24, z + .28, x + .24, z + .88, { n: 2, wall: W, deep: .05, late: .1 }); for (const k of [-1, 1]) m.face([[x + k * .26, y1 + .02, z + .28], [x + k * .5, y1 + .16, z + .28], [x + k * .5, y1 + .16, z + .88], [x + k * .26, y1 + .02, z + .88]], '#8d8276', { both: true, w: 2 }); m.isoBox(x - .3, y1, z + .92, x + .3, y1 + .08, z + 1, W2, { w: 2, cast: false }); } for (const y of [-2, -.8]) m.windowBand('x', x1, y - .24, z + .28, y + .24, z + .88, { n: 2, wall: W, deep: .05, late: .3 });
      // the steps with their steel rails, and the four of us on them
      m.steps('y', y1 + .1, D - 1, D + 1, G, 4, .125, 1, '#d5d1c6'); for (const x of [D - 1.02, D + 1.02]) m.rail([[x, y1 + 1.4, G], [x, y1 + 1.05, G], [x, y1 + .1, z]], .5, { gap: .55, mid: true, w: 1 });
      for (const [k, c, l] of [[-.6, '#2f3036', '#2f3036'], [-.2, '#39405a', '#9a8bb8'], [.2, '#34343a', '#2f3036'], [.6, '#3a4a60', '#8d8a7c']]) m.sit(D + k, y1 + .62, G + .28, .5, c, { front: true, legs: l }); m.isoBox(D + .3, y1 + .95, G + .13, D + .42, y1 + 1.02, G + .27, '#e0683a', { w: 2, cast: false });
      // the tower: courses of stone, small windows, two galleries, the lantern
      const T0 = t + .1, T1 = 11.3, r = v => 1.12 - .42 * ((v - G) / (T1 - G)); m.loft(X, Y, Iso.ring(0, 0, 1, 36), [[G, r(G)], [T0, r(T0)], [(T0 + T1) / 2, r((T0 + T1) / 2)], [T1, r(T1)]], W, { smooth: true });
      for (const v of row(T0 + .2, T1 - .2, 34)) { const R = r(v) + .004, a0 = -.75 + 1.5 * m.rnd(), n = 2 + Math.floor(m.rnd() * 3); for (let k = 0; k < n; k++) { const a = a0 + k * .75 + .3 * m.rnd(); if (a > 2.25) continue; m.path([0, .08, .16].map(d => [X + R * Math.cos(a + d), Y + R * Math.sin(a + d), v]), 3); } }
      for (const [v, a] of [[4.6, 1.15], [6.6, 1.15], [8.6, 1.15], [5.6, .35], [7.6, .35], [9.7, .35]]) { const R = r(v) + .006, A = [X + R * Math.cos(a - .12), Y + R * Math.sin(a - .12)], B = [X + R * Math.cos(a + .12), Y + R * Math.sin(a + .12)], P = [[...A, v], [...B, v], [...B, v + .34], [...A, v + .34]]; m.face(P, '#6d7a80', { both: true, w: 2, bias: .03 }); m.lightOn(P.map(p => [p[0] + .02, p[1] + .02, p[2]]), .1); }
      const c36 = q => Iso.ring(X, Y, q, 36); m.loft(X, Y, Iso.ring(0, 0, 1, 36), [[T1, .7], [T1 + .2, .92]], W2, { smooth: true }); m.cyl(X, Y, .96, T1 + .2, T1 + .3, W2, { n: 36 }); const ringRail = (q, z0, h) => { for (const k of [h, h * .5]) m.path(c36(q).map(p => [...p, z0 + k]), 2, true); c36(q).forEach((p, i) => { if (i % 3 === 0) m.edge([...p, z0], [...p, z0 + h], 2, null, .01); }); }; ringRail(.92, T1 + .3, .36);
      m.cyl(X, Y, .56, T1 + .3, T1 + .8, W, { n: 32 }); m.cyl(X, Y, .7, T1 + .8, T1 + .87, W2, { n: 32, w: 2 }); ringRail(.68, T1 + .87, .28); m.cyl(X, Y, .47, T1 + .87, T1 + 1.62, warm('#c9dadb'), { n: 24 }); m.cyl(X, Y, .26, T1 + .95, T1 + 1.55, '#e9efe9', { n: 16, w: 2, cast: false }); c36(.475).forEach((p, i) => { if (i % 4 === 0) m.edge([...p, T1 + .87], [...p, T1 + 1.62], 2, null, .01); }); m.path(c36(.475).map(p => [...p, T1 + 1.25]), 2, true);
      m.loft(X, Y, Iso.ring(0, 0, .55, 32), [[T1 + 1.62, 1], [T1 + 1.7, 1], [T1 + 1.95, .62], [T1 + 2.08, .2]], '#d9d8d1', { smooth: true, rings: [1] }); m.ball(X, Y, T1 + 2.16, .09, 'white'); m.beam([X, Y, T1 + 2.2], [X, Y, T1 + 2.6], .03, 'iron'); m.lighthouse(X, Y, T1 + 1.25, 3); m.glow([D, 1.7, G], 1.6, .4, { core: false, ry: .95 });
      // the wall round it, pines bent by the wind, a boat
      m.isoBox(-3.95, -3.95, G, 2.4, -3.8, G + .4, W2, { w: 2 }); m.isoBox(2.28, -3.8, G, 2.42, 1.7, G + .4, W2, { w: 2 }); m.isoBox(-3.95, 1.6, G, -2.3, 1.74, G + .4, W2, { w: 2 }); m.isoBox(.4, 1.6, G, 2.42, 1.74, G + .4, W2, { w: 2 });
      for (const [x, y, h, q] of [[-4.6, -4.5, 2.6, .75], [-4.7, -2.7, 2.2, .7], [-4.7, -.6, 1.9, .65], [-3.2, -4.7, 2.3, .7], [-4.6, 1.2, 1.7, .55]]) cloudPine(m, x, y, G, h * 1.1, { lean: x < -4 ? 1 : -1, mat: '#7f9a6c' }); for (const [x, y] of [[-3.4, 2.6], [-4.4, 2.8], [1.4, 2.1], [2.8, -.4], [2.9, -3.3]]) m.bush(x, y, G + .18, .36, .24, { mat: '#9aa86f' });
      m.ripples(3.6, -4.9, 5.2, 5, 0, 12); m.ripples(-5, 4.4, 5.2, 5.1, 0, 8); m.ripples(2.4, 3.6, 5.2, 5.1, 0, 5); m.vehicle('boat', [[4.75, 4.6], [4.75, -4.6]], { s: .55, secs: 40, mat: '#c9574a' });
      m.walker([[-1.6, 3.1, G], [-1.6, 1.9, G], [1.8, 1.2, G], [1.8, -2.6, G]], { s: .5, coat: '#5f7a8c', secs: 28 }); m.walker([[-3.4, .9, G], [-2.2, 1.3, G], [.2, 1.35, G]], { s: .5, coat: '#caa15a', secs: 20, from: .5 }); m.birds(0, 0, 9, 3); m.birds(2.5, 1, 5.5, 3, { secs: 34 });
    },
  },

  /* Hinomisaki Shrine (the halls of 1644, built on the order of the shogun Tokugawa Iemitsu): all in vermilion under thick
     brown bark. In front the lower shrine, its hall of worship with a veranda, a porch with a curved gable and a thick straw
     rope; behind it the main hall with its crossed boards; up the stone steps on the right the smaller upper shrine. */
  hinomisakijinja: {
    seed: 66,
    build(m) {
      const V = '#d2603f', VD = '#b04c33', PL = '#f5efe3', GN = '#4d6660', RF = '#94765f', RM = '#51433a', ST = '#cbc6ba', C = -1.7, X0 = -4.6, X1 = 1.2, Y0 = -3.2, Y1 = -.7, Z = .62, T = 2.55;
      m.slab(-5.9, -5.9, 5.9, 5.1, { mat: 'grass' }); m.lot([-5.9, -3.8, 5.9, 5.1], '#ddd6c7', { w: 2 }); m.lot([C - .75, 1.5, C + .75, 5.1], 'paving', { w: 2 }); m.grid(C - .75, 1.5, C + .75, 5.1, 0, .5); m.lot([C + .75, 3.2, 3.2, 4.1], 'paving', { w: 2 }); m.lot([3.2, 1, 4.5, 4.1], 'paving', { w: 2 }); m.grid(3.2, 1, 4.5, 4.1, 0, .5);
      for (let k = 0; k < 110; k++) { const x = -5.7 + 11.4 * m.rnd(), y = .3 + 4.6 * m.rnd(); if (Math.abs(x - C) > .9) m.draw('z', 0, [[x, y], [x + .05, y]], 3); }
      // a red rail, and a red hall: posts, white walls, dark lattice
      const rail = (s, c, a, b, z, h = .36) => { const B = (p, q, u, v, t = .035) => s === 'y' ? m.isoBox(p, c - t, u, q, c + t, v, V, { w: 2, cast: false }) : m.isoBox(c - t, p, u, c + t, q, v, V, { w: 2, cast: false }); for (const h1 of row(a, b, Math.max(2, Math.round(Math.abs(b - a) / .75) + 1))) B(h1 - .04, h1 + .04, z, z + h); B(a, b, z + h * .42, z + h * .56, .025); B(a - .06, b + .06, z + h, z + h + .06); };
      const bay = (s, c, a, b, z, t, n, open = []) => { const g = (b - a) / n; for (let k = 0; k < n; k++) { const p = a + g * k + .1, q = a + g * (k + 1) - .1; if (open.includes(k)) { m.rect(s, c, p, z, q, t - .5, warm('#5b3a30'), { w: 2 }); m.light(s, c, [[p, z + .03], [q, z + .03], [q, t - .55], [p, t - .55]], .05, { soft: .7 }); } else if (s === 'y' || k) { m.rect(s, c, p, z + .22, q, t - .62, GN, { w: 2 }); for (const h of row(p, q, 7).slice(1, -1)) m.draw(s, c, [[h, z + .22], [h, t - .62]], 3); for (const v of row(z + .22, t - .62, 7).slice(1, -1)) m.draw(s, c, [[p, v], [q, v]], 3); m.light(s, c, [[p, z + .25], [q, z + .25], [q, t - .65], [p, t - .65]], .2, { soft: .45 }); } } for (const h of row(a + .06, b - .06, n + 1)) m.rect(s, c, h - .065, z, h + .065, t, V, { w: 2 }); for (const v of [z, t - .5, t - .16]) m.rect(s, c, a, v, b, v + .13, V, { w: 2 }); };
      // the main hall behind, higher, with crossed boards
      m.isoBox(-3.2, -5.4, 0, -.2, -3.9, 3.5, { top: V, left: PL, right: PL }); bay('x', -.2, -5.4, -3.9, 1.6, 3.5, 2); m.hipRoof(-3.2, -5.4, -.2, -3.9, 3.5, 1.5, 'x', RF, { over: .75, hip: .45, sag: .36, curl: .25, gap: .4, wall: V, rim: RM, cap: .14, eave: .16, set: .2 }); m.chigi('x', -4.65, -2.8, -.75, 5.2, .75, RM, { level: true });
      // the hall of worship: a dark space under the floor, the veranda round it
      m.isoBox(X0, Y0, 0, X1, Y1 + .3, Z - .12, '#7a6a5c', { w: 2 }); for (const x of row(X0 - .45, X1 + .42, 9)) if (Math.abs(x - C) > .95) m.isoBox(x - .06, Y1 + .52, 0, x + .06, Y1 + .64, Z - .12, V, { w: 2 }); for (const y of row(Y0 - .2, Y1 + .4, 4)) m.isoBox(X1 + .38, y - .06, 0, X1 + .5, y + .06, Z - .12, V, { w: 2 }); m.isoBox(X0 - .55, Y0 - .5, Z - .12, X1 + .55, Y1 + .7, Z, VD);
      m.isoBox(X0, Y0, Z, X1, Y1, T, { top: V, left: PL, right: PL }); bay('y', Y1, X0, X1, Z, T, 7, [3]); bay('x', X1, Y0, Y1, Z, T, 3); m.isoBox(X0 - .3, Y0 - .3, T - .3, X1 + .3, Y1 + .3, T - .14, V, { w: 2 });
      rail('y', Y1 + .64, X0 - .5, C - .95, Z); rail('y', Y1 + .64, C + .95, X1 + .5, Z); rail('x', X1 + .5, Y0 - .4, Y1 + .64, Z);
      m.hipRoof(X0, Y0, X1, Y1, T + .06, 2.05, 'x', RF, { over: 1, hip: .5, sag: .4, curl: .32, gap: .4, wall: V, rim: RM, cap: .2, eave: .2, set: .26 });
      // the porch, the steps, the rope
      const PF = 1.55; m.steps('y', Y1 + .7, C - .85, C + .85, 0, 4, Z / 4, .75, V); for (const x of [C - 1.2, C + 1.2]) { m.isoBox(x - .17, PF - .42, 0, x + .17, PF - .08, .12, ST, { w: 2 }); m.isoBox(x - .11, PF - .36, .12, x + .11, PF - .14, T - .2, V); m.isoBox(x - .08, Y1, T - .5, x + .08, PF - .14, T - .32, V, { w: 2 }); }
      m.isoBox(C - 1.45, PF - .38, T - .42, C + 1.45, PF - .12, T - .18, V, { w: 2 }); m.karahafu(Y1 + .55, PF + .3, C, 3.5, T - .1, .72, RF, { rim: RM, wall: V, t: .17, gap: .4, set: .25 }); m.isoBox(C - .22, PF + .06, T + .04, C + .22, PF + .14, T + .3, '#e0b34c', { w: 2, cast: false });
      m.shimenawa(PF + .02, C, T - .78, 2.15, .27, { turns: 2, lean: -.3, sag: .08, tassels: [-.45, 0, .45], shide: [-.22, .24], pole: T - .5 }); m.glow([C, PF - .3, T - .8], 1.5, .6, { core: false }); m.pool(C, 2.3, 1.7, .5); m.isoBox(C - .5, PF + .25, 0, C + .5, PF + .55, .36, '#a98463', { w: 2 });
      // the upper shrine on its terrace of rough stone
      const P = 1.5, A0 = 2.95, A1 = 4.95, B0 = -4.2, B1 = -2.7, z = P + .35, t = P + 1.75; m.isoBox(2.1, -5.6, 0, 5.8, -1.1, P, { top: '#ddd6c7', left: ST, right: ST }); ashlar(m, [[2.1, -1.1, 0], [3.25, -1.1, 0], [3.25, -1.1, P], [2.1, -1.1, P]], 5, ['#c3bcae', '#b3ab9b', '#d0c9bb', '#a9a294']); ashlar(m, [[4.45, -1.1, 0], [5.8, -1.1, 0], [5.8, -1.1, P], [4.45, -1.1, P]], 5, ['#c3bcae', '#b3ab9b', '#d0c9bb', '#a9a294']); ashlar(m, [[5.8, -1.1, 0], [5.8, -5.6, 0], [5.8, -5.6, P], [5.8, -1.1, P]], 5, ['#c3bcae', '#b3ab9b', '#d0c9bb', '#a9a294']); m.onto(2.1, -5.6, 5.8, -1.1, P);
      m.steps('y', -1.1, 3.25, 4.45, 0, 9, P / 9, 2.1, ST); m.rail([[3.28, 1, .17], [3.28, -1.1, P]], .4, { gap: .5 }); m.rail([[4.42, 1, .17], [4.42, -1.1, P]], .4, { gap: .5 }); m.isoBox(A0 - .25, B0 - .2, P, A1 + .25, B1 + .35, z, VD, { w: 2 }); m.isoBox(A0, B0, z, A1, B1, t, { top: V, left: PL, right: PL }); bay('y', B1, A0, A1, z, t, 3, [1]); bay('x', A1, B0, B1, z, t, 2); rail('x', A1 + .22, B0 - .1, B1 + .3, z, .28);
      m.hipRoof(A0, B0, A1, B1, t, 1.35, 'x', RF, { over: .62, hip: .5, sag: .38, curl: .2, gap: .4, wall: V, rim: RM, cap: .14, eave: .15, set: .18 }); m.karahafu(B1 + .3, B1 + 1.1, (A0 + A1) / 2, 1.5, t - .08, .34, RF, { rim: RM, wall: V, t: .11, gap: .4, set: .15 }); for (const x of [-.5, .5]) m.isoBox((A0 + A1) / 2 + x - .05, B1 + .82, P, (A0 + A1) / 2 + x + .05, B1 + .92, t - .1, V, { w: 2 }); m.glow([3.95, B1 + .6, z + .6], 1, .5, { core: false });
      // stone lanterns, the old pines and the poles that hold them up, the woods of the hill
      m.stoneLantern(C - 2.1, 2.7, 0, 1.75); m.stoneLantern(C + 2.1, 2.5, 0, 1.75); m.stoneLantern(2.75, 1.7, 0, 1.4); const G = '#6f9069'; for (const [x, y, h, r] of [[-5.5, -5.5, 4, .85], [-4.3, -5.6, 5, .95], [1.3, -5.5, 4.6, .9], [2.6, -5.5, 3.4, .8]]) m.tree(x, y, 0, h, r, { mat: G }); m.tree(5.5, -5.3, P, 3, .75, { mat: G }); cloudPine(m, -5.1, 2, 0, 3.1); cloudPine(m, 5, 3.6, 0, 2.9, { lean: -1 }); m.beam([4.1, 4, 0], [4.55, 3.75, 1.5], .07, 'wood');
      m.stand(C - .35, 2.45, 0, .56, '#33405a'); m.stand(C + .15, 2.5, 0, .54, '#d9c9a6'); m.stand(C + .5, 2.65, 0, .54, '#33363d'); m.stand(C - .75, 2.7, 0, .52, '#2f3036', { legs: '#9a8bb8' });
      m.walker([[C, 5], [C + .2, 3.6], [3.8, 3.7], [3.8, 1.2]], { s: .56, secs: 28 }); m.walker([[3.85, .9], [3.85, -1.1, P], [3.85, -1.9, P]], { s: .56, coat: '#5f7a8c', secs: 16, from: .4 }); m.walker([[-5.4, 4], [-2.6, 4.2], [4.8, 4.5]], { s: .56, coat: '#caa15a', secs: 28, from: .3 }); m.birds(-1, -1, 8.4, 3);
    },
  },

  /* Inasa Beach. Left, Benten-jima, the sacred rock at the edge of the sea: one mass of brown and rust-coloured stone with pale
     veins, a ledge under its overhanging left shoulder, a steep right side and a back that runs down into the water; on a shelf
     in its top a torii and a small shrine under a dome of bushes and a pine. By day the beach is quiet: a few people pray at
     the rock or take a little sand for the shrine of Izumo. The rite that welcomes the gods (kamimukae, the tenth day of the
     tenth lunar month) is held after dark, so it is there only at night: four fires at the water, a square of tall poles and
     straw rope, in it an altar with two sacred branches for the gods to rest in, the priests in white who look at the sea, and
     straw mats, the way of the gods, on which nobody steps. Everyone else stands behind. */
  inasa: {
    seed: 60,
    build(m) {
      const SAND = '#e3d3b0', WET = '#cbb893', X = -5, Y = .7, UP = 1.32, T = 3.05 * UP, WD = warm('#8d7a64'), ST = warm('#ddd6c6'), W = warm('#f5f1e6'), POLE = warm('#b49768'), GREEN = '#7f9a5f';
      m.slab(-6.2, -5.5, 4.8, 4.2, { mat: SAND });
      // the sea behind: wet sand, foam, water, and the light of the fires on it
      const shore = (d, a = 0) => Array.from({ length: 23 }, (_, i) => { const x = -6.2 + 11 * i / 22; return [x, -2.95 - d + .13 * Math.sin(x * 1.5 + a) + .07 * Math.sin(x * 3.7 + a * 2) + .035 * x]; }), sea = (d, a, c, w) => { const S = shore(d, a); m.lot([[-6.2, -5.5], [4.8, -5.5], ...S.reverse()], c, { w: 0 }); if (w) m.path(S.map(p => [...p, 0]), w); };
      sea(-.4, 0, WET, 3); sea(0, .5, '#f1f3ec', 2); sea(.2, 1, 'water', 2); sea(.62, 2.1, '#f1f3ec', 3); sea(.72, 2.3, 'water', 3); sea(1.35, 3, { t: '#95b8c1', l: '#8FB0B8', r: '#7A9AA3', nt: '#263c50', nl: '#233749', nr: '#1B2B3A' }, 0);
      m.ripples(1.4, -5.3, 4.6, -3.7, 0, 18);
      for (let k = 0; k < 80; k++) { const x = -6 + 10.6 * m.rnd(), y = -2.3 + 6.1 * m.rnd(); m.draw('z', 0, [[x, y], [x + .06, y]], 3); }

      /* Stone. A crag is rings between four outlines, each a table of [height, place]: l and r its sides, f its front, b its back.
         Its corners are pushed about, so no ring is level; the triangles between them are put together to blocks, each in one
         kind of stone, with a crack where two blocks meet. tone(h, z, side): h along the front from 0 to 1, side 1 where it looks right */
      const lin = (P, z) => { let i = 0; while (i < P.length - 2 && z > P[i + 1][0]) i++; const [a, b] = [P[i], P[i + 1]], t = Math.max(0, Math.min(1, (z - a[0]) / (b[0] - a[0]))); return a[1] + (b[1] - a[1]) * t; };
      const stone = {}, lit = c => stone[c] || (stone[c] = { ...warm(c, .3), nr: '#3b3436' });
      const PALE = ['#dcc8a0', '#d3bd92', '#e2d1ae'], pick = (...L) => L[Math.floor(m.rnd() * L.length)], crag = (o, zs, tone, n = 36, rough = 1) => {
        const at = i => { const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = .46; return [Math.sign(c) * Math.abs(c) ** e, Math.sign(s) * Math.abs(s) ** e]; }, K = zs.length, wave = [m.rnd() * 6, m.rnd() * 6];
        const blocks = zs.map((_, k) => { let id = 0, left = 0; const L = []; for (let i = 0; i < n; i++) { if (!left--) { id++; left = Math.floor(m.rnd() * 4); } L.push(id); } return L; }), bed = zs.map((_, k) => o.beds ? o.beds.findIndex(b => k < b) : k), out = {};
        const block = (k, i) => { const b = bed[k], first = bed.indexOf(b); return b + '.' + blocks[first][i]; }, push = id => out[id] || (out[id] = (m.rnd() - .45) * .2 * rough);
        const V = zs.map((z, k) => Array.from({ length: n }, (_, i) => {
          const [h, d] = at(i), end = k === K - 1 || k === 0, gap = Math.min(1, 3.4 * Math.min(z - (zs[k - 1] ?? -1), (zs[k + 1] ?? 9) - z)), j = end ? .06 : .13 * gap, zz = UP * (end ? z : z + (o.tilt || 0) * h * (z > .3 ? 1 : 0) + rough * (.09 * Math.sin(i * .9 + wave[0] + z * 1.4) + (m.rnd() - .5) * .1 * gap)), l = lin(o.l, z), r = lin(o.r, z), f = lin(o.f, z), b = lin(o.b, z);
          const q = (m.rnd() - .5) * 2 * j * rough + (end ? 0 : push(block(k, i))), mid = (h + 1) / 2; return [X + l + (r - l) * mid + h * q, Y + b + (f - b) * (d + 1) / 2 + d * q, zz];
        }));
        const sides = new Map(), key = (p, q) => { const a = p.join(), b = q.join(); return a < b ? a + '|' + b : b + '|' + a; }, tones = {};
        for (let k = 0; k + 1 < K; k++) for (let i = 0; i < n; i++) {
          const j = (i + 1) % n, [a, b, c, d] = [V[k][i], V[k][j], V[k + 1][j], V[k + 1][i]], id = block(k, i), [h] = at(i + .5), [, s] = at(i + .5), look = s > 0 ? Math.max(0, h) ** 6 * (1 - s) : 1, kin = tones[id] || (tones[id] = tone((h + 1) / 2, (zs[k] + zs[k + 1]) / 2, look)), col = kin.main || (kin.main = pick(...kin)), u = (h + 1) / 2, vein = o.vein && o.vein.some(([a, b, z0, z1, g]) => u > a && u < b && Math.abs((zs[k] + zs[k + 1]) / 2 - z0 - (z1 - z0) * (u - a) / (b - a)) < g);
          for (const tri of m.rnd() > .5 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]]) {
            const f = m.face(tri, lit(vein && look < .5 && m.rnd() > .3 ? pick(...PALE) : m.rnd() > .8 ? pick(...kin) : col), {}); tri.forEach((p, t) => { const q = tri[(t + 1) % 3], e = key(p, q); if (!sides.has(e)) sides.set(e, { p, q, f: [] }); sides.get(e).f.push([!!f, id]); });
            // thin cracks across a face
            if (f && m.rnd() > .5) { const [p, q, r] = tri, u = .15 + m.rnd() * .6, v = u + (m.rnd() - .3) * .3, on = (g, h, t) => g.map((x, w) => x + (h[w] - x) * Math.max(.05, Math.min(.95, t))); m.edge(on(p, r, u), on(q, r, v), 3, null, .01); }
          }
        }
        for (const { p, q, f } of sides.values()) { const seen = f.filter(e => e[0]); if (!seen.length) continue; if (seen.length < 2) m.edge(p, q, 1, null, 1e-3); else if (f[0][1] !== f[1][1] && m.rnd() > .16) m.edge(p, q, 2, null, .004); }
        for (let k = 0; k + 1 < K; k++) m.casts.push([V[k].map(p => [p[0], p[1]]), zs[k] * UP, zs[k + 1] * UP]);
        m.patch('z', zs[K - 1] * UP, V[K - 1].map(p => [p[0], p[1]]), o.top || '#b3a682', { w: 1 });
      };
      const RUST = ['#a9653c', '#9d5f3b', '#b27145'], DARK = ['#7c5440', '#70503f', '#8a5e44'], OCH = ['#bd9060', '#b48650', '#a87a4c'], GREY = ['#9c8a74', '#92806b', '#a49178'], DIM = ['#8a7763', '#7f6c5b', '#93806a'], of = (...L) => pick(...L).slice();
      // rust and dark stains over a line that goes down from the notch to the right, ochre and rust under it, pale veins along it
      const tone = (h, z, side) => { if (side > .5) return z < .5 ? of(OCH, GREY) : of(GREY, DIM, DIM, DARK); if (z > 1.9 - 1.2 * Math.max(0, h - .14)) return h < .6 ? of(RUST, RUST, DARK, DARK) : of(GREY, OCH, DARK); return of(OCH, RUST, RUST, DARK); };
      crag({ l: [[0, -.1], [.75, -.2], [1.3, -.1], [1.7, 0], [1.86, .14], [1.98, 1.02], [2.2, .86], [2.5, .72], [2.8, .82], [3.05, 1.06]], r: [[0, 4.32], [.6, 4.2], [1.5, 4.12], [3.05, 4.02]], f: [[0, .1], [.6, .06], [1.7, -.02], [1.86, -.08], [1.98, -.62], [2.5, -.4], [3.05, -.52]], b: [[0, -4.7], [1, -4.35], [2, -3.65], [3.05, -2.5]], beds: [2, 3, 5, 6, 7, 9, 10, 13], tilt: -.06, vein: [[.18, .62, 1.95, 1.2, .2], [.5, .98, 1.5, .75, .34], [.3, .5, 2.35, 2.2, .12], [.05, .3, .5, .35, .14]] },
        [0, .3, .62, .95, 1.28, 1.6, 1.84, 1.98, 2.18, 2.42, 2.66, 2.88, 3.05], tone, 46);
      // its two shoulders beside the shelf, the low rocks at its foot
      crag({ l: [[3, 1.04], [3.3, 1.2], [3.6, 1.55]], r: [[3, 2.34], [3.6, 2.1]], f: [[3, -.54], [3.6, -.85]], b: [[3, -2.45], [3.6, -2]] }, [3.05, 3.32, 3.6], () => of(RUST, DARK), 22, .7);
      crag({ l: [[3, 3.46], [3.6, 3.86]], r: [[3, 4.04], [3.6, 3.94]], f: [[3, -1.2], [3.5, -1.85]], b: [[3, -2.5], [3.5, -2.1]] }, [3.05, 3.24, 3.46], () => of(GREY, GREY, OCH), 13, .5);
      crag({ l: [[0, -1.1], [.36, -.8]], r: [[0, .4], [.36, .4]], f: [[0, -.35], [.36, -.55]], b: [[0, -1.7], [.36, -1.4]] }, [0, .2, .36], () => of(RUST, OCH, DARK), 20, .55);
      crag({ l: [[0, 1.55], [.16, 1.65]], r: [[0, 2.75], [.16, 2.65]], f: [[0, .72], [.16, .66]], b: [[0, .34], [.16, .38]] }, [0, .16], () => of(OCH, ['#d3bd92']), 14, .4);
      // on the shelf: the shrine, its door with bars; the torii before it; the dome of bushes, a pine, bare twigs
      const at = (h, d, z) => [X + h, Y + d, T + z], [sx, sy] = at(2.86, -2.2, 0), SH = .9;
      m.isoBox(sx - .5, sy - .08, T, sx + .5, sy + .9, T + .16, '#a89a80', { w: 2 }); m.isoBox(sx - .36, sy, T + .16, sx + .36, sy + .62, T + SH, WD, { w: 2 }); m.rect('y', sy + .62, sx - .22, T + .22, sx + .22, T + SH - .12, warm('#6b5846'), { w: 2 }); for (const h of [-.11, 0, .11]) m.draw('y', sy + .62, [[sx + h, T + .22], [sx + h, T + SH - .12]], 2);
      m.gable(sx - .36, sy, sx + .36, sy + .62, T + SH, .38, 'y', '#8b9a8c', { over: .2, wall: WD, w: 2 });
      m.torii('y', Y - .84, X + 2.72, 1.14, 1.5, .075, ST, { z: T, foot: ST, up: .015 }); for (const h of [-.24, .24]) m.shide(X + 2.72 + h, Y - .76, T + .92, .17, 'y', W);
      for (const [h, d, z, a, b, c] of [[1.7, -1.9, .9, .7, .5], [2.35, -2.5, .95, .6, .5, '#76945a'], [1.25, -1.4, .74, .44, .34, '#8ba364'], [1.8, -1.2, .66, .42, .28, '#93a968'], [3.2, -2.9, .62, .5, .42, '#76945a'], [3.84, -2.1, .56, .3, .26, '#8ba364'], [3.5, -.44, -.3, .24, .17, '#8ba364']]) m.bush(...at(h, d, z), a, b, { mat: c || GREEN });
      cloudPine(m, X + 2.2, Y - 3, T + .5, 1.75, { mat: '#5f8057', lean: -1 });
      for (const [h, d, n] of [[.98, -1.5, -1], [3.86, -1.7, 1]]) for (let k = 0; k < 4; k++) { const p = at(h, d - k * .12, n < 0 ? .62 : .42), q = [p[0] + n * (.14 + k * .05), p[1], p[2] + .3 + m.rnd() * .16]; m.path([p, q, [q[0] + n * .12, q[1], q[2] + .1]], 2); m.path([q, [q[0] - n * .03, q[1], q[2] + .16]], 3); }
      // what grows in its cracks, a few yellow flowers low on the right
      for (const [h, d, z, a, f] of [[2.5, -.42, -.7, .15], [3.45, .02, -2.1, .17], [1.5, .1, -2.35, .12], [4.2, -.5, -2.9, .24, 1], [4.24, -.95, -2.4, .18, 1]]) { m.bush(...at(h, d, z), a, a * .72, { mat: '#8f9f5c', leaf: .06 }); if (f) for (let k = 0; k < 6; k++) m.ball(X + h + .1, Y + d + .2 - k * .07, T + z + .05 + m.rnd() * a, .028, '#e6c24a', { w: 0 }); }

      // a small roofed box for coins before the rock, tide marks
      m.isoBox(X + 3.2, Y + .42, 0, X + 3.7, Y + .72, .34, WD, { w: 2 }); m.gable(X + 3.2, Y + .42, X + 3.7, Y + .72, .34, .16, 'x', '#a89a86', { over: .07, wall: WD, w: 2 });
      for (const [d, a, b] of [[-.8, .3, 4.6], [-1.15, 1.9, 4.6]]) m.path(Array.from({ length: 25 }, (_, i) => { const x = a + (b - a) * i / 24; return [x, -2.95 - d + .13 * Math.sin(x * 1.5 + d) + .09 * Math.sin(x * 3.1 + d * 4), 0]; }), 3);
      const coats = ['#3d4048', '#5f7a8c', '#d9c9a6', '#8a5b52', '#4f5b66', '#b8a88f', '#6b5d78', '#2f3a4a', '#a7674f', '#c9ced2'];

      // by day: people who pray to the rock, footprints, someone who takes sand for the shrine, walks along the water
      m.only('day', d => {
        for (const [x, y, c] of [[X + 3.15, Y + 1.3, 1], [X + 3.62, Y + 1.36, 2], [X + 1.5, Y + 1.7, 3], [X + 1.9, Y + 1.85, 0]]) d.stand(x, y, 0, .62, coats[c]);
        for (const P of [[[4.4, 3.7], [2.4, 2.9], [.4, 2.5], [-1.4, 1.9]], [[-1.1, 1.6], [.6, .9], [1.7, -.2], [2.1, -1]]]) for (let k = 0; k + 1 < P.length; k++) { const [a, b] = [P[k], P[k + 1]], n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / .2), u = [(b[0] - a[0]) / n, (b[1] - a[1]) / n]; for (let i = 0; i < n; i++) { const s = i % 2 ? .18 : -.18, x = a[0] + u[0] * i - u[1] * s * 2, y = a[1] + u[1] * i + u[0] * s * 2; d.draw('z', 0, [[x, y], [x + u[0] * .3, y + u[1] * .3]], 2); } }
        d.sit(1.9, -1.35, .16, .5, '#d9c9a6'); d.isoBox(1.95, -1.75, 0, 2.1, -1.6, .1, '#e7dcc6', { w: 2 }); d.stand(2.75, -1.15, 0, .62, '#6b5d78');
        d.walker([[4.4, 3.4], [3.3, 1.6], [2.9, -.9], [.4, -1.6]], { s: .64, coat: '#8a5b52', secs: 30 }); d.walker([[-5.4, 3.3], [-3.4, 2.6], [-1.9, 2.1], [.8, 2.6], [4.2, 2.4]], { s: .62, coat: '#5f7a8c', secs: 34, from: .3 }); d.birds(1.5, -3, 6.4, 4);
      });

      // after dark, the rite. The way of the gods: straw mats from the altar to the road to the shrine; nobody stands on them
      m.only('night', n => {
        const AX = 2.2, A = [.35, -1.05], B = [4.05, 2.15]; n.lot([A[0], A[1], B[0], B[1]], { ...warm('#ecdfc2'), nt: '#5b5148' }, { w: 0 }); n.lot([AX - .24, -.05, AX + .24, 4.2], { ...warm('#d9c58c'), nt: '#86714f' }, { w: 2 }); for (let y = .4; y < 4.2; y += .46) n.path([[AX - .24, y, 0], [AX + .24, y, 0]], 3);
        // four fires between the altar and the sea, their light on the wet sand
        for (const [x, y, s] of [[.3, -2.5, .84], [1.45, -2.45, .92], [3, -2.4, .92], [4.15, -2.4, .84]]) n.fire(x, y, 0, s); n.pool(AX, -1, 3.6, .34);
        // the altar: a low stand of wood, on it two branches of sakaki with strips of white paper
        n.isoBox(AX - .8, -.45, .32, AX + .8, -.15, .4, POLE, { w: 2 }); for (const x of row(AX - .74, AX + .74, 11)) n.beam([x, -.17, 0], [x, -.17, .32], .04, POLE, { w: 2 });
        for (const s of [-1, 1]) { const x = AX + s * .52, y = -.3; n.beam([x, y, .4], [x, y, 1], .05, '#7d6251', { w: 2 }); for (const [e, z, a, b] of [[-.1, .78, .17, .17], [.12, .88, .17, .19], [-.04, 1.1, .16, .18], [.02, 1.32, .09, .13]]) n.bush(x + e, y - e * .5, z, a, b, { mat: { ...warm('#6f9a62', .3), nt: '#8a9a5c', nl: '#7d8d55', nr: '#566444' }, leaf: .075, plain: true }); for (const [a, z, w] of [[-.16, .92, .25], [.13, 1.12, .25]]) n.shide(x + a, y + .3, z, w, 'y', W); }
        // four tall poles and the straw rope with its white paper
        const Q = [[A[0], A[1]], [B[0], A[1]], [B[0], B[1]], [A[0], B[1]]];
        Q.forEach(([x, y], i) => { n.beam([x, y, 0], [x, y, 1.95], .08, POLE, { w: 2 }); const [u, v] = Q[(i + 1) % 4], R = Array.from({ length: 13 }, (_, k) => { const t = k / 12; return [x + (u - x) * t, y + (v - y) * t, 1.86 - .2 * Math.sin(Math.PI * t)]; }); n.path(R, 1); for (const k of [2, 5, 7, 10]) { const [e, g, z] = R[k]; if (i % 2) n.shide(g, e, z, .28, 'x', W); else n.shide(e, g, z, .28, 'y', W); } });
        // the priests; one alone on the mats before the altar
        n.stand(AX, .34, 0, .68, W, { robe: true }); for (const y of [.82, 1.28, 1.74]) for (const s of [-1, 1]) for (const h of [.52, .98, 1.44]) n.stand(AX + s * h + (n.rnd() - .5) * .08, y + (n.rnd() - .5) * .1, 0, .64, W, { robe: true });
        // everyone who came: they stand behind and face the sea; some hold the white paper of the shrine
        let c = 0; const crowd = (x, y) => n.stand(x + (n.rnd() - .5) * .16, y + (n.rnd() - .5) * .14, 0, .6 + n.rnd() * .06, coats[c++ % 10], { paper: n.rnd() > .74 });
        for (const y of [2.85, 3.3, 3.75]) { for (const x of row(-5.7 + y % .5, 1.6, 13)) crowd(x, y); for (const x of row(2.8, 4.15, 4)) crowd(x, y); }
        for (const [h, d] of [[.5, 1.25], [1.1, 1.05], [1.75, 1.3], [2.35, 1.2], [3.1, 1.25], [3.6, 1.35], [4.2, 1.15]]) crowd(X + h, Y + d);
      });
      m.glow([X + 2, Y, 2], 3.4, .3, { core: false, ry: 2.6 });
    },
  },

  /* Yaegaki Shrine: at the street a wooden torii with a copper lintel and a small gate; the hall of worship under a hipped
     and gabled roof of grey copper, its porch with a curved gable, straw rope, purple curtain with the tortoise-shell crest
     and two white lanterns. The Mirror Pond, really in the woods behind, is drawn on the right in front: people lay a paper
     fortune on the water with a coin on it and wait for it to sink. */
  yaegaki: {
    seed: 67,
    build(m) {
      const WD = '#857161', DK = '#594b42', RF = '#8d9aa2', RM = '#5e6a72', ST = '#cbc6ba', PU = '#6f6390', RD = '#c0473c', C = -2.2, X0 = -5, X1 = .6, Y0 = -4.6, Y1 = -1.9, P = .24, T = 2.45;
      m.slab(-5.9, -5.6, 6, 5.9, { mat: 'grass' }); m.lot([-5.9, -2, 1.5, 4.9], '#e2d8c3', { w: 0 }); m.lot([C - .85, .7, C + .85, 4.9], 'paving', { w: 2 }); m.grid(C - .85, .7, C + .85, 4.9, 0, .57); m.lot([-5.9, 5, 6, 5.9], 'road', { w: 2 });
      for (let k = 0; k < 70; k++) { const x = -5.7 + 7 * m.rnd(), y = -.6 + 5.2 * m.rnd(); if (Math.abs(x - C) > 1) m.draw('z', 0, [[x, y], [x + .05, y]], 3); }
      // a hexagon in a hexagon: the shrine's crest
      const crest = (s, c, h, z, r, a, b) => { m.patch(s, c, Iso.ring(h, z, r, 6), a, { w: 3 }); m.patch(s, c, Iso.ring(h, z, r * .66, 6), b); m.patch(s, c, Iso.ring(h, z, r * .4, 6), a); };
      // the hall: open in front, a white curtain with red crests along the lintel
      m.isoBox(X0 - .6, Y0 - .3, 0, X1 + .6, Y1 + .9, P, ST); m.isoBox(X0, Y0, P, X1, Y1, T, WD); m.isoBox(X0 - .3, Y0 - .2, T - .28, X1 + .3, Y1 + .3, T - .12, DK, { w: 2 });
      for (const [s, c, a, b, n] of [['y', Y1, X0, X1, 7], ['x', X1, Y0, Y1, 3]]) { const g = (b - a) / n; for (let k = 0; k < n; k++) { const p = a + g * k + .08, q = a + g * (k + 1) - .08, mid = s === 'y' && Math.abs(k - 3) < 2; m.rect(s, c, p, P + (mid ? 0 : .5), q, P + 1.35, warm('#5a4638'), { w: 2 }); m.light(s, c, [[p, P + (mid ? .03 : .53)], [q, P + (mid ? .03 : .53)], [q, P + 1.32], [p, P + 1.32]], .08 + .08 * (k % 3), { soft: .65 }); if (!mid) { for (const h of row(p, q, 6)) m.draw(s, c, [[h, P], [h, P + .5]], 3); } if (s === 'y') { m.rect(s, c, p, P + 1.35, q, P + 1.72, '#f4efe3', { w: 2 }); crest(s, c, (p + q) / 2, P + 1.53, .11, RD, '#f4efe3'); } } for (const h of row(a + .06, b - .06, n + 1)) m.rect(s, c, h - .07, P, h + .07, T, DK, { w: 2 }); }
      m.hipRoof(X0, Y0, X1, Y1, T, 2.05, 'x', RF, { over: 1, hip: .5, sag: .4, curl: .34, gap: .26, wall: WD, rim: RM, cap: .2, horn: .1, eave: .16, set: .24 });
      // the porch: its posts, the plaque in gold, the curtain, the rope, the two lanterns under roofs of their own
      const F = .5; for (const x of [C - 1.25, C + 1.25]) { m.isoBox(x - .19, F - .38, P, x + .19, F, P + .16, '#e3dfd4', { w: 2 }); m.isoBox(x - .12, F - .31, P + .16, x + .12, F - .07, T - .15, WD); m.isoBox(x - .08, Y1, T - .5, x + .08, F - .1, T - .3, DK, { w: 2 }); }
      m.isoBox(C - 1.55, F - .33, T - .42, C + 1.55, F - .05, T - .16, WD, { w: 2 }); m.karahafu(Y1 + .5, F + .35, C, 3.9, T - .06, .82, RF, { rim: RM, wall: DK, t: .16, gap: .26, set: .22 });
      m.patch('y', F - .04, [[C - 1.12, T - .42], [C + 1.12, T - .42], [C + 1.12, T - 1.12], [C + .6, T - .9], [C, T - .84], [C - .6, T - .9], [C - 1.12, T - 1.12]], warm(PU, .3), { w: 2 }); for (const x of [-.86, .86]) crest('y', F - .03, C + x, T - .74, .15, '#efeae0', PU);
      m.isoBox(C - .15, F + .18, T - .08, C + .15, F + .24, T + .42, '#3f3831', { w: 2, cast: false }); m.isoBox(C - .11, F + .24, T - .03, C + .11, F + .25, T + .37, '#e0b34c', { w: 0, cast: false }); m.sign('y', F + .26, C, T + .23, .13, '八重', { mat: '#4a3a24' }); m.sign('y', F + .26, C, T + .06, .13, '垣', { mat: '#4a3a24' });
      m.shimenawa(F + .2, C, T - .62, 2, .25, { turns: 2, lean: -.35, sag: .06, tassels: [-.42, .02, .46], pole: T - .38 }); m.glow([C, F, T - .9], 1.7, .55, { core: false }); m.pool(C, 1.3, 1.8, .5); m.steps('y', F + .4, C - 1.6, C + 1.6, 0, 2, P / 2, .5, ST); m.isoBox(C - .5, F - .75, P, C + .5, F - .45, P + .42, '#6b594c', { w: 2 }); for (const x of [C - 1.75, C + 1.75]) { m.isoBox(x - .05, F - .02, P, x + .05, F + .08, P + 1.85, WD, { w: 2 }); m.loft(x, F + .2, Iso.ring(0, 0, .2, 16), [[P + .72, .7], [P + .8, 1], [P + 1.42, 1], [P + 1.5, .7]], warm('#f8f3e6'), { smooth: true, w: 2 }); crest('y', F + .41, x, P + 1.12, .15, RD, '#f8f3e6'); m.tileRoof(x - .26, F + .02, x + .26, F + .38, P + 1.62, .18, 'x', DK, { over: .08, gap: 0, wall: DK, cap: .03 }); m.glow([x, F + .3, P + 1.1], .9, .8); }
      // the two lanterns on tall stones, the gate, the torii at the street
      for (const x of [C - 1.9, C + 1.9]) { m.isoBox(x - .26, 1.75, 0, x + .26, 2.27, .2, ST, { w: 2 }); m.isoBox(x - .15, 1.86, .2, x + .15, 2.16, 1.05, ST, { w: 2 }); m.isoBox(x - .25, 1.76, 1.05, x + .25, 2.26, 1.15, ST, { w: 2 }); m.isoBox(x - .15, 1.86, 1.15, x + .15, 2.16, 1.52, DK, { w: 2 }); for (const [s, c, h] of [['y', 2.16, x], ['x', x + .15, 2.01]]) m.light(s, c, [[h - .1, 1.2], [h + .1, 1.2], [h + .1, 1.46], [h - .1, 1.46]], .05); m.hipRoof(x - .15, 1.86, x + .15, 2.16, 1.52, .3, 'x', '#8fa79b', { over: .22, hip: 1, sag: .3, curl: .06, gap: 0, eave: .05, cap: 0 }); m.glow([x, 2.1, 1.35], .7, .6); }
      m.isoBox(-3.55, 3.1, 0, -.85, 3.8, .1, ST, { w: 2 }); for (const x of [-3.4, -2.85, -1.55, -1]) for (const y of [3.2, 3.7]) m.isoBox(x - .07, y - .07, .1, x + .07, y + .07, 1.45, WD, { w: 2 }); for (const [a, b] of [[-3.4, -2.85], [-1.55, -1]]) { m.rect('y', 3.62, a, .1, b, 1.1, '#8f7a68', { w: 2 }); for (const h of row(a, b, 6)) m.draw('y', 3.62, [[h, .3], [h, 1]], 3); } m.isoBox(-3.5, 3.12, 1.3, -.9, 3.78, 1.45, DK, { w: 2 }); m.hipRoof(-3.45, 3.12, -.95, 3.78, 1.45, .55, 'x', '#8fa79b', { over: .32, hip: 0, sag: .3, curl: .1, gap: .3, eave: .09, wall: WD, rim: RM, cap: .1 });
      m.torii('y', 4.6, C, 2.3, 2.75, .13, '#b3a898', { top: '#77948a', plaque: '#9c8f7e', up: .2 });
      const F0 = -.6; m.isoBox(.2 + F0, 4.35, 0, 5.9, 4.62, .1, ST, { w: 2 }); for (const x of row(.35 + F0, 5.8, 24)) m.isoBox(x - .05, 4.42, .1, x + .05, 4.54, .5, '#dcd8cd', { w: 2, cast: false }); m.isoBox(.2 + F0, 4.4, .42, 5.9, 4.56, .52, '#dcd8cd', { w: 2, cast: false });
      // the Mirror Pond: fitted flat stones round dark water, papers with a coin on them, the fence, the small shrine, bamboo
      const Q = [[2.2, .5], [3.6, -.1], [5, .3], [5.5, 1.4], [5, 2.6], [3.6, 3.1], [2.3, 2.7], [1.8, 1.6]]; m.lot([1.5, 2.5, 5.9, 4.3], '#cfc7b6', { w: 0 }); for (let k = 0; k < 26; k++) { const a = k / 26 * Math.PI * 2, x = 3.65 + 2.12 * Math.cos(a), y = 1.5 + 1.86 * Math.sin(a), r = .2 + .1 * m.rnd(); if (x < 5.75) m.lot(Iso.ring(x, y, r, 7, r * .8), m.rnd() > .5 ? '#bdb7a9' : '#a9a497', { w: 2 }); }
      m.well(Q, 0, .22, { wall: '#8f897c', floor: '#36595a', lit: false, rim: .1, edge: '#bdb7a9' }); for (const [x, y, a] of [[3.1, 1.3, .3], [3.8, 1.9, -.4], [4.3, 1.1, .7], [3.4, 2.3, .1], [4.6, 1.9, .2]]) { const c = Math.cos(a), s = Math.sin(a), R = (p, q) => [x + p * c - q * s, y + p * s + q * c]; m.lot([R(-.17, -.11), R(.17, -.11), R(.17, .11), R(-.17, .11)], warm('#f6f2e8', .3), { w: 2 }); m.lot(Iso.ring(x, y, .035, 8), '#a58a55', { w: 3 }); }
      m.glow([1.7, 3.2, .6], .9, .5); m.ripples(2.6, .8, 4.8, 2.5, 0, 5);
      const slat = (a, b, z = .5) => { const s = a[1] === b[1]; for (const k of [.2, .42]) m.isoBox(Math.min(a[0], b[0]) - .025, Math.min(a[1], b[1]) - .025, k, Math.max(a[0], b[0]) + .025, Math.max(a[1], b[1]) + .025, k + .06, '#a98463', { w: 2, cast: false }); for (const t of row(0, 1, Math.round((Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1])) / .34) + 1)) { const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; m.isoBox(x - .035, y - .035, 0, x + .035, y + .035, z, '#a98463', { w: 2, cast: false }); } }; slat([1.5, -.55], [5.8, -.55]); slat([5.8, -.55], [5.8, 2.2]);
      m.isoBox(3.3, -1.5, 0, 4.1, -.9, .3, ST, { w: 2 }); m.isoBox(3.45, -1.4, .3, 3.95, -1, .85, WD, { w: 2 }); m.rect('y', -1, 3.55, .35, 3.85, .75, warm('#6b5546'), { w: 2 }); m.light('y', -1, [[3.57, .38], [3.83, .38], [3.83, .72], [3.57, .72]], .1); m.hipRoof(3.45, -1.4, 3.95, -1, .85, .42, 'y', '#8b776a', { over: .2, hip: 0, sag: .25, gap: 0, eave: .06, wall: WD, cap: .05 });
      // the rope over the pond: a post with a metal tip, a green bamboo, tassels and paper
      m.cyl(1.55, 3.35, .1, 0, 2.05, '#c09a6c', { n: 12 }); m.loft(1.55, 3.35, Iso.ring(0, 0, .12, 12), [[2.05, 1], [2.35, .08]], '#8b9298', { smooth: true, w: 2 }); m.cyl(5.7, 3.35, .08, 0, 1.75, '#c09a6c', { n: 12 }); m.beam([1.55, 3.45, 1.95], [5.7, 3.45, 1.68], .045, '#8fae5e'); const rope = Array.from({ length: 25 }, (_, i) => { const t = i / 24, k = (t * 4) % 1; return [1.6 + 4.05 * t, 3.5, 1.86 - .27 * t - .2 * Math.sin(Math.PI * k)]; }); for (let i = 0; i < 24; i++) m.beam(rope[i], rope[i + 1], .045, '#dccda9', { w: 2 }); for (const i of [6, 12, 18]) { const p = rope[i]; m.loft(p[0], p[1], Iso.ring(0, 0, .06, 8), [[p[2] - .3, 1], [p[2], .4]], '#dccda9', { smooth: true, w: 2, cast: false }); } for (const i of [3, 9, 15, 21]) m.shide(rope[i][0], 3.54, rope[i][2], .3);
      m.sit(2.6, 3.3, .16, .5, '#e4e2ea'); m.sit(3.05, 3.36, .16, .5, '#3c3f4c'); m.sit(4.3, 3.2, .16, .5, '#e8dfd2'); m.stand(3.75, 3.6, 0, .56, '#f0efec', { legs: '#4f6fa0' }); m.stand(4.75, 3.45, 0, .56, '#33363d', { legs: '#8aa0b8' });
      // the great cedars, the bamboo behind the pond
      for (const [x, y, h, r, c] of [[-5.4, 1.9, 5.2, .9, '#7d9a77'], [-5.5, .5, 4.4, .8, '#86a37c'], [-4.6, -5.3, 5, .9, '#7d9a77'], [-2.6, -5.4, 5.6, .95, '#86a37c'], [-.4, -5.3, 5.2, .9, '#7d9a77'], [1.5, -5, 5.4, .95, '#86a37c'], [2.9, -5.1, 4.8, .85, '#7d9a77']]) m.tree(x, y, 0, h, r, { kind: 'cone', mat: c }); for (const [x, y, h, r] of [[4.4, -4.9, 3.6, .85], [5.5, -4.2, 3.2, .75], [5.6, -2.6, 2.6, .65]]) m.tree(x, y, 0, h, r, { mat: '#8aa873' });
      for (const [x, y, h] of [[1.7, -2, 3], [2.15, -2.35, 3.4], [2.6, -1.95, 3.1], [3, -2.4, 3.5], [3.5, -2.1, 3], [4, -2.45, 3.3], [4.5, -2, 2.9], [5, -2.35, 3.1], [5.5, -1.9, 2.6]]) { const q = (m.rnd() - .5) * .3; m.beam([x, y, 0], [x + q, y, h * .8], .045, '#9fba68', { w: 2 }); for (const k of [.52, .7, .88]) m.bush(x + q * k, y, h * k, .36 - .2 * k, .3, { mat: k > .8 ? '#b8cc82' : '#a5be72', plain: true }); } for (const [x, y, r] of [[2, -1.1, .3], [2.7, -1.2, .34], [4.7, -1.2, .34], [5.4, -1, .3]]) m.bush(x, y, .2, r, r * .7, { mat: '#7d9a6d' });
      m.walker([[C, 5.3], [C, 4.4], [C, 2.6], [C, 1.1]], { s: .56, secs: 24 }); m.walker([[-5.6, 5.4], [5.7, 5.4]], { s: .56, coat: '#5f7a8c', secs: 34, from: .5 }); m.walker([[C + .4, 1.2], [.6, 1.6], [1.2, 3.7]], { s: .56, coat: '#caa15a', secs: 18, from: .3 }); m.birds(-1, -1, 9, 3);
    },
  },

  /* Kamosu Shrine: the oldest hall in the Izumo style (rebuilt in 1583, a National Treasure), small and square, its floor very
     high on bare grey posts, a rail round it, a mossy roof of thin boards, the crossed boards cut level at their tips. A
     roofed stair comes down to the long low hall of worship; a fence of pales, a mossy stone edge and the woods round it. */
  kamosu: {
    seed: 68,
    build(m) {
      const WD = '#a39482', DK = '#7d6f61', RF = '#a99b83', RM = '#7a6d5e', MS = '#a9ae7d', X0 = -3.6, X1 = -.7, Y0 = -3.2, Y1 = -.3, Z = 2, T = 4.25, C = (Y0 + Y1) / 2, G = .32;
      m.slab(-5.9, -5.4, 5.9, 5.2, { mat: 'grass' }); m.lot([-5.9, 2.8, 5.9, 5.2], '#ddd3bf', { w: 0 }); m.lot([3, 2.75, 4, 5.2], 'paving', { w: 2 }); m.grid(3, 2.75, 4, 5.2, 0, .5); for (let k = 0; k < 90; k++) { const x = -5.7 + 11.4 * m.rnd(), y = 2.95 + 2.1 * m.rnd(); m.draw('z', 0, [[x, y], [x + .05, y]], 3); }
      // the ground of the shrine: a step up, its edge of old mossy stones
      m.isoBox(-5.9, -5.4, 0, 5.3, 2.75, G, { top: '#cdc4a4', left: '#b3ac9b', right: '#a59e8e' }, { w: 2 }); ashlar(m, [[-5.9, 2.75, 0], [5.3, 2.75, 0], [5.3, 2.75, G], [-5.9, 2.75, G]], 2, ['#b3ac9b', '#9da184', '#c0b9a8', '#8f9a74'], 1.8); ashlar(m, [[5.3, 2.75, 0], [5.3, -5.4, 0], [5.3, -5.4, G], [5.3, 2.75, G]], 2, ['#b3ac9b', '#9da184', '#c0b9a8', '#8f9a74'], 1.8); m.onto(-5.9, -5.4, 5.3, 2.75, G); for (const [x, y, r] of [[-4.6, 2.2, .8], [-1.4, 2.35, 1], [1.2, 2.3, .7], [-5, -.2, .7]]) m.lot(Iso.ring(x, y, r, 14, r * .3), MS, { z: G, w: 0 });
      // the main hall: posts and their ties, the floor and its rail all round, board walls, the door on the right of its front
      const V0 = X0 - .6, V1 = X1 + .85, W0 = Y0 - .6, W1 = Y1 + .7; m.isoBox(X0 + .3, Y0 + .3, G, X1 - .3, Y1 - .3, Z - .1, '#8b7d6d', { w: 0 }); for (const x of row(V0 + .1, V1 - .1, 6)) m.isoBox(x - .075, W1 - .17, G, x + .075, W1 - .02, Z - .1, WD, { w: 2 }); for (const y of row(W0 + .1, W1 - .1, 6)) m.isoBox(V1 - .17, y - .075, G, V1 - .02, y + .075, Z - .1, WD, { w: 2 }); for (const x of [X0, (X0 + X1) / 2, X1]) m.isoBox(x - .13, Y1 - .13, G, x + .13, Y1 + .13, Z - .1, DK, { w: 2 }); for (const z of [.85, 1.4]) { m.isoBox(V0, W1 - .13, z, V1, W1 - .06, z + .1, WD, { w: 2, cast: false }); m.isoBox(V1 - .13, W0, z, V1 - .06, W1, z + .1, WD, { w: 2, cast: false }); }
      m.isoBox(V0, W0, Z - .1, V1, W1, Z, WD); m.isoBox(X0, Y0, Z, X1, Y1, T, WD); for (const [s, c, a, b] of [['y', Y1, X0, X1], ['x', X1, Y0, Y1]]) { for (const z of row(Z, T, 9).slice(1, -1)) m.draw(s, c, [[a, z], [b, z]], 3); for (const h of [a + .1, (a + b) / 2, b - .1]) m.rect(s, c, h - .1, Z, h + .1, T, DK, { w: 2 }); m.rect(s, c, a, T - .22, b, T - .08, DK, { w: 2 }); }
      m.rect('x', X1, Y0 + .3, Z, C - .2, Z + 1.35, '#5d5145', { w: 2 }); m.draw('x', X1, [[(Y0 + C + .1) / 2, Z], [(Y0 + C + .1) / 2, Z + 1.35]], 2); m.light('x', X1, [[Y0 + .34, Z + .03], [C - .24, Z + .03], [C - .24, Z + 1.3], [Y0 + .34, Z + 1.3]], .1, { soft: .6 }); m.rail([[V0 + .04, W1 - .04, Z], [V1 - .04, W1 - .04, Z], [V1 - .04, C + .1, Z]], .42, { gap: .55, mid: true });
      m.hipRoof(X0, Y0, X1, Y1, T, 2.2, 'x', RF, { over: .9, ends: 1, hip: 0, sag: .3, curl: .1, gap: .5, eave: .2, wall: DK, rim: RM, cap: .16, set: .5 }); for (let k = 0; k < 16; k++) { const x = X0 - .8 + 4.4 * m.rnd(), t = .06 + .5 * m.rnd(), y = Y1 + .9 - 2.35 * t, z = T - .5 + 2.8 * t * (.7 + .3 * t); m.path([[x, y, z + .05], [x + .16, y, z + .05]], 3); } m.chigi('x', C, X0 - .35, X1 + .3, T + 2.32, 1.1, RM, { level: true, logs: 3 });
      // the stair with its roof, down to the hall of worship
      const S0 = Y0 + .35, S1 = C - .1; m.steps('x', V1, S0, S1, G, 8, (Z - G) / 8, 1.5, WD); for (const y of [S0 - .05, S1 + .05]) { m.isoBox(V1 + 1.3, y - .06, G, V1 + 1.42, y + .06, 2.75, WD, { w: 2 }); m.rail([[V1 + 1.4, y, G + .2], [V1, y, Z]], .4, { gap: .5 }); } m.hipRoof(X1 + .5, S0 - .1, V1 + 1.5, S1 + .1, 2.75, .7, 'x', RF, { over: .45, ends: .3, hip: 0, sag: .2, gap: .5, eave: .12, wall: WD, rim: RM, cap: .1 });
      const H0 = 2.35, H1 = 4.6, K0 = -4, K1 = 1.7, h = G + .4, t = 2.15; m.isoBox(H0, K0, G, H1, K1, h, DK); m.isoBox(H0, K0, h, H1, K1, t, WD); for (const y of row(K0, K1, 6)) m.isoBox(H1 - .02, y - .07, G, H1 + .1, y + .07, t - .12, WD, { w: 2 }); for (const [a, b] of [[K0, 0], [1, 1], [2, 2], [3, 3], [4, 4]].map((_, k) => [K0 + 1.14 * k + .1, K0 + 1.14 * (k + 1) - .1])) { m.rect('x', H1, a, h + .42, b, t - .35, warm('#6a5747'), { w: 2 }); m.light('x', H1, [[a, h + .45], [b, h + .45], [b, t - .38], [a, t - .38]], .1, { soft: .6 }); for (const y of row(a, b, 6)) m.draw('x', H1, [[y, h], [y, h + .42]], 3); }
      for (const [a, b] of [[2.45, 3.4], [3.55, 4.5]]) { m.rect('y', K1, a, h + .42, b, t - .35, warm('#6a5747'), { w: 2 }); m.light('y', K1, [[a, h + .45], [b, h + .45], [b, t - .38], [a, t - .38]], .2, { soft: .6 }); for (const x of row(a, b, 6)) m.draw('y', K1, [[x, h], [x, h + .42]], 3); } for (const x of [2.4, 3.475, 4.55]) m.rect('y', K1, x - .06, G, x + .06, t, DK, { w: 2 });
      m.hipRoof(H0, K0, H1, K1, t, 1.25, 'y', RF, { over: .42, ends: .5, hip: 0, sag: .2, gap: .5, eave: .14, wall: WD, rim: RM, cap: .14, set: .2 }); m.shimenawa(K1 + .16, 3.475, t - .42, 1.9, .09, { turns: 4, tassels: [-.5, 0, .5], shide: [-.25, .25] }); m.isoBox(3, K1 + .15, G, 3.95, K1 + .5, G + .4, WD, { w: 2 }); m.pool(4.4, 3, 1.4, .4);
      // the pales, the small shrines at the side, the stone with the name
      for (const x of row(-4.5, 2, 36)) m.isoBox(x - .055, 1.5, G, x + .055, 1.56, G + .82, WD, { w: 2, cast: false }); for (const z of [.28, .6]) m.isoBox(-4.5, 1.46, G + z, 2, 1.5, G + z + .08, WD, { w: 2, cast: false }); m.casts.push([[[-4.5, 1.48], [2, 1.48], [2, 1.56], [-4.5, 1.56]], G, G + .8]);
      for (const y of [-1.9, -.4]) { const x = -5.35, w = .3; m.isoBox(x - w, y - w, G, x + w, y + w, G + .5, DK, { w: 2 }); m.isoBox(x - w - .1, y - w - .08, G + .5, x + w + .14, y + w + .08, G + .57, WD, { w: 2 }); m.isoBox(x - w, y - w, G + .57, x + w, y + w, G + 1.2, WD, { w: 2 }); m.rect('x', x + w, y - .16, G + .62, y + .16, G + 1.1, '#5d5145', { w: 2 }); m.hipRoof(x - w, y - w, x + w, y + w, G + 1.2, .5, 'x', RF, { over: .24, hip: 0, sag: .2, gap: 0, eave: .07, wall: WD, rim: RM, cap: .06 }); m.chigi('x', y, x - w - .08, x + w + .06, G + 1.76, .3, RM); }
      m.extrude('y', [[4.72, .3], [5.32, .3], [5.42, 1.1], [5.3, 1.75], [5.05, 2], [4.8, 1.8], [4.68, 1.1]], 3.42, 3.62, '#b3a68f', { w: 1 }); [...'神魂神社'].forEach((c, k) => m.sign('y', 3.63, 5.05, 1.6 - k * .33, .25, c, { mat: '#4d5a4a' })); for (const [x, y, r, q] of [[4.6, 3.75, .2, .55], [4.95, 3.85, .2, .45], [5.35, 3.8, .2, .5], [5.65, 3.6, .17, .35]]) m.rock(x, y, 0, r, q, '#a59d8c'); m.pool(5, 4, 1, .5);
      m.stoneLantern(2.3, 3.5, 0, 1.35); m.stoneLantern(-3.2, 2.1, G, 1.1); for (const [x, y] of [[-2.2, 1.95], [-.4, 2.05], [1.2, 1.95]]) m.bush(x, y, G + .16, .28, .2, { mat: '#93a873' });
      // the woods
      for (const [x, y, q, r, k, c] of [[-5.4, -4.8, 5.2, .9, 'cone', '#7d9a77'], [-4.1, -5, 4.4, .95, 0, '#7f9d68'], [-2.4, -5.1, 5.6, .95, 'cone', '#86a37c'], [-.8, -5, 4.4, .95, 0, '#8aa873'], [.8, -5.1, 5.4, .9, 'cone', '#7d9a77'], [2.3, -5, 3.9, .9, 0, '#7f9d68'], [4, -5, 4.8, .9, 'cone', '#86a37c'], [5.5, -4.7, 3.4, .8, 0, '#c99055'], [-5.4, .9, 2.6, .6, 0, '#a9b765']]) m.tree(x, y, G, q, r, { kind: k || undefined, mat: c });
      m.stand(3.3, 2.35, G, .56, '#d9c9a6'); m.stand(3.65, 2.4, G, .54, '#33363d'); m.walker([[-5.5, 3.6], [-.5, 3.8], [3.4, 3.4], [3.5, 2.5, G]], { s: .56, secs: 30 }); m.walker([[5.7, 4.4], [-5.6, 4.6]], { s: .56, coat: '#5f7a8c', secs: 34, from: .35 }); m.walker([[-5.5, 4.2], [4.2, 4.9]], { s: .56, coat: '#caa15a', secs: 30, from: .65 }); m.birds(-1, -1, 9.4, 3);
    },
  },

  /* Tsunagarune, "the roots that join us", a diner with a counter for eight on a corner of Tamatsukuri hot-spring town: glass
     sliding doors between wooden posts under a tin awning; on the wall over it a painted tree with a deer and hydrangeas; on
     the side the name in brush strokes and a sign like a tree with its roots, a table outside. Through the glass the counter
     faced with split bamboo, the shelves, a brass lamp and the owner; on the table the tofu doughnuts. */
  tsunagarune: {
    seed: 72,
    build(m) {
      const WL = '#cdb6aa', WD = '#a8734d', DK = '#7a5139', AL = '#cfd4d5', TIN = '#a7aea6', FR = '#8a7568', X0 = -3.5, X1 = 1, Y0 = -3.5, Y1 = 1.3, H = 2.8, T = 5.1;
      m.slab(-4.7, -4.6, 4.6, 4.5); m.lot([-4.7, -4.6, 4.6, 1.75], '#c9c4b9', { w: 0 }); m.lot([-4.7, 1.75, 4.6, 3], 'paving', { w: 2 }); m.grid(-4.7, 1.75, 4.6, 3, 0, .31); m.lot([-4.7, 2.55, 4.6, 2.78], '#e3c25d', { w: 2 }); m.lot([-4.7, 3, 4.6, 4.5], 'road', { w: 2 }); m.lot([-4.7, 3.1, 4.6, 3.17], 'white', { w: 0 }); m.lot([-4.7, -4.6, -3.6, 1.75], '#a9bb8c', { w: 2 });
      for (let k = 0; k < 40; k++) { const x = 1.2 + 3.2 * m.rnd(), y = -4.4 + 6 * m.rnd(); m.draw('z', 0, [[x, y], [x + .06, y]], 3); }
      // the house: beige metal siding over the shop
      m.isoBox(X0, Y0, 0, X1, Y1, T, { top: WL, left: WL, right: WL }); for (const x of row(X0, X1, 17).slice(1, -1)) m.draw('y', Y1, [[x, H + .2], [x, T]], 3); for (const y of row(Y0, Y1, 18).slice(1, -1)) m.draw('x', X1, [[y, 0], [y, T]], 3); m.tileRoof(X0, Y0, X1, Y1, T, .6, 'x', '#7f7a78', { over: .16, gap: .26, wall: WL, cap: .08 });
      // the painting: a great tree, its branches and roots; a deer, hydrangeas, a squirrel, the wind
      { const y = Y1, V = z => 2.98 + (z - 2.72) * .88, P = (Q, c, w = 3) => m.patch('y', y, Q.map(([a, z]) => [a, V(z)]), c, { w }), ln = Q => m.draw('y', y, Q.map(([a, z]) => [a, V(z)]), 2), blob = (x, z, r, c, q = .7) => P(Iso.ring(x, z, r, 14, r * q), c), O = '#d5814f', G = '#93b87b', B = '#a9c0da';
        for (const [x, z, r] of [[-1.35, 4.35, .42], [-.75, 4.5, .4], [-.1, 4.42, .44], [.42, 4.2, .32], [-1.75, 4, .3], [.62, 3.75, .24], [-1.7, 3.45, .2]]) blob(x, z, r, G); P([[-.95, 2.72], [-.2, 2.72], [-.38, 3.2], [-.36, 3.7], [-.05, 4.1], [.3, 4.3], [.22, 4.4], [-.2, 4.2], [-.45, 3.95], [-.55, 4.45], [-.68, 4.45], [-.68, 3.95], [-1.05, 4.2], [-1.32, 4.3], [-1.35, 4.2], [-.95, 3.9], [-.78, 3.55], [-.76, 3.15]], O); for (const [a, b] of [[-.2, .35], [-.95, -1.5]]) P([[a, 2.72], [a, 2.86], [(a + b) / 2, 2.8], [b, 2.72]], O);
        P([[-3.2, 2.75], [-3.12, 2.75], [-3.08, 3.15], [-2.82, 3.15], [-2.78, 2.75], [-2.7, 2.75], [-2.68, 3.3], [-2.62, 3.62], [-2.45, 3.68], [-2.48, 3.8], [-2.66, 3.86], [-2.8, 3.75], [-2.86, 3.45], [-3.2, 3.42]], O); ln([[-2.68, 3.86], [-2.62, 4.1], [-2.5, 4.18]]); ln([[-2.74, 3.86], [-2.82, 4.12]]);
        for (const [x, z] of [[-2.1, 3.2], [-2.35, 3], [.55, 3.15], [.75, 2.95], [-3.15, 4.2]]) { blob(x, z, .2, B, .85); blob(x + .05, z + .04, .09, '#eef2f6', .9); P([[x - .22, z - .1], [x - .38, z - .2], [x - .2, z - .24]], G); } P([[.1, 3.42], [.3, 3.4], [.34, 3.62], [.24, 3.74], [.12, 3.68]], O); P(Iso.ring(.08, 3.62, .1, 10, .14), O); for (const [x, z] of [[-2.1, 3.75], [-2.6, 4.45], [.1, 3.05]]) ln(Array.from({ length: 11 }, (_, i) => [x + (i - 5) * .07, z + .05 * Math.sin(i * .9)])); }
      // the front: posts, three glass doors, and what is behind them
      const F = Y1 + .02; m.rect('y', Y1, X0, 0, X1, H + .1, DK, { w: 0 }); const p0 = X0 + .22, p1 = X1 - .24, g = (p1 - p0) / 3; m.rect('y', F, p0, .85, p1, H - .12, warm('#cfa679', .1), { w: 0 });
      { const y = F + .005, P = (Q, c, w = 2) => m.patch('y', y, Q, c, { w }), R = (a, b, c, d, k, w = 2) => P([[a, b], [c, b], [c, d], [a, d]], k, w); R(p0, 1.3, p0 + 1.1, H - .12, warm('#c9d0d1', .1)); m.draw('y', y, [[p0 + .55, 1.3], [p0 + .55, H - .12]], 3); for (const z of [1.62, 1.95]) R(p0 + 1.2, z, p1 - .1, z + .05, warm('#a8734d')); const CB = ['#5f7f5a', '#8a5b43', '#d9b45c', '#4d6172', '#c9574a', '#efe8d6', '#6f8f86']; for (let k = 0; k < 13; k++) { const x = p0 + 1.3 + k * .195, h = .15 + .08 * m.rnd(); if (x < p1 - .2) R(x, 2, x + .085, 2 + h, warm(CB[k % 7]), 3); } for (let k = 0; k < 8; k++) { const x = p0 + 1.32 + k * .32; if (x < p1 - .3) P([[x, 1.67], [x + .2, 1.67], [x + .24, 1.78], [x - .04, 1.78]], warm(CB[(k * 3 + 1) % 7]), 3); }
        // the owner behind the counter, an apron, a bowl in hand
        const o = p0 + 1.62, U = Q => Q.map(([a, z]) => [o + (a - o) * 1.28, 1.3 + (z - 1.3) * 1.28]), p = P; { const P = (Q, c, w) => p(U(Q), c, w), R = (a, b, c, d, k, w = 2) => P([[a, b], [c, b], [c, d], [a, d]], k, w);  P([[o - .2, 1.3], [o + .2, 1.3], [o + .19, 1.62], [o + .1, 1.74], [o - .1, 1.74], [o - .19, 1.62]], warm('#46597a')); R(o - .11, 1.3, o + .11, 1.6, warm('#efe8d6'), 3); P(Iso.ring(o, 1.86, .115, 14, .13), warm('#edcfb5')); P([[o - .13, 1.86], [o - .12, 1.98], [o, 2.03], [o + .12, 1.98], [o + .13, 1.86], [o + .06, 1.94], [o - .06, 1.94]], warm('#4a3a33')); m.draw('y', y, U([[o - .04, 1.82], [o, 1.805], [o + .04, 1.82]]), 3); P([[o + .16, 1.4], [o + .42, 1.4], [o + .37, 1.3], [o + .21, 1.3]], warm('#c9574a')); }
        // the counter, bamboo split in halves; the brass lamp
        R(p0, 1.2, p1, 1.3, warm('#8a5b43')); R(p0, .85, p1, 1.2, warm('#dcc08a')); for (const x of row(p0, p1, 26).slice(1, -1)) m.draw('y', y, [[x, .85], [x, 1.2]], 3); const l = p1 - 1.05; m.draw('y', y, [[l, 2.6], [l, 2.22]], 2); P([[l - .06, 2.22], [l + .06, 2.22], [l + .15, 2.08], [l, 1.86], [l - .15, 2.08]], warm('#f2cf6e'));  }
      for (let k = 0; k < 3; k++) { const a = p0 + g * k, b = a + g; m.isoBox(a, F, .06, b, F + .05, .85, { top: AL, left: FR, right: FR }, { w: 2, cast: false }); for (const [q, z, r, s] of [[a, .06, a + .06, H - .12], [b - .06, .06, b, H - .12], [a, .06, b, .16], [a, .82, b, .92], [a, H - .2, b, H - .12]]) m.isoBox(q, F, z, r, F + .06, s, AL, { w: 2, cast: false }); } for (const [x, z, w, h, c] of [[p0 + .75, 1.02, .2, .34, '#f6f1e4'], [p0 + 1.12, .98, .22, .44, '#f6f1e4'], [p1 - .5, .98, .3, .42, '#3b4a43'], [p1 - .2, 1.02, .16, .24, '#efc9a2']]) m.rect('y', F + .03, x, z, x + w, z + h, c, { w: 2 }); m.light('y', F + .06, [[p0, .95], [p1, .95], [p1, H - .2], [p0, H - .2]], .02, { soft: .14 }); m.pool(-1.2, 2.2, 2, .55);
      // the side: the name, the sign like a tree, the doors, a blackboard
      const S = X1 + .02, d0 = -1.35, d1 = .1; m.rect('x', X1, d0 - .1, 0, Y1, H + .1, DK, { w: 0 }); m.rect('x', S, d0, .92, d1, H - .12, warm('#d8b387', .15), { w: 1 }); for (const z of [1.5, 1.9]) m.rect('x', S + .002, d0 + .1, z, d1 - .1, z + .05, warm('#a8734d'), { w: 3 }); for (let k = 0; k < 6; k++) m.rect('x', S + .004, d0 + .2 + k * .2, 1.95, d0 + .28 + k * .2, 2.12, warm(['#5f7f5a', '#d9b45c', '#8a5b43'][k % 3]), { w: 3 }); m.light('x', S + .005, [[d0, .95], [d1, .95], [d1, H - .2], [d0, H - .2]], .02, { soft: .35 });
      for (const [a, b] of [[d0, (d0 + d1) / 2], [(d0 + d1) / 2, d1]]) { m.isoBox(S, a, .06, S + .05, b, .85, { top: AL, left: FR, right: FR }, { w: 2, cast: false }); for (const [q, z, r, s] of [[a, .06, a + .06, H - .12], [b - .06, .06, b, H - .12], [a, .82, b, .92], [a, H - .2, b, H - .12]]) m.isoBox(S, q, z, S + .06, r, s, AL, { w: 2, cast: false }); }
      m.rect('x', S, d1, 0, Y1 - .16, 1.4, WD, { w: 2 }); planks(m, 'x', S, d1, Y1 - .16, 0, 1.4, .2); m.isoBox(S, .3, 1.42, S + .1, 1.16, 2.12, '#f7f4ec', { w: 1 }); m.sign('x', S + .11, .73, 1.76, .3, '繋がる根', { mat: '#2c2927', fit: .74 });
      { const x = S + .5, y = .08, q = L => L.map(([a, b]) => [x, y + a, 1.8 + b]); m.face(q([[-.07, -.02], [.07, -.02], [.1, -.22], [.26, -.36], [.18, -.42], [.06, -.34], [0, -.46], [-.06, -.34], [-.18, -.42], [-.26, -.36], [-.1, -.22]].reverse()), '#d98a5c', { both: true, w: 1 }); m.face(q([[-.26, -.02], [.26, -.02], [.31, .1], [.24, .24], [.1, .33], [-.1, .33], [-.24, .24], [-.31, .1]]), '#7fb59a', { both: true, w: 1 }); m.beam([S, y, 2.16], [x, y, 2.16], .04, 'iron', { w: 2 }); }
      for (const [x, y] of [[X0 + .1, Y1], [X1 - .02, Y1], [X1, d0 - .1]]) { m.isoBox(x - .12, y - .1, 0, x + .12, y + .13, H + .02, WD); } m.beam([X0 + .1, Y1 + .1, 1.7], [X0 + .1, Y1 + .36, H - .16], .1, WD, { w: 2 }); m.beam([X1, Y1 + .1, 1.7], [X1, Y1 + .36, H - .16], .1, WD, { w: 2 }); m.beam([X1 + .1, d0 - .1, 1.7], [X1 + .36, d0 - .1, H - .16], .1, WD, { w: 2 });
      // the tin awning round the corner, the little red lamp
      const A = X0 - .3, E = .42, L0 = H - .02, L1 = H + .16, D = d0 - .35, front = [[A, Y1, L1], [X1, Y1, L1], [X1 + E, Y1 + E, L0], [A, Y1 + E, L0]], side = [[X1, D, L1], [X1, Y1, L1], [X1 + E, Y1 + E, L0], [X1 + E, D, L0]]; m.face(front, TIN, { both: true, w: 1 }); m.face(side, TIN, { both: true, w: 1 }); m.face([[A, Y1 + E, L0 - .12], [X1 + E, Y1 + E, L0 - .12], [X1 + E, Y1 + E, L0], [A, Y1 + E, L0]], WD, { both: true, w: 1 }); m.face([[X1 + E, D, L0 - .12], [X1 + E, Y1 + E, L0 - .12], [X1 + E, Y1 + E, L0], [X1 + E, D, L0]], WD, { both: true, w: 1 });
      for (const x of row(A, X1 + E, 34).slice(1, -1)) { const t = Math.max(0, (x - X1) / E); m.edge([x, Y1 + E * t, L1 - (L1 - L0) * t], [x, Y1 + E, L0], 3, null, .02); } for (const y of row(D, Y1 + E, 24).slice(1, -1)) { const t = Math.max(0, (y - Y1) / E); m.edge([X1 + E * t, y, L1 - (L1 - L0) * t], [X1 + E, y, L0], 3, null, .02); } m.casts.push([[[A, Y1], [X1 + E, Y1], [X1 + E, Y1 + E], [A, Y1 + E]], L0 - .1, L1], [[[X1, D], [X1 + E, D], [X1 + E, Y1], [X1, Y1]], L0 - .1, L1]);
      m.loft(X1 + .24, Y1 + .5, Iso.ring(0, 0, .14, 14), [[1.82, 1], [1.95, .55], [2.12, .3]], '#c9574a', { smooth: true, w: 2 }); m.beam([X1 + .24, Y1 + .5, 2.12], [X1 + .24, Y1 + .5, 2.66], .03, 'iron', { w: 3 }); m.glow([X1 + .24, Y1 + .52, 1.8], .8, .8); m.pool(1.7, 2, 1.1, .5);
      // the kitchen's vent, the pipes, the boiler and the air conditioner round the side
      m.cyl(-.05, Y1 + .1, .13, 3, 3.2, 'steel', { n: 14, w: 2 }); m.steam(0, Y1 + .2, 3.35, 1.1); m.acUnit('x', X1, -2.2, .1, 1); m.windowBand('x', X1, -3.1, 1.3, -1.85, 2, { n: 2, wall: WL, deep: .05, late: .3 }); m.windowBand('x', X1, -2.6, 3.2, -1.2, 4.1, { n: 2, wall: WL, deep: .05, late: .6 }); m.cyl(1.35, -3.15, .22, .1, 1.35, AL, { n: 18 }); m.beam([X1 + .06, -2.95, 1.2], [X1 + .06, -2.95, 4.4], .06, AL, { w: 2 });
      // outside: the table with the doughnuts, chairs, a folded one, the brick planter, a board on the pavement
      const cx = 2.55, cy = .1; m.cyl(cx, cy, .04, 0, .68, 'iron', { n: 8, w: 2 }); m.cyl(cx, cy, .2, 0, .04, 'iron', { n: 16, w: 2 }); m.cyl(cx, cy, .5, .68, .74, '#7f9a9c', { n: 28 }); m.cyl(cx, cy, .36, .745, .77, '#f4efe3', { n: 24, w: 2, cast: false }); for (const [a, b, c] of [[-.15, -.12, '#b9743f'], [.13, -.14, '#c78a52'], [-.17, .13, '#c78a52'], [.12, .14, '#b9743f'], [0, .01, '#d3a067']]) { m.loft(cx + a, cy + b, Iso.ring(0, 0, .115, 16), [[a === 0 ? .85 : .77, .8], [a === 0 ? .9 : .82, 1], [a === 0 ? .94 : .86, .7]], c, { smooth: true, w: 2, cast: false }); m.patch('z', a === 0 ? .942 : .862, Iso.ring(cx + a, cy + b, .035, 8), '#6b4327', { w: 3 }); }
      const chair = (x, y, dx, dy, c) => { const z = .44, r = .22; for (const [a, b] of [[-r, -r], [r, -r], [r, r], [-r, r]]) m.beam([x + a, y + b, 0], [x + a, y + b, z], .035, 'iron', { w: 2 }); m.isoBox(x - r, y - r, z, x + r, y + r, z + .05, c, { w: 2 }); const b0 = [x + dx * r, y + dy * r], s = [dy * r, dx * r]; m.face([[b0[0] - s[0], b0[1] - s[1], z + .16], [b0[0] + s[0], b0[1] + s[1], z + .16], [b0[0] + s[0] + dx * .06, b0[1] + s[1] + dy * .06, z + .5], [b0[0] - s[0] + dx * .06, b0[1] - s[1] + dy * .06, z + .5]], c, { both: true, w: 1 }); for (const k of [-1, 1]) m.beam([b0[0] + s[0] * k, b0[1] + s[1] * k, z], [b0[0] + s[0] * k + dx * .06, b0[1] + s[1] * k + dy * .06, z + .5], .035, 'iron', { w: 2 }); }; chair(2.55, -.85, 0, -1, '#cfa679'); chair(1.65, .1, -1, 0, '#c98a5c'); chair(3.45, .3, 1, 0, '#cfa679');
      m.isoBox(3.3, -4.3, 0, 4.4, -2.3, .42, '#a9604a'); for (const z of [.14, .28]) { m.draw('x', 4.4, [[-4.3, z], [-2.3, z]], 3); m.draw('y', -2.3, [[3.3, z], [4.4, z]], 3); } for (const [x, y] of [[3.6, -2.7], [4.05, -3.2], [3.6, -3.7], [4.05, -4]]) m.bush(x, y, .62, .34, .3, { mat: '#8aa873' }); m.cyl(2.5, -2.2, .16, 0, .3, '#a9604a', { n: 14, w: 2 }); m.tree(2.5, -2.2, .28, 1.35, .32, { mat: '#93b07a' }); m.face([[1.55, 1.62, 0], [2.05, 1.62, 0], [2.05, 1.5, .62], [1.55, 1.5, .62]], '#f7f4ec', { both: true, w: 1 }); m.sign('y', 1.6, 1.8, .4, .16, 'だんだん', { mat: '#c9574a', fit: .44 }); m.isoBox(1.3, 1.4, 0, 1.42, 1.52, .3, '#b9b4a8', { w: 2 });
      // the pole with its wires, the trees behind; people, a car
      m.cyl(-4.1, 1.5, .13, 0, 5.4, '#9a948a', { n: 14 }); for (const z of [4.7, 5.05]) m.isoBox(-4.7, 1.44, z, -3.5, 1.56, z + .08, 'iron', { w: 2 }); for (const [x, y, h, r] of [[-4.2, .5, 3, .55], [-4.2, -.9, 3.6, .65], [-4.2, -2.4, 3.8, .7], [-4.1, -3.9, 4, .7], [-1.6, -4.2, 5.2, .8], [.4, -4.2, 4.6, .7]]) m.tree(x, y, 0, h, r, { mat: '#7f9d68' }); m.bush(-4.2, 1.1, .4, .4, .4, { mat: '#7f9d68' });
      m.stand(2.35, 1.35, 0, 1, '#33363d', { legs: '#5f7a8c' }); m.stand(2.95, 1.25, 0, .96, '#d9c9a6', { hair: '#5a4438' }); m.walker([[-4.4, 2.35], [4.3, 2.35]], { s: 1, secs: 24 }); m.walker([[4.3, 2.85], [-4.4, 2.85]], { s: .96, coat: '#5f7a8c', secs: 28, from: .45 }); m.vehicle('car', [[-4.2, 3.85], [4.1, 3.85]], { s: 1.25, secs: 12, mat: '#e3dfd4', once: true }); m.birds(0, -1, 7.4, 3);
    },
  },

  /* Tamatsukuriyu Shrine, at the end of the hot-spring town of Tamatsukuri: over the river the red bridge, then a large torii
     of worn stone with a bronze plaque, a thin rope with tassels and white paper under its beam, a second, smaller torii, and
     stone steps up the wooded hill to the hall of worship. Beside it the wishing stone, round and dark, with a rope round it. */
  tamatsukuriyu: {
    seed: 69,
    build(m) {
      const ST = '#c6c1b4', WD = '#8a7565', DK = '#5b4c42', RF = '#87929b', RM = '#5a636b', V = '#c9553d', C = -1.9, P = 1.7, WT = ['#b7b0a1', '#a8a293', '#c5beaf', '#9aa088'];
      m.slab(-5.7, -6, 5.7, 5.9, { mat: 'grass' }); m.lot([-5.7, 5.1, 5.7, 5.9], 'road', { w: 2 }); m.lot([C - 1.5, 2.9, C + 1.5, 3.7], '#d9d0bd', { w: 0 }); m.lot([[C - 1.05, .9], [C + 1.05, .9], [C + 1.5, 3.7], [C - 1.5, 3.7]], '#d9d0bd', { w: 2 });
      // the river between its walls, and the red bridge
      m.well([[-5.7, 3.7], [5.7, 3.7], [5.7, 5], [-5.7, 5]], 0, .42, { wall: '#a9a294', floor: 'water', rim: .1, edge: ST, lit: false }); for (let k = 0; k < 9; k++) { const x = -5.3 + 1.25 * k; if (Math.abs(x + .3 - C) > 1.1) m.rock(x, 4.35 + .2 * m.rnd(), 0, .16, .1, '#a59d8c'); } m.ripples(-5, 4.3, 5.2, 4.8, 0, 9);
      m.isoBox(C - .85, 3.5, .02, C + .85, 5.2, .2, { top: '#d8c9ae', left: V, right: V }); for (const y of row(3.7, 5, 9)) m.draw('z', .2, [[C - .85, y], [C + .85, y]], 3); for (const x of [C - .8, C + .8]) { for (const y of row(3.56, 5.14, 6)) m.isoBox(x - .055, y - .055, .2, x + .055, y + .055, .72, V, { w: 2, cast: false }); m.isoBox(x - .035, 3.56, .42, x + .035, 5.14, .5, V, { w: 2, cast: false }); m.isoBox(x - .05, 3.5, .7, x + .05, 5.2, .79, V, { w: 2, cast: false }); for (const y of [3.56, 5.14]) m.ball(x, y, .86, .07, '#7d8a80'); }
      // the two torii, worn stone; the rope under the beam
      const T1 = 2.75; m.torii('y', T1, C, 2.35, 3.15, .17, '#bdb6a6', { up: .16, plaque: '#6f8f82', top: '#a8a192' }); m.isoBox(C - .24, T1 + .16, 2.02, C + .24, T1 + .26, 2.72, '#55796d', { w: 2, cast: false }); [...'玉作'].forEach((c, k) => m.sign('y', T1 + .27, C, 2.52 - k * .28, .2, c, { mat: '#dfe6dc' })); m.shimenawa(T1 + .2, C, 1.86, 2.5, .05, { turns: 7, mat: '#cdb98a', sag: .05, tassels: [-.72, .72], shide: [-.36, .36] }); for (const x of [-.72, .72]) m.loft(C + x * 1.2, T1 + .2, Iso.ring(0, 0, .08, 8), [[1.5, 1], [1.84, .4]], '#dccda9', { smooth: true, w: 2, cast: false });
      m.torii('y', 1.05, C, 1.6, 1.95, .1, '#c9c3b5', { up: .1 }); m.stoneLantern(C - 1.5, 1.7, 0, 1.3); m.stoneLantern(C + 1.55, 1.55, 0, 1.3); m.stoneLantern(C + 2.1, 3, 0, 1.45);
      // the hill: a terrace on old walls, the steps
      m.isoBox(-5.7, -6, 0, 5.7, -.7, P, { top: '#d9cfb9', left: ST, right: '#b3b795' }); for (const [a, b] of [[-5.7, C - 1], [C + 1, 5.7]]) ashlar(m, [[a, -.7, 0], [b, -.7, 0], [b, -.7, P], [a, -.7, P]], 5, WT); ashlar(m, [[5.7, -.7, 0], [5.7, -6, 0], [5.7, -6, P], [5.7, -.7, P]], 5, WT); m.onto(-5.7, -6, 5.7, -.7, P); m.steps('y', -.7, C - 1, C + 1, 0, 10, P / 10, 1.6, ST); m.rail([[C, .85, .17], [C, -.7, P]], .4, { gap: .55 }); m.lot([C - .8, -1.8, C + .8, -.7], 'paving', { z: P, w: 2 });
      // the main hall behind with its crossed boards; the hall of worship, grey roof, lattice, the rope
      m.isoBox(-3, -5.9, P, -.8, -4.9, P + 3.3, WD); m.hipRoof(-3, -5.9, -.8, -4.9, P + 3.3, 1.5, 'y', RF, { over: .6, ends: .3, hip: 0, sag: .3, gap: .26, eave: .12, wall: DK, rim: RM, cap: .12 }); m.chigi('y', C, -5.9, -4.95, P + 4.92, .7, RM);
      const X0 = -4.1, X1 = .3, Y0 = -4.4, Y1 = -2.7, Z = P + .22, T = P + 2.05; m.isoBox(X0 - .3, Y0 - .1, P, X1 + .3, Y1 + .75, Z, ST); m.isoBox(X0, Y0, Z, X1, Y1, T, WD);
      const lat = (s, c, a, b) => { m.rect(s, c, a, Z, b, Z + 1.15, warm('#5e4a3d'), { w: 2 }); m.light(s, c, [[a, Z + .03], [b, Z + .03], [b, Z + 1.1], [a, Z + 1.1]], .1 + .2 * m.rnd(), { soft: .6 }); for (const h of row(a, b, 6).slice(1, -1)) m.draw(s, c, [[h, Z], [h, Z + 1.15]], 3); for (const z of row(Z, Z + 1.15, 6).slice(1, -1)) m.draw(s, c, [[a, z], [b, z]], 3); };
      for (let k = 0; k < 5; k++) lat('y', Y1, X0 + .88 * k + .1, X0 + .88 * (k + 1) - .1); for (const y of [-4.2, -3.5]) lat('x', X1, y, y + .6); for (const x of row(X0 + .06, X1 - .06, 6)) m.rect('y', Y1, x - .07, Z, x + .07, T, DK, { w: 2 });
      m.hipRoof(X0, Y0, X1, Y1, T, .32, 'x', RF, { over: .78, top: .62, hip: 1, sag: .1, curl: .1, gap: .24, rim: RM, eave: .12, cap: 0, deck: RF }); m.isoBox(X0 + .3, Y0 + .3, T, X1 - .3, Y1 - .3, T + 1.02, { top: WD, left: '#efe9dc', right: '#efe9dc' }); for (const x of row(X0 + .36, X1 - .36, 6)) m.rect('y', Y1 - .3, x - .05, T + .3, x + .05, T + .86, DK, { w: 2 }); m.hipRoof(X0 + .3, Y0 + .3, X1 - .3, Y1 - .3, T + 1.02, 1.5, 'x', RF, { over: .7, hip: .35, sag: .34, curl: .18, gap: .24, wall: WD, rim: RM, cap: .18, eave: .14, set: .2 });
      for (const x of [C - 1.3, C + 1.3]) m.isoBox(x - .08, Y1 + .6, Z, x + .08, Y1 + .76, T - .12, WD, { w: 2 }); m.isoBox(C - 1.5, Y1 + .6, T - .3, C + 1.5, Y1 + .76, T - .14, DK, { w: 2 });
      m.shimenawa(Y1 + .98, C, T - .52, 2.2, .2, { turns: 2, lean: -.3, sag: .05, tassels: [-.45, 0, .45], shide: [-.22, .22], pole: T - .28 }); m.glow([C, Y1 + .9, T - .7], 1.3, .55, { core: false });
      // the wishing stone: round and dark before a tall slab, water led past it
      const W = 2.6, U = -2.6; m.lot(Iso.ring(W, U + .35, 1.15, 14, .85), '#b7ae98', { z: P, w: 2 }); m.extrude('y', [[W - .7, P], [W + .62, P], [W + .7, P + .9], [W + .35, P + 1.7], [W - .3, P + 1.8], [W - .72, P + 1.1]], U - .7, U - .45, '#a7a897', { w: 1 }); m.rect('y', U - .44, W - .16, P + .7, W + .16, P + 1.65, '#eeebe2', { w: 2 }); [...'玉大神'].forEach((c, k) => m.sign('y', U - .43, W, P + 1.47 - k * .28, .22, c, { mat: '#55695f' })); for (const [x, y, r, h] of [[W - .75, U + .5, .22, .2], [W + .8, U + .3, .24, .24], [W + .15, U + .85, .2, .14], [W - .3, U + .8, .2, .14]]) m.rock(x, y, P, r, h, '#9a9587');
      m.loft(W, U + .1, Iso.ring(0, 0, .55, 20, .5), [[P, .72], [P + .2, .95], [P + .45, 1], [P + .72, .82], [P + .92, .45], [P + .98, .1]], '#5b5552', { smooth: true }); { const R = Iso.ring(W, U + .1, .565, 24, .515).map(p => [...p, P + .5]); for (let i = 0; i < 24; i++) { const p = R[i], q = R[(i + 1) % 24]; if (p[0] - W + p[1] - U - .1 > -.12) m.beam(p, q, .055, '#dccda9', { w: 2 }); } } for (const [x, y] of [[W - .3, U + .55], [W + .12, U + .62], [W + .45, U + .42]]) m.shide(x, y, P + .46, .32);
      m.isoBox(W + 1.05, U + .1, P, W + 1.13, U + .18, P + 1.35, '#c9ab6c', { w: 2 }); m.isoBox(W + .95, U + .18, P + .75, W + 1.23, U + .22, P + 1.4, '#dcc59c', { w: 2 }); [...'願い石'].forEach((c, k) => m.sign('y', U + .23, W + 1.09, P + 1.24 - k * .19, .15, c, { mat: '#3a322d' })); m.glow([W, U + .8, P + .7], 1.2, .5, { core: false });
      // the woods, some of them turning
      for (const [x, y, h, r, k, c] of [[-5.2, -5.5, 4.4, .85, 'cone', '#7d9a77'], [-4.1, -5.6, 3.8, .85, 0, '#8aa873'], [.4, -5.6, 4.4, .9, 'cone', '#86a37c'], [1.6, -5.3, 3.7, .9, 0, '#8aa873'], [2.9, -5.4, 4.3, .85, 'cone', '#7d9a77'], [4, -5.2, 3.4, .85, 0, '#b7a75c'], [5.1, -5, 3.6, .75, 'cone', '#86a37c'], [5.1, -3.5, 2.8, .65, 0, '#c98a4e'], [-5.2, -3.4, 2.8, .65, 0, '#8aa873'], [-4.9, -1.5, 2.9, .5, 'cone', '#7d9a77'], [1.3, -1.6, 2.8, .5, 'cone', '#7d9a77']]) m.tree(x, y, P, h, r, { kind: k || undefined, mat: c });
      for (const [x, y, h, r, c] of [[-5.1, .6, 2.9, .75, '#8aa873'], [-5, 2.3, 2.4, .65, '#c98a4e'], [1.6, .4, 2.6, .7, '#8aa873'], [3.1, .7, 3, .8, '#b7a75c'], [4.7, .5, 2.8, .75, '#8aa873'], [2.6, 2.5, 2, .55, '#c98a4e'], [4.3, 2.6, 2.4, .7, '#8aa873']]) m.tree(x, y, 0, h, r, { mat: c }); for (const [x, y] of [[-3.9, .2], [.3, .2], [1.2, 2.9], [3.5, 3.1], [5.3, 3], [-4, 2.9]]) m.bush(x, y, .2, .36, .26, { mat: '#8ba676' });
      m.stand(C - .75, 3.25, 0, .56, '#e9e4dc', { hair: '#a98a6a' }); m.stand(C - .35, 3.2, 0, .6, '#33363d'); m.stand(C + .05, 3.3, 0, .58, '#4f5b66'); m.pool(C, 3, 1.7, .5);
      m.walker([[C + .4, 5.6], [C + .4, 4.9, .2], [C + .4, 3.6, .2], [C + .3, 2, 0], [C + .5, .95, 0], [C + .5, -.7, P], [C + .5, -1.5, P]], { s: .56, secs: 34 }); m.walker([[C + .6, -1.2, P], [1.4, -1.1, P], [2.5, -1.2, P]], { s: .56, coat: '#caa15a', secs: 20, from: .4 }); m.walker([[-5.4, 5.5], [5.4, 5.5]], { s: .56, coat: '#5f7a8c', secs: 34, from: .2 }); m.birds(-1, -1, 8.6, 3);
    },
  },

  /* Yuushien, the garden on Daikon Island in Lake Nakaumi, on an autumn evening when its maples are lit: stone steps between
     great rocks up to the Peony Kannon, grey stone on a lotus; on the right a waterfall over dark rock into the pond, and a
     red bridge over it. After dark the lamps on the ground turn the leaves red, amber and green. */
  yuushien: {
    seed: 70,
    build(m) {
      const ST = '#c3beb1', RK = ['#8f8982', '#7f7a76', '#a09a90'], V = '#cf5640', C = -2.1, P = 1.05, RED = warm('#cf5138', .3), OR = warm('#dd8845', .3), AM = warm('#e0b04c', .3), GR = warm('#8fb35f', .3), G2 = '#6f9069';
      m.slab(-5.7, -5.7, 5.7, 5.6, { mat: '#9db07c' }); m.lot([[C - 1, 5.6], [C + 1, 5.6], [C + 1, 2.2], [C - 1, 2.2]], '#d8cfbd', { w: 2 }); m.lot([[C + 1, 4.9], [.3, 4.9], [.3, 4.1], [C + 1, 4.1]], '#d8cfbd', { w: 0 }); for (let k = 0; k < 14; k++) m.lot(Iso.ring(C - .7 + 1.4 * m.rnd(), 2.5 + 2.9 * m.rnd(), .16 + .1 * m.rnd(), 7, .13 + .06 * m.rnd()), '#c5beaf', { w: 3 });
      // the terrace of the statue, held by rocks; the wide low steps
      m.prism([[-5.5, -5.5], [.6, -5.5], [.9, -3.6], [.3, -1.6], [C + 1.1, -.3], [C - 1.1, -.3], [-4.6, -.7], [-5.5, -1.8]], 0, P, { top: '#b3b98a', left: RK[0], right: RK[1] }, { w: 2 }); m.onto(-5.5, -5.5, .6, -.5, P); m.lot([C - 1, -2.6, C + 1, -.3], '#d8cfbd', { z: P, w: 0 }); m.steps('y', -.3, C - 1.1, C + 1.1, 0, 6, P / 6, 2.5, ST); for (let k = 0; k < 6; k++) for (const x of [-.6, -.1, .5]) m.draw('y', -.3 + 2.5 * (k + 1) / 6, [[C + x + .2 * m.rnd(), P * (5 - k) / 6], [C + x + .2, P * (6 - k) / 6]], 3);
      for (const [x, y, r, h, k] of [[C - 1.75, 1.9, .72, .95, 0], [C - 1.6, .6, .5, 1.05, 1], [C - 2.7, 1.1, .55, .7, 2], [C + 1.65, 1.3, .55, .9, 1], [C + 1.55, .2, .5, 1.15, 0], [C + 2.3, .6, .5, .7, 2], [-4.7, -.4, .5, .8, 0], [.7, -1.2, .55, 1, 1], [.95, -2.4, .5, .9, 2], [C + 1.5, 2.4, .35, .4, 2]]) m.rock(x, y, 0, r, h, RK[k]);
      // the Kannon: a lotus on a carved block, the robe, the arms round a peony, the high crown
      const S = '#c9cdbf', y = -3.3, s1 = warm(S, .35); m.isoBox(C - .75, y - .6, P, C + .75, y + .65, P + .18, ST, { w: 2 }); m.isoBox(C - .38, y - .3, P + .18, C + .38, y + .42, P + .42, ST, { w: 2 }); m.loft(C, y, Iso.ring(0, 0, 1, 24), [[P + .42, .34], [P + .52, .6], [P + .72, .72], [P + .8, .66]], s1, { smooth: true }); for (const a of row(-.5, 2.1, 8)) m.path([[C + .5 * Math.cos(a), y + .5 * Math.sin(a), P + .48], [C + .71 * Math.cos(a), y + .71 * Math.sin(a), P + .72]], 2);
      const z = P + .78; m.loft(C, y, Iso.ring(0, 0, 1, 24, .8), [[z, .44], [z + .12, .4], [z + .7, .33], [z + 1.15, .37], [z + 1.5, .36], [z + 1.78, .27], [z + 1.9, .13], [z + 2, .11]], s1, { smooth: true }); for (const [a, b, u, v] of [[.35, .35, 0, 1.1], [.9, .75, 0, 1.2], [1.45, 1.5, 0, 1], [1.9, 1.95, .1, 1.3]]) m.path([[C + .43 * Math.cos(a), y + .36 * Math.sin(a), z + u + .1], [C + .36 * Math.cos(b), y + .3 * Math.sin(b), z + v]], 3);
      for (const [x, e] of [[-.3, .1], [.3, .05]]) { m.beam([C + x, y + .1, z + 1.6], [C + x * .85, y + .36, z + 1.22], .16, s1, { w: 2 }); m.beam([C + x * .85, y + .36, z + 1.22], [C + x * .15, y + .44, z + 1.38 + e], .13, s1, { w: 2 }); } m.ball(C, y + .46, z + 1.52, .1, warm('#dfd9cf', .3)); m.loft(C, y, Iso.ring(0, 0, 1, 18), [[z + 1.95, .13], [z + 2.08, .19], [z + 2.24, .2], [z + 2.4, .16], [z + 2.62, .14], [z + 2.8, .05]], s1, { smooth: true }); m.patch('y', y + .21, Iso.ring(C, z + 2.18, .1, 10), warm('#dadccf', .3), { w: 0 }); for (const x of [-.045, .045]) m.draw('y', y + .22, [[C + x - .025, z + 2.2], [C + x + .025, z + 2.2]], 3); for (const x of [-.95, .95]) { m.isoBox(C + x - .12, y + .4, P, C + x + .12, y + .64, P + .4, ST, { w: 2 }); m.bush(C + x, y + .52, P + .52, .17, .13, { mat: '#d98aa0', plain: true }); }
      m.glow([C, y + .8, z + 1], 1.7, .5, { core: false, ry: 1.9 });
      // the waterfall over dark rock, the pond, the red bridge
      const Q = [[1.2, .6], [2.2, -.5], [3.5, -1], [5, -.6], [5.6, .4], [5.6, 4.1], [4.8, 4.9], [2.9, 4.7], [1.3, 3.8], [.8, 2.2]]; m.lot(Q.map(([x, w]) => [Math.min(5.7, x + (x - 3.4) * .09), w + (w - 1.9) * .08]), '#b9b2a2', { w: 2 }); m.lot(Q, 'water', { w: 1 }); for (const [x, w, r] of [[2.6, 1.4, .5], [4.3, 2.6, .6], [2.3, 3.2, .4]]) m.lot(Iso.ring(x, w, r, 14, r * .35), warm('#c98a6a', .3), { w: 0 });
      for (const [x, w, r, h, k] of [[2.2, -2.6, .8, 2.1, 1], [3, -2.9, .85, 2.9, 0], [4.9, -2.7, .85, 2.7, 1], [4.1, -3.2, .9, 3.2, 1], [5.2, -1.6, .55, 1.5, 0], [2.3, -1.5, .6, 1.2, 0], [3.05, -1.55, .42, .7, 2], [4.6, -1.35, .45, .7, 2]]) m.rock(x, w, 0, r, h, ['#77716c', '#67625f', '#8a847c'][k]); m.isoBox(3.3, -2.5, 0, 4.45, -1.75, 2.35, { top: '#7c7f6e', left: '#67625f', right: '#57524f' }); for (let k = 0; k < 9; k++) { const v = .2 + 1.9 * m.rnd(), h = 3.35 + .7 * m.rnd(); m.draw('y', -1.75, [[h, v], [h + .2 + .2 * m.rnd(), v + .08]], 3); }
      m.patch('y', -1.74, [[3.55, 0], [4.2, 0], [4.1, .9], [4.15, 1.6], [4.05, 2.37], [3.65, 2.37], [3.6, 1.5], [3.68, .8]], { t: '#f4f8f7', l: '#f4f8f7', r: '#f4f8f7', nt: '#c3d2dc', nl: '#c3d2dc', nr: '#c3d2dc' }, { w: 2 }); for (const x of [3.72, 3.82, 3.93, 4.02]) m.draw('y', -1.73, [[x, .1], [x + .02, 1.1], [x - .01, 2.2]], 3); m.lot(Iso.ring(3.88, -1.1, .55, 14, .4), '#eef5f4', { w: 2 }); for (const [x, w, zz, r, h] of [[3.42, -1.95, 2.2, .34, .42], [4.35, -2, 2.2, .36, .5], [3.36, -1.62, 0, .3, 1.5], [4.5, -1.62, 0, .34, 1.15]]) m.rock(x, w, zz, r, h, '#77716c'); for (const [x, w, zz] of [[3.3, -2.3, 2.75], [3.95, -2.5, 2.7], [4.5, -2.35, 2.85]]) m.bush(x, w, zz, .4, .3, { mat: AM }); m.ripples(3.2, -1.2, 4.5, -.4, 0, 7); m.ripples(1.4, .6, 5.2, 4.2, 0, 10); m.glow([3.9, -1.5, 1.1], 1.6, .5, { core: false });
      const B0 = 2.5, B1 = 3.25, arc = t => .12 + .62 * Math.sin(Math.PI * t), N = 12, bx = t => .5 + 5 * t; for (let k = 0; k < N; k++) { const a = k / N, b = (k + 1) / N; m.face([[bx(a), B0, arc(a)], [bx(b), B0, arc(b)], [bx(b), B1, arc(b)], [bx(a), B1, arc(a)]], '#cbb796', { both: true, w: 3 }); m.face([[bx(a), B1, arc(a) - .2], [bx(b), B1, arc(b) - .2], [bx(b), B1, arc(b)], [bx(a), B1, arc(a)]], V, { both: true, w: 0 }); } for (const w of [B0, B1]) { const pt = (t, u) => [bx(t), w, arc(t) + u]; for (let k = 0; k < N; k++) { m.beam(pt(k / N, .44), pt((k + 1) / N, .44), .1, V, { w: 3 }); m.beam(pt(k / N, .22), pt((k + 1) / N, .22), .07, V, { w: 3 }); } for (let k = 0; k <= 6; k++) { m.beam(pt(k / 6, 0), pt(k / 6, k % 6 ? .54 : .7), .12, V, { w: 2 }); } } m.path(Array.from({ length: N + 1 }, (_, k) => [bx(k / N), B1, arc(k / N) - .2]), 1); m.path(Array.from({ length: N + 1 }, (_, k) => [bx(k / N), B1, arc(k / N)]), 2);
      // rocks and clipped bushes round the pond, a wooden lantern with a roof
      for (const [x, w, r, h, k] of [[1, 1.3, .32, .4, 0], [.75, 3, .3, .32, 2], [1.9, 4.6, .34, .34, 1], [3.4, 5.1, .3, .28, 0], [4.6, 5.05, .26, .24, 2], [1.7, -.1, .4, .5, 1]]) m.rock(x, w, 0, r, h, RK[k]); for (const [x, w, r] of [[.4, .4, .42], [1.1, 4.6, .34], [2.7, 5.2, .32], [5.2, 5, .3], [-4.6, 4.4, .45], [-5, 3.4, .4], [-3.9, 5.1, .36]]) m.dome(x, w, r, 0, r * .8, '#8dab66', { w: 2 });
      m.isoBox(-.55, 3.05, 0, -.43, 3.17, .5, '#6b594c', { w: 2 }); m.isoBox(-.7, 2.9, .5, -.28, 3.32, .85, warm('#f3e3c0', .2), { w: 2 }); for (const [s, c, h] of [['y', 3.32, -.49], ['x', -.28, 3.11]]) m.light(s, c, [[h - .16, .55], [h + .16, .55], [h + .16, .81], [h - .16, .81]], .02); m.hipRoof(-.7, 2.9, -.28, 3.32, .85, .22, 'x', '#6b594c', { over: .16, hip: 0, gap: 0, eave: .05, cap: .03 }); m.glow([-.4, 3.3, .7], .9, .7);
      // the maples and their lamps on the ground
      for (const [x, w, zz, h, r, c] of [[-4.9, -5, P, 3.3, .95, AM], [-3.4, -5.2, P, 3.6, 1, OR], [-1, -5.2, P, 3.5, 1, RED], [.1, -4.9, P, 3.1, .85, OR], [-4.7, -2.9, P, 3.2, 1, RED], [-4.2, -1.3, P, 2.5, .8, OR], [-.2, -2.6, P, 2.7, .85, RED], [-4.9, 1.2, 0, 2.6, .85, GR], [-5, 2.7, 0, 2.2, .7, RED], [.5, -.3, 0, 2, .6, AM], [1.4, -4.6, 0, 3.6, .9, AM], [5.2, -4, 0, 3.4, .85, OR], [3.1, -4.6, 0, 3.7, .95, RED]]) { m.tree(x, w, zz, h, r, { mat: c, bark: '#7a5a49' }); m.glow([x + .15, w + .25, zz + h * .45], r * 1.25, .42, { core: false }); }
      cloudPine(m, 5.1, 1.2, 0, 1.9, { mat: G2, lean: -1 }); cloudPine(m, .2, 5, 0, 1.6, { mat: G2 }); m.tree(4.4, -5, 0, 3.4, .8, { mat: G2 });
      m.stand(C, 1.75, P * 1 / 6, .6, '#e0b77a'); m.stand(C - .35, 3.6, 0, .6, '#33363d'); m.stand(C + .1, 3.7, 0, .58, '#4f5b66'); m.stand(C + .45, 3.55, 0, .56, '#8a5b52'); m.pool(C, 3.2, 1.6, .4);
      m.walker([[C + .3, 5.4], [C + .4, 2.3], [C + .45, -.3, P], [C + .45, -2, P]], { s: .6, coat: '#5f7a8c', secs: 26 }); m.walker([[-.9, 4.5], [.3, 2.9, .1], [1.75, 2.9, .56], [3, 2.9, .74], [4.25, 2.9, .56], [5.4, 2.9, .13]], { s: .56, coat: '#caa15a', secs: 28, from: .4 });
    },
  },

  /* The garden of the Adachi Museum of Art, "a living painting": white sand and black pines, clipped azaleas round and low,
     dark rocks at the pond, a flat stone bridge, the tea house on the right; behind them lawns that run on into the real hills
     outside, with a waterfall 15 m high made there in 1978. People stand at its edge and take pictures; on the left a corner
     of the museum with a window that frames the garden. */
  adachi: {
    seed: 71,
    build(m) {
      const RK = ['#8a817c', '#79716e', '#9a918a'], AZ = ['#7fa455', '#8db062', '#739a50'], G = '#64875f', SA = '#f4efe3', TL = '#8b949b';
      m.slab(-5.9, -5.9, 5.9, 5.8, { mat: '#a9c07f' }); m.lot([[-5.9, 3.9], [5.9, 3.9], [5.9, 5.8], [-5.9, 5.8]], 'paving', { w: 2 }); m.grid(-5.9, 3.9, 5.9, 5.8, 0, .6);
      m.lot([[-4.6, 3.9], [-4.6, -.6], [-5.4, -2.2], [-4.4, -3.3], [-2.6, -3.2], [-1.4, -2.5], [.4, -2.8], [1.8, -3.3], [2.9, -2.8], [2.6, -1.4], [1.6, .3], [3, 1], [4.4, 1.2], [5.9, 1.6], [5.9, 3.9]], SA, { w: 2 });
      for (const y of [3.7, 3.55, 3.4]) m.path(Array.from({ length: 15 }, (_, i) => [-4.4 + 10.1 * i / 14, y + .05 * Math.sin(i * 1.3), 0]), 3); for (let k = 0; k < 40; k++) { const x = -4.2 + 6 * m.rnd(), y = -2.6 + 2.6 * m.rnd(); m.draw('z', 0, [[x, y], [x + .05, y]], 3); }
      // the hills outside: woods in rows, a bare cliff, the waterfall
      const hill = x => .5 + 2.5 * Math.exp(-(((x - 1.2) / 2.5) ** 2)) + .7 * Math.exp(-(((x + 4.2) / 1.6) ** 2)), GH = ['#7f9d68', '#8aa873', '#738f62', '#96ad6d', '#b09a56', '#7f9d68']; m.prism([[-5.9, -5.9], [5.9, -5.9], [5.9, -4.6], [3.8, -4.2], [.5, -4], [-3, -4.4], [-5.9, -4.5]], 0, .3, '#8aa873', { w: 2 });
      for (const [y, s, r] of [[-5.5, 1, .78], [-4.9, .62, .7], [-4.35, .2, .58]]) for (const x of row(-5.4, 5.4, y < -5 ? 13 : 14)) { const h = hill(x); if (y > -5.2 && x > .35 && x < 2.15) continue; for (let z = y < -5 ? .7 : .5; z < h * s + .5; z += .75) m.bush(x + (m.rnd() - .5) * .3, y, z, r * (.85 + .3 * m.rnd()), r * .72, { mat: GH[Math.floor(m.rnd() * 6)], plain: z < h * s - .3 }); }
      m.isoBox(.55, -5.1, 0, 1.95, -4.35, 2.35, { top: '#8aa873', left: '#cdb692', right: '#b39c7a' }); for (let k = 0; k < 16; k++) { const h = .65 + 1.1 * m.rnd(), z = .3 + 1.8 * m.rnd(); m.draw('y', -4.35, [[h, z], [h + .05, z + .14 + .16 * m.rnd()]], 3); } m.patch('y', -4.34, [[1.12, .3], [1.36, .3], [1.31, 1.4], [1.33, 2.35], [1.17, 2.35], [1.18, 1.3]], { t: '#f6faf9', l: '#f6faf9', r: '#f6faf9', nt: '#9fb2bf', nl: '#9fb2bf', nr: '#9fb2bf' }, { w: 2 }); m.draw('y', -4.33, [[1.24, .4], [1.25, 2.2]], 3); for (const [x, r] of [[.6, .52], [1.3, .55], [2.05, .52]]) m.bush(x, -4.75, 2.6, r, .4, { mat: GH[1] }); for (const [x, r] of [[.55, .4], [1.8, .42], [2.3, .42]]) m.bush(x, -4.15, .4, r, .36, { mat: GH[0] });
      // the lawns, soft and low
      for (const [x, y, r, h] of [[-3.1, -3.75, 1.1, .4], [3.6, -3.5, 1.3, .55], [-.6, -3.7, 1, .32]]) m.loft(x, y, Iso.ring(0, 0, r, 28, r * .55), [[0, 1], [h * .5, .84], [h * .85, .5], [h, .12]], '#a9cb74', { smooth: true, w: 2 });
      // the pond, its rocks, the clipped azaleas, the stone bridge
      const Q = [[-3.6, 1.9], [-2.4, .9], [-.6, .7], [.6, 1.1], [1.9, .8], [3.3, 1.3], [4.6, 1.7], [4.4, 2.6], [3, 2.7], [1.6, 3], [0, 2.6], [-1.4, 2.9], [-3, 2.8]]; m.lot(Q, { t: '#86adae', l: '#86adae', r: '#86adae', nt: '#2d4c63', nl: '#2d4c63', nr: '#2d4c63' }, { w: 1 }); for (const [x, y, a] of [[-2.2, 1.9, .3], [-1.7, 2.15, -.4], [.3, 1.9, .2], [1.1, 2.3, .8], [2.6, 1.9, -.2]]) { const c = Math.cos(a), s = Math.sin(a); m.lot([[-.2, 0], [-.05, -.07], [.13, -.03], [.22, -.08], [.2, .08], [.12, .03], [-.05, .07]].map(([p, q]) => [x + p * c - q * s, y + p * s + q * c]), a > 0 ? '#d9703f' : '#f3efe6', { w: 3 }); } m.ripples(-3, 1.2, 4, 2.5, 0, 9);
      for (const [x, y, r, h, k] of [[-3.7, 1.7, .4, .5, 0], [-2.9, 1, .42, .42, 1], [-1.35, .72, .42, .4, 2], [-.5, .6, .5, .56, 1], [1.9, .9, .3, .28, 2], [2.2, .7, .42, .52, 1], [3.5, 1.15, .4, .5, 0], [4.8, 1.55, .36, .4, 1], [4.6, 2.75, .34, .3, 2], [3.4, 2.95, .36, .3, 0], [1.4, 3.1, .3, .2, 1], [-.1, 2.75, .28, .18, 2], [-1.6, 3, .34, .22, 0], [-3.2, 2.85, .36, .3, 1], [-.5, 1.75, .34, .24, 0], [-1.6, -.6, .5, .55, 1], [-3.9, -1.5, .4, .5, 0], [.9, -1.4, .34, .34, 2]]) m.rock(x, y, 0, r, h, RK[k]);
      for (const [x, y, r, k] of [[-2.75, .45, .5, 0], [-2.05, .3, .42, 1], [.55, .3, .5, 1], [1.35, .35, .58, 0], [2.3, .15, .46, 2], [-3.3, 3.4, .46, 1], [-2.6, 3.5, .4, 0], [2.35, 3.4, .44, 1], [5.35, 2.3, .46, 2], [5.35, 2.95, .4, 1], [-4.75, -1.2, .42, 2]]) { m.dome(x, y, r, 0, r * .74, AZ[k], { n: 18, steps: 4 }); for (let i = 0; i < 5; i++) { const a = -.6 + 2.8 * m.rnd(), b = .35 + .8 * m.rnd(), q = d => [x + r * Math.cos(a + d) * Math.cos(b) * 1.01, y + r * Math.sin(a + d) * Math.cos(b) * 1.01, r * .74 * Math.sin(b) + .01]; m.path([q(0), q(.12)], 3); } }
      m.isoBox(2.75, 1, .12, 3.15, 2.95, .26, '#c3beb4', { w: 1 });
      // the pines on the sand
      for (const [x, y, h, q] of [[-3.5, -1.7, 2, 1], [-2.5, -2.4, 1.4, -1], [-.5, -2, 1.1, 1], [.4, -2.5, .85, -1], [2, -2.4, 1.2, 1], [-.2, -1.1, .7, -1], [5.4, .5, 1.7, -1]]) cloudPine(m, x, y, 0, h, { mat: G, lean: q });
      // the tea house: dark walls, paper windows, a wide tiled roof, its name over the door
      const X0 = 3.2, X1 = 5, Y0 = -2.4, Y1 = -.7, H = 1.65; m.isoBox(X0 - .3, Y0, 0, X1 + .3, Y1 + .45, .16, '#c3beb4', { w: 2 }); m.isoBox(X0, Y0, .16, X1, Y1, H, '#5d504a'); m.windowBand('y', Y1, X0 + .12, .5, X0 + .85, 1.3, { n: 3, bars: [.33, .66], deep: .03, wall: '#5d504a', glass: '#efe8d6', shine: false, late: .05 }); m.rect('y', Y1, X0 + 1, .16, X1 - .15, 1.3, '#3d3430', { w: 2 }); m.light('y', Y1, [[X0 + 1.04, .2], [X1 - .19, .2], [X1 - .19, 1.26], [X0 + 1.04, 1.26]], .1, { soft: .6 }); m.windowBand('x', X1, Y0 + .3, .5, Y1 - .25, 1.3, { n: 4, bars: [.33, .66], deep: .03, wall: '#5d504a', glass: '#efe8d6', shine: false, late: .2 }); m.hipRoof(X0, Y0, X1, Y1, H, .95, 'x', TL, { over: .55, hip: .45, sag: .15, gap: .2, wall: '#efe9dc', cap: .12, eave: .1 }); m.isoBox(3.95, Y1 + .46, H - .22, 4.6, Y1 + .52, H + .02, '#6b594c', { w: 2, cast: false }); m.sign('y', Y1 + .53, 4.27, H - .1, .17, '清風', { mat: '#efe6d2' }); m.glow([4.4, Y1 + .4, .9], .9, .5, { core: false }); for (const [x, y] of [[4.3, .1], [4.1, .5], [3.8, .85]]) m.lot(Iso.ring(x, y, .2, 9, .15), '#c3beb4', { w: 2 });
      // a corner of the museum, its window frames the garden
      const W = -4.75; m.isoBox(-5.9, .9, 0, W, 5.2, 2.1, '#efe9dc'); m.rect('x', W, .9, 0, 5.2, .3, '#8a7565', { w: 2 }); m.windowBand('x', W, 1.3, .45, 3.9, 1.65, { n: 1, deep: .06, wall: '#efe9dc', frame: '#6b594c', late: .05 }); m.windowBand('y', 5.2, -5.6, .4, -5.05, 1.6, { n: 1, deep: .05, wall: '#efe9dc', late: .05 }); m.hipRoof(-5.9, .9, W, 5.2, 2.1, .7, 'y', TL, { over: .3, ends: .3, hip: 0, gap: .22, wall: '#efe9dc', cap: .1 }); m.lamp('x', W, 4.4, 1.55);
      // people at the edge of the garden with their phones up
      m.rail([[-4.5, 4.05, 0], [5.8, 4.05, 0]], .28, { gap: .7 }); for (const [x, c, h, p] of [[-2.9, '#3b3a42', '#2f2a28', 1], [-2.4, '#d9b9bd', '#b9a578'], [-1.95, '#33363d', '#3a4050', 1], [-1.5, '#454b63', '#2c2b30'], [.3, '#8a5b52', '#4d413b'], [.75, '#5f7a8c', '#4d413b', 1], [2.9, '#d9c9a6', '#8d8276'], [3.3, '#4f5b66', '#4d413b']]) m.stand(x, 4.45 + .1 * m.rnd(), 0, .66, c, { hair: h, paper: p }); m.pool(-2, 4.6, 1.6, .4); m.pool(1.5, 4.6, 1.6, .4); m.glow([-1, -.5, .4], 3, .3, { core: false, ry: 1.5 }); m.glow([1.3, -4.2, 1], 1.2, .35, { core: false });
      m.walker([[-4.4, 5.35], [5.6, 5.35]], { s: .66, secs: 30 }); m.walker([[5.5, 4.9], [-4.2, 5]], { s: .66, coat: '#caa15a', secs: 34, from: .5 }); m.walker([[5.4, 4.8], [4.7, 4.6], [1.5, 4.7]], { s: .66, coat: '#5f7a8c', secs: 22, from: .3 }); m.birds(1, -4, 5.6, 4);
    },
  },
};

/* A building's drawing (iso-svg.js draw), made once: it takes 10 to 70 ms on a computer, more on a phone. Every size and
   every state (by day, at night, lines only) is the same drawing. o: shiba (out for a walk this week), notes (home: one
   book on the wall for each) */
const drawn = new Map();
function drawingOf(scene, o = {}) {
  const key = scene + (o.shiba ? ' shiba' : '');
  if (!drawn.has(key)) {
    const s = SCENES[scene], m = new Iso.Model(s.seed);
    s.build(m, { notes: [], ...o });
    drawn.set(key, Iso.draw(m));
  }
  return drawn.get(key);
}
