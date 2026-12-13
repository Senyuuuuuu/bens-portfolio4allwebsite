/**
 * BENYAMIN NAMTALASHVILI — INTERACTIVE FOOTER DOT GRID & PARTICLE WORDMARK ENGINE
 * Features:
 * 1. Interactive background dot matrix & constellation lines responding to cursor physics
 * 2. Hero-Typography ("Plus Jakarta Sans" B + "Playfair Display Italic" enyamin) Particle Wordmark
 *    with smooth mouse-repel dispersion and elastic spring return
 * 3. Automatic IntersectionObserver performance sleep (0% CPU when off-screen)
 */

(function () {
  'use strict';

  function initFooterInteractiveCanvas() {
    const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isTouchDevice = ('ontouchstart' in window && !window.matchMedia('(pointer: fine)').matches) || window.innerWidth <= 768;
    if (isTouchDevice || prefersReducedMotion) {
      return;
    }

    const footers = document.querySelectorAll('.designer-footer');
    if (!footers || footers.length === 0) return;

    footers.forEach(footer => {
      // =====================================================================
      // PART 1: BACKGROUND CONSTELLATION DOT MATRIX
      // =====================================================================
      let canvas = footer.querySelector('.footer-grid-canvas');
      if (!canvas) {
        canvas = document.createElement('canvas');
        canvas.className = 'footer-grid-canvas';
        footer.insertBefore(canvas, footer.firstChild);
      }

      const ctx = canvas.getContext('2d');
      let animationFrameId = null;
      let isVisible = false;
      let dots = [];

      let footerRect = { left: 0, top: 0, width: 0, height: 0 };
      let isRunning = false;

      const GRID_SPACING = 28;
      const HOVER_RADIUS = 130;
      const HOVER_RADIUS_SQ = HOVER_RADIUS * HOVER_RADIUS;
      const LINE_RADIUS = HOVER_RADIUS * 0.65;
      const LINE_RADIUS_SQ = LINE_RADIUS * LINE_RADIUS;
      const MAX_LINE_DIST_SQ = (GRID_SPACING * 1.5) * (GRID_SPACING * 1.5);
      const MAX_DISPLACEMENT = 14;

      const mouse = {
        x: -9999,
        y: -9999,
        active: false
      };

      function updateFooterRect() {
        const r = footer.getBoundingClientRect();
        footerRect.left = r.left + window.scrollX;
        footerRect.top = r.top + window.scrollY;
        footerRect.width = r.width;
        footerRect.height = r.height;
      }

      function resizeGrid() {
        updateFooterRect();
        const dpr = window.devicePixelRatio || 1;
        canvas.width = Math.round(footerRect.width * dpr);
        canvas.height = Math.round(footerRect.height * dpr);
        ctx.resetTransform ? ctx.resetTransform() : ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.scale(dpr, dpr);
        canvas.style.width = `${footerRect.width}px`;
        canvas.style.height = `${footerRect.height}px`;

        initDots(footerRect.width, footerRect.height);
        requestFrame();
      }

      function initDots(w, h) {
        dots = [];
        const cols = Math.ceil(w / GRID_SPACING);
        const rows = Math.ceil(h / GRID_SPACING);

        for (let r = 0; r <= rows; r++) {
          for (let c = 0; c <= cols; c++) {
            const originX = c * GRID_SPACING;
            const originY = r * GRID_SPACING;
            dots.push({
              originX,
              originY,
              x: originX,
              y: originY,
              baseAlpha: 0.12,
              alpha: 0.12,
              radius: 1.1
            });
          }
        }
      }

      function requestFrame() {
        if (isVisible && !isRunning) {
          isRunning = true;
          animationFrameId = requestAnimationFrame(renderGrid);
        }
      }

      footer.addEventListener('mouseenter', updateFooterRect, { passive: true });

      footer.addEventListener('mousemove', (e) => {
        mouse.x = e.pageX - footerRect.left;
        mouse.y = e.pageY - footerRect.top;
        mouse.active = true;
        requestFrame();
      }, { passive: true });

      footer.addEventListener('mouseleave', () => {
        mouse.active = false;
        mouse.x = -9999;
        mouse.y = -9999;
        requestFrame();
      });

      function renderGrid() {
        if (!isVisible) {
          isRunning = false;
          return;
        }

        ctx.clearRect(0, 0, footerRect.width, footerRect.height);

        let needsAnother = mouse.active;
        const hoveredDots = [];
        const activeNearDots = [];

        ctx.beginPath();
        for (let i = 0; i < dots.length; i++) {
          const d = dots[i];
          const dx = mouse.x - d.originX;
          const dy = mouse.y - d.originY;
          const distSq = dx * dx + dy * dy;

          let targetX = d.originX;
          let targetY = d.originY;
          let targetAlpha = d.baseAlpha;
          let targetRadius = 1.1;

          if (mouse.active && distSq < HOVER_RADIUS_SQ) {
            const dist = Math.sqrt(distSq);
            const force = 1 - dist / HOVER_RADIUS;
            const angle = Math.atan2(dy, dx);

            targetX = d.originX - Math.cos(angle) * (force * MAX_DISPLACEMENT);
            targetY = d.originY - Math.sin(angle) * (force * MAX_DISPLACEMENT);
            targetAlpha = d.baseAlpha + force * 0.85;
            targetRadius = 1.1 + force * 1.8;

            hoveredDots.push(d);
            if (distSq < LINE_RADIUS_SQ) {
              activeNearDots.push({ dot: d, distSq });
            }
          }

          const diffX = targetX - d.x;
          const diffY = targetY - d.y;
          const diffA = targetAlpha - d.alpha;

          if (Math.abs(diffX) > 0.05 || Math.abs(diffY) > 0.05 || Math.abs(diffA) > 0.01) {
            d.x += diffX * 0.15;
            d.y += diffY * 0.15;
            d.alpha += diffA * 0.18;
            needsAnother = true;
          } else {
            d.x = targetX;
            d.y = targetY;
            d.alpha = targetAlpha;
          }

          if (!mouse.active || distSq >= HOVER_RADIUS_SQ) {
            ctx.moveTo(d.x + d.radius, d.y);
            ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
          }
        }
        ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.shadowBlur = 0;
        ctx.fill();

        if (hoveredDots.length > 0) {
          for (let k = 0; k < hoveredDots.length; k++) {
            const hd = hoveredDots[k];
            ctx.beginPath();
            ctx.arc(hd.x, hd.y, hd.radius, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 107, 0, ${hd.alpha})`;
            ctx.shadowColor = 'rgba(255, 107, 0, 0.6)';
            ctx.shadowBlur = 8;
            ctx.fill();
          }
        }

        if (activeNearDots.length > 1) {
          ctx.shadowBlur = 0;
          for (let i = 0; i < activeNearDots.length; i++) {
            const item1 = activeNearDots[i];
            const d1 = item1.dot;
            const dist1 = Math.sqrt(item1.distSq);
            for (let j = i + 1; j < activeNearDots.length; j++) {
              const d2 = activeNearDots[j].dot;
              const ldx = d1.x - d2.x;
              const ldy = d1.y - d2.y;
              const ldistSq = ldx * ldx + ldy * ldy;
              if (ldistSq <= MAX_LINE_DIST_SQ) {
                ctx.beginPath();
                ctx.moveTo(d1.x, d1.y);
                ctx.lineTo(d2.x, d2.y);
                const lineAlpha = (1 - dist1 / LINE_RADIUS) * 0.25;
                ctx.strokeStyle = `rgba(255, 107, 0, ${lineAlpha})`;
                ctx.lineWidth = 0.75;
                ctx.stroke();
              }
            }
          }
        }

        if (needsAnother) {
          animationFrameId = requestAnimationFrame(renderGrid);
        } else {
          isRunning = false;
        }
      }

      // =====================================================================
      // PART 2: INTERACTIVE PARTICLE WORDMARK ("Benyamin" in Hero Fonts)
      // =====================================================================
      const wordmarkEl = footer.querySelector('.footer-massive-wordmark');
      let wmCanvas = null;
      let wmCtx = null;
      let wmParticles = [];
      let wmWidth = 0;
      let wmHeight = 0;
      let wmRafId = null;
      let wmRunning = false;

      const wmMouse = {
        x: -9999,
        y: -9999,
        active: false
      };

      const PAD_X = 64;
      const PAD_Y = 54;
      const REPEL_RADIUS = 115;
      const REPEL_RADIUS_SQ = REPEL_RADIUS * REPEL_RADIUS;

      function buildWordmarkParticles() {
        if (!wordmarkEl) return;

        const rect = wordmarkEl.getBoundingClientRect();
        if (rect.width < 100 || rect.height < 40) return;

        const orangeSpan = wordmarkEl.querySelector('.wordmark-orange');
        const whiteSpan = wordmarkEl.querySelector('.wordmark-white');
        const baseStyle = window.getComputedStyle(wordmarkEl);
        const fontSizePx = parseFloat(baseStyle.fontSize) || 180;

        const bFontFamily = orangeSpan ? window.getComputedStyle(orangeSpan).fontFamily : "'Plus Jakarta Sans', sans-serif";
        const wFontFamily = whiteSpan ? window.getComputedStyle(whiteSpan).fontFamily : "'Playfair Display', Georgia, serif";

        wmWidth = Math.ceil(rect.width + PAD_X * 2);
        wmHeight = Math.ceil(rect.height + PAD_Y * 2);

        if (!wmCanvas) {
          wmCanvas = document.createElement('canvas');
          wmCanvas.className = 'footer-wordmark-canvas';
          wordmarkEl.appendChild(wmCanvas);
          wmCtx = wmCanvas.getContext('2d');
        }

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        wmCanvas.width = Math.round(wmWidth * dpr);
        wmCanvas.height = Math.round(wmHeight * dpr);
        wmCanvas.style.width = `${wmWidth}px`;
        wmCanvas.style.height = `${wmHeight}px`;
        wmCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

        // Offscreen rasterization at CSS pixels for crisp particle sampling
        const off = document.createElement('canvas');
        off.width = wmWidth;
        off.height = wmHeight;
        const octx = off.getContext('2d');

        const bFont = `800 ${fontSizePx}px ${bFontFamily}`;
        const wFont = `italic 600 ${fontSizePx}px ${wFontFamily}`;

        octx.font = bFont;
        const bWidth = octx.measureText('B').width;
        octx.font = wFont;
        const wWidth = octx.measureText('enyamin').width;

        const totalTextWidth = bWidth + wWidth;
        const startX = (wmWidth - totalTextWidth) / 2;
        const baselineY = wmHeight / 2 + fontSizePx * 0.34;

        octx.textBaseline = 'alphabetic';
        octx.font = bFont;
        octx.fillStyle = '#FF5E00';
        octx.fillText('B', startX, baselineY);

        octx.font = wFont;
        octx.fillStyle = '#FFFFFF';
        octx.fillText('enyamin', startX + bWidth - fontSizePx * 0.015, baselineY);

        const imgData = octx.getImageData(0, 0, wmWidth, wmHeight).data;

        // Adaptive step keeps particle count smooth (~2200–3400 particles) across viewport sizes
        const areaEstimate = totalTextWidth * fontSizePx;
        const step = areaEstimate > 140000 ? 4 : 3;
        const pRadius = step === 4 ? 1.65 : 1.35;

        wmParticles = [];
        for (let y = 0; y < wmHeight; y += step) {
          for (let x = 0; x < wmWidth; x += step) {
            const idx = (y * wmWidth + x) * 4;
            const alpha = imgData[idx + 3];
            if (alpha > 110) {
              const r = imgData[idx];
              const g = imgData[idx + 1];
              const b = imgData[idx + 2];
              const isOrange = (r - b) > 80;
              wmParticles.push({
                ox: x,
                oy: y,
                x: x,
                y: y,
                vx: 0,
                vy: 0,
                r: pRadius,
                isOrange,
                baseAlpha: Math.min(1, alpha / 255),
                baseColor: isOrange ? '255, 94, 0' : '255, 255, 255'
              });
            }
          }
        }

        wordmarkEl.classList.add('has-particle-canvas');
        requestWordmarkFrame();
      }

      function requestWordmarkFrame() {
        if (isVisible && !wmRunning && wmParticles.length > 0) {
          wmRunning = true;
          wmRafId = requestAnimationFrame(renderWordmark);
        }
      }

      function renderWordmark() {
        if (!isVisible || !wmCtx) {
          wmRunning = false;
          return;
        }

        wmCtx.clearRect(0, 0, wmWidth, wmHeight);

        let moving = wmMouse.active;

        for (let i = 0; i < wmParticles.length; i++) {
          const p = wmParticles[i];

          if (wmMouse.active) {
            const dx = p.x - wmMouse.x;
            const dy = p.y - wmMouse.y;
            const distSq = dx * dx + dy * dy;

            if (distSq < REPEL_RADIUS_SQ && distSq > 0.01) {
              const dist = Math.sqrt(distSq);
              const force = Math.pow(1 - dist / REPEL_RADIUS, 1.6) * 26;
              const angle = Math.atan2(dy, dx);
              p.vx += Math.cos(angle) * force * 0.42;
              p.vy += Math.sin(angle) * force * 0.42;
              moving = true;
            }
          }

          // Elastic spring attraction back to letter origin
          const springX = (p.ox - p.x) * 0.09;
          const springY = (p.oy - p.y) * 0.09;

          p.vx = (p.vx + springX) * 0.78;
          p.vy = (p.vy + springY) * 0.78;

          p.x += p.vx;
          p.y += p.vy;

          const disp = Math.abs(p.ox - p.x) + Math.abs(p.oy - p.y);
          if (disp > 0.15 || Math.abs(p.vx) > 0.08 || Math.abs(p.vy) > 0.08) {
            moving = true;
          } else {
            p.x = p.ox;
            p.y = p.oy;
            p.vx = 0;
            p.vy = 0;
          }

          // Draw particle (subtle warm flare when displaced away from cursor)
          if (disp > 2.5 && !p.isOrange) {
            const blend = Math.min(1, disp / 36);
            const rg = Math.round(255 - blend * 90);
            const rb = Math.round(255 - blend * 200);
            wmCtx.fillStyle = `rgba(255, ${rg}, ${rb}, ${p.baseAlpha})`;
          } else {
            wmCtx.fillStyle = `rgba(${p.baseColor}, ${p.baseAlpha})`;
          }

          wmCtx.beginPath();
          wmCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          wmCtx.fill();
        }

        if (moving) {
          wmRafId = requestAnimationFrame(renderWordmark);
        } else {
          wmRunning = false;
        }
      }

      if (wordmarkEl) {
        footer.addEventListener('mousemove', (e) => {
          if (!wmCanvas) return;
          const cRect = wmCanvas.getBoundingClientRect();
          wmMouse.x = e.clientX - cRect.left;
          wmMouse.y = e.clientY - cRect.top;
          wmMouse.active = (
            wmMouse.x >= -REPEL_RADIUS &&
            wmMouse.x <= wmWidth + REPEL_RADIUS &&
            wmMouse.y >= -REPEL_RADIUS &&
            wmMouse.y <= wmHeight + REPEL_RADIUS
          );
          if (wmMouse.active) requestWordmarkFrame();
        }, { passive: true });

        footer.addEventListener('mouseleave', () => {
          wmMouse.active = false;
          wmMouse.x = -9999;
          wmMouse.y = -9999;
          requestWordmarkFrame();
        });
      }

      function initWordmarkAfterFonts() {
        if (document.fonts && document.fonts.ready) {
          document.fonts.ready.then(() => {
            requestAnimationFrame(buildWordmarkParticles);
          });
        } else {
          setTimeout(buildWordmarkParticles, 150);
        }
      }

      // =====================================================================
      // VISIBILITY OBSERVER & RESIZE HANDLER
      // =====================================================================
      const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            isVisible = true;
            resizeGrid();
            if (!wmParticles.length) {
              initWordmarkAfterFonts();
            } else {
              requestWordmarkFrame();
            }
            requestFrame();
          } else {
            isVisible = false;
            isRunning = false;
            wmRunning = false;
            cancelAnimationFrame(animationFrameId);
            cancelAnimationFrame(wmRafId);
          }
        });
      }, { threshold: 0.02 });

      observer.observe(footer);

      let resizeTimeout;
      window.addEventListener('resize', () => {
        resizeGrid();
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(buildWordmarkParticles, 180);
      }, { passive: true });

      resizeGrid();
      initWordmarkAfterFonts();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initFooterInteractiveCanvas);
  } else {
    initFooterInteractiveCanvas();
  }
})();
