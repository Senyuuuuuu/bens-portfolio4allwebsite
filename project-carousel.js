/**
 * BENYAMIN NAMTALASHVILI — APPLE FLUID INFINITE CAROUSEL ENGINE
 * Principles: Apple Fluid Interfaces (WWDC), Zero-Latency Momentum, Scroll Isolation
 * Features: Native aspect-ratio support, Infinite Wrap without modulo snapping,
 *           Native Vertical Page Scroll Passthrough, Incremental Step Tracking
 */

(function () {
  'use strict';

  function initAppleFluidCarousel() {
    const viewport = document.getElementById('featuredCarouselViewport');
    const track = document.getElementById('featuredCarouselTrack');

    if (!viewport || !track) return;

    const cards = Array.from(track.querySelectorAll('.featured-card'));
    if (cards.length === 0) return;

    // Clone cards once to guarantee seamless infinite wrapping buffer
    const cardCount = cards.length;
    for (let i = 0; i < cardCount; i++) {
      const clone = cards[i].cloneNode(true);
      clone.setAttribute('data-clone', 'true');
      track.appendChild(clone);
    }

    let singleSetWidth = 0;

    function calculateDimensions() {
      const gap = parseFloat(window.getComputedStyle(track).gap) || 32;
      let setW = 0;
      for (let i = 0; i < cardCount; i++) {
        setW += cards[i].offsetWidth + gap;
      }
      singleSetWidth = setW;
    }

    calculateDimensions();
    window.addEventListener('resize', calculateDimensions);
    window.addEventListener('load', calculateDimensions);
    setTimeout(calculateDimensions, 250);

    // =========================================================================
    // STATE & PHYSICS CONSTANTS
    // =========================================================================
    let currentX = 0;
    let targetX = 0;
    let isDragging = false;
    let isPointerDown = false;
    let isTouchDrag = false;
    let gestureIntent = null; // null | 'horizontal' | 'vertical'
    let pointerStartX = 0;
    let pointerStartY = 0;
    let lastPointerX = 0;
    let velocity = 0;
    let isHovered = false;
    let isPageScrolling = false;
    let scrollPauseTimer = null;
    let autoGlideSpeed = -0.45; // Subtle auto-drift when idle

    // History buffer for velocity smoothing
    const historyLength = 5;
    const posHistory = [];
    const timeHistory = [];

    // Pause auto-glide & 3D transforms while the page is being scrolled vertically
    window.addEventListener('scroll', () => {
      isPageScrolling = true;
      clearTimeout(scrollPauseTimer);
      scrollPauseTimer = setTimeout(() => {
        isPageScrolling = false;
      }, 120);
    }, { passive: true });

    // =========================================================================
    // CUSTOM CURSOR TRACKING (HOVER DRAG CAPSULE COMPONENT) - DESKTOP ONLY
    // =========================================================================
    const CAPSULE_HTML = `
      <span class="capsule-chevron left">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>
      </span>
      <span class="capsule-pulse-dot"></span>
      <span class="capsule-label">DRAG TO EXPLORE</span>
      <span class="capsule-chevron right">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
      </span>
    `;

    let activeBadge = document.getElementById('carouselDragCapsule');
    if (!activeBadge) {
      activeBadge = document.createElement('div');
      activeBadge.id = 'carouselDragCapsule';
      activeBadge.className = 'carousel-drag-capsule';
      activeBadge.innerHTML = CAPSULE_HTML;
      document.body.appendChild(activeBadge);
    } else {
      activeBadge.innerHTML = CAPSULE_HTML;
    }

    const isTouchOnly = ('ontouchstart' in window && !window.matchMedia('(pointer: fine)').matches) || window.innerWidth < 992;

    if (!isTouchOnly && activeBadge) {
      let mouseX = -100;
      let mouseY = -100;
      let isOverCarousel = false;

      viewport.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'touch') return;
        isHovered = true;
        isOverCarousel = true;
        mouseX = e.clientX;
        mouseY = e.clientY;
        activeBadge.style.left = `${mouseX}px`;
        activeBadge.style.top = `${mouseY}px`;
        activeBadge.classList.add('is-active');
      });

      window.addEventListener('pointermove', (e) => {
        if (!isOverCarousel && !isDragging) return;
        mouseX = e.clientX;
        mouseY = e.clientY;
        activeBadge.style.left = `${mouseX}px`;
        activeBadge.style.top = `${mouseY}px`;
      }, { passive: true });

      viewport.addEventListener('pointerleave', (e) => {
        if (e.pointerType === 'touch') return;
        isOverCarousel = false;
        if (!isDragging) {
          isHovered = false;
          activeBadge.classList.remove('is-active', 'is-pressed');
        }
      });

      viewport.addEventListener('pointerdown', (e) => {
        if (e.pointerType !== 'touch') {
          activeBadge.classList.add('is-pressed');
        }
      });

      window.addEventListener('pointerup', () => {
        activeBadge.classList.remove('is-pressed');
        if (!isOverCarousel) {
          isHovered = false;
          activeBadge.classList.remove('is-active');
        }
      });
    }

    // =========================================================================
    // ROCK-SOLID POINTER & TOUCH GESTURE ENGINE (INCREMENTAL STEP TRACKING)
    // =========================================================================
    let touchPauseTimer = null;
    let pointerCaptured = false;
    let activePointerId = null;

    viewport.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;

      isPointerDown = true;
      isDragging = false;
      gestureIntent = null;
      isTouchDrag = (e.pointerType === 'touch' || e.pointerType === 'pen');

      pointerStartX = e.clientX;
      pointerStartY = e.clientY;
      lastPointerX = e.clientX;
      activePointerId = e.pointerId;
      pointerCaptured = false;

      velocity = 0;
      posHistory.length = 0;
      timeHistory.length = 0;
      posHistory.push(e.clientX);
      timeHistory.push(performance.now());
    });

    viewport.addEventListener('pointermove', (e) => {
      if (!isPointerDown) return;

      const currentClientX = e.clientX;
      const currentClientY = e.clientY;
      const now = performance.now();
      const deltaX = currentClientX - pointerStartX;
      const deltaY = currentClientY - pointerStartY;

      // 1. Determine gesture intent if not decided yet
      if (gestureIntent === null) {
        const absX = Math.abs(deltaX);
        const absY = Math.abs(deltaY);

        // Filter tiny tremors
        if (absX < 6 && absY < 6) return;

        if (isTouchDrag && absY >= absX) {
          // Vertical swipe: let browser scroll webpage natively!
          gestureIntent = 'vertical';
          isPointerDown = false;
          isDragging = false;
          return;
        } else if (absX > 6 && (absX >= absY || !isTouchDrag)) {
          // Horizontal drag confirmed
          gestureIntent = 'horizontal';
          isDragging = true;
          isHovered = true;
          lastPointerX = currentClientX;
          try {
            viewport.setPointerCapture(e.pointerId);
            pointerCaptured = true;
          } catch (err) {}
        } else {
          return;
        }
      }

      if (gestureIntent !== 'horizontal' || !isDragging) return;

      // 2. Incremental step tracking — eliminates 100% of infinite wrap snaps!
      const stepX = currentClientX - lastPointerX;
      lastPointerX = currentClientX;

      targetX += stepX;
      currentX += stepX; // 1:1 direct finger/cursor lock

      posHistory.push(currentClientX);
      timeHistory.push(now);
      if (posHistory.length > historyLength) {
        posHistory.shift();
        timeHistory.shift();
      }
    });

    function endDrag(e) {
      if (!isPointerDown && !isDragging) return;

      const wasActiveDrag = isDragging;
      isPointerDown = false;
      isDragging = false;
      gestureIntent = null;

      if (pointerCaptured && activePointerId !== null) {
        try {
          viewport.releasePointerCapture(activePointerId);
        } catch (err) {}
        pointerCaptured = false;
      }
      activePointerId = null;

      if (wasActiveDrag) {
        // Momentum release velocity
        if (posHistory.length >= 2) {
          const firstPos = posHistory[0];
          const lastPos = posHistory[posHistory.length - 1];
          const firstTime = timeHistory[0];
          const lastTime = timeHistory[timeHistory.length - 1];
          const dt = Math.max(16, lastTime - firstTime);
          velocity = (lastPos - firstPos) / dt; // px/ms
        } else {
          velocity = 0;
        }

        // Fling momentum throw
        if (Math.abs(velocity) > 0.08) {
          const flingThrow = Math.max(-1200, Math.min(1200, velocity * 420));
          targetX += flingThrow;
        }

        // Pause auto-glide briefly so user can examine target card
        isHovered = true;
        clearTimeout(touchPauseTimer);
        touchPauseTimer = setTimeout(() => {
          isHovered = false;
        }, 3000);
      }
    }

    viewport.addEventListener('pointerup', endDrag);
    viewport.addEventListener('pointercancel', endDrag);

    // =========================================================================
    // SAFE WHEEL & TRACKPAD LISTENER — NEVER BLOCKS VERTICAL PAGE SCROLL
    // =========================================================================
    viewport.addEventListener('wheel', (e) => {
      const isShift = e.shiftKey;
      const isDominantHorizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.8 && Math.abs(e.deltaX) > 12;

      if (isShift || isDominantHorizontal) {
        const delta = isShift ? e.deltaY : e.deltaX;
        e.preventDefault();
        targetX -= delta * 1.05;
        isHovered = true;
        clearTimeout(touchPauseTimer);
        touchPauseTimer = setTimeout(() => {
          isHovered = false;
        }, 1800);
      }
      // On vertical scroll: DO NOT touch e.preventDefault(), let page scroll natively!
    }, { passive: false });

    // Prevent dragging from firing unintended link/button clicks
    track.addEventListener('click', (e) => {
      if (Math.abs(velocity) > 0.08 || posHistory.length > 2) {
        const totalTravel = Math.abs(posHistory[posHistory.length - 1] - posHistory[0]);
        if (totalTravel > 8) {
          e.preventDefault();
          e.stopPropagation();
        }
      }
    }, true);

    // =========================================================================
    // 60FPS FLUID TICKER WITH INFINITE MODULO & SCROLL HARMONY
    // =========================================================================
    let lastFrameTime = performance.now();
    let isCarouselVisible = false;
    let carouselRafId = null;

    function renderLoop(now) {
      const dt = Math.min(32, now - lastFrameTime);
      lastFrameTime = now;

      // Auto-glide drift when idle AND page is not being actively scrolled
      if (!isDragging && !isHovered && !isPageScrolling) {
        targetX += autoGlideSpeed * (dt / 16.67);
      }

      // Smooth Lerp Interpolation
      const lerpFactor = isDragging ? 0.35 : 0.085;
      currentX += (targetX - currentX) * lerpFactor;

      // Infinite Wrap Modulo (Seamless buffer wrap)
      if (singleSetWidth > 0) {
        while (currentX <= -singleSetWidth) {
          currentX += singleSetWidth;
          targetX += singleSetWidth;
        }
        while (currentX > 0) {
          currentX -= singleSetWidth;
          targetX -= singleSetWidth;
        }
      }

      // Transform update — simple 2D during page scroll to prevent compositor lag
      if (isPageScrolling) {
        track.style.transform = `translate3d(${currentX.toFixed(1)}px, 0, 0)`;
      } else {
        const frameSpeed = (targetX - currentX);
        const isHighVelocity = isDragging || Math.abs(frameSpeed) > 1.2;
        if (isHighVelocity) {
          const tiltAngle = Math.max(-2, Math.min(2, frameSpeed * 0.03));
          track.style.transform = `translate3d(${currentX.toFixed(1)}px, 0, 0) perspective(1200px) rotateY(${tiltAngle.toFixed(2)}deg)`;
        } else {
          track.style.transform = `translate3d(${currentX.toFixed(1)}px, 0, 0)`;
        }
      }

      if (isCarouselVisible) {
        carouselRafId = requestAnimationFrame(renderLoop);
      } else {
        carouselRafId = null;
      }
    }

    if ('IntersectionObserver' in window) {
      const carouselObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          isCarouselVisible = entry.isIntersecting;
          if (isCarouselVisible) {
            lastFrameTime = performance.now();
            if (!carouselRafId) carouselRafId = requestAnimationFrame(renderLoop);
          } else {
            if (carouselRafId) {
              cancelAnimationFrame(carouselRafId);
              carouselRafId = null;
            }
          }
        });
      }, { threshold: 0.05 });

      carouselObserver.observe(viewport);
    } else {
      isCarouselVisible = true;
      carouselRafId = requestAnimationFrame(renderLoop);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAppleFluidCarousel);
  } else {
    initAppleFluidCarousel();
  }
})();
