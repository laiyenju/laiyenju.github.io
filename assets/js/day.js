/* Homepage: one building a day, the timeline, and the terminal (see README 1 and 2.4).
   Needs assets/js/sky.js, iso-svg.js (how a building is drawn) and scenes.js (the buildings), loaded first. */
'use strict';
/* ================= data =================
   Written into the page by _layouts/home.html from published/ (notes), _data/works.yml,
   _data/days.yml (places) and _data/little.yml (small things, shown for a week). */
const SITE = JSON.parse(document.getElementById('site-data').textContent);
const CITY = siteSky.CITY; // where Yen is: assets/js/sky.js
// a note's slug is its file name without .html: /published/2026-10-29-markdown-styles.html → #note-2026-10-29-markdown-styles
const NOTES = (SITE.notes || []).map(n => ({ ...n, slug: decodeURIComponent(n.url.split('/').pop()).replace(/\.html?$/, '') }));
const WORKS = (SITE.works || []).map(w => ({ slug: w.slug, year: String(w.year || ''), title: w.title, sub: w.sub || '', role: w.role || '',
  problem: w.problem || '', did: w.did || '', result: w.result || '', url: w.url || '', urlLabel: w.url_label || '', notes: w.marginalia || [], panel: w.panel || null, wip: !!w.wip }));
// this page's address without the work it may have been opened on (works/<slug>.html), and a work's own address
const HOME_URL = location.pathname.replace(/(works\/[^/]+\/)?(index\.html)?$/, ''), workUrl = slug => HOME_URL + 'works/' + slug + '/';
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
/* Each fact is said once, in one place: when (the accent line above the title, or over the needle in the timeline),
   what (the title), where (the line under it, a Google Maps link) and what happened (the sentence). */
function placeFor(m) {
  return `<a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(m.map || m.name + ', ' + m.place)}" target="_blank" rel="noopener">${escHtml(m.place)} ↗</a>`;
}
// a place's name for labels, and as a title: the Chinese name smaller beside it, or whole on its own line
const namesOf = m => m.zh && !m.noZh ? { name: `${m.name}, ${m.zh}`, title: `${escHtml(m.name)}<span class="zh" lang="zh-Hant">${escHtml(m.zh)}</span>` } : { name: m.name, title: escHtml(m.name) };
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
const state = { day: REAL_DAY, minute: REAL.h * 60 + REAL.min, followNow: true, items: [], index: 0 };
// the rewind (drag the building, or the time in the top line): min is the minute shown when it is not now (null = now). state.minute stays the real time.
const AT = { min: null, mark: null, drag: null, marks: null, anim: 0, raf: 0, want: 0, idle: 0, wm: null, wheelT: 0, keyT: 0, teaseT: 0, user: false, teasing: false };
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
// the building on the page: disp is its box in the stage, building = { D: its drawing (scenes.js drawingOf), el: the SVG }
const disp = document.createElement('div');
disp.className = 'bld';
stage.append(disp);
let building = null;
// as large as the stage allows, with the ground it stands on; wide ones (a park, a street) take under half of a wide
// screen, so there is sky over them. Its shadow and its light spill past the box
function fitBuilding() {
  if (!building) return;
  const { D } = building, f = Math.max(.4, Math.min(stage.clientWidth * (small() ? .94 : .46) / D.w, stage.clientHeight * .97 / D.h, 2.4));
  disp.style.width = Math.round(D.w * f) + 'px'; disp.style.height = Math.round(D.h * f) + 'px';
  placeSky();
}
// what moves in it stops while something lies over the page (updateMore)
let resting = false;
function restBuilding(on) { if (building && on !== resting) { resting = on; Iso.rest(building.el, on); } }
/* The horizon: one straight line across the page, just behind the building's own ground (iso-svg.js draw: horizon).
   The sky ends there and the page begins (day.css .sky, .ground); the shadow is cut there too. The stars fill the sky in
   whole pixels, the same every night. */
