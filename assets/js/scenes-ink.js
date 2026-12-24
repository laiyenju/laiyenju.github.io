'use strict';
// flags: a band for each stripe from the top, and the canton (mark)
const US = { bands: ['#b8474a', '#f3efe6', '#b8474a', '#f3efe6', '#b8474a'], mark: '#3f5684' };
const row = (a, b, n) => Array.from({ length: n }, (_, k) => n < 2 ? (a + b) / 2 : a + (b - a) * k / (n - 1));
// a room lit from inside: its colours turn warm after dark, not to slate like the outside
const warm = (() => {
  const px = h => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16)), to = c => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
  const mixed = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t), kept = {};
  return hex => {
    if (kept[hex]) return kept[hex];
    const l = px(hex), t = mixed(l, [252, 247, 236], .3), r = mixed(l, [58, 50, 50], .17), lamp = [232, 160, 92], night = c => to(mixed(c.map(v => v * .8), lamp, .3));
    return (kept[hex] = { l: hex, t: to(t), r: to(r), nl: night(l), nt: night(t), nr: night(r.map(v => v * .92)) });
  };
})();
const INK = {
  /* The office: a five-storey Taipei walk-up (the design sheet, Option B). In front (+y) two bays of windows with brick
     between the floors, over a glass ground floor and its canopy; on the right (+x) smaller windows, air conditioners, a
     drain pipe, and a steel Z stair up to the stair house. On the roof hedges, a pergola with a table, a water tank. */
  studio: {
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
