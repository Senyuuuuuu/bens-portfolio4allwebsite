/**
 * BENYAMIN NAMTALASHVILI — DRAGGABLE BENTO CARDS & CAPABILITY PILLS
 * Powered by GSAP & GSAP Draggable
 * - Free 2D dragging for Bento Grid cards on Desktop/Laptop (>= 992px)
 * - Safe tactile dragging for capability pills across all screens
 * - Mobile/Tablet: Cards are static to guarantee 100% butter-smooth native vertical scrolling
 * - Zero-lag, 60fps tracking with elastic spring-back physics to origin (0, 0)
 */

(function () {
  'use strict';

  let draggableInstances = [];

  function killDraggables() {
    draggableInstances.forEach(instance => {
      if (instance && instance.kill) instance.kill();
    });
    draggableInstances = [];
  }

  function initDraggableCapabilities() {
    if (typeof gsap === 'undefined' || typeof Draggable === 'undefined') return;

    killDraggables();
    gsap.registerPlugin(Draggable);

    const isDesktop = window.innerWidth >= 992;

    // 1. Draggable Inner Capability & Stack Pills (All devices, with scroll-safe thresholds)
    const pills = document.querySelectorAll('.bento-pill-item, .stack-mini-pill');
    pills.forEach(pill => {
      const pillDraggable = Draggable.create(pill, {
        type: "x,y",
        edgeResistance: 0.35,
        zIndexBoost: true,
        dragClickables: false,
        minimumMovement: 8,
        onPress: function () {
          pill.classList.add('is-dragging');
          gsap.killTweensOf(pill);
          gsap.to(pill, {
            scale: 1.1,
            boxShadow: "0 16px 36px rgba(255, 94, 0, 0.42)",
            borderColor: "#FF5E00",
            duration: 0.15,
            ease: "power2.out"
          });
        },
        onDragEnd: function () {
          const self = this;
          gsap.to(pill, {
            x: 0,
            y: 0,
            scale: 1,
            boxShadow: "0 0 0 rgba(0, 0, 0, 0)",
            borderColor: "",
            duration: 0.65,
            ease: "elastic.out(1, 0.4)",
            onUpdate: function () {
              self.update();
            },
            onComplete: function () {
              pill.classList.remove('is-dragging');
              gsap.set(pill, { clearProps: "scale,boxShadow,borderColor,zIndex" });
              self.update();
            }
          });
        }
      })[0];

      if (pillDraggable) draggableInstances.push(pillDraggable);
    });

    // 2. Bento Grid Cards Dragging — Desktop/Laptop only (>= 992px)
    // On mobile and tablet (< 992px), cards stay firmly seated in the layout
    // so mobile vertical page scrolling remains completely unobstructed!
    if (isDesktop) {
      const bentoCards = document.querySelectorAll('.capabilities-bento-grid .bento-card');
      bentoCards.forEach(card => {
        const cardDraggable = Draggable.create(card, {
          type: "x,y",
          edgeResistance: 0.35,
          zIndexBoost: true,
          dragClickables: false,
          minimumMovement: 10,
          cancel: ".bento-pill-item, .stack-mini-pill, a, button, input, textarea, .bento-live-stage, .bento-author-avatar, .live-interactive, .figma-tag",
          onPress: function () {
            card.classList.add('is-dragging');
            gsap.killTweensOf(card);
            gsap.to(card, {
              scale: 1.02,
              boxShadow: "0 28px 60px rgba(0, 40, 80, 0.18), 0 8px 24px rgba(255, 94, 0, 0.25)",
              duration: 0.15,
              ease: "power2.out"
            });
          },
          onDragEnd: function () {
            const self = this;
            gsap.to(card, {
              x: 0,
              y: 0,
              scale: 1,
              boxShadow: "0 12px 32px rgba(0, 40, 80, 0.06)",
              duration: 0.7,
              ease: "elastic.out(1, 0.45)",
              onUpdate: function () {
                self.update();
              },
              onComplete: function () {
                card.classList.remove('is-dragging');
                gsap.set(card, { clearProps: "zIndex" });
                self.update();
              }
            });
          }
        })[0];

        if (cardDraggable) draggableInstances.push(cardDraggable);
      });
    } else {
      // Clear any remaining transform styles on mobile
      document.querySelectorAll('.capabilities-bento-grid .bento-card').forEach(card => {
        gsap.set(card, { clearProps: "transform,x,y,scale,zIndex" });
      });
    }
  }

  // Handle window resize dynamically
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(initDraggableCapabilities, 250);
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initDraggableCapabilities);
  } else {
    initDraggableCapabilities();
  }
})();