const skyEl = $('sky'), starsEl = $('stars');
let HORIZON = 0;
function placeSky() {
  if (!building) return;
  const { D } = building, f = parseFloat(disp.style.width) / D.w, W = skyEl.clientWidth;
  const y = Math.round(stage.offsetTop + disp.offsetTop + D.horizon * f);
  if (y <= 0 || !W) return;
  HORIZON = y;
  document.documentElement.style.setProperty('--horizon', y + 'px');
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
    // a specimen, as in the timeline: daylight colours at any hour
    const c = Iso.make(drawingOf(it.scene, it.opts)); c.classList.add('is-print');
    const s = document.createElement('span'); s.textContent = it.label;
    b.append(c, s);
    b.addEventListener('click', () => go(k));
    thumbsEl.append(b);
  });
}
function mount(animated) {
  const it = state.items[state.index];
  const show = () => {
    const D = drawingOf(it.scene, it.opts);
    if (building && building.D === D) { fitBuilding(); return; } // the same one: whoever walks there walks on
    building = { D, el: Iso.make(D, [LIGHT.sx, LIGHT.sy]) }; resting = false;
    disp.replaceChildren(building.el); fitBuilding(); Iso.play(building.el);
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
  state.index = next;
  [...thumbsEl.children].forEach((b, j) => b.setAttribute('aria-current', String(j === next)));
  renderText();
  mount(true);
}
/* the homepage, but on a past day: only reached from the timeline (#past-YYYY-MM-DD).
   Same page as today, only the main building is swapped; the badge says which day it is,
   the top button says Past → Today and goes back, tapping the building opens the timeline there. */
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
/* The top line. Right: one button, with the view you are in; pointed at, it says where it leads (day.css .view). Today →
   Timeline; Timeline → Today; a past day: Past → Today. Rewound, it says Now and brings the time back. On a work or a
   note there is only Home.
   Left: the name, or the way back: from the timeline to Home, from a work or a note to its list. */
function setView(view) {
  const inTl = view === 'Timeline', read = view === 'Work' || view === 'Notes', today = view === 'Today' && !state.pastDate, now = today && AT.min != null;
  const v = $('viewBtn');
  $('brand').hidden = read || inTl; $('backBtn').hidden = !(read || inTl);
  $('backText').textContent = inTl ? 'Home' : view;
  $('backBtn').setAttribute('aria-label', inTl ? 'Home' : view === 'Work' ? 'Back to all work' : 'Back to all notes');
  v.hidden = read; $('homeBtn').hidden = !read;
  v.classList.toggle('is-today', today && !now); v.classList.toggle('is-now', now);
  $('viewAt').textContent = now ? 'Now' : today ? 'Today' : inTl ? 'Timeline' : 'Past';
  $('viewTo').textContent = today ? 'Timeline' : 'Today';
  v.setAttribute('aria-label', now ? 'Back to now' : today ? 'Switch to Timeline' : 'Back to Today');
  // the title and the address that a phone's share sheet reads (it takes the canonical link, not the address bar)
  const p = read && pageOf(READ.kind, READ.slug), canon = document.querySelector('link[rel="canonical"]');
  document.title = p ? p.title + ' · Yen Lai' : SITE.title;
  if (canon) canon.href = new URL(p ? p.url : HOME_URL, canon.href).href;
}
function exitPast() {
  if (!state.pastDate) return;
  state.pastDate = null;
  document.body.classList.remove('is-past');
  setView('Today');
  renderDay();
}
function renderDay() { buildItems(); renderText(); renderThumbs(); fitWords(); mount(false); }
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
// works that are not ready to read (works.yml wip) are only named: their rows do not open, and one line leads to GitHub
const WIP = 'Under construction. More on <a href="https://github.com/laiyenju" target="_blank" rel="noopener">GitHub ↗</a>';
const workRow = w => { const words = `<span class="d">${w.year}</span><span class="t">${esc(w.title)}</span><span class="r">${esc(w.sub)}</span>`;
  return w.wip ? `<div class="wip" lang="en">${words}</div>` : `<a href="${workUrl(w.slug)}" data-run="open works/${w.slug}" lang="en">${words}</a>`; };
const COMMANDS = {
  'whoami': () => line(BIO.replace(/^Yen /, 'Yen Lai, product manager, ')) + `<div class="out-line mono"><a href="https://github.com/laiyenju" target="_blank" rel="noopener">github</a> · <a href="https://www.linkedin.com/in/laiyenju/" target="_blank" rel="noopener">linkedin</a> · <a href="https://x.com/theYenLai" target="_blank" rel="noopener">x</a></div>`,
  'ls notes': () => NOTES.length ? lsRows(NOTES) : line('No notes yet.'),
  'ls works': () => WORKS.length ? (WORKS.some(w => w.wip) ? `<div class="out-line">${WIP}</div>` : '') + `<div class="ls">${WORKS.map(workRow).join('')}</div>` : line('Nothing here yet.'),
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
  COMMANDS['cat works/' + w.slug] = () => `<div class="out-line"><b>${esc(w.title)}</b> <span class="soft">· ${esc(w.sub)}</span></div>` + (w.wip ? `<div class="out-line">${WIP}</div>` : `<dl class="case">
    <dt>year</dt><dd>${w.year}</dd><dt>role</dt><dd>${esc(w.role)}</dd><dt>problem</dt><dd>${esc(w.problem)}</dd>
    <dt>what Yen did</dt><dd>${esc(w.did)}</dd><dt>result</dt><dd>${esc(w.result)}</dd></dl>` + (w.url ? `<div class="out-line mono"><a href="${w.url}" target="_blank" rel="noopener">${w.urlLabel || 'open the portfolio'}</a></div>` : ''));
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
  // a row is also a link: opened in a new tab (⌘-click, middle click) or copied, it is the note's or the work's own page
  if (!b || (b.matches('a') && (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button !== 0))) return;
  ev.preventDefault();
  const go = () => run(b.dataset.run, true);
  if (b.closest('.ls') && !still()) { lightRow(b); setTimeout(() => { go(); b.classList.remove('lit'); }, PICK); } else go();
});
/* The command dock, one row on every view but the timeline (day.css body.tl-in): the commands as buttons, and the / key.
   The key, or a tap anywhere else in the row, turns it into a line to type on (.typing); Esc, or leaving it, turns it back. run() brings the output into view. */
$('cmdForm').addEventListener('submit', ev => {
  ev.preventDefault(); const v = $('cmd').value; $('cmd').value = '';
  if (matchMedia('(pointer: coarse)').matches) $('cmd').blur(); // the phone's keyboard would cover the output
  run(v, false);
});
const dock = $('dock');
function openDock() { dock.classList.add('typing'); $('cmd').focus({ preventScroll: true }); }
$('cmd').addEventListener('focus', () => { dock.classList.add('typing'); $('dockKey').setAttribute('aria-label', 'Close the command line'); });
$('cmd').addEventListener('blur', () => { dock.classList.remove('typing'); $('dockKey').setAttribute('aria-label', 'Type a command'); $('cmd').value = ''; });
// one tap, one action: pressing anywhere in the row leaves the focus where it is, and the click opens the line (or, on the
// key while typing, closes it)
const ownTap = ev => ev.target.closest('.cmdbar button, input');
dock.addEventListener('mousedown', ev => { if (!ownTap(ev)) ev.preventDefault(); });
dock.addEventListener('click', ev => {
  if (ownTap(ev)) return;
  if (!dock.classList.contains('typing')) openDock(); else if (ev.target.closest('.key')) $('cmd').blur();
});
CHIPS.forEach(([label, c]) => {
  const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.dataset.cmd = c;
  b.addEventListener('click', () => run(c, true));
  $('cmdbar').append(b);
});
// the terminal empty, as on a fresh page: what the home page looks like whenever it is come back to from another view
// (the timeline, a work, a past day). Only going back to a list (← Work, works/, or back from a note) keeps it.
// Closed, the first screen has nothing below it to scroll to. The first command opens it.
function clearTerm() { logEl.innerHTML = ''; $('cmd').value = ''; $('cmd').blur(); const t = document.querySelector('.term'); t.style.paddingBottom = ''; t.classList.remove('on'); dock.classList.remove('has-log'); updateMore(); }
function openTerm() { document.querySelector('.term').classList.add('on'); dock.classList.add('has-log'); }

/* overlays: one work, the timeline (#timeline), one day (#day-YYYY-MM-DD).
   The address is always the one to share. What comes after a # never reaches a server, so a link with one has the home
   page's share card. A work and a note have a card of their own, and so an address of their own: /works/<slug>/ (this page
   with the work open, works/<slug>.html) and /published/<file>.html (the note's own page), README 3.2. In here they are
   still called #work-<slug> and #note-<slug>, and an old link with that opens them and gets the new address. */
const PAGES = [...WORKS.map(w => ({ hash: '#work-' + w.slug, url: workUrl(w.slug), title: w.title })),
  ...NOTES.map(n => ({ hash: '#note-' + n.slug, url: n.url, title: n.title }))];
