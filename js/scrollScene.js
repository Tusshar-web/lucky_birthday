/**
 * ============================================================================
 * SCENE 1 — AGE TRANSITION (19 -> NEW PAGE 20 + CELEBRATION)
 * ----------------------------------------------------------------------------
 * Page 1 shows "19" centred on pure black.
 * Scrolling down reveals Page 2 as a dedicated new full-screen page showing
 * "20", "Happy Birthday Madam Jii", and a palette-matched celebration burst.
 * Scrolling further down transitions smoothly into Scene 2 (Cake Reveal).
 * ============================================================================
 */

import { audioEngine } from './audioEngine.js';

const CELEBRATION_COLORS = ['#FFFBF1', '#FFF2D0', '#FFB2B2', '#E36A6A'];

class CelebrationBurst {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.particles = [];
    this.rafId = null;
    this.running = false;
    this.resizeHandler = () => this.resize();
  }

  resize() {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(1, rect.width);
    this.height = Math.max(1, rect.height);
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    if (this.ctx) {
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  #spawnBurst(originX, originY, count, minSpeed, maxSpeed, spreadAngle = Math.PI * 2, baseAngle = 0) {
    for (let i = 0; i < count; i += 1) {
      const angle = baseAngle + (Math.random() - 0.5) * spreadAngle;
      const speed = minSpeed + Math.random() * (maxSpeed - minSpeed);
      const isRibbon = Math.random() < 0.42;
      const color = CELEBRATION_COLORS[Math.floor(Math.random() * CELEBRATION_COLORS.length)];

      this.particles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (isRibbon ? 1.2 : 0.6),
        gravity: isRibbon ? 0.085 : 0.045,
        drag: isRibbon ? 0.975 : 0.968,
        size: isRibbon ? 4 + Math.random() * 5 : 2 + Math.random() * 3,
        aspect: isRibbon ? 0.48 : 1,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.16,
        twinklePhase: Math.random() * Math.PI * 2,
        isRibbon,
        color,
        life: 0,
        maxLife: 110 + Math.random() * 70
      });
    }
  }

  start(reducedMotion = false) {
    if (!this.ctx || reducedMotion) return;

    this.resize();
    window.addEventListener('resize', this.resizeHandler, { passive: true });
    this.particles = [];

    const cx = this.width * 0.5;
    const cy = this.height * 0.44;

    // Primary golden/ivory/pink/coral celebratory bloom around "20"
    this.#spawnBurst(cx, cy, 78, 2.5, 9.5);
    // Side celebratory arcs
    this.#spawnBurst(this.width * 0.22, this.height * 0.58, 34, 3.2, 8.2, Math.PI * 0.7, -Math.PI * 0.38);
    this.#spawnBurst(this.width * 0.78, this.height * 0.58, 34, 3.2, 8.2, Math.PI * 0.7, -Math.PI * 0.62);

    // Secondary shimmer wave shortly after
    this.secondWaveTimer = window.setTimeout(() => {
      if (!this.running) return;
      this.#spawnBurst(cx, cy - 20, 48, 2.0, 7.2);
    }, 550);

    this.running = true;

    const tick = () => {
      if (!this.running) return;

      const { ctx, width, height } = this;
      ctx.clearRect(0, 0, width, height);

      let alive = 0;

      for (const p of this.particles) {
        if (p.life >= p.maxLife) continue;
        alive += 1;

        p.life += 1;
        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.rotSpeed;

        const progress = p.life / p.maxLife;
        const fadeOut = progress > 0.62 ? 1 - (progress - 0.62) / 0.38 : 1;
        const twinkle = 0.75 + 0.25 * Math.sin(p.life * 0.22 + p.twinklePhase);
        const alpha = Math.max(0, Math.min(1, fadeOut * twinkle));

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;

        if (p.isRibbon) {
          const w = p.size * 1.7;
          const h = p.size * p.aspect;
          ctx.fillRect(-w / 2, -h / 2, w, h);
        } else {
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      if (alive > 0) {
        this.rafId = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, width, height);
        this.running = false;
      }
    };

    this.rafId = requestAnimationFrame(tick);
  }

  destroy() {
    this.running = false;
    window.removeEventListener('resize', this.resizeHandler);
    if (this.secondWaveTimer) {
      clearTimeout(this.secondWaveTimer);
      this.secondWaveTimer = null;
    }
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.ctx && this.canvas) {
      this.ctx.clearRect(0, 0, this.width || this.canvas.width, this.height || this.canvas.height);
    }
  }
}

