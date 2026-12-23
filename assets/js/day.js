/* Homepage: one pixel building a day, the timeline, and the terminal (see README 1 and 2.4).
   Needs assets/js/sky.js, pixel-engine.js and scenes.js (the buildings), loaded first. */
'use strict';
/* ================= data =================
   Written into the page by _layouts/home.html from published/ (notes), _data/works.yml,
   _data/days.yml (places) and _data/little.yml (small things, shown for a week). */
const SITE = JSON.parse(document.getElementById('site-data').textContent);
const CITY = siteSky.CITY; // where Yen is: assets/js/sky.js
// a note's slug is its file name without .html: /published/2026-10-29-markdown-styles.html → #note-2026-10-29-markdown-styles
const NOTES = (SITE.notes || []).map(n => ({ ...n, slug: decodeURIComponent(n.url.split('/').pop()).replace(/\.html?$/, '') }));
const WORKS = (SITE.works || []).map(w => ({ slug: w.slug, year: String(w.year || ''), title: w.title, sub: w.sub || '', role: w.role || '',
  problem: w.problem || '', did: w.did || '', result: w.result || '', url: w.url || '', urlLabel: w.url_label || '', notes: w.marginalia || [], panel: w.panel || null }));
const BIO = 'Yen decides what gets built, then builds some of it. Writes about how those decisions get made.';

// each sentence stays whole on its own line where there is room for it (day.css .note span)
const BIO_HTML = BIO.split(/(?<=\.) /).map(t => `<span>${t}</span>`).join(' ');

const pad = n => String(n).padStart(2, '0');
const WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const NUM = ['', '', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
const ago = y => y === 0 ? 'This year' : y === 1 ? 'Last year' : `${NUM[y] || y} years ago`;
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function taipeiParts(ms) {
  const d = new Date(ms + CITY.tz * 3600e3);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), wd: d.getUTCDay(), h: d.getUTCHours(), min: d.getUTCMinutes() };
}
function dayMs(y, m, d) { return Date.UTC(y, m - 1, d); }
function fromDayMs(ms) { const d = new Date(ms); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), wd: d.getUTCDay() }; }
const REAL = taipeiParts(Date.now());
const REAL_DAY = dayMs(REAL.y, REAL.m, REAL.d);
const REAL_MD = pad(REAL.m) + '-' + pad(REAL.d);
/* Places (_data/days.yml). Under each building: when (whenTag), the name, where (placeFor) and one sentence
   (sentenceFor): "Yen {did}[ with {with}].[ {extra}]". No date or "years ago" in the sentence: the line above says it.
   Required: date, scene, name, zh (Chinese name; no_zh: true leaves it out), place, did.
   Optional: with, extra, map, country (default "Japan"). */
const MEMORIES = (SITE.days || []).map(d => ({ date: String(d.date), scene: d.scene, name: d.name, zh: d.zh, noZh: !!d.no_zh,
  place: d.place, did: d.did, with: d.with, extra: d.extra, map: d.map, country: d.country, coords: d.coords }));
