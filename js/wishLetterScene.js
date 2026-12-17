/**
 * ============================================================================
 * WISH SEQUENCE — INTRO, HANDWRITTEN WISH LETTER, 3D FOLD, PROMISE
 * ----------------------------------------------------------------------------
 * Runs immediately after Scene 1 (19 -> 20) and hands off seamlessly into the
 * existing Scene 2 (enterCandleScene).
 *
 * Submits the written birthday wish once via giftMessagesService.js when the
 * user clicks "That's all ♡", without blocking the folding or cake transitions.
 * ============================================================================
 */

import { audioEngine } from './audioEngine.js';
import { createSubmissionId, submitGiftReaction } from './giftMessagesService.js';

const PARTICLE_PALETTE = ['#FFFBF1', '#FFF2D0', '#FFB2B2'];

class WishParticleField {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.ambient = [];
    this.burst = [];
    this.rafId = null;
    this.running = false;
    this.resizeHandler = () => this.resize();
  }

  resize() {
    if (!this.canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(1, window.innerWidth);
    this.height = Math.max(1, window.innerHeight);
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    if (this.ctx) {
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  start(reducedMotion = false) {
    if (!this.ctx || reducedMotion) return;

    this.resize();
    window.addEventListener('resize', this.resizeHandler, { passive: true });

    this.ambient = Array.from({ length: 24 }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      vy: -(0.18 + Math.random() * 0.28),
      vx: (Math.random() - 0.5) * 0.14,
      r: 1 + Math.random() * 1.8,
      alpha: 0.16 + Math.random() * 0.28,
      phase: Math.random() * Math.PI * 2,
      color: PARTICLE_PALETTE[Math.floor(Math.random() * PARTICLE_PALETTE.length)]
    }));

    this.running = true;
    const tick = (now) => {
      if (!this.running) return;
      const { ctx, width, height } = this;
      ctx.clearRect(0, 0, width, height);

      // Gentle ambient floating motes
      for (const p of this.ambient) {
        p.x += p.vx + Math.sin(now * 0.0008 + p.phase) * 0.08;
        p.y += p.vy;
        if (p.y < -12) {
          p.y = height + 12;
          p.x = Math.random() * width;
        }
        if (p.x < -12) p.x = width + 12;
        if (p.x > width + 12) p.x = -12;

        const twinkle = 0.65 + 0.35 * Math.sin(now * 0.002 + p.phase);
        ctx.save();
        ctx.globalAlpha = p.alpha * twinkle;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Magical burst motes when folded letter floats away
      for (let i = this.burst.length - 1; i >= 0; i -= 1) {
        const b = this.burst[i];
        b.life += 1;
        if (b.life >= b.maxLife) {
          this.burst.splice(i, 1);
          continue;
        }
        b.vx *= 0.975;
        b.vy = b.vy * 0.975 - 0.015;
        b.x += b.vx;
        b.y += b.vy;
        const progress = b.life / b.maxLife;
        const alpha = (1 - progress) * 0.85;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = b.color;
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      this.rafId = requestAnimationFrame(tick);
    };

    this.rafId = requestAnimationFrame(tick);
  }

  spawnSparkleBurst(cx, cy) {
    if (!this.running) return;
    for (let i = 0; i < 36; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.8 + Math.random() * 2.8;
      this.burst.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.6,
        r: 1.4 + Math.random() * 2.2,
        color: PARTICLE_PALETTE[Math.floor(Math.random() * PARTICLE_PALETTE.length)],
        life: 0,
        maxLife: 65 + Math.random() * 45
      });
    }
  }

  destroy() {
    this.running = false;
    window.removeEventListener('resize', this.resizeHandler);
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.ctx && this.canvas) {
      this.ctx.clearRect(0, 0, this.width || this.canvas.width, this.height || this.canvas.height);
    }
  }
}

