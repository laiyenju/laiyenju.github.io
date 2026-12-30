/* A note on its own page (_layouts/default.html): the sheet is read.js; here are the paper's colours, the time in the top line,
   and the line under it. */
(function () {
  'use strict';
  Read.set(document.querySelector('.read'));

  // the paper follows the sun, as on the home page (sky.js; the first time in head.html)
  function repaint() {
    siteSky.paintPage(siteSky.sunAt(Date.now()));
    setTimeout(repaint, 60000 - (Date.now() % 60000) + 50);
  }
  repaint();

  // the time where Yen is. Only its hours and minutes show (type.css body.reading), rolling digit by digit
  function tick() {
    siteSky.rollClock(document.querySelector('[data-clock]'));
    setTimeout(tick, 1000 - (Date.now() % 1000) + 15);
  }
  tick();

  var top = document.querySelector('.top');
  function moved() { top.classList.toggle('moved', scrollY > 8); }
  addEventListener('scroll', moved, { passive: true });
  moved();

  // Opened from the home page and then loaded again, this page takes the place of the home page's reader (day.js PAGES). The
  // browser still counts both as one document, so going back changes only the address: load what it says.
  var PATH = location.pathname;
  addEventListener('popstate', function () { if (location.pathname !== PATH) location.reload(); });
})();
