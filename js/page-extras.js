// Back to top button (all pages) and reading progress bar (posts).
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var backToTop = document.querySelector('.back-to-top');
  var progress = document.querySelector('.reading-progress');
  var article = progress && document.querySelector('.post-content');
  if (!article) progress = null;

  var SHOW_AFTER = 800; // px scrolled before the back to top button appears
  var ticking = false;

  function update() {
    ticking = false;
    var y = window.scrollY || document.documentElement.scrollTop;

    if (backToTop) {
      backToTop.classList.toggle('is-visible', y > SHOW_AFTER);
    }

    if (progress) {
      // 0 when the article starts, 1 when its end reaches the bottom of the viewport.
      var rect = article.getBoundingClientRect();
      var start = rect.top + y;
      var distance = rect.height - window.innerHeight;
      var ratio = distance > 0 ? (y - start) / distance : (y >= start ? 1 : 0);
      ratio = Math.min(1, Math.max(0, ratio));
      progress.style.transform = 'scaleX(' + ratio + ')';
    }
  }

  function onScroll() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }

  if (backToTop) {
    backToTop.hidden = false;
    backToTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  // Images and embeds change the article height after load.
  window.addEventListener('load', onScroll);
  update();
})();