// a day can have more than one building: the first keeps the date as its id, the next ones get date-2, date-3 …
{ const seen = {}; for (const m of MEMORIES) { seen[m.date] = (seen[m.date] || 0) + 1; m.id = seen[m.date] > 1 ? `${m.date}-${seen[m.date]}` : m.date; } }
const byDate = (a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id);
function escHtml(t) { return String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
const listOf = v => { const a = [].concat(v || []); return a.length < 2 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; };
function checkMemory(m) {
  const missing = ['date', 'scene', 'name', 'place', 'did'].filter(k => !m[k]);
  if (!m.zh && !m.noZh) missing.push('zh');
  if (!SCENES[m.scene]) missing.push('scene (no model yet: ' + m.scene + ')');
  if (missing.length) console.warn(`Memory "${m.name || m.date}" is missing: ${missing.join(', ')}`);
  return !missing.length;
}
/* Each fact is said once, in one place: when (the accent line above the title, or the top line in the timeline),
   what (the title), where (the line under it, a Google Maps link) and what happened (the sentence). */
function placeFor(m) {
  return `<a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(m.map || m.name + ', ' + m.place)}" target="_blank" rel="noopener">${escHtml(m.place)} ↗</a>`;
}
// a place's name for labels, and as a title: the Chinese name smaller beside it, or whole on its own line
const namesOf = m => m.zh && !m.noZh ? { name: `${m.name}, ${m.zh}`, title: `${escHtml(m.name)} <span class="zh" lang="zh-Hant">${escHtml(m.zh)}</span>` } : { name: m.name, title: escHtml(m.name) };
// "Seven years ago · January 22, 2019": the one place a past building says when
function whenTag(date, nowY) { const d = parseDay(date); return `${ago(nowY - d.y)} · ${LONG_MON[d.m - 1]} ${d.d}, ${d.y}`; }
// "Yen {did}[ with {with}].[ {extra}]" (HTML)
function sentenceFor(m) {
  const withWho = m.with ? ` with ${escHtml(listOf(m.with))}` : '';
  return `Yen ${escHtml(m.did)}${withWho}.` + (m.extra ? ' ' + escHtml(m.extra) : '');
}
// small things (a Shiba on a walk…): each shows for seven days from its date
const LITTLE = (SITE.little || []).map(l => { const [y, m, d] = String(l.date).split('-').map(Number); return { day: dayMs(y, m, d), kind: l.kind, text: l.text }; });


/* ================= day ================= */
const state = { ang: 0, day: REAL_DAY, minute: REAL.h * 60 + REAL.min, followNow: true, items: [], index: 0 };
// the rewind (drag the building, or the time in the top line): min is the minute shown when it is not now (null = now). state.minute stays the real time.
const AT = { min: null, mark: null, drag: null, marks: null, anim: 0, raf: 0, want: 0, idle: 0, bake: 0, swingT: 0, wm: null, wheelT: 0, keyT: 0, teaseT: 0, user: false, teasing: false };
// rewound earlier in this tab (here, or before going to a note: sky.js shownMs): the sky starts at that minute
{ const m = Math.floor((siteSky.shownMs() - (state.day - CITY.tz * 3600e3)) / 60e3); if (m >= 0 && m < state.minute) { AT.min = m; LIGHT = lightFor(minuteMs()); } }
function isRestDay(dd) { const md = pad(dd.m) + '-' + pad(dd.d); return { rest: dd.wd === 0 || dd.wd === 6 || !!HOLIDAYS[md], holiday: HOLIDAYS[md] }; }
// left → right: oldest year → today
function buildItems() {
  const dd = fromDayMs(state.day), md = pad(dd.m) + '-' + pad(dd.d);
  const r = isRestDay(dd), here = todayPlace(), base = here ? here.scene : todayScene();
  const little = LITTLE.filter(l => state.day >= l.day && state.day < l.day + 7 * 864e5);
  const extra = little.map(l => l.text).join(' ');
  const items = MEMORIES.filter(m => m.date.slice(5) === md && +m.date.slice(0, 4) < dd.y && checkMemory(m))
    .sort(byDate).map(m => {
      const year = +m.date.slice(0, 4);
      return { date: m.date, id: m.id, scene: m.scene, opts: {}, label: String(year), pastView: true, tag: whenTag(m.date, dd.y), ...namesOf(m), meta: placeFor(m), html: sentenceFor(m) };
    });
  // a place in days.yml dated today is today's building, in place of home or the office
  if (here) items.push({ scene: here.scene, opts: { shiba: little.some(l => l.kind === 'shiba'), notes: NOTES }, label: 'Today', about: true, id: todayISO(),
    ...namesOf(here), meta: placeFor(here), html: sentenceFor(here) + (extra ? ' ' + escHtml(extra) : '') });
  else items.push({
    scene: base, opts: { shiba: little.some(l => l.kind === 'shiba'), notes: NOTES }, label: 'Today', about: true, id: todayISO(),
    // on a trip (sky.js TRIPS) with no place for today in days.yml, the building is still home or the office, the title is the city
    name: CITY !== siteSky.HOME ? `Yen is in ${CITY.name} today.` : base === 'home' ? 'Yen is at home today.' : 'Yen is at the office today.',
    place: base === 'home' ? 'home' : 'the office',
    // the top line already says the weekday: only a holiday's name is news here
    meta: r.holiday ? escHtml(r.holiday) : '',
    html: BIO_HTML + (extra ? ` <span>${escHtml(extra)}</span>` : ''),
  });
  state.items = items; state.index = items.length - 1;
}

/* ================= ui ================= */
const $ = id => document.getElementById(id);
const stage = $('stage'), thumbsEl = $('thumbs');
let mainWorld = null;
/* The building is as large as the page leaves room for (day.css .stage): the screen, less the top line, the arc, the
   words and the dock. The words keep the height of the longest of today's years, so the building stays the same size
   from one year to the next. */
function fitWords() {
  const cap = document.querySelector('.caption');
  cap.style.minHeight = '';
  if (state.items.length < 2) return;
  let h = 0;
  for (const it of state.items) { putWords(it); h = Math.max(h, cap.offsetHeight); }
  putWords(state.items[state.index]);
  cap.style.minHeight = h + 'px';
}
const disp = document.createElement('canvas');
disp.className = 'bld';
// the platform the building stands on (placePlate), under it in the same stage
const plate = document.createElement('canvas');
plate.className = 'plate'; plate.hidden = true;
stage.append(plate, disp);
// the building's own box inside a world's picture: [x, y, width, height] (the rest is shadow)
function innerOf(w) { const [t, r, b, l] = w.pad; return [l, t, w.view.width - l - r, w.view.height - t - b]; }
function fitCanvas(w) {
  if (disp.width !== w.view.width || disp.height !== w.view.height) { disp.width = w.view.width; disp.height = w.view.height; }
  // wide ones (a park, a street) take under half of a wide screen, so there is sky over them.
  // sized by the building and the platform under it: how far the platform reaches past the building, in model pixels
  const [ix, iy, iw, ih] = innerOf(w), P = w.bare && !w.pure ? plateFor(w) : null;
  const under = P && !P.none ? Math.max(0, P.by0 + P.cv.height - (w.crop[1] + iy + ih)) : 0;
  const f = pixelScale(Math.max(iw, P && !P.none ? P.cv.width : 0), ih + under, stage.clientWidth * (small() ? .94 : .46), stage.clientHeight * .9, 4.4);
  stage.style.paddingBottom = Math.round(under * f) + 'px';
  // placed by the building alone; negative margins let the shadow spill past its box, uncut
  const [t, r, b, l] = w.pad;
  disp.style.width = Math.round(disp.width * f) + 'px'; disp.style.height = Math.round(disp.height * f) + 'px';
  disp.style.margin = `${-t * f}px ${-r * f}px ${-b * f}px ${-l * f}px`;
  placePlate(w, f);
}
// screen pixels per model pixel for something w × h in a box, whole where it can be (wholePixels)
function pixelScale(w, h, boxW, boxH, most) { return wholePixels(Math.max(.4, Math.min(boxW / w, boxH / h, most))); }

/* The platform: a building with no ground of its own (bare scenes; home has its sidewalk) stands on a faint slab of
   square tiles, so it does not float. It is drawn at the engine's own pixels, in its projection, from the
   building's footprint (where it touches the ground, plateFor). Then .6 unit of margin
   around it, whole tiles of about 1 unit, and a thin edge facing us. Its colour is the page's ink (sky.js), very faint, so
   it follows the sky. The shadow is in the building's picture, above it, so it falls on the slab. */
const PLATE = { margin: GROUND_MARGIN, tile: 1, depth: .3,
  night: { top: .06, line: .12, right: .17, left: .11 }, // light ink on a dark ground
  day: { top: .1, line: .17, right: .27, left: .19 },    // dark ink on a light ground: a little more, or the slab is lost and the building floats
};
// a colour of the page as it is meant to be now (sky.js: siteSky.page), not where its slow change on screen has got to
const rgbOf = name => [1, 3, 5].map(k => parseInt(siteSky.page[name].slice(k, k + 2), 16));
function plateFor(w) {
  const e = w.e, ink = rgbOf('ink'), key = ink.join(','), A = siteSky.page.dark ? PLATE.night : PLATE.day;
  if (w._plate && w._plate.key === key) return w._plate;
  // around the footprint, in ground units (scenes.js getWorld: foot)
  if (!w.foot) return (w._plate = { key, none: true });
  const [x0, y0, x1, y1] = w.foot;
  const m = PLATE.margin, D = PLATE.depth;
  const X0 = x0 - m, X1 = x1 + m, Y0 = y0 - m, Y1 = y1 + m;
  // whole tiles each way, about 1 unit each (a little more or less, so the slab ends on a joint)
  const TX = (X1 - X0) / Math.max(1, Math.round((X1 - X0) / PLATE.tile)), TY = (Y1 - Y0) / Math.max(1, Math.round((Y1 - Y0) / PLATE.tile));
  // its box on the engine's canvas: the four top corners and the two front ones lowered by the edge
  const pts = [[X0, Y0, 0], [X1, Y0, 0], [X0, Y1, 0], [X1, Y1, 0], [X1, Y0, -D], [X0, Y1, -D], [X1, Y1, -D]].map(([x, y, z]) => e.project(x, y, z));
  const bx0 = Math.floor(Math.min(...pts.map(p => p.sx))) - 1, bx1 = Math.ceil(Math.max(...pts.map(p => p.sx))) + 1;
  const by0 = Math.floor(Math.min(...pts.map(p => p.sy))) - 1, by1 = Math.ceil(Math.max(...pts.map(p => p.sy))) + 1;
  const cv = document.createElement('canvas'); cv.width = bx1 - bx0 + 1; cv.height = by1 - by0 + 1;
  const g = cv.getContext('2d'), img = g.createImageData(cv.width, cv.height), d = img.data;
  // the screen moves linearly along each front edge and with height: measured once from the projection
  const o = e.project(0, 0, 0), kz = e.project(0, 0, 1).sy - o.sy;
  const fx = e.project(X1, 0, 0), dyx = e.project(X1, 1, 0).sx - fx.sx; // the right face (x = X1), along y
  const fy = e.project(0, Y1, 0), dxy = e.project(1, Y1, 0).sx - fy.sx; // the left face (y = Y1), along x
  const lw = 1 / Math.abs(e.project(1, 0, 0).sx - o.sx); // a joint about one pixel wide
  const put = (k, a) => { d[k] = ink[0]; d[k + 1] = ink[1]; d[k + 2] = ink[2]; d[k + 3] = Math.round(a * 255); };
  for (let py = 0; py < cv.height; py++) for (let px = 0; px < cv.width; px++) {
    const sx = bx0 + px + .5, sy = by0 + py + .5, k = (py * cv.width + px) * 4;
    const q = e.unproject(sx, sy);
    if (q.x >= X0 && q.x <= X1 && q.y >= Y0 && q.y <= Y1) {
      const u = (q.x - X0) / TX, v = (q.y - Y0) / TY, onLine = u % 1 < lw || v % 1 < lw || u > (X1 - X0) / TX - lw || v > (Y1 - Y0) / TY - lw;
      put(k, onLine ? A.line : A.top);
      continue;
    }
    const y = (sx - fx.sx) / dyx; // on the right face?
    if (y >= Y0 && y <= Y1) { const z = (sy - e.project(X1, y, 0).sy) / kz; if (z <= 0 && z >= -D) { put(k, A.right); continue; } }
    const x = (sx - fy.sx) / dxy; // on the left face?
    if (x >= X0 && x <= X1) { const z = (sy - e.project(x, Y1, 0).sy) / kz; if (z <= 0 && z >= -D) put(k, A.left); }
  }
  g.putImageData(img, 0, 0);
  // where it is drawn from, and its middle (the footprint's centre, on the ground) for the timeline's way in and out
  const c = e.project((X0 + X1) / 2, (Y0 + Y1) / 2, 0);
  return (w._plate = { key, cv, bx0, by0, cx: c.sx - bx0, cy: c.sy - by0 });
}
function placePlate(w = mainWorld, f) {
  const P = w && w.bare && !w.pure ? plateFor(w) : null;
  if (!P || P.none) { plate.hidden = true; placeSky(); return; }
  if (f == null) f = parseFloat(disp.style.width) / disp.width;
  if (plate.width !== P.cv.width || plate.height !== P.cv.height) { plate.width = P.cv.width; plate.height = P.cv.height; }
  const g = plate.getContext('2d'); g.clearRect(0, 0, plate.width, plate.height); g.drawImage(P.cv, 0, 0);
  plate.style.width = plate.width * f + 'px'; plate.style.height = plate.height * f + 'px';
  // the picture's pixel (sx, sy) sits at disp's own top-left + (sx - crop x) * f; the plate is placed the same way
  const [cx0, cy0] = w.crop;
  plate.style.left = disp.offsetLeft + (P.bx0 - cx0) * f + 'px';
  plate.style.top = disp.offsetTop + (P.by0 - cy0) * f + 'px';
  plate.style.transformOrigin = `${P.cx * f}px ${P.cy * f}px`;
  plate.hidden = false;
  placeSky();
}
/* The horizon: one straight line across the page, just behind the building's own ground (scenes.js getWorld: horizon).
   The sky ends there and the page begins (day.css .sky, .ground); the shadow is cut there too. --base is the height of
   the building's foot, and --glow the width of the light that falls from its windows after dark (.glow). The stars fill
   the sky in whole pixels, the same every night. */
const skyEl = $('sky'), starsEl = $('stars');
let HORIZON = 0;
function placeSky() {
  const w = mainWorld;
  if (!w || w.pure) return;
  const f = parseFloat(disp.style.width) / disp.width, [ix, iy, iw, ih] = innerOf(w), top = stage.offsetTop + disp.offsetTop;
  const y = Math.round(top + (w.horizon - w.crop[1]) * f), root = document.documentElement.style, W = skyEl.clientWidth;
  if (y <= 0 || !W) return;
  HORIZON = y;
  root.setProperty('--horizon', y + 'px');
  root.setProperty('--base', Math.round(top + (iy + ih) * f) + 'px');
  root.setProperty('--glow', Math.round(iw * f * 2.3) + 'px');
  if (starsEl.width === W && starsEl.height === y) return;
  starsEl.width = W; starsEl.height = y; starsEl.style.width = W + 'px'; starsEl.style.height = y + 'px';
  const g = starsEl.getContext('2d'); let q = 20261109;
  const rnd = () => (q = q * 16807 % 2147483647) / 2147483647;
  const dot = (x, y, a, w = 1, h = w) => { g.fillStyle = `rgba(234,229,220,${a.toFixed(2)})`; g.fillRect(x, y, w, h); };
  // about one star per 9000 px², fainter towards the horizon; one in seven is 2px, one in fifteen twinkles (a small cross)
  for (let n = Math.round(W * y / 9000); n--;) {
    const x = Math.floor(rnd() * W), sy = Math.floor(rnd() * y * .9), a = (.35 + rnd() * .6) * (1 - .8 * sy / y), kind = rnd();
    if (kind < .065) { dot(x - 4, sy, a * .35, 9, 1); dot(x, sy - 4, a * .35, 1, 9); dot(x - 1, sy, a * .8, 3, 1); dot(x, sy - 1, a * .8, 1, 3); }
    else dot(x, sy, a, kind < .2 ? 2 : 1);
  }
}
// into the timeline: the platform is drawn into the building's middle, faster and faster, like dust into a vacuum.
// It goes as a ghost above the timeline as it comes in (the home page goes under it), and stays away until we are back.
// to: where the building's own box goes in the timeline (its rect there), from: where it is now; the platform's
// middle follows the building there as it shrinks, so it is drawn into the building wherever the building goes
function suckPlate(ms, from, to) {
  if (plate.hidden || plate.style.visibility === 'hidden') return;
  const r = plate.getBoundingClientRect(), gh = plate.cloneNode(false);
  const [ox, oy] = plate.style.transformOrigin.split(' ').map(parseFloat), cx = r.left + ox, cy = r.top + oy;
  const k = from && to && from.width ? to.width / from.width : 1;
  const dx = from && to ? to.left + (cx - from.left) * k - cx : 0, dy = from && to ? to.top + (cy - from.top) * k - cy : 0;
  gh.getContext('2d').drawImage(plate, 0, 0);
  gh.className = 'ghost';
  Object.assign(gh.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', transformOrigin: plate.style.transformOrigin, margin: 0 });
  document.body.insertBefore(gh, document.querySelector('.ghost'));
  plate.style.visibility = 'hidden';
  if (still()) { gh.remove(); return; }
  gh.animate([{ transform: 'translate(0, 0) scale(1)', opacity: 1 }, { transform: `translate(${dx}px, ${dy}px) scale(0)`, opacity: .3 }], { duration: ms, easing: 'cubic-bezier(.6, 0, .9, .3)', fill: 'forwards' })
    .finished.then(() => gh.remove(), () => gh.remove());
}
// back on the home page: it comes out of the building again, slowing as it reaches its edges
function unrollPlate(ms) {
  if (plate.style.visibility !== 'hidden') return;
  plate.style.visibility = '';
  if (!still() && !plate.hidden) plate.animate([{ transform: 'scale(0)', opacity: .3 }, { transform: 'scale(1)', opacity: 1 }], { duration: ms, easing: 'cubic-bezier(.2, .8, .2, 1)' });
}
// whole screen pixels per model pixel: an in-between scale makes some pixels one wider than the next, and the
// building's outline turns ragged. Rounds to the nearest whole step, never more than 12% larger than asked; and never
// more than a fifth smaller (on a 1x screen 1.9 would fall to 1): then the asked scale is kept as it is.
function wholePixels(f) {
  const dpr = window.devicePixelRatio || 1, k = f * dpr;
  if (k < 1.5) return f;
  const r = Math.round(k) <= k * 1.12 ? Math.round(k) : Math.floor(k);
  return r / k < .8 ? f : r / dpr;
}
// the building part of what is on screen now, as its own picture and place (for the timeline's fly-in and fly-out)
function dispInner() {
  const r = disp.getBoundingClientRect(), k = r.width / disp.width;
  const [x, y, iw, ih] = mainWorld ? innerOf(mainWorld) : [0, 0, disp.width, disp.height];
  const c = document.createElement('canvas'); c.width = iw; c.height = ih;
  c.getContext('2d').drawImage(disp, x, y, iw, ih, 0, 0, iw, ih);
  return { img: c, rect: { left: r.left + x * k, top: r.top + y * k, width: iw * k, height: ih * k } };
}
function blit(src) { const g = disp.getContext('2d'); g.clearRect(0, 0, disp.width, disp.height); g.drawImage(src, 0, 0); }
/* turntable: 16 pre-drawn views per building, filled in the background, so dragging is smooth */
const frames = new Map();
let frameJob = 0;
function frameSet(it) {
  const key = [it.scene, it.opts.shiba ? 1 : 0, LIGHT.sx, LIGHT.sy, LIGHT.n.toFixed(2)].join('|');
  if (!frames.has(key)) { frames.set(key, new Array(ANG).fill(null)); while (frames.size > 4) frames.delete(frames.keys().next().value); }
  return frames.get(key);
}
function renderFrame(it, a) {
  const set = frameSet(it);
  if (set[a]) return set[a];
  const w = worlds.get([it.scene, it.opts.shiba ? 1 : 0, LIGHT.sx, LIGHT.sy, a].join('|')) || getWorld(it.scene, it.opts, a, false);
  drawWorld(w, clockT());
  const c = document.createElement('canvas'); c.width = w.view.width; c.height = w.view.height;
  c.getContext('2d').drawImage(w.view, 0, 0);
  set[a] = c;
  return c;
}
function prefill(it, from) {
  const job = ++frameJob, order = [];
  for (let k = 1; k <= ANG / 2; k++) order.push((from + k) % ANG, (from - k + ANG) % ANG);
  const step = () => {
    if (job !== frameJob) return;
    const a = order.shift();
    if (a === undefined) return;
    renderFrame(it, a);
    setTimeout(step, 30);
  };
  setTimeout(step, 400);
}
function nearestFrame(it, a) {
  const set = frameSet(it);
  for (let k = 0; k <= ANG / 2; k++) { if (set[(a + k) % ANG]) return set[(a + k) % ANG]; if (set[(a - k + ANG) % ANG]) return set[(a - k + ANG) % ANG]; }
  return null;
}
function putWords(it) {
  $('capName').innerHTML = it.title || escHtml(it.name);
  $('capMeta').innerHTML = it.meta; $('capMeta').hidden = !it.meta;
  $('capNote').innerHTML = it.html;
  $('capTag').hidden = !it.pastView; if (it.pastView) $('capTag').textContent = it.tag;
  $('capGeo').hidden = !!it.pastView;
}
function renderText() {
  if (tl.hidden) headerNow();
  putWords(state.items[state.index]);
}
/* Above today's title: the city the sky is worked out for (CITY, sky.js) and its point, to 0.01° (about a
   kilometre: the city, never an address). The orange dot beside it is the clock's, running: not Yen's position. A past day says nothing here: its place is the link under its name. */
const deg = (v, pos, neg) => `${Math.abs(v).toFixed(2)}°\u00a0${v < 0 ? neg : pos}`;
$('capGeo').textContent = `${CITY.name}  ${deg(CITY.lat, 'N', 'S')}  ${deg(CITY.lon, 'E', 'W')}`;
function renderThumbs() {
  thumbsEl.innerHTML = '';
  thumbsEl.classList.toggle('none', state.items.length < 2);
  if (state.items.length < 2) return;
  state.items.forEach((it, k) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'thumb'; b.setAttribute('role', 'tab');
    b.setAttribute('aria-current', String(k === state.index));
    b.setAttribute('aria-label', `${it.label} ${it.name}`);
    const c = document.createElement('canvas'); c.width = 120; c.height = 108;
    const s = document.createElement('span'); s.textContent = it.label;
    b.append(c, s);
    b.addEventListener('click', () => go(k));
    thumbsEl.append(b);
    // printed as in the timeline: daylight colours at any hour
    const img = printed(it.scene), f = Math.min(120 / img.width, 108 / img.height), w = img.width * f, h = img.height * f;
    c.getContext('2d').drawImage(img, (120 - w) / 2, (108 - h) / 2, w, h);
  });
}
function mount(animated) {
  const it = state.items[state.index];
  const show = () => {
    const w = getWorld(it.scene, it.opts, state.ang);
    mainWorld = w; fitCanvas(w); drawWorld(w, clockT()); blit(w.view);
  };
  if (!animated) { show(); return; }
  disp.classList.add('out');
  setTimeout(() => {
    show(); disp.classList.remove('out'); disp.classList.add('in');
    requestAnimationFrame(() => requestAnimationFrame(() => disp.classList.remove('in')));
  }, 200);
}
function go(k) {
  const n = state.items.length;
  if (n < 2) return;
  const next = cl(k, 0, n - 1);
  if (next === state.index) return;
  state.index = next; state.ang = 0;
  [...thumbsEl.children].forEach((b, j) => b.setAttribute('aria-current', String(j === next)));
  renderText();
  mount(true);
}
/* the homepage, but on a past day: only reached from the timeline (#past-YYYY-MM-DD).
   Same page as today, only the main building is swapped; the badge says which day it is,
   the top button says Today and goes back, tapping the building opens the timeline there. */
function renderPast(date) {
  const x = tlEntries().find(e => e.id === date && !e.today);
  if (!x) { exitPast(); return; }
  const id = date; date = x.date;
  const m = x.m, d = parseDay(date), now = fromDayMs(state.day).y, md = date.slice(5);
  state.pastDate = id;
  document.body.classList.add('is-past');
  // that day's homepage: earlier years on the same date on the left, that building as the main one
  const same = MEMORIES.filter(o => o.date.slice(5) === md && o.date <= date && checkMemory(o)).sort(byDate);
  // several places on that one day are numbered in the order Yen went
  const thatDay = same.filter(o => o.date === date);
  const labelFor = o => o.date !== date ? o.date.slice(0, 4) : thatDay.length > 1 ? `${thatDay.indexOf(o) + 1} of ${thatDay.length}` : 'That day';
  state.items = same.map(o => {
    const main = o.id === id;
    return { date: o.date, id: o.id, scene: o.scene, opts: {}, label: labelFor(o), main, pastView: true,
      tag: whenTag(o.date, now),
      ...namesOf(o), meta: placeFor(o), html: sentenceFor(o) };
  });
  state.index = Math.max(0, state.items.findIndex(it => it.main));
  renderText(); renderThumbs(); fitWords(); mount(false);
  setView('Today');
  scrollTo(0, 0);
}
/* The top line. Right: on today's page a pill with the view you are in, Today, which opens the timeline (rewound it says
   Now and brings the time back). In the timeline, and on a past day, the pill opens into both views, Today | Timeline,
   the one you are in raised (on a past day neither is, and both lead away). On a work or a note there is only Home.
   Left: the name, or the way back: from the timeline to Home, from a work or a note to its list. */
function setView(view) {
  const inTl = view === 'Timeline', read = view === 'Work' || view === 'Notes', today = view === 'Today' && !state.pastDate, now = today && AT.min != null;
  const tlb = $('tlBtn');
  $('brand').hidden = read || inTl; $('backBtn').hidden = !(read || inTl);
  $('backText').textContent = inTl ? 'Home' : view;
  $('backBtn').setAttribute('aria-label', inTl ? 'Home' : view === 'Work' ? 'Back to all work' : 'Back to all notes');
  $('seg').hidden = read; $('homeBtn').hidden = !read;
  $('seg').classList.toggle('pill', today); $('todayBtn').hidden = today;
  $('tlText').textContent = now ? 'Now' : today ? 'Today' : 'Timeline';
  tlb.classList.toggle('now', now);
  if (today || inTl) tlb.setAttribute('aria-current', 'page'); else tlb.removeAttribute('aria-current');
  if (today) tlb.setAttribute('aria-label', now ? 'Now. Back to the time now' : 'Today. Open the timeline'); else tlb.removeAttribute('aria-label');
}
function exitPast() {
  if (!state.pastDate) return;
  state.pastDate = null;
  document.body.classList.remove('is-past');
  setView('Today');
  renderDay();
}
function renderDay() { state.ang = 0; buildItems(); renderText(); renderThumbs(); fitWords(); mount(false); }
/* ================= check-ins (README 3.5) =================
   location.json on the checkin branch, written by .github/workflows/checkin.yml when an iPhone Shortcut checks Yen in:
   { day, place: home|office, label }, only what is unusual about that day, and never a time (the file is public).
   Today's building (where Yen spends the day, not where Yen is right now): what the check-in says about today;
   otherwise home on weekends and HOLIDAYS, and the office on every other weekday. */
const CHECKIN_URL = 'https://raw.githubusercontent.com/laiyenju/laiyenju.github.io/checkin/location.json';
let CHECKIN = null;
const checkedIn = () => (CHECKIN && CHECKIN.day === todayISO() ? CHECKIN : {});
// the last place in days.yml dated today, if any (it replaces home or the office as today's building)
function todayPlace() { const t = MEMORIES.filter(m => m.date === todayISO() && checkMemory(m)).sort(byDate); return t[t.length - 1] || null; }
function todayScene() {
  const { place } = checkedIn();
  if (place) return place === 'office' ? 'studio' : 'home';
  return isRestDay(fromDayMs(state.day)).rest ? 'home' : 'studio';
}
// redraw today only when its building changes, and only on today's page
function refreshToday() {
  const t = state.items[state.items.length - 1];
  if (t && t.scene !== (todayPlace() || { scene: todayScene() }).scene && tl.hidden && !state.pastDate) renderDay();
}
function loadCheckin() {
  fetch(CHECKIN_URL, { cache: 'no-cache' }).then(r => r.ok ? r.json() : null)
    .then(c => { if (c) { CHECKIN = c; refreshToday(); } }).catch(() => {});
}
/* ================= where is Yen now =================
   1. An out check-in says where part of today was spent, for the rest of the day: true all day, and it does not say "now".
   2. On a trip (sky.js TRIPS) it says the city and the day Yen is back.
   3. Otherwise the page reads Yen's usual day from the clock, and says "usually" so nobody takes it as fact. */
const WEEKDAY = [[0, 'asleep'], [7 * 60, 'on the way to the office'], [9 * 60, 'at the office'], [12 * 60, 'out for lunch near the office'],
  [13 * 60 + 30, 'at the office'], [18 * 60 + 30, 'on the way home'], [19 * 60 + 30, 'at home']];
const RESTDAY = [[0, 'asleep'], [9 * 60, 'having a slow morning at home'], [12 * 60, 'out somewhere in the city'], [19 * 60, 'at home']];
function whereNow() {
  const hm = `${pad(Math.floor(state.minute / 60))}:${pad(state.minute % 60)}`;
  const { label } = checkedIn();
  if (label) return `Yen spent part of today ${label}, ${CITY.name}.`;
  // on a trip (sky.js TRIPS) the usual day at home says nothing true
  if (CITY !== siteSky.HOME) { const [, m, d] = CITY.to.split('-'); return `It's ${hm} in ${CITY.name}. Yen is away from ${siteSky.HOME.name} until ${+d} ${MON[m - 1]}.`; }
  const rest = todayScene() === 'home', plan = rest ? RESTDAY : WEEKDAY;
  let now = plan[0][1];
  for (const [from, label] of plan) if (state.minute >= from) now = label;
  return `It's ${hm} in ${CITY.name}${rest ? ' on a day off' : ''}. At this hour Yen is usually ${now}.`;
}
/* ================= terminal ================= */
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const logEl = $('log');
// notes and works share one list: date or year | title, then a short line under it (subtitle or description).
// Each row carries its language, so Chinese titles get Chinese line breaking and spacing.
const lsRows = rows => `<div class="ls">${rows.map(r => `<a href="${r.url}" data-run="open notes/${esc(r.slug)}" lang="${esc(r.lang || 'zh-Hant')}"><span class="d">${r.date}</span><span class="t">${esc(r.title)}</span>${r.sub ? `<span class="r">${esc(r.sub)}</span>` : ''}</a>`).join('')}</div>`;
const line = (t, cls = '') => `<div class="out-line ${cls}">${esc(t)}</div>`;
const COMMANDS = {
  'whoami': () => line(BIO.replace(/^Yen /, 'Yen Lai, product manager, ')) + `<div class="out-line mono"><a href="https://github.com/laiyenju" target="_blank" rel="noopener">github</a> · <a href="https://www.linkedin.com/in/laiyenju/" target="_blank" rel="noopener">linkedin</a> · <a href="https://x.com/theYenLai" target="_blank" rel="noopener">x</a></div>`,
  'ls notes': () => NOTES.length ? lsRows(NOTES) : line('No notes yet.'),
  'ls works': () => WORKS.length ? `<div class="ls">${WORKS.map(w => `<button type="button" data-run="open works/${w.slug}" lang="en"><span class="d">${w.year}</span><span class="t">${esc(w.title)}</span><span class="r">${esc(w.sub)}</span></button>`).join('')}</div>` : line('Nothing here yet.'),
  'ls': () => line('notes/   works/', 'mono'),
  'whereis yen': () => line(whereNow()),
  'timeline': () => { go2('#timeline'); return line('Opened the timeline.'); },
  'cd ~': () => { scrollTo({ top: 0, behavior: 'smooth' }); return ''; },
  'help': () => `<div class="out-line mono">${[
    ['whoami', 'about Yen'], ['ls notes', 'read the notes'], ['ls works', 'see the work'], ['whereis yen', 'where Yen is today'],
    ['timeline', 'every day kept so far'], ['cd ~', 'back to the top'], ['clear', 'clear the screen'],
  ].map(([c, d]) => `${c.padEnd(12, '\u00a0')}${d}`).join('<br>')}</div>`,
};
for (const n of NOTES) COMMANDS['open notes/' + n.slug] = () => { go2('#note-' + n.slug); return line(`Opened ${n.title}.`); };
for (const w of WORKS) {
  COMMANDS['open works/' + w.slug] = () => { go2('#work-' + w.slug); return line(`Opened ${w.title}.`); };
  COMMANDS['cat works/' + w.slug] = () => `<div class="out-line"><b>${esc(w.title)}</b> <span class="soft">· ${esc(w.sub)}</span></div><dl class="case">
    <dt>year</dt><dd>${w.year}</dd><dt>role</dt><dd>${esc(w.role)}</dd><dt>problem</dt><dd>${esc(w.problem)}</dd>
    <dt>what Yen did</dt><dd>${esc(w.did)}</dd><dt>result</dt><dd>${esc(w.result)}</dd></dl>` + (w.url ? `<div class="out-line mono"><a href="${w.url}" target="_blank" rel="noopener">${w.urlLabel || 'open the portfolio'}</a></div>` : '');
}
const ALIASES = { 'ls notes/': 'ls notes', 'ls works/': 'ls works', 'whereis': 'whereis yen', 'cd': 'cd ~', 'cd ..': 'cd ~', 'notes': 'ls notes', 'works': 'ls works', 'about': 'whoami' };
// plain-language labels on the buttons; the terminal still shows the real command being typed
// (Clear only once there is something to clear: day.css)
const CHIPS = [['About Yen', 'whoami'], ['Notes', 'ls notes'], ['Work', 'ls works'], ["Where's Yen", 'whereis yen'], ['Clear', 'clear']];
let typing = false;
function prompt(cmd) { return `<span class="prompt"><i>&gt;</i> <b>${esc(cmd)}</b></span>`; }
async function run(raw, typed) {
  const cmd = raw.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!cmd || typing) return;
  const key = ALIASES[cmd] || cmd;
  // clear = close the terminal: empty it and go back to the top, where the page started
  if (key === 'clear') {
    // glide back up first, then close it (closing first would cut the page short and jump)
    $('cmd').value = ''; $('cmd').blur();
    if (scrollY < 2 || still()) { scrollTo(0, 0); clearTerm(); return; }
    scrollTo({ top: 0, behavior: 'smooth' });
    let done = false;
    const fin = () => { if (done) return; done = true; removeEventListener('scrollend', fin); if (!typing) clearTerm(); };
    addEventListener('scrollend', fin); setTimeout(fin, 900);
    return;
  }
  // from the timeline, a work or a note: the output belongs to the page under it, so go back there first
  if (openOverlay() && key !== 'timeline') closeOverlays();
  if (key === 'timeline' && openOverlay()) { go2('#timeline'); return; }
  openTerm();
  typing = true;
  try {
    // In three beats you can follow: the screen settles on the line, the command types out behind a cursor
    // and waits a moment as if Enter were pressed, then the output comes in a row at a time.
    // opening a row from a list (open works/…) happens at once: the click is the command, no typing, no scroll
    const quick = key.startsWith('open ');
    const block = document.createElement('div'); block.className = 'block';
    block.innerHTML = prompt(typed && !quick ? '' : raw.trim());
    logEl.append(block);
    if (key !== 'cd ~' && !quick) focusLine(block);
    const b = block.querySelector('b');
    if (quick) { /* nothing to type */ } else if (typed && !still()) {
      b.insertAdjacentHTML('afterend', '<span class="cur" aria-hidden="true"></span>');
      await settled(); await wait(120);
      for (const ch of raw) { b.textContent += ch; await wait(ch === ' ' ? 90 : 55); }
      await wait(260);
      block.querySelector('.cur').remove();
    } else if (typed) b.textContent = raw;
    const fn = COMMANDS[key];
    const out = document.createElement('div'); out.className = 'result';
    out.innerHTML = fn ? fn() : line(`No command called “${raw.trim()}”. Try one of the buttons below, or help.`, 'err');
    block.append(out);
    if (key !== 'cd ~' && !openOverlay()) roomBelow(FOCUS.at, true);
    if (!still() && !quick) await reveal(out);
  } finally { typing = false; }
}
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, ms));
// resolves once the scroll that focusLine started has come to rest (or after 700ms at most)
function settled() {
  return new Promise(res => {
    if (Math.abs(scrollY - FOCUS.at) < 2) return res();
    let done = false;
    const fin = () => { if (done) return; done = true; removeEventListener('scrollend', fin); res(); };
    addEventListener('scrollend', fin); setTimeout(fin, 700);
  });
}
// output a row at a time: list rows and label/value pairs one by one, other output line by line; at most ~0.6s in all
async function reveal(out, total = 600) {
  const units = [];
  for (const el of out.children) { if (el.matches('.ls, dl.case')) units.push(...el.children); else units.push(el); }
  if (!units.length) return;
  const step = Math.min(70, total / units.length);
  units.forEach(u => u.classList.add('rise'));
  out.getBoundingClientRect();
  units.forEach((u, i) => setTimeout(() => u.classList.add('in'), i * step));
  await wait(units.length * step + 260);
  units.forEach(u => u.classList.remove('rise', 'in'));
}
// the line being typed goes near the top of the screen, just under the top line, so the eye knows where to look;
// the output then reads downwards from there. The terminal grows empty room below when there is not enough page to scroll.
const FOCUS = { at: 0 };
// The room is worked out from the page as it stands, never by removing it first: taking it away even for a moment
// shortens the page, the browser pulls the view up to fit, and the line jumps down just as the output arrives.
function roomBelow(target, hold) {
  const term = document.querySelector('.term'), base = Math.max(Math.round(innerHeight * .3), dock.offsetHeight + 48);
  const now = parseFloat(getComputedStyle(term).paddingBottom) || 0;
  const content = document.documentElement.scrollHeight - now;
  term.style.paddingBottom = Math.max(base, target + innerHeight - content) + 'px';
  // once the output is in (hold), the view stays on the line, whatever the room did
  if (hold && Math.abs(scrollY - target) > 1 && Math.abs(scrollY - target) < innerHeight) scrollTo({ top: target, behavior: 'instant' });
}
function focusLine(block, now) {
  const below = document.querySelector('.top').offsetHeight + 20;
  FOCUS.at = Math.max(0, Math.round(scrollY + block.getBoundingClientRect().top - below));
  roomBelow(FOCUS.at);
  scrollTo({ top: FOCUS.at, behavior: now || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
}
// Rows in a list: picked, a row turns reverse video for a beat (the terminal's "selected") and then opens;
// coming back, the row you just read lights the same way and fades, so you know where you were.
const PICK = 110;
function lightRow(row, fade) {
  if (!row || still()) return;
  row.classList.remove('was'); row.classList.add('lit');
  if (fade) setTimeout(() => { row.classList.add('was'); row.classList.remove('lit'); setTimeout(() => row.classList.remove('was'), 900); }, 520);
}
logEl.addEventListener('click', ev => {
  const b = ev.target.closest('[data-run]');
  // a note's row is also a link: opened in a new tab (⌘-click, middle click) it is the note's own page
  if (!b || (b.matches('a') && (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button !== 0))) return;
  ev.preventDefault();
  const go = () => run(b.dataset.run, true);
  if (b.closest('.ls') && !still()) { lightRow(b); setTimeout(() => { go(); b.classList.remove('lit'); }, PICK); } else go();
});
/* The command dock, one row on every view: the commands as buttons, and on the left the command itself, so pointing at a
   button shows what it types. That little window, or the / key, turns the row into a line to type on (.typing); Esc, or
   leaving it, turns it back. run() brings the output into view. */
$('cmdForm').addEventListener('submit', ev => {
  ev.preventDefault(); const v = $('cmd').value; $('cmd').value = '';
  if (matchMedia('(pointer: coarse)').matches) $('cmd').blur(); // the phone's keyboard would cover the output
  run(v, false);
});
const dock = $('dock');
function openDock() { dock.classList.add('typing'); $('cmd').focus({ preventScroll: true }); }
$('cmd').addEventListener('focus', () => dock.classList.add('typing'));
$('cmd').addEventListener('blur', () => { dock.classList.remove('typing'); $('cmd').value = ''; });
$('peek').addEventListener('click', openDock);
dock.querySelector('.key').addEventListener('mousedown', ev => { ev.preventDefault(); if (dock.classList.contains('typing')) $('cmd').blur(); else openDock(); });
const peek = cmd => { $('peekText').textContent = cmd || CHIPS[0][1]; };
CHIPS.forEach(([label, c]) => {
  const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.dataset.cmd = c;
  b.addEventListener('click', () => run(c, true));
  for (const t of ['pointerenter', 'focus']) b.addEventListener(t, () => peek(c));
  for (const t of ['pointerleave', 'blur']) b.addEventListener(t, () => peek());
  $('cmdbar').append(b);
});
// the terminal empty, as on a fresh page: what the home page looks like whenever it is come back to from another view
// (the timeline, a work, a past day). Only going back to a list (← Work, works/, or back from a note) keeps it.
// Closed, the first screen has nothing below it to scroll to. The first command opens it.
function clearTerm() { logEl.innerHTML = ''; $('cmd').value = ''; $('cmd').blur(); const t = document.querySelector('.term'); t.style.paddingBottom = ''; t.classList.remove('on'); dock.classList.remove('has-log'); updateMore(); }
function openTerm() { document.querySelector('.term').classList.add('on'); dock.classList.add('has-log'); }

/* overlays: one work (#work-<slug>), the timeline (#timeline), one day (#day-YYYY-MM-DD) */
const reader = $('reader'), tl = $('tl');
const openOverlay = () => (!reader.hidden && reader) || (!tl.hidden && tl) || null;
function go2(hash) { if (location.hash !== hash) { try { history.pushState(null, '', hash); } catch (e) { location.hash = hash; return; } } route(); }
function showOverlay(el) {
  for (const o of [reader, tl]) o.hidden = o !== el;
  setView(location.hash.startsWith('#work-') ? 'Work' : location.hash.startsWith('#note-') ? 'Notes' : 'Timeline');
  el.scrollTop = 0; document.body.style.overflow = 'hidden'; updateMore();
}
function closeOverlays(keep) {
  if (!keep) clearTerm();
  reader.hidden = true; tl.hidden = true; endNote(); document.body.style.overflow = ''; setView('Today'); document.body.classList.remove('tl-in');
  unrollPlate(420);
  if (state.pastDate) exitPast(); else renderText();
  if (location.hash) { try { history.pushState(null, '', location.pathname + location.search); } catch (e) { location.hash = ''; } }
  updateMore(); resumeAt();
}
// what the reader shows: a work (works) or a note (notes), and whether it was opened from a list in the terminal
const READ = { kind: 'works', slug: '', fromList: false };
// back to the list: the one it was opened from (it is still there under the page), or a fresh `ls` when it came from a link
function backToList() {
  const list = READ.fromList && [...logEl.querySelectorAll('.block')].reverse().find(b => b.querySelector(`.ls [data-run^="open ${READ.kind}/"]`));
  closeOverlays(!!list);
  if (list) { focusLine(list); lightRow(list.querySelector(`.ls [data-run="open ${READ.kind}/${READ.slug}"]`), true); }
  else setTimeout(() => run('ls ' + READ.kind, true), 60);
}
/* A work: three numbered parts, and in the margin what to take away from them (works.yml marginalia: label, value,
   highlight), each beside the part it stands next to, the ones left over beside the last. On a phone each margin note
   comes between the parts, where it stands in the page. With no marginalia the page is one column. */
const PARTS = [['The problem', 'problem'], ['What Yen did', 'did'], ['The result', 'result']];
const two = n => String(n).padStart(2, '0');
function marginFor(w, k) {
  const mine = w.notes.map((n, i) => ({ ...n, i })).filter(n => k === PARTS.length - 1 ? n.i >= k : n.i === k);
  if (!mine.length) return '';
  return `<aside class="margin">${mine.map(n => `<div class="mg${n.highlight ? ' hi' : ''}"><h3>[${two(n.i + 1)}] ${esc(n.label)}</h3><p>${esc(n.value)}</p></div>`).join('')}</aside>`;
}
// a drawing of the product's own screen, from works.yml panel (its rows are example data, and the caption says so)
const panelOf = p => !p ? '' : `<figure class="panel"><div class="pn" lang="en">
    <div class="pn-bar"><i></i><i></i><i></i><span>${esc(p.title)}</span></div>
    <div class="pn-row head"><span>${esc(p.head)}</span><span>${esc(p.count)}</span></div>
    ${p.rows.map(r => `<div class="pn-row"><b>${esc(r.kind)}</b><span>${esc(r.found)}</span><em>${esc(p.action)}</em></div>`).join('')}
    <div class="pn-row foot"><strong>${esc(p.button)}</strong><span>${esc(p.foot)}</span></div></div>
    <figcaption>${esc(p.caption)}</figcaption></figure>`;
function openWork(slug) {
  const w = WORKS.find(x => x.slug === slug);
  if (!w) return;
  endNote();
  const parts = PARTS.map(([title, key], k) => `<section class="part"><h2>${two(k + 1)} / ${title}</h2><p>${esc(w[key])}</p>${k === PARTS.length - 1 && w.url ? `<p class="out"><a href="${w.url}" target="_blank" rel="noopener">${esc(w.urlLabel || 'open the portfolio')} ↗</a></p>` : ''}</section>${marginFor(w, k)}`).join('');
  $('readerBody').classList.toggle('has-margin', w.notes.length > 0);
  $('readerBody').innerHTML = `<header class="work-head"><p class="byline">${esc(w.year)} · ${esc(w.role)}</p><h1>${esc(w.title)}</h1><p class="sub">${esc(w.sub)}</p>${panelOf(w.panel)}</header>${parts}`;
  // opened from the list in the terminal: going back (← Work) closes the page, and the list is still there underneath
  Object.assign(READ, { kind: 'works', slug: w.slug, fromList: !!logEl.querySelector(`.ls [data-run="open works/${w.slug}"]`) });
  showOverlay(reader);
  if (!still()) reveal($('readerBody'), 260); // the page prints in from the top, like cat, in about a quarter second
}
/* A note opens the way a work does: the same reader, the same top line (← Notes), the same way back.
   Its words are the note's own page (published/…), framed whole in the reader, so a note has one look to keep up,
   the one in site.css. Framed, that page leaves out its own top line and prints in from the top like a work
   (default.html, post.js: embedded). */
function openNote(slug) {
  const n = NOTES.find(x => x.slug === slug);
  if (!n) return;
  Object.assign(READ, { kind: 'notes', slug, fromList: !!logEl.querySelector(`.ls [data-run="open notes/${slug}"]`) });
  const f = document.createElement('iframe');
  f.className = 'note-frame'; f.title = n.title; f.src = n.url;
  // keys go to the note at once (space and arrows scroll it)
  f.addEventListener('load', () => { try { f.contentWindow.focus({ preventScroll: true }); } catch (e) {} });
  reader.classList.add('is-note');
  $('readerBody').replaceChildren(f);
  showOverlay(reader);
}
function endNote() {
  document.body.classList.remove('note-lb');
  if (!reader.classList.contains('is-note')) return;
  reader.classList.remove('is-note'); $('readerBody').replaceChildren();
}
// the framed note tells the page when Esc is pressed in it, and when a picture is opened large (the top line and the dock step aside)
addEventListener('message', ev => {
  if (ev.origin !== location.origin || !ev.data || typeof ev.data !== 'object') return;
  if (ev.data.note === 'escape' && !reader.hidden) closeOverlays();
  if (ev.data.note === 'lightbox') document.body.classList.toggle('note-lb', !!ev.data.open);
});
const LONG_MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const SHORT_DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
// the card's line under the time: today's weekday where Yen is ("Fri")
const todayWd = () => SHORT_DAY[fromDayMs(state.day).wd];
const parseDay = d => { const [y, m, dd] = d.split('-').map(Number); return fromDayMs(dayMs(y, m, dd)); };
const todayISO = () => { const d = fromDayMs(state.day); return `${d.y}-${pad(d.m)}-${pad(d.d)}`; };
// today's id in the timeline: today's place in days.yml (the last one when there are several, as on the home page),
// else the date
function todayId() { const h = todayPlace(); return h ? h.id : todayISO(); }
function timelineEntries() {
  const today = state.items[state.items.length - 1], here = todayPlace();
  // every place in days.yml up to today, newest first; today's building (the last of today's places) is the today entry,
  // and today's earlier places stand before it like any other day's
  const kept = MEMORIES.filter(m => m.date <= todayISO() && checkMemory(m) && m !== here).sort(byDate).reverse();
  const entry = m => ({ date: m.date, id: m.id, m, scene: m.scene, opts: {}, ...namesOf(m), html: sentenceFor(m) });
  return [Object.assign(here ? entry(here) : { date: todayISO(), id: todayISO(), scene: today.scene, name: today.name, html: today.meta }, { today: true, opts: today.opts })]
    .concat(kept.map(entry));
}
/* ---------- timeline mode ----------
   Days go left (oldest) to right (today), like the homepage. Changing day: the building
   dissolves, the date at the top turns like a dial, and the next building is built from the ground up.
   Tapping the building opens that day's record. */
const TL = { list: [], idx: 0, quiet: 0 };
function tlEntries() { return timelineEntries().slice().reverse(); }
/* In the timeline, and for the years under today's building, a building is a specimen: the building only, no shadow or
   people. printed: in its daylight colours at any hour. drawing: for the days not chosen, nearly white, with a line
   where the outline, the depth or the colour steps (day.css .tl-nb takes the colour out and fades it). Both come from
   one bake of the model (some 20–200ms on a computer) and are kept, so going from day to day never waits for one. */
const PRINT = { n: 0, warm: 0, kr: 1, kg: 1, kb: 1, lit: 0, rim: 0, sat: 1, sx: .5, sy: -.1 };
const prints = new Map();
function print(scene) {
  if (!prints.has(scene)) {
    const now = LIGHT; LIGHT = PRINT; // the models are drawn in LIGHT (scenes.js)
    try { const w = getWorld(scene, { pure: true, notes: [] }, 0, false); prints.set(scene, { colour: inColour(w), lines: inLines(w) }); } finally { LIGHT = now; }
  }
  return prints.get(scene);
}
const printed = scene => print(scene).colour, drawing = scene => print(scene).lines;
// the picture's height down to the building's lowest pixel (the margin under it left out), so all stand on one line
function standing({ e, crop: [cx, cy, W, H] }) {
  for (let y = H - 1; y > 0; y--) for (let x = 0; x < W; x++) { const i = (y + cy) * e.W + x + cx; if (e.bakedPix[i] >>> 24 && !(e.ground[i] && e.bakedZ[i] === e.groundZ[i])) return y + 1; }
  return H;
}
function inColour(w) {
  drawWorld(w, 0);
  const c = document.createElement('canvas'); c.width = w.view.width; c.height = standing(w); c.getContext('2d').drawImage(w.view, 0, 0);
  return c;
}
function inLines(w) {
  const { e, crop: [cx, cy, W] } = w, H = standing(w), P = e.bakedPix, Z = e.bakedZ, at = (x, y) => (y + cy) * e.W + x + cx;
  const solid = (x, y) => { if (x < 0 || y < 0 || x >= W || y >= H) return false; const i = at(x, y); return P[i] >>> 24 > 250 && !(e.ground[i] && Z[i] === e.groundZ[i]); };
  const light = i => (P[i] & 255) * .3 + (P[i] >> 8 & 255) * .59 + (P[i] >> 16 & 255) * .11;
  const step = (f, x, y) => { const v = f(at(x, y)); return Math.max(Math.abs(v - f(at(x + 1, y))), Math.abs(v - f(at(x, y + 1)))); };
  // where the walls are all of one tone (glass, white concrete), smaller steps of colour draw them
  let all = 0, seen = 0;
  for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (solid(x, y) && solid(x + 1, y) && solid(x, y + 1)) { all++; if (step(light, x, y) > 74) seen++; }
  const tone = seen < all * .06 ? 26 : 74;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), img = g.createImageData(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!solid(x, y)) continue;
    const edge = !solid(x - 1, y) || !solid(x + 1, y) || !solid(x, y - 1) || !solid(x, y + 1);
    // the lines; between them four light tones, so a wall in the shade still reads as one
    const v = edge ? 34 : step(i => Z[i], x, y) > .45 ? 66 : step(light, x, y) > tone ? 112 : 190 + Math.round(light(at(x, y)) / 85) * 21;
    img.data.set([v, v, v, 255], (y * W + x) * 4);
  }
  g.putImageData(img, 0, 0);
  return c;
}
// The time in the top line. live (now: the home page, a work, a note): the time, rolling each second (sky.js rollClock),
// and today's weekday beside it ("Fri"). Otherwise (the timeline): the date, its digits turning like a dial, and
// "Seven years ago" beside it ("This year" earlier this year, "Today" on today); past: a day gone by, in the accent (.past-tag).
// Both are in the same place at the same size, so nothing goes away in between: the time and the date sit on top of
// each other and cross-fade (.face, day.css), and so do the words beside them (two slots, the new words in the other).
function dialTo(iso, sub, live = false, past = false) {
  const el = $('date'), text = iso.replace(/-/g, '.');
  $('whenCard').classList.toggle('is-past-day', past);
  syncCardRole();
  if (!$('clockRoll')) {
    el.innerHTML = '<span class="face on"><span class="roll" id="clockRoll"></span></span><span class="face" id="dayFace" aria-hidden="true"></span>';
    siteSky.rollClock($('clockRoll'));
  }
  const face = $('dayFace');
  if (!live) {
    if (!face.firstChild || face.firstChild.children.length !== text.length) {
      face.innerHTML = `<span class="dial">${[...text].map(ch => /\d/.test(ch)
        ? `<span class="dg"><span class="strip">${'0123456789'.split('').map(n => `<span>${n}</span>`).join('')}</span></span>` : `<span>${ch}</span>`).join('')}</span>`;
    }
    // coming in from the time, the date is already set as it fades in; from one day to the next, its digits turn
    const turn = face.classList.contains('on');
    [...face.firstChild.children].forEach((c, k) => {
      const strip = c.querySelector('.strip');
      if (!strip) return;
      strip.style.transition = turn ? '' : 'none';
      strip.style.transitionDelay = (k * 35) + 'ms';
      strip.style.transform = `translateY(${-(+text[k]) * 1.35}em)`;
    });
  }
  el.children[0].classList.toggle('on', live); el.children[0].setAttribute('aria-hidden', String(!live));
  face.classList.toggle('on', !live); face.setAttribute('aria-hidden', String(live));
  const c = $('clock');
  if (c._key === sub) return;
  if (!c._key) { c.innerHTML = '<span class="face on"></span><span class="face" aria-hidden="true"></span>'; c.firstChild.textContent = sub; }
  else {
    const was = c.querySelector('.face.on'), next = was.nextElementSibling || c.firstChild;
    next.textContent = sub;
    was.classList.remove('on'); was.setAttribute('aria-hidden', 'true');
    next.classList.add('on'); next.removeAttribute('aria-hidden');
  }
  c._key = sub;
}
const BAYER8 = (() => { const b = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21]; return (x, y) => b[(y & 7) * 8 + (x & 7)] / 64; })();
// dissolve the current building with a dither pattern, from p0 to 1; stops if another change starts
function dissolve(cv, src, p0, ms, token) {
  return new Promise(res => {
    if (!src || ms === 0) { cv.getContext('2d').clearRect(0, 0, cv.width, cv.height); res(); return; }
    const t0 = performance.now();
    const tick = now => {
      if (token !== TL.token) { res(); return; }
      const p = p0 + (1 - p0) * Math.min(1, (now - t0) / ms);
      paintDissolved(cv, src, p);
      p < 1 ? requestAnimationFrame(tick) : res();
    };
    requestAnimationFrame(tick);
  });
}
const baseData = new WeakMap();
function paintDissolved(cv, src, p) {
  let base = baseData.get(src);
  if (!base) { base = src.getContext('2d').getImageData(0, 0, src.width, src.height); baseData.set(src, base); }
  if (cv.width !== src.width || cv.height !== src.height) { cv.width = src.width; cv.height = src.height; }
  const img = new ImageData(new Uint8ClampedArray(base.data), src.width, src.height), d = img.data;
  if (p > 0) for (let y = 0; y < src.height; y++) for (let x = 0; x < src.width; x++) if (BAYER8(x, y) < p) d[(y * src.width + x) * 4 + 3] = 0;
  cv.getContext('2d').putImageData(img, 0, 0);
}
// lay the building brick by brick, course by course from the ground up (running bond)
function buildUp(cv, img, ms, token) {
  return new Promise(res => {
    cv.width = img.width; cv.height = img.height;
    const g = cv.getContext('2d'), W = img.width, H = img.height, src = img.getContext('2d').getImageData(0, 0, W, H).data;
    if (!ms) { g.clearRect(0, 0, W, H); g.drawImage(img, 0, 0); res(); return; }
    const BW = 4, BH = 3, bricks = [];
    let rows = 0;
    for (let r = 0, y = H - BH; y > -BH; r++, y -= BH) {
      const off = r % 2 ? BW / 2 : 0;
      for (let x = -off; x < W; x += BW) {
        const x0 = Math.max(0, x), y0 = Math.max(0, y), x1 = Math.min(W, x + BW), y1 = Math.min(H, y + BH);
        let any = false;
        for (let yy = y0; yy < y1 && !any; yy++) for (let xx = x0; xx < x1; xx++) if (src[(yy * W + xx) * 4 + 3]) { any = true; break; }
        if (any) bricks.push({ x: x0, y: y0, w: x1 - x0, h: y1 - y0, r });
      }
      rows = r;
    }
    const used = [...new Set(bricks.map(b => b.r))].sort((a, b) => a - b), rank = new Map(used.map((r, k) => [r, k]));
    const span = ms * .82, drop = 150;
    for (const b of bricks) b.t = rank.get(b.r) / Math.max(1, used.length - 1) * span + Math.random() * ms * .1;
    bricks.sort((a, b) => a.t - b.t);
    const settled = document.createElement('canvas'); settled.width = W; settled.height = H;
    const sg = settled.getContext('2d');
    let done = 0;
    const t0 = performance.now();
    const tick = now => {
      if (token !== TL.token) { res(); return; }
      const t = now - t0;
      while (done < bricks.length && t - bricks[done].t >= drop) { const b = bricks[done++]; sg.drawImage(img, b.x, b.y, b.w, b.h, b.x, b.y, b.w, b.h); }
      g.clearRect(0, 0, W, H); g.drawImage(settled, 0, 0);
      for (let k = done; k < bricks.length && bricks[k].t <= t; k++) {
        const b = bricks[k], e = (t - b.t) / drop, fall = Math.round((1 - e) * (1 - e) * 6);
        g.globalAlpha = Math.min(1, e * 1.6);
        g.drawImage(img, b.x, b.y, b.w, b.h, b.x, b.y - fall, b.w, b.h);
      }
      g.globalAlpha = 1;
      done < bricks.length ? requestAnimationFrame(tick) : (g.clearRect(0, 0, W, H), g.drawImage(img, 0, 0), res());
    };
    requestAnimationFrame(tick);
  });
}
// the timeline's building: as large as its row allows, up to 3 screen pixels a model pixel (phones 1.8)
const small = () => innerWidth < 700;
function tlScale(w, h) { const st = $('tlStage'); return pixelScale(w, h, st.clientWidth * .8, st.clientHeight * .87, small() ? 1.8 : 3); }
function fitTl(cv) {
  const f = tlScale(cv.width, cv.height);
  cv.style.width = Math.round(cv.width * f) + 'px'; cv.style.height = Math.round(cv.height * f) + 'px';
}
/* The ruler under the timeline: a tape under a fixed needle, like a tuning dial. One long mark for every building kept,
   evenly spaced, oldest on the left, with its date under it (the year where it changes); nine short ones between (the
   tape's own background, day.css). Changing day slides the tape; drag it to scrub, or tap a mark. */
