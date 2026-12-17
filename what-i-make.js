/**
 * BENYAMIN NAMTALASHVILI — "WHAT I MAKE" HORIZONTAL SCROLL-PIN ENGINE
 * Pins the 3-card service canvas on desktop while scrolling down so the
 * cards glide smoothly sideways from 01 (UI/UX Design) -> 02 (Web Dev) -> 03 (Brand Design).
 */
(function () {
  'use strict';

  function initWhatIMakeScroll() {
    const section = document.getElementById('whatIMakeSection');
    const pinWrap = document.getElementById('whatIMakePin');
    const track = document.getElementById('whatIMakeTrack');
    if (!section || !pinWrap || !track) return;
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;

    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    gsap.registerPlugin(ScrollTrigger);

    const mm = gsap.matchMedia();
    mm.add('(min-width: 900px)', () => {
      const getScrollDist = () => {
        const dist = track.scrollWidth - pinWrap.clientWidth;
        return dist > 0 ? dist : 0;
      };

      const tween = gsap.to(track, {
        x: () => -getScrollDist(),
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          pin: pinWrap,
          pinType: 'fixed',
          start: 'top top',
          end: () => `+=${Math.max(getScrollDist() * 1.15, 2000)}`,
          scrub: 0.75,
          invalidateOnRefresh: true,
          anticipatePin: 1
        }
      });

      return () => {
        if (tween.scrollTrigger) tween.scrollTrigger.kill();
        tween.kill();
        gsap.set(track, { clearProps: 'transform' });
      };
    });
  }

  function scheduleRefresh() {
    if (typeof ScrollTrigger === 'undefined') return;
    window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => ScrollTrigger.refresh());
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      initWhatIMakeScroll();
      scheduleRefresh();
    });
  } else {
    initWhatIMakeScroll();
    scheduleRefresh();
  }
})();
