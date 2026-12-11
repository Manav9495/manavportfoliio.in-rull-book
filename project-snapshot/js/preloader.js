/**
 * ==============================================================================
 * GLOBAL SHUTTER PRELOADER & MOTION ORCHESTRATOR — MANAV TYAGI PORTFOLIO
 * Identity: UI/UX Designer
 * Features:
 *   1. Quiet editorial preloader (prevents FOUC & choreographs entrance)
 *   2. Logo + brand + thin progress track
 *   3. Dispatches `preloaderDismissed` event for Lightfall WebGL2 & hero animations
 *   4. Scroll-reveal IntersectionObserver fallback when View Timelines unsupported
 *   5. Respects `prefers-reduced-motion: reduce`
 * ==============================================================================
 */
(function () {
  'use strict';

  function buildPreloaderHtml() {
    return `
      <div class="cs-preloader" id="cs-preloader" role="status" aria-live="polite" aria-label="Loading page">
        <div class="cs-preloader-ambient" aria-hidden="true">
          <div class="cs-preloader-orb"></div>
        </div>

        <div class="cs-preloader-content">
          <div class="cs-preloader-brand">
            <div class="cs-preloader-logo-ring">
              <img src="/Images/logo/logo.svg" alt="" class="cs-preloader-logo" width="34" height="34" decoding="async" />
              <div class="cs-preloader-spinner-ring" aria-hidden="true"></div>
            </div>
            <div class="cs-preloader-copy">
              <span class="cs-preloader-name">Manav Tyagi</span>
              <span class="cs-preloader-role">UI/UX Designer</span>
            </div>
          </div>

          <div class="cs-preloader-progress-wrap">
            <div class="cs-preloader-bar">
              <div class="cs-preloader-fill" id="cs-preloader-fill" style="transform: scaleX(0);"></div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  const prefersReducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let dismissed = false;
  let preloaderMounted = false;
  let progress = 0;
  let targetProgress = 25;
  let rafId = 0;
  let minDurationMet = false;
  let pageReady = document.readyState === 'complete';

  function dispatchDismissed() {
    document.documentElement.classList.remove('preloader-active');
    if (document.body) {
      document.body.classList.remove('preloader-active');
    }
    window.dispatchEvent(new CustomEvent('preloaderDismissed'));
  }

  function initScrollRevealFallback() {
    if (prefersReducedMotion) return;
    const supportsViewTimeline =
      typeof CSS !== 'undefined' &&
      typeof CSS.supports === 'function' &&
      CSS.supports('(animation-timeline: view()) and (animation-range: entry)');

    if (supportsViewTimeline) return;

    document.documentElement.classList.add('cs-scroll-fallback');

    const targets = document.querySelectorAll(
      '.apple-bento-card, .portfolio-timeline-item, .portfolio-edu-card, ' +
        '.apple-testimonial-card, .cs-section-header, .apple-pillars-box, .apple-contact-card, ' +
        '.project-hero-card, .cert-bundle-card, .cert-sub-card, .cs-glass-card, .cs-stat-card, ' +
        '.cs-more-projects-section'
    );

    if (!targets.length || !('IntersectionObserver' in window)) {
      targets.forEach((el) => el.classList.add('in-view'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in-view');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -40px 0px' }
    );

    targets.forEach((el) => {
      if (el.closest('#section-hero') || el.closest('#section-profile')) {
        el.classList.add('in-view');
      } else {
        observer.observe(el);
      }
    });
  }

  if (prefersReducedMotion) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        dispatchDismissed();
        initScrollRevealFallback();
      }, { once: true });
    } else {
      dispatchDismissed();
      initScrollRevealFallback();
    }
    return;
  }

  // Activate lock immediately before first paint
  document.documentElement.classList.add('preloader-active');

  function mountPreloader() {
    if (preloaderMounted || !document.body) return false;
    preloaderMounted = true;
    document.body.classList.add('preloader-active');

    let el = document.getElementById('cs-preloader');
    if (!el) {
      const temp = document.createElement('div');
      temp.innerHTML = buildPreloaderHtml().trim();
      el = temp.firstElementChild;
      if (el) {
        document.body.insertBefore(el, document.body.firstChild);
      }
    }

    startProgressLoop();
    return true;
  }

  function finishPreloader() {
    if (dismissed) return;
    dismissed = true;
    cancelAnimationFrame(rafId);

    const fillEl = document.getElementById('cs-preloader-fill');
    const preloaderEl = document.getElementById('cs-preloader');

    if (fillEl) fillEl.style.transform = 'scaleX(1)';

    if (!preloaderEl) {
      dispatchDismissed();
      return;
    }

    // Beat at 100% then split shutters open
    setTimeout(() => {
      preloaderEl.classList.add('is-leaving');
      dispatchDismissed();

      setTimeout(() => {
        if (preloaderEl.parentNode) {
          preloaderEl.parentNode.removeChild(preloaderEl);
        }
      }, 720);
    }, 80);
  }

  function startProgressLoop() {
    const fillEl = document.getElementById('cs-preloader-fill');

    // Crisp minimum display (~480ms), hard cap (~950ms) so page reveals fast
    setTimeout(() => {
      minDurationMet = true;
      if (document.readyState !== 'loading') pageReady = true;
      if (pageReady) targetProgress = 100;
    }, 480);

    setTimeout(() => {
      if (!dismissed) {
        pageReady = true;
        minDurationMet = true;
        targetProgress = 100;
        finishPreloader();
      }
    }, 950);

    function tick() {
      if (dismissed) return;

      if (document.readyState === 'interactive' && targetProgress < 75) {
        targetProgress = 75;
      }
      if (document.readyState === 'complete' || (minDurationMet && document.readyState !== 'loading')) {
        pageReady = true;
        targetProgress = minDurationMet ? 100 : 88;
      }

      const step = Math.max(1.8, (targetProgress - progress) * 0.24);
      progress = Math.min(targetProgress, progress + step);

      const rounded = Math.round(progress);
      if (fillEl) fillEl.style.transform = `scaleX(${(rounded / 100).toFixed(3)})`;

      if (rounded >= 100 && minDurationMet && pageReady) {
        finishPreloader();
        return;
      }

      rafId = requestAnimationFrame(tick);
    }

    rafId = requestAnimationFrame(tick);
  }

  // Mount as soon as <body> appears
  if (!mountPreloader() && typeof MutationObserver !== 'undefined') {
    const bodyObserver = new MutationObserver(() => {
      if (mountPreloader()) {
        bodyObserver.disconnect();
      }
    });
    bodyObserver.observe(document.documentElement, { childList: true });
  }

  window.addEventListener('load', () => {
    pageReady = true;
    if (minDurationMet) targetProgress = 100;
  }, { once: true });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      mountPreloader();
      initScrollRevealFallback();
    }, { once: true });
  } else {
    mountPreloader();
    initScrollRevealFallback();
  }
})();