const stepOf = () => small() ? 60 : 80;
function renderRuler() {
  const list = TL.list;
  $('tape').innerHTML = list.map((x, k) => {
    const [y, m, d] = x.date.split('-'), was = k ? list[k - 1].date : '';
    return `<span class="mark" style="--k:${k}">${x.date === was ? '' : `<span>${x.today ? 'Today' : `${m}.${d}`}</span>`}${y === was.slice(0, 4) ? '' : `<b>${y}</b>`}</span>`;
  }).join('');
}
function slideTape(px = TL.idx * stepOf()) { $('rulerTrack').style.setProperty('--tape', -px + 'px'); }
function markRuler() {
  const x = TL.list[TL.idx], t = $('rulerTrack'), d = parseDay(x.date);
  t.setAttribute('aria-valuenow', TL.idx + 1);
  t.setAttribute('aria-valuetext', x.today ? 'Today' : `${x.name}, ${x.date}`);
  $('tlMonth').textContent = `${MON[d.m - 1]} ${d.y}`;
  if (!TL.drag) slideTape();
  if (!TL.next) TL.next = setTimeout(drawNext, 120);
  placeRow();
}
/* The other days stand either side of the chosen one as pencil drawings with their numbers. Tap one to go to it. A
   drawing takes a moment to make (much longer on a phone), so only the three days either side are made, one at a time,
   the nearest first; they wait while a day is changing, and the next ones are made as you come near them (markRuler). */
