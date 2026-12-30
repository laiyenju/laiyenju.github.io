/* The sheet that Notes and Works are read on (type.css "reading"), on the home page (day.js openSheet) and on a note's own page
   (post.js). Read.set(article) prepares one: it finds the language of each paragraph, puts the notes in the margin, says how
   long it takes to read, and lets a picture be opened large. README 2.5.4. */
'use strict';
const Read = (() => {
  const RAIL = matchMedia('(min-width: 1120px)'); // from this width there is room for notes beside the text
  const NOTE_GAP = 16;                            // px between two notes in the margin
  const RATE = { zh: 400, en: 230 };              // read in a minute: Chinese characters, English words
  // words of the interface (a picture's buttons) in the reader's own language: Chinese if the browser's first one is
  const t = (en, zh) => /^zh\b/i.test((navigator.languages || [])[0] || navigator.language || '') ? zh : en;
  let read = null; // the article on the page

  /* ---------- two scripts on one page ----------
     The writer marks nothing. In a Chinese note a paragraph with no Chinese in it is English; in an English note one that is
     mostly Chinese is Chinese; and a few Chinese words in an English sentence are marked by themselves. The lang set here
     chooses the typeface, the size and the marks (type.css), and the voice a screen reader uses. */
  const HAN = /[\u3400-\u9fff\uf900-\ufaff]/g, HAN_RUN = /[\u3000-\u303f\u3400-\u9fff\uf900-\ufaff\uff00-\uffef]+/g;
  const count = (text, re) => (text.match(re) || []).length;
  const mixed = html => html.replace(HAN_RUN, '<span lang="zh-Hant">$&</span>'); // for a title that is already escaped
  // the text of this block, not of the blocks or the code in it
  function textsOf(el) {
    const skip = 'code, pre, sup, svg, ul, ol, p, aside, span[lang]', out = [];
    const w = document.createTreeWalker(el, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
      { acceptNode: n => n.nodeType === 3 ? NodeFilter.FILTER_ACCEPT : n.matches(skip) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP });
    while (w.nextNode()) out.push(w.currentNode);
    return out;
  }
  // every match of re in these texts goes into a span of its own
  function wrap(texts, re, key, value) {
    for (const text of texts) {
      const parts = []; let at = 0;
      for (const m of text.data.matchAll(re)) {
        const e = document.createElement('span'); e.setAttribute(key, value); e.textContent = m[0];
        parts.push(text.data.slice(at, m.index), e); at = m.index + m[0].length;
      }
      if (at) text.replaceWith(...parts, text.data.slice(at));
    }
  }
  function setScripts() {
    const page = read.lang.slice(0, 2);
    read.querySelectorAll('h1, .post-prose :is(p, li, dt, dd, h1, h2, h3, h4, h5, h6, td, figcaption, .mn)').forEach(el => {
      if (el.closest('.pn, .footnotes')) return;
      const texts = textsOf(el), text = texts.map(n => n.data).join(''), han = count(text, HAN), latin = count(text, /[A-Za-z]/g);
      const is = !han ? (latin > 1 ? 'en' : page) : page === 'zh' || (han > latin && el.matches('p, li, dt, dd')) ? 'zh' : 'en';
      if (is !== el.closest('[lang]').lang.slice(0, 2)) el.lang = is === 'zh' ? 'zh-Hant' : 'en';
      if (el.closest('figcaption, .mn')) { if (is === 'zh') wrap(texts, /[\u2014\u2026\u201c\u201d]+/g, 'class', 'hm'); } // the marks both languages use, full width
      else if (is === 'en' && han) wrap(texts, HAN_RUN, 'lang', 'zh-Hant');
      else if (is === 'zh') wrap(texts, /(?<=[A-Za-z])\u2019(?=[A-Za-z])/g, 'class', 'la'); // don’t, inside a Chinese sentence
    });
  }
  function setMinutes() {
    const meta = read.querySelector('.read-meta[data-minutes]'), text = read.querySelector('.post-prose').textContent;
    if (!meta) return;
    const min = Math.max(1, Math.round(count(text, HAN) / RATE.zh + count(text, /[A-Za-z0-9][\w’'.,-]*/g) / RATE.en));
    meta.removeAttribute('data-minutes');
    meta.append(` · ${min}\u00a0${read.lang === 'en' ? 'min' : '分鐘'}`);
  }

  /* ---------- pictures ----------
     A paragraph of images becomes figures: one as wide as the text, a tall one narrower, two or more side by side. The image's title is
     its caption, ![alt](src "caption"): in the margin for a picture on its own, else under it. */
  let pictures = []; // those of the page whose picture is open
  function setPictures(prose) {
    const all = [];
    prose.querySelectorAll(':scope > p').forEach(p => {
      const imgs = [...p.querySelectorAll(':scope > img')];
      if (!imgs.length || p.textContent.trim()) return;
      const figs = imgs.map(img => {
        const fig = document.createElement('figure'), cap = img.title && document.createElement('figcaption');
        if (cap) cap.textContent = img.title;
        fig.className = 'post-fig'; img.removeAttribute('title'); fig.append(img, ...(cap ? [cap] : []));
        const measure = () => { if (imgs.length === 1 && img.naturalHeight > img.naturalWidth * 1.1) fig.classList.add('is-tall'); place(); };
        if (img.complete) measure(); else img.addEventListener('load', measure);
        img.addEventListener('click', () => openLarge(all, all.findIndex(x => x.img === img)));
        all.push({ img, cap });
        return fig;
      });
      if (figs.length === 1) { p.replaceWith(figs[0]); return; }
      const row = document.createElement('div'); row.className = 'post-gallery'; row.append(...figs); p.replaceWith(row);
    });
  }

  /* ---------- margin notes ----------
     One element for each note, in the text after the paragraph it belongs to (_for). With room beside the text it stands in the
     margin, level with that paragraph; without room a footnote opens there when its number is tapped. */
  // kramdown's footnotes: <sup><a class="footnote" href="#fn:1"> in the text, <li id="fn:1"> in the list at the end
  function setFootnotes(prose) {
    prose.querySelectorAll('a.footnote').forEach((ref, i) => {
      const li = prose.querySelector('#' + CSS.escape(decodeURIComponent(ref.getAttribute('href').slice(1))));
      if (!li) return;
      let block = ref; while (block.parentNode !== prose) block = block.parentNode;
      const mn = document.createElement('aside');
      mn.className = 'mn fn'; mn.id = 'mn-' + (i + 1); mn._for = ref.closest('li') || block;
      mn.innerHTML = `<span class="n">${i + 1}: </span>` + li.innerHTML;
      mn.querySelectorAll('.reversefootnote').forEach(a => a.remove());
      let at = block; while (at.nextElementSibling && at.nextElementSibling.matches('.mn.fn')) at = at.nextElementSibling;
      at.after(mn);
      (ref.closest('sup') || ref).before('\u2060'); // the number never starts a line
      ref.setAttribute('role', 'button'); ref.setAttribute('aria-controls', mn.id); ref.setAttribute('aria-expanded', 'false');
      const lit = on => { mn.classList.toggle('lit', on); ref.classList.toggle('lit', on); };
      for (const el of [ref, mn]) { el.addEventListener('mouseenter', () => lit(true)); el.addEventListener('mouseleave', () => lit(false)); }
      ref.addEventListener('click', ev => { ev.preventDefault(); if (!RAIL.matches) ref.setAttribute('aria-expanded', mn.classList.toggle('open')); });
      read.classList.add('has-notes');
    });
  }
  // each note level with its paragraph, and never closer than NOTE_GAP to the one above
  function place() {
    if (!read || !read.isConnected) return;
    document.documentElement.style.setProperty('--col', read.offsetWidth + 'px');
    read.classList.toggle('has-rail', RAIL.matches);
    const notes = read.querySelectorAll('.mn');
    if (!RAIL.matches) { read.style.minHeight = ''; notes.forEach(n => { n.style.top = ''; }); return; }
    const top = read.getBoundingClientRect().top;
    let floor = 0;
    notes.forEach(n => {
      // the first lines share a baseline: a line of the text is taller than one of the note
      const text = getComputedStyle(n._for), note = getComputedStyle(n), px = v => parseFloat(v);
      const down = n._for.tagName === 'FIGURE' ? -3 : (px(text.lineHeight) - px(note.lineHeight)) / 2 + (px(text.fontSize) - px(note.fontSize)) * .33;
      const y = Math.max(n._for.getBoundingClientRect().top - top + down, floor);
      n.style.top = y.toFixed(1) + 'px';
      floor = y + n.getBoundingClientRect().height + NOTE_GAP;
    });
    read.style.minHeight = floor + 40 + 'px';
  }
  RAIL.addEventListener('change', place);
  addEventListener('resize', place);
  const watch = new ResizeObserver(place); // a picture or a typeface that arrives late, a note that opens

  /* ---------- a picture opened large ----------
     Click a picture: it comes forward from its place in the page, and goes back there when it closes. The top line stays, with one
     way back. The caption and the count stand beside the picture, as a note stands beside its paragraph, or under it where there is
     no room. Beside, all the pictures of a page have one frame, so the arrows stay where they are from one to the next.
     Esc, ← Back or a click closes; the arrow keys, the arrows or a swipe go to the others. */
  const BESIDE = matchMedia('(min-width: 900px), (min-width: 640px) and (orientation: landscape)'); // room for the caption beside it
  const ARROW = '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.5 6h-9M4.5 3 1.5 6l3 3"/></svg>'; // _includes/arrow.html
  let lb = null, at = 0, back = null, land = null; // land: ends a flight that is under way
  const $lb = name => lb.querySelector('.lb-' + name);
  function buildLarge() {
    if (land) land();
    if (lb) lb.remove();
    lb = document.createElement('div');
    lb.className = 'lb'; lb.hidden = true; lb.tabIndex = -1;
    lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', t('Image', '圖片'));
    lb.innerHTML = `<div class="lb-top"><button type="button" class="back lb-close">${ARROW}<span>Back</span></button></div>
      <div class="lb-area"><figure class="lb-fig"><div class="lb-frame"><img class="lb-img" alt=""></div><figcaption class="lb-side"><p class="lb-cap"></p>
      <div class="lb-step"><button type="button" class="lb-prev" aria-label="${t('Previous image', '上一張')}">${ARROW}</button><span class="lb-count" aria-live="polite"></span><button type="button" class="lb-next" aria-label="${t('Next image', '下一張')}">${ARROW}</button></div></figcaption></figure></div>`;
    $lb('step').hidden = pictures.length < 2;
    $lb('side').hidden = pictures.length < 2 && !pictures[0].cap;
    document.body.append(lb);
    const area = $lb('area');
    $lb('close').addEventListener('click', () => closeLarge());
    area.addEventListener('click', ev => { if (!ev.target.closest('.lb-side')) closeLarge(); });
    $lb('prev').addEventListener('click', () => show(at - 1)); $lb('next').addEventListener('click', () => show(at + 1));
    $lb('img').addEventListener('load', fit);
    lb.addEventListener('keydown', ev => {
      ev.stopPropagation(); // the page under it has keys of its own
      if (ev.key === 'Escape') closeLarge();
      else if (ev.key === 'ArrowLeft') show(at - 1);
      else if (ev.key === 'ArrowRight') show(at + 1);
      else if (ev.key === 'Tab') { // the focus stays inside
        const all = [...lb.querySelectorAll('button')].filter(b => b.offsetParent), i = all.indexOf(document.activeElement);
        all[(i + (ev.shiftKey ? (i < 0 ? 0 : -1) : 1) + all.length) % all.length].focus();
      } else return;
      ev.preventDefault();
    });
    let x0 = null;
    area.addEventListener('touchstart', ev => { x0 = ev.touches.length === 1 ? ev.touches[0].clientX : null; }, { passive: true });
    area.addEventListener('touchend', ev => {
      const dx = x0 === null ? 0 : ev.changedTouches[0].clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 50 && pictures.length > 1) { ev.preventDefault(); show(at + (dx < 0 ? 1 : -1)); }
    });
  }
  function say({ cap }) { const p = $lb('cap'); p.innerHTML = cap ? cap.innerHTML : ''; p.lang = cap ? cap.closest('[lang]').lang : ''; }
  // the frame: beside, the widest and the highest that these pictures come to in the room there is, and the longest of their
  // captions. Under, each picture has its own, in the middle of the screen: there a swipe goes on, not the arrows
  function fit() {
    if (!lb || lb.hidden) return;
    const area = $lb('area'), side = $lb('side'), cap = $lb('cap'), pad = getComputedStyle(area), px = parseFloat, beside = BESIDE.matches;
    lb.classList.toggle('is-beside', beside);
    const frame = beside ? pictures : [pictures[at]];
    cap.style.minHeight = '';
    const longest = Math.max(...frame.map(p => { say(p); return cap.offsetHeight; }));
    say(pictures[at]); cap.style.minHeight = longest + 'px';
    const gap = side.hidden ? 0 : px(getComputedStyle($lb('fig')).gap);
    const w = area.clientWidth - px(pad.paddingLeft) - px(pad.paddingRight) - (beside ? side.offsetWidth + gap : 0);
    const h = area.clientHeight - px(pad.paddingTop) - px(pad.paddingBottom) - (beside ? 0 : side.offsetHeight + gap);
    const sizes = frame.map(({ img }) => {
      const nw = img.naturalWidth || w, nh = img.naturalHeight || h, k = Math.min(w / nw, h / nh, 1); // never larger than the file
      return [nw * k, nh * k];
    });
    const size = (el, x, y) => { el.style.width = x + 'px'; el.style.height = y + 'px'; };
    size($lb('frame'), Math.max(...sizes.map(s => s[0])), Math.max(...sizes.map(s => s[1])));
    size($lb('img'), ...sizes[beside ? at : 0]);
  }
  addEventListener('resize', fit);
  function show(i) {
    if (land) land();
    at = (i + pictures.length) % pictures.length;
    const { img } = pictures[at], big = $lb('img');
    big.src = img.currentSrc || img.src; big.alt = img.alt;
    $lb('count').textContent = `${at + 1} / ${pictures.length}`;
    fit();
  }
  // between its place in the page and its place here. In the page it may be cut (whoami): what is cut opens on the way
  function fly(coming, then) {
    const small = pictures[at].img, big = $lb('img'), a = big.getBoundingClientRect(), b = small.getBoundingClientRect();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { then(); return; }
    const seen = b.width && b.bottom > 0 && b.top < innerHeight, k = Math.max(b.width / a.width, b.height / a.height);
    const there = seen ? {
      transform: `translate(${b.left + b.width / 2 - a.left - a.width / 2}px, ${b.top + b.height / 2 - a.top - a.height / 2}px) scale(${k})`,
      clipPath: `inset(${(a.height - b.height / k) / 2}px ${(a.width - b.width / k) / 2}px)`,
    } : { opacity: 0 };
    const here = seen ? { transform: 'none', clipPath: 'inset(0)' } : { opacity: 1 };
    const move = big.animate(coming ? [there, here] : [here, there], { duration: coming ? 420 : 300, easing: 'cubic-bezier(.2, .8, .2, 1)', fill: 'both' });
    if (seen) small.style.visibility = 'hidden';
    land = () => { land = null; then(); move.cancel(); small.style.visibility = ''; };
    move.onfinish = () => { if (land) land(); };
  }
  function openLarge(all, i) {
    back = document.activeElement;
    pictures = all; buildLarge();
    lb.hidden = false; document.documentElement.classList.add('lb-lock');
    show(i);
    lb.offsetWidth; // the paper under it comes in from nothing
    lb.classList.add('is-open');
    fly(true, () => {});
    lb.focus(); // the dialog itself: the keys work at once, and no ring stands around a button
  }
  function closeLarge(now) {
    const shut = () => { lb.hidden = true; document.documentElement.classList.remove('lb-lock'); };
    if (now) { if (land) land(); shut(); return; }
    if (!lb.classList.contains('is-open')) return; // on its way back
    if (land) land();
    lb.classList.remove('is-open');
    document.activeElement.blur();
    if (back && back.focus) back.focus({ preventScroll: true });
    fly(false, shut);
  }

  function set(article) {
    read = article;
    const prose = read.querySelector('.post-prose');
    setMinutes(); setPictures(prose);
    prose.querySelectorAll(':scope > figure > figcaption').forEach(c => { c.className = 'mn cap'; c._for = c.parentNode; }); // beside its picture
    setFootnotes(prose); setScripts();
    place();
    document.fonts.ready.then(place);
    watch.disconnect(); watch.observe(prose);
  }
  // leaving the page: a picture left open goes with it (the browser's Back)
  const end = () => { if (lb && !lb.hidden) closeLarge(true); };
  for (const e of ['popstate', 'hashchange']) addEventListener(e, end);
  return { set, end, mixed, pictures: setPictures };
})();
