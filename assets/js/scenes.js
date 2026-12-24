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
