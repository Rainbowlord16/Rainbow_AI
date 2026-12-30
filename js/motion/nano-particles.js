/* Rainbow AI · Ambient nano-particle welcome field
 * Lightweight canvas animation, theme-safe rainbow spectrum, reduced-motion aware.
 */
(() => {
  "use strict";
  const boot = () => {
    const welcome = document.getElementById("welcomeScreen");
    const surface = document.getElementById("appShell");
    if (!welcome || !surface || surface.dataset.nanoParticlesReady === "1") return;
    surface.dataset.nanoParticlesReady = "1";

    const canvas = document.createElement("canvas");
    canvas.className = "rainbow-nano-particles";
    canvas.setAttribute("aria-hidden", "true");
    canvas.setAttribute("role", "presentation");
    surface.prepend(canvas);

    const ctx = canvas.getContext("2d", { alpha: true, desynchronized: true });
    if (!ctx) return;

    const reduced = window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const particles = [];
    let width = 0, height = 0, frame = 0, running = false;
    let dpr = 1;
    const connectionDistance = 118;

    const makeParticle = () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.34,
      vy: (Math.random() - 0.5) * 0.34,
      radius: Math.random() * 1.35 + 0.45,
      hue: Math.random() * 360,
      phase: Math.random() * Math.PI * 2,
      alpha: Math.random() * 0.42 + 0.3
    });

    const resize = () => {
      const rect = surface.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 1.6);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const area = width * height;
      const count = Math.max(24, Math.min(112,
        Math.round(area / (window.innerWidth < 600 ? 10500 : 8200))));
      while (particles.length < count) particles.push(makeParticle());
      while (particles.length > count) particles.pop();
      draw(0);
    };

    const draw = (time) => {
      if (!ctx || !width || !height) return;
      ctx.clearRect(0, 0, width, height);
      const pulse = reduced ? 0 : time * 0.00022;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!reduced) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < -8) p.x = width + 8;
          if (p.x > width + 8) p.x = -8;
          if (p.y < -8) p.y = height + 8;
          if (p.y > height + 8) p.y = -8;
        }
        const shimmer = 0.78 + Math.sin(p.phase + pulse * 7) * 0.22;
        const theme = document.documentElement.dataset.theme || "dark";
        const bands = {
          dark: [218, 82], midnight: [205, 62], light: [222, 58],
          aurora: [145, 68], nebula: [267, 72], sakura: [326, 48],
          forest: [96, 58], ember: [14, 48], arctic: [188, 58]
        };
        const band = bands[theme];
        const hue = theme === "prism"
          ? (p.hue + (reduced ? 0 : pulse * 42)) % 360
          : band
            ? (band[0] + (p.hue / 360) * band[1] + (reduced ? 0 : pulse * 3)) % 360
            : (p.hue + (reduced ? 0 : pulse * 8)) % 360;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * shimmer, 0, Math.PI * 2);
        ctx.fillStyle = "hsla(" + hue + ", 96%, 68%, " + (p.alpha * shimmer) + ")";
        ctx.shadowBlur = 10;
        ctx.shadowColor = "hsla(" + hue + ", 100%, 66%, .48)";
        ctx.fill();
        ctx.shadowBlur = 0;

        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const dx = p.x - q.x, dy = p.y - q.y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          if (distance < connectionDistance) {
            const strength = (1 - distance / connectionDistance) * 0.17;
            const gradient = ctx.createLinearGradient(p.x, p.y, q.x, q.y);
            gradient.addColorStop(0, "hsla(" + hue + ", 95%, 68%, " + strength + ")");
            gradient.addColorStop(1, "hsla(" + q.hue + ", 95%, 68%, " + strength + ")");
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = gradient;
            ctx.lineWidth = 0.65;
            ctx.stroke();
          }
        }
      }
    };

    const tick = (time) => {
      if (!running || document.hidden) return;
      draw(time);
      frame = window.requestAnimationFrame(tick);
    };
    const start = () => {
      if (running || reduced || document.hidden) {
        if (reduced) draw(0);
        return;
      }
      running = true;
      frame = window.requestAnimationFrame(tick);
    };
    const stop = () => {
      running = false;
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
    };

    resize();
    if (typeof ResizeObserver !== "undefined") {
      new ResizeObserver(resize).observe(surface);
    } else {
      window.addEventListener("resize", resize, { passive: true });
    }
    if (typeof IntersectionObserver !== "undefined") {
      new IntersectionObserver(entries => {
        if (entries[0] && entries[0].isIntersecting) start();
        else stop();
      }, { threshold: 0.01 }).observe(surface);
    } else {
      start();
    }
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stop();
      else start();
    });
    if (reduced) draw(0);
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
