// Filter the post list by tag using the chips in [data-tag-filter].
// Cards carry their tag slugs in data-tags (space-separated).
(function () {
  'use strict';

  var bar = document.querySelector('[data-tag-filter]');
  var list = document.querySelector('.posts');
  if (!bar || !list) return;

  var chips = Array.prototype.slice.call(bar.querySelectorAll('[data-tag]'));
  var cards = Array.prototype.slice.call(list.querySelectorAll('[data-tags]'));
  var validTags = chips.map(function (c) { return c.dataset.tag; });
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  // Must match $sidebar-breakpoint in _sass/basscss/_listing-sidebar.scss.
  var wide = window.matchMedia('(min-width: 80em)');
  var current = null;

  function filterCards(tag) {
    cards.forEach(function (card) {
      var tags = card.dataset.tags.split(' ');
      card.hidden = tag !== '' && tags.indexOf(tag) === -1;
    });
  }

  function updateChips(tag) {
    chips.forEach(function (chip) {
      chip.setAttribute('aria-pressed', chip.dataset.tag === tag ? 'true' : 'false');
    });
  }

  function updateUrl(tag) {
    var url = new URL(window.location.href);
    if (tag) url.searchParams.set('tag', tag);
    else url.searchParams.delete('tag');
    window.history.replaceState(null, '', url);
  }

  function apply(tag, animate) {
    if (tag === current) return;
    current = tag;
    updateChips(tag);
    if (animate && document.startViewTransition && !reduceMotion.matches) {
      document.startViewTransition(function () { filterCards(tag); });
    } else {
      filterCards(tag);
    }
  }

  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      // Clicking the active tag again goes back to "All".
      var tag = chip.dataset.tag === current ? '' : chip.dataset.tag;
      apply(tag, true);
      updateUrl(tag);
    });
  });

  // The filter lives in the sidebar, which is hidden on narrow screens.
  // There it must not be active, or the list could not be un-filtered.
  function onWidthChange() {
    if (!wide.matches && current) {
      apply('', false);
      updateUrl('');
    }
  }
  if (wide.addEventListener) wide.addEventListener('change', onWidthChange);

  var fromUrl = new URLSearchParams(window.location.search).get('tag') || '';
  var initial = wide.matches && validTags.indexOf(fromUrl) !== -1 ? fromUrl : '';
  apply(initial, false);
  if (fromUrl && !initial) updateUrl('');
  bar.hidden = false;
})();
