// Sort the post list by publication or update date.
// Expects a [data-sort-toggle] control and a .posts container whose
// children carry data-published / data-updated (unix timestamps).
(function () {
  'use strict';

  var STORAGE_KEY = 'post-sort';
  var MODES = ['published', 'updated'];
  var DEFAULT_MODE = 'published';

  var toggle = document.querySelector('[data-sort-toggle]');
  var list = document.querySelector('.posts');
  if (!toggle || !list) return;

  var options = Array.prototype.slice.call(toggle.querySelectorAll('[data-sort]'));
  var cards = Array.prototype.slice.call(list.children).filter(function (el) {
    return el.hasAttribute('data-published');
  });
  if (cards.length < 2) return;

  cards.forEach(function (card, i) {
    card.dataset.index = i;
    card.style.viewTransitionName = 'post-card-' + i;
  });

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function isValid(mode) {
    return MODES.indexOf(mode) !== -1;
  }

  function readStored() {
    try { return localStorage.getItem(STORAGE_KEY); } catch (e) { return null; }
  }

  function store(mode) {
    try { localStorage.setItem(STORAGE_KEY, mode); } catch (e) { /* ignore */ }
  }

  function initialMode() {
    var fromUrl = new URLSearchParams(window.location.search).get('sort');
    if (isValid(fromUrl)) return fromUrl;
    var stored = readStored();
    return isValid(stored) ? stored : DEFAULT_MODE;
  }

  function sortCards(mode) {
    var key = mode === 'updated' ? 'updated' : 'published';
    var sorted = cards.slice().sort(function (a, b) {
      var diff = Number(b.dataset[key]) - Number(a.dataset[key]);
      if (diff !== 0) return diff;
      diff = Number(b.dataset.published) - Number(a.dataset.published);
      return diff !== 0 ? diff : Number(a.dataset.index) - Number(b.dataset.index);
    });
    var fragment = document.createDocumentFragment();
    sorted.forEach(function (card) { fragment.appendChild(card); });
    list.appendChild(fragment);
  }

  function updateControl(mode) {
    toggle.dataset.active = mode;
    options.forEach(function (opt) {
      var active = opt.dataset.sort === mode;
      opt.setAttribute('aria-checked', active ? 'true' : 'false');
      opt.tabIndex = active ? 0 : -1;
    });
  }

  function updateUrl(mode) {
    var url = new URL(window.location.href);
    if (mode === DEFAULT_MODE) url.searchParams.delete('sort');
    else url.searchParams.set('sort', mode);
    window.history.replaceState(null, '', url);
  }

  var current = null;

  function apply(mode, animate) {
    if (mode === current) return;
    current = mode;
    updateControl(mode);
    if (animate && document.startViewTransition && !reduceMotion.matches) {
      document.startViewTransition(function () { sortCards(mode); });
    } else {
      sortCards(mode);
    }
  }

  function select(mode) {
    apply(mode, true);
    store(mode);
    updateUrl(mode);
  }

  options.forEach(function (opt) {
    opt.addEventListener('click', function () { select(opt.dataset.sort); });
  });

  // Radio group keyboard behaviour: arrows move and select.
  toggle.addEventListener('keydown', function (e) {
    var step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    var i = MODES.indexOf(current);
    var next = MODES[(i + step + MODES.length) % MODES.length];
    select(next);
    toggle.querySelector('[data-sort="' + next + '"]').focus();
  });

  apply(initialMode(), false);
  toggle.hidden = false;
})();