function waitMs(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function tweenPromise(target, vars) {
  if (typeof window.gsap !== 'undefined') {
    return new Promise((resolve) => {
      window.gsap.to(target, { ...vars, onComplete: resolve });
    });
  }
  if (typeof vars.opacity !== 'undefined') {
    target.style.opacity = String(vars.opacity);
  }
  return Promise.resolve();
}

function fromToPromise(target, fromVars, toVars) {
  if (typeof window.gsap !== 'undefined') {
    return new Promise((resolve) => {
      window.gsap.fromTo(target, fromVars, { ...toVars, onComplete: resolve });
    });
  }
  if (typeof toVars.opacity !== 'undefined') {
    target.style.opacity = String(toVars.opacity);
  }
  return Promise.resolve();
}

export function enterWishLetterScene({ reducedMotion, onComplete }) {
  const sceneEl = document.getElementById('scene-wish');
  const ageTrackEl = document.getElementById('scene-age-track');
  const particlesCanvas = document.getElementById('wish-particles-canvas');
  const introStage = document.getElementById('wish-intro-stage');
  const letterStage = document.getElementById('wish-letter-stage');
  const letterCard = document.getElementById('wish-letter-card');
  const textarea = document.getElementById('wish-textarea');
  const validationHint = document.getElementById('wish-validation-hint');
  const submitBtn = document.getElementById('wish-submit-btn');
  const foldedEnvelope = document.getElementById('wish-folded-envelope');
  const envelopeFlap = document.getElementById('wish-envelope-flap');
  const heartSeal = document.getElementById('wish-heart-seal');
  const promiseStage = document.getElementById('wish-promise-stage');

  let destroyed = false;
  let submitting = false;
  let wishInMemory = '';
  const wishSubmissionId = createSubmissionId('wish');

  const particles = new WishParticleField(particlesCanvas);

  // Lock page scrolling cleanly while keeping Scene 1 hidden
  document.body.classList.add('state-scene-2-locked');
  ageTrackEl.setAttribute('aria-hidden', 'true');
  ageTrackEl.style.display = 'none';

  // Reset sub-stages cleanly
  introStage.hidden = true;
  letterStage.hidden = true;
  foldedEnvelope.hidden = true;
  promiseStage.hidden = true;

  letterCard.hidden = false;
  letterCard.style.opacity = '';
  letterCard.style.transform = '';
  letterCard.classList.remove('is-floating');

  textarea.value = '';
  textarea.disabled = false;
  textarea.readOnly = false;
  submitBtn.disabled = false;
  validationHint.textContent = '';
  validationHint.classList.remove('is-visible');

  sceneEl.hidden = false;
  sceneEl.setAttribute('aria-hidden', 'false');

  // Keep letter cleanly visible above mobile keyboards via visualViewport
  const syncViewportHeight = () => {
    if (window.visualViewport) {
      sceneEl.style.height = `${window.visualViewport.height}px`;
    }
  };
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', syncViewportHeight);
    syncViewportHeight();
  }

  const handleTextareaFocus = () => {
    window.setTimeout(() => {
      if (!destroyed && !letterStage.hidden) {
        letterCard.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
      }
    }, 240);
  };
  textarea.addEventListener('focus', handleTextareaFocus);

  const clearValidationOnType = () => {
    if (textarea.value.trim().length > 0) {
      validationHint.classList.remove('is-visible');
      validationHint.textContent = '';
    }
  };
  textarea.addEventListener('input', clearValidationOnType);

  // Prevent scroll/wheel events inside the letter from affecting anything outside
  const stopScrollLeak = (e) => e.stopPropagation();
  textarea.addEventListener('wheel', stopScrollLeak, { passive: true });
  textarea.addEventListener('touchmove', stopScrollLeak, { passive: true });

  const cleanup = () => {
    destroyed = true;
    wishInMemory = '';
    textarea.value = '';
    particles.destroy();
    sceneEl.style.height = '';
    if (window.visualViewport) {
      window.visualViewport.removeEventListener('resize', syncViewportHeight);
    }
    textarea.removeEventListener('focus', handleTextareaFocus);
    textarea.removeEventListener('input', clearValidationOnType);
    textarea.removeEventListener('wheel', stopScrollLeak);
    textarea.removeEventListener('touchmove', stopScrollLeak);
    submitBtn.removeEventListener('click', handleSubmit);
  };

  async function runPostLetterSequence() {
    if (destroyed) return;

    // 4. Promise Message (~3s visible)
    promiseStage.hidden = false;
    await fromToPromise(
      promiseStage,
      { opacity: 0, y: reducedMotion ? 0 : 12 },
      { opacity: 1, y: 0, duration: reducedMotion ? 0.25 : 1.0, ease: 'power2.out' }
    );
    if (destroyed) return;

    await waitMs(reducedMotion ? 1800 : 3000);
    if (destroyed) return;

    await tweenPromise(promiseStage, {
      opacity: 0,
      y: reducedMotion ? 0 : -8,
      duration: reducedMotion ? 0.2 : 0.85,
      ease: 'power2.in'
    });
    promiseStage.hidden = true;
    if (destroyed) return;

    // Smoothly fade Wish container out and hand over to existing Cake Scene
    await tweenPromise(sceneEl, {
      opacity: 0,
      duration: reducedMotion ? 0.2 : 0.55,
      ease: 'power2.inOut'
    });

    sceneEl.hidden = true;
    sceneEl.setAttribute('aria-hidden', 'true');
    cleanup();
    onComplete?.();
  }

  async function handleSubmit() {
    if (submitting || destroyed) return;

    const trimmed = textarea.value.trim();
    if (!trimmed) {
      validationHint.textContent = 'Write a little wish before folding the letter...';
      validationHint.classList.add('is-visible');
      if (typeof window.gsap !== 'undefined' && !reducedMotion) {
        window.gsap.fromTo(
          letterCard,
          { x: -6 },
          { x: 0, duration: 0.35, ease: 'elastic.out(1.2, 0.35)' }
        );
      }
      textarea.focus();
      return;
    }

    submitting = true;
    wishInMemory = trimmed;

    // Send the birthday wish to the configured Google Apps Script endpoint in the background
    submitGiftReaction({
      giftType: 'Birthday Wish',
      giftName: 'Wish Letter',
      message: trimmed,
      submissionId: wishSubmissionId
    }).catch(() => {});

    // Step 3.1: Disable further editing & dismiss keyboard cleanly
    textarea.blur();
    textarea.readOnly = true;
    textarea.disabled = true;
    submitBtn.disabled = true;
    validationHint.classList.remove('is-visible');
    letterCard.classList.remove('is-floating');

    // Step 3.2: Briefly display completed letter
    await waitMs(reducedMotion ? 200 : 480);
    if (destroyed) return;

    // Step 3.3: Believable 3D paper-folding into sealed envelope (~2.4s total)
    audioEngine.playPaperFold();

    if (typeof window.gsap !== 'undefined' && !reducedMotion) {
      const { gsap } = window;

      // Collapse stationery card inward as it folds into the envelope dimensions
      await new Promise((resolve) => {
        gsap.to(letterCard, {
          scaleX: 0.48,
          scaleY: 0.34,
          rotationX: 52,
          opacity: 0,
          duration: 0.58,
          ease: 'power2.in',
          onComplete: resolve
        });
      });

      if (destroyed) return;
      letterCard.hidden = true;

      // Reveal compact folded envelope body
      foldedEnvelope.hidden = false;
      gsap.set(foldedEnvelope, { opacity: 0, scale: 0.84, y: 6 });
      gsap.set(envelopeFlap, { rotationX: 175 });
      gsap.set(heartSeal, { scale: 0, opacity: 0 });

      await new Promise((resolve) => {
        const foldTl = gsap.timeline({ onComplete: resolve });
        foldTl
          .to(foldedEnvelope, {
            opacity: 1,
            scale: 1,
            y: 0,
            duration: 0.38,
            ease: 'power2.out'
          })
          // Top triangular flap folds down smoothly
          .to(
            envelopeFlap,
            {
              rotationX: 0,
              duration: 0.52,
              ease: 'power2.inOut'
            },
            0.25
          )
          // Coral heart wax seal stamps onto flap
          .to(
            heartSeal,
            {
              scale: 1,
              opacity: 1,
              duration: 0.38,
              ease: 'back.out(2.1)'
            },
            0.68
          );
      });

      if (destroyed) return;

      // Step 3.4: Sealed note floats gently away and dissolves into shimmer motes
      const rect = foldedEnvelope.getBoundingClientRect();
      audioEngine.playWishFloatSparkle();
      particles.spawnSparkleBurst(rect.left + rect.width / 2, rect.top + rect.height / 2);

      await new Promise((resolve) => {
        gsap.to(foldedEnvelope, {
          y: -58,
          scale: 0.78,
          opacity: 0,
          duration: 0.92,
          ease: 'power1.inOut',
          onComplete: resolve
        });
      });
    } else {
      // Reduced-motion calm fold transition
      letterCard.hidden = true;
      foldedEnvelope.hidden = false;
      envelopeFlap.style.transform = 'rotateX(0deg)';
      heartSeal.style.opacity = '1';
      heartSeal.style.transform = 'translate(-50%, -50%) scale(1)';
      await waitMs(750);
      foldedEnvelope.style.opacity = '0';
      await waitMs(250);
    }

    foldedEnvelope.hidden = true;
    letterStage.hidden = true;
    // Clear wish from memory once folded away
    wishInMemory = '';
    textarea.value = '';

    await runPostLetterSequence();
  }

  submitBtn.addEventListener('click', handleSubmit);

  // Kick off the Wish Sequence: Particle Field + Step 1 Intro + Step 2 Letter
  (async () => {
    particles.start(reducedMotion);

    await fromToPromise(
      sceneEl,
      { opacity: 0 },
      { opacity: 1, duration: reducedMotion ? 0.2 : 0.65, ease: 'power2.out' }
    );
    if (destroyed) return;

    // Step 1: Birthday Wish Introduction ("Your cake is being prepared... Make a wish before it arrives.")
    introStage.hidden = false;
    await fromToPromise(
      introStage,
      { opacity: 0, y: reducedMotion ? 0 : 12 },
      { opacity: 1, y: 0, duration: reducedMotion ? 0.25 : 1.0, ease: 'power2.out' }
    );
    if (destroyed) return;

    await waitMs(reducedMotion ? 1900 : 3400);
    if (destroyed) return;

    await tweenPromise(introStage, {
      opacity: 0,
      y: reducedMotion ? 0 : -8,
      duration: reducedMotion ? 0.2 : 0.8,
      ease: 'power2.in'
    });
    introStage.hidden = true;
    if (destroyed) return;

    // Step 2: Interactive Wish Letter Entrance
    letterStage.hidden = false;
    await fromToPromise(
      letterCard,
      {
        opacity: 0,
        scale: reducedMotion ? 1 : 0.9,
        y: reducedMotion ? 0 : 18,
        rotationX: reducedMotion ? 0 : 10
      },
      {
        opacity: 1,
        scale: 1,
        y: 0,
        rotationX: 0,
        duration: reducedMotion ? 0.25 : 0.9,
        ease: 'power2.out'
      }
    );

    if (!destroyed && !reducedMotion) {
      letterCard.classList.add('is-floating');
    }
  })();

  return cleanup;
}
