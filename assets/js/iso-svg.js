/* Every building on the site is drawn here: ink lines and flat washes, in one true 30° isometric projection, as an SVG.
   scenes.js says what a building is made of (boxes, windows, trees); this file works out what can be seen of it.

     const drawing = Iso.draw(model)          the picture: { svg, w, h, … } (see draw, at the end)
     Iso.cast(svgElement, drawing, sx, sy)    turns its shadow to the sun (every frame of a rewind)
     Iso.play(svgElement)                     starts what moves in it (people, the Shiba); nothing with reduced motion

   The picture always has the same four groups, one over the other (colours and states: assets/css/iso.css):
     1 iso-shadow   what it casts on the ground, and the warm light around it at night
     2 iso-fills    the washes: walls, glass, roofs, leaves (and the shadow where it falls on the building's own ground)
     3 iso-lights   the lit windows and lamps, clear by day
     4 iso-strokes  the ink, over everything
   The ink is on top, so nothing painted under it could hide a line that is behind a wall. Each line is therefore cut
   here, exactly, to the parts that can be seen (hideLines), and only those are written: in the timeline, where the
   washes are the page's own colour, no line shows through a wall.

   Ground units: +x goes down to the right, +y down to the left, z up. Seen from the +x, +y corner, so every building
   shows three faces: its top, its left face (+y, in the light) and its right face (+x, a step darker). */
