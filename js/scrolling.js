// Prevent the browser from automatically restoring scroll position on reload.
// Without this, the browser fires scroll events during page initialization
// with an unstable scrollY, which causes flickering on first load.
history.scrollRestoration = 'manual';

const header = document.querySelector('.site-header');

// ─── Navbar: fixed, with constant space reserved ─────────────────────────────

// Reserve the height of the full (not shrunk) header, so the content does not
// move when the header shrinks. Updated when the full header changes size
// (window resize, fonts loading).
// Ignored while the header animates (0.6s, see _header.scss).
const ANIMATION_MS = 700;
let animating = false;
let animationTimer;

function reserveHeaderSpace() {
  if (!animating && !header.classList.contains('shrink')) {
    document.documentElement.style.setProperty('--header-height', header.getBoundingClientRect().height + 'px');
  }
}

reserveHeaderSpace();
document.documentElement.classList.add('header-fixed');
new ResizeObserver(reserveHeaderSpace).observe(header);

// ─── Navbar: shrink on scroll ─────────────────────────────────────────────────

// The dead zone between both thresholds avoids toggling back and forth
// around a single threshold.
const SHRINK_AT   = 200; // px: threshold to activate shrink (scrolling down)
const UNSHRINK_AT =  60; // px: threshold to deactivate shrink (scrolling up)

function startAnimation() {
  animating = true;
  clearTimeout(animationTimer);
  animationTimer = setTimeout(() => {
    animating = false;
    reserveHeaderSpace();
  }, ANIMATION_MS);
}

let isShrunk = false;
let ticking  = false;

function updateHeader() {
  const scrollY = window.scrollY || document.documentElement.scrollTop;

  if (!isShrunk && scrollY > SHRINK_AT) {
    header.classList.add('shrink');
    isShrunk = true;
    startAnimation();
  } else if (isShrunk && scrollY < UNSHRINK_AT) {
    header.classList.remove('shrink');
    isShrunk = false;
    startAnimation();
  }

  ticking = false;
}

// Run on load to set the correct initial state
updateHeader();

window.addEventListener('scroll', () => {
  if (!ticking) {
    requestAnimationFrame(updateHeader);
    ticking = true;
  }
}, { passive: true });

// ─── Smooth scroll for anchor links (#) ──────────────────────────────────────

const links = document.querySelectorAll('a[href^="#"]');

function adjustScroll(event) {
  event.preventDefault();

  const targetId = event.currentTarget.getAttribute('href').substring(1);
  const targetElement = document.getElementById(targetId);
  if (!targetElement) return;

  // offsetHeight reflects the actual current height (shrunk or not)
  window.scrollTo({
    top: targetElement.offsetTop - header.offsetHeight,
    behavior: 'smooth'
  });
}

links.forEach(link => link.addEventListener('click', adjustScroll));