const specimen = k => 'No. ' + String(k + 1).padStart(3, '0');
function renderRow() { $('tlRow').innerHTML = ''; clearTimeout(TL.next); TL.next = setTimeout(drawNext, TL.fly ? MOVE : 0); } // after the building has flown in
function drawNext() {
  TL.next = 0;
  if (tl.hidden) return;
  if (performance.now() < TL.quiet) { TL.next = setTimeout(drawNext, 120); return; } // a building is being built: let it move
  const row = $('tlRow'), made = new Set([...row.children].map(nb => +nb.dataset.k));
  const i = [0, -1, 1, -2, 2, -3, 3].map(d => TL.idx + d).find(k => TL.list[k] && !made.has(k));
  if (i == null) return;
  const img = drawing(TL.list[i].scene), f = tlScale(img.width, img.height);
  const nb = document.createElement('div'), c = document.createElement('canvas');
  nb.dataset.k = i; nb.dataset.no = `${specimen(i)} · ${TL.list[i].today ? 'Today' : 'Past'}`;
  c.width = img.width; c.height = img.height;
  c.getContext('2d').drawImage(img, 0, 0);
  c.style.width = Math.round(img.width * f) + 'px'; c.style.height = Math.round(img.height * f) + 'px';
  nb.append(c); row.append(nb); placeRow();
  TL.next = setTimeout(drawNext, 16);
}
// their places, from the chosen one outwards: each stands clear of the one before it, and the first ones clear of the
// name and the stamp under the chosen one. Only those the screen can show are painted
function placeRow() {
  const at = Math.max(0, TL.idx), W = $('tlStage').clientWidth, gap = small() ? 26 : 64, nbs = [];
  for (const nb of $('tlRow').children) { nbs[+nb.dataset.k] = nb; nb.className = 'tl-nb far'; }
  const img = printed(TL.list[at].scene), own = img.width * tlScale(img.width, img.height) / 2;
  if (nbs[at]) nbs[at].className = 'tl-nb on'; // the chosen one hides here: the big canvas shows it
  for (const dir of [-1, 1]) {
    let x = own;
    for (let k = at + dir; nbs[k]; k += dir) {
      const half = nbs[k].firstChild.offsetWidth / 2;
      x = Math.max(x + gap + half, k === at + dir && !small() ? 330 : 0);
      nbs[k].className = 'tl-nb' + (x - half > W / 2 + 40 ? ' far' : '');
      nbs[k].style.setProperty('--x', (dir * x).toFixed(1) + 'px');
      // its number (about 120px wide) moves in when the edge of the screen cuts the building; no room under what shows, no number
      const cut = Math.max(0, x + 60 + 24 - W / 2);
      nbs[k].style.setProperty('--in', (-dir * cut).toFixed(1) + 'px');
      nbs[k].classList.toggle('mute', cut > Math.max(0, half - 60));
      x += half;
    }
  }
}
const countryOf = x => x.m ? x.m.country || 'Japan' : 'Taiwan';
/* the stamp under the name: the building's number, its city and country, and how long the sun was up there that day
   (sky.js daylight, from the date and the place's latitude; left out for a place with no coords) */
