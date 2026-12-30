/* The sky over the city: where the sun is, the moment it shows (now, or the home page's rewind), and every colour that
   follows it: the sky over the building, and the ground under it, which is the page (paper by day, a drafting table
   after dark). The home page and the notes both paint themselves from here. Loaded in <head>, before first paint.
   City: HOME is where Yen lives; add a line to TRIPS when travelling (README 2.4). */
(function () {
  'use strict';
  var HOME = { name: 'Taipei', short: 'taipei', lat: 25.033, lon: 121.565, tz: 8 };
  // Away from HOME: from and to are the first and last day there (that city's own dates). The page is in that
  // city on those days and back in HOME the day after, with nothing to change back.
  var TRIPS = [
    { from: '2026-11-15', to: '2026-11-22', name: 'Singapore', short: 'singapore', lat: 1.29, lon: 103.85, tz: 8 }
  ];
  function cityAt(ms) {
    for (var k = 0; k < TRIPS.length; k++) {
      var day = new Date(ms + TRIPS[k].tz * 3600e3).toISOString().slice(0, 10);
      if (day >= TRIPS[k].from && day <= TRIPS[k].to) return TRIPS[k];
    }
    return HOME;
  }
  // where Yen is now; the page keeps it until it is loaded again. The README's picture (scripts/sky/draw.js) sets
  // SKY_HOME: it is drawn for HOME, whenever it is drawn.
  var CITY = window.SKY_HOME ? HOME : cityAt(Date.now());

  function sunAt(ms) {
    var d = new Date(ms), n = (ms - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5;
    var rad = Math.PI / 180, decl = 23.44 * Math.sin(2 * Math.PI * (284 + n) / 365) * rad;
    var B = 2 * Math.PI * (n - 81) / 364, eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
    var solar = d.getUTCHours() + d.getUTCMinutes() / 60 + CITY.lon / 15 + eot / 60;
    var H = (solar - 12) * 15 * rad, lat = CITY.lat * rad;
    var alt = Math.asin(Math.sin(lat) * Math.sin(decl) + Math.cos(lat) * Math.cos(decl) * Math.cos(H));
    var az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(lat) - Math.tan(decl) * Math.cos(lat)) + Math.PI;
    return { alt: alt / rad, az: az };
  }

  // The ground (the page), by the sun's height in degrees: the drafting table after dark (#151920), dusk violet, plum,
  // sunrise warm, and paper by day (#F4F1EA). The plum (−0.6°) is the ground under a rose horizon, and the ground turns
  // light just above it (−0.4°), in a step: a slow run from violet to the warm sunrise colour goes through greys, which
  // colours() then darkens to a dull brown.
  var BG_STOPS = [[-18, [21, 25, 32]], [-9, [27, 31, 43]], [-4, [47, 42, 63]], [-0.6, [92, 57, 73]], [-0.4, [234, 215, 203]], [0, [232, 213, 200]], [5, [242, 231, 215]], [14, [244, 241, 234]], [28, [244, 241, 234]]];
  function mix(a, b, t) { return a + (b - a) * t; }
  function bgFor(alt) {
    if (alt <= BG_STOPS[0][0]) return BG_STOPS[0][1];
    for (var k = 1; k < BG_STOPS.length; k++) {
      var a1 = BG_STOPS[k][0], c1 = BG_STOPS[k][1], a0 = BG_STOPS[k - 1][0], c0 = BG_STOPS[k - 1][1];
      if (alt <= a1) { var t = (alt - a0) / (a1 - a0); return c0.map(function (v, j) { return mix(v, c1[j], t); }); }
    }
    return BG_STOPS[BG_STOPS.length - 1][1];
  }
  // The sky over the building: two colours for each height of the sun, the zenith (top of the picture) and
  // the horizon, where it meets the ground (bgFor) in a line, so the two are never the same colour.
  // Morning and afternoon have their own colours (the sun in the east or the west), so 09:30 and 14:30, at the same
  // height, are not the same sky. Under the horizon both are one night (README 2.5.1).
  var SKY_LOW = [[-18, [12, 17, 28], [30, 46, 72]], [-9, [18, 23, 48], [52, 58, 98]], [-4, [27, 30, 68], [143, 95, 130]]];
  var SKY_STOPS = {
    am: SKY_LOW.concat([[0, [143, 164, 207], [242, 189, 163]], [10, [170, 194, 220], [238, 220, 206]], [25, [178, 203, 223], [224, 231, 226]], [50, [170, 199, 226], [218, 231, 232]]]),
    pm: SKY_LOW.concat([[0, [138, 143, 191], [240, 169, 138]], [10, [168, 182, 212], [244, 208, 170]], [25, [188, 205, 220], [229, 229, 216]], [50, [170, 199, 226], [218, 231, 232]]]),
  };
  // the sun's az is from the north, clockwise: under 180° it is still rising
  function skyFor(alt, az) {
    var S = SKY_STOPS[az < Math.PI ? 'am' : 'pm'], last = S[S.length - 1];
    if (alt <= S[0][0]) return { top: S[0][1], horizon: S[0][2] };
    for (var k = 1; k < S.length; k++) {
      if (alt <= S[k][0]) {
        var t = (alt - S[k - 1][0]) / (S[k][0] - S[k - 1][0]);
        return { top: S[k - 1][1].map(function (v, j) { return mix(v, S[k][1][j], t); }), horizon: S[k - 1][2].map(function (v, j) { return mix(v, S[k][2][j], t); }) };
      }
    }
    return { top: last[1], horizon: last[2] };
  }
  // Halfway between two colours without the grey: a straight mix of a blue zenith and a peach horizon is a dull
  // mauve, so the mix (in Oklab) gets back the colourfulness its two ends have on average. Its hue is the mix's own.
  function toLab(c) {
    var r = lin(c[0]), g = lin(c[1]), b = lin(c[2]);
    var l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
    return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s];
  }
  function fromLab(L) {
    var l = Math.pow(L[0] + .3963377774 * L[1] + .2158037573 * L[2], 3), m = Math.pow(L[0] - .1055613458 * L[1] - .0638541728 * L[2], 3), s = Math.pow(L[0] - .0894841775 * L[1] - 1.291485548 * L[2], 3);
    return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s]
      .map(function (v) { v = Math.max(0, Math.min(1, v)); return 255 * (v <= .0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - .055); });
  }
  function between(a, b) {
    var A = toLab(a), B = toLab(b), M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2];
    var want = (Math.hypot(A[1], A[2]) + Math.hypot(B[1], B[2])) / 2, has = Math.hypot(M[1], M[2]);
    var k = has > .004 ? Math.min(want / has, 3) : 1;
    return fromLab([M[0], M[1] * k, M[2] * k]);
  }
  function hex(c) { return '#' + c.map(function (v) { var h = Math.round(Math.max(0, Math.min(255, v))).toString(16); return h.length < 2 ? '0' + h : h; }).join(''); }

  // contrast between two colours, as WCAG measures it (4.5 is the floor for body-size text)
  function lin(v) { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }
  function rel(c) { return .2126 * lin(c[0]) + .7152 * lin(c[1]) + .0722 * lin(c[2]); }
  function contrast(a, b) { var x = rel(a), y = rel(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
  // a text colour as designed, moved toward `to` only as far as it takes to read on this ground
  function fit(want, bg, to, need) {
    for (var t = 0; t <= 1.0001; t += .05) {
      var c = want.map(function (v, j) { return mix(v, to[j], t); });
      if (contrast(c, bg) >= need) return c;
    }
    return to;
  }

  // A ground's colour, a slightly lifted "sheet" colour for the dock and buttons, whether light text is needed, and the
  // text colours for this ground: ink, soft (subtitles, dates, hints), the accent (the signal orange, as designed, for marks
  // and shapes) and accentInk (the same orange for words, as dark or light as reading takes).
  // At dusk the sky passes through mid tones where neither dark nor light text reads well, so the colour keeps
  // its hue but is pushed darker (under light text) or lighter (under dark text); then each text colour keeps its
  // designed tone where it can and darkens or lightens only as far as it needs to read (contrast 4.5, with a little to spare for tinted boxes such as code).
  var TEXT = {
    day: { ink: [26, 25, 24], soft: [110, 106, 99], accent: [224, 79, 38] },     // #1A1918 #6E6A63 #E04F26
    night: { ink: [234, 229, 220], soft: [138, 147, 162], accent: [232, 116, 66] }, // #EAE5DC #8A93A2 #E87442
  };
  function colours(bg) {
    var lum = (.2126 * bg[0] + .7152 * bg[1] + .0722 * bg[2]) / 255, dark = lum < .55;
    if (dark && lum > .3) { var d = .3 / lum; bg = bg.map(function (v) { return v * d; }); }
    if (!dark && lum < .7) { var t = (.7 - lum) / (1 - lum); bg = bg.map(function (v) { return mix(v, 255, t); }); }
    var sheet = dark ? bg.map(function (v) { return v + 7; }) : bg.map(function (v) { return mix(v, 255, .5); });
    var T = dark ? TEXT.night : TEXT.day, edge = dark ? [255, 255, 255] : [0, 0, 0];
    return {
      bg: hex(bg), sheet: hex(sheet), dark: dark,
      ink: hex(fit(T.ink, bg, edge, 7)),
      soft: hex(fit(T.soft, dark ? sheet : bg, T.ink, 4.6)), // on the page and on the sheet both: the one nearer the text's own tone
      accent: hex(T.accent),
      accentInk: hex(fit(T.accent, dark ? sheet : bg, edge, 4.6)),
    };
  }

  // the stars come out between −6° and −12°
  function starsAt(alt) { return Math.max(0, Math.min(1, (-6 - alt) / 6)); }

  // the browser's own bar takes the colour at the top of the page: the sky or the page, and on a note or a work its paper
  var barTop = '', barPaper = '', reading = false;
  function paintBar() { var m = document.querySelector('meta[name="theme-color"]'), c = reading ? barPaper : barTop; if (m && c) m.content = c; }
  function tint(colour) { barTop = colour; paintBar(); }
  function setReading(on) { reading = on; paintBar(); }

  // The tab's icon: the roof of assets/favicon.svg (the same shapes: change both) in the colours of this sun, on every page:
  // the sky from the zenith, as shown, to the horizon, the wall in the page's colour, the lines in its ink, and two
  // stars that come out with the sky's (paintSky).
  function iconSvg(sun) {
    var s = skyFor(sun.alt, sun.az), c = colours(bgFor(sun.alt)), stars = starsAt(sun.alt);
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop stop-color="' + colours(s.top).bg + '"/><stop offset="1" stop-color="' + hex(s.horizon) + '"/></linearGradient><clipPath id="r"><rect width="64" height="64" rx="12"/></clipPath><g clip-path="url(#r)"><path fill="url(#s)" d="M0 0H64V42.5L32 24L0 42.5Z"/>' +
      (stars ? '<g fill="' + c.ink + '" opacity="' + stars.toFixed(2) + '"><circle cx="14" cy="18" r="1.6"/><circle cx="46" cy="11" r="2"/></g>' : '') +
      '<path fill="' + c.bg + '" d="M0 42.5L32 24L64 42.5V64H0Z"/><path fill="none" stroke="' + c.ink + '" stroke-width="3.6" stroke-linejoin="round" d="M-1 43.1L32 24L65 43.1M32 24V64"/></g></svg>';
  }
  // At once the first time (in <head>, so the tab never shows the still icon first), then at most every ICON_MS: the
  // rewind paints the page on every frame. The colours are worked out only when the icon is drawn.
  var ICON_MS = 200, iconSun = null, iconAt = -Infinity, iconT = 0, iconWas = '';
  function drawIcon() {
    iconT = 0; iconAt = performance.now();
    var link = document.getElementById('dynamic-favicon'), svg = link && iconSvg(iconSun);
    if (!link || svg === iconWas) return;
    iconWas = svg;
    link.href = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  function paintIcon(sun) {
    iconSun = sun;
    if (iconT) return;
    var wait = iconAt + ICON_MS - performance.now();
    if (wait > 0) iconT = setTimeout(drawIcon, wait); else drawIcon();
  }

  // Notes and Works: a paper of their own (type.css body.reading). Warm by day, and after dark an ink-dark paper with warm grey
  // words, each with 6% of the sky in it. It turns when the page's words turn (colours().dark), so dusk's plum never shows.
  var READING = { day: { paper: [246, 242, 233], ink: [35, 32, 29] }, night: { paper: [28, 27, 29], ink: [205, 197, 184] }, sky: .06 };
  function paintReading(sun, dark) {
    var P = dark ? READING.night : READING.day, s = skyFor(sun.alt, sun.az), root = document.documentElement.style;
    var paper = P.paper.map(function (v, j) { return mix(v, (dark ? s.top : s.horizon)[j], READING.sky); });
    root.setProperty('--read-bg', hex(paper));
    root.setProperty('--read-ink', hex(P.ink));
    root.setProperty('--read-soft', hex(P.ink.map(function (v, j) { return mix(paper[j], v, .66); })));
    barPaper = hex(paper); paintBar();
  }
  // The page's colours for this sun (sunAt), as CSS variables. Everything else (hairlines, edges, panels) is mixed from
  // these in the stylesheets. --night goes from 0 at sunset to 1 in the dark (−8°): the grid and the glow come out with it.
  // The notes paint themselves with this too (head.html, post.js).
  function paintPage(sun) {
    var c = colours(bgFor(sun.alt)), root = document.documentElement.style;
    root.setProperty('--bg', c.bg);
    root.setProperty('--sheet', c.sheet);
    root.setProperty('--ink', c.ink);
    root.setProperty('--ink-soft', c.soft);
    root.setProperty('--accent', c.accent);
    root.setProperty('--accent-ink', c.accentInk);
    root.setProperty('--night', Math.max(0, Math.min(1, -sun.alt / 8)).toFixed(3));
    root.setProperty('--dark', c.dark ? 1 : 0); // light words on a dark page, or the other way round
    root.colorScheme = c.dark ? 'dark' : 'light';
    tint(c.bg);
    paintReading(sun, c.dark);
    paintIcon(sun);
    return (window.siteSky.page = c); // read by day.js for what it draws in the page's own ink
  }
  // The home page: the page, and the sky over it: the zenith (made as clear as the ground is, colours) with the text
  // colours that read on it for the top line, the horizon as designed, the middle between them, and the stars.
  // day.js keeps them in step; home.html paints them before first paint.
  function paintSky(sun) {
    var s = skyFor(sun.alt, sun.az), c = colours(s.top), root = document.documentElement.style;
    paintPage(sun);
    var top = [1, 3, 5].map(function (k) { return parseInt(c.bg.slice(k, k + 2), 16); });
    root.setProperty('--sky-top', c.bg);
    tint(c.bg);
    root.setProperty('--sky-mid', hex(between(top, s.horizon)));
    root.setProperty('--sky-horizon', hex(s.horizon));
    root.setProperty('--sky-ink', c.ink);
    root.setProperty('--sky-soft', c.soft);
    root.setProperty('--sky-accent', c.accentInk);
    // the buildings (iso.css): their colours go from day to night between 5° and −6°, their windows light up from 3° to
    // −5°, and their shadow fades as the sun sets
    var part = function (v) { return Math.max(0, Math.min(1, v)); }, d = part((5 - sun.alt) / 11);
    root.setProperty('--dusk', (d * d * (3 - 2 * d)).toFixed(3));
    root.setProperty('--lit', part((3 - sun.alt) / 8).toFixed(3));
    root.setProperty('--sun', part(sun.alt / 10).toFixed(3));
    root.setProperty('--stars', starsAt(sun.alt).toFixed(3));
  }
  // The live time in the date card, HH:MM:SS in the city, each digit on a strip 0–9 that rolls to its number
  // (home page and notes alike; styles .roll in type.css). Each strip ends in a second 0, so 9 → 0
  // keeps rolling forward instead of running back through every digit; it then snaps to the first 0 unseen.
  // back (the home page's rewind, day.js): the digits roll the other way, and 0 → 9 jumps to the last 0 unseen first.
  function rollClock(el, ms, back) {
    var d = new Date((ms == null ? Date.now() : ms) + CITY.tz * 3600e3);
    var two = function (n) { return (n < 10 ? '0' : '') + n; };
    var text = two(d.getUTCHours()) + ':' + two(d.getUTCMinutes()) + ':' + two(d.getUTCSeconds());
    if (!el.firstChild || el.getAttribute('data-roll') !== '1') {
      el.setAttribute('data-roll', '1');
      el.innerHTML = '<span class="sr"></span>' + text.split('').map(function (ch) {
        return /\d/.test(ch) ? '<span class="rg" aria-hidden="true"><span class="rs">' + '01234567890'.split('').map(function (n) { return '<span>' + n + '</span>'; }).join('') + '</span></span>' : '<span aria-hidden="true">' + ch + '</span>';
      }).join('');
    }
    // screen readers get the time once a minute, as text, not ten digits per strip
    if (el.firstChild.textContent !== text.slice(0, 5)) el.firstChild.textContent = text.slice(0, 5);
    var digits = el.querySelectorAll('.rs'), k = 0;
    text.replace(/:/g, '').split('').forEach(function (ch) {
      var strip = digits[k++], to = +ch, from = strip._n == null ? to : strip._n;
      strip._n = to;
      if (to === from) { if (strip._snap == null) strip.style.transform = 'translateY(' + -to * 1.35 + 'em)'; return; }
      clearTimeout(strip._snap);
      strip.style.transition = '';
      if (back && to > from) { // wrapped backwards: from the last 0 (looks the same as the first), roll back to the digit
        strip.style.transition = 'none'; strip.style.transform = 'translateY(' + -10 * 1.35 + 'em)';
        void strip.offsetHeight; strip.style.transition = '';
        strip.style.transform = 'translateY(' + -to * 1.35 + 'em)'; strip._snap = null;
      } else if (!back && to < from) { // wrapped: roll on to the last 0, jump back to the first, and on to the digit
        // (a ticking clock lands on 0; the rewind can jump, 7 → 2)
        strip.style.transform = 'translateY(' + -10 * 1.35 + 'em)';
        strip._snap = setTimeout(function () {
          strip.style.transition = 'none'; strip.style.transform = 'translateY(0)'; strip._snap = null;
          if (to) { void strip.offsetHeight; strip.style.transition = ''; strip.style.transform = 'translateY(' + -to * 1.35 + 'em)'; }
        }, 450);
      } else { strip.style.transform = 'translateY(' + -to * 1.35 + 'em)'; strip._snap = null; }
    });
  }
  window.siteSky = { CITY: CITY, HOME: HOME, sunAt: sunAt, bgFor: bgFor, colours: colours, hex: hex, skyFor: skyFor, paintPage: paintPage, paintSky: paintSky, setReading: setReading, SKY_STOPS: SKY_STOPS, contrast: contrast, rollClock: rollClock };
})();
