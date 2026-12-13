/**
 * BENYAMIN NAMTALASHVILI — APPLE FLUID INFINITE CAROUSEL ENGINE
 * Smooth zero-jitter infinite marquee, lag-free drag capsule tracking,
 * scroll-safe wheel/touch passthrough, and clean hover/drag state isolation.
 */

(function () {
  'use strict';

  function initAppleFluidCarousel() {
    const viewport = document.getElementById('featuredCarouselViewport');
    const track = document.getElementById('featuredCarouselTrack');

    if (!viewport || !track) return;

    const cards = Array.from(track.querySelectorAll('.featured-card'));
    if (cards.length === 0) return;

    // Clone cards once for seamless infinite wrapping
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
        setW += cards[i].getBoundingClientRect().width + gap;
      }
      if (setW > 0) {
        singleSetWidth = setW;
      }
    }

    calculateDimensions();
    window.addEventListener('resize', calculateDimensions, { passive: true });
    window.addEventListener('load', calculateDimensions, { passive: true });

    // Recalculate accurately as lazy images decode or card aspect dimensions settle
    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(() => calculateDimensions());
      ro.observe(track);
      cards.forEach(c => ro.observe(c));
    }
    track.querySelectorAll('img').forEach(img => {
      if (!img.complete) {
        img.addEventListener('load', calculateDimensions, { once: true, passive: true });
      }
    });

    // =========================================================================
    // STATE & PHYSICS CONSTANTS
    // =========================================================================
    let currentX = 0;
    let targetX = 0;
    let isDragging = false;
    let isPointerDown = false;
    let isTouchDrag = false;
    let hasMovedDrag = false;
    let gestureIntent = null; // null | 'horizontal' | 'vertical'
    let pointerStartX = 0;
    let pointerStartY = 0;
    let lastPointerX = 0;
    let velocity = 0;
    let isHovered = false;
    let isOverCarousel = false;
    let autoGlideSpeed = -0.5;

    const historyLength = 5;
    const posHistory = [];
    const timeHistory = [];

    // =========================================================================
    // CUSTOM CURSOR TRACKING (HOVER DRAG CAPSULE) - DESKTOP ONLY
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
    let lastClientX = -100;
    let lastClientY = -100;

    function updateCapsulePos(x, y) {
      if (!activeBadge) return;
      lastClientX = x;
      lastClientY = y;
      activeBadge.style.setProperty('--x', `${x}px`);
      activeBadge.style.setProperty('--y', `${y}px`);
    }

    function hideCapsule() {
      if (!activeBadge) return;
      activeBadge.classList.remove('is-active', 'is-pressed');
    }

    if (!isTouchOnly && activeBadge) {
      viewport.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'touch') return;
        isOverCarousel = true;
        isHovered = true;
        updateCapsulePos(e.clientX, e.clientY);
        activeBadge.classList.add('is-active');
      });

      window.addEventListener('pointermove', (e) => {
        lastClientX = e.clientX;
        lastClientY = e.clientY;
        if (!isOverCarousel && !isDragging) return;
        updateCapsulePos(e.clientX, e.clientY);
      }, { passive: true });

      viewport.addEventListener('pointerleave', (e) => {
        if (e.pointerType === 'touch') return;
        isOverCarousel = false;
        if (!isDragging) {
          isHovered = false;
          hideCapsule();
        }
      });

      // Clear orphan drag capsule if the user scrolls the viewport away from the carousel
      window.addEventListener('scroll', () => {
        if (isDragging || !isOverCarousel) return;
        if (lastClientX >= 0 && lastClientY >= 0) {
          const rect = viewport.getBoundingClientRect();
          const stillInside =
            lastClientX >= rect.left &&
            lastClientX <= rect.right &&
            lastClientY >= rect.top &&
            lastClientY <= rect.bottom;
          if (!stillInside) {
            isOverCarousel = false;
            isHovered = false;
            hideCapsule();
          }
        }
      }, { passive: true });
    }

    // =========================================================================
    // POINTER & TOUCH GESTURE ENGINE
    // =========================================================================
    let touchPauseTimer = null;
    let pointerCaptured = false;
    let activePointerId = null;

    viewport.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;

      isPointerDown = true;
      isDragging = false;
      hasMovedDrag = false;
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

      if (!isTouchOnly && activeBadge && e.pointerType !== 'touch') {
        updateCapsulePos(e.clientX, e.clientY);
        activeBadge.classList.add('is-pressed');
      }
    });

    window.addEventListener('pointermove', (e) => {
      if (!isPointerDown || (activePointerId !== null && e.pointerId !== activePointerId)) return;

      const currentClientX = e.clientX;
      const currentClientY = e.clientY;
      const now = performance.now();
      const deltaX = currentClientX - pointerStartX;
      const deltaY = currentClientY - pointerStartY;

      if (gestureIntent === null) {
        const absX = Math.abs(deltaX);
        const absY = Math.abs(deltaY);
        if (absX < 5 && absY < 5) return;

        if (isTouchDrag && absY >= absX) {
          gestureIntent = 'vertical';
          isPointerDown = false;
          isDragging = false;
          return;
        }

        if (absX > 5 && (absX >= absY || !isTouchDrag)) {
          gestureIntent = 'horizontal';
          isDragging = true;
          hasMovedDrag = true;
          isHovered = true;
          lastPointerX = currentClientX;
          viewport.classList.add('is-dragging');
          document.body.classList.add('is-dragging-active');
          try {
            viewport.setPointerCapture(e.pointerId);
            pointerCaptured = true;
          } catch (err) {}
        } else {
          return;
        }
      }

      if (gestureIntent !== 'horizontal' || !isDragging) return;

      const stepX = currentClientX - lastPointerX;
      lastPointerX = currentClientX;

      targetX += stepX;
      currentX += stepX;

      posHistory.push(currentClientX);
      timeHistory.push(now);
      if (posHistory.length > historyLength) {
        posHistory.shift();
        timeHistory.shift();
      }
    }, { passive: true });

    function endDrag(e) {
      if (!isTouchOnly && activeBadge) {
        activeBadge.classList.remove('is-pressed');
      }

      if (!isPointerDown && !isDragging) {
        if (!isOverCarousel && !isTouchOnly) {
          isHovered = false;
          hideCapsule();
        }
        return;
      }

      const wasActiveDrag = isDragging;
      isPointerDown = false;
      isDragging = false;
      gestureIntent = null;
      viewport.classList.remove('is-dragging');
      document.body.classList.remove('is-dragging-active');

      if (pointerCaptured && activePointerId !== null) {
        try {
          viewport.releasePointerCapture(activePointerId);
        } catch (err) {}
        pointerCaptured = false;
      }
      activePointerId = null;

      if (wasActiveDrag) {
        if (posHistory.length >= 2) {
          const firstPos = posHistory[0];
          const lastPos = posHistory[posHistory.length - 1];
          const firstTime = timeHistory[0];
          const lastTime = timeHistory[timeHistory.length - 1];
          const dt = Math.max(16, lastTime - firstTime);
          velocity = (lastPos - firstPos) / dt;
        } else {
          velocity = 0;
        }

        if (Math.abs(velocity) > 0.08) {
          const flingThrow = Math.max(-1100, Math.min(1100, velocity * 380));
          targetX += flingThrow;
        }

        isHovered = true;
        clearTimeout(touchPauseTimer);
        touchPauseTimer = setTimeout(() => {
          if (!isOverCarousel) {
            isHovered = false;
          }
        }, isTouchDrag ? 2200 : 1200);

        setTimeout(() => {
          hasMovedDrag = false;
        }, 60);
      }

      if (!isOverCarousel && !isTouchOnly) {
        hideCapsule();
      }
    }

    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);

    // =========================================================================
    // SAFE WHEEL & TRACKPAD PAN — NEVER BLOCKS VERTICAL PAGE SCROLL
    // =========================================================================
    viewport.addEventListener('wheel', (e) => {
      const isShift = e.shiftKey;
      const isDominantHorizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.15 && Math.abs(e.deltaX) > 4;

      if (isShift || isDominantHorizontal) {
        const delta = isShift ? (e.deltaY || e.deltaX) : e.deltaX;
        e.preventDefault();
        targetX -= delta * 1.1;
        isHovered = true;
        clearTimeout(touchPauseTimer);
        touchPauseTimer = setTimeout(() => {
          if (!isOverCarousel) isHovered = false;
        }, 1400);
      }
    }, { passive: false });

    // Prevent dragging from triggering accidental clicks
    track.addEventListener('click', (e) => {
      if (hasMovedDrag) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);

    // =========================================================================
    // 60FPS HARDWARE-COMPOSITED LOOP (ZERO 3D/2D FLIPPING ON SCROLL)
    // =========================================================================
    let lastFrameTime = performance.now();
    let isCarouselVisible = false;
    let carouselRafId = null;

    function renderLoop(now) {
      const dt = Math.min(32, now - lastFrameTime);
      lastFrameTime = now;

      if (!isDragging && !isHovered) {
        targetX += autoGlideSpeed * (dt / 16.67);
      }

      const lerpFactor = isDragging ? 0.42 : 0.1;
      currentX += (targetX - currentX) * lerpFactor;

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

      track.style.transform = `translate3d(${currentX.toFixed(2)}px, 0, 0)`;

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
            calculateDimensions();
            lastFrameTime = performance.now();
            if (!carouselRafId) carouselRafId = requestAnimationFrame(renderLoop);
          } else {
            if (carouselRafId) {
              cancelAnimationFrame(carouselRafId);
              carouselRafId = null;
            }
          }
        });
      }, { threshold: 0.02 });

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