const pageOf = (kind, slug) => PAGES.find(p => p.hash === (kind === 'works' ? '#work-' : '#note-') + slug);
const reader = $('reader'), tl = $('tl');
const openOverlay = () => (!reader.hidden && reader) || (!tl.hidden && tl) || null;
// what the address shows, as a #… ('' for the home page), and the address of a #…
function shown() { const p = PAGES.find(p => p.url === location.pathname); return p ? p.hash : location.hash; }
function urlOf(hash) { const p = PAGES.find(p => p.hash === hash); return p ? p.url : HOME_URL + hash; }
// opened by an old link: the address becomes the one to share
function ownUrl({ url }) { if (location.pathname !== url) { try { history.replaceState(null, '', url); } catch (e) {} } }
function go2(hash) { if (shown() !== hash) { try { history.pushState(null, '', urlOf(hash)); } catch (e) { location.hash = hash; return; } } route(); }
function showOverlay(el) {
  for (const o of [reader, tl]) o.hidden = o !== el;
  setView(el === tl ? 'Timeline' : READ.kind === 'works' ? 'Work' : 'Notes');
  el.scrollTop = 0; document.body.style.overflow = 'hidden'; updateMore();
}
function closeOverlays(keep) {
  if (!keep) clearTerm();
  reader.hidden = true; tl.hidden = true; endNote(); document.body.style.overflow = ''; setView('Today'); document.body.classList.remove('tl-in');
  if (state.pastDate) exitPast(); else renderText();
  if (shown()) { try { history.pushState(null, '', HOME_URL); } catch (e) { location.hash = ''; } }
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
   comes between the parts, where it stands in the page. With no marginalia the page is one column. A work that is not
   ready (wip) has one line in their place. */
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
  ownUrl(pageOf('works', slug));
  endNote();
  const parts = w.wip ? `<section class="part"><p>${WIP}</p></section>` : PARTS.map(([title, key], k) => `<section class="part"><h2>${two(k + 1)} / ${title}</h2><p>${esc(w[key])}</p>${k === PARTS.length - 1 && w.url ? `<p class="out"><a href="${w.url}" target="_blank" rel="noopener">${esc(w.urlLabel || 'open the portfolio')} ↗</a></p>` : ''}</section>${marginFor(w, k)}`).join('');
  $('readerBody').classList.toggle('has-margin', w.notes.length > 0);
  $('readerBody').innerHTML = `<header class="work-head"><p class="byline">${[w.year, w.role].filter(Boolean).map(esc).join(' · ')}</p><h1>${esc(w.title)}</h1><p class="sub">${esc(w.sub)}</p>${panelOf(w.panel)}</header>${parts}`;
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
  ownUrl(n);
  Object.assign(READ, { kind: 'notes', slug, fromList: !!logEl.querySelector(`.ls [data-run="open notes/${slug}"]`) });
  const f = document.createElement('iframe');
  f.className = 'note-frame'; f.title = n.title;
  f.src = n.url + '?framed'; // a browser leaves a frame empty when its address is the page's own, as it now is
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
// the timeline's address: on today plain #timeline, on another day that day's
const tlHash = id => id === todayId() ? '#timeline' : '#day-' + id;
function timelineEntries() {
  const today = state.items[state.items.length - 1], here = todayPlace();
  // every place in days.yml up to today, newest first; today's building (the last of today's places) is the today entry,
  // and today's earlier places stand before it like any other day's
  const kept = MEMORIES.filter(m => m.date <= todayISO() && checkMemory(m) && m !== here).sort(byDate).reverse();
  const entry = m => ({ date: m.date, id: m.id, m, scene: m.scene, opts: {}, ...namesOf(m) });
  return [Object.assign(here ? entry(here) : { date: todayISO(), id: todayISO(), scene: today.scene, name: today.name }, { today: true, opts: today.opts })]
    .concat(kept.map(entry));
}
// The time in the top line, rolling each second (sky.js rollClock), and today's weekday beside it ("Fri"). The words
// beside it cross-fade when they change: two slots, the new words in the other (.face, day.css). In the timeline the
// top line says no time: the date there is the one over the ruler's needle (turnDate).
function headerNow() {
  syncCardRole();
  if (!$('clockRoll')) { $('date').innerHTML = '<span class="roll" id="clockRoll"></span>'; siteSky.rollClock($('clockRoll')); }
  const c = $('clock'), sub = cardSub();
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
const small = () => innerWidth < 700;

/* ---------- timeline mode ----------
   Days go left (oldest) to right (today): a row of line drawings, the chosen one in the middle with its colours laid over
   the lines, and under it a ruler like a caliper's, two tracks under a fixed needle. The upper one has a mark for every
   building kept, evenly spaced; the lower one a line for every year, with a gap where the year changes (years with
   nothing kept are not there).
   One number moves all of it: TL.pos, the place under the needle, in days along the list (3.5 is half way from the
   fourth to the fifth). A finger, a glide or a key only changes TL.pos; paintTl draws whatever it says. */
const TL = { list: [], idx: -1, to: 0, pos: 0, v: 0, raf: 0, paint: 0, pause: 0, grab: null, quiet: 0,
  years: [], gaps: [], nbs: [], w: [], X: [], ink: null, inked: -1, step: 80, vw: 0 };
function tlEntries() { return timelineEntries().slice().reverse(); }
const YEAR_GAP = 10;                    // px between two years' lines
const FLING = { ms: 200, days: 5 };     // let go while moving: it glides on for this much of its speed, this many days at most
const SPRING = { w: .02, z: .76 };      // the last half day: a quick spring onto the mark, past it by 2.5% at most
const DETENT = { px: 14, ms: 50 };      // the gap between two years holds: a finger this far either side of it, a glide this long
const NEAR = 8;                         // how many days either side are drawn, ready to slide in

/* the ruler */
function renderRuler() {
  const list = TL.list, end = list.length - 1, t = $('rulerTrack'), step = TL.step = small() ? 60 : 80, past = 30; // days of ruler past both ends
  TL.vw = t.clientWidth;
  t.style.setProperty('--step', step + 'px'); t.style.setProperty('--mid', Math.round(TL.vw / 2) + 'px');
  TL.years = [];
  list.forEach((x, k) => {
    const y = x.date.slice(0, 4), was = TL.years[TL.years.length - 1];
    if (was && was.y === y) was.to = k; else TL.years.push({ y, from: k, to: k });
  });
  TL.gaps = TL.years.slice(1).map(t => t.from - .5);
  $('tape').innerHTML = `<i class="ticks" style="left:${-past * step}px;width:${(end + 2 * past) * step + 1}px"></i>`
    + list.map((x, k) => `<i class="mark" style="left:${k * step}px"></i>`).join('')
    + TL.years.map((t, i) => {
      t.l = i ? (t.from - .5) * step + YEAR_GAP / 2 : -past * step;
      t.r = i < TL.years.length - 1 ? (t.to + .5) * step - YEAR_GAP / 2 : (end + past) * step;
      return `<span class="yr" style="left:${t.l}px;width:${t.r - t.l}px"><b>${t.y}</b></span>`;
    }).join('');
  $('tape').querySelectorAll('.yr').forEach((el, i) => { TL.years[i].el = el; TL.years[i].b = el.firstChild; el.classList.toggle('on', !!TL.list[TL.idx] && TL.list[TL.idx].date.startsWith(TL.years[i].y)); });
}
// the date over the needle, "2026 · DEC 24": the year, the month and the day each turn to their place. A new year shows
// in the accent for a moment
function turnDate(d, calm, newYear) {
  const el = $('tlDate');
  if (!el.firstChild) {
    const strip = list => `<span class="dg"><span class="strip">${list.map(v => `<span>${v}</span>`).join('')}</span></span>`, n = strip([...'0123456789']);
    el.innerHTML = `<span class="dial"><span class="y">${n.repeat(4)}</span><span>&nbsp;·&nbsp;</span>${strip(MON)}<span>&nbsp;</span>${n}${n}</span>`;
  }
  const at = [...String(d.y)].map(Number).concat(d.m - 1, [...pad(d.d)].map(Number));
  el.querySelectorAll('.strip').forEach((s, k) => { s.style.transition = calm ? 'none' : ''; s.style.transform = `translateY(${-at[k] * 1.35}em)`; });
  if (!newYear || calm) return;
  const y = el.querySelector('.y');
  y.classList.add('new'); clearTimeout(TL.flash); TL.flash = setTimeout(() => y.classList.remove('new'), 350);
}

/* the row: every building at one scale, as large as it allows, side by side. A drawing takes a moment to make (longer on a
   phone), so they are made one at a time while nothing moves, the nearest first (drawNext), and none while it slides */
function tlScale(D) { const st = $('tlStage'); return Math.max(.2, Math.min(st.clientWidth * (small() ? .74 : .8) / D.w, st.clientHeight * .95 / Math.max(D.h, 335), 1.6)); }
const drawingFor = x => drawingOf(x.scene, { notes: NOTES, ...x.opts });
const dayAt = k => TL.nbs[k] || null;
// a day in the row: its line drawing (.tl-b), and its colours over it while it is the chosen one (inkDay)
function makeDay(k) {
  const D = drawingFor(TL.list[k]), f = tlScale(D), nb = document.createElement('div'), b = document.createElement('div'), el = Iso.make(D);
  nb.className = 'tl-nb far' + (k === TL.idx ? ' on' : ''); nb.dataset.k = k; nb._off = true;
  TL.w[k] = Math.round(D.w * f); TL.nbs[k] = nb;
  b.className = 'tl-b'; b.style.width = TL.w[k] + 'px'; b.style.height = Math.round(D.h * f) + 'px';
  el.classList.add('is-linework'); b.append(el); nb.append(b); $('tlRow').append(nb);
  placeDays();
  return nb;
}
// the middle of every building along the row (one not drawn yet takes a usual width)
function placeDays() {
  const gap = small() ? 26 : 64, least = small() ? 0 : 330, half = k => (TL.w[k] || (small() ? TL.vw * .74 : 340)) / 2;
  TL.X = [0];
  for (let k = 1; k < TL.list.length; k++) TL.X[k] = TL.X[k - 1] + Math.max(half(k - 1) + gap + half(k), least);
}
// from a place in days to px along the row, and back
function rowAt(p) { const X = TL.X, k = cl(Math.floor(p), 0, Math.max(0, X.length - 2)); return X[k] + ((X[k + 1] || X[k] + 400) - X[k]) * (p - k); }
function dayOf(px) { const X = TL.X; let k = 0; while (k < X.length - 2 && X[k + 1] <= px) k++; return k + (px - X[k]) / ((X[k + 1] || X[k] + 400) - X[k]); }
// the colours of the chosen day: over its lines, from the ground up in ms (day.css .ink)
function inkDay(ms) {
  if (TL.ink && TL.inked === TL.idx) return;
  const nb = dayAt(TL.idx) || makeDay(TL.idx), ink = document.createElement('div'), el = Iso.make(drawingFor(TL.list[TL.idx]));
  if (TL.ink) TL.ink.remove();
  ink.className = 'ink'; el.classList.add('is-print'); ink.append(el);
  if (ms) { ink.style.setProperty('--ms', ms + 'ms'); ink.classList.add('rise'); ink.addEventListener('animationend', ev => { if (ev.target === ink) ink.classList.remove('rise'); }); }
  nb.firstChild.append(ink); TL.ink = ink; TL.inked = TL.idx;
}
const roomTl = () => `${innerWidth} ${$('tlStage').clientWidth} ${$('tlStage').clientHeight}`;
function renderRow() {
  TL.room = roomTl(); $('tlRow').innerHTML = ''; TL.nbs = []; TL.w = []; TL.ink = null; TL.inked = -1;
  makeDay(TL.idx); inkDay(0); paintTl(); drawSoon();
}
function drawSoon(ms = 120) { if (!TL.next) TL.next = setTimeout(drawNext, ms); }
function drawNext() {
  TL.next = 0;
  if (tl.hidden) return;
  if (TL.raf || TL.grab || performance.now() < TL.quiet) { drawSoon(160); return; }
  for (const k in TL.nbs) if (Math.abs(k - TL.idx) > NEAR + 6) { TL.nbs[k].remove(); delete TL.nbs[k]; }
  let k = -1;
  for (let d = 1; d <= NEAR && k < 0; d++) k = [TL.idx - d, TL.idx + d].find(i => TL.list[i] && !dayAt(i)) ?? -1;
  if (k < 0) return;
  // drawn first and put on the page a moment later, so a finger never waits for both
  const x = TL.list[k];
  if (x._drawn) { makeDay(k); paintTl(); } else { drawingFor(x); x._drawn = true; }
  drawSoon(16);
}

/* the picture at TL.pos */
function paintTl() {
  const end = TL.list.length - 1, p = TL.pos, at = cl(p, 0, end), there = Number.isInteger(p), dpr = devicePixelRatio || 1;
  // the ruler, on whole pixels: its hairlines stay sharp. Each year's number stands under the middle of the part of its
  // line that shows, and goes when that is too short for it
  const px = Math.round(p * TL.step * dpr) / dpr, l = px - TL.vw * .46, r = px + TL.vw * .46;
  $('tape').style.transform = `translate3d(${-px}px, 0, 0)`;
  for (const t of TL.years) {
    const a = Math.max(t.l, l), b = Math.min(t.r, r);
    t.b.style.transform = `translateX(${(cl((a + b) / 2, t.l + 18, t.r - 18) - t.l).toFixed(1)}px) translateX(-50%)`;
    t.b.style.opacity = cl((b - a) / 36, 0, 1).toFixed(2);
  }
  // the row; only those the screen can show are painted
  const mid = rowAt(p);
  TL.nbs.forEach((nb, k) => {
    const x = TL.X[k] - mid, off = Math.abs(x) - TL.w[k] / 2 > TL.vw / 2 + 40;
    if (off !== nb._off) { nb._off = off; nb.classList.toggle('far', off); }
    if (!off) nb.style.transform = `translate3d(${there ? Math.round(x - TL.w[k] / 2) : (x - TL.w[k] / 2).toFixed(2)}px, 0, 0)`;
  });
  // the day under the needle; a little past the middle between two, so a trembling finger does not flicker
  if (Math.abs(p - TL.idx) > .53 && cl(Math.round(p), 0, end) !== TL.idx) turnTo(cl(Math.round(p), 0, end), TL.calm);
  // its colours and its words go as it leaves the needle
  if (TL.ink) TL.ink.style.opacity = (1 - cl(Math.abs(at - TL.inked) / .42, 0, 1)).toFixed(3);
  $('tlCap').style.setProperty('--words', (1 - cl((Math.abs(at - TL.idx) - .2) / .26, 0, 1)).toFixed(3));
}
// city and country: "New York, USA"; a city that is its own country once, and Washington with its D.C.
const countryOf = x => x.m ? x.m.country || 'Japan' : 'Taiwan';
const cityOf = x => x.m ? x.m.place.match(/[^,]+(, D\.C\.)?$/)[0].trim() : siteSky.HOME.name;
// another day under the needle: its words, its date, its year (calm: with no click, all at once)
function turnTo(k, calm) {
  const was = TL.list[TL.idx], x = TL.list[k], d = parseDay(x.date), newYear = !!was && was.date.slice(0, 4) !== x.date.slice(0, 4), t = $('rulerTrack');
  if (dayAt(TL.idx)) dayAt(TL.idx).classList.remove('on');
  if (dayAt(k)) dayAt(k).classList.add('on');
  TL.idx = k;
  $('tlName').innerHTML = x.m ? x.title : x.scene === 'home' ? 'Home' : 'The office';
  const city = cityOf(x), country = countryOf(x);
  $('tlCity').textContent = city === country ? '' : city + ', '; $('tlPlace').textContent = country;
  turnDate(d, calm, newYear);
  for (const y of TL.years) y.el.classList.toggle('on', +y.y === d.y);
  t.setAttribute('aria-valuenow', k + 1);
  t.setAttribute('aria-valuetext', `${x.today ? 'Today, ' : ''}${LONG_MON[d.m - 1]} ${d.d}, ${d.y}${x.m ? ': ' + x.name : ''}`);
  if (!calm) click(newYear);
}

/* what moves it */
// at once (first: as the timeline opens; instant; or less motion asked for), or gliding there
function showTlDay(k, first, instant = false) {
  const to = cl(k, 0, TL.list.length - 1);
  if (!first && !instant && !still()) { glideTl(to); return; }
  stopTl(); TL.pos = to; TL.calm = true; paintTl(); TL.calm = false;
  inkDay(0); paintTl(); restTl();
}
// one day on: from where it is going, so quick keys add up
function stepTl(d) { showTlDay((TL.raf ? TL.to : TL.idx) + d); }
function stopTl() { const on = !!TL.raf; cancelAnimationFrame(TL.raf); TL.raf = 0; TL.v = 0; TL.pause = 0; return on; }
// v: how fast it is going, in days per ms. A long way slows down like a wheel; the last half day is a spring
function glideTl(to, v = TL.v) {
  if (tl.hidden) return;
  if (still()) { showTlDay(to, false, true); return; }
  TL.to = to; TL.v = cl(v, -.008, .008); TL.roll = Math.abs(to - TL.pos) > 1.01; TL.t = performance.now();
  if (!TL.raf) TL.raf = requestAnimationFrame(frameTl);
}
function frameTl(now) {
  if (tl.hidden) { stopTl(); return; }
  let dt = cl(now - TL.t, 0, 34); TL.t = now;
  if (TL.pause) { const held = Math.min(dt, TL.pause); TL.pause -= held; dt -= held; }
  while (dt > 0) {
    const h = Math.min(4, dt), d = TL.to - TL.pos, was = TL.pos;
    dt -= h;
    if (TL.roll && Math.abs(d) < .5) TL.roll = false;
    if (TL.roll) TL.v = d / FLING.ms; else TL.v += (SPRING.w * SPRING.w * d - 2 * SPRING.z * SPRING.w * TL.v) * h;
    TL.pos += TL.v * h;
    // over the gap between two years: it catches for a moment, then drops into the new year
    const gap = TL.gaps.find(g => (was - g) * (TL.pos - g) < 0);
    if (gap) { TL.pos = gap + Math.sign(TL.v) * .04; TL.pause = DETENT.ms; break; }
  }
  const left = Math.abs(TL.to - TL.pos);
  if (left < .002 && Math.abs(TL.v) < 5e-5) { stopTl(); TL.pos = TL.to; paintTl(); restTl(); return; }
  paintTl();
  if (left < .03 && !TL.pause) colourTl(); // as good as there
  TL.raf = requestAnimationFrame(frameTl);
}
// the colours rise in the building it stopped at, faster when one just did
function colourTl() {
  if (TL.ink && TL.inked === TL.idx) return;
  const now = performance.now(); inkDay(now - (TL.last || 0) < 900 ? 480 : 800); TL.last = now;
}
function restTl() {
  colourTl(); drawSoon();
  try { history.replaceState(null, '', tlHash(TL.list[TL.idx].id)); } catch (e) {}
}

/* by hand: the row or the ruler, whichever is under the finger, goes exactly with it, and the other keeps to it */
// the place px further along, on the row or on the ruler
const along = (p, px, row) => cl(row ? dayOf(rowAt(p) + px) : p + px / TL.step, -3, TL.list.length + 2);
// what the hand feels there: past both ends it gives less and less; at the gap between two years it sticks, then lets go
function feel(p, row) {
  const end = TL.list.length - 1;
  if (still()) return cl(p, 0, end);
  if (p < 0 || p > end) { const e = p < 0 ? 0 : end; return e + Math.sign(p - e) * .45 * (1 - 1 / (Math.abs(p - e) * 1.2 + 1)); }
  for (const g of TL.gaps) {
    const z = DETENT.px / (row ? TL.X[g + .5] - TL.X[g - .5] : TL.step), u = (p - g) / z;
    if (Math.abs(u) < 1) return g + z * (u - .92 * Math.sin(Math.PI * u) / Math.PI);
  }
  return p;
}
function moveTl(p) {
  TL.pos = p;
  if (!TL.paint) TL.paint = requestAnimationFrame(() => { TL.paint = 0; if (!tl.hidden) paintTl(); });
  // held still on a day: its colours come without letting go
  clearTimeout(TL.stay); TL.stay = setTimeout(() => { if (TL.grab && !tl.hidden && Math.abs(TL.pos - TL.idx) < .3) { colourTl(); paintTl(); } }, 180);
}
// let go: on to the day it is heading for
const headFor = v => cl(Math.round(cl(TL.pos, 0, TL.list.length - 1) + cl(v * FLING.ms, -FLING.days, FLING.days)), 0, TL.list.length - 1);
function handTl(el, row, tap) {
  el.addEventListener('pointerdown', ev => {
    if (ev.button > 0 || TL.grab) return;
    if (!row) el.setPointerCapture(ev.pointerId);
    TL.grab = { id: ev.pointerId, x0: ev.clientX, y0: ev.clientY, from: TL.idx, v: 0, moved: false, caught: stopTl(), p: TL.pos };
  });
  el.addEventListener('pointermove', ev => {
    const g = TL.grab;
    if (!g || ev.pointerId !== g.id) return;
    if (!g.moved) {
      const dx = Math.abs(ev.clientX - g.x0), dy = Math.abs(ev.clientY - g.y0);
      if (dx < 4 || (row && dx <= dy)) return;
      g.moved = true; g.x = ev.clientX; g.t = ev.timeStamp; el.setPointerCapture(ev.pointerId); $('tlBody').classList.add('drag');
      return;
    }
    const p = along(g.p, g.x - ev.clientX, row), dt = Math.max(1, ev.timeStamp - g.t);
    g.v = g.v * .6 + (p - g.p) / dt * .4;
    g.p = p; g.x = ev.clientX; g.t = ev.timeStamp;
    moveTl(feel(p, row));
  });
  const up = ev => {
    const g = TL.grab;
    if (!g || ev.pointerId !== g.id) return;
    TL.grab = null; $('tlBody').classList.remove('drag');
    if (!g.moved) {
      if (g.caught) glideTl(TL.idx, 0); // a touch stopped it on its way: that was the touch
      else if (ev.type === 'pointerup' && Math.hypot(ev.clientX - g.x0, ev.clientY - g.y0) < 10) tap(ev);
      return;
    }
    const v = ev.type === 'pointerup' && ev.timeStamp - g.t < 60 ? g.v : 0;
    let to = headFor(v);
    // the buildings stand far apart: a short pull is enough for the next one
    const pull = rowAt(g.p) - rowAt(g.from);
    if (row && to === g.from && Math.abs(pull) > 40 && v * pull >= 0) to = cl(to + Math.sign(pull), 0, TL.list.length - 1);
    glideTl(to, v);
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
}
// let go somewhere else (a mouse pressed on a building, then taken off it): nothing stays in hand
for (const e of ['pointerup', 'pointercancel']) addEventListener(e, ev => {
  if (!TL.grab || ev.pointerId !== TL.grab.id) return;
  TL.grab = null; $('tlBody').classList.remove('drag'); glideTl(headFor(0), 0);
});
// a trackpad's sideways swipe. It has a glide of its own, so there is none added: when it is spent, the nearest day catches it
const SWIPE = { t: 0, size: 0, peak: 0, p: 0, spent: false, timer: 0 };
tl.addEventListener('wheel', ev => {
  if (Math.abs(ev.deltaX) <= Math.abs(ev.deltaY)) return;
  ev.preventDefault(); ev.stopPropagation(); // not the browser's Back, not the home page's years
  if (TL.grab) return;
  const s = SWIPE, dx = ev.deltaX * (ev.deltaMode ? 16 : 1), size = Math.abs(dx), row = !ev.target.closest('.ruler'), fresh = ev.timeStamp - s.t > 120;
  const tail = !fresh && s.spent && size <= s.size + 2;
  s.t = ev.timeStamp; s.size = size;
  if (tail) return; // what is left of a swipe that has been caught
  if (fresh || s.spent) { s.spent = false; s.peak = 0; }
  s.peak = Math.max(s.peak, size);
  if (stopTl() || !s.peak || fresh) s.p = TL.pos;
  s.p = along(s.p, dx, row);
  moveTl(feel(s.p, row));
  clearTimeout(s.timer);
  if (s.peak > 12 && size < 3) { s.spent = true; glideTl(headFor(0), 0); }
  else s.timer = setTimeout(() => { if (!TL.grab) glideTl(headFor(0), 0); }, 110);
}, { passive: false });

/* the click of a watch crown as a day passes the needle, deeper at a new year: a short buzz where the phone has one
   (not on an iPhone), and a sound made here, 8 ms long. Only for what the reader's own hand moves, and not at all when
   less motion is asked for */
const CLICK = { ctx: null, day: null, year: null, at: 0 };
function wakeClick() { // browsers allow sound only from a tap or a key on
  if (still()) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try {
    if (!CLICK.ctx) {
      // quiet beside the reader's own music, and silent with the phone's switch
      if (navigator.audioSession) navigator.audioSession.type = 'ambient';
      const c = CLICK.ctx = new AC({ latencyHint: 'interactive' }), n = Math.round(c.sampleRate * .008);
      const make = (hz, noise, vol) => {
        const b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = vol * Math.min(1, i / 6) * Math.exp(-4 * i / n) * (1 - i / n) * (Math.sin(2 * Math.PI * hz * i / c.sampleRate) * (1 - noise) + (Math.random() * 2 - 1) * noise);
        return b;
      };
      CLICK.day = make(3200, .35, .08); CLICK.year = make(380, .1, .3);
    }
    if (CLICK.ctx.state !== 'running') CLICK.ctx.resume().catch(() => {});
  } catch (e) {}
}
function restClick() { if (CLICK.ctx && CLICK.ctx.state === 'running') CLICK.ctx.suspend().catch(() => {}); }
function click(newYear) {
  const now = performance.now();
  if (still() || (!newYear && now - CLICK.at < 30)) return;
  CLICK.at = now;
  if (navigator.vibrate) try { navigator.vibrate(newYear ? 16 : 6); } catch (e) {}
  if (!CLICK.ctx || CLICK.ctx.state !== 'running') return;
  const s = CLICK.ctx.createBufferSource();
  s.buffer = newYear ? CLICK.year : CLICK.day; s.playbackRate.value = .97 + Math.random() * .06;
  s.connect(CLICK.ctx.destination); s.start();
}
// (a finger's press does not count until it lifts, a mouse's does)
for (const e of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(e, ev => { if (!tl.hidden && !(e === 'pointerdown' && ev.pointerType === 'touch')) wakeClick(); }, true);

function openTl(date) {
  document.body.classList.add('tl-in'); // today's words step aside first, so the two captions never overlap
  $('cmd').blur(); // the dock goes too, and must not keep the keys
  stopTl(); TL.grab = null; TL.list = tlEntries(); TL.idx = -1;
  const k = Math.max(0, TL.list.findIndex(x => x.id === date));
  $('tlBody').innerHTML = `<div class="tl-stage" id="tlStage" role="button" tabindex="0" aria-label="This day's building. Tap to read the day. Swipe left or right for other days."><div class="tl-row" id="tlRow" aria-hidden="true"></div></div>
    <div class="tl-cap" id="tlCap"><h2 class="n" id="tlName"></h2><p class="s"><span id="tlCity"></span><span id="tlPlace"></span></p></div>
    <div class="ruler">
      <div class="ruler-track" id="rulerTrack" role="slider" tabindex="0" aria-label="Days kept, oldest on the left" aria-valuemin="1" aria-valuemax="${TL.list.length}">
        <div class="tl-date" id="tlDate" aria-hidden="true"></div><div class="rail" aria-hidden="true"><div class="tape" id="tape"></div></div><span class="needle"></span></div>
      <p class="stats" id="tlStats"></p></div>`;
  const fly = TL.from && TL.from.id === TL.list[k].id && !still() ? TL.from : null;
  TL.from = null;
  if (fly) tl.classList.add('clear');
  showOverlay(tl); syncCardRole();
  const kept = TL.list.filter(x => x.m);
  const nPlaces = new Set(kept.map(x => x.m.name)).size, nCountries = new Set(kept.map(countryOf).concat(['Taiwan'])).size;
  $('tlStats').textContent = `${new Set(TL.list.map(x => x.date)).size} days kept · ${nPlaces} places · ${nCountries} countries`;
  renderRuler();
  TL.room = roomTl(); TL.nbs = []; TL.w = []; TL.ink = null; TL.inked = -1; placeDays();
  showTlDay(k, true);
  if (fly) {
    // the building moves here from the home page, as it stands there (its light, its shadow), fading into the timeline's
    const b = dayAt(k).firstChild, g = ghostOf(fly.el, b.getBoundingClientRect());
    TL.quiet = performance.now() + MOVE;
    disp.style.opacity = '0'; // the homepage copy would show through while the page fades in
    setTimeout(() => { disp.style.opacity = ''; }, MOVE + 60);
    requestAnimationFrame(() => tl.classList.remove('clear'));
    flyFrom(b, fly.rect, MOVE);
    flyFrom(g, fly.rect, MOVE);
    g.style.transition += ', opacity .45s ease .1s'; g.style.opacity = '0';
    setTimeout(() => g.remove(), MOVE + 200);
  }
  // the buildings: slide them, tap one either side to go to it, tap the chosen one to read its day (back on the homepage)
  const st = $('tlStage'), track = $('rulerTrack');
  handTl(st, true, ev => { const nb = ev.target.closest && ev.target.closest('.tl-nb:not(.on)'); if (nb) showTlDay(+nb.dataset.k); else tapTl(); });
  st.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); tapTl(); } });
  // the ruler: slide it, or tap a mark (← → are the page's, below)
  handTl(track, false, ev => { const r = track.getBoundingClientRect(), n = Math.round((ev.clientX - r.left - r.width / 2) / TL.step); if (n) showTlDay(TL.idx + n); });
  track.addEventListener('keydown', ev => {
    if (ev.key === 'Home' || ev.key === 'End') { ev.preventDefault(); showTlDay(ev.key === 'Home' ? 0 : TL.list.length - 1); }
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
// a copy of a building over everything, at rect, on its way from one page to the other
function ghostOf(el, rect) {
  const g = document.createElement('div'); g.className = 'ghost'; g.append(el.cloneNode(true));
  Object.assign(g.style, { left: rect.left + 'px', top: rect.top + 'px', width: rect.width + 'px', height: rect.height + 'px' });
  document.body.append(g);
  return g;
}
const MOVE = 480;
// leave the timeline: set up the homepage underneath, then move the building down into it
function leaveTl(setup, hash) {
  stopTl(); TL.grab = null;
  const nb = dayAt(TL.idx), ink = nb && nb.querySelector('.ink .iso'), from = nb && nb.firstChild.getBoundingClientRect();
  try { history.pushState(null, '', HOME_URL + (hash || '')); } catch (e) {}
  clearTerm();
  setup();
  scrollTo(0, 0);
  if (!ink || still()) { tl.hidden = true; document.body.style.overflow = ''; document.body.classList.remove('tl-in'); renderText(); updateMore(); resumeAt(); return; }
  // the home page's building comes from where this one stands, and this one goes with it, fading into its light
  const g = ghostOf(ink, disp.getBoundingClientRect());
  nb.style.visibility = 'hidden';
  tl.classList.add('clear');
  headerNow();
  flyFrom(disp, from, MOVE);
  flyFrom(g, from, MOVE);
  g.style.transition += ', opacity .34s ease .14s'; g.style.opacity = '0';
  setTimeout(() => {
    tl.hidden = true; tl.classList.remove('clear'); document.body.style.overflow = ''; document.body.classList.remove('tl-in');
    g.remove();
    updateMore(); resumeAt();
  }, MOVE + 20);
}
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
  const h = shown();
  let m;
  if (h && h !== '#') resetAt(); // the rewind's controls are for today's home page only (the sky stays)
  if ((m = h.match(/^#work-(.+)$/))) openWork(m[1]);
  else if ((m = h.match(/^#note-(.+)$/))) openNote(decodeURIComponent(m[1]));
  else if (h === '#timeline') { if (state.pastDate) { state.pastDate = null; document.body.classList.remove('is-past'); renderDay(); } if (tl.hidden) openTl(todayId()); else showTlDay(TL.list.length - 1); }
  else if ((m = h.match(/^#day-(\d{4}-\d{2}-\d{2}(?:-\d+)?)$/))) { if (state.pastDate) { state.pastDate = null; document.body.classList.remove('is-past'); renderDay(); } if (tl.hidden) openTl(m[1]); }
  else if ((m = h.match(/^#past-(\d{4}-\d{2}-\d{2}(?:-\d+)?)$/))) { reader.hidden = true; tl.hidden = true; document.body.style.overflow = ''; endNote(); renderPast(m[1]); updateMore(); }
  else {
    if (openOverlay() || state.pastDate) { if (reader.hidden || !READ.fromList) clearTerm(); }
    if (openOverlay()) { reader.hidden = true; tl.hidden = true; endNote(); document.body.style.overflow = ''; }
    if (state.pastDate) exitPast(); else { setView('Today'); renderText(); }
    updateMore(); resumeAt();
  }
}
addEventListener('hashchange', route);
addEventListener('popstate', route);
for (const e of ['hashchange', 'popstate']) addEventListener(e, () => setTimeout(syncCardRole, 0)); // after the view has changed
for (const o of [reader, tl]) {
  o.addEventListener('scroll', () => updateMore(), { passive: true });
}
addEventListener('keydown', ev => {
  if (ev.target.closest('.dock input')) { if (ev.key === 'Escape') ev.target.blur(); return; } // typing: the keys are the line's
  if (ev.key === 'Escape' && !tl.hidden) leaveToToday(); else if (ev.key === 'Escape' && openOverlay()) closeOverlays();
  if (!tl.hidden && (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft')) { ev.stopImmediatePropagation(); stepTl(ev.key === 'ArrowRight' ? 1 : -1); }
}, true);

// something open over the page: what is under it is out of reach. .more: the words fade out before they reach the dock,
// as long as there are more of them below.
function updateMore() {
  const o = openOverlay(), el = o || document.documentElement;
  if (tl.hidden) { document.body.classList.remove('tl-in'); restClick(); } // whichever way it was left (the browser's Back too)
  const top = o ? o.scrollTop : scrollY, view = o ? o.clientHeight : innerHeight;
  for (const under of document.querySelectorAll('.hero, .term')) under.inert = !!o;
  restBuilding(!!o);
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
  wakeClick(); // this tap lets the ruler make its sound
  const it = state.items[state.index];
  TL.from = { rect: disp.getBoundingClientRect(), el: building.el, id: it.id && !it.about ? it.id : todayId() };
  go2(tlHash(TL.from.id));
}
let wheelT = 0;
addEventListener('wheel', ev => {
  if (Math.abs(ev.deltaX) > Math.abs(ev.deltaY) * 1.5 && Math.abs(ev.deltaX) > 18 && performance.now() - wheelT > 450) {
    wheelT = performance.now(); go(state.index + (ev.deltaX > 0 ? 1 : -1));
  }
}, { passive: true });
addEventListener('keydown', ev => {
  if (ev.target.closest('input')) return;
  if (ev.key === '/') { if (tl.hidden) { ev.preventDefault(); openDock(); } return; } // the timeline has no dock
  if (ev.key === 'ArrowRight') go(state.index + 1);
  if (ev.key === 'ArrowLeft') go(state.index - 1);
});
// Today (and the name): back to today, from anywhere; rewound, back to now
function goToday() {
  if (AT.min != null && canRewind()) backToNow();
  else if (!tl.hidden) leaveToToday();
  else { if (openOverlay() || state.pastDate) closeOverlays(); scrollTo({ top: 0, behavior: still() ? 'auto' : 'smooth' }); }
}
for (const b of ['brand', 'homeBtn']) $(b).addEventListener('click', goToday);
$('viewBtn').addEventListener('click', () => { if (AT.min == null && tl.hidden && !state.pastDate) openTimeline(); else goToday(); });
$('backBtn').addEventListener('click', () => { if (tl.hidden) backToList(); else leaveToToday(); });


/* ================= rewind: drag the building, or the time in the top line, back through today (README 2.5.3 "倒轉今天") =================
   Today's home page only, from 00:00 to now: what has not happened yet cannot be seen. Everything that follows the sun
   (the sky, the page, the building's light and shadow) is worked out from the minute shown (minuteMs), so the
   rewind only moves that minute; the real time (state.minute) stays as it is.
   - Under the building, the day's arc: 00:00 to 24:00 with a needle at the minute shown (paintArc).
   - The building is a sundial: its shadow turns with the sun, and its colours and windows with it, every frame (relight).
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
  headerNow();
  syncSlider();
  relight(); paintArc();
  clearTimeout(AT.idle);
}
function queueAt(m) { AT.want = m; if (!AT.raf) AT.raf = requestAnimationFrame(() => { AT.raf = 0; showAt(AT.want); }); }
// the time comes to rest: the arc rests, and in a minute it rolls back to now
function settle() {
  restArc();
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
  stopMotion();
  AT.drag = null;
  clearTimeout(arcRest); arc.classList.remove('on'); document.body.classList.remove('rewinding');
  if (AT.min == null) return;
  whenCard.classList.remove('is-rewound');
  if ($('clockRoll')) siteSky.rollClock($('clockRoll'));
  renderText(); syncSlider();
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
function relight() {
  LIGHT = lightFor(minuteMs()); siteSky.paintSky(LIGHT);
  if (building) Iso.cast(building.el, building.D, LIGHT.sx, LIGHT.sy);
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

/* every minute */
setInterval(() => {
  const r = taipeiParts(Date.now()), day = dayMs(r.y, r.m, r.d);
  state.minute = r.h * 60 + r.min;
  if (day !== state.day && tl.hidden && !state.pastDate) { state.day = day; AT.min = null; AT.marks = null; siteSky.keepAt(null); relight(); renderDay(); setView('Today'); } else { relight(); refreshToday(); }
  syncSlider(); paintArc();
  if (r.min % 10 === 0) loadCheckin(); // a page left open hears of new check-ins
}, 60e3);
// the picture changes size with the window, and with the words when the fonts arrive
new ResizeObserver(fitBuilding).observe(stage);
function refit() {
  fitWords(); updateMore();
  // the timeline is drawn again only when its room has changed: the fonts of a Chinese name arrive while it slides
  if (!tl.hidden && $('tlRow') && TL.room !== roomTl()) { renderRuler(); renderRow(); }
}
addEventListener('resize', refit);
if (document.fonts) document.fonts.addEventListener('loadingdone', refit);

relight();
renderDay();
loadCheckin();
route();
openView();
