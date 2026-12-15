/**
 * BENYAMIN NAMTALASHVILI — COMPACT LIQUID INVERSION CURSOR
 * - Small, restrained cursor footprint (10px core / 26px liquid lens)
 * - Uses mix-blend-mode: difference with pure #FFFFFF fill so it creates
 *   a liquid black inversion effect over light backgrounds and flips white over dark sections.
 * - Velocity-based liquid stretch (squash & stretch along movement vector)
 * - Disabled on touch/coarse pointers and prefers-reduced-motion.
 */
(function () {
  'use strict';

  const isFinePointer = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!isFinePointer || prefersReduced) return;

  function initLiquidCursor() {
    if (document.getElementById('liquidCursorLens')) return;

    const lens = document.createElement('div');
    lens.id = 'liquidCursorLens';
    lens.className = 'liquid-cursor-lens';
    lens.setAttribute('aria-hidden', 'true');

    const core = document.createElement('div');
    core.id = 'liquidCursorCore';
    core.className = 'liquid-cursor-core';
    core.setAttribute('aria-hidden', 'true');

    document.body.appendChild(lens);
    document.body.appendChild(core);
    document.documentElement.classList.add('has-liquid-cursor');

    let mouseX = -100, mouseY = -100;
    let lensX = -100, lensY = -100;
    let velX = 0, velY = 0;
    let visible = false;
    let hovering = false;
    let pressing = false;
    let rafId = null;

    const INTERACTIVE_SEL = 'a, button, [role="button"], .portfolio-card-item, .featured-card, .case-study-page-card, input, textarea, select, summary';

    function onMove(e) {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!visible) {
        visible = true;
        lensX = mouseX;
        lensY = mouseY;
        lens.classList.add('is-visible');
        core.classList.add('is-visible');
      }
      core.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%) scale(${pressing ? 0.72 : hovering ? 0.55 : 1})`;
      if (!rafId) rafId = requestAnimationFrame(tick);
    }

    function onLeave() {
      visible = false;
      lens.classList.remove('is-visible');
      core.classList.remove('is-visible');
    }

    function onOver(e) {
      if (e.target && e.target.closest && e.target.closest(INTERACTIVE_SEL)) {
        hovering = true;
        lens.classList.add('is-hovering');
      }
    }

    function onOut(e) {
      const related = e.relatedTarget;
      if (!related || !(related.closest && related.closest(INTERACTIVE_SEL))) {
        hovering = false;
        lens.classList.remove('is-hovering');
      }
    }

    function onDown() {
      pressing = true;
      lens.classList.add('is-pressing');
      core.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%) scale(0.72)`;
    }

    function onUp() {
      pressing = false;
      lens.classList.remove('is-pressing');
      core.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%) scale(${hovering ? 0.55 : 1})`;
    }

    function tick() {
      const dx = mouseX - lensX;
      const dy = mouseY - lensY;
      lensX += dx * 0.18;
      lensY += dy * 0.18;
      velX = dx;
      velY = dy;

      const speed = Math.min(Math.hypot(velX, velY), 42);
      const angle = Math.atan2(velY, velX) * (180 / Math.PI);
      const stretch = 1 + (speed / 42) * 0.42;
      const squash = 1 / Math.sqrt(stretch);
      const baseScale = pressing ? 0.82 : hovering ? 1.55 : 1;

      lens.style.transform =
        `translate3d(${lensX}px, ${lensY}px, 0) translate(-50%, -50%) rotate(${angle}deg) scale(${(stretch * baseScale).toFixed(3)}, ${(squash * baseScale).toFixed(3)})`;

      if (Math.abs(dx) > 0.08 || Math.abs(dy) > 0.08) {
        rafId = requestAnimationFrame(tick);
      } else {
        lens.style.transform =
          `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%) scale(${baseScale}, ${baseScale})`;
        rafId = null;
      }
    }

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave, { passive: true });
    document.addEventListener('pointerover', onOver, { passive: true });
    document.addEventListener('pointerout', onOut, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLiquidCursor);
  } else {
    initLiquidCursor();
  }
})();