export function initAgeScrollScene({ reducedMotion, onPageTwentyReveal, onComplete }) {
  const track = document.getElementById('scene-age-track');
  const pageTwenty = document.getElementById('page-twenty');
  const pageTwentyGlow = document.getElementById('page-20-glow');
  const twentyNumber = document.getElementById('age-twenty-number');
  const twentyGreeting = document.getElementById('age-twenty-greeting');
  const celebrationCanvas = document.getElementById('celebration-canvas');
  const scrollWhisper = document.getElementById('scroll-whisper');
  const cakeScrollWhisper = document.getElementById('cake-scroll-whisper');

  const celebration = new CelebrationBurst(celebrationCanvas);

  let twentyRevealed = false;
  let twentyRevealedAt = 0;
  let completed = false;
  let whisperTimer = null;
  let cakeWhisperTimer = null;
  let observer = null;
  let scrollTriggerInstance = null;

  if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
  }
  window.scrollTo(0, 0);

  // Show gentle "Scroll down" cue on Page 1 only if visitor pauses at the top
  whisperTimer = window.setTimeout(() => {
    if (window.scrollY < 16 && !twentyRevealed && !completed) {
      scrollWhisper.classList.add('is-visible');
    }
  }, 2200);

  const revealPageTwenty = () => {
    if (twentyRevealed || completed) return;
    twentyRevealed = true;
    twentyRevealedAt = performance.now();
    scrollWhisper.classList.remove('is-visible');

    if (typeof window.gsap !== 'undefined' && !reducedMotion) {
      const { gsap } = window;
      const tl = gsap.timeline();
      tl.to(pageTwentyGlow, {
        opacity: 1,
        scale: 1.06,
        duration: 1.1,
        ease: 'power2.out'
      })
        .to(
          twentyNumber,
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.9,
            ease: 'back.out(1.4)'
          },
          0.08
        )
        .to(
          twentyGreeting,
          {
            opacity: 1,
            y: 0,
            duration: 0.85,
            ease: 'power2.out'
          },
          0.32
        );
    } else {
      pageTwentyGlow.style.opacity = '1';
      pageTwentyGlow.style.transform = 'scale(1)';
      twentyNumber.style.opacity = '1';
      twentyNumber.style.transform = 'none';
      twentyGreeting.style.opacity = '1';
      twentyGreeting.style.transform = 'none';
    }

    celebration.start(reducedMotion);
    audioEngine.playCelebrationShimmer();
    onPageTwentyReveal?.();

    cakeWhisperTimer = window.setTimeout(() => {
      if (!completed) {
        cakeScrollWhisper.classList.add('is-visible');
      }
    }, 2200);
  };

  let deferredFinishTimer = null;

  const cleanup = () => {
    if (whisperTimer) clearTimeout(whisperTimer);
    if (cakeWhisperTimer) clearTimeout(cakeWhisperTimer);
    if (deferredFinishTimer) clearTimeout(deferredFinishTimer);
    if (observer) observer.disconnect();
    if (scrollTriggerInstance) scrollTriggerInstance.kill();
    window.removeEventListener('scroll', onScroll);
    celebration.destroy();
  };

  const finishScene = () => {
    if (completed) return;
    // Ensure Page 2 ("20" + celebration) is visible at least briefly before transitioning
    if (!twentyRevealed) {
      revealPageTwenty();
    }

    const elapsed = performance.now() - twentyRevealedAt;
    if (!reducedMotion && elapsed < 850) {
      if (!deferredFinishTimer) {
        deferredFinishTimer = window.setTimeout(() => {
          deferredFinishTimer = null;
          const maxScroll = Math.max(1, track.offsetHeight - window.innerHeight);
          if (!completed && window.scrollY >= maxScroll - 60) {
            finishScene();
          }
        }, 880 - elapsed);
      }
      return;
    }

    completed = true;
    cakeScrollWhisper.classList.remove('is-visible');

    if (typeof window.gsap !== 'undefined' && !reducedMotion) {
      window.gsap.to(track, {
        opacity: 0,
        duration: 0.55,
        ease: 'power2.inOut',
        onComplete: () => {
          cleanup();
          onComplete?.();
        }
      });
    } else {
      cleanup();
      onComplete?.();
    }
  };

  // Detect Page 2 entering viewport reliably across desktop & mobile
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.35) {
            revealPageTwenty();
          }
        });
      },
      { threshold: [0.35, 0.6] }
    );
    observer.observe(pageTwenty);
  }

  // Handle scroll progress for both Page 2 reveal fallback and Scene 2 transition
  const onScroll = () => {
    if (completed) return;
    if (window.scrollY > 12) {
      scrollWhisper.classList.remove('is-visible');
    }

    const rect = pageTwenty.getBoundingClientRect();
    if (!twentyRevealed && rect.top <= window.innerHeight * 0.62) {
      revealPageTwenty();
    }

    const maxScroll = Math.max(1, track.offsetHeight - window.innerHeight);
    if (window.scrollY >= maxScroll - 36) {
      finishScene();
    }
  };

  window.addEventListener('scroll', onScroll, { passive: true });

  // Also wire GSAP ScrollTrigger on the bottom transition zone when GSAP is present
  if (typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined') {
    const { gsap, ScrollTrigger } = window;
    gsap.registerPlugin(ScrollTrigger);
    scrollTriggerInstance = ScrollTrigger.create({
      trigger: '#age-to-cake-trigger',
      start: 'top 62%',
      end: 'bottom bottom',
      onUpdate: (self) => {
        if (self.progress >= 0.72) {
          finishScene();
        }
      },
      onLeave: () => {
        finishScene();
      }
    });
  }

  return cleanup;
}