function stampFor(x) {
  const home = siteSky.HOME, at = x.m ? x.m.coords : [home.lat, home.lon], d = parseDay(x.date);
  $('tlNo').textContent = specimen(TL.list.indexOf(x));
  $('tlCity').textContent = (x.m ? x.m.place.split(', ').pop() : home.name) + ', '; $('tlPlace').textContent = countryOf(x);
  $('tlSun').hidden = !at;
  if (at) { const min = siteSky.daylight(d.y, d.m, d.d, at[0]); $('tlLight').textContent = `Daylight ${pad(Math.floor(min / 60))}h ${pad(min % 60)}m`; }
}
// no lock: a new change interrupts the running one, so quick swipes feel continuous
async function showTlDay(k, first, fromP = 0, instant = false) {
  const next = cl(k, 0, TL.list.length - 1);
  if (next === TL.idx && !first) { settleBack(); return; }
  const token = ++TL.token, prev = TL.cur;
  TL.idx = next; TL.quiet = first ? 0 : performance.now() + 900;
  const x = TL.list[TL.idx], d = parseDay(x.date), years = fromDayMs(state.day).y - d.y;
  const still = instant || matchMedia('(prefers-reduced-motion: reduce)').matches, cv = $('tlc');
  try { history.replaceState(null, '', '#day-' + x.id); } catch (e) {}
  markRuler();
  $('tlCap').classList.add('hide');
  dialTo(x.date, x.date === todayISO() ? 'Today' : ago(years), false, x.date !== todayISO());
  cv.classList.add('snapback'); cv.style.transform = '';
  const img = printed(x.scene);
  // quick chained swipes shorten the animation instead of queueing it
  const quick = performance.now() - (TL.last || 0) < 500; TL.last = performance.now();
  await dissolve(cv, prev, fromP, first || still ? 0 : (quick ? 120 : 200) * (1 - fromP), token);
  if (token !== TL.token) return;
  TL.cur = img;
  cv.width = img.width; cv.height = img.height; fitTl(cv);
  $('tlName').innerHTML = x.m ? x.title : x.scene === 'home' ? 'Home' : 'The office';
  $('tlNote').innerHTML = x.html || ''; stampFor(x);
  $('tlCap').classList.remove('hide');
  await buildUp(cv, img, first || still ? 0 : (quick ? 520 : 900), token);
}
function settleBack() {
  const cv = $('tlc'); if (!cv || !TL.cur) return;
  cv.classList.add('snapback'); cv.style.transform = '';
  paintDissolved(cv, TL.cur, 0);
}
function openTl(date) {
  document.body.classList.add('tl-in'); // today's words step aside first, so the two captions never overlap
  TL.list = tlEntries(); TL.idx = -1; TL.cur = null; TL.token = (TL.token || 0) + 1;
  const k = Math.max(0, TL.list.findIndex(x => x.id === date));
  $('tlBody').innerHTML = `<div class="tl-stage" id="tlStage" role="button" tabindex="0" aria-label="This day's building. Tap to read the day. Swipe left or right for other days."><div class="tl-mid" id="tlMid"><div class="tl-row" id="tlRow" aria-hidden="true"></div><canvas id="tlc"></canvas></div></div>
    <div class="tl-cap hide" id="tlCap"><h2 class="n" id="tlName"></h2><p class="s" id="tlNote"></p>
      <p class="stamp"><span id="tlNo"></span><span><span id="tlCity"></span><span id="tlPlace"></span></span><span id="tlSun"><svg viewBox="0 0 20 12" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M1 10.5h18M4.5 10.5a5.5 5.5 0 0 1 11 0"/></svg><span id="tlLight"></span></span></p></div>
    <div class="ruler"><div class="stats"><span id="tlStats"></span><span id="tlMonth"></span></div>
      <div class="ruler-track" id="rulerTrack" role="slider" tabindex="0" aria-label="Days kept, oldest on the left" aria-valuemin="1" aria-valuemax="${TL.list.length}"><div class="tape" id="tape"></div><span class="needle" id="needle"></span></div></div>`;
  const fly = TL.from && TL.from.id === TL.list[k].id && !matchMedia('(prefers-reduced-motion: reduce)').matches ? TL.from : null;
  TL.from = null; TL.fly = !!fly;
  if (fly) tl.classList.add('clear');
  showOverlay(tl);
  renderRuler();
  const kept = TL.list.filter(x => x.m);
  const nPlaces = new Set(kept.map(x => x.m.name)).size, nCountries = new Set(kept.map(countryOf).concat(['Taiwan'])).size;
  $('tlStats').textContent = `${new Set(TL.list.map(x => x.date)).size} days kept · ${nPlaces} places · ${nCountries} countries`;
  if (!fly) plate.style.visibility = 'hidden'; // under the timeline anyway; it comes back out when we leave
  showTlDay(k, true).then(() => {
    if (!fly) return;
    const cv = $('tlc'), tlRect = cv.getBoundingClientRect(), g = ghostOf(fly.img, rectLike(fly.img, cv, tlRect));
    suckPlate(Math.round(MOVE * .8), fly.rect, tlRect);
    const homeRectForTl = rectLike(cv, fly.img, fly.rect);
    disp.style.opacity = '0'; // the homepage copy would show through while the page fades in
    setTimeout(() => { disp.style.opacity = ''; }, MOVE + 60);
    requestAnimationFrame(() => tl.classList.remove('clear'));
    flyFrom(cv, homeRectForTl, MOVE);
    flyFrom(g, fly.rect, MOVE);
    g.style.transition += ', opacity .45s ease .1s'; g.style.opacity = '0';
    setTimeout(() => g.remove(), MOVE + 200);
  });
  renderRow();
  // swipe: the building follows the finger and comes apart as it goes; let go to change day. tap: back to the homepage on that day
  const st = $('tlStage');
  let sw = null, raf = 0;
  st.addEventListener('pointerdown', ev => { sw = { x: ev.clientX, y: ev.clientY, id: ev.pointerId, moved: false, p: 0 }; });
  st.addEventListener('pointermove', ev => {
    if (!sw || ev.pointerId !== sw.id) return;
    const dx = ev.clientX - sw.x, dy = ev.clientY - sw.y;
    if (!sw.moved && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) { sw.moved = true; st.setPointerCapture(ev.pointerId); TL.token++; }
    if (!sw.moved || !TL.cur) return;
    const edge = (dx < 0 && TL.idx === TL.list.length - 1) || (dx > 0 && TL.idx === 0);
    sw.p = edge ? 0 : Math.min(.85, Math.abs(dx) / (st.clientWidth * .7));
    const cv = $('tlc');
    cv.classList.remove('snapback');
    cv.style.transform = `translateX(${dx * (edge ? .12 : .3)}px)`;
    cancelAnimationFrame(raf); raf = requestAnimationFrame(() => paintDissolved(cv, TL.cur, sw ? sw.p : 0));
  });
  const end = ev => {
    if (!sw || ev.pointerId !== sw.id) return;
    const dx = ev.clientX - sw.x, dy = ev.clientY - sw.y, p = sw.p;
    if (sw.moved && Math.abs(dx) > 40 && p > 0) showTlDay(TL.idx + (dx < 0 ? 1 : -1), false, p);
    else if (sw.moved) settleBack();
    else if (Math.hypot(dx, dy) < 10 && ev.type === 'pointerup') {
      const nb = ev.target.closest && ev.target.closest('.tl-nb:not(.on)');
      if (nb) showTlDay(+nb.dataset.k); else tapTl();
    }
    sw = null;
  };
  st.addEventListener('pointerup', end); st.addEventListener('pointercancel', end);
  st.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); tapTl(); } });
  const track = $('rulerTrack');
  // the tape goes with the finger, and the building changes at once as its mark passes the needle; let go and the tape
  // settles on the nearest mark. A tap goes to the mark tapped
  const last = TL.list.length - 1;
  TL.drag = null;
  track.addEventListener('pointerdown', ev => {
    ev.preventDefault(); track.focus({ preventScroll: true });
    track.setPointerCapture(ev.pointerId);
    TL.drag = { id: ev.pointerId, x: ev.clientX, from: TL.idx * stepOf(), moved: false };
  });
  track.addEventListener('pointermove', ev => {
    const g = TL.drag;
    if (!g || ev.pointerId !== g.id) return;
    if (!g.moved && Math.abs(ev.clientX - g.x) > 6) { g.moved = true; $('tlBody').classList.add('drag'); }
    if (!g.moved) return;
    const px = cl(g.from - (ev.clientX - g.x), -stepOf() * .4, (last + .4) * stepOf()), k = cl(Math.round(px / stepOf()), 0, last);
    slideTape(px);
    if (k !== TL.idx) showTlDay(k, false, 0, true);
  });
  const stop = ev => {
    const g = TL.drag;
    if (!g || ev.pointerId !== g.id) return;
    TL.drag = null; $('tlBody').classList.remove('drag');
    const r = track.getBoundingClientRect(), k = cl(TL.idx + Math.round((ev.clientX - r.left - r.width / 2) / stepOf()), 0, last);
    if (!g.moved && ev.type === 'pointerup' && k !== TL.idx) showTlDay(k); else slideTape();
  };
  track.addEventListener('pointerup', stop); track.addEventListener('pointercancel', stop);
  track.addEventListener('keydown', ev => {
    const d = { ArrowLeft: -1, ArrowRight: 1, Home: -TL.list.length, End: TL.list.length }[ev.key];
    if (d) { ev.preventDefault(); showTlDay(TL.idx + d); }
  });
}
// today → today's homepage; same month and day as today → today's homepage on that year's tab; otherwise → a homepage with that building as the main one
/* the building moves between the two pages instead of being rebuilt */
function flyFrom(el, from, ms) {
  const to = el.getBoundingClientRect();
  if (!from || !to.width) return;
  el.style.transformOrigin = '0 0'; el.style.transition = 'none';
  el.style.transform = `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`;
  el.getBoundingClientRect();
  el.style.transition = `transform ${ms}ms cubic-bezier(.2, .8, .2, 1)`; el.style.transform = '';
  setTimeout(() => { el.style.transition = ''; el.style.transformOrigin = ''; }, ms + 30);
}
// where image `src` would sit if drawn at the same pixel scale as `ref` (crops share the building's top and centre)
function rectLike(src, refEl, refRect) {
  const k = refRect.width / refEl.width, w = src.width * k, h = src.height * k;
  return { left: refRect.left + refRect.width / 2 - w / 2, top: refRect.top, width: w, height: h };
}
function ghostOf(src, rect) {
  const g = document.createElement('canvas'); g.className = 'ghost'; g.width = src.width; g.height = src.height;
  g.getContext('2d').drawImage(src, 0, 0);
  Object.assign(g.style, { left: rect.left + 'px', top: rect.top + 'px', width: rect.width + 'px', height: rect.height + 'px' });
  document.body.append(g);
  return g;
}
const MOVE = 480;
// leave the timeline: set up the homepage underneath, then move the building down into it
function leaveTl(setup, hash) {
  const cv = $('tlc'), from = cv && cv.getBoundingClientRect(), img = TL.cur;
  TL.token++;
  try { history.pushState(null, '', hash || (location.pathname + location.search)); } catch (e) {}
  clearTerm();
  setup();
  scrollTo(0, 0);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!img || !from || still) { tl.hidden = true; document.body.style.overflow = ''; document.body.classList.remove('tl-in'); renderText(); updateMore(); unrollPlate(420); resumeAt(); return; }
  const at = dispInner(), to = rectLike(img, at.img, at.rect), g = ghostOf(img, to);
  const fromRect = rectLike(img, cv, from);
  disp.style.opacity = '0';
  cv.style.visibility = 'hidden';
  tl.classList.add('clear');
  headerNow();
  flyFrom(g, fromRect, MOVE);
  setTimeout(() => {
    tl.hidden = true; tl.classList.remove('clear'); document.body.style.overflow = ''; document.body.classList.remove('tl-in');
    disp.style.transition = 'opacity .25s ease'; disp.style.opacity = '1';
    unrollPlate(420);
    setTimeout(() => { g.remove(); disp.style.transition = ''; }, 260);
    updateMore(); resumeAt();
  }, MOVE);
}
function headerNow() { dialTo(todayISO(), cardSub(), true); }
function homeToday() { if (state.pastDate) { state.pastDate = null; document.body.classList.remove('is-past'); renderDay(); } setView('Today'); }
function tapTl() {
  const x = TL.list[TL.idx];
  if (x.today) { leaveTl(() => { homeToday(); const k = state.items.length - 1; if (state.index !== k) { state.index = k; renderThumbs(); mount(false); } renderText(); }); return; }
  if (x.date < todayISO() && x.date.slice(5) === todayISO().slice(5)) {
    leaveTl(() => {
      homeToday();
      const k = state.items.findIndex(it => it.id === x.id);
      if (k >= 0 && k !== state.index) { state.index = k; renderThumbs(); mount(false); }
      renderText();
    });
    return;
  }
  leaveTl(() => renderPast(x.id), '#past-' + x.id);
}
function leaveToToday() { leaveTl(() => { homeToday(); renderText(); }); }
function route() {
  const h = location.hash;
  let m;
  if (h && h !== '#') resetAt(); // the rewind's controls are for today's home page only (the sky stays)
  if ((m = h.match(/^#work-(.+)$/))) openWork(m[1]);
  else if ((m = h.match(/^#note-(.+)$/))) openNote(decodeURIComponent(m[1]));
  else if (h === '#timeline') { if (state.pastDate) { state.pastDate = null; document.body.classList.remove('is-past'); renderDay(); } if (tl.hidden) openTl(todayId()); else showTlDay(TL.list.length - 1); }
  else if ((m = h.match(/^#day-(\d{4}-\d{2}-\d{2}(?:-\d+)?)$/))) { if (state.pastDate) { state.pastDate = null; document.body.classList.remove('is-past'); renderDay(); } if (tl.hidden) openTl(m[1]); }
  else if ((m = h.match(/^#past-(\d{4}-\d{2}-\d{2}(?:-\d+)?)$/))) { reader.hidden = true; tl.hidden = true; document.body.style.overflow = ''; endNote(); renderPast(m[1]); updateMore(); }
  else {
    if (openOverlay() || state.pastDate) { if (reader.hidden || !READ.fromList) clearTerm(); }
    if (openOverlay()) { reader.hidden = true; tl.hidden = true; endNote(); document.body.style.overflow = ''; unrollPlate(420); }
    if (state.pastDate) exitPast(); else { setView('Today'); renderText(); }
    updateMore(); resumeAt();
  }
}
addEventListener('hashchange', route);
addEventListener('hashchange', () => setTimeout(syncCardRole, 0)); // after the view has changed
addEventListener('popstate', route);
for (const o of [reader, tl]) {
  o.addEventListener('scroll', () => updateMore(), { passive: true });
}
addEventListener('keydown', ev => {
  if (ev.target.closest('.dock input')) { if (ev.key === 'Escape') ev.target.blur(); return; } // typing: the keys are the line's
  if (ev.key === 'Escape' && !tl.hidden) leaveToToday(); else if (ev.key === 'Escape' && openOverlay()) closeOverlays();
  if (!tl.hidden && (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft')) { ev.stopImmediatePropagation(); showTlDay(TL.idx + (ev.key === 'ArrowRight' ? 1 : -1)); }
}, true);

// something open over the page: what is under it is out of reach. .more: the words fade out before they reach the dock,
// as long as there are more of them below.
function updateMore() {
  const o = openOverlay(), el = o || document.documentElement;
  const top = o ? o.scrollTop : scrollY, view = o ? o.clientHeight : innerHeight;
  for (const under of document.querySelectorAll('.hero, .term')) under.inert = !!o;
  $('more').classList.toggle('off', top + view >= el.scrollHeight - 24);
  // the top line is clear over the sky, and takes the page's own colour once the page is under it
  const line = document.querySelector('.top');
  line.classList.toggle('on-ground', !!o || (HORIZON > 0 && scrollY + line.offsetHeight > HORIZON));
}
addEventListener('scroll', updateMore, { passive: true });

/* the building: tap = timeline. Sideways: on today's page the time (the rewind: the sun moves over the building and its
   shadow turns under the finger); on a past day's page, other years (left = newer). Up and down is left to the page. */
let drag = null;
// A long press (HOLD ms, still) on today's building wakes the day's arc under it at once, with a small buzz: then slide.
// Let go without sliding and it goes away again (not a tap: the timeline stays shut).
const HOLD = 350;
stage.addEventListener('pointerdown', ev => {
  drag = { x: ev.clientX, y: ev.clientY, id: ev.pointerId, mode: null };
  rwStart(ev);
  if (AT.drag) drag.holdT = setTimeout(() => {
    if (!drag || drag.mode || !AT.drag) return;
    drag.mode = 'time'; drag.held = true; wakeArc();
    if (navigator.vibrate) try { navigator.vibrate(10); } catch (e) {}
  }, HOLD);
});
stage.addEventListener('contextmenu', ev => { if (canRewind()) ev.preventDefault(); }); // a long press is the rewind's, not the menu's
stage.addEventListener('pointermove', ev => {
  if (!drag || ev.pointerId !== drag.id) return;
  const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
  if (!drag.mode && Math.hypot(dx, dy) > 8) {
    clearTimeout(drag.holdT);
    drag.mode = Math.abs(dx) > Math.abs(dy) ? (AT.drag ? 'time' : 'h') : 'v';
    if (drag.mode === 'h') stage.setPointerCapture(ev.pointerId);
    if (drag.mode === 'v') AT.drag = null;
  }
  if (drag.mode === 'time') rwMove(ev, stage, 0);
  if (drag.mode === 'h') disp.style.transform = `translateX(${dx * .35}px) scale(${1 - Math.min(.25, Math.abs(dx) / 900)})`;
});
function endDrag(ev) {
  if (!drag || ev.pointerId !== drag.id) return;
  clearTimeout(drag.holdT);
  if (rwEnd(ev)) { drag = null; return; }
  if (drag.held) { restArc(400); drag = null; return; }
  const dx = ev.clientX - drag.x;
  if (drag.mode === 'h') { disp.style.transform = ''; if (Math.abs(dx) > 50) go(state.index + (dx < 0 ? 1 : -1)); }
  if (!drag.mode && ev.type === 'pointerup') openTimeline();
  drag = null;
}
stage.addEventListener('pointerup', endDrag); stage.addEventListener('pointercancel', endDrag);
stage.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openTimeline(); } });
function openTimeline() {
  const it = state.items[state.index];
  const b = dispInner();
  TL.from = { rect: b.rect, img: b.img, id: it.id && !it.about ? it.id : todayId() };
  go2('#day-' + TL.from.id);
}
let wheelT = 0;
addEventListener('wheel', ev => {
  if (Math.abs(ev.deltaX) > Math.abs(ev.deltaY) * 1.5 && Math.abs(ev.deltaX) > 18 && performance.now() - wheelT > 450) {
    wheelT = performance.now(); go(state.index + (ev.deltaX > 0 ? 1 : -1));
  }
}, { passive: true });
addEventListener('keydown', ev => {
  if (ev.target.closest('input')) return;
  if (ev.key === '/') { ev.preventDefault(); openDock(); return; }
  if (ev.key === 'ArrowRight') go(state.index + 1);
  if (ev.key === 'ArrowLeft') go(state.index - 1);
});
// Today (and the name): back to today, from anywhere; rewound, back to now
function goToday() {
  if (AT.min != null && canRewind()) backToNow();
  else if (!tl.hidden) leaveToToday();
  else { if (openOverlay() || state.pastDate) closeOverlays(); scrollTo({ top: 0, behavior: still() ? 'auto' : 'smooth' }); }
}
for (const b of ['todayBtn', 'brand', 'homeBtn']) $(b).addEventListener('click', goToday);
$('tlBtn').addEventListener('click', () => { if (AT.min != null && canRewind()) backToNow(); else if (tl.hidden) openTimeline(); });
$('backBtn').addEventListener('click', () => { if (tl.hidden) backToList(); else leaveToToday(); });


/* ================= rewind: drag the building, or the time in the top line, back through today (README 2.5.3 "倒轉今天") =================
   Today's home page only, from 00:00 to now: what has not happened yet cannot be seen. Everything that follows the sun
   (the sky, the page, the building's light and shadow) is worked out from the minute shown (minuteMs), so the
   rewind only moves that minute; the real time (state.minute) stays as it is.
   - Under the building, the day's arc: 00:00 to 24:00 with a needle at the minute shown (paintArc).
   - The building is a sundial: its shadow follows the sun while the time moves, redrawn as often as a bake allows
     (swing); the colours change every frame.
   - Slow fingers move a minute at a time, fast ones up to GAIN_MAX minutes a pixel. Dawn, sunrise, sunset and dusk are
     detents: the time stops there until the finger pulls on PULL px. Let go while moving and it glides on, slows down,
     and a detent nearby catches it.
   - A first-time visitor sees it once (tease): the time rolls back a little and returns. */
const SUN_MARKS = [['dawn', -4, 1], ['sunrise', 0, 1], ['sunset', 0, -1], ['dusk', -4, -1]];
const SNAP = 8;          // minutes either side of a mark that catch the time
const PULL = 10;         // px a finger pulls past a detent to leave it
const GAIN_MAX = 8;      // minutes a pixel for the fastest drag (the slowest: 1)
const FLING_MAX = .9;    // minutes a millisecond, the fastest glide after letting go
const IDLE_BACK = 60e3;  // left alone this long, the time rolls back to now
const whenCard = $('whenCard');
const canRewind = () => tl.hidden && reader.hidden && !state.pastDate && !!$('clockRoll');
// a slider (focusable, the sideways cursor) on today's home page only
function syncCardRole() {
  const on = canRewind(); whenCard.tabIndex = on ? 0 : -1;
  if (on) { whenCard.setAttribute('role', 'slider'); whenCard.setAttribute('aria-label', 'Time of day. Drag sideways, or use the arrow keys, to see earlier today'); syncSlider(); }
  else for (const a of [...whenCard.getAttributeNames()]) if (a === 'role' || a.startsWith('aria-')) whenCard.removeAttribute(a);
  stage.setAttribute('aria-label', on ? "Today's building. Drag sideways to see it earlier today. Tap to open the timeline."
    : 'The building. Swipe left or right for other years. Tap to open the timeline.');
}
const shownMin = () => AT.min == null ? state.minute : AT.min;
const hm = m => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`;
// today's sun, worked out once a day: its height each minute, and the marks (minute, name)
function sunDay() {
  if (AT.marks && AT.marks.day === state.day) return AT.marks;
  const t0 = state.day - CITY.tz * 3600e3, alt = [];
  for (let m = 0; m <= 1440; m++) alt.push(siteSky.sunAt(t0 + m * 60e3).alt);
  const list = [];
  for (let m = 1; m <= 1440; m++) for (const [name, at, dir] of SUN_MARKS) if (dir > 0 ? alt[m - 1] < at && alt[m] >= at : alt[m - 1] >= at && alt[m] < at) list.push({ m, name });
  return (AT.marks = { day: state.day, alt, list, top: Math.max(...alt) });
}
const markNear = (m, r) => sunDay().list.find(k => Math.abs(k.m - m) <= r && k.m <= state.minute) || null;
const cardSub = () => AT.min == null || !AT.mark ? todayWd() : `${todayWd()} · ${AT.mark}`;
function syncSlider() {
  if (!canRewind()) return;
  whenCard.setAttribute('aria-valuemin', 0);
  whenCard.setAttribute('aria-valuemax', state.minute);
  whenCard.setAttribute('aria-valuenow', shownMin());
  whenCard.setAttribute('aria-valuetext', AT.min == null ? `${hm(state.minute)}, now` : `${hm(AT.min)}${AT.mark ? ', ' + AT.mark : ''}`);
}

/* the day's arc, under the building: today from 00:00 on the left to 24:00 on the right, a mark every two hours, noon in
   the middle, and the needle at the minute shown. The hours still to come are faint.
   - Drag along it, or tap it: the place is the time (the whole day in one stroke; the building's drag is the fine one).
   - Under it, until the first rewind, the words that say so; while the time moves or is not now, the day's four moments
     (dawn, sunrise, sunset, dusk): a tap goes there. Those still to come are off. */
const ARC = { W: 440, H: 62, x: 10, rise: 38, y: 50 }; // the drawing's size; where the arc begins, how far its ends rise over its middle, and the middle's height
ARC.R = ((ARC.W / 2 - ARC.x) ** 2 + ARC.rise ** 2) / (2 * ARC.rise); ARC.half = Math.asin((ARC.W / 2 - ARC.x) / ARC.R);
// the point `up` px inside the arc at t (0: midnight, 1: midnight again), and back: t for a place across it
const arcAt = (t, up = 0) => { const a = (t * 2 - 1) * ARC.half, r = ARC.R - up; return `${(ARC.W / 2 + r * Math.sin(a)).toFixed(2)} ${(ARC.y - ARC.R + r * Math.cos(a)).toFixed(2)}`; };
const arcT = x => (Math.asin(cl((x - ARC.W / 2) / ARC.R, -1, 1)) / ARC.half + 1) / 2;
const arcPath = (a, b) => `M${arcAt(a)}A${ARC.R} ${ARC.R} 0 0 0 ${arcAt(b)}`;
const arc = $('arc');
arc.innerHTML = `<div class="arc-track"><svg viewBox="0 0 ${ARC.W} ${ARC.H}" aria-hidden="true"><g class="been"><path/><path class="ticks"/></g><g class="later"><path/><path class="ticks"/></g><path class="hand"/><circle class="head" r="4"/></svg></div>
  <div class="arc-words"><span class="arc-hint" aria-hidden="true">← Drag to rewind light →</span><div class="arc-marks"></div></div>`;
const arcTrack = arc.firstChild, arcMarks = arc.querySelector('.arc-marks');
const [beenLine, beenTicks, laterLine, laterTicks, hand] = arc.querySelectorAll('path'), handHead = arc.querySelector('.head');
function paintArc() {
  const now = state.minute / 1440, at = shownMin() / 1440, S = sunDay();
  beenLine.setAttribute('d', arcPath(0, now)); laterLine.setAttribute('d', arcPath(now, 1));
  const ticks = [[], []];
  for (let k = 0; k <= 12; k++) ticks[k / 12 > now ? 1 : 0].push(`M${arcAt(k / 12, k === 6 ? 0 : 4)}L${arcAt(k / 12, k === 6 ? 15 : 10)}`);
  beenTicks.setAttribute('d', ticks[0].join('')); laterTicks.setAttribute('d', ticks[1].join(''));
  hand.setAttribute('d', `M${arcAt(at, -6)}L${arcAt(at, 14)}`);
  const [cx, cy] = arcAt(at, 14).split(' '); handHead.setAttribute('cx', cx); handHead.setAttribute('cy', cy);
  // the day's moments under the arc, in the order they come (made once a day); the ones still to come are off
  if (arc._day !== state.day) {
    arc._day = state.day;
    arcMarks.innerHTML = S.list.map(k => `<button type="button" class="arc-m" data-m="${k.m}" title="${hm(k.m)}" aria-label="${k.name}, ${hm(k.m)}">${k.name}</button>`).join('');
  }
  for (const b of arcMarks.children) { b.disabled = +b.dataset.m > state.minute; b.classList.toggle('at', +b.dataset.m === AT.min); }
  arc.classList.toggle('away', AT.min != null);
}
let arcRest = 0;
// while the time moves, the colours keep up with it (body.rewinding: day.css), instead of their slow 1.2s change
function wakeArc() { clearTimeout(arcRest); paintArc(); arc.classList.add('on'); document.body.classList.add('rewinding'); }
// a moment after the time comes to rest the moments go again (they stay while the page is not at now: .away)
function restArc(ms = 1600) {
  clearTimeout(arcRest);
  arcRest = setTimeout(() => {
    if (scrub || arc.matches(':hover')) return restArc(900); // still in hand
    arc.classList.remove('on'); document.body.classList.remove('rewinding');
  }, ms);
}
// on the arc: the place is the time. A tap or a drag goes there, and a moment close by catches it
let scrub = null;
function scrubTo(ev) {
  const r = arcTrack.getBoundingClientRect(), m = cl(arcT((ev.clientX - r.left) / r.width * ARC.W) * 1440, 0, state.minute);
  const k = markNear(m, 1440 / r.width * 3);
  queueAt(k ? k.m : m);
}
arcTrack.addEventListener('pointerdown', ev => {
  if (!canRewind() || ev.button > 0) return;
  ev.preventDefault(); AT.user = true; AT.teasing = false; clearTimeout(AT.teaseT); stopMotion();
  scrub = { id: ev.pointerId };
  arcTrack.setPointerCapture(ev.pointerId); wakeArc(); scrubTo(ev);
});
arcTrack.addEventListener('pointermove', ev => { if (scrub && ev.pointerId === scrub.id) scrubTo(ev); });
function scrubEnd(ev) { if (scrub && ev.pointerId === scrub.id) { scrub = null; settle(); } }
arcTrack.addEventListener('pointerup', scrubEnd); arcTrack.addEventListener('pointercancel', scrubEnd);
arcMarks.addEventListener('click', ev => {
  const b = ev.target.closest('.arc-m');
  if (!b || b.disabled || !canRewind()) return;
  AT.user = true; AT.teasing = false; clearTimeout(AT.teaseT);
  const from = shownMin(), to = +b.dataset.m;
  wakeArc(); glide(from, to, cl(Math.abs(from - to) * 1.2, 300, 800));
});

/* the minute shown */
function showAt(min) {
  min = Math.round(cl(min, 0, state.minute));
  const next = min >= state.minute ? null : min, prev = shownMin();
  if (next === AT.min) return;
  AT.min = next;
  // kept for this tab (sky.js keepAt): coming back from the timeline, a work or a note finds the sky at this minute
  if (next == null) siteSky.keepAt(null); else if (!AT.teasing) siteSky.keepAt(minuteMs());
  const mark = next == null ? null : (sunDay().list.find(k => k.m === next) || {}).name || null;
  if (mark && mark !== AT.mark && navigator.vibrate) try { navigator.vibrate(8); } catch (e) {}
  AT.mark = mark;
  siteSky.rollClock($('clockRoll'), next == null ? Date.now() : minuteMs(), shownMin() < prev);
  whenCard.classList.toggle('is-rewound', next != null);
  if (next != null && !AT.teasing) { arc.classList.remove('hint'); try { localStorage.setItem('rewound', '1'); } catch (e) {} }
  setView('Today');
  dialTo(todayISO(), cardSub(), true);
  syncSlider();
  // the colours at once (the shadow as it is: LIGHT keeps its sx, sy); the shadow as soon as it can be drawn
  LIGHT = Object.assign(lightFor(minuteMs()), { sx: LIGHT.sx, sy: LIGHT.sy });
  siteSky.paintSky(LIGHT); placePlate(); paintArc();
  swing();
  clearTimeout(AT.idle);
}
function queueAt(m) { AT.want = m; if (!AT.raf) AT.raf = requestAnimationFrame(() => { AT.raf = 0; showAt(AT.want); }); }
// the sundial: the shadow follows the sun while the time moves. A bake takes some 80ms, so at most one every 180ms
function swing() {
  if (AT.swingT) return;
  AT.swingT = setTimeout(() => {
    AT.swingT = 0;
    if (!canRewind()) return;
    const L = lightFor(minuteMs());
    if (L.sx === LIGHT.sx && L.sy === LIGHT.sy) return;
    LIGHT = L; mount(false); placePlate();
  }, 180);
}
// the time comes to rest: the shadow and the words catch up, the arc rests, and in a minute it rolls back to now
function settle() {
  restArc();
  clearTimeout(AT.bake); AT.bake = setTimeout(() => refreshLight(true), 60);
  clearTimeout(AT.idle);
  if (AT.min != null) AT.idle = setTimeout(backToNow, IDLE_BACK);
}
function stopMotion() { cancelAnimationFrame(AT.anim); AT.anim = 0; clearTimeout(AT.idle); AT.teasing = false; }
// from one minute to another, easing out (Now, a detent catching a glide, the first-visit tease)
function glide(from, to, ms, done) {
  stopMotion();
  if (still()) ms = 0;
  const t0 = performance.now();
  const step = now => {
    const p = ms ? cl((now - t0) / ms, 0, 1) : 1, e = 1 - Math.pow(1 - p, 3);
    showAt(from + (to - from) * e);
    if (p < 1) AT.anim = requestAnimationFrame(step); else { AT.anim = 0; (done || settle)(); }
  };
  AT.anim = requestAnimationFrame(step);
}
// let go while moving: the time glides on and slows; near a mark, the detent catches it
function fling(m, v) {
  stopMotion();
  v = cl(v, -FLING_MAX, FLING_MAX);
  let last = performance.now();
  const step = now => {
    const dt = Math.min(48, now - last); last = now;
    m += v * dt; v *= Math.pow(.93, dt / 16);
    if (m <= 0 || m >= state.minute) { showAt(m); settle(); return; }
    const k = Math.abs(v) < .2 && markNear(m, SNAP * 1.5);
    if (k) { glide(m, k.m, 260); return; }
    showAt(m);
    if (Math.abs(v) < .004) { AT.anim = 0; settle(); return; }
    AT.anim = requestAnimationFrame(step);
  };
  AT.anim = requestAnimationFrame(step);
}
// back to now: the digits roll forward to the time now (Now, or left alone for a minute)
function backToNow() {
  if (AT.min == null) return;
  wakeArc();
  glide(AT.min, state.minute, cl((state.minute - AT.min) * 1.2, 300, 900));
}
// leaving today's home page (the timeline, a past day, a work, a note): the rewind's controls go and the
// time is the real one again, but the sky stays at the minute shown (sky.js keepAt). Back on today's page, resumeAt.
function resetAt() {
  stopMotion(); clearTimeout(AT.bake); clearTimeout(AT.swingT); AT.swingT = 0;
  AT.drag = null;
  clearTimeout(arcRest); arc.classList.remove('on'); document.body.classList.remove('rewinding');
  if (AT.min == null) return;
  whenCard.classList.remove('is-rewound');
  if ($('clockRoll')) siteSky.rollClock($('clockRoll'));
  refreshLight(true); syncSlider();
}
// back on today's home page with the sky still rewound: the top line shows that minute again, Now brings it back, and
// left alone it rolls back to now (IDLE_BACK)
function resumeAt() {
  if (AT.min == null || !canRewind()) return;
  if (!whenCard.classList.contains('is-rewound')) {
    whenCard.classList.add('is-rewound');
    if ($('clockRoll')) siteSky.rollClock($('clockRoll'), minuteMs(), true);
    setView('Today'); headerNow(); syncSlider();
  }
  paintArc();
  clearTimeout(AT.idle); AT.idle = setTimeout(backToNow, IDLE_BACK);
}

/* by hand: drag (mouse, finger, pen), a sideways swipe on a trackpad, the keyboard */
syncCardRole();
try { if (!localStorage.getItem('rewound')) arc.classList.add('hint'); } catch (e) {}
// The same drag on two surfaces: the building (the big one, where the shadow is: the stage's handlers below hand a
// sideways drag over to these) and the time itself.
function rwStart(ev) {
  AT.user = true; AT.teasing = false; clearTimeout(AT.teaseT);
  if (!canRewind() || ev.button > 0) { AT.drag = null; return; }
  AT.drag = { x: ev.clientX, y: ev.clientY, last: ev.clientX, t: ev.timeStamp, id: ev.pointerId, m: shownMin(), v: 0, moved: false, hold: null, pull: 0, left: null, glidingFrom: !!AT.anim };
  if (AT.anim) { stopMotion(); AT.drag.m = shownMin(); } // a touch stops a glide where it is
}
function rwMove(ev, el, slop) {
  const d = AT.drag;
  if (!d || ev.pointerId !== d.id) return;
  let dx = ev.clientX - d.last;
  const dt = Math.max(1, ev.timeStamp - d.t);
  if (!d.moved) {
    if (Math.abs(ev.clientX - d.x) < slop) return;
    d.moved = true; el.setPointerCapture(ev.pointerId); wakeArc();
    dx = ev.clientX - d.x;
  }
  d.last = ev.clientX; d.t = ev.timeStamp;
  const speed = Math.abs(dx) / dt, gain = 1 + (GAIN_MAX - 1) * cl((speed - .15) / 1.1, 0, 1);
  if (d.hold != null) { // held by a detent until pulled on far enough
    d.pull += dx;
    if (Math.abs(d.pull) < PULL) return;
    d.left = d.hold; d.m = d.hold + Math.sign(d.pull); d.hold = null; d.pull = 0;
  } else d.m = cl(d.m + dx * gain, 0, state.minute);
  d.v = d.v * .6 + (dx * gain / dt) * .4;
  const k = markNear(d.m, SNAP);
  if (!k) d.left = null;
  else if (k.m !== d.left && speed < 1) { d.hold = k.m; d.m = k.m; d.pull = 0; d.v = 0; }
  queueAt(d.m);
}
// true when the touch was the rewind's (a drag, or a tap that caught a glide): then it is not a tap on the building
function rwEnd(ev) {
  const d = AT.drag;
  if (!d || ev.pointerId !== d.id) return false;
  AT.drag = null;
  if (!d.moved) { if (d.glidingFrom) settle(); return d.glidingFrom; }
  // still moving when the finger lifts (and not resting on a detent): it glides on
  if (ev.type === 'pointerup' && d.hold == null && ev.timeStamp - d.t < 60 && Math.abs(d.v) > .05 && !still()) fling(d.m, d.v);
  else settle();
  return true;
}
whenCard.addEventListener('pointerdown', rwStart);
whenCard.addEventListener('pointermove', ev => rwMove(ev, whenCard, 4));
whenCard.addEventListener('pointerup', rwEnd); whenCard.addEventListener('pointercancel', rwEnd);
// a trackpad's sideways swipe (fingers to the left: earlier, like dragging); the page's own swipe between years stays off it
function rwWheel(ev) {
  if (!canRewind() || Math.abs(ev.deltaX) <= Math.abs(ev.deltaY)) return;
  ev.preventDefault(); ev.stopPropagation();
  stopMotion(); wakeArc();
  AT.wm = cl((AT.wm == null ? shownMin() : AT.wm) - ev.deltaX * .6, 0, state.minute);
  const k = markNear(AT.wm, 3);
  queueAt(k ? k.m : AT.wm);
  clearTimeout(AT.wheelT); AT.wheelT = setTimeout(() => { AT.wm = null; settle(); }, 260);
}
for (const el of [whenCard, stage]) el.addEventListener('wheel', rwWheel, { passive: false });
// keyboard: ← → a quarter of an hour (with Shift an hour), Home midnight, End now
whenCard.addEventListener('keydown', ev => {
  if (!canRewind()) return;
  const step = ev.shiftKey ? 60 : 15, cur = shownMin();
  const m = ev.key === 'ArrowLeft' ? Math.ceil(cur / step) * step - step : ev.key === 'ArrowRight' ? Math.floor(cur / step) * step + step
    : ev.key === 'Home' ? 0 : ev.key === 'End' ? state.minute : null;
  if (m == null) return;
  ev.preventDefault(); ev.stopPropagation(); AT.user = true;
  stopMotion(); wakeArc(); showAt(m);
  clearTimeout(AT.keyT); AT.keyT = setTimeout(settle, 900);
});
// first visit: once, a little after the page settles, the time rolls back 40 minutes and returns, so it reads as something
// that moves. Not if the visitor has already done anything, or asks for less motion, or the browser keeps no memory
// (then it would play on every visit).
for (const t of ['scroll', 'keydown', 'pointerdown']) addEventListener(t, () => { AT.user = true; }, { once: true, passive: true });
setTimeout(() => {
  if (AT.user || still() || !canRewind() || AT.min != null || document.hidden) return;
  try { if (localStorage.getItem('rewound') || localStorage.getItem('teased')) return; localStorage.setItem('teased', '1'); } catch (e) { return; }
  const from = state.minute;
  wakeArc();
  glide(from, Math.max(0, from - 40), 700, () => { AT.teasing = true; AT.teaseT = setTimeout(() => {
    if (!AT.teasing || AT.min == null || AT.drag) return; // the visitor took over
    glide(AT.min, state.minute, 600, () => { AT.teasing = false; settle(); }); AT.teasing = true;
  }, 500); });
  AT.teasing = true;
}, 2400);
paintArc(); syncSlider(); resumeAt(); // a rewind kept from earlier in this tab

/* light: follows the sun over the city at the real time */
function minuteMs() { return state.day - CITY.tz * 3600e3 + (AT.min == null ? state.minute : AT.min) * 60e3; }
function refreshLight(rebake) {
  const L = lightFor(minuteMs()), shadowChanged = L.sx !== LIGHT.sx || L.sy !== LIGHT.sy;
  LIGHT = L; siteSky.paintSky(L);
  if (!mainWorld) return;
  frames.clear();
  if (rebake && shadowChanged) mount(false);
  else { drawWorld(mainWorld, clockT()); blit(mainWorld.view); renderText(); placePlate(); } // the platform takes the new ink
}

/* /notes/ and /works/ send readers here with ?view=notes or ?view=works: open the terminal on that list */
function openView() {
  const v = new URLSearchParams(location.search).get('view');
  if (v !== 'notes' && v !== 'works') return;
  try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {}
  setTimeout(() => { run(v === 'notes' ? 'ls notes' : 'ls works', true); }, 300);
}

/* the seconds in the top line, on the second */
function secondTick() {
  const r = $('clockRoll');
  if (r && !document.hidden && (AT.min == null || !canRewind())) siteSky.rollClock(r); // rewound: today's card holds the minute shown
  setTimeout(secondTick, 1000 - Date.now() % 1000 + 15);
}
secondTick();

/* loop */
var t0 = performance.now();
const clockT = () => (performance.now() - t0) / 1000;
let lastFrame = 0;
function frame(now) {
  if (mainWorld && !document.hidden && !openOverlay() && now - lastFrame > 33 && scrollY < innerHeight * 1.2) { lastFrame = now; drawWorld(mainWorld, clockT()); blit(mainWorld.view); }
  requestAnimationFrame(frame);
}
setInterval(() => {
  const r = taipeiParts(Date.now()), day = dayMs(r.y, r.m, r.d);
  state.minute = r.h * 60 + r.min;
  if (day !== state.day && tl.hidden && !state.pastDate) { state.day = day; AT.min = null; AT.marks = null; siteSky.keepAt(null); refreshLight(true); renderDay(); setView('Today'); } else { refreshLight(true); refreshToday(); }
  syncSlider(); paintArc();
  if (r.min % 10 === 0) loadCheckin(); // a page left open hears of new check-ins
}, 60e3);
// the picture changes size with the window, and with the words when the fonts arrive
new ResizeObserver(() => { if (mainWorld) fitCanvas(mainWorld); }).observe(stage);
function refit() {
  fitWords(); updateMore();
  if (!tl.hidden && TL.cur) { fitTl($('tlc')); renderRuler(); markRuler(); renderRow(); }
}
addEventListener('resize', refit);
if (document.fonts) document.fonts.addEventListener('loadingdone', refit);

refreshLight(false);
renderDay();
loadCheckin();
route();
openView();
requestAnimationFrame(frame);
