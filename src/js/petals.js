/**
 * Realistic Falling Red Rose Petals (Feather-Soft Drift)
 * --------------------------------------------------------------------------
 * Renders velvety deep-crimson & ruby red rose petals with silky gradients,
 * curved natural silhouettes, delicate petal veins, and soft drop shadows.
 * Every petal falls gently from the top flowering branch with weightless
 * feather-like side-to-side gliding and 3D fluttering tumble.
 */

export function initPetals(canvasId = 'petals-canvas') {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return null;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) return null;

  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  let rafId = null;
  let petals = [];
  let windGust = 0;
  let lastTime = performance.now();

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  /**
   * Returns the live screen coordinates of whichever top branch is visible
   * so petals detach directly from the top branch area.
   */
  const getActiveBranchBox = () => {
    const openingScreen = document.getElementById('opening-screen');
    const isOpeningVisible =
      openingScreen && !openingScreen.classList.contains('is-dismissed');
    const branchEl = document.getElementById(
      isOpeningVisible ? 'opening-branch' : 'hero-branch'
    );

    if (branchEl) {
      const rect = branchEl.getBoundingClientRect();
      if (rect.width > 40 && rect.bottom > 0 && rect.top < height) {
        return {
          left: rect.left + rect.width * 0.06,
          right: rect.left + rect.width * 0.94,
          top: Math.max(0, rect.top + rect.height * 0.12),
          bottom: Math.max(20, rect.top + rect.height * 0.58),
        };
      }
    }

    const fallbackWidth = Math.min(width, 460);
    return {
      left: (width - fallbackWidth) * 0.5,
      right: (width + fallbackWidth) * 0.5,
      top: 0,
      bottom: 48,
    };
  };

  // Authentic velvety crimson & ruby red rose petals (keeps the gentle reduced count)
  const roseShades = [
    { base: '#6E0A18', mid: '#B51228', tip: '#E03449', highlight: 'rgba(255, 165, 175, 0.28)', vein: 'rgba(92, 6, 18, 0.26)' },
    { base: '#7E0C1D', mid: '#C81A30', tip: '#EA4A5D', highlight: 'rgba(255, 182, 190, 0.30)', vein: 'rgba(105, 8, 22, 0.24)' },
    { base: '#5C0714', mid: '#9F0E22', tip: '#CE2339', highlight: 'rgba(250, 148, 162, 0.24)', vein: 'rgba(72, 4, 14, 0.28)' },
    { base: '#8B1022', mid: '#D4223A', tip: '#F05A6B', highlight: 'rgba(255, 195, 200, 0.32)', vein: 'rgba(120, 10, 26, 0.22)' },
    { base: '#660816', mid: '#AD1126', tip: '#DA2F44', highlight: 'rgba(255, 170, 182, 0.26)', vein: 'rgba(84, 6, 18, 0.26)' },
  ];

  // Organic curved rose petal silhouette shapes (varies per petal so none look identical)
  const createRosePetal = ({
    x = null,
    y = null,
    burst = false,
    preScattered = false,
  } = {}) => {
    const shade = roseShades[Math.floor(Math.random() * roseShades.length)];
    const box = getActiveBranchBox();

    const spawnX =
      x !== null ? x : box.left + Math.random() * Math.max(20, box.right - box.left);
    const spawnY =
      y !== null
        ? y
        : preScattered
          ? box.top + Math.random() * (height * 0.85)
          : box.top + Math.random() * Math.max(12, box.bottom - box.top);

    return {
      x: spawnX,
      y: spawnY,
      // Feather-soft horizontal glide
      vx: burst ? (Math.random() - 0.5) * 1.4 : (Math.random() - 0.5) * 0.22,
      // Very gentle downward feather-like float speed
      vy: burst ? 0.32 + Math.random() * 0.65 : 0.28 + Math.random() * 0.42,
      terminalVy: 0.48 + Math.random() * 0.42,
      size: 9 + Math.random() * 8.5, // realistic rose petal size
      aspect: 0.78 + Math.random() * 0.34, // slight variation in width
      curl: (Math.random() - 0.5) * 0.55, // asymmetric organic edge curve
      // Pendulum feather-like swaying
      swayAmp: 0.95 + Math.random() * 1.25,
      swaySpeed: 0.85 + Math.random() * 0.95,
      phase: Math.random() * Math.PI * 2,
      // Slow graceful tumbling rotation
      rotation: Math.random() * Math.PI * 2,
      rotAmp: 0.35 + Math.random() * 0.45,
      rotSpeed: (Math.random() - 0.5) * (burst ? 1.2 : 0.55),
      // 3D fluttering fold (scaleX/scaleY subtle breathing)
      flipPhase: Math.random() * Math.PI * 2,
      flipSpeed: 1.05 + Math.random() * 1.35,
      alpha: 0.9,
      temporary: burst,
      shade,
    };
  };

  const drawRosePetal = (p) => {
    const s = p.size;
    const w = s * p.aspect;
    const c = p.curl * s;

    // Smooth 3D feather-flutter perspective
    const flipY = 0.42 + Math.abs(Math.cos(p.flipPhase)) * 0.58;
    const flipX = 0.86 + Math.sin(p.flipPhase * 0.7) * 0.14;

    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);
    ctx.scale(flipX, flipY);

    // Subtle warm shadow so petals blend softly with ivory & gold card
    ctx.shadowColor = 'rgba(110, 62, 56, 0.12)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetX = 1;
    ctx.shadowOffsetY = 2;

    // Authentic heart-cupped red rose petal shape
    ctx.beginPath();
    ctx.moveTo(0, s * 0.92); // tapered pale base
    // Right rounded velvety lobe
    ctx.bezierCurveTo(
      w * 0.92 + c * 0.3,
      s * 0.52,
      w * 1.18,
      -s * 0.38,
      w * 0.42,
      -s * 0.88
    );
    // Gentle organic rose-petal heart dip along the top edge
    ctx.bezierCurveTo(
      w * 0.16,
      -s * 1.02,
      w * 0.05,
      -s * 0.76,
      0,
      -s * 0.74
    );
    ctx.bezierCurveTo(
      -w * 0.05,
      -s * 0.76,
      -w * 0.18,
      -s * 1.02,
      -w * 0.46,
      -s * 0.86
    );
    // Left rounded velvety lobe
    ctx.bezierCurveTo(
      -w * 1.16 + c * 0.25,
      -s * 0.35,
      -w * 0.88,
      s * 0.54,
      0,
      s * 0.92
    );
    ctx.closePath();

    // Rich radial velvet rose gradient (dark base -> ruby middle -> luminous red tip)
    const grad = ctx.createRadialGradient(
      0,
      s * 0.55,
      s * 0.08,
      0,
      -s * 0.15,
      s * 1.25
    );
    grad.addColorStop(0, p.shade.base);
    grad.addColorStop(0.52, p.shade.mid);
    grad.addColorStop(1, p.shade.tip);

    ctx.fillStyle = grad;
    ctx.fill();

    // Clear shadow before fine inner detailing
    ctx.shadowColor = 'transparent';

    // Silky curved highlight along one lobe for natural 3D velvety sheen
    ctx.beginPath();
    ctx.moveTo(w * 0.08, s * 0.65);
    ctx.quadraticCurveTo(w * 0.55, s * 0.05, w * 0.38, -s * 0.64);
    ctx.quadraticCurveTo(w * 0.18, -s * 0.15, w * 0.04, s * 0.52);
    ctx.closePath();
    ctx.fillStyle = p.shade.highlight;
    ctx.fill();

    // Ultra-delicate central & radiating rose veins
    ctx.strokeStyle = p.shade.vein;
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(0, s * 0.82);
    ctx.quadraticCurveTo(c * 0.12, 0, 0, -s * 0.62);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, s * 0.45);
    ctx.quadraticCurveTo(w * 0.32, 0, w * 0.48, -s * 0.48);
    ctx.moveTo(0, s * 0.42);
    ctx.quadraticCurveTo(-w * 0.3, -s * 0.02, -w * 0.45, -s * 0.45);
    ctx.stroke();

    ctx.restore();
  };

  const seed = () => {
    const baseCount = window.innerWidth < 600 ? 6 : 9;
    petals = Array.from({ length: baseCount }, (_, i) =>
      createRosePetal({ preScattered: i < baseCount * 0.65 })
    );
  };

  const step = (now) => {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    ctx.clearRect(0, 0, width, height);

    windGust *= 0.968;

    const maxPetals = 40;
    if (petals.length > maxPetals) {
      petals.splice(0, petals.length - maxPetals);
    }

    for (let i = petals.length - 1; i >= 0; i--) {
      const p = petals[i];
      p.phase += p.swaySpeed * dt;
      p.flipPhase += p.flipSpeed * dt;

      // Soft gravity eases smoothly to feather-light terminal velocity
      p.vy += (p.terminalVy - p.vy) * Math.min(1, dt * 1.4);
      p.vx *= 0.965;

      // Pendulum feather-like glide left and right
      const sway = Math.sin(p.phase) * p.swayAmp;
      p.x += (p.vx + sway + windGust) * (dt * 60);
      // Slight buoyancy lift on peak side-sway like a real falling feather/petal
      const featherLift = Math.abs(Math.sin(p.phase)) * 0.16;
      p.y += Math.max(0.18, p.vy - featherLift) * (dt * 60);

      // Gentle rocking tilt aligned with the sway direction
      p.rotation += (p.rotSpeed + Math.cos(p.phase) * p.rotAmp) * dt;

      // Fade out delicately near the bottom
      if (p.y > height - 95) {
        p.alpha = Math.max(0, (height - p.y) / 95) * 0.9;
      }

      if (p.y > height + 28) {
        if (p.temporary) {
          petals.splice(i, 1);
          continue;
        }
        petals[i] = createRosePetal();
        continue;
      }

      if (p.x < -40) p.x = width + 30;
      if (p.x > width + 40) p.x = -30;

      drawRosePetal(p);
    }

    rafId = window.requestAnimationFrame(step);
  };

  const handleVisibility = () => {
    if (document.hidden) {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    } else if (!rafId) {
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(step);
    }
  };

  resize();
  seed();
  lastTime = performance.now();
  rafId = window.requestAnimationFrame(step);

  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', handleVisibility);

  return {
    burstCelebration() {
      const box = getActiveBranchBox();
      this.showerFromBranch(
        (box.left + box.right) * 0.5,
        (box.top + box.bottom) * 0.5,
        box.right - box.left,
        12
      );
    },

    showerFromBranch(originX, originY, spreadWidth = 240, count = 12) {
      windGust = (Math.random() > 0.3 ? 1 : -1) * 0.72;
      for (let i = 0; i < count; i++) {
        const offsetX = (Math.random() - 0.5) * spreadWidth;
        const offsetY = (Math.random() - 0.4) * 28;
        petals.push(
          createRosePetal({
            x: Math.max(12, Math.min(width - 12, originX + offsetX)),
            y: Math.max(4, originY + offsetY),
            burst: true,
          })
        );
      }
    },
  };
}
