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
        const fig = document.createElement('figure'), cap = img.title;
        fig.className = 'post-fig'; img.removeAttribute('title'); fig.append(img);
        if (cap) { const c = document.createElement('figcaption'); c.textContent = cap; fig.append(c); }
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
     Click a picture. Esc or a click on it closes; the arrows, the buttons or a swipe go to the others of the page. */
  const ICON = { close: 'M2 2 42 42M42 2 2 42', prev: 'M42 22H2M22 2 2 22l20 20', next: 'M2 22h40M22 2l20 20-20 20' };
  let lb = null, at = 0, back = null;
  function buildLarge() {
    if (lb) lb.remove();
    const button = (name, label) => `<button type="button" class="lb-${name}" aria-label="${label}"><svg viewBox="0 0 44 44" aria-hidden="true"><path d="${ICON[name]}"/></svg></button>`;
    lb = document.createElement('div');
    lb.className = 'lb' + (pictures.length < 2 ? ' is-single' : ''); lb.hidden = true; lb.tabIndex = -1;
    lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', t('Image', '圖片'));
    lb.innerHTML = button('close', t('Close', '關閉')) + '<p class="lb-cap"></p>' + button('prev', t('Previous image', '上一張'))
      + '<p class="lb-count" aria-live="polite"></p>' + button('next', t('Next image', '下一張')) + '<div class="lb-stage"><img class="lb-img" alt=""></div>';
    document.body.append(lb);
    const $ = name => lb.querySelector('.lb-' + name), stage = $('stage');
    $('close').addEventListener('click', closeLarge); stage.addEventListener('click', closeLarge);
    $('prev').addEventListener('click', () => show(at - 1)); $('next').addEventListener('click', () => show(at + 1));
    lb.addEventListener('keydown', ev => {
      ev.stopPropagation(); // the page under it has keys of its own
      if (ev.key === 'Escape') closeLarge();
      else if (ev.key === 'ArrowLeft') show(at - 1);
      else if (ev.key === 'ArrowRight') show(at + 1);
      else if (ev.key === 'Tab') { // the focus stays inside
        const all = [...lb.querySelectorAll('button')].filter(b => getComputedStyle(b).visibility !== 'hidden'), i = all.indexOf(document.activeElement);
        all[(i + (ev.shiftKey ? all.length - 1 : 1)) % all.length].focus();
      } else return;
      ev.preventDefault();
    });
    let x0 = null;
    stage.addEventListener('touchstart', ev => { x0 = ev.touches.length === 1 ? ev.touches[0].clientX : null; }, { passive: true });
    stage.addEventListener('touchend', ev => {
      const dx = x0 === null ? 0 : ev.changedTouches[0].clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 50 && pictures.length > 1) { ev.preventDefault(); show(at + (dx < 0 ? 1 : -1)); }
    });
  }
  function show(i) {
    at = (i + pictures.length) % pictures.length;
    const { img, cap } = pictures[at], big = lb.querySelector('.lb-img');
    big.src = img.currentSrc || img.src; big.alt = img.alt;
    lb.querySelector('.lb-cap').textContent = cap;
    lb.querySelector('.lb-count').textContent = `${at + 1} / ${pictures.length}`;
  }
  function openLarge(all, i) {
    back = document.activeElement;
    pictures = all; buildLarge();
    show(i);
    lb.hidden = false; document.documentElement.classList.add('lb-lock');
    requestAnimationFrame(() => lb.classList.add('is-open'));
    lb.focus(); // the dialog itself: the keys work at once, and no ring stands around a button
  }
  function closeLarge() {
    lb.classList.remove('is-open'); document.documentElement.classList.remove('lb-lock');
    lb.hidden = true;
    if (back && back.focus) back.focus({ preventScroll: true });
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
  const end = () => { if (lb && !lb.hidden) closeLarge(); };
  return { set, end, mixed, pictures: setPictures };
})();