'use strict';
const Iso = (() => {
  const C = Math.cos(Math.PI / 6);
  // where a point lands on the page (u to the right, v down, in ground units) and how near it is to us (d: larger is nearer)
  const U = (x, y) => (x - y) * C, V = (x, y, z) => (x + y) / 2 - z;
  const proj = p => ({ u: U(p[0], p[1]), v: V(p[0], p[1], p[2]), d: p[0] + p[1] + p[2] });

  /* ---------- colours ---------- */
  const hex = h => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16));
  const toHex = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const blend = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
  const lum = c => (c[0] * .3 + c[1] * .59 + c[2] * .11) / 255;
  /* A material has three faces by day (t top, l left, r right) and by night (nt, nl, nr). These are the ones of the
     design sheet; any other colour is made from one hex (paintOf): its own colour is the left face. */
  const MATS = {
    concrete: { t: '#EFEAE0', l: '#E6DFD1', r: '#D2C9B8', nt: '#333E4D', nl: '#26303D', nr: '#1D2530' },
    brick:    { t: '#DDA48E', l: '#D18B73', r: '#B8735C', nt: '#313A49', nl: '#222B3A', nr: '#1A212E' },
    glass:    { t: '#A9BFC7', l: '#93AEB8', r: '#849FAA', nt: '#33465A', nl: '#2A3A4B', nr: '#223040' },
    shine:    { t: '#B8CAD0', l: '#A3BAC3', r: '#93ACB6', nt: '#3B4F63', nl: '#314355', nr: '#2A3A4A' },
    leaf:     { t: '#93AB87', l: '#859E7A', r: '#647D5B', nt: '#456260', nl: '#3C5654', nr: '#2A3F40' },
    iron:     { t: '#7E848B', l: '#666C73', r: '#4A5056', nt: '#414C5A', nl: '#333E4B', nr: '#262F3A' },
    steel:    { t: '#E2E1DB', l: '#D3D2CB', r: '#A6A7A4', nt: '#66748A', nl: '#56647A', nr: '#36414F' },
    wood:     { t: '#BE8A6B', l: '#A9735A', r: '#8A5B45', nt: '#544A49', nl: '#443C3D', nr: '#322D32' },
    slab:     { t: '#DED7CA', l: '#C3BAAB', r: '#AAA192', nt: '#2F3946', nl: '#242C38', nr: '#1B222C' },
    paving:   { t: '#E7E0D3', l: '#CFC6B6', r: '#B9AF9E', nt: '#35404E', nl: '#28313D', nr: '#1E2631' },
    road:     { t: '#B9B5AD', l: '#A29E96', r: '#8B8780', nt: '#29323E', nl: '#212833', nr: '#19202A' },
    grass:    { t: '#A9BA94', l: '#8DA27B', r: '#71865F', nt: '#36504C', nl: '#2B403E', nr: '#203130' },
    water:    { t: '#A9C6CC', l: '#8FB0B8', r: '#7A9AA3', nt: '#2C4458', nl: '#233749', nr: '#1B2B3A' },
    soil:     { t: '#A98F78', l: '#93795F', r: '#78624D', nt: '#3A3A3F', nl: '#2E2E34', nr: '#232429' },
    door:     { t: '#A3A7A9', l: '#8F9497', r: '#7D8285', nt: '#33404E', nl: '#2A3542', nr: '#222B36' },
    white:    { t: '#F7F4EC', l: '#EFEBE1', r: '#D6D0C3', nt: '#3B4757', nl: '#2D3846', nr: '#222B37' },
  };
  const SLATE = { t: hex('#333E4D'), l: hex('#26303D'), r: hex('#1D2530') };
  const paints = new Map();
  // a paint: one colour by day and one by night (kept once, so equal ones are the same object)
  function paint(d, n) {
    const key = d + n;
    if (!paints.has(key)) paints.set(key, { d, n, key });
    return paints.get(key);
  }
  const made = new Map();
  function matOf(m) {
    if (typeof m !== 'string') return m;
    if (!made.has(m)) {
      if (m[0] !== '#') { if (!MATS[m]) throw new Error('no material called ' + m); made.set(m, { ...MATS[m], key: m }); }
      else {
        // washed like the rest of the sheet: the top warmed by the paper, the right face a step into the shade
        const l = hex(m), t = blend(l, [252, 247, 236], .32), r = blend(l, [58, 56, 66], .19), o = { l: m, t: toHex(t), r: toHex(r), key: m };
        for (const [k, c] of [['t', t], ['l', l], ['r', r]]) o['n' + k] = toHex(blend(SLATE[k].map(v => v * (.66 + .4 * lum(c))), c.map(v => v * .42), .3));
        made.set(m, o);
      }
    }
    return made.get(m);
  }
  // the face of a material that looks along n (a unit normal): walls that turn away go from the left face's colour to the right's
  function paintOf(m, n) {
    m = matOf(m);
    if (m.d) return m; // a paint already
    if (n[2] > .985) return paint(m.t, m.nt);
    let s = Math.atan2(n[0], n[1]) / (Math.PI / 2); // 0 the left face, 1 the right one
    s = Math.max(-.35, Math.min(1.35, Math.round(s * 5) / 5));
    const up = Math.round(Math.max(0, n[2]) ** 1.5 * 5) / 5;
    const day = blend(blend(hex(m.l), hex(m.r), s), hex(m.t), up), night = blend(blend(hex(m.nl), hex(m.nr), s), hex(m.nt), up);
    return paint(toHex(day), toHex(night));
  }
  const flat = (d, n) => { const m = matOf(d); return n ? paint(d, n) : paint(m.l, m.nl); };

  /* ---------- flat geometry (convex polygons on the page: arrays of [u, v]) ---------- */
  const area = P => { let a = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) a += (P[j][0] - P[i][0]) * (P[j][1] + P[i][1]); return a / 2; };
  const wind = P => area(P) < 0 ? P.slice().reverse() : P; // all turned the same way
  // the part of P on the inner side of the line a → b (`off`: moved in by that much)
  function cutBy(P, a, b, keepIn = true) {
    const nx = a[1] - b[1], ny = b[0] - a[0], c = nx * a[0] + ny * a[1], s = keepIn ? 1 : -1, out = [];
    for (let i = 0; i < P.length; i++) {
      const p = P[i], q = P[(i + 1) % P.length], dp = s * (nx * p[0] + ny * p[1] - c), dq = s * (nx * q[0] + ny * q[1] - c);
      if (dp >= -1e-9) out.push(p);
      if ((dp > 1e-9 && dq < -1e-9) || (dp < -1e-9 && dq > 1e-9)) { const t = dp / (dp - dq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    }
    return out;
  }
  // both must be wound the same way (wind)
  function meet(A, B) { for (let i = 0; i < B.length && A.length > 2; i++) A = cutBy(A, B[i], B[(i + 1) % B.length]); return A.length > 2 ? A : null; }
  // A without B: convex pieces
  function without(A, B) {
    const out = [];
    for (let i = 0; i < B.length; i++) {
      const a = B[i], b = B[(i + 1) % B.length], away = cutBy(A, a, b, false);
      if (away.length > 2 && Math.abs(area(away)) > 1e-4) out.push(away);
      A = cutBy(A, a, b);
      if (A.length < 3) break;
    }
    return out;
  }
  function hull(pts) {
    pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const half = list => { const h = []; for (const p of list) { while (h.length > 1 && (h[h.length - 1][0] - h[h.length - 2][0]) * (p[1] - h[h.length - 2][1]) - (h[h.length - 1][1] - h[h.length - 2][1]) * (p[0] - h[h.length - 2][0]) <= 1e-12) h.pop(); h.push(p); } h.pop(); return h; };
    return wind(half(pts).concat(half(pts.reverse())));
  }
  const box2 = P => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of P) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return [x0, y0, x1, y1]; };
  const apart = (a, b) => a[0] >= b[2] - 1e-6 || b[0] >= a[2] - 1e-6 || a[1] >= b[3] - 1e-6 || b[1] >= a[3] - 1e-6;

  // the same "random" numbers every time, so a building is the same on every visit
  const dice = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

  /* ================= a model: what a building is made of =================
     Lines: w 1 is the main outline, 2 a detail, 3 the faintest grain, 4 seen only in the line drawing (round a painted mark), 0 none.
     Walls are named by the way they look: 'y' is the left face (y = c, across it x), 'x' the right face (x = c, across it y). */
  class Model {
    constructor(seed = 7) {
      this.faces = []; this.edges = new Map(); this.casts = []; this.catch = []; this.lights = []; this.glows = []; this.signs = []; this.life = []; this.layers = [];
      this.rnd = dice(seed); this.seq = 0; this.fine = 1e-4; this.foot = null; this.ground = null;
    }
    /* what is there only after dark ('night') or only by day ('day'): a rite in the evening, people on a beach by day. fn draws it
       with a Model of its own, which is laid over the rest: nothing of the rest may stand in front of it */
    only(when, fn) { const l = new Model(this.layers.length * 17 + 5); fn(l); this.layers.push({ when, m: l }); return this; }
    // a little nearer than what it is laid on: windows on a wall, a rug on a floor, in the order they are drawn
    // (a model of thousands of parts sets `fine` to a smaller step: what it lays on a wall late would come through a roof before it)
    lift() { return ++this.seq * this.fine; }

    /* ---- the two things everything is made of ---- */
    // a flat convex face from points in space. o: w (its outline: a number, or one for each side), on (laid on another face),
    // both (it has no back), out (which way its front looks, when the order of the points does not say)
    face(pts, mat, o = {}) {
      const a = pts[0]; let n = null;
      for (let i = 1; i + 1 < pts.length && !n; i++) {
        const b = pts[i], c = pts[i + 1], p = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], q = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        const x = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], L = Math.hypot(...x);
        if (L > 1e-9) n = x.map(v => v / L);
      }
      if (!n) return null;
      if (o.out && n[0] * o.out[0] + n[1] * o.out[1] + n[2] * o.out[2] < 0) n = n.map(v => -v);
      let turn = n[0] + n[1] + n[2];
      if (o.both && turn < 0) { n = n.map(v => -v); turn = -turn; }
      if (turn < 1e-6) return null; // it looks away from us
      const k = n[0] * a[0] + n[1] * a[1] + n[2] * a[2], up = o.on ? this.lift() : o.bias || 0;
      const plane = [-3 * (n[0] - n[1]) / (2 * C * turn), -(n[0] + n[1] - 2 * n[2]) / turn, 3 * k / turn + up];
      const f = this.raw(pts.map(p => [U(p[0], p[1]), V(p[0], p[1], p[2])]), plane, mat === null ? null : mat.d ? mat : paintOf(mat, n), { on: !!o.on, key: [...n, k].map(v => Math.round(v * 1e3)).join() });
      if (o.w) pts.forEach((p, i) => { const w = Array.isArray(o.w) ? o.w[i] : o.w; if (w) this.edge(p, pts[(i + 1) % pts.length], w, f, up); });
      return f;
    }
    // the same, given on the page: polygon [[u, v]…] and how near it is, d = a·u + b·v + c
    raw(poly, plane, pt, o = {}) {
      poly = wind(poly);
      const f = { poly, box: box2(poly), plane, paint: pt, seq: ++this.seq, on: o.on, key: o.key || 'page' + this.seq, shape: o.shape, hides: o.hides !== false, group: o.group };
      this.faces.push(f);
      return f;
    }
    // a line in space. It is seen wherever nothing is nearer; owner: the face it bounds (two walls that continue each other have no line between them)
    edge(p, q, w = 2, owner = null, bias = 0) {
      const a = proj(p), b = proj(q); a.d += bias; b.d += bias;
      this.line2(a, b, w, owner);
    }
    line2(a, b, w, owner) {
      if (Math.hypot(a.u - b.u, a.v - b.v) < 1e-4) return;
      const id = s => `${Math.round(s.u * 500)},${Math.round(s.v * 500)},${Math.round(s.d * 200)}`, A = id(a), B = id(b), key = A < B ? A + '|' + B : B + '|' + A;
      const e = this.edges.get(key);
      if (!e) this.edges.set(key, { a, b, w, owners: owner ? [owner] : [] });
      else { if (w < e.w) e.w = w; if (owner) e.owners.push(owner); else e.owners = []; }
    }
    // a line through points in space, laid on what is under it
    path(pts, w = 2, close = false) { const up = this.lift(); for (let i = 0; i + 1 < pts.length + (close ? 1 : 0); i++) this.edge(pts[i], pts[(i + 1) % pts.length], w, null, up + 2e-3); return this; }

    /* ---- solids ---- */
    // mat: a material, or { t, l, r } with one for each face
    isoBox(x0, y0, z0, x1, y1, z1, mat, o = {}) {
      const w = o.w == null ? 1 : o.w, m = typeof mat === 'object' && (mat.top || mat.left || mat.right) ? mat : { top: mat, left: mat, right: mat };
      if (m.top) this.face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], m.top, { w });
      if (m.left) this.face([[x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]].reverse(), m.left, { w, both: true });
      if (m.right) this.face([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], m.right, { w, both: true });
      if (o.cast !== false) this.casts.push([[[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z0, z1]);
      return this;
    }
    box(...a) { return this.isoBox(...a); }
    // any plan ([[x, y]…], also not convex) from z0 up to z1. o.smooth: no line between its sides (curved walls); o.roof false: open at the top
    prism(plan, z0, z1, mat, o = {}) {
      const w = o.w == null ? 1 : o.w, m = typeof mat === 'object' && (mat.top || mat.left) ? mat : { top: mat, left: mat };
      plan = area(plan) < 0 ? plan.slice().reverse() : plan;
      const N = plan.length, z = typeof z1 === 'function' ? z1 : () => z1, zb = typeof z0 === 'function' ? z0 : () => z0;
      const seen = plan.map((p, i) => { const q = plan[(i + 1) % N]; return this.face([[...p, zb(...p)], [...q, zb(...q)], [...q, z(...q)], [...p, z(...p)]], m.left, { both: false }); });
      if (o.roof !== false) for (const t of ears(plan)) this.face(t.map(p => [...p, z(...p)]), m.top);
      if (w) for (let i = 0; i < N; i++) {
        const p = plan[i], q = plan[(i + 1) % N], before = seen[(i + N - 1) % N], here = seen[i];
        if (o.roof !== false || here) this.edge([...p, z(...p)], [...q, z(...q)], w, here || null);
        if (here) this.edge([...p, zb(...p)], [...q, zb(...q)], w, here);
        if ((before || here) && (!o.smooth || !before || !here)) this.edge([...p, zb(...p)], [...p, z(...p)], w, before && here ? null : null);
      }
      if (o.cast !== false) this.casts.push([hull(plan), typeof z0 === 'function' ? 0 : z0, Math.max(...plan.map(p => z(...p)))]);
      return this;
    }
    // a round tower: 32 sides, its two outer lines exactly where it turns away from us
    cyl(x, y, r, z0, z1, mat, o = {}) { return this.prism(ring(x, y, r, o.n || 32, o.ry), z0, z1, mat, { smooth: true, ...o }); }
    /* rings of one shape over another (a dome, a cone, a spire): levels [[z, scale, dx, dy]…] of `plan` around (x, y); dx, dy: how
       far that ring is moved, for a body that leans or bends. o.along 'x': it lies on its side (a horse's body), so its levels
       are [x, scale, dy, dz], and (x, y) and plan are then (y, z) */
    loft(x, y, plan, levels, mat, o = {}) {
      const at = k => { const [c, s, dx = 0, dy = 0] = levels[k]; return plan.map(p => { const a = x + dx + p[0] * s, b = y + dy + p[1] * s; return o.along === 'x' ? [c, a, b] : [a, b, c]; }); }, N = plan.length, w = o.w == null ? 1 : o.w;
      plan = area(plan) < 0 ? plan.slice().reverse() : plan;
      const rows = levels.map((_, k) => at(k)), seen = [];
      for (let k = 0; k + 1 < rows.length; k++) for (let i = 0; i < N; i++) {
        const j = (i + 1) % N, quad = [rows[k][i], rows[k][j], rows[k + 1][j], rows[k + 1][i]];
        seen.push(this.face(levels[k + 1][1] < 1e-6 ? quad.slice(0, 3) : levels[k][1] < 1e-6 ? [quad[0], quad[2], quad[3]] : quad, mat));
      }
      const f = (k, i) => k < 0 || k >= rows.length - 1 ? undefined : seen[k * N + (i + N) % N];
      for (let k = 0; k < rows.length && w; k++) for (let i = 0; i < N; i++) {
        const up = f(k, i), down = f(k - 1, i), side = f(k, i - 1);
        // round a level: where one side can be seen and the other cannot, at its foot, and at the levels named in o.rings
        if ((!!up !== !!down && (up !== undefined || down !== undefined)) || (o.rings && o.rings.includes(k) && (up || down))) if (levels[k][1] > 1e-6) this.edge(rows[k][i], rows[k][(i + 1) % N], !!up !== !!down ? w : 2, null, 1e-3);
        // up the sides: the outline, and the ribs (every o.ribs-th)
        if (k < rows.length - 1 && (!!up !== !!side || (up && (!o.smooth || (o.ribs && i % o.ribs === 0))))) this.edge(rows[k][i], rows[k + 1][i], !!up !== !!side ? w : 2, null, 1e-3);
      }
      const top = levels[levels.length - 1];
      if (top[1] > 1e-6) this.face(rows[rows.length - 1], o.top || mat);
      if (o.cast !== false && !o.along) for (let k = 0; k + 1 < levels.length; k++) this.casts.push([hull(rows[k].map(p => [p[0], p[1]])), levels[k][0], levels[k + 1][0]]);
      return this;
    }
    dome(x, y, r, z, h, mat, o = {}) {
      const n = o.steps || 6, lv = []; for (let k = 0; k <= n; k++) { const a = k / n * Math.PI / 2; lv.push([z + h * Math.sin(a), k === n ? (o.open || 0) : Math.max(o.open || 0, Math.cos(a))]); }
      return this.loft(x, y, ring(0, 0, r, o.n || 32), lv, mat, { smooth: true, ...o });
    }
    // a roof with a ridge along 'x' or 'y' over a rectangle; over: how far it hangs past the walls
    gable(x0, y0, x1, y1, z, h, along, mat, o = {}) {
      const v = o.over || 0, W = o.wall || 'concrete', w = o.w == null ? 1 : o.w;
      if (along === 'x') {
        const m = (y0 + y1) / 2, s = h / ((y1 - y0) / 2) * v;
        this.face([[x1, y0, z], [x1, y1, z], [x1, m, z + h]], W, { both: true, w: [w, 0, 0] });
        this.face([[x0 - v, y1 + v, z - s], [x1 + v, y1 + v, z - s], [x1 + v, m, z + h], [x0 - v, m, z + h]], mat, { both: true, w });
        this.face([[x0 - v, y0 - v, z - s], [x1 + v, y0 - v, z - s], [x1 + v, m, z + h], [x0 - v, m, z + h]], mat, { w }); // seen only when it is not too steep
        if (this.faces.length) { this.edge([x1 + v, y0 - v, z - s], [x1 + v, m, z + h], w); this.edge([x0 - v, m, z + h], [x1 + v, m, z + h], w); }
      } else {
        const m = (x0 + x1) / 2, s = h / ((x1 - x0) / 2) * v;
        this.face([[x0, y1, z], [x1, y1, z], [m, y1, z + h]], W, { both: true, w: [w, 0, 0] });
        this.face([[x1 + v, y0 - v, z - s], [x1 + v, y1 + v, z - s], [m, y1 + v, z + h], [m, y0 - v, z + h]], mat, { both: true, w });
        this.face([[x0 - v, y0 - v, z - s], [x0 - v, y1 + v, z - s], [m, y1 + v, z + h], [m, y0 - v, z + h]].reverse(), mat, { w });
        this.edge([x0 - v, y1 + v, z - s], [m, y1 + v, z + h], w); this.edge([m, y0 - v, z + h], [m, y1 + v, z + h], w);
      }
      if (o.cast !== false) this.casts.push([[[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z, z + h * .8]);
      return this;
    }
    /* A profile drawn on a wall ('y': [[x, z]…], 'x': [[y, z]…]) and pushed through from c0 to c1: a curved roof, a
       splayed leg, a leaning wall, an awning. o.smooth: no lines between its sides where they turn gently */
    extrude(side, profile, c0, c1, mat, o = {}) {
      const w = o.w == null ? 1 : o.w, m = typeof mat === 'object' && (mat.side || mat.end) ? mat : { side: mat, end: mat };
      const Q = area(profile) < 0 ? profile.slice().reverse() : profile, N = Q.length, y = side === 'y';
      const at = (p, c) => y ? [p[0], c, p[1]] : [c, p[0], p[1]], dir = Q.map((p, i) => { const q = Q[(i + 1) % N], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / L, -(q[0] - p[0]) / L]; });
      // which of the two normals points out of the profile
      const sign = area(Q) > 0 ? 1 : -1, seen = Q.map((p, i) => { const q = Q[(i + 1) % N], n = dir[i].map(v => v * sign); return this.face([at(p, c0), at(q, c0), at(q, c1), at(p, c1)], (m.sides && m.sides[i]) || m.side, { out: y ? [n[0], 0, n[1]] : [0, n[0], n[1]] }); });
      const ends = ears(Q).map(t => this.face(t.map(p => at(p, c1)), m.end, { out: y ? [0, 1, 0] : [1, 0, 0] }));
      if (w) Q.forEach((p, i) => {
        const j = (i + N - 1) % N, bend = Math.abs(dir[i][0] * dir[j][1] - dir[i][1] * dir[j][0]) > .5 || dir[i][0] * dir[j][0] + dir[i][1] * dir[j][1] < 0;
        this.edge(at(p, c1), at(Q[(i + 1) % N], c1), w, ends.length === 1 ? ends[0] : null);
        if (seen[i]) this.edge(at(p, c0), at(Q[(i + 1) % N], c0), w, seen[i]);
        if ((seen[i] || seen[j]) && (!o.smooth || bend || !seen[i] || !seen[j])) this.edge(at(p, c0), at(p, c1), w);
      });
      if (o.cast !== false) { const h = Q.map(p => p[0]), z = Q.map(p => p[1]), a = Math.min(...h), b = Math.max(...h); this.casts.push([y ? [[a, c0], [b, c0], [b, c1], [a, c1]] : [[c0, a], [c1, a], [c1, b], [c0, b]], Math.min(...z), Math.max(...z)]); }
      return this;
    }
    /* A tiled roof with a ridge along 'x' or 'y', the lines of its tiles and a ridge cap. o: over (how far it hangs past the
       walls), gap (between two lines), wall (its gable ends), clip [c, f]: the ends cut back as on a Japanese hipped gable,
       c along the ridge and f of the way down */
    tileRoof(x0, y0, x1, y1, z, h, along, mat, o = {}) {
      z += .025; // a hair over its walls: their top edge is not a line across the tiles
      const X = along === 'x', v = o.over || 0, w = o.w == null ? 1 : o.w, P = (a, b, k) => X ? [a, b, k] : [b, a, k], [a0, a1, b0, b1] = X ? [x0, x1, y0, y1] : [y0, y1, x0, x1];
      const m = (b0 + b1) / 2, half = (b1 - b0) / 2, s = h / half, e0 = a0 - v, e1 = a1 + v, foot = z - s * v, run = half + v, [c, f] = o.clip || [0, 0], fall = f * run, zc = z + h - s * fall;
      // the gable wall under the end that looks at us
      this.face([P(a1, b0, z), P(a1, b1, z), P(a1, m + Math.min(half, fall), Math.min(z + h, z + h - s * fall)), ...(f ? [P(a1, m - Math.min(half, fall), z + h - s * fall)] : [])], o.wall || 'concrete', { both: true, w: [w, 0, 0, 0] });
      const side = k => f ? [P(e0, m + k * run, foot), P(e1, m + k * run, foot), P(e1, m + k * fall, zc), P(e1 - c, m, z + h), P(e0 + c, m, z + h), P(e0, m + k * fall, zc)] : [P(e0, m + k * run, foot), P(e1, m + k * run, foot), P(e1, m, z + h), P(e0, m, z + h)];
      const up = X ? k => [0, k, 1] : k => [k, 0, 1];
      for (const k of [1, -1]) this.face(side(k), mat, { out: up(k), w });
      if (f) for (const [e, i] of [[e1, e1 - c], [e0, e0 + c]]) this.face([P(e, m - fall, zc), P(e, m + fall, zc), P(i, m, z + h)], mat, { out: P(e - i, 0, c), w });
      // the edge towards us has a thickness
      for (const q of f ? [[P(e1, m + run, foot), P(e1, m + fall, zc)], [P(e1, m + fall, zc), P(e1, m - fall, zc)], [P(e1, m - fall, zc), P(e1, m - run, foot)]] : [[P(e1, m + run, foot), P(e1, m, z + h)], [P(e1, m, z + h), P(e1, m - run, foot)]]) this.face([q[0], q[1], [q[1][0], q[1][1], q[1][2] - .1], [q[0][0], q[0][1], q[0][2] - .1]], this.tone(mat, X ? 'r' : 'l'), { both: true, w: 2 });
      this.face([P(e0, m + run, foot), P(e1, m + run, foot), P(e1, m + run, foot - .1), P(e0, m + run, foot - .1)], this.tone(mat, X ? 'l' : 'r'), { both: true, w: 2 });
      const n = Math.max(2, Math.round((e1 - e0) / (o.gap || .3))), lift = 3e-3;
      for (let i = 1; i < n; i++) { const a = e0 + (e1 - e0) * i / n, t = f ? Math.min(1, Math.min(a - e0, e1 - a) / c) : 1, q = fall * (1 - t); for (const k of [1, -1]) this.edge(P(a, m + k * run, foot), P(a, m + k * q, z + h - s * q), 3, null, lift); }
      if (o.cap !== false) { const t = o.cap || .07, A = P(e0 + c, m - t, z + h - t * .5), B = P(e1 - c, m + t, z + h + t * 1.6); this.isoBox(...A, ...B, mat, { w: 2, cast: false }); }
      if (o.cast !== false) this.casts.push([[P(e0, m - run), P(e1, m - run), P(e1, m + run), P(e0, m + run)].map(q => [q[0], q[1]]), z, z + h * .4], [[P(e0 + c, m - half * .3), P(e1 - c, m - half * .3), P(e1 - c, m + half * .3), P(e0 + c, m + half * .3)].map(q => [q[0], q[1]]), z, z + h]);
      return this;
    }
    /* A roof with hips, straight or as on a temple: hollow slopes, lifted corners, and a gable over the hips (irimoya). The
       ridge runs along 'x' or 'y'. o: over (how far it hangs past the walls; ends: past the two ends, if not as far), hip (how far up the slope its ends are hipped:
       0 a plain gable, 1 to the ridge), sag (how hollow its slopes are, 0 to .6), curl (how far its corners lift), gap
       (between two lines of tiles; 0: none), eave (how thick its edge is), wall (the gable), top (0 to 1: cut flat at that
       height of the slope, a mansard), cap (how high its ridge stands; 0: none), horn (how far the ends of the ridge rise over it;
       horns: their material), rim (the material of its edge and ridge), set (how far its gable stands back from its edge).
       h: from the walls' top to the ridge (or to the flat top) */
    hipRoof(x0, y0, x1, y1, z, h, along, mat, o = {}) {
      const X = along === 'x', v = o.over || 0, w = o.w == null ? 1 : o.w, P = (a, b, k) => X ? [a, b, k] : [b, a, k], u = o.ends == null ? v : o.ends, [a0, a1, b0, b1] = X ? [x0 - u, x1 + u, y0 - v, y1 + v] : [y0 - u, y1 + u, x0 - v, x1 + v];
      const R = (b1 - b0) / 2, m = (b0 + b1) / 2, S = (o.top || 1) * R, g = Math.min((o.hip == null ? .5 : o.hip) * R, S, (a1 - a0) / 2), sag = o.sag || 0, curl = o.curl || 0, th = o.eave == null ? .1 : o.eave, rim = o.rim || mat, bend = sag || curl;
      const p = t => t * (1 - sag) + sag * t * t, H = h / (1 - p(v / S)), foot = z + .06 + curl * .35 - H * p(v / S), D = Math.min(R, (a1 - a0) / 2) * .95;
      const rise = (d, s) => foot + H * p(s / S) + curl * Math.max(0, 1 - d / D) ** 2 * Math.max(0, 1 - s / D);
      const slope = (k, a, s) => P(a, m + k * (R - s), rise(Math.min(a - a0, a1 - a), s)), end = (e, b, s) => P(e > 0 ? a1 - s : a0 + s, b, rise(Math.min(b - b0, b1 - b), s));
      const cuts = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n), rows = [...(g ? cuts(0, g, bend ? 3 : 1) : [0]), ...(S - g > 1e-6 ? cuts(g, S, bend ? 4 : 1).slice(1) : [])], N = curl ? 10 : 1, T = cuts(0, 1, N).map(t => (1 - Math.cos(t * Math.PI)) / 2), up = .02;
      const tilt = H / S, paint = (a, b) => paintOf(mat, [...(X ? [a, b] : [b, a]).map(q => q * tilt), 1].map(q => q / Math.hypot(tilt, 1))), ink = (Q, w, k = up) => Q.slice(1).forEach((q, i) => this.edge(Q[i], q, w, null, k));
      const cell = (Q, pt, out) => this.face(Q.filter((q, i) => Math.hypot(...q.map((v, j) => v - Q[(i + 1) % Q.length][j])) > 1e-6), pt, { out }), strip = (Q, t, pt, out) => { Q.slice(1).forEach((q, i) => this.face([Q[i], q, [q[0], q[1], q[2] - t], [Q[i][0], Q[i][1], Q[i][2] - t]], pt, { out })); ink(Q.map(q => [q[0], q[1], q[2] - t]), 2); };
      const A = s => a0 + Math.min(s, g), B = s => a1 - Math.min(s, g), n = Math.max(2, Math.round((a1 - a0) / (o.gap || .3))), k2 = Math.max(2, Math.round((b1 - b0) / (o.gap || .3))), upTo = t => [...rows.filter(s => s < t - 1e-6), t];
      for (const k of [-1, 1]) {
        for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < N; i++) { const [s, r] = [rows[j], rows[j + 1]], at = (s, t) => slope(k, A(s) + (B(s) - A(s)) * t, s); cell([at(s, T[i]), at(s, T[i + 1]), at(r, T[i + 1]), at(r, T[i])], paint(0, k), P(0, k, 1)); }
        if (o.gap !== 0) for (let i = 1; i < n; i++) { const a = a0 + (a1 - a0) * i / n, d = Math.min(a - a0, a1 - a); ink(upTo(d < g ? d : S).map(s => slope(k, a, s)), 3, .07); }
        if (k > 0 || tilt * (1 - sag) < 1) ink(T.map(t => slope(k, a0 + (a1 - a0) * t, 0)), w);
        for (const e of [-1, 1]) ink(rows.map(s => slope(k, e > 0 ? B(s) : A(s), s)), w);
      }
      if (g) for (const e of [-1, 1]) {
        for (let j = 0; rows[j] < g - 1e-6; j++) for (let i = 0; i < N; i++) { const [s, r] = [rows[j], rows[j + 1]], at = (s, t) => end(e, b0 + s + (b1 - b0 - 2 * s) * t, s); cell([at(s, T[i]), at(s, T[i + 1]), at(r, T[i + 1]), at(r, T[i])], paint(e, 0), P(e, 0, 1)); }
        if (o.gap !== 0) for (let i = 1; i < k2; i++) { const b = b0 + (b1 - b0) * i / k2; ink(upTo(Math.min(g, b - b0, b1 - b)).map(s => end(e, b, s)), 3, .07); }
        if (e > 0 || tilt * (1 - sag) < 1) ink(T.map(t => end(e, b0 + (b1 - b0) * t, 0)), w); if (S - g > 1e-6) ink([end(e, b0 + g, g), end(e, b1 - g, g)], 2);
      }
      // the gable over the hips that looks at us, its boards and its edge; the edge of the eaves
      if (S - g > 1e-6 && !o.top) {
        const c = a1 - g, G = rows.filter(s => s > g - 1e-6), set = o.set || .1, q = (k, s, t) => { const r = slope(k, c, s); return P(c - t, m + k * (R - s), r[2]); };
        for (let j = 0; j + 1 < G.length; j++) cell([q(-1, G[j], set), q(1, G[j], set), q(1, G[j + 1], set), q(-1, G[j + 1], set)], o.wall || 'concrete', P(1, 0, 0));
        if (g) this.face([q(-1, g, set), q(1, g, set), q(1, g, 0), q(-1, g, 0)], mat, { out: [0, 0, 1] });
        for (const k of [-1, 1]) strip(G.map(s => slope(k, c, s)), .13, this.tone(rim, X ? 'r' : 'l'), P(1, 0, 0));
      }
      if (th) { strip(T.map(t => slope(1, a0 + (a1 - a0) * t, 0)), th, this.tone(rim, X ? 'l' : 'r'), P(0, 1, 0)); if (g) strip(T.map(t => end(1, b0 + (b1 - b0) * t, 0)), th, this.tone(rim, X ? 'r' : 'l'), P(1, 0, 0)); }
      const top = z + h + .02;
      if (o.top) { const Q = [P(A(S), m - R + S, top), P(B(S), m - R + S, top), P(B(S), m + R - S, top), P(A(S), m + R - S, top)]; this.face(Q, o.deck || mat, { out: [0, 0, 1], w }); }
      else if (a1 - a0 - 2 * g > .05 && o.cap !== 0) { const t = .07, k = o.cap || .16; this.isoBox(...P(a0 + g, m - t, top - .04), ...P(a1 - g, m + t, top + k), rim, { w: 2, cast: false }); if (o.horn) for (const a of [a0 + g, a1 - g - t * 2]) this.isoBox(...P(a, m - t * 1.6, top), ...P(a + t * 2, m + t * 1.6, top + k + o.horn), o.horns || rim, { w: 2, cast: false }); }
      else if (g) ink([slope(1, A(S), S), slope(1, B(S), S)], w);
      if (o.cast !== false) { const box = (d, lo, hi) => this.casts.push([[P(a0 + Math.min(d, g), b0 + d), P(a1 - Math.min(d, g), b0 + d), P(a1 - Math.min(d, g), b1 - d), P(a0 + Math.min(d, g), b1 - d)].map(q => [q[0], q[1]]), lo, hi]); box(0, z - .1, z + .1); box(R * .35, z, z + h * .5); if (!o.top) box(R * .75, z, z + h); else box(S, z, z + h); }
      return this;
    }
    /* A roofed walk between two points of its floor, [x, y, z] each (it may climb): posts on both sides, a ridge along the middle.
       o: w (its width), h (floor to eaves), r (eaves to ridge), over, gap (between two posts), deep (how far the floor's edge
       goes down), post, floor, rail (its height), wall (a solid wall instead of posts), line (between two lines of tiles) */
    gallery(p, q, mat, o = {}) {
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], N = d[0] >= d[1] ? [-d[1], d[0]] : [d[1], -d[0]], W = (o.w || .9) / 2, H = o.h || 1.2, r = o.r || .36, v = o.over || .22, deep = o.deep || .12, post = o.post || 'wood';
      const at = (t, k, z) => [p[0] + (q[0] - p[0]) * t + N[0] * k, p[1] + (q[1] - p[1]) * t + N[1] * k, p[2] + (q[2] - p[2]) * t + z], e = .12 / L, far = d[0] + d[1] > 0 ? 1 : 0, ends = [...d.map(k => k * (far ? 1 : -1)), 0];
      const quad = (P, m, out, w = 2, x = {}) => this.face(P, m, { out, w, ...x }), g = Math.max(1, Math.round(L / (o.gap || .8)));
      quad([at(0, -W, 0), at(1, -W, 0), at(1, W, 0), at(0, W, 0)], o.floor || post, [0, 0, 1]); quad([at(0, W, 0), at(1, W, 0), at(1, W, -deep), at(0, W, -deep)], o.floor || post, [...N, 0]); quad([at(far, W, 0), at(far, -W, 0), at(far, -W, -deep), at(far, W, -deep)], o.floor || post, ends);
      if (o.wall) quad([at(0, W, 0), at(1, W, 0), at(1, W, H), at(0, W, H)], o.wall, [...N, 0]);
      for (let i = 0; i <= g; i++) for (const k of [-1, 1]) this.beam(at(i / g, k * W, -deep), at(i / g, k * W, H - .1), o.t || .09, post, { w: 2 });
      if (o.rail) for (const k of [-1, 1]) this.rail([at(0, k * W, 0), at(1, k * W, 0)], o.rail, { gap: .4, mid: true });
      const f = z => H - r / W * v + z; this.beam(at(0, W, H - .14), at(1, W, H - .14), .09, post, { w: 2 });
      for (const k of [-1, 1]) { quad([at(-e, k * (W + v), f(0)), at(1 + e, k * (W + v), f(0)), at(1 + e, 0, H + r), at(-e, 0, H + r)], mat, [N[0] * k * r / W, N[1] * k * r / W, 1], 1); const c = Math.max(2, Math.round(L / (o.line || .26))); for (let i = 1; i < c; i++) this.edge(at(i / c, k * (W + v), f(0)), at(i / c, 0, H + r), 3, null, .01); }
      quad([at(-e, W + v, f(0)), at(1 + e, W + v, f(0)), at(1 + e, W + v, f(-.08)), at(-e, W + v, f(-.08))], this.tone(mat, N[1] > N[0] ? 'l' : 'r'), [...N, 0]);
      const E = far ? 1 + e : -e; quad([at(E, -W, H), at(E, W, H), at(E, 0, H + r - .02)], o.end || post, ends); this.beam(at(E, W + v, f(-.02)), at(E, 0, H + r), .1, mat, { w: 2 }); this.beam(at(E, -W - v, f(-.02)), at(E, 0, H + r), .1, mat, { w: 2 }); this.beam(at(-e, 0, H + r + .03), at(1 + e, 0, H + r + .03), .11, mat, { w: 2 });
      const b = [at(0, -W - v, 0), at(1, -W - v, 0), at(1, W + v, 0), at(0, W + v, 0)].map(c => [c[0], c[1]]), z = Math.min(p[2], q[2]) + H; this.casts.push([b, z, Math.max(p[2], q[2]) + H + r * .6]);
      return this;
    }
    // a natural stone: r is half its width, h its height
    rock(x, y, z, r, h, mat = '#b8a88f', o = {}) {
      const plan = Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2, k = r * (.8 + this.rnd() * .34); return [k * Math.cos(a), k * (o.deep || .78) * Math.sin(a)]; });
      return this.loft(x, y, hull(plan), [[z, .88], [z + h * .32, 1], [z + h * .72, .82], [z + h * .94, .46], [z + h, 0]], mat, { smooth: true, w: o.w || 2, cast: o.cast });
    }
    // steps up to a wall, `n` of them, from h0 to h1 along it; the lowest reaches `out` past it
    steps(side, c, h0, h1, z, n, rise, out, mat, o = {}) {
      const g = o.in || 0;
      for (let k = 0; k < n; k++) { const e = c + out * (n - k) / n, a = h0 + g * k, b = h1 - g * k; this.isoBox(...(side === 'y' ? [a, c, z + k * rise, b, e, z + (k + 1) * rise] : [c, a, z + k * rise, e, b, z + (k + 1) * rise]), mat, { w: 2, cast: k === n - 1 }); }
      return this;
    }
    // a bar of thickness t between two points, turned to us: legs, pipes, braces, handrails too thick for a line
    beam(p, q, t, mat, o = {}) {
      const a = proj(p), b = proj(q), L = Math.hypot(b.u - a.u, b.v - a.v); if (L < 1e-6) return this;
      if (t < .075) { this.edge(p, q, o.w || (t < .045 ? 2 : 1), null, .03); return this; } // too thin for two lines: one
      const nu = -(b.v - a.v) / L * t / 2, nv = (b.u - a.u) / L * t / 2, g = (b.d - a.d) / (L * L), A = g * (b.u - a.u), B = g * (b.v - a.v), D = a.d - A * a.u - B * a.v + .02;
      const P = [[a.u + nu, a.v + nv], [b.u + nu, b.v + nv], [b.u - nu, b.v - nv], [a.u - nu, a.v - nv]], pt = o.paint || paintOf(mat, o.n || [.5, .87, 0]);
      const f = this.raw(P, [A, B, D], pt);
      if (o.w !== 0) P.forEach((s, i) => { if (o.open && i % 2) return; const e = P[(i + 1) % 4], d = c => A * c[0] + B * c[1] + D; this.line2({ u: s[0], v: s[1], d: d(s) }, { u: e[0], v: e[1], d: d(e) }, o.w || 2, null); });
      return f && this;
    }
    // a lit or painted ball
    ball(x, y, z, r, mat, o = {}) {
      const c = proj([x, y, z]), R = r * 1.2247, P = []; for (let i = 0; i < 20; i++) P.push([c.u + R * Math.cos(i * Math.PI / 10), c.v + R * Math.sin(i * Math.PI / 10)]);
      this.raw(P, [0, 0, c.d + r], flat(mat));
      P.forEach((s, i) => { const e = P[(i + 1) % 20]; this.line2({ u: s[0], v: s[1], d: c.d + r }, { u: e[0], v: e[1], d: c.d + r }, o.w || 2, null); });
      return this;
    }

    /* ---- on a wall ('y' or 'x' at c) or on the ground ('z'), measured across it (h) and up it (z) ---- */
    at(side, c, h, z) { return side === 'y' ? [h, c, z] : side === 'x' ? [c, h, z] : [h, z, c]; }
    // a painted patch, of any shape. pts [[h, z]…], or a rectangle h0, z0, h1, z1
    patch(side, c, pts, mat, o = {}) {
      if (!isConvex(pts)) { for (const t of ears(area(pts) < 0 ? pts.slice().reverse() : pts)) this.patch(side, c, t, mat); if (o.w) this.draw(side, c, pts, o.w, true); return null; }
      return this.face(pts.map(p => this.at(side, c, p[0], p[1])), mat, { on: true, both: true, w: o.w || 0 });
    }
    rect(side, c, h0, z0, h1, z1, mat, o) { this.patch(side, c, [[h0, z0], [h1, z0], [h1, z1], [h0, z1]], mat, o); return this; }
    draw(side, c, pts, w = 2, close = false) { return this.path(pts.map(p => this.at(side, c, p[0], p[1])), w, close); }
    /* A window, or a band of them: a hole in the wall, its glass set back (deep), with its jamb and sill to be seen.
       o: n panes across, rows, bars (heights of cross bars, 0 to 1), deep, lit (false, or how likely each pane is lit),
          late (0 to 1: how late in the dusk its light comes on), glass, wall (the reveal's material), sill, frame, shine */
    windowBand(side, c, h0, z0, h1, z1, o = {}) {
      const n = o.n || 1, r = o.deep == null ? .1 : o.deep, wall = matOf(o.wall || 'concrete'), g = matOf(o.glass || 'glass'), y = side === 'y';
      const pane = y ? paint(g.l, g.nl) : paint(g.r, g.nr), hi = matOf(o.shineMat || 'shine'), gleam = y ? paint(hi.l, hi.nl) : paint(hi.r, hi.nr);
      this.rect(side, c, h0, z0, h1, z1, pane);
      const a = h0 + r, b = z0 + r, W = h1 - a, H = z1 - b, step = (h1 - h0) / n;
      // the light on the glass: a slanting streak, narrow, on every other pane or so
      if (o.shine !== false) for (let k = 0; k < n; k++) {
        if (n > 1 && (k + (o.odd || 0)) % 3 === 1) continue;
        const p = Math.max(a, h0 + k * step + r), q = Math.min(h1, h0 + (k + 1) * step + r), w = q - p, s = Math.min(H * .55, w * .7), x = p + w * .12;
        if (w < .12) continue;
        const cut = P => { P = wind(P); return meet(P, wind([[p, b], [q, b], [q, z1], [p, z1]])); };
        for (const [from, wide] of [[0, .3], [.42, .1]]) { const P = cut([[x + w * from, b], [x + w * (from + wide), b], [x + w * (from + wide) + s, z1], [x + w * from + s, z1]]); if (P) this.patch(side, c, P, gleam); }
      }
      if (r > 0) {
        const j = y ? paint(wall.r, wall.nr) : paint(wall.l, wall.nl);
        this.patch(side, c, [[h0, z0], [a, b], [a, z1], [h0, z1]], j);
        this.patch(side, c, [[h0, z0], [h1, z0], [h1, b], [a, b]], paint(wall.t, wall.nt));
        this.draw(side, c, [[a, z1], [a, b], [h1, b]], 2);
      }
      for (let k = 1; k < n; k++) { const h = h0 + k * step + r; if (h < h1 - .02) this.draw(side, c, [[h, b], [h, z1]], 2); }
      const rows = o.bars || Array.from({ length: (o.rows || 1) - 1 }, (_, k) => (k + 1) / o.rows);
      for (const t of rows) this.draw(side, c, [[a, b + H * t], [h1, b + H * t]], 2);
      this.draw(side, c, [[h0, z0], [h1, z0], [h1, z1], [h0, z1]], o.w || 2, true);
      if (o.sill) { const t = o.sill === true ? .07 : o.sill, [x0, y0, x1, y1] = y ? [h0 - t, c, h1 + t, c + t] : [c, h0 - t, c + t, h1 + t]; this.isoBox(x0, y0, z0 - t, x1, y1, z0, wall, { w: 2, cast: false }); }
      if (o.lit !== false) {
        const chance = o.lit == null || o.lit === true ? 1 : o.lit, late = o.late == null ? this.rnd() : o.late;
        // neighbours that are both lit are one light
        let from = null;
        for (let k = 0; k <= n; k++) {
          const on = k < n && this.rnd() < chance, p = Math.max(a, h0 + k * step + r);
          if (on && from == null) from = p;
          if (!on && from != null) { const e = k === n ? h1 : Math.min(h1, p); if (e - from > .02) this.light(side, c, [[from, b], [e, b], [e, z1], [from, z1]], late); from = null; }
        }
      }
      return this;
    }
    /* A glass wall: floors × panes, with its own lights. o: floors, n panes, glass, band (the height of the solid part of
       each floor, 0 to 1, in the material o.wall), lit (how likely a pane is lit), run (lit panes come in runs of about this many),
       wf, wn (the pen for its floors and its mullions; wf 0: no line between the floors) */
    curtain(side, c, h0, z0, h1, z1, o = {}) {
      const F = o.floors || 10, n = o.n || 6, g = matOf(o.glass || 'glass'), y = side === 'y', dz = (z1 - z0) / F, dh = (h1 - h0) / n, up = o.band || 0;
      this.rect(side, c, h0, z0, h1, z1, y ? paint(g.l, g.nl) : paint(g.r, g.nr));
      const hi = matOf(o.shineMat || 'shine');
      if (o.shine !== false) for (const [t, w] of [[.12, .1], [.3, .035]]) { const s = Math.min(h1 - h0, (z1 - z0) * .5) * .5, P = [[h0 + (h1 - h0) * t, z0], [h0 + (h1 - h0) * (t + w), z0], [Math.min(h1, h0 + (h1 - h0) * (t + w) + s), z1], [Math.min(h1, h0 + (h1 - h0) * t + s), z1]]; this.patch(side, c, P, y ? paint(hi.l, hi.nl) : paint(hi.r, hi.nr)); }
      if (up) for (let k = 0; k < F; k++) this.rect(side, c, h0, z0 + k * dz, h1, z0 + (k + up) * dz, o.wall || 'concrete');
      if (o.wf !== 0) for (let k = 1; k < F; k++) this.draw(side, c, [[h0, z0 + k * dz], [h1, z0 + k * dz]], o.wf || 2);
      if (up) for (let k = 0; k < F; k++) this.draw(side, c, [[h0, z0 + (k + up) * dz], [h1, z0 + (k + up) * dz]], o.wf || 2);
      for (let i = 1; i < n; i++) if (up) for (let k = 0; k < F; k++) this.draw(side, c, [[h0 + i * dh, z0 + (k + up) * dz], [h0 + i * dh, z0 + (k + 1) * dz]], o.wn || 2); else this.draw(side, c, [[h0 + i * dh, z0], [h0 + i * dh, z1]], o.wn || 2);
      this.draw(side, c, [[h0, z0], [h1, z0], [h1, z1], [h0, z1]], o.w || 2, true);
      if (o.lit !== 0) for (let k = 0; k < F; k++) {
        const p = o.lit == null ? .7 : o.lit, run = o.run || 3; let from = null, on = this.rnd() < p;
        for (let i = 0; i <= n; i++) {
          if (i && this.rnd() < 1 / run) on = this.rnd() < p;
          if (i < n && on && from == null) from = i;
          if ((i === n || !on) && from != null) { this.light(side, c, [[h0 + from * dh, z0 + (k + up) * dz + .02], [h0 + i * dh, z0 + (k + up) * dz + .02], [h0 + i * dh, z0 + (k + 1) * dz], [h0 + from * dh, z0 + (k + 1) * dz]], this.rnd()); from = null; }
        }
      }
      return this;
    }
    // a window or an opening with a round top (z1: the top of the arch). o: n panes, bars, lit, glass, deep, w; o.fan: rays in the arch
    archWindow(side, c, h0, z0, h1, z1, o = {}) {
      const r = (h1 - h0) / 2, m = (h0 + h1) / 2, zs = z1 - r * (o.rise || 1), arc = (rr, k = 12) => Array.from({ length: k + 1 }, (_, i) => { const a = i / k * Math.PI; return [m + rr * Math.cos(a), zs + rr * (o.rise || 1) * Math.sin(a)]; });
      const g = matOf(o.glass || 'glass'), wall = matOf(o.wall || 'concrete'), y = side === 'y', d = o.deep == null ? .07 : o.deep, P = [[h0, z0], [h1, z0], ...arc(r)];
      this.patch(side, c, P, y ? paint(g.l, g.nl) : paint(g.r, g.nr));
      if (d) { this.patch(side, c, [[h0, z0], [h0 + d, z0 + d], [h0 + d, zs], [h0, zs]], y ? paint(wall.r, wall.nr) : paint(wall.l, wall.nl)); this.patch(side, c, [[h0, z0], [h1, z0], [h1, z0 + d], [h0 + d, z0 + d]], paint(wall.t, wall.nt)); }
      if (o.frame) this.draw(side, c, [[h0 - o.frame, z0], ...arc(r + o.frame).reverse(), [h1 + o.frame, z0]], 2);
      const n = o.n || 1; for (let i = 1; i < n; i++) { const h = h0 + (h1 - h0) * i / n, t = (h - m) / r; this.draw(side, c, [[h, z0 + d], [h, zs + r * (o.rise || 1) * Math.sqrt(Math.max(0, 1 - t * t))]], 2); }
      for (const t of o.bars || []) this.draw(side, c, [[h0 + d, z0 + (zs - z0) * t], [h1, z0 + (zs - z0) * t]], 2);
      if (o.fan) for (let i = 1; i < 6; i++) { const a = i / 6 * Math.PI; this.draw(side, c, [[m, zs], [m + r * Math.cos(a), zs + r * Math.sin(a)]], 2); }
      this.draw(side, c, P, o.w || 2, true);
      if (o.lit !== false) this.light(side, c, [[h0 + d, z0 + d], [h1, z0 + d], ...arc(r - .01)], o.late == null ? this.rnd() * .6 : o.late);
      return this;
    }
    // bare concrete, as it came out of its forms: the joints between the panels, four tie holes in each. skip(h, z): no hole there
    formwork(side, c, a, b, z0, z1, skip) {
      const nx = Math.max(1, Math.round((b - a) / 1.2)), nz = Math.max(1, Math.round((z1 - z0) / 1.05)), w = (b - a) / nx, h = (z1 - z0) / nz;
      for (let i = 1; i < nx; i++) this.draw(side, c, [[a + i * w, z0], [a + i * w, z1]], 3);
      for (let k = 1; k < nz; k++) this.draw(side, c, [[a, z0 + k * h], [b, z0 + k * h]], 3);
      for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) for (const [p, q] of [[.25, .25], [.75, .25], [.25, .75], [.75, .75]]) { const x = a + (i + p) * w, z = z0 + (k + q) * h; if (skip && skip(x, z)) continue; this.draw(side, c, [[x - .025, z], [x + .025, z]], 2); }
      return this;
    }
    /* A hole cut into flat ground or a flat roof at height z, seen from above: a sunken court. plan: convex; deep: how far
       down its floor is. o: wall, floor, rim (how wide its edge is), edge (the edge's material), lit (how late its light
       comes on; false: none), soft (how strong that light is), w (the pen between its walls: 0 for a round one). Gives at(x, y, up): where a point over its floor is seen on
       the plane of the hole, to draw what stands in it. */
    well(plan, z, deep, o = {}) {
      const P = wind(plan), N = P.length, mid = P.reduce((s, p) => [s[0] + p[0] / N, s[1] + p[1] / N], [0, 0]);
      const inward = i => { const a = P[i], b = P[(i + 1) % N], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let n = [(a[1] - b[1]) / L, (b[0] - a[0]) / L]; if ((mid[0] - a[0]) * n[0] + (mid[1] - a[1]) * n[1] < 0) n = [-n[0], -n[1]]; return n; };
      if (o.rim) this.patch('z', z, P.map((p, i) => { const m = inward((i + N - 1) % N), n = inward(i), k = o.rim / (1 + m[0] * n[0] + m[1] * n[1]); return [p[0] - (m[0] + n[0]) * k, p[1] - (m[1] + n[1]) * k]; }), this.tone(o.edge || o.wall || 'concrete', 't'), { w: 2 });
      const down = p => [p[0] + deep, p[1] + deep], floor = meet(P.map(down), P);
      if (floor) this.patch('z', z, floor, this.tone(o.floor || 'paving', 't'), { w: 2 });
      P.forEach((a, i) => { const b = P[(i + 1) % N], n = inward(i); if (n[0] + n[1] < 1e-6) return; const seen = meet(wind([a, b, down(b), down(a)]), P); if (seen) this.patch('z', z, seen, paintOf(o.wall || 'concrete', [...n, 0]), { w: o.w == null ? 2 : o.w }); });
      if (floor && o.lit !== false) this.light('z', z, floor, o.lit == null ? .3 : o.lit, { soft: o.soft || .7 });
      this.draw('z', z, P, 1, true);
      return (x, y, up = 0) => [x + deep - up, y + deep - up];
    }
    // columns: a round shaft on each point, with a square foot and head
    columns(pts, r, z0, z1, mat, o = {}) {
      const t = o.cap == null ? r * .7 : o.cap;
      for (const [x, y] of pts) {
        if (t) this.isoBox(x - r * 1.3, y - r * 1.3, z0, x + r * 1.3, y + r * 1.3, z0 + t, mat, { w: 2, cast: false });
        this.cyl(x, y, r, z0 + t, z1 - t, mat, { n: 16, w: 2, cast: o.cast === true });
        if (t) this.isoBox(x - r * 1.3, y - r * 1.3, z1 - t, x + r * 1.3, y + r * 1.3, z1, mat, { w: 2, cast: false });
      }
      return this;
    }
    // light behind glass (or on a wall): a polygon on the wall that glows after dark
    light(side, c, pts, late = .5, o = {}) {
      const P = pts.map(p => proj(this.at(side, c, p[0], p[1]))), n = side === 'y' ? [1.5 / C, -1, 3 * c] : side === 'x' ? [-1.5 / C, -1, 3 * c] : [0, 2, 3 * c];
      this.lights.push({ poly: wind(P.map(p => [p.u, p.v])), plane: [n[0], n[1], n[2] + this.lift()], late, soft: o.soft });
      return this;
    }
    // the same on a wall that looks any other way (cut corners, leaning glass): points in space, on a face that faces us
    lightOn(pts, late = .5) {
      const [a, b, c] = pts, p = b.map((v, i) => v - a[i]), q = c.map((v, i) => v - a[i]);
      let n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], turn = n[0] + n[1] + n[2];
      const k = n[0] * a[0] + n[1] * a[1] + n[2] * a[2];
      this.lights.push({ poly: wind(pts.map(v => [U(v[0], v[1]), V(v[0], v[1], v[2])])), plane: [-3 * (n[0] - n[1]) / (2 * C * turn), -(n[0] + n[1] - 2 * n[2]) / turn, 3 * k / turn + this.lift()], late });
      return this;
    }
    /* A window in a wall that looks neither way (a tower's cut corner). The wall runs on the plan from a to b, and h is
       measured along it from a. o: n panes, bars (as in windowBand), round (a round one, as wide as h0 to h1), glass, late, lit, w */
    facet(a, b, h0, z0, h1, z1, o = {}) {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], at = (h, z) => [a[0] + d[0] * h, a[1] + d[1] * h, z]; let n = [d[1], -d[0]]; if (n[0] + n[1] < 0) n = [-n[0], -n[1]];
      const P = o.round ? ring((h0 + h1) / 2, (z0 + z1) / 2, (h1 - h0) / 2, 18) : [[h0, z0], [h1, z0], [h1, z1], [h0, z1]], Q = P.map(p => at(...p));
      this.face(Q, paintOf(o.glass || 'glass', [...n, 0]), { on: true, both: true }); this.path(Q, o.w || 2, true);
      for (let k = 1; k < (o.n || 1); k++) { const h = h0 + (h1 - h0) * k / o.n; this.path([at(h, z0), at(h, z1)], 2); }
      for (const t of o.bars || []) this.path([at(h0, z0 + (z1 - z0) * t), at(h1, z0 + (z1 - z0) * t)], 2);
      if (o.lit !== false) this.lightOn(Q, o.late == null ? this.rnd() * .6 : o.late);
      return this;
    }
    door(side, c, h0, z0, h1, z1, o = {}) {
      const m = matOf(o.mat || 'door'), y = side === 'y', r = o.deep == null ? .06 : o.deep, wall = matOf(o.wall || 'concrete');
      this.rect(side, c, h0, z0, h1, z1, y ? paint(m.l, m.nl) : paint(m.r, m.nr));
      if (r) { this.patch(side, c, [[h0, z0], [h0 + r, z0], [h0 + r, z1], [h0, z1]], y ? paint(wall.r, wall.nr) : paint(wall.l, wall.nl)); this.draw(side, c, [[h0 + r, z0], [h0 + r, z1]], 2); }
      this.draw(side, c, [[h0, z0], [h0, z1], [h1, z1], [h1, z0]], 2);
      const k = y ? h1 - (h1 - h0) * .2 : h0 + r + (h1 - h0) * .12, z = z0 + (z1 - z0) * .45;
      this.draw(side, c, [[k, z], [k, z + .07]], 2);
      if (o.lamp) this.lamp(side, c, (h0 + h1) / 2, z1 + .16, { r: o.lamp === true ? .9 : o.lamp });
      return this;
    }
    // upright bars over an opening, `n` spaces wide. o: back (what is behind them), mat (its frame), rows, lit, late, soft
    lattice(side, c, h0, z0, h1, z1, n, o = {}) {
      this.rect(side, c, h0, z0, h1, z1, o.back || '#5a4a40', { w: 2 });
      if (o.lit !== false) this.light(side, c, [[h0 + .02, z0 + .02], [h1 - .02, z0 + .02], [h1 - .02, z1 - .02], [h0 + .02, z1 - .02]], o.late == null ? this.rnd() * .5 : o.late, { soft: o.soft || .7 });
      for (let k = 1; k < n; k++) { const h = h0 + (h1 - h0) * k / n; this.draw(side, c, [[h, z0], [h, z1]], o.pen || 2); }
      for (let k = 1; k < (o.rows || 1); k++) { const z = z0 + (z1 - z0) * k / o.rows; this.draw(side, c, [[h0, z], [h1, z]], 2); }
      return this;
    }
    // a cloth over a door (noren): `n` strips from a rod at z1 down to z0. o: gap (between two strips), lit (false: none), late, soft, rod
    noren(side, c, h0, z0, h1, z1, n, mat = '#efe9dc', o = {}) {
      const w = (h1 - h0) / n, g = o.gap == null ? .03 : o.gap, up = o.wave == null ? .03 : o.wave;
      for (let k = 0; k < n; k++) { const a = h0 + k * w + g / 2, b = a + w - g, d = k % 2 ? up : 0; this.face([[a, z0 + d], [b, z0 + up - d], [b, z1], [a, z1]].map(p => this.at(side, c, ...p)), mat, { both: true, w: 2 }); if (o.lit !== false) this.light(side, c + .002, [[a, z0 + d], [b, z0 + up - d], [b, z1], [a, z1]], o.late || .1, { soft: o.soft || .45 }); }
      if (o.rod !== false) this.beam(this.at(side, c, h0 - .08, z1), this.at(side, c, h1 + .08, z1), .06, o.rod || 'wood', { w: 1 });
      return this;
    }
    /* A paper lantern hung with its foot at z, r half its width, h high, turned to us. It glows after dark. o: mat, cap (its two
       rings), mark (small strokes of writing), crest (a round mark's colour), glow (how far its light reaches), late, soft */
    chochin(x, y, z, r, h, o = {}) {
      const c = proj([x, y, z + h / 2]), d = c.d + r, R = r * 1.2247, pw = (v, k) => Math.sign(v) * Math.abs(v) ** k, n = o.n || 16, P = Array.from({ length: n }, (_, i) => { const a = (i + .5) / n * Math.PI * 2; return [c.u + R * pw(Math.cos(a), .62), c.v + h * .5 * pw(Math.sin(a), .85)]; });
      this.sheet(P, d, flat(o.mat || '#f6f0e2'), o.w || 2);
      for (const k of [-1, 1]) { const v = c.v + k * h * .5, t = h * .07; this.sheet([[c.u - R * .62, v - t], [c.u + R * .62, v - t], [c.u + R * .62, v + t], [c.u - R * .62, v + t]], d + .002, flat(o.cap || '#38332f'), 0); }
      const ink = (a, b, e, f) => this.line2({ u: c.u + a * R, v: c.v + b * h, d: d + .01 }, { u: c.u + e * R, v: c.v + f * h, d: d + .01 }, 2, null);
      if (o.crest) this.sheet(Array.from({ length: 8 }, (_, i) => [c.u - R * (o.mark ? .3 : 0) + R * .3 * Math.cos(i * Math.PI / 4), c.v - h * (o.mark ? .12 : 0) + R * .3 * Math.sin(i * Math.PI / 4)]), d + .004, flat(o.crest), 0);
      if (o.mark) { ink(.12, -.26, .5, -.26); ink(.3, -.26, .26, .02); ink(.08, .06, .52, .04); ink(.32, .06, .3, .26); }
      if (o.ribs) for (let k = 1; k <= o.ribs; k++) { const v = -.42 + .84 * k / (o.ribs + 1); this.line2({ u: c.u - R * .93, v: c.v + v * h, d: d + .008 }, { u: c.u + R * .93, v: c.v + v * h, d: d + .008 }, 3, null); }
      this.lights.push({ poly: wind(P), plane: [0, 0, d + 1e-3 + this.lift()], late: o.late == null ? .15 : o.late, soft: o.soft || .8 });
      if (o.glow) this.glow([x, y, z + h / 2], o.glow, .8, { core: false });
      return this;
    }
    // words on a wall. size: the height of a capital letter, in units. o.lit: they glow after dark; o.up: written up the wall, from its foot
    sign(side, c, h, z, size, text, o = {}) { this.signs.push({ side, at: proj(this.at(side, c, h, z)), size, text, mat: flat(o.mat || '#3a3a3c', o.night), lit: o.lit, font: o.font, anchor: o.anchor || 'middle', weight: o.weight || 700, gap: o.gap, fit: o.fit, up: o.up }); return this; }

    /* ---- the parts a building is dressed with ---- */
    // a low wall around a roof (inside a rectangle at height z)
    parapet(x0, y0, x1, y1, z, h, t, mat, o = {}) {
      const b = { cast: false, ...o };
      this.isoBox(x0, y0, z, x1, y0 + t, z + h, mat, b); this.isoBox(x0, y0 + t, z, x0 + t, y1 - t, z + h, mat, b);
      this.isoBox(x1 - t, y0 + t, z, x1, y1 - t, z + h, mat, b); this.isoBox(x0, y1 - t, z, x1, y1, z + h, mat, b);
      return this;
    }
    // one face of a material as a paint of its own: 't', 'l' or 'r' (a reveal, a soffit)
    tone(mat, side) { const k = matOf(mat); return paint(k[side], k['n' + side]); }
    // the top of a parapet drawn on a flat roof: the rim, and the roof inside it a step down
    parapetTop(x0, y0, x1, y1, z, t, mat, o = {}) {
      const d = o.drop || .14, k = this.tone(mat, 't');
      // looking down over the near rims, the far ones show their inner faces
      this.patch('z', z, [[x0 + t, y0 + t], [x1 - t, y0 + t], [x1 - t, y1 - t], [x0 + t, y1 - t]], this.tone(mat, 'l'));
      this.patch('z', z, [[x0 + t, y0 + t], [x0 + t + d, y0 + t + d], [x0 + t + d, y1 - t], [x0 + t, y1 - t]], this.tone(mat, 'r'));
      this.patch('z', z, [[x0 + t + d, y0 + t + d], [x1 - t, y0 + t + d], [x1 - t, y1 - t], [x0 + t + d, y1 - t]], o.floor ? this.tone(o.floor, 't') : k);
      this.draw('z', z, [[x0 + t, y0 + t], [x1 - t, y0 + t], [x1 - t, y1 - t], [x0 + t, y1 - t]], 2, true);
      this.draw('z', z, [[x0 + t + d, y1 - t], [x0 + t + d, y0 + t + d], [x1 - t, y0 + t + d]], 2); this.draw('z', z, [[x0 + t, y0 + t], [x0 + t + d, y0 + t + d]], 2);
      return this;
    }
    /* A torii that faces 'y' or 'x' at c, its middle at h: W between its two posts, H to the top of its double lintel, r how
       thick its posts are. o: top (the material of the upper lintel), plaque, z (the ground), up (how far the lintel's ends lift), foot */
    torii(side, c, h, W, H, r, mat, o = {}) {
      const z = o.z || 0, y = side === 'y', box = (a, p, z0, b, q, z1, m) => this.isoBox(...(y ? [a, p, z + z0, b, q, z + z1] : [p, a, z + z0, q, b, z + z1]), m, { w: 2 }), e = W / 2 + r, up = o.up == null ? H * .05 : o.up, t = H * .062;
      for (const s of [-1, 1]) { const [px, py] = y ? [h + s * W / 2, c] : [c, h + s * W / 2]; this.cyl(px, py, r, z, z + H * .87, mat, { n: 24 }); if (o.foot !== false) this.cyl(px, py, r * 1.35, z, z + r * .9, o.foot || mat, { n: 24, w: 2 }); }
      box(h - e - W * .1, c - r * .5, H * .64, h + e + W * .1, c + r * .5, H * .72, mat); box(h - r * .8, c - r * .4, H * .72, h + r * .8, c + r * .62, H * .87, o.plaque || mat);
      const lintel = (z0, k, far, lift) => { const a = e + far, P = [-1, -.62, -.25, 0, .25, .62, 1].map(q => [h + a * q, lift * Math.abs(q) ** 2.4]); return P.map(([q, d]) => [q, z + z0 + d]).concat(P.reverse().map(([q, d]) => [q, z + z0 + k + d])); };
      this.extrude(side, lintel(H * .87, t, W * .16, up), c - r * .85, c + r * .85, mat, { smooth: true }); this.extrude(side, lintel(H * .87 + t, t, W * .21, up * 1.15), c - r * 1.15, c + r * 1.15, o.top || mat, { smooth: true });
      return this;
    }
    /* A porch roof with the curved gable of a shrine (karahafu), which looks along +y: it runs from y0 out to y1, its middle at h,
       W wide; z: the height of its two ends, H: how far its middle rises over them. o: rim (its edge), wall (the board under
       the curve), gold (an ornament under the middle of its edge), t (how thick it is), set (how far that board stands back), gap (between two lines on top) */
    karahafu(y0, y1, h, W, z, H, mat, o = {}) {
      const t = o.t || .15, rim = o.rim || mat, set = o.set == null ? .22 : o.set, f = q => { const a = Math.min(1, Math.abs(q) * 1.12); return H * (.5 + .5 * Math.cos(Math.PI * a)) ** .85 + H * .16 * Math.max(0, Math.abs(q) - .7) / .3; }, Q = Array.from({ length: 21 }, (_, i) => i / 10 - 1), top = Q.map(q => [h + q * W / 2, z + f(q)]);
      this.extrude('y', top.concat(Q.slice().reverse().map(q => [h + q * W / 2, z + f(q) - t])), y0, y1, { side: mat, end: rim }, { smooth: true });
      const n = Math.round(W / (o.gap || .26)); for (let i = 1; i < n; i++) { const q = i / n * 2 - 1; this.edge([h + q * W / 2, y0, z + f(q)], [h + q * W / 2, y1, z + f(q)], 3, null, .02); }
      if (o.wall) { const c = y1 - set, R = Q.filter(q => Math.abs(q) < .87).map(q => [h + q * W / 2, z + f(q) - t + .01]); for (const T of ears([[h + .86 * W / 2, z - t], [h - .86 * W / 2, z - t], ...R].reverse())) this.face(T.map(p => [p[0], c, p[1]]), o.wall, { both: true }); }
      if (o.gold) this.patch('y', y1 + .01, [[-.08, 0], [.08, 0], [.025, .34], [-.025, .34]].map(([a, b]) => [h + a * W, z + H - t - b * H]), o.gold, { w: 2 });
      this.isoBox(h - .08, y0, z + H - .02, h + .08, y1 - .04, z + H + .11, rim, { w: 2, cast: false }); this.isoBox(h - .13, y1 - .12, z + H, h + .13, y1 + .02, z + H + .24, rim, { w: 2, cast: false });
      return this;
    }
    /* The great straw rope of a shrine (shimenawa), hung along x in front of a wall that looks along +y: c is its axis, h its
       middle, z its height, W its length, r its greatest radius. Two strands twisted round each other, thin at both ends.
       o: turns (how often they twist), lean (-1 to 1: which half is the thicker), sag (how far its middle hangs), tassels and
       shide (straw tassels and strips of white paper: where along it, -1 to 1), pole (the height of the wooden pole that carries it), mat */
    shimenawa(c, h, z, W, r, o = {}) {
      const mat = o.mat || '#dccda9', turns = o.turns || 2.5, n = Math.round(turns * (r < .3 ? 6 : 9)), lean = o.lean || 0, sag = o.sag || 0, small = r < .16, T = t => t ** (1 + lean * .35), R = t => r * (.2 + .8 * Math.sin(Math.PI * T(t)) ** .6), up = t => z + sag * (2 * t - 1) ** 2, S = small ? 8 : 14;
      for (const a of [.4, .4 + Math.PI]) this.loft(c, 0, ring(0, 0, 1, S), Array.from({ length: n + 1 }, (_, i) => { const t = i / n, q = a - t * turns * Math.PI * 2; return [h + (t - .5) * W, R(t) * .62, R(t) * .46 * Math.cos(q), up(t) + R(t) * .46 * Math.sin(q)]; }), mat, { along: 'x', smooth: true, w: 2, cast: false });
      const at = k => (k + 1) / 2, dark = this.tone(mat, 'r');
      for (const k of o.tassels || []) { const t = at(k), q = R(t), z1 = up(t) - q * .7, x = h + k * W / 2, H = q * 1.55; this.loft(x, c, ring(0, 0, q, S), [[z1 - H, .86], [z1 - H * .45, .7], [z1, .42]], mat, { smooth: true, ribs: small ? 0 : 2, w: 2, cast: false }); this.path(ring(x, c, q * .5, 8).map(p => [p[0], p[1], z1 - H * .16]), small ? 3 : 2, true); if (dark && !small) this.path(ring(x, c, q * .8, S).map(p => [...p, z1 - H * .86]), 3, true); }
      for (const k of o.shide || []) { const t = at(k); this.shide(h + k * W / 2, c + R(t) * .9, up(t) - R(t) * .75, Math.max(.2, r * .95)); }
      if (o.pole) { this.loft(c, o.pole, ring(0, 0, Math.max(.035, r * .16), 8), [[h - W * .53, 1], [h + W * .53, 1]], 'wood', { along: 'x', smooth: true, w: 2, cast: false }); for (const t of row01(small ? 3 : 5)) this.beam([h + (t - .5) * W, c + R(t) * .8, o.pole], [h + (t - .5) * W + r * .3, c + R(t), up(t) - R(t) * .5], small ? .03 : .07, mat, { w: 2 }); }
      this.casts.push([[[h - W / 2, c - r * .6], [h + W / 2, c - r * .6], [h + W / 2, c + r * .6], [h - W / 2, c + r * .6]], z - r, z + r]);
      return this;
    }
    /* The great straw rope of Izumo: two strands of straw, thick as a person, twisted round each other; its ends run out thin and rise to
       the log it hangs from. Along x, in front of a wall that looks along +y. c: its axis, h: its middle, z: the height of its
       middle, W: its length, r: its greatest radius. o: n (how many turns of a strand are seen), sag (how much higher its ends
       are), pole (the height of the log), cords, tassels, shide (where along it, 0 to 1), mat (straw), tuft (the tassels), cord, log */
    greatRope(c, h, z, W, r, o = {}) {
      const mat = o.mat || '#dcc79a', tuft = o.tuft || mat, cord = o.cord || mat, n = o.n || 4.6, g = W / n, a0 = 2.5, a1 = -.95, K = 12, S = 8, far = 1.75, L = h - W / 2, E = h + W / 2, turns = Math.ceil(n + far);
      const F = x => Math.max(0, Math.min(1, (x - L) / W)), size = x => r * (.17 + .83 * Math.max(0, Math.sin(Math.PI * F(x) ** .92)) ** .62), axis = x => z + (o.sag || .5) * Math.abs(2 * F(x) - 1) ** 2.4;
      const at = (i, u, v) => { const x = Math.max(L, Math.min(E, L + g * (i + u - far * (1 - v)))), a = a0 + (a1 - a0) * v, q = size(x) * (.86 + .2 * Math.sin(Math.PI * u) ** .8); return [x, c + q * Math.cos(a), axis(x) + q * Math.sin(a)]; };
      const apart = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) > 1e-5, inside = p => p[0] > L + 1e-3 && p[0] < E - 1e-3;
      for (let i = 0; i < turns; i++) {
        for (let j = 0; j < S; j++) for (let k = 0; k < K; k++) { const P = [at(i, j / S, k / K), at(i, (j + 1) / S, k / K), at(i, (j + 1) / S, (k + 1) / K), at(i, j / S, (k + 1) / K)], a = a0 + (a1 - a0) * (k + .5) / K, lean = Math.cos(Math.PI * (j + .5) / S) * -1.1; for (const T of [[P[0], P[1], P[2]], [P[0], P[2], P[3]]]) if (apart(T[0], T[1]) && apart(T[1], T[2]) && apart(T[0], T[2])) this.face(T, paintOf(mat, [lean, Math.cos(a), Math.sin(a)].map(v => v / Math.hypot(lean, 1))), { out: [0, Math.cos(a), Math.sin(a)] }); }
        const line = (f, w, up) => { const Q = Array.from({ length: 13 }, (_, k) => f(k / 12)); for (let k = 0; k < 12; k++) if (inside(Q[k]) || inside(Q[k + 1])) this.edge(Q[k], Q[k + 1], w, null, up); };
        line(v => at(i, 0, v), 1, .3); for (const u of [.25, .5, .75]) line(v => at(i, u, .04 + v * .92), 3, .04); for (const v of [.16, .33, .5, .67, .84]) line(u => at(i, .04 + u * .92, v), 3, .04);
        line(u => at(i, u, .01), 1, .1); line(u => at(i, u, .99), 1, .1);
      }
      // its two ends: a tuft of loose straw
      for (const [x, k] of [[L, -1], [E, 1]]) { const q = size(x); this.loft(c, axis(x), ring(0, 0, q, 10), (k < 0 ? [[x - r * .42, 1.25], [x - r * .12, .7], [x + r * .1, 1]] : [[x - r * .1, 1], [x + r * .12, .7], [x + r * .42, 1.2]]), mat, { along: 'x', smooth: true, w: 2, cast: false }); }
      if (o.pole) {
        this.loft(c, o.pole, ring(0, 0, r * .16, 12), [[L - r * .35, 1], [E + r * .5, .92]], o.log || 'wood', { along: 'x', smooth: true, w: 2, cast: false });
        for (const t of o.cords || [.09, .19, .4, .6, .77, .9]) { const x = L + W * t, q = size(x) * 1.09, Q = [[x - .03, c + r * .17, o.pole + r * .06], ...Array.from({ length: 7 }, (_, i) => { const a = 1.2 - i * .32; return [x + i * r * .05, c + q * Math.cos(a), axis(x) + q * Math.sin(a)]; })]; for (let i = 0; i < 7; i++) this.beam([Q[i][0], Q[i][1] + .03, Q[i][2]], [Q[i + 1][0], Q[i + 1][1] + .03, Q[i + 1][2]], Math.max(.078, r * .2), cord, { w: 2, open: true }); }
      }
      for (const t of o.tassels || [.31, .52, .73]) {
        const x = L + W * t, q = size(x), z1 = axis(x) - q * .6, b = r * .86, H = r * 1.24, z0 = z1 - H, Y = c + r * .04, rim = (s, v) => ring(x, Y, b * s, 24).map(p => [...p, v]);
        this.loft(x, Y, ring(0, 0, b, 24), [[z0, 1], [z0 + H * .16, .93], [z0 + H * .6, .66], [z1, .4]], tuft, { smooth: true, w: 1, cast: false }); this.face(rim(.8, z0 + .004), this.tone(tuft, 'r'), { both: true });
        const O = rim(.69, z0 + H * .56); for (let i = 0; i < 24; i++) this.edge(O[i], O[(i + 1) % 24], 2, null, .03);
        for (let i = 0; i < 20; i++) { const a = -.8 + i / 19 * Math.PI, f = s => [x + b * s * Math.cos(a), Y + b * s * Math.sin(a)]; this.edge([...f(1.01), z0], [...f(.95), z0 + H * .14], 3, null, .03); this.edge([...f(.93), z0 + H * .2], [...f(.72), z0 + H * .5], 3, null, .03); if (i % 2) this.edge([...f(.64), z0 + H * .62], [...f(.45), z0 + H * .92], 3, null, .03); }
      }
      for (const t of o.shide || [.42, .63]) { const x = L + W * t; this.shide(x, c + size(x) * .72, axis(x) - size(x) * .86, r * .5, 'y', o.paper || 'white'); }
      this.casts.push([[[L, c - r], [E, c - r], [E, c + r], [L, c + r]], z - r * 1.8, z + r]);
      return this;
    }
    /* The gabled roof of a great shrine hall, its ridge along y, its gable to us (+y): hollow slopes, a thick edge in layers. c: the
       middle, R: half its width, y0 to y1: its length, z: its eaves, H: how far the ridge rises over them. o: sag (how hollow), lift
       (how far its eaves rise to both ends), drop (how far it bends down to its verge), bands: its edge on the gable, from the top:
       [how deep, how far back, material]…, a material may change along it: [[up to t, material]…]; under: the boards below it,
       wall: { y, mat, z } the gable wall and its foot; plates: the size of its copper plates; courses: lines along a roof of bark.
       Gives back at(k, t, y, d): the point on side k (-1, 1), t of the way up from the eaves, d deep in it */
    shrineRoof(c, R, y0, y1, z, H, mat, o = {}) {
      const sag = o.sag == null ? .3 : o.sag, lift = o.lift || 0, drop = o.drop || 0, vg = o.verge || .45, mid = (y0 + y1) / 2, p = t => t * (1 - sag) + sag * t * t, span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
      const up = (t, y) => z + H * p(t) + lift * Math.abs((y - mid) / (y1 - mid)) ** 3 * (1 - t) ** 2 - drop * Math.max(0, 1 - Math.min(y1 - y, y - y0) / vg) ** 2;
      const raw = (t, y, d) => { const s = H * (1 - sag + 2 * sag * t) / R, q = Math.hypot(1, s); return [R * (1 - t) - d * s / q, up(t, y) - d / q]; }, ends = new Map(), stop = d => { if (!ends.has(d)) { let a = 0, b = 1; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (raw(m, mid, d)[0] > 0) a = m; else b = m; } ends.set(d, a); } return ends.get(d); };
      const at = (k, t, y, d = 0) => { const e = d ? stop(d) : 1, [x, h] = raw(Math.min(t, e), y, d); return [c + k * (t >= e ? 0 : x), y, h]; };
      const T = o.T || [0, .08, .18, .3, .44, .58, .72, .86, 1], Y = [y0, y0 + vg * .5, ...span(y0 + vg, y1 - vg, 5), y1 - vg * .5, y1];
      // on the flat pieces it is made of, so that a line on it is never behind them
      const cell = (L, v) => { let i = 0; while (i < L.length - 2 && v > L[i + 1]) i++; return [L[i], L[i + 1], (v - L[i]) / (L[i + 1] - L[i])]; }, on = (k, t, y) => { const [ta, tb, s] = cell(T, t), [ya, yb, r] = cell(Y, y), A = at(k, ta, ya), B = at(k, ta, yb), D = at(k, tb, ya), E = at(k, tb, yb); return A.map((v, i) => (v * (1 - r) + B[i] * r) * (1 - s) + (D[i] * (1 - r) + E[i] * r) * s); };
      const ink = (Q, w, b = .03) => Q.slice(1).forEach((q, i) => this.edge(Q[i], q, w, null, b)), along = (k, t, a, b) => [a, ...Y.filter(y => y > a + 1e-6 && y < b - 1e-6), b].map(y => on(k, t, y)), tilt = H / R, L = Math.hypot(tilt, 1);
      for (const k of [-1, 1]) for (let i = 0; i + 1 < T.length; i++) for (let j = 0; j + 1 < Y.length; j++) { const P = [at(k, T[i], Y[j]), at(k, T[i], Y[j + 1]), at(k, T[i + 1], Y[j + 1]), at(k, T[i + 1], Y[j])]; for (const Q of [[P[0], P[1], P[2]], [P[0], P[2], P[3]]]) this.face(Q, paintOf(mat, [k * tilt / L, 0, 1 / L]), { out: [k * .2, 0, 1] }); }
      if (o.plates) { const g = o.plates, n = Math.round(Math.hypot(R, H) / (g * .75)); for (const k of [-1, 1]) for (let i = 0; i < n; i++) { if (i) ink(along(k, i / n, y0 + .03, y1 - .03), 3, .04); if (k > 0) for (let y = y0 + g * (.6 + (i % 2) * .7); y < y1 - .1; y += g * 1.4) this.edge(on(k, i / n, y), on(k, (i + 1) / n, y), 3, null, .04); } }
      for (const t of o.courses || []) for (const k of [-1, 1]) ink(along(k, t, y0 + .03, y1 - .03), 3, .04);
      let d = 0;
      for (const [w, back, mt] of o.bands || [[.2, 0, mat]]) {
        const e = d + w, yb = y1 - back, parts = Array.isArray(mt) ? mt : [[1, mt]]; let a = 0;
        for (const [to, q] of parts) { const V = [a, ...T.filter(t => t > a && t < to), to]; for (const k of [-1, 1]) for (let i = 0; i + 1 < V.length; i++) this.face([at(k, V[i], yb, d), at(k, V[i + 1], yb, d), at(k, V[i + 1], yb, e), at(k, V[i], yb, e)], q, { out: [0, 1, 0] }); a = to; }
        for (const k of [-1, 1]) { ink(T.map(t => at(k, t, yb, e)), w > .1 ? 1 : 2, .01); this.edge(at(k, 0, yb, d), at(k, 0, yb, e), 1); for (const t of back < .08 ? o.joints || [] : []) this.edge(at(k, t, yb, d), at(k, t, yb, e), 3, null, .02); }
        if (back < .08) for (let j = 0; j + 1 < Y.length; j++) { this.face([at(1, 0, Y[j], d), at(1, 0, Y[j + 1], d), at(1, 0, Y[j + 1], e), at(1, 0, Y[j], e)], parts[0][1], { out: [1, 0, 0] }); this.edge(at(1, 0, Y[j], e), at(1, 0, Y[j + 1], e), w > .1 ? 1 : 2); }
        d = e;
      }
      const u = (o.bands || [[.2]])[0][0], yw = o.wall ? o.wall.y : y0;
      if (o.under) for (let i = 0; i + 1 < T.length; i++) this.face([at(-1, T[i], yw, u), at(-1, T[i], y1 - .02, u), at(-1, T[i + 1], y1 - .02, u), at(-1, T[i + 1], yw, u)], o.under, { out: [1, 0, -.2] });
      if (o.wall) { const z0 = o.wall.z, Q = T.map(t => at(1, t, yw, u)), half = v => { for (let i = 0; i + 1 < Q.length; i++) if (v <= Q[i + 1][2]) return Math.max(0, Q[i][0] + (Q[i + 1][0] - Q[i][0]) * Math.max(0, v - Q[i][2]) / (Q[i + 1][2] - Q[i][2]) - c); return 0; }, V = [z0, ...Q.map(q => q[2]).filter(v => v > z0)]; for (let i = 0; i + 1 < V.length; i++) { const a = half(V[i]), b = half(V[i + 1]); this.face(b > 1e-6 ? [[c - a, yw, V[i]], [c + a, yw, V[i]], [c + b, yw, V[i + 1]], [c - b, yw, V[i + 1]]] : [[c - a, yw, V[i]], [c + a, yw, V[i]], [c, yw, V[i + 1]]], o.wall.mat, { out: [0, 1, 0] }); } }
      for (const k of [-1, 1]) { if (k > 0 || tilt * (1 - sag) < 1) ink(Y.map(y => at(k, 0, y)), 1); for (const y of [y0, y1]) ink(T.map(t => at(k, t, y)), 1); }
      ink([at(1, 1, y0), at(1, 1, y1)], 2);
      for (const [q, h] of [[1, .12], [.6, .5], [.15, 1]]) this.casts.push([[[c - R * q, y0], [c + R * q, y0], [c + R * q, y1], [c - R * q, y1]], z - .1, z + H * h]);
      return at;
    }
    // the crest of Izumo Taisha on a wall, r its radius: a hexagon like a tortoise's shell with a flower in it; gold on dark (f on i)
    crest(side, c, h, z, r, f = '#e2c26a', i = '#33403f') {
      const hex = q => Array.from({ length: 6 }, (_, k) => { const a = Math.PI / 6 + k * Math.PI / 3; return [h + q * Math.cos(a), z + q * Math.sin(a)]; }), dot = (a, b, q) => this.patch(side, c, ring(a, b, q, 6), f);
      this.patch(side, c, hex(r), f, { w: 2 }); if (r < .07) return this;
      this.patch(side, c, hex(r * .8), i); if (r > .11) for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + Math.PI / 2; dot(h + r * .36 * Math.cos(a), z + r * .36 * Math.sin(a), r * .2); } else dot(h, z, r * .42);
      return this;
    }
    // the end of a shrine's ridge, which looks along +y at y: a block with the crest between curling clouds. z: the top of the roof there, s: how high it is, slope: how steep the roof falls beside it
    ridgeEnd(c, y, z, s, mat, slope = .6, f, i) {
      const curl = (x, h, r, k, e) => { const w = r > .12 ? 2 : 3; for (const [q, n] of [[.72, 7], [.42, 6]]) this.path(Array.from({ length: n }, (_, j) => { const a = -.5 + j * .68; return [x + k * r * q * Math.cos(a), e + .012, h + r * q * Math.sin(a)]; }), w); };
      for (const k of [-1, 1]) for (const [j, [a, r, b]] of [[1.24, .14, .1], [1.02, .2, .13], [.76, .26, .2], [.47, .3, .32]].entries()) { const g = 1.15 / Math.hypot(1, slope), x = c + k * a * g * s, h = z - a * g * s * slope + b * s / g, e = y - .02 - j * .05; this.extrude('y', ring(x, h, r * s, 16), e - s * .26, e, mat, { smooth: true, w: 2, cast: false }); this.draw('y', e, ring(x, h, r * s, 16), 2, true); curl(x, h, r * s, k, e); }
      const b = s * .34; this.extrude('y', [[c - b * 1.12, z - s * .24], [c + b * 1.12, z - s * .24], [c + b, z + s * .6], [c + b * .74, z + s * .78], [c - b * .74, z + s * .78], [c - b, z + s * .6]], y - s * .3, y + .012, mat, { cast: false }); return this.crest('y', y + .02, c, z + s * .3, s * .25, f, i);
    }
    // a strip of white paper folded in a zigzag, hung from (x, y, z), s long
    shide(x, y, z, s = .3, side = 'y', mat = 'white') { for (const [k, a] of [[0, 0], [1, .3], [2, -.05], [3, .26]]) { const b = (h, v) => side === 'y' ? [x + h * s * .62, y, z + v * s] : [y, x - h * s * .62, z + v * s]; this.face([b(a - .2, -k * .24), b(a + .2, -k * .24 - .06), b(a + .16, -k * .24 - .34), b(a - .24, -k * .24 - .28)], mat, { both: true, w: 2, bias: .01 + k * .002 }); } return this; }
    /* The crossed boards (chigi) and the round logs (katsuogi) on the ridge of an old shrine hall. The ridge runs along 'x' or
       'y' over m, its top at z; a and b: where along it the two pairs of boards stand; s: how high they rise over it.
       o: logs (how many), log (their radius), level (the tips cut level; else upright), t (how thick a board is) */
    chigi(along, m, a, b, z, s, mat, o = {}) {
      const side = along === 'x' ? 'x' : 'y', across = along === 'x' ? 'y' : 'x', t = o.t || s * .13, w = s * .24, g = o.log || s * .11, n = o.logs == null ? 3 : o.logs, H = { w: 2 };
      this.isoBox(...(along === 'y' ? [m - s * .16, Math.min(a, b) - t, z - .06, m + s * .16, Math.max(a, b) + t * 3, z + s * .06] : [Math.min(a, b) - t, m - s * .16, z - .06, Math.max(a, b) + t * 3, m + s * .16, z + s * .06]), mat, H);
      for (let k = 0; k < n; k++) { const q = a + (b - a) * (k + 1) / (n + 1) + t; this.extrude(across, ring(q, z + s * .06 + g, g, 14), m - s * .62, m + s * .62, mat, { smooth: true, w: 2 }); }
      for (const c of [Math.min(a, b), Math.max(a, b)]) for (const k of [-1, 1]) { const p = [m - k * s * .42, z - s * .18], q = [m + k * s * .72, z + s], e = k < 0 ? c : c + t; this.extrude(side, o.level ? [[p[0] - w / 2, p[1]], [p[0] + w / 2, p[1]], [q[0] + w / 2, q[1]], [q[0] - w / 2, q[1]]] : [[p[0], p[1] - w / 2], [p[0], p[1] + w / 2], [q[0], q[1] + w / 2], [q[0], q[1] - w / 2]], e, e + t, mat, H); }
      return this;
    }
    /* The crossed boards of Izumo Taisha: long, clad in metal, each with two slots cut through it, their tips cut upright. They cross over
       the ridge, which runs along y over m, its top at z; c: where along it, s: how high they rise over it, foot: how far down their feet reach */
    longChigi(m, c, z, s, foot, mat) {
      const w = s * .24, t = s * .1, run = .74;
      for (const k of [-1, 1]) {
        const y = k < 0 ? c : c + t * 1.1, P = v => [m - k * foot * run + k * (foot + s) * run * v, z - foot + (foot + s) * v], at = (v, e) => { const p = P(v); return [p[0], p[1] + e * w]; }, bar = (a, b, lo, hi) => this.extrude('y', [at(a, lo), at(b, lo), at(b, hi), at(a, hi)], y, y + t, mat, { w: 0, cast: false });
        const S = [[.56, .7], [.77, .91]]; bar(0, S[0][0], -.5, .5); bar(S[0][1], S[1][0], -.5, .5); bar(S[1][1], 1, -.5, .5); for (const [a, b] of S) { bar(a, b, -.5, -.22); bar(a, b, .22, .5); this.draw('y', y + t, [at(a, -.22), at(b, -.22), at(b, .22), at(a, .22)], 2, true); }
        const O = [at(0, -.5), at(1, -.5), at(1, .5), at(0, .5)]; this.draw('y', y + t, O, 2, true); for (const p of k > 0 ? [O[1], O[2], O[3]] : [O[2], O[3]]) this.path([[p[0], y, p[1]], [p[0], y + t, p[1]]], 2); this.path((k > 0 ? [O[1], O[2], O[3]] : [O[2], O[3]]).map(p => [p[0], y, p[1]]), 2);
      }
      this.casts.push([[[m - s * run, c], [m + s * run, c], [m + s * run, c + t * 2], [m - s * run, c + t * 2]], z, z + s]);
      return this;
    }
    // a crooked trunk or bough through points in space, t0 thick at its foot and t1 at its tip
    bough(pts, t0, t1, mat, o = {}) {
      const n = pts.length - 1, at = i => pts[Math.max(0, Math.min(n, i))], N = n * 4, S = Array.from({ length: N + 1 }, (_, k) => { const i = Math.min(n - 1, Math.floor(k / 4)), f = k / 4 - i, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; return proj(b.map((v, j) => .5 * (2 * v + (c[j] - a[j]) * f + (2 * a[j] - 5 * v + 4 * c[j] - d[j]) * f * f + (3 * v - a[j] - 3 * c[j] + d[j]) * f ** 3))); });
      const side = S.map((p, k) => { const a = S[Math.max(0, k - 1)], b = S[Math.min(N, k + 1)], L = Math.hypot(b.u - a.u, b.v - a.v) || 1, q = (t0 + (t1 - t0) * k / N) / 2; return [[p.u - (b.v - a.v) / L * q, p.v + (b.u - a.u) / L * q], [p.u + (b.v - a.v) / L * q, p.v - (b.u - a.u) / L * q]]; }), pt = paintOf(mat, [.4, .9, 0]);
      for (let k = 0; k < N; k++) { const d = Math.max(S[k].d, S[k + 1].d) + .03; this.raw([side[k][0], side[k + 1][0], side[k + 1][1], side[k][1]], [0, 0, d], pt); for (const s of [0, 1]) this.line2({ u: side[k][s][0], v: side[k][s][1], d: d + .02 }, { u: side[k + 1][s][0], v: side[k + 1][s][1], d: d + .02 }, o.w || 2, null); }
      return this;
    }
    // the ridge of a house in Matsue: a course of brown sandstone whose two ends curl up like horns. It lies along 'x' or 'y' on
    // the line c, from a to b, at height z; s: how high it is
    hornRidge(along, c, a, b, z, s = .1, mat = '#8d7661', o = {}) {
      const e = o.e || s * 3, t = o.t || s * .6, P = [[a, z], [b, z], [b + s * .6, z + s * 2.3], [b - s * .3, z + s * 1.5], [b - e, z + s], [a + e, z + s], [a + s * .3, z + s * 1.5], [a - s * .6, z + s * 2.3]];
      const X = along === 'x', q = t * .9, A = X ? [a, c - q, z] : [c - q, a, z], B = X ? [b, c + q, z + s * .97] : [c + q, b, z + s * .97]; this.isoBox(...A, ...B, mat, { w: 0, cast: false }); // solid inside: nothing shows between its triangles
      return this.extrude(X ? 'y' : 'x', P, c - t, c + t, mat, { w: 2, cast: false, smooth: true });
    }
    // the pantiles of a slope: rows of short waves between its eave and its ridge. a → b: the eave, c → d: the ridge above it (points in space)
    pantiles(a, b, c, d, rows, gap = .2) {
      const mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t), L = Math.hypot(...a.map((v, i) => v - b[i]));
      for (let j = 0; j < rows; j++) { const f = (j + .5) / rows, P = mix(a, c, f), Q = mix(b, d, f), n = Math.round(L / gap); for (let i = 0; i < n; i++) if ((i + j) % 2) this.edge(mix(P, Q, i / n), mix(P, Q, (i + 1) / n), 3, null, .02); }
      return this;
    }
    // a gabled roof of the castle town: pantiles, a sandstone ridge with horns. rows: of tiles on a slope; cap: how high the ridge is;
    // ridge: its stone; gutter: a copper pipe along the eave that looks at us, in this colour
    matsueRoof(x0, y0, x1, y1, z, h, along, mat, o = {}) {
      const v = o.over || 0, X = along === 'x', c = X ? (y0 + y1) / 2 : (x0 + x1) / 2, foot = z + .025 - h / ((X ? y1 - y0 : x1 - x0) / 2) * v, top = z + .025 + h, P = (a, b, k) => X ? [a, b, k] : [b, a, k], [a0, a1, e] = X ? [x0 - v, x1 + v, y1 + v] : [y0 - v, y1 + v, x1 + v];
      this.tileRoof(x0, y0, x1, y1, z, h, along, mat, { over: v, gap: o.gap || .17, wall: o.wall, cap: false }); this.pantiles(P(a0, e, foot), P(a1, e, foot), P(a0, c, top), P(a1, c, top), o.rows || 6, o.gap || .17); this.hornRidge(along, c, a0 + v * .4, a1 - v * .4, top - .03, o.cap || .06, o.ridge);
      if (o.gutter) { const [p, q] = [P(a0, e, foot - .13), P(a1, e + .07, foot - .05)]; this.isoBox(...p, ...q, o.gutter, { w: 2, cast: false }); }
      return this;
    }
    // weatherboards on a wall with battens over them, n fields between a and b
    boarding(side, c, a, b, z0, z1, n, mat, rows = 4) {
      this.rect(side, c, a, z0, b, z1, mat, { w: 2 });
      for (let i = 0; i <= n; i++) this.draw(side, c, [[a + (b - a) * i / n, z0], [a + (b - a) * i / n, z1]], 2);
      for (let i = 1; i < rows; i++) this.draw(side, c, [[a, z0 + (z1 - z0) * i / rows], [b, z0 + (z1 - z0) * i / rows]], 3);
      return this;
    }
    // a stone lantern, h high; its lamp comes on after dark
    stoneLantern(x, y, z, h = 1.3, mat = '#c9c4b8') {
      const b = (r, a, c, m = mat, o = {}) => this.isoBox(x - r * h, y - r * h, z + a * h, x + r * h, y + r * h, z + c * h, m, { w: 2, cast: false, ...o });
      b(.2, 0, .1); this.cyl(x, y, .075 * h, z + .1 * h, z + .52 * h, mat, { n: 12, w: 2 }); b(.17, .52, .6); b(.12, .6, .78, '#e9dcbf'); for (const s of ['x', 'y']) { const c = s === 'x' ? x : y, k = s === 'x' ? y : x; this.light(s, c + .12 * h, [[k - .08 * h, z + .63 * h], [k + .08 * h, z + .63 * h], [k + .08 * h, z + .76 * h], [k - .08 * h, z + .76 * h]], .1); }
      this.loft(x, y, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(p => [p[0] * .23 * h, p[1] * .23 * h]), [[z + .78 * h, 1], [z + .92 * h, .28]], mat, { w: 2 }); this.ball(x, y, z + .96 * h, .05 * h, mat); this.glow([x, y, z + .7 * h], .7 * h, .5);
      return this;
    }
    // one of the pair of guardian dogs before a shrine, sitting on its pedestal, s high in all; it looks along 'y' or 'x'
    guardian(x, y, z, s = 1, mat = '#b9b4a8', look = 'y') {
      const [dx, dy] = look === 'y' ? [0, 1] : [1, 0], r = .2 * s;
      this.isoBox(x - r * 1.25, y - r * 1.25, z, x + r * 1.25, y + r * 1.25, z + .1 * s, mat, { w: 2 }); this.isoBox(x - r, y - r, z + .1 * s, x + r, y + r, z + .5 * s, mat, { w: 2 });
      this.loft(x - dx * .03 * s, y - dy * .03 * s, ring(0, 0, r * .8, 14), [[z + .5 * s, 1], [z + .66 * s, .9], [z + .84 * s, .55]], mat, { smooth: true, w: 2 }); this.ball(x + dx * .06 * s, y + dy * .06 * s, z + .88 * s, .11 * s, mat);
      return this;
    }
    // a railing along points in space: posts every `gap`, a rail on top (and one at mid height)
    rail(pts, h = .5, o = {}) {
      const gap = o.gap || .4, w = o.w || 2, up = 4e-3;
      for (let i = 0; i + 1 < pts.length; i++) {
        const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / gap)), at = (t, z) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + z];
        for (let k = 0; k <= n; k++) this.edge(at(k / n, 0), at(k / n, h), 2, null, up);
        this.edge(at(0, h), at(1, h), w, null, up);
        if (o.mid) this.edge(at(0, h * .5), at(1, h * .5), 2, null, up);
      }
      return this;
    }
    // a steel water tank on four legs
    rooftopTank(x, y, z, r = .75, h = 1.5, o = {}) {
      const leg = o.leg == null ? r * 1.1 : o.leg, m = o.mat || 'steel', a = r * .86, foot = r * 1.02, t = r * .15, top = z + leg;
      if (leg > 0) {
        const L = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
        const p = (k, s) => [x + L[k][0] * (foot + (a - foot) * s), y + L[k][1] * (foot + (a - foot) * s), z + leg * s];
        for (const [i, j] of [[0, 1], [0, 3], [1, 2], [2, 3]]) { this.beam(p(i, .08), p(j, .92), t * .5, 'iron'); this.beam(p(j, .08), p(i, .92), t * .5, 'iron'); }
        for (const k of [0, 1, 3, 2]) this.beam(p(k, 0), p(k, 1), t, 'iron');
        this.isoBox(x - a, y - a, top - t * .7, x + a, y + a, top, 'iron', { w: 2, cast: false });
      }
      this.cyl(x, y, r, top, top + h, m, { w: 1 });
      for (const k of [.3, .64]) this.path(ring(x, y, r, 32).map(p => [...p, top + h * k]), 2, true);
      this.loft(x, y, ring(0, 0, r, 32), [[top + h, 1], [top + h + r * .3, .42]], m, { smooth: true });
      this.cyl(x, y, r * .34, top + h + r * .3, top + h + r * .42, m, { w: 2, cast: false });
      if (o.pipe !== false) { const k = [.5, 1.04].map(f => [x + r * f, y - r * f]), up = top + h + r * .55, pt = ([a, b], v) => [a, b, v], w = r * .1; this.beam(pt(k[1], z), pt(k[1], up + w / 2), w, m); this.beam(pt(k[0], up), pt(k[1], up), w, m); this.beam(pt(k[0], top + h), pt(k[0], up), w, m); }
      return this;
    }
    // a wooden pergola, open above; vine: leaves over its back corner. The place under it is catch()'s
    pergola(x0, y0, x1, y1, z, h = 1.6, o = {}) {
      const t = .13, m = o.mat || 'wood', n = o.slats || Math.max(3, Math.round((y1 - y0) / .34));
      for (const [x, y] of [[x0, y0], [x1 - t, y0], [x0, y1 - t], [x1 - t, y1 - t]]) this.isoBox(x, y, z, x + t, y + t, z + h, m, { w: 2 });
      for (const y of [y0, y1 - t]) this.isoBox(x0 - .14, y, z + h, x1 + .14, y + t, z + h + .12, m, { w: 2, cast: false });
      for (let k = 0; k < n; k++) { const x = x0 + (x1 - x0 - .09) * k / (n - 1); this.isoBox(x, y0 - .2, z + h + .12, x + .09, y1 + .2, z + h + .23, m, { w: 2 }); }
      if (o.vine) { const w = x1 - x0, d = y1 - y0; this.bush(x0 + w * .3, y0 + d * .12, z + h + .3, .62, .34); this.bush(x0 + w * .72, y0 + d * .02, z + h + .26, .55, .3); this.bush(x0 + w * .02, y0 + d * .4, z + h + .22, .4, .24); }
      return this;
    }
    table(x, y, z, s = 1, mat = 'wood') {
      const b = (a, c, d, e, f, g) => this.isoBox(x + a * s, y + c * s, z + d * s, x + e * s, y + f * s, z + g * s, mat, { w: 2, cast: false });
      b(-.5, -.52, .16, .5, -.36, .22); for (const [i, j] of [[-.4, -.2], [.32, -.2], [-.4, .14], [.32, .14]]) b(i, j, 0, i + .08, j + .06, .36);
      b(-.55, -.28, .36, .55, .28, .43); b(-.5, .38, .16, .5, .54, .22); for (const i of [-.4, .32]) b(i, .42, 0, i + .08, .48, .16);
      this.casts.push([[[x - .5 * s, y - .5 * s], [x + .5 * s, y - .5 * s], [x + .5 * s, y + .5 * s], [x - .5 * s, y + .5 * s]], z + .3 * s, z + .43 * s]);
      return this;
    }
    // an air conditioner on a wall, or standing (o.stand: on legs that reach down to that height)
    acUnit(side, c, h, z, s = 1, o = {}) {
      const w = .72 * s, t = .34 * s, k = .5 * s, y = side === 'y', g = .06, b = y ? [h, c + g, z, h + w, c + g + t, z + k] : [c + g, h, z, c + g + t, h + w, z + k], f = c + g + t;
      if (o.stand != null) for (const e of [.12, .8]) this.beam(this.at(side, f - .08, h + w * e, o.stand), this.at(side, f - .08, h + w * e, z), .05 * s, 'iron');
      else for (const e of [.1, .84]) this.path([this.at(side, c, h + w * e, z - .03), this.at(side, f, h + w * e, z - .03)], 2);
      this.isoBox(...b, o.mat || 'white', { w: 2, cast: false });
      const q = [h + w * (y ? .38 : .6), z + k * .5], R = k * .36, circle = r => ring(q[0], q[1], r, 16);
      this.patch(side, f, circle(R), '#A9ABA8'); this.draw(side, f, circle(R), 2, true); this.draw(side, f, circle(R * .3), 2, true);
      const e = y ? h + w * .86 : h + w * .14; this.draw(side, f, [[e, z + k * .25], [e, z + k * .75]], 2);
      const p = proj(this.at(side, f, ...q)); this.fans = (this.fans || []).concat([[p.u, p.v, R * .82, side]]);
      return this;
    }
    /* A steel stair on the outside of a wall, a Z of flights: at every level a landing by the door, a walk along the wall,
       and in the outer lane the flight up to the next level's far end. h0 → h1: along the wall (the stairs climb from h1
       to h0), levels: the heights of the floors, the ground first; top: how far the walk reaches at the last one (its door). */
    fireEscape(side, c, h0, h1, levels, o = {}) {
      const STEP = '#9AA0A5';
      const out = o.out || 1.05, lane = out * .5, L = h1 - h0, a = h0 + L * .19, b = h1 - L * .24, t = .09, y = side === 'y', H = o.rail || .52, m = 'iron';
      const deck = (p, q, i, j, z) => { const x = y ? [p, c + i, z - t, q, c + j, z] : [c + i, p, z - t, c + j, q, z]; this.isoBox(...x, m, { w: 2, cast: true }); };
      const P = (h, off, z) => this.at(side, c + off, h, z);
      const G = o.first ? 0 : 1, last = levels.length - 1; // the ground needs no landing; the top one is only where the last flight arrives
      levels.forEach((z, k) => {
        if (k < G) return;
        deck(h0, a, 0, out, z);
        if (k < last) { deck(a, b, 0, lane, z); deck(b, h1, 0, out, z); } else if (o.top != null) { deck(a, o.top, 0, lane, z); this.rail([P(o.top, 0, z), P(o.top, lane, z)], H, { gap: .22 }); }
      });
      const flight = (h, k, z0, z1) => {
        // a tread and a riser for every step, and the string that carries them on the open side
        const n = Math.max(5, Math.round((z1 - z0) / .24)), i = lane + .05, H1 = j => h + (k - h) * j / n, Z = j => z0 + (z1 - z0) * j / n;
        for (let j = 0; j < n; j++) {
          this.face([P(H1(j), i, Z(j)), P(H1(j), out, Z(j)), P(H1(j), out, Z(j + 1)), P(H1(j), i, Z(j + 1))], this.tone(m, 'l'), { both: true });
          this.face([P(H1(j), i, Z(j + 1)), P(H1(j), out, Z(j + 1)), P(H1(j + 1), out, Z(j + 1)), P(H1(j + 1), i, Z(j + 1))], STEP, { both: true });
          this.edge(P(H1(j), i, Z(j + 1)), P(H1(j), out, Z(j + 1)), 2, null, 2e-3);
          this.edge(P(H1(j), i, Z(j)), P(H1(j), i, Z(j + 1)), 2, null, 2e-3); this.edge(P(H1(j), i, Z(j + 1)), P(H1(j + 1), i, Z(j + 1)), 2, null, 2e-3);
        }
        this.face([P(h, out, z0 - (z0 > levels[0] ? .12 : 0)), P(k, out, z1 - .12), P(k, out, z1 + .12), P(h, out, z0 + .12)], this.tone(m, 'r'), { both: true, w: 2 });
        this.rail([P(h, out, z0 + .12), P(k, out, z1 + .12)], H - .08, { gap: .26 });
      };
      for (let k = 0; k + 1 < levels.length; k++) flight(b, a, levels[k], levels[k + 1]);
      levels.forEach((z, k) => {
        if (k < G) return;
        if (k < last) this.rail([P(b, out, z), P(h1, out, z), P(h1, 0, z)], H, { gap: .22 });
        this.rail([P(h0, out, z), P(a, out, z)], H, { gap: .22 });
      });
      return this;
    }
    // a box of earth with leaves over its edge
    planter(x0, y0, x1, y1, z, h, o = {}) {
      this.isoBox(x0, y0, z, x1, y1, z + h, o.mat || 'concrete', { w: o.w || 2 });
      this.face([[x0 + .06, y0 + .06, z + h], [x1 - .06, y0 + .06, z + h], [x1 - .06, y1 - .06, z + h], [x0 + .06, y1 - .06, z + h]], 'soil', { on: true, w: 2 });
      return this.hedge(x0, y0, x1, y1, z + h, o.tall || .34, o);
    }
    // bushes shoulder to shoulder along a strip
    hedge(x0, y0, x1, y1, z, h = .4, o = {}) {
      const W = x1 - x0, D = y1 - y0, L = Math.max(W, D), r = Math.max(h * .8, Math.min(W, D) * .62), n = Math.max(1, Math.round(L / (r * 1.5)));
      for (let k = 0; k < n; k++) { const t = (k + .5 + (this.rnd() - .5) * .3) / n, j = .72 + this.rnd() * .58; this.bush(W >= D ? x0 + W * t : (x0 + x1) / 2, W >= D ? (y0 + y1) / 2 : y0 + D * t, z + h * .42 * j, r * (1.02 + this.rnd() * .22), h * .64 * j, o); }
      return this;
    }
    // leaves: one clump with a leafy edge, light from the left. (x, y, z) is its middle, ru half its width, rv half its height
    bush(x, y, z, ru, rv, o = {}) {
      const c = proj([x, y, z]), m = matOf(o.mat || 'leaf'), rnd = this.rnd, d = c.d + (o.near == null ? ru * .5 : o.near), leaf = o.leaf || Math.max(.075, Math.min(.19, (ru + rv) * .14));
      // narrower at the top (a conifer), flatter at the foot
      const girth = t => o.cone ? 1 - .62 * Math.max(0, -Math.sin(t)) ** 1.4 : 1, foot = t => Math.sin(t) > 0 ? .84 : 1;
      const lobes = (cu, cv, a, b, r) => { const n = Math.max(7, Math.round(Math.PI * (a + b) / (r * 1.55))), out = [], from = rnd() * 6; for (let k = 0; k < n; k++) { const t = from + (k + rnd() * .5) / n * Math.PI * 2, s = r * (.7 + rnd() * .7), j = .9 + rnd() * .16, g = j * girth(t); out.push([cu + Math.cos(t) * (a - s * .55) * g, cv + Math.sin(t) * (b - s * .55) * j * foot(t), s]); } return out; };
      const all = lobes(c.u, c.v, ru, rv, leaf), lit = lobes(c.u - ru * .13, c.v - rv * .14, ru * .8, rv * .78, leaf * .95);
      const body = (cu, cv, a, b) => { const P = []; for (let i = 0; i < 16; i++) { const t = i / 8 * Math.PI; P.push([cu + Math.cos(t) * a * girth(t), cv + Math.sin(t) * b * foot(t)]); } return P; };
      const core = body(c.u, c.v, ru * .94 - leaf * .5, rv * .94 - leaf * .5), light = body(c.u - ru * .13, c.v - rv * .14, ru * .76 - leaf * .4, rv * .74 - leaf * .4);
      const round = all.flatMap(([u, v, r]) => [[u - r, v], [u + r, v], [u, v - r], [u, v + r]]);
      this.raw(hull(round), [0, 0, d], paint(m.r, m.nr), { hides: false, shape: { lobes: all, core }, group: 'leaf' });
      this.raw(hull(round), [0, 0, d + 1e-3], paint(m.l, m.nl), { hides: false, shape: { lobes: lit, core: light }, group: 'leaf' });
      // what the leaves hide, and their edge: each lobe's arc outside the others
      this.raw(core, [0, 0, d], null);
      for (const [u, v, r] of all) { const P = []; for (let i = 0; i < 10; i++) P.push([u + r * Math.cos(i * Math.PI / 5), v + r * Math.sin(i * Math.PI / 5)]); this.raw(P, [0, 0, d], null); }
      const inside = (p, skip) => all.some((l, i) => i !== skip && Math.hypot(p[0] - l[0], p[1] - l[1]) < l[2] - 1e-3) || inPoly(core, p);
      all.forEach(([u, v, r], i) => {
        // round the lobe; where its edge goes under another one, the exact place
        const N = 12, on = t => [u + r * Math.cos(t), v + r * Math.sin(t)], out = t => !inside(on(t), i), S = Math.PI * 2 / N;
        const meet = (a, b) => { const from = out(a); for (let j = 0; j < 7; j++) { const m = (a + b) / 2; if (out(m) === from) a = m; else b = m; } return (a + b) / 2; };
        const arc = (a, b) => { const p = on(a), q = on(b); this.line2({ u: p[0], v: p[1], d: d + .01 }, { u: q[0], v: q[1], d: d + .01 }, o.w || 2, null); };
        for (let k = 0; k < N; k++) { const a = k * S, b = a + S, A = out(a), B = out(b); if (A && B) arc(a, b); else if (A !== B) { const m = meet(a, b); if (A) arc(a, m); else arc(m, b); } }
      });
      // a few leaves inside
      if (!o.plain) for (let k = Math.round(ru * rv * 14 + .6); k--;) { const u = c.u + (rnd() - .4) * ru * 1.1, v = c.v + (rnd() - .35) * rv * 1.1, r = leaf * .7, f = rnd() * 1.2; let q = null; for (let j = 0; j <= 4; j++) { const t = f + j / 4 * 2.2, p = [u + r * Math.cos(t), v + r * Math.sin(t)]; if (q) this.line2({ u: q[0], v: q[1], d: d + .01 }, { u: p[0], v: p[1], d: d + .01 }, 2, null); q = p; } }
      return this;
    }
    // a tree. kind: round (default), cone, tall (a column), palm, bamboo (o.n culms), bare; h: its height, r: half the width of its leaves
    tree(x, y, z, h = 1.6, r = .55, o = {}) {
      const kind = o.kind || 'round', t = o.trunk || Math.max(.05, r * .14), bark = o.bark || 'wood', o2 = { mat: o.mat, ...(o.o || {}) };
      if (kind === 'palm') {
        this.beam([x, y, z], [x + .06 * h, y - .04 * h, z + h * .8], t, bark, { w: 2 });
        const c = proj([x + .06 * h, y - .04 * h, z + h * .8]), m = matOf(o.mat || 'leaf'), d = c.d + r * .6;
        for (let k = 0; k < 9; k++) {
          const a = k / 9 * Math.PI * 2 + .2, L = r * 1.5 * (.86 + this.rnd() * .25), tip = [c.u + Math.cos(a) * L, c.v + Math.sin(a) * L * .55 + r * .36], mid = [c.u + Math.cos(a) * L * .55, c.v + Math.sin(a) * L * .3 - r * .34], nx = -Math.sin(a) * r * .14, ny = r * .17;
          for (const [P, pt] of [[[[c.u, c.v], [mid[0] - nx, mid[1] - ny], tip], paint(m.l, m.nl)], [[[c.u, c.v], [mid[0] + nx, mid[1] + ny], tip], paint(m.r, m.nr)]]) { this.raw(P, [0, 0, d + k * 1e-3], pt); }
          for (const s of [-1, 1]) { const e = [mid[0] + s * nx, mid[1] + s * ny]; this.line2({ u: c.u, v: c.v, d: d + .1 }, { u: e[0], v: e[1], d: d + .1 }, 2, null); this.line2({ u: e[0], v: e[1], d: d + .1 }, { u: tip[0], v: tip[1], d: d + .1 }, 2, null); }
        }
        this.casts.push([ring(x, y, r * .8, 8), z + h * .7, z + h * .8], [ring(x, y, t, 6), z, z + h * .8]);
        return this;
      }
      if (kind === 'bamboo') {
        // o.n culms, straight up, each with its joints; light clouds of leaves only at the top
        const greens = ['#a9bf74', '#8fae62', '#bcc584'], leaves = ['#a5bf6b', '#b9cb80', '#93b05f'];
        for (let k = 0, n = o.n || 5; k < n; k++) {
          const a = k * 2.4 + this.rnd(), q = r * .85 * Math.sqrt((k + .5) / n), H = h * (.84 + this.rnd() * .18), lean = (this.rnd() - .5) * .08 * h, at = t => [x + q * Math.cos(a) + lean * t * t, y + q * Math.sin(a) - lean * .7 * t * t, z + H * t], t = o.trunk || .11, mat = o.mat || leaves[(k + Math.round(x * 3 + y * 5) + 60) % 3], S = Math.min(1, h * .16);
          this.beam(at(0), at(.97), t, greens[k % 3], { w: 3 }); for (let j = 1; j < H; j++) { const p = at(j / H); this.edge([p[0] - t * .4, p[1] + t * .4, p[2]], [p[0] + t * .4, p[1] - t * .4, p[2]], 3, null, .05); }
          this.bush(...at(.93), .62 * S, .4 * S, { mat, leaf: .15, plain: true, w: 3 }); if (k % 2 === 0) this.bush(...at(.76), .46 * S, .22 * S, { mat, leaf: .13, plain: true, w: 3 });
        }
        this.casts.push([ring(x, y, r, 10), z + h * .5, z + h * .95]);
        return this;
      }
      const low = kind === 'cone' ? .16 : kind === 'tall' ? .14 : .36, rv = h * (1 - low) / 2;
      this.beam([x, y, z], [x, y, z + h * (low + .12)], t, bark, { w: 2, open: true });
      if (kind === 'round') { this.bush(x, y, z + h * low + rv, r * 1.2, rv, o2); }
      else this.bush(x, y, z + h * low + rv, r * 1.15, rv, { cone: kind === 'cone', ...o2 });
      this.casts.push([ring(x, y, r * .85, 10), z + h * low, z + h * .92], [ring(x, y, t, 4), z, z + h * low]);
      return this;
    }
    // street things
    bollard(x, y, z, h = .3, mat = 'iron') { return this.cyl(x, y, .05, z, z + h, mat, { n: 8, w: 2, cast: false }); }
    bench(x0, y0, x1, y1, z, h = .2, mat = 'wood') { return this.isoBox(x0, y0, z, x1, y1, z + h, mat, { w: 2, cast: false }); }
    lampPost(x, y, z, h = 1.5, o = {}) {
      this.beam([x, y, z], [x, y, z + h], .05, 'iron'); this.ball(x, y, z + h + .06, .09, 'white');
      this.glow([x, y, z + h + .06], o.r || 1.1, .8); return this;
    }
    // a scooter parked by a wall, side on to us
    // a parked bicycle in the plane 'y' or 'x', its back wheel at h; mat: the frame
    bicycle(side, c, h, z = 0, s = 1, mat = '#4f7f8c') {
      const q = (a, b) => [h + a * s, z + b * s], bar = (a, b) => this.beam(this.at(side, c, ...q(...a)), this.at(side, c, ...q(...b)), .075 * s, mat, { w: 3, cast: false });
      for (const a of [0, .82]) { const P = ring(q(a, .25)[0], q(a, .25)[1], .25 * s, 18); this.draw(side, c, P, 2, true); this.draw(side, c, ring(q(a, .25)[0], q(a, .25)[1], .215 * s, 18), 3, true); this.draw(side, c, ring(q(a, .25)[0], q(a, .25)[1], .05 * s, 8), 3, true); }
      for (const [a, b] of [[[0, .25], [.24, .62]], [[.24, .62], [.36, .25]], [[.36, .25], [0, .25]], [[.24, .62], [.7, .64]], [[.36, .25], [.7, .64]], [[.82, .25], [.67, .78]]]) bar(a, b);
      this.draw(side, c, [q(.12, .72), q(.32, .72)], 1); this.draw(side, c, [q(.58, .8), q(.78, .76)], 1); return this;
    }
    scooter(x, y, z, s = 1, mat = '#6f7477') {
      const c = proj([x, y, z]), d = c.d + 1, m = matOf(mat), pts = P => P.map(p => [c.u + p[0] * s, c.v + (-p[1] - p[0] * .5) * s]);
      const part = (k, pt, ...P) => this.sheet(pts(P), d + k * .01, typeof pt === 'string' ? (m[pt] ? paint(m[pt], m['n' + pt]) : flat(pt)) : pt, 2);
      const wheel = (a, r) => { const P = ring(a, r, r, 14); part(0, '#3f4245', ...P); part(1, 't', ...P.map(p => [a + (p[0] - a) * .5, r + (p[1] - r) * .5])); };
      wheel(-.56, .19); wheel(.5, .19);
      part(2, 'r', [-.34, .13], [.2, .13], [.2, .27], [-.4, .27]);                                           // the floor
      part(3, 'l', [.06, .15], [.3, .13], [.62, .3], [.74, .46], [.66, .58], [.16, .58], [.04, .42]);        // the engine's cover and the tail
      part(4, '#4b4745', [.02, .57], [.6, .55], [.74, .62], [.66, .7], [.2, .73], [.02, .68]);               // the seat
      part(5, '#C4553D', [.7, .47], [.78, .5], [.77, .57], [.69, .56]);                                      // the tail lamp
      part(2, 't', [-.72, .34], [-.62, .42], [-.44, .4], [-.36, .28], [-.44, .3], [-.6, .33]);              // the front mudguard
      part(6, 'l', [-.46, .22], [-.32, .2], [-.24, .5], [-.3, .84], [-.44, .86], [-.5, .5]);                 // the leg shield
      part(7, 'r', [-.52, .84], [-.26, .84], [-.24, .94], [-.34, 1.02], [-.5, .98]);                         // the head
      part(8, '#EFEAE0', [-.56, .86], [-.49, .85], [-.48, .95], [-.55, .95]);                                // its lamp
      for (const P of [[[-.36, .98], [-.2, 1.06]], [[-.42, 1], [-.5, 1.2]]]) { const [a, b] = pts(P); this.line2({ u: a[0], v: a[1], d: d + .2 }, { u: b[0], v: b[1], d: d + .2 }, 1); }
      { const [a] = pts([[-.52, 1.24]]); const P = ring(0, 0, .05 * s, 8).map(p => [a[0] + p[0], a[1] + p[1]]); this.sheet(P, d + .1, paint(m.t, m.nt), 2); }
      this.casts.push([[[x - .15 * s, y - .6 * s], [x + .15 * s, y - .6 * s], [x + .15 * s, y + .6 * s], [x - .15 * s, y + .6 * s]], z, z + .5 * s]);
      return this;
    }
    // a cut-out turned to us: a convex polygon on the page at one distance
    sheet(P, d, pt, w = 2) { this.raw(P, [0, 0, d], pt); if (w) P.forEach((s, i) => { const e = P[(i + 1) % P.length]; this.line2({ u: s[0], v: s[1], d: d + 1e-3 }, { u: e[0], v: e[1], d: d + 1e-3 }, w, null); }); return this; }

    /* ---- light after dark ---- */
    // a lamp on a wall: a small bright glass and its glow
    lamp(side, c, h, z, o = {}) {
      if (o.body !== false) { const y = side === 'y', t = .05, k = .1; this.isoBox(...(y ? [h - t, c, z - k, h + t, c + t, z + k] : [c, h - t, z - k, c + t, h + t, z + k]), 'white', { w: 2, cast: false }); }
      this.glow(this.at(side, c + .06, h, z), o.r || .9, o.a || .9);
      return this;
    }
    glow(p, r = 1, a = .8, o = {}) { const c = proj(p); this.glows.push({ u: c.u, v: c.v, r, a, ry: o.ry || r, core: o.core !== false, blink: o.blink, red: o.red, flash: o.flash }); return this; }
    // light lying on the ground in front of a door
    pool(x, y, r, a = .5) { const c = proj([x, y, 0]); this.glows.push({ u: c.u, v: c.v, r: r * 1.2, ry: r * .7, a, core: false }); return this; }
    // a red light on a mast, slowly on and off
    beacon(x, y, z) { return this.glow([x, y, z], .34, 1, { red: true, blink: true }); }
    // the light of a lighthouse: every 20 seconds two white flashes and a red one
    lighthouse(x, y, z, r = 2.4) { this.glow([x, y, z], r * .5, .8, { core: false }); this.glow([x, y, z], r, 1, { flash: 'white' }); return this.glow([x, y, z], r, 1, { red: true, flash: 'red' }); }

    /* ---- the ground ---- */
    // the slab the building stands on: a thin plate with a thick edge, from (x0, y0) to (x1, y1), its top at z 0
    slab(x0, y0, x1, y1, o = {}) {
      const D = o.deep || .3, m = matOf(o.mat || 'slab');
      this.ground = { x0, y0, x1, y1, D };
      const n0 = this.faces.length;
      this.isoBox(x0, y0, -D, x1, y1, 0, m, { cast: false });
      for (const f of this.faces.slice(n0)) f.base = true;
      return this;
    }
    // a patch of ground (a road, a lawn, water): under the shadow
    lot(pts, mat, o = {}) {
      if (typeof pts[0] === 'number') { const [a, b, c, d] = pts; pts = [[a, b], [c, b], [c, d], [a, d]]; }
      for (const t of isConvex(pts) ? [pts] : ears(area(pts) < 0 ? pts.slice().reverse() : pts)) { const f = this.face(t.map(p => [...p, o.z || 0]), mat, { on: true, both: true }); if (f) f.base = true; }
      if (o.w !== 0) this.path(pts.map(p => [...p, o.z || 0]), o.w || 2, true);
      return this;
    }
    // a roof or terrace that shows the shadow of what stands on it
    onto(x0, y0, x1, y1, z) { this.catch.push({ poly: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z, face: this.faces.length }); return this; }
    // tiles: a grid of thin lines
    grid(x0, y0, x1, y1, z, sx, sy = sx) {
      const nx = Math.round((x1 - x0) / sx), ny = Math.round((y1 - y0) / sy);
      for (let i = 1; i < nx; i++) this.path([[x0 + (x1 - x0) * i / nx, y0, z], [x0 + (x1 - x0) * i / nx, y1, z]], 3);
      for (let i = 1; i < ny; i++) this.path([[x0, y0 + (y1 - y0) * i / ny, z], [x1, y0 + (y1 - y0) * i / ny, z]], 3);
      return this;
    }

    /* ---- what moves (drawn over the building, left out of the line drawing) ---- */
    // someone walking there and back along points in space; s: their height in units, secs: the whole way there, umbrella: its colour.
    // robe: the colour of a court robe, over trousers (hakama) and under a black hat with aoi leaves, or long hair (o.hair); parasol: they carry a
    // great red one, with flowers of this colour on top. once: one way, then again from the start.
    walker(pts, o = {}) { this.life.push({ kind: 'walker', pts: pts.map(p => proj([p[0], p[1], p[2] || 0])), s: o.s || .62, secs: o.secs || 24, from: o.from || 0, coat: o.coat || '#b8735c', dog: o.dog, umbrella: o.umbrella, robe: o.robe, hakama: o.hakama || '#f3efe6', hair: o.hair, parasol: o.parasol, once: o.once, stay: o.stay }); return this; }
    animal(kind, pts, o = {}) { this.life.push({ kind, pts: pts.map(p => proj([p[0], p[1], p[2] || 0])), s: o.s || .5, secs: o.secs || 26, from: o.from || 0 }); return this; }
    // someone on a bicycle
    cyclist(pts, o = {}) { this.life.push({ kind: 'cyclist', pts: pts.map(p => proj([p[0], p[1], p[2] || 0])), s: o.s || .8, secs: o.secs || 14, from: o.from || 0, coat: o.coat || '#b8735c' }); return this; }
    /* A Ferris wheel facing 'y' or 'x', its axle at h, z: the rim and the legs stand still, the spokes and the cabins turn
       (still in the line drawing). feet: the height of its ground, n: cabins, mats: rim, legs, and the cabins in turn. */
    ferris(side, c, h, z, r, o = {}) {
      const [rim, leg, ...cabs] = o.mats || ['#cf6d86', '#6fb3b0', '#e2bd62', '#d9849a', '#7fb8c4'], n = o.n || 20, at = (k, t) => { const a = t / 48 * Math.PI * 2; return [h + r * k * Math.cos(a), z + r * k * Math.sin(a)]; }, b = side === 'y' ? 1 : -1;
      for (const e of [-.42, .42]) this.beam(this.at(side, c - .3, h + e * r, o.feet || 0), this.at(side, c - .12, h, z), .09, leg, { w: 2 });
      for (let t = 0; t < 48; t++) for (const [k0, k1, m] of [[.86, .91, rim], [.6, .63, 'white']]) this.face([at(k0, t), at(k0, t + 1), at(k1, t + 1), at(k1, t)].map(p => this.at(side, c, ...p)), m, { both: true, w: [2, 0, 2, 0] });
      for (const e of [-.42, .42]) this.beam(this.at(side, c + .3, h + e * r, o.feet || 0), this.at(side, c + .12, h, z), .11, leg, { w: 2 });
      this.life.push({ kind: 'ferris', at: proj(this.at(side, c, h, z)), b, r, n, cabs, leg }); return this;
    }
    // a flag on a pole (it stays, still, in the line drawing)
    flag(x, y, z, h, o = {}) { this.beam([x, y, z], [x, y, z + h], o.t || .05, 'steel'); const p = proj([x, y, z + h]); this.life.push({ kind: 'flag', at: p, s: o.s || .7, bands: o.bands || ['#c9574a'], mark: o.mark, dir: o.dir || 1 }); return this; }
    birds(x, y, z, n = 3, o = {}) { const c = proj([x, y, z]); this.life.push({ kind: 'birds', at: c, n, span: o.span || 5, secs: o.secs || 26 }); return this; }
    // small waves that slide on water
    ripples(x0, y0, x1, y1, z = 0, n = 8) { this.life.push({ kind: 'ripples', z, box: [x0, y0, x1, y1], n }); return this; }
    // something that drives or floats along a line: a car, a bus (o.band: its stripe), a train, a shinkansen (along x), a boat. a palanquin, an oxcart
    // or a rider of the Aoi Matsuri (along x). o.clip: points in space round the part of the page it can be seen in (a train that comes out of a
    // building). o.behind: outlines of what stands in front of it (the posts of a torii). o.stay: it belongs
    // to the picture, so the line drawing and the small picture show it too, standing still
    vehicle(kind, pts, o = {}) { this.life.push({ kind, band: o.band, stay: o.stay, clip: (o.clip || o.behind) && { id: 'iso~v' + this.life.length, polys: o.clip ? [o.clip.map(proj)] : o.behind.map(q => q.map(proj)), out: !o.clip }, pts: pts.map(p => proj([p[0], p[1], p[2] || 0])), axis: Math.abs(pts[1][0] - pts[0][0]) > Math.abs(pts[1][1] - pts[0][1]) ? 'x' : 'y', back: pts[1][0] + pts[1][1] < pts[0][0] + pts[0][1], s: o.s || 1, secs: o.secs || 18, from: o.from || 0, mat: o.mat || '#c9574a', once: o.once }); return this; }
    // someone sitting on something z high, seen from behind (part of the picture: they do not walk off). front: they face us, legs: their colour
    sit(x, y, z, s = .56, coat = '#5f7a8c', o = {}) {
      const c = proj([x, y, z]), d = c.d + .25, k = matOf(coat), P = L => L.map(([a, b]) => [c.u + a * s, c.v - b * s]);
      this.sheet(P([[-.2, -.02], [.2, -.02], [.19, .4], [.1, .52], [-.1, .52], [-.19, .4]]), d, paint(k.l, k.nl));
      if (o.front) { const l = matOf(o.legs || '#4a4d57'); this.sheet(P([[-.19, .1], [.19, .1], [.17, -.36], [.03, -.36], [0, -.1], [-.03, -.36], [-.17, -.36]].filter((_, i) => i !== 4)), d + .01, paint(l.l, l.nl)); } this.raw(ring(c.u, c.v - .68 * s, .15 * s, 12), [0, 0, d + .02], o.front ? paint('#e9cdb4', '#6b6467') : paint('#7a6354', '#23272e')); if (o.front) this.raw(ring(c.u, c.v - .68 * s, .15 * s, 12).filter(q => q[1] < c.v - .7 * s), [0, 0, d + .025], paint('#3a322f', '#1c1f26')); const h = ring(c.u, c.v - .68 * s, .15 * s, 12); h.forEach((p, i) => { const q = h[(i + 1) % 12]; this.line2({ u: p[0], v: p[1], d: d + .03 }, { u: q[0], v: q[1], d: d + .03 }, 3, null); });
      return this;
    }
    // someone standing, seen from behind (part of the picture: they stay). paper: they hold up a strip of white paper; umbrella: its colour; robe: a priest
    // in a long robe with wide sleeves (in the colour of the coat) and a black cap
    stand(x, y, z, s = .62, coat = '#5f7a8c', o = {}) {
      const c = proj([x, y, z]), d = c.d + .2, k = matOf(coat), P = L => L.map(([a, b]) => [c.u + a * s, c.v - b * s]), legs = matOf(o.legs || '#4a4d57');
      if (o.robe) {
        for (const s of [-1, 1]) this.sheet(P([[.1 * s, .76], [.17 * s, .72], [.33 * s, .4], [.3 * s, .2], [.12 * s, .32]]), d + (s < 0 ? .012 : 0), paint(s < 0 ? k.l : k.r, s < 0 ? k.nl : k.nr), 3);
        this.sheet(P([[-.2, .02], [.2, .02], [.15, .5], [.13, .78], [-.13, .78], [-.15, .5]]), d + .006, paint(k.l, k.nl), 2); this.raw(ring(c.u, c.v - .88 * s, .1 * s, 10), [0, 0, d + .02], paint('#4d413b', '#23272e'));
        this.sheet(P([[-.11, .88], [.11, .88], [.09, 1.02], [.04, 1.14], [-.06, 1.14], [-.1, 1.02]]), d + .025, paint('#2f3136', '#15181f'), 3); this.casts.push([ring(x, y, .2 * s, 6), z, z + s]); return this;
      }
      this.sheet(P([[-.11, .01], [.11, .01], [.12, .42], [-.12, .42]]), d, paint(legs.l, legs.nl), 3); this.sheet(P([[-.16, .34], [.16, .34], [.18, .66], [.1, .8], [-.1, .8], [-.18, .66]]), d + .01, paint(k.l, k.nl));
      const h = ring(c.u, c.v - .9 * s, .105 * s, 10); this.raw(h, [0, 0, d + .02], paint(o.hair || '#4d413b', '#23272e')); h.forEach((p, i) => { const q = h[(i + 1) % 10]; this.line2({ u: p[0], v: p[1], d: d + .03 }, { u: q[0], v: q[1], d: d + .03 }, 3, null); });
      if (o.umbrella) { this.line2({ u: c.u + .1 * s, v: c.v - .6 * s, d: d + .04 }, { u: c.u + .06 * s, v: c.v - 1.1 * s, d: d + .04 }, 2, null); this.sheet(P([[-.46, .96], [-.38, 1.17], [-.2, 1.31], [.05, 1.36], [.3, 1.31], [.48, 1.17], [.56, .96], [.31, 1.01], [.05, .97], [-.21, 1.01]]), d + .05, flat(o.umbrella)); }
      if (o.paper) this.sheet(P([[.17, .74], [.27, .78], [.25, 1.16], [.15, 1.12]]), d + .04, paint('#faf7ef', '#a9a59b')); this.casts.push([ring(x, y, .14 * s, 6), z, z + .9 * s]);
      return this;
    }
    // a fire of crossed logs on the ground, s high; its flames move, and light the place after dark
    fire(x, y, z, s = .8) {
      for (const [a, b] of [[-.42, -.1], [.42, .1], [-.1, .42], [.12, -.42]]) this.beam([x + a * s, y + b * s, z], [x - a * s * .25, y - b * s * .25, z + s * .42], s * .12, 'wood', { w: 2 });
      this.life.push({ kind: 'fire', at: proj([x + .05 * s, y + .05 * s, z + .1 * s]), s }); this.glow([x, y, z + s * .5], 1.8 * s, .8, { core: false }); return this.pool(x, y, 2.4 * s, .45);
    }
    // a carp that swims along points in space, round and round or there and back; o: s, coat, secs, from
    koi(pts, o = {}) { this.walker(pts, { s: .5, coat: '#e2703a', ...o }); this.life[this.life.length - 1].kind = 'koi'; return this; }
    // steam, smoke
    steam(x, y, z, s = 1) { this.life.push({ kind: 'steam', at: proj([x, y, z]), s }); return this; }
    cat(x, y, z, s = .4) { this.life.push({ kind: 'sitcat', at: proj([x, y, z]), s }); return this; }
  }
  // points round a circle, one of them exactly where a round wall turns away from us
  function ring(x, y, r, n = 32, ry = r) { const P = []; for (let i = 0; i < n; i++) { const a = -Math.PI / 4 + i / n * Math.PI * 2; P.push([x + r * Math.cos(a), y + ry * Math.sin(a)]); } return P; }
  const row01 = n => Array.from({ length: n }, (_, i) => (i + .5) / n);
  const inPoly = (P, p) => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], c = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]); if (c === 0) continue; if (s && Math.sign(c) !== s) return false; s = Math.sign(c); } return true; };
  const isConvex = P => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], c = P[(i + 2) % P.length], k = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); if (Math.abs(k) < 1e-9) continue; if (s && Math.sign(k) !== s) return false; s = Math.sign(k); } return true; };
  // a plan cut into convex parts (ear clipping); wound like area() > 0
  function ears(P) {
    if (isConvex(P)) return [P];
    const out = []; P = P.slice();
    for (let guard = 500; P.length > 3 && guard--;) {
      for (let i = 0; i < P.length; i++) {
        const a = P[(i + P.length - 1) % P.length], b = P[i], c = P[(i + 1) % P.length];
        if (area([a, b, c]) <= 1e-9 || P.some(p => p !== a && p !== b && p !== c && inPoly([a, b, c], p))) continue;
        out.push([a, b, c]); P.splice(i, 1); break;
      }
      if (isConvex(P)) break;
    }
    out.push(P);
    return out;
  }

  /* ================= what can be seen ================= */
  // faces by place on the page, so each is only compared with those near it
  let looks = 0; // one count for every Near: they share the faces, and mark them with it
  class Near {
    constructor(faces, size) { this.size = size; this.cells = new Map(); for (const f of faces) this.add(f); }
    add(f) { this.each(f.box, k => { const c = this.cells.get(k); if (c) c.push(f); else this.cells.set(k, [f]); }); }
    each([x0, y0, x1, y1], fn) { const s = this.size; for (let i = Math.floor(x0 / s); i <= Math.floor(x1 / s); i++) for (let j = Math.floor(y0 / s); j <= Math.floor(y1 / s); j++) fn(i * 4096 + j); }
    find(box) { const out = [], n = ++looks; this.each(box, k => { for (const f of this.cells.get(k) || []) if (f.stamp !== n) { f.stamp = n; if (!apart(f.box, box)) out.push(f); } }); return out; }
  }
  const depth = (f, u, v) => f.plane[0] * u + f.plane[1] * v + f.plane[2];
  // where two faces overlap on the page, how much nearer a is than b: [least, most] (null: they do not overlap)
  function gap(a, b, part) { let lo = 1e9, hi = -1e9; for (const [u, v] of part) { const d = depth(a, u, v) - depth(b, u, v); if (d < lo) lo = d; if (d > hi) hi = d; } return [lo, hi]; }

  // faces that run through each other are cut where they meet, and the cut is drawn
  function cutThrough(m, faces) {
    const solid = faces.filter(f => f.paint && !f.shape && !f.on), near = new Near(solid, 1.5), out = [];
    let budget = 4000;
    for (let i = 0; i < solid.length; i++) {
      const f = solid[i]; if (f.gone) continue;
      for (const g of near.find(f.box)) {
        if (g === f || g.gone || f.gone || g.key === f.key || budget < 0) continue;
        const part = meet(f.poly, g.poly); if (!part || Math.abs(area(part)) < 1e-3) continue;
        const [lo, hi] = gap(f, g, part); if (lo > -.03 || hi < .03) continue;
        // the line on the page where both are equally near
        const A = f.plane[0] - g.plane[0], B = f.plane[1] - g.plane[1], D = f.plane[2] - g.plane[2], L = Math.hypot(A, B); if (L < 1e-9) continue;
        const o = [-A * D / L / L, -B * D / L / L], p = [o[0] - B / L * 99, o[1] + A / L * 99], q = [o[0] + B / L * 99, o[1] - A / L * 99];
        const cut = f.poly.length && Math.abs(area(f.poly)) < Math.abs(area(g.poly)) ? f : g; budget--;
        const pieces = [cutBy(cut.poly, p, q), cutBy(cut.poly, p, q, false)].filter(P => P.length > 2 && Math.abs(area(P)) > 1e-4);
        if (pieces.length < 2) continue;
        const ends = []; for (let k = 0; k < part.length; k++) { const a = part[k], b = part[(k + 1) % part.length], da = A * a[0] + B * a[1] + D, db = A * b[0] + B * b[1] + D; if ((da < 0) !== (db < 0)) { const t = da / (da - db); ends.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }
        if (ends.length === 2) { const e = ends.map(([u, v]) => ({ u, v, d: Math.max(depth(f, u, v), depth(g, u, v)) + 2e-3 })); m.line2(e[0], e[1], 2, null); }
        cut.gone = true;
        for (const P of pieces) { const n = { ...cut, poly: P, box: box2(P), gone: false, stamp: 0 }; solid.push(n); near.add(n); }
      }
    }
    return faces.filter(f => !f.gone).concat(solid.slice(faces.filter(f => f.paint && !f.shape && !f.on).length).filter(f => !f.gone));
  }

  // each line cut to the parts nothing is in front of
  function hideLines(m, faces) {
    const near = new Near(faces.filter(f => f.hides), 1), planes = new Map(), out = [];
    for (const f of faces) if (f.paint && !f.on && !f.shape) { const l = planes.get(f.key); if (l) l.push(f); else planes.set(f.key, [f]); }
    // the part of a → b inside a face's edge: [from, to] along it
    const within = (P, a, b, inset) => {
      let t0 = 0, t1 = 1;
      for (let i = 0; i < P.length; i++) {
        const p = P[i], q = P[(i + 1) % P.length], nx = p[1] - q[1], ny = q[0] - p[0], L = Math.hypot(nx, ny); if (L < 1e-9) continue;
        const da = (nx * (a.u - p[0]) + ny * (a.v - p[1])) / L - inset, db = (nx * (b.u - p[0]) + ny * (b.v - p[1])) / L - inset;
        if (da < 0 && db < 0) return null;
        if (da < 0) t0 = Math.max(t0, da / (da - db)); else if (db < 0) t1 = Math.min(t1, da / (da - db));
        if (t0 >= t1) return null;
      }
      return [t0, t1];
    };
    for (const e of m.edges.values()) {
      const { a, b, w } = e, L = Math.hypot(a.u - b.u, a.v - b.v), hid = [];
      const box = [Math.min(a.u, b.u) - 1e-3, Math.min(a.v, b.v) - 1e-3, Math.max(a.u, b.u) + 1e-3, Math.max(a.v, b.v) + 1e-3];
      for (const f of near.find(box)) {
        const s = within(f.poly, a, b, 6e-4); if (!s) continue;
        const da = depth(f, a.u, a.v) - a.d - 5e-5, db = depth(f, b.u, b.v) - b.d - 5e-5, at = t => da + (db - da) * t;
        let [t0, t1] = s; const p = at(t0), q = at(t1);
        if (p <= 0 && q <= 0) continue;
        if (p <= 0) t0 = t0 + (t1 - t0) * (-p / (q - p)); else if (q <= 0) t1 = t0 + (t1 - t0) * (p / (p - q));
        // touching is not hiding: a line on the seam where two things meet stays
        if (Math.max(p, q) < 1e-3 && !f.on) continue;
        hid.push([t0, t1]);
      }
      // no line where the wall goes on past it in the same plane and the same colour
      for (const f of e.owners) {
        const P = f.poly, cu = P.reduce((s, p) => s + p[0], 0) / P.length, cv = P.reduce((s, p) => s + p[1], 0) / P.length;
        let nu = -(b.v - a.v) / L, nv = (b.u - a.u) / L; if ((cu - a.u) * nu + (cv - a.v) * nv > 0) { nu = -nu; nv = -nv; }
        const k = 4e-3, a2 = { u: a.u + nu * k, v: a.v + nv * k }, b2 = { u: b.u + nu * k, v: b.v + nv * k };
        for (const g of planes.get(f.key) || []) if (g !== f && g.paint === f.paint && !apart([box[0] - .01, box[1] - .01, box[2] + .01, box[3] + .01], g.box)) { const s = within(g.poly, a2, b2, 0); if (s) hid.push(s); }
      }
      hid.sort((p, q) => p[0] - q[0]);
      let t = 0; const seen = (p, q) => { if ((q - p) * L > .012) out.push([a.u + (b.u - a.u) * p, a.v + (b.v - a.v) * p, a.u + (b.u - a.u) * q, a.v + (b.v - a.v) * q, w]); };
      for (const [p, q] of hid) { if (p > t) seen(t, p); if (q > t) t = q; }
      if (t < 1) seen(t, 1);
    }
    return out;
  }

  // the washes from back to front; of those that may come next, one in the colour just used, so equal ones become one path
  function order(faces) {
    const list = faces.filter(f => f.paint), near = new Near(list, 1.5);
    list.forEach((f, i) => { f.i = i; f.after = []; f.before = new Map(); f.wait = 0; });
    for (const f of list) for (const g of near.find(f.box)) {
      if (g.i <= f.i) continue;
      let first, much = 1e9; // the one behind, and how much it matters
      if (f.key === g.key || (f.base && g.base && f.on && g.on)) first = f.seq < g.seq ? f : g;
      else if (f.base !== g.base && (f.base || g.base) && (f.base ? !g.base : !f.base)) continue; // the ground comes before everything (draw)
      else {
        const part = meet(f.poly, g.poly); if (!part || Math.abs(area(part)) < 2e-4) continue;
        const [lo, hi] = gap(f, g, part), mid = (lo + hi) / 2;
        first = Math.abs(mid) < 1e-6 ? (f.seq < g.seq ? f : g) : mid < 0 ? f : g; much = Math.abs(area(part)) * Math.min(1, Math.abs(mid));
      }
      const then = first === f ? g : f; first.after.push(then); then.before.set(first, much); then.wait++;
    }
    const out = [], ready = new Map(); let left = list.length, last = null;
    const add = f => { const k = f.paint.key + (f.base ? '' : '|'); const b = ready.get(k); if (b) b.push(f); else ready.set(k, [f]); };
    for (const f of list) if (!f.wait) add(f);
    while (left) {
      let key = last && ready.has(last) ? last : null;
      if (!key) { let most = 0; for (const [k, b] of ready) if (b.length > most) { most = b.length; key = k; } }
      let f;
      if (key) { const b = ready.get(key); f = b.pop(); if (!b.length) ready.delete(key); }
      else { untie(list); for (const g of list) if (!g.done && !g.wait) add(g); continue; }
      if (f.done) continue;
      f.done = true; left--; last = key; out.push(f);
      for (const g of f.after) if (g.before.has(f) && !--g.wait) add(g);
    }
    return out;
  }

  // faces that overlap in a ring (each behind the next) have no right order: let go of the overlap that matters least
  function untie(list) {
    const seen = new Map(), way = []; let f = list.find(g => !g.done);
    while (!seen.has(f)) { seen.set(f, way.length); let next; for (const g of f.before.keys()) if (!g.done) { next = g; break; } way.push([f, next]); f = next; }
    const [then, first] = way.slice(seen.get(f)).reduce((a, b) => b[0].before.get(b[1]) < a[0].before.get(a[1]) ? b : a);
    then.before.delete(first); then.wait--;
  }

  // light only where the window can be seen
  function clearLights(m, faces) {
    const near = new Near(faces.filter(f => f.hides), 1), out = [];
    for (const l of m.lights) {
      let parts = [l.poly];
      for (const f of near.find(box2(l.poly))) {
        const both = meet(l.poly, f.poly); if (!both || Math.abs(area(both)) < 1e-4) continue;
        const [lo, hi] = gap(f, l, both); if (lo + hi < 5e-5) continue;
        parts = parts.flatMap(p => meet(p, f.poly) ? without(p, f.poly) : [p]);
        if (parts.length > 400) break;
      }
      if (parts.length) out.push({ ...l, parts });
    }
    return out;
  }

  /* ================= the picture ================= */
  let count = 0;
  const SHADOW_REACH = 6; // a tall building's shadow is kept short, so it stays on the page
  const reach = z => SHADOW_REACH * Math.tanh(z / SHADOW_REACH);
  /* Gives { svg, w, h: its size in its own pixels, horizon: how far down the ground behind the building begins,
     base: its front corner, shade: what Iso.cast needs }. make() turns it into an element for the page */
  function draw(m) {
    const id = 'iso~', G = m.ground;
    const faces = cutThrough(m, m.faces);
    const lines = hideLines(m, faces), washes = order(faces), lights = clearLights(m, faces);
    // its box: the building and its slab, not the shadow
    let [x0, y0, x1, y1] = [1e9, 1e9, -1e9, -1e9];
    for (const f of faces) { x0 = Math.min(x0, f.box[0]); y0 = Math.min(y0, f.box[1]); x1 = Math.max(x1, f.box[2]); y1 = Math.max(y1, f.box[3]); }
    // every drawing is about as large as the next one, whatever its building measures
    const W = x1 - x0, H = y1 - y0, S = Math.min(400 / W, 430 / H, Math.sqrt(92000 / (W * H))), PAD = 2;
    const X = u => +((u - x0) * S + PAD).toFixed(1), Y = v => +((v - y0) * S + PAD).toFixed(1), pt = p => X(p[0]) + ' ' + Y(p[1]);
    const poly = P => 'M' + P.map(pt).join('L') + 'Z', w = Math.round(W * S + PAD * 2), h = Math.round(H * S + PAD * 2);
    const disc = ([u, v, r]) => { r = +(r * S).toFixed(1); return `M${X(u) - r} ${Y(v)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`; };
    const shape = f => f.shape ? poly(wind(f.shape.core).slice().reverse()) + f.shape.lobes.map(disc).join('') : poly(f.poly);
    const washed = list => { let out = '', cur = null, d = ''; const end = () => { if (d) out += `<path style="--d:${cur.d};--n:${cur.n}" d="${d}"/>`; d = ''; }; for (const f of list) { if (f.paint !== cur) { end(); cur = f.paint; } d += shape(f); } end(); return out; };
    const base = washes.filter(f => f.base), rest = washes.filter(f => !f.base);
    // a roof's own shadows come right after everything of that roof's plane has been painted
    const catches = m.catch.map((c, i) => ({ ...c, i, box: c.poly.map(([x, y]) => proj([x, y, c.z])) }));
    const chunks = []; { let from = 0; const spots = catches.map(c => { const cx = c.box.reduce((s, p) => s + p.u, 0) / 4, cy = c.box.reduce((s, p) => s + p.v, 0) / 4; const key = [0, 0, 1000, Math.round(c.z * 1e3)].join(); let k = -1; rest.forEach((f, j) => { if (f.key === key && inPoly(f.poly, [cx, cy]) || (f.key === key && f.on)) k = j; }); return [k + 1, c.i]; }).sort((a, b) => a[0] - b[0]); for (const [k, i] of spots) { chunks.push(washed(rest.slice(from, k)), `<path class="iso-cast" data-on="${i}" clip-path="url(#${id}c${i})"/>`); from = Math.max(from, k); } chunks.push(washed(rest.slice(from))); }
    const slabTop = G ? [[G.x0, G.y0], [G.x1, G.y0], [G.x1, G.y1], [G.x0, G.y1]].map(([x, y]) => { const p = proj([x, y, 0]); return [p.u, p.v]; }) : null;
    const horizon = G ? Y(V(G.x0, G.y0, 0)) : 0;
    const mid = G ? proj([(G.x0 + G.x1) / 2, (G.y0 + G.y1) / 2, 0]) : { u: (x0 + x1) / 2, v: y1 };
    const lightsOf = (m, lights) => `<g class="iso-lights">${lights.map(l => `<path style="--p:${l.late.toFixed(2)}" fill="url(#${id}w)" d="${l.parts.map(poly).join('')}"${l.soft ? ` opacity="${l.soft}"` : ''}/>`).join('')}` +
      `${m.glows.map(g => glowOf(g, id, X, Y, S)).join('')}${m.signs.filter(s => s.lit).map(s => signOf(s, X, Y, S, true)).join('')}</g>`;
    const inkOf = (m, lines) => { const strokes = chain(lines, X, Y); return `<g class="iso-strokes">${[1, 2, 3, 4].map(k => strokes[k] ? `<path class="w${k}" d="${strokes[k]}"/>` : '').join('')}${m.signs.map(s => signOf(s, X, Y, S)).join('')}<g class="iso-life">${livesOf(m, X, Y, S)}</g></g>`; };
    const layerOf = ({ when, m }) => { const f = cutThrough(m, m.faces), o = order(f); return `<g class="iso-by-${when}"><g class="iso-fills">${washed(o.filter(g => g.base))}${washed(o.filter(g => !g.base))}</g>${lightsOf(m, clearLights(m, f))}${inkOf(m, hideLines(m, f))}</g>`; };
    const defs = `<defs><linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F4BC72"/><stop offset="1" stop-color="#E07E3C"/></linearGradient>` +
      `<radialGradient id="${id}g"><stop offset="0" stop-color="#FFD9A0" stop-opacity=".85"/><stop offset=".22" stop-color="#F4BC72" stop-opacity=".42"/><stop offset="1" stop-color="#E07E3C" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="${id}r"><stop offset="0" stop-color="#FF8A70"/><stop offset=".35" stop-color="#E5533C" stop-opacity=".6"/><stop offset="1" stop-color="#E5533C" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="${id}h"><stop offset="0" stop-color="#E07E3C" stop-opacity=".34"/><stop offset=".55" stop-color="#E07E3C" stop-opacity=".12"/><stop offset="1" stop-color="#E07E3C" stop-opacity="0"/></radialGradient>` +
      `<clipPath id="${id}s"><rect x="${-w * 2}" y="${horizon}" width="${w * 5}" height="${h * 3}"/></clipPath>` +
      (slabTop ? `<clipPath id="${id}t"><path d="${poly(slabTop)}"/></clipPath>` : '') +
      catches.map(c => `<clipPath id="${id}c${c.i}"><path d="${poly(c.box.map(p => [p.u, p.v]))}"/></clipPath>`).join('') + '</defs>';
    const halo = W * .78 * S;
    const svg = `<svg class="iso" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true" focusable="false">${defs}` +
      `<g class="iso-shadow"><ellipse class="iso-halo" cx="${X(mid.u)}" cy="${Y(mid.v)}" rx="${halo.toFixed(0)}" ry="${(halo * .62).toFixed(0)}" fill="url(#${id}h)"/><g clip-path="url(#${id}s)"><path class="iso-cast" data-on="ground"/></g></g>` +
      `<g class="iso-fills">${washed(base)}${slabTop ? `<path class="iso-cast" data-on="slab" clip-path="url(#${id}t)"/>` : ''}${chunks.join('')}</g>` +
      `${lightsOf(m, lights)}${inkOf(m, lines)}${m.layers.map(layerOf).join('')}</svg>`;
    return { svg, w, h, scale: S, horizon, base: G ? Y(V(G.x1, G.y1, -G.D)) : h, middle: [X(mid.u), Y(mid.v)], shade: { casts: m.casts.concat(...m.layers.filter(l => l.when === 'day').map(l => l.m.casts)), drop: G ? G.D : 0, catch: m.catch, X, Y, hull: true } };
  }
  function glowOf(g, id, X, Y, S) {
    const x = X(g.u), y = Y(g.v), r = (g.r * S).toFixed(1), ry = (g.ry * S).toFixed(1);
    return `<g${g.blink ? ' class="iso-blink"' : g.flash ? ` class="iso-flash ${g.flash}"` : ''} opacity="${g.a}"><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry}" fill="url(#${id}${g.red ? 'r' : 'g'})"/>${g.core ? `<circle cx="${x}" cy="${y}" r="${(S * .055).toFixed(1)}" fill="${g.red ? '#FFB3A0' : '#FFEBC8'}"/>` : ''}</g>`;
  }
  function signOf(s, X, Y, S, lit) {
    const m = s.side === 'y' ? [C, .5, 0, 1] : s.side === 'x' ? [C, -.5, 0, 1] : [C, -.5, C, .5], px = s.size * S / .72;
    return `<text class="iso-sign" transform="matrix(${m.map(v => v.toFixed(4)).join(' ')} ${X(s.at.u)} ${Y(s.at.v)})${s.up ? ' rotate(-90)' : ''}" font-size="${px.toFixed(1)}" font-weight="${s.weight}" text-anchor="${s.anchor}"${s.gap ? ` letter-spacing="${(s.gap * px).toFixed(1)}"` : ''}${s.font ? ` font-family="${s.font}"` : ''}${s.fit ? ` textLength="${(s.fit * S).toFixed(1)}" lengthAdjust="spacingAndGlyphs"` : ''} ${lit ? 'fill="#FFD9A0"' : `style="--d:${s.mat.d};--n:${s.mat.n}"`}>${s.text.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))}</text>`;
  }
  // lines that touch end to end become one stroke of the pen
  function chain(lines, X, Y) {
    const out = {};
    for (const w of [1, 2, 3, 4]) {
      const segs = lines.filter(l => l[4] === w).map(l => [[X(l[0]), Y(l[1])], [X(l[2]), Y(l[3])]]).filter(([a, b]) => a[0] !== b[0] || a[1] !== b[1]);
      const at = new Map(), key = p => p[0] + ',' + p[1], used = new Uint8Array(segs.length);
      segs.forEach((s, i) => { for (const p of s) { const k = key(p), l = at.get(k); if (l) l.push(i); else at.set(k, [i]); } });
      const next = p => { const i = (at.get(key(p)) || []).find(i => !used[i]); if (i == null) return null; used[i] = 1; return key(segs[i][0]) === key(p) ? segs[i][1] : segs[i][0]; };
      let d = '';
      segs.forEach((s, i) => {
        if (used[i]) return; used[i] = 1;
        const line = [s[0], s[1]]; let p;
        while ((p = next(line[line.length - 1]))) line.push(p);
        while ((p = next(line[0]))) line.unshift(p);
        // a crumb, where a line only just comes out from behind something: too short to be a line
        if (line.reduce((l, q, k) => k ? l + Math.hypot(q[0] - line[k - 1][0], q[1] - line[k - 1][1]) : 0, 0) < .9) return;
        // straight on: the point between is not needed
        for (let k = line.length - 2; k > 0; k--) { const [a, b, c] = [line[k - 1], line[k], line[k + 1]], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L > .5 && Math.abs((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / L < .06 && (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]) > 0) line.splice(k, 1); }
        d += 'M' + line.map(p => p[0] + ' ' + p[1]).join('L');
      });
      out[w] = d;
    }
    return out;
  }

  /* the shadow: every part's outline and where the sun throws its top, on the ground and on each terrace.
     sx, sy: how far along the ground a point one unit high throws its shadow (scenes.js lightFor) */
  function shadeOn(shade, z, sx, sy) {
    const { X, Y, casts } = shade; let d = '';
    for (const [plan, z0, z1] of casts) {
      if (z1 <= z + .02) continue;
      const a = reach(Math.max(0, z0 - z)), b = reach(z1 - z), pts = [];
      for (const [x, y] of plan) for (const k of [a, b]) { const px = x + sx * k, py = y + sy * k; pts.push([U(px, py), V(px, py, z)]); }
      d += 'M' + hull(pts).map(p => X(p[0]) + ' ' + Y(p[1])).join('L') + 'Z';
    }
    return d;
  }
  /* a drawing as an element on the page. Its gradients get names of their own, so the same building can stand on the page
     twice (the home page and the timeline). sun: [sx, sy] for its shadow */
  function make(drawing, sun = [.55, -.45]) {
    const t = document.createElement('template'); t.innerHTML = drawing.svg.replace(/iso~/g, 'iso' + ++count);
    const el = t.content.firstChild; cast(el, drawing, ...sun);
    return el;
  }
  function cast(el, drawing, sx, sy) {
    for (const p of el.querySelectorAll('.iso-cast')) { const on = p.dataset.on; p.setAttribute('d', shadeOn(drawing.shade, on === 'ground' ? -drawing.shade.drop : on === 'slab' ? 0 : drawing.shade.catch[+on].z, sx, sy)); }
  }

  /* ================= what moves ================= */
  const P = (d, day, night, more = '') => `<path style="--d:${day};--n:${night}" d="${d}" ${more}/>`;
  const FIG = {
    // a person, one unit tall, standing at 0 0
    walker: l => `<g class="iso-legs"><path class="ln a" d="M0-.42L-.07 0"/><path class="ln b" d="M0-.42L.09 0"/></g>${P('M-.13-.46C-.13-.74-.1-.8 0-.8S.13-.74.13-.46Z', l.coat, toHex(blend(hex('#26303D'), hex(l.coat), .35)))}${P('M-.09-.89a.09 .09 0 1 0 .18 0a.09 .09 0 1 0-.18 0Z', '#e9cdb4', '#6b6467')}${l.umbrella ? '<path class="ln" d="M.1-.6L.06-1.1"/>' + P('M-.46-.96C-.36-1.26-.14-1.36.05-1.36S.46-1.26.56-.96Q.44-1.03.31-.96Q.18-1.03.05-.96Q-.08-1.03-.21-.96Q-.34-1.03-.46-.96Z', l.umbrella, toHex(blend(hex('#26303D'), hex(l.umbrella), .5))) : ''}`,
    // the same in the dress of the old court
    court: l => { const n = (c, k = .4) => toHex(blend(hex('#26303D'), hex(c), k)), dot = (x, y, q) => `M${x - q} ${y}a${q} ${q} 0 1 0 ${q * 2} 0a${q} ${q} 0 1 0 ${-q * 2} 0Z`;
      return `<g class="iso-legs"><path class="ln a" d="M-.08-.1L-.12 0"/><path class="ln b" d="M.08-.1L.13 0"/></g>${P(l.hair ? 'M-.12-.46L-.19-.02H.19L.12-.46Z' : 'M-.12-.46L-.21-.06H-.03L0-.28L.03-.06H.21L.12-.46Z', l.hakama, n(l.hakama))}${P('M-.25-.36C-.24-.68-.13-.8 0-.8S.24-.68 .25-.36L.13-.31H-.13Z', l.robe, n(l.robe))}<path class="ln" d="M-.13-.31L-.12-.52M.13-.31L.12-.52"/>${P(dot(0, -.89, .09), '#eed8c4', '#6b6467')}` +
        P(l.hair ? 'M-.12-.86C-.14-1.03 .14-1.03 .12-.86L.14-.56H.07V-.9H-.07V-.56H-.14Z' : 'M-.1-.93L-.07-1.12C-.03-1.16 .05-1.15 .07-1.1L.1-.93Z', '#2f2b2b', '#1c2028') + P('M.03-1C.1-1.1 .18-1.06 .16-.96C.11-.92 .05-.94 .03-1Z', '#7fa650', '#3f5145', 'stroke="none"') +
        (l.parasol ? `<path class="ln" d="M.2-.5V-1.9"/>${P(dot(-.02, -1.98, .13) + dot(.16, -2.08, .15) + dot(.36, -2, .13) + dot(.24, -1.9, .13) + dot(.05, -1.88, .12), l.parasol, n(l.parasol))}${P('M-.52-1.52C-.32-1.78 .02-1.86 .2-1.86S.72-1.78 .92-1.52Q.2-1.38-.52-1.52Z', '#cc4433', '#5b3a38')}<path class="ln" d="M.2-1.86L-.16-1.47M.2-1.86L.2-1.45M.2-1.86L.56-1.47"/>` : ''); },
    shiba: () => `<g class="iso-legs"><path class="ln a" d="M-.3-.3L-.36 0M.24-.3L.18 0"/><path class="ln b" d="M-.22-.3L-.16 0M.32-.3L.38 0"/></g>${P('M-.42-.52C-.3-.62.16-.6.3-.62C.42-.6.44-.36.36-.26C.2-.2-.2-.2-.36-.26C-.46-.32-.46-.46-.42-.52Z', '#d59a62', '#5b4d49')}${P('M-.3-.24C-.1-.2.2-.2.34-.26C.28-.34-.2-.34-.3-.24Z', '#f3e7d6', '#75706f', 'stroke="none"')}` +
      P('M-.4-.5C-.6-.52-.62-.78-.46-.8C-.34-.8-.32-.66-.42-.64', '#d59a62', '#5b4d49') + P('M.26-.62L.3-.9L.4-.8L.52-.9L.56-.68C.64-.64.68-.58.66-.54C.6-.48.4-.44.3-.5Z', '#d59a62', '#5b4d49') + P('M.5-.62C.62-.64.68-.58.66-.54C.6-.48.5-.48.46-.52Z', '#f3e7d6', '#75706f', 'stroke="none"') + '<path class="ln" d="M.5-.7v.02M.66-.59v.02"/>',
    cat: () => `<g class="iso-legs"><path class="ln a" d="M-.24-.22L-.28 0M.2-.22L.16 0"/><path class="ln b" d="M-.18-.22L-.12 0M.26-.22L.3 0"/></g>${P('M-.34-.36C-.2-.46.14-.42.28-.44C.34-.4.34-.24.28-.2C.1-.16-.16-.16-.28-.2C-.38-.24-.38-.32-.34-.36Z', '#8b8885', '#474e58')}<path class="ln" d="M-.34-.32C-.5-.36-.5-.6-.42-.7"/>${P('M.2-.42L.22-.64L.31-.56L.42-.64L.46-.44C.44-.36.26-.34.2-.42Z', '#8b8885', '#474e58')}`,
    sitcat: () => P('M-.22 0C-.3-.3-.12-.5 0-.52C.14-.5.24-.24.2 0Z', '#8b8885', '#474e58') + P('M-.14-.5L-.14-.78L-.04-.7L.08-.7L.18-.78L.18-.5C.12-.4-.08-.4-.14-.5Z', '#8b8885', '#474e58') + '<path class="ln iso-tail" d="M.18-.04C.4-.02.44-.2.36-.3"/>',
    cyclist: l => `<path class="ln" d="M-.52-.17a.17 .17 0 1 0 .34 0a.17 .17 0 1 0-.34 0ZM.18-.17a.17 .17 0 1 0 .34 0a.17 .17 0 1 0-.34 0ZM-.35-.17L-.18-.46L.2-.46L.35-.17M-.18-.46L0-.17L.2-.46M-.35-.17H0M.2-.46L.17-.58H.28M-.21-.52H-.12"/><g class="iso-legs"><path class="ln a" d="M-.14-.54L.05-.38L-.02-.1"/><path class="ln b" d="M-.14-.54L.02-.32L.05-.2"/></g>${P('M-.24-.52C-.2-.8-.12-.9 .02-.92L.2-.62L.14-.6L-.02-.74L-.04-.5Z', l.coat, toHex(blend(hex('#26303D'), hex(l.coat), .35)))}${P('M-.02-1a.09 .09 0 1 0 .18 0a.09 .09 0 1 0-.18 0Z', '#e9cdb4', '#6b6467')}`,
    koi: l => P('M.5 0C.4-.13 .1-.17-.2-.05L-.46-.17L-.4 0L-.46 .15L-.2 .05C.1 .15 .4 .11 .5 0Z', l.coat, toHex(blend(hex('#26303D'), hex(l.coat), .45))) + P('M.2-.12C.06-.15-.05-.12-.08-.08C0-.03 .14-.04 .2-.12Z', '#f6efe2', '#6b7078', 'stroke="none"'),
    bird: () => '<path class="ln" d="M-.2-.06Q-.09-.16 0 0Q.09-.16.2-.06"/>',
  };
  // a small car, bus or boat, drawn as a model of its own along x or y
  function rideOf(l) {
    const m = new Model(3), x = l.axis === 'x', b = (a, c, z, d, e, f, mat) => m.isoBox(...(x ? [a, c, z, d, e, f] : [c, a, z, e, d, f]), mat, { w: 2, cast: false }), side = x ? 'y' : 'x', front = x ? 'x' : 'y';
    if (l.kind === 'boat') {
      const hullP = [[-1, -.28], [.6, -.28], [1.05, 0], [.6, .28], [-1, .28]].map(p => x ? p : [p[1], p[0]]);
      m.prism(hullP, 0, .22, { top: 'wood', left: l.mat }, { w: 2, cast: false }); b(-.7, -.2, .22, .3, .2, .5, 'white'); m.windowBand(side, .2, -.62, .3, .22, .44, { n: 5, deep: 0, late: .2 }); b(-.76, -.24, .5, .36, .24, .55, l.mat);
    } else if (l.kind === 'train') {
      // two cars, white over their colour; its lamps go with its way
      for (const h of [-2.02, .02]) { b(h, -.3, .12, h + 2, .3, .5, l.mat); b(h, -.3, .5, h + 2, .3, .94, 'white'); b(h + .06, -.24, .94, h + 1.94, .24, 1, '#a9a8a4'); m.windowBand(side, .3, h + .16, .54, h + 1.84, .82, { n: 6, deep: 0, late: .1, shine: false }); for (const k of [.3, 1.7]) b(h + k - .2, -.2, .02, h + k + .2, .26, .12, '#4a4d50'); }
      m.windowBand(front, 2.02, -.22, .54, .22, .84, { n: 2, deep: 0, late: .1, shine: false });
    } else if (l.kind === 'palanquin') {
      // the Saio-dai's open palanquin: purple cloth below, black lacquer poles, a red robe under a flat roof with a band of black and gold
      const BK = '#2f2a28', GO = '#e3b04c'; b(-.44, -.3, .06, .44, .3, .52, '#5d3f80'); for (const h of [-.26, -.08, .1, .28]) m.draw(side, .3, [[h, .08], [h, .5]], 2); for (const d of [-.33, .27]) b(-1.2, d, .5, 1.2, d + .06, .57, BK); b(-.52, -.36, .57, .52, .36, .65, BK); m.rect(side, .36, -.5, .59, .5, .62, GO); b(-.46, -.3, .65, .46, .3, .72, '#6f9a57');
      m.loft(0, 0, ring(0, 0, .23, 14), [[.72, 1.1], [.82, 1], [1.04, .5]], '#d5574a', { smooth: true, w: 2 }); m.ball(0, 0, 1.13, .085, '#f1dfcf'); m.ball(-.03, -.03, 1.17, .08, BK); for (const [h, d] of [[-.44, -.28], [.44, -.28], [-.44, .28], [.44, .28]]) b(h - .02, d - .02, .65, h + .02, d + .02, 1.42, BK);
      b(-.62, -.44, 1.42, .62, .44, 1.53, GO); for (let i = 0; i < 6; i++) m.rect(side, .44, -.62 + i * .207, 1.42, -.52 + i * .207, 1.53, BK); for (let i = 0; i < 4; i++) m.rect(front, .62, -.44 + i * .22, 1.42, -.33 + i * .22, 1.53, BK); m.loft(0, 0, [[-.62, -.44], [.62, -.44], [.62, .44], [-.62, .44]], [[1.53, 1], [1.7, .16]], '#4a403b', { w: 2 }); for (const [h, d] of [[-.5, .4], [.5, .4], [.5, -.3]]) { m.ball(h, d, 1.34, .06, '#e0793a'); m.ball(h, d, 1.25, .045, '#7fa650'); }
    } else if (l.kind === 'oxcart') {
      // the Gissha: black lacquer on two high wheels, wisteria hanging from its eaves, and the ox that pulls it
      const BK = '#352e2c', GO = '#d9a94a', WI = ['#a58bd0', '#c0a9e0', '#8f74bf'], OX = '#6a5347'; b(-1.15, -.36, .5, .35, .36, .6, BK); b(-1.05, -.32, .6, .25, .32, 1.2, '#8c6a4a'); m.rect(side, .32, -.8, .72, .02, 1.12, '#93a968'); for (let i = 1; i < 6; i++) m.draw(side, .32, [[-.8, .72 + i * .067], [.02, .72 + i * .067]], 3); for (const h of [-1.05, -.4, .19]) m.rect(side, .32, h, .6, h + .06, 1.2, BK); m.rect(front, .25, -.24, .66, .24, 1.12, '#93a968');
      m.extrude('x', ring(0, 0, 1, 16).slice(0, 9).map(([a, c]) => [a * .46, 1.2 + c * .34]), -1.25, .45, BK, { smooth: true }); m.rect(side, .46, -1.25, 1.2, .45, 1.25, GO); const wh = ring(-.42, .47, .47, 26); m.patch(side, .42, wh, BK); m.draw(side, .42, wh, 1, true); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, e = .19; m.patch(side, .43, [[-.42 + .13 * Math.cos(a), .47 + .13 * Math.sin(a)], [-.42 + .36 * Math.cos(a - e), .47 + .36 * Math.sin(a - e)], [-.42 + .36 * Math.cos(a + e), .47 + .36 * Math.sin(a + e)]], '#efe6d6'); } m.patch(side, .44, ring(-.42, .47, .1, 12), GO);
      for (let i = 0; i < 13; i++) for (let k = 0; k < 2 + (i * 5) % 3; k++) m.ball(-1.22 + i * .137, .5, 1.14 - k * .1, .062 - k * .008, WI[(i + k) % 3]); for (let i = 0; i < 5; i++) for (let k = 0; k < 3; k++) m.ball(.5, -.36 + i * .18, 1.16 - k * .1, .062 - k * .008, WI[(i + k) % 3]);
      for (const d of [-.26, .22]) b(.35, d, .54, 1.75, d + .05, .6, BK); for (const [h, d] of [[1.02, -.14], [1.02, .08], [1.62, -.14], [1.62, .08]]) b(h, d, 0, h + .09, d + .08, .3, OX); m.loft(0, .46, [[-.18, -.18], [.18, -.18], [.18, .18], [-.18, .18]].flatMap(([a, c]) => [[a, c * .6], [a * .6, c]]).sort((p, q) => Math.atan2(p[1], p[0]) - Math.atan2(q[1], q[0])), [[.94, .8], [1.05, 1], [1.6, 1.05], [1.78, .8]], OX, { along: 'x', w: 2, smooth: true }); b(1.76, -.1, .42, 2, .1, .64, OX); m.beam([1.84, .08, .64], [1.88, .22, .78], .04, '#efe6d6'); m.beam([1.84, -.08, .64], [1.88, -.2, .78], .04, '#efe6d6'); m.rect(side, .19, 1.2, .4, 1.5, .62, '#d9603a');
    } else if (l.kind === 'rider') {
      // a messenger on horseback, his robe in l.mat
      const HO = '#a9714c'; for (const [h, d] of [[-.36, -.1], [-.36, .05], [.26, -.1], [.26, .05]]) b(h, d, 0, h + .07, d + .06, .34, HO); m.loft(0, .46, ring(0, 0, .15, 12), [[-.44, .7], [-.34, 1], [.24, 1.02], [.4, .7]], HO, { along: 'x', smooth: true, w: 2 }); m.beam([.34, 0, .52], [.54, 0, .84], .16, HO, { w: 2 }); m.beam([.5, 0, .86], [.72, 0, .74], .12, HO, { w: 2 }); m.beam([-.42, 0, .52], [-.56, 0, .26], .06, '#3a302b'); m.rect(side, .16, -.16, .36, .14, .6, '#d9603a'); m.beam([0, .14, .62], [.06, .19, .3], .08, '#f3efe6', { w: 2 });
      m.loft(-.02, 0, ring(0, 0, .19, 14), [[.58, 1.15], [.7, 1], [.98, .5]], l.mat, { smooth: true, w: 2 }); m.ball(-.02, 0, 1.08, .085, '#eed8c4'); m.cyl(-.03, 0, .07, 1.13, 1.27, '#2f2b2b', { n: 10, w: 2 }); m.ball(.05, .06, 1.17, .04, '#7fa650');
    } else if (l.kind === 'shinkansen') {
      // three cars and a long nose, white with a blue line, its nose towards us
      const cars = [-3.3, -1.5, .3]; for (const h of cars) { b(h, -.28, .1, h + 1.76, .28, .86, l.mat); m.rect(side, .28, h, .3, h + 1.76, .38, '#2f5f9e'); m.windowBand(side, .28, h + .14, .5, h + 1.62, .66, { n: 7, deep: 0, late: .05, shine: false }); }
      m.loft(0, .48, [[-.28, -.38], [.28, -.38], [.28, .38], [-.28, .38]], [[2.06, 1], [2.5, .86, 0, -.05], [2.95, .56, 0, -.16], [3.2, .22, 0, -.26]], l.mat, { along: 'x', w: 2 });
    } else if (l.kind === 'bus') {
      b(-1, -.28, .08, 1, .28, .82, l.mat); if (l.band) { m.rect(side, .28, -1, .2, 1, .32, l.band); m.rect(front, 1, -.28, .16, .28, .3, l.band); } m.windowBand(side, .28, -.9, .42, .9, .7, { n: 6, deep: 0, late: .1 }); m.windowBand(front, 1, -.22, .36, .22, .72, { deep: 0, late: .1 });
    } else {
      b(-.62, -.24, .08, .62, .24, .3, l.mat); b(-.36, -.2, .3, .3, .2, .5, l.mat); m.windowBand(side, .2, -.32, .33, .26, .47, { n: 2, deep: 0, lit: false }); m.windowBand(front, .3, -.16, .33, .16, .47, { deep: 0, lit: false });
    }
    if (l.kind === 'car' || l.kind === 'bus') for (const h of [-.6, .6].map(v => v * (l.kind === 'bus' ? 1 : .64))) { const w = ring(h, .1, .1, 12).map(p => p); m.patch(side, l.kind === 'bus' ? .28 : .24, w, '#4a4d50'); m.draw(side, l.kind === 'bus' ? .28 : .24, w, 2, true); }
    if (['car', 'bus', 'train'].includes(l.kind)) m.glow(m.at(front, l.kind === 'train' ? 2.02 : l.kind === 'bus' ? 1 : .62, .12, l.kind === 'train' ? .34 : .2), .4, .8);
    return m;
  }
  function livesOf(m, X, Y, S) {
    const at = p => `${X(p.u)} ${Y(p.v)}`;
    let out = '';
    for (const l of m.life) {
      if (l.kind === 'flag') {
        const s = l.s * S, n = l.bands.length, hgt = s * .62, x = X(l.at.u), y = Y(l.at.v), w = s * l.dir * C, k = s * .5 * (l.dir > 0 ? 1 : -1) * .35;
        const at2 = (t, v) => `${(w * t).toFixed(1)} ${(k * t + v).toFixed(1)}`, strip = (a, b) => `M${at2(0, a)}Q${at2(.3, a - s * .07)} ${at2(.55, a)}T${at2(1, a)}L${at2(1, b)}Q${at2(.8, b + s * .07)} ${at2(.55, b)}T${at2(0, b)}Z`;
        out += `<g class="iso-stay" transform="translate(${x} ${y})"><g class="iso-flag">${l.bands.map((c, i) => P(strip(hgt * i / n, hgt * (i + 1) / n), c, toHex(blend(hex('#26303D'), hex(c), .4)), 'stroke="none"')).join('')}${l.mark ? P(strip(0, hgt * .54).replace(/[\d.-]+ [\d.-]+/g, q => q), l.mark, '#2a3550', 'stroke="none" transform="scale(.45 1)"') : ''}<path class="ln" d="${strip(0, hgt)}"/></g></g>`;
        continue;
      }
      if (l.kind === 'ferris') {
        const R = l.r * S, f = v => v.toFixed(1), ang = k => k / l.n * Math.PI * 2, spokes = Array.from({ length: l.n }, (_, k) => `M${f(R * .1 * Math.cos(ang(k)))} ${f(R * .1 * Math.sin(ang(k)))}L${f(R * .86 * Math.cos(ang(k)))} ${f(R * .86 * Math.sin(ang(k)))}`).join(''), disc = (x, y, q) => `M${f(x - q)} ${f(y)}a${f(q)} ${f(q)} 0 1 0 ${f(q * 2)} 0a${f(q)} ${f(q)} 0 1 0 ${f(-q * 2)} 0Z`;
        out += `<g class="iso-stay" transform="matrix(${C} ${l.b * .5} 0 1 ${X(l.at.u)} ${Y(l.at.v)})"><g class="iso-wheel"><path class="ln" opacity=".5" d="${spokes}"/>${Array.from({ length: l.n }, (_, k) => P(disc(R * .97 * Math.cos(ang(k)), R * .97 * Math.sin(ang(k)), R * .052), l.cabs[k % l.cabs.length], toHex(blend(hex('#26303D'), hex(l.cabs[k % l.cabs.length]), .62)))).join('')}</g>${P(disc(0, 0, R * .1), l.leg, toHex(blend(hex('#26303D'), hex(l.leg), .5)))}</g>`;
        continue;
      }
      const sc = (l.s * S).toFixed(2);
      if (l.kind === 'birds') { let b = ''; for (let i = 0; i < l.n; i++) b += `<g transform="translate(${(i * S * .5 * (i % 2 ? 1 : -.8)).toFixed(1)} ${(i * S * .24).toFixed(1)}) scale(${(S * .62).toFixed(1)})"><g class="iso-wing" style="animation-delay:${-i * .23}s">${FIG.bird()}</g></g>`; out += `<g class="iso-fly" style="--go:${(l.span * S).toFixed(0)}px;animation-duration:${l.secs}s" transform="translate(${at(l.at)})"><g>${b}</g></g>`; continue; }
      if (l.kind === 'ripples') { const [a, b, c, d] = l.box; let t = ''; for (let i = 0; i < l.n; i++) { const x = a + (c - a) * (.08 + .8 * m.rnd()), y = b + (d - b) * (.08 + .8 * m.rnd()), p = proj([x, y, l.z]), q = proj([Math.min(c, x + .5), y, l.z]); t += `<path class="ln iso-ripple" style="animation-delay:${(-m.rnd() * 5).toFixed(1)}s" d="M${at(p)}L${at(q)}"/>`; } out += t; continue; }
      if (l.kind === 'steam') { out += `<g transform="translate(${at(l.at)})">${[0, 1, 2].map(i => `<path class="ln iso-steam" style="animation-delay:${-i * 1.3}s" d="M${(i - 1) * 4 * l.s} 0c${-3 * l.s} ${-5 * l.s} ${3 * l.s} ${-7 * l.s} 0 ${-12 * l.s}"/>`).join('')}</g>`; continue; }
      if (l.kind === 'fire') { out += `<g transform="translate(${at(l.at)}) scale(${sc})"><g class="iso-flame">${P('M-.3 0C-.42-.3-.2-.42-.2-.66C-.08-.58-.04-.48-.04-.4C.04-.62 0-.84 .1-1.02C.16-.74.36-.5.3-.22C.28-.1.22 0 .14 0Z', '#ec9450', '#f29a48')}</g><g class="iso-flame b">${P('M-.16 0C-.24-.2-.08-.28-.06-.44C.04-.34.02-.3.06-.24C.12-.32.1-.42.14-.5C.24-.3.24-.1.12 0Z', '#f7d27c', '#ffe6a4', 'stroke="none"')}</g></g>`; continue; }
      if (l.kind === 'sitcat') { out += `<g transform="translate(${at(l.at)}) scale(${sc})">${FIG.sitcat()}</g>`; continue; }
      const way = l.pts.map(p => [X(p.u), Y(p.v)]);
      let body;
      if (['car', 'bus', 'train', 'shinkansen', 'boat', 'palanquin', 'oxcart', 'rider'].includes(l.kind)) {
        const r = rideOf(l), f = cutThrough(r, r.faces), ln = chain(hideLines(r, f), u => +(u * l.s * S).toFixed(1), v => +(v * l.s * S).toFixed(1)), pl = q => 'M' + q.map(p => `${(p[0] * l.s * S).toFixed(1)} ${(p[1] * l.s * S).toFixed(1)}`).join('L') + 'Z';
        body = `<g>${order(f).map(k => P(pl(k.poly), k.paint.d, k.paint.n, 'stroke="none"')).join('')}${clearLights(r, f).map(k => `<path class="iso-ride-lit" d="${k.parts.map(pl).join('')}"/>`).join('')}<path class="ln" d="${ln[1] + ln[2]}"/></g>`;
      } else body = `<g class="iso-turn"><g transform="scale(${sc})">${(l.robe ? FIG.court : FIG[l.kind] || FIG.walker)(l)}</g></g>`;
      if (l.clip) out += `<clipPath id="${l.clip.id}"><path clip-rule="evenodd" d="${l.clip.out ? 'M-2e3-2e3H4e3V4e3H-2e3Z' : ''}${l.clip.polys.map(q => 'M' + q.map(p => at(p)).join('L') + 'Z').join('')}"/></clipPath><g clip-path="url(#${l.clip.id})">`;
      // what goes one way starts where it is at that moment: a procession stands in line even when nothing may move
      const goes = l.once && way.length === 2 ? way[0].map((v, i) => +(v + (way[1][i] - v) * l.from).toFixed(1)) : way[0];
      out += `${l.stay ? '<g class="iso-stay">' : ''}<g class="iso-go${l.kind === 'boat' ? ' iso-float' : ''}" data-way="${way.map(p => p.join(',')).join(' ')}" data-secs="${l.secs}" data-from="${l.from}" ${l.once ? 'data-once="1"' : ''} transform="translate(${goes.join(' ')})">${body}</g>${l.stay ? '</g>' : ''}${l.clip ? '</g>' : ''}`;
    }
    if (m.fans) for (const [u, v, r, side] of m.fans) out += `<g transform="matrix(${C} ${side === 'y' ? .5 : -.5} 0 1 ${X(u)} ${Y(v)})"><path class="ln iso-fan" d="M${(-r * S).toFixed(1)} 0H${(r * S).toFixed(1)}M0 ${(-r * S).toFixed(1)}V${(r * S).toFixed(1)}"/></g>`;
    return out;
  }
  // along the way and back again, or round and round when the way ends where it began; o.once: one way, then again from the start
  function play(el) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (const g of el.querySelectorAll('.iso-go')) {
      let way = g.dataset.way.split(' ').map(p => p.split(',').map(Number)); const secs = +g.dataset.secs, once = g.dataset.once, first = way[0];
      const loop = Math.hypot(first[0] - way[way.length - 1][0], first[1] - way[way.length - 1][1]) < 1;
      if (!loop && !once) way = way.concat(way.slice(0, -1).reverse());
      const len = way.slice(1).map((p, i) => Math.hypot(p[0] - way[i][0], p[1] - way[i][1])), all = len.reduce((a, b) => a + b, 0) || 1; let done = 0;
      const ms = secs * (loop || once ? 1 : 2) * 1000, opt = { duration: ms, iterations: Infinity, delay: -ms * +g.dataset.from }, turn = g.querySelector('.iso-turn'), faces = [];
      const keys = way.map((p, i) => { if (i) done += len[i - 1]; return { transform: `translate(${p[0]}px, ${p[1]}px)`, offset: Math.min(1, done / all), ...(once ? { opacity: i === 0 || i === way.length - 1 ? 0 : 1 } : {}) }; });
      if (once && way.length === 2) { const mid = t => ({ transform: `translate(${way[0][0] + (way[1][0] - way[0][0]) * t}px, ${way[0][1] + (way[1][1] - way[0][1]) * t}px)`, offset: t, opacity: 1 }); keys.splice(1, 0, mid(.08), mid(.92)); }
      g.animate(keys, opt);
      if (turn) {
        done = 0;
        way.slice(1).forEach((p, i) => { const s = p[0] >= way[i][0] ? 1 : -1; faces.push({ transform: `scaleX(${s})`, offset: done / all, easing: 'steps(1, end)' }); done += len[i]; });
        faces.push({ transform: faces[faces.length - 1].transform, offset: 1 });
        turn.animate(faces, opt);
      }
    }
  }
  // what moves stops while something lies over the page, and goes on after
  function rest(el, on) { for (const a of el.getAnimations({ subtree: true })) if (on) a.pause(); else a.play(); }
  return { Model, draw, make, cast, play, rest, ring, flat, C };
})();
