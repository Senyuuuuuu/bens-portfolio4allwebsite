/**
 * BENYAMIN NAMTALASHVILI — DRAGGABLE BENTO CARDS & CAPABILITY PILLS
 * Powered by GSAP & GSAP Draggable
 * - Preserves exact visual styling on hover & rest
 * - Suppresses CSS transition/hover transform fighting during drag
 * - Free 2D dragging for Bento Grid cards on Desktop/Laptop (>= 992px)
 * - Clean elastic spring-back to origin (0, 0)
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

    const hasFinePointer = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
    const isDesktop = hasFinePointer || window.innerWidth >= 992;

    // 1. Draggable Inner Capability & Stack Pills (Desktop; touch-safe on mobile)
    const pills = document.querySelectorAll('.bento-pill-item, .stack-mini-pill');
    pills.forEach(pill => {
      if (!isDesktop) {
        gsap.set(pill, { clearProps: 'transform,x,y,scale,zIndex' });
        return;
      }

      const pillDraggable = Draggable.create(pill, {
        type: 'x,y',
        edgeResistance: 0.25,
        zIndexBoost: true,
        dragClickables: true,
        minimumMovement: 4,
        onPress: function () {
          gsap.killTweensOf(pill);
          pill.classList.add('is-dragging');
        },
        onDragStart: function () {
          document.body.classList.add('is-dragging-active');
          gsap.to(pill, {
            scale: 1.08,
            boxShadow: '0 16px 36px rgba(255, 94, 0, 0.36)',
            borderColor: '#FF5E00',
            duration: 0.14,
            ease: 'power2.out',
            overwrite: 'auto'
          });
        },
        onRelease: function () {
          if (!this.isDragging) {
            pill.classList.remove('is-dragging');
          }
        },
        onDragEnd: function () {
          const self = this;
          document.body.classList.remove('is-dragging-active');
          gsap.to(pill, {
            x: 0,
            y: 0,
            scale: 1,
            duration: 0.62,
            ease: 'elastic.out(1, 0.42)',
            overwrite: 'auto',
            onUpdate: function () {
              self.update();
            },
            onComplete: function () {
              pill.classList.remove('is-dragging');
              gsap.set(pill, { clearProps: 'x,y,scale,transform,boxShadow,borderColor,zIndex' });
              self.update();
            }
          });
        }
      })[0];

      if (pillDraggable) draggableInstances.push(pillDraggable);
    });

    // 2. Bento Grid Cards Dragging — Desktop/Laptop only (>= 992px)
    const bentoCards = document.querySelectorAll('.capabilities-bento-grid .bento-card');
    if (isDesktop) {
      bentoCards.forEach(card => {
        const cardDraggable = Draggable.create(card, {
          type: 'x,y',
          edgeResistance: 0.28,
          zIndexBoost: true,
          dragClickables: false,
          minimumMovement: 6,
          cancel: '.bento-pill-item, .stack-mini-pill, a, button, input, textarea, .bento-live-stage, .bento-author-avatar, .live-interactive',
          onPress: function () {
            gsap.killTweensOf(card);
            card.classList.add('is-dragging');
          },
          onDragStart: function () {
            document.body.classList.add('is-dragging-active');
            gsap.to(card, {
              scale: 1.015,
              duration: 0.15,
              ease: 'power2.out',
              overwrite: 'auto'
            });
          },
          onRelease: function () {
            if (!this.isDragging) {
              card.classList.remove('is-dragging');
            }
          },
          onDragEnd: function () {
            const self = this;
            document.body.classList.remove('is-dragging-active');
            gsap.to(card, {
              x: 0,
              y: 0,
              scale: 1,
              duration: 0.68,
              ease: 'elastic.out(1, 0.45)',
              overwrite: 'auto',
              onUpdate: function () {
                self.update();
              },
              onComplete: function () {
                card.classList.remove('is-dragging');
                gsap.set(card, { clearProps: 'x,y,scale,transform,zIndex' });
                self.update();
              }
            });
          }
        })[0];

        if (cardDraggable) draggableInstances.push(cardDraggable);
      });
    } else {
      bentoCards.forEach(card => {
        gsap.set(card, { clearProps: 'transform,x,y,scale,zIndex' });
      });
    }
  }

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
