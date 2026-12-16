/**
 * ============================================================================
 * SCENE 2 — THREE-LAYER CAKE REVEAL & CANDLE BLOWING INTERACTION
 * ----------------------------------------------------------------------------
 * Choreographs the cake emergence from darkness, gentle camera push-in,
 * sequential candle lighting, timed prompts, optional Web Audio blow
 * detection, manual button fallback, flame extinguish + smoke animation,
 * and smooth transition to the dinner-table scene.
 * ============================================================================
 */

import { buildCakeSVG, SmokeEmitter } from './cakeArtwork.js';
import { BlowDetector } from './micDetector.js';
import { audioEngine } from './audioEngine.js';
import { preloadSurpriseVideo } from './surpriseVideoScene.js';

function animateElement(el, props, durationSec, ease = 'power2.out') {
  if (typeof window.gsap !== 'undefined') {
    return window.gsap.to(el, { ...props, duration: durationSec, ease });
  }
  // Native fallback when GSAP CDN is unavailable
  Object.entries(props).forEach(([key, val]) => {
    if (key === 'opacity') el.style.opacity = String(val);
    if (key === 'y') el.style.transform = `translateY(${val}px)`;
    if (key === 'scale') el.style.transform = `scale(${val})`;
  });
  return null;
}

export function enterCandleScene({ reducedMotion, onComplete }) {
  const sceneEl = document.getElementById('scene-cake');
  const ageTrackEl = document.getElementById('scene-age-track');
  const promptEl = document.getElementById('cake-prompt-text');
  const cameraRig = document.getElementById('cake-camera-rig');
  const illustrationEl = document.getElementById('cake-illustration');
  const smokeCanvas = document.getElementById('smoke-canvas');
  const micStatusEl = document.getElementById('mic-status-text');
  const breathMeterEl = document.getElementById('breath-meter');
  const breathFillEl = document.getElementById('breath-meter-fill');
  const micEnableBtn = document.getElementById('mic-enable-btn');

  // Render crisp layered cake artwork & initialize smoke system
  illustrationEl.innerHTML = buildCakeSVG();
  const smokeEmitter = new SmokeEmitter(smokeCanvas);
  const blowDetector = new BlowDetector();

  const flames = Array.from(illustrationEl.querySelectorAll('.candle-flame-group'));
  const crownGlow = illustrationEl.querySelector('#cake-candle-glow');

  let extinguished = false;
  let secondPromptTimer = null;
  const lightingTimers = [];

  // Lock page scroll cleanly so trackpad inertia does not skip Scene 2
  document.body.classList.add('state-scene-2-locked');
  ageTrackEl.setAttribute('aria-hidden', 'true');
  ageTrackEl.style.display = 'none';

  sceneEl.hidden = false;
  sceneEl.setAttribute('aria-hidden', 'false');

  // Cake reveal: romantic instrumental music gradually fades in
  audioEngine.setMusicCue('romantic', { fadeSeconds: 2.4 });
  preloadSurpriseVideo();

  // Helper to update the prompt above the cake with an editorial fade
  const showPromptText = (text) => {
    if (typeof window.gsap !== 'undefined' && !reducedMotion) {
      window.gsap.to(promptEl, {
        opacity: 0,
        y: -6,
        duration: 0.35,
        ease: 'power2.in',
        onComplete: () => {
          promptEl.textContent = text;
          window.gsap.fromTo(
            promptEl,
            { opacity: 0, y: 8 },
            { opacity: 1, y: 0, duration: 0.65, ease: 'power2.out' }
          );
        }
      });
    } else {
      promptEl.textContent = text;
      promptEl.style.opacity = '1';
      promptEl.style.transform = 'none';
    }
  };

  // Extinguish flames -> animate smoke -> transition smoothly to Scene 3
  const handleExtinguish = async () => {
    if (extinguished) return;
    extinguished = true;

    // Immediately release microphone tracks & cancel pending prompt timers
    blowDetector.stop();
    if (secondPromptTimer) clearTimeout(secondPromptTimer);
    lightingTimers.forEach((id) => clearTimeout(id));

    micEnableBtn.disabled = true;
    micEnableBtn.hidden = true;
    breathMeterEl.hidden = true;
    micStatusEl.textContent = '';

    // Candles extinguished: subtle magical shimmer SFX
    audioEngine.playExtinguishMagic();

    // Gently fade prompt out
    animateElement(promptEl, { opacity: 0, y: -8 }, reducedMotion ? 0.15 : 0.45);

    // Snuff candle flames & warm glow
    flames.forEach((flame, idx) => {
      flame.classList.remove('is-burning');
      const delay = reducedMotion ? 0 : idx * 0.045;
      if (typeof window.gsap !== 'undefined') {
        window.gsap.to(flame, {
          opacity: 0,
          scale: 0.15,
          duration: reducedMotion ? 0.1 : 0.28,
          delay,
          ease: 'power2.in'
        });
      } else {
        flame.style.opacity = '0';
      }
    });

    if (crownGlow) {
      animateElement(crownGlow, { opacity: 0 }, reducedMotion ? 0.15 : 0.5);
    }
    sceneEl.classList.remove('is-lit');

    // Animate subtle rising smoke wisps from each extinguished wick
    await smokeEmitter.emitFromCandles(reducedMotion);

    // Fade background music & cake scene gradually into complete darkness (#000000)
    audioEngine.pauseMusic(reducedMotion ? 0.3 : 1.2);
    const soundToggleBtn = document.getElementById('sound-toggle-btn');
    if (soundToggleBtn) {
      soundToggleBtn.hidden = true;
    }

    if (typeof window.gsap !== 'undefined') {
      window.gsap.to(sceneEl, {
        opacity: 0,
        duration: reducedMotion ? 0.3 : 1.25,
        ease: 'power2.inOut',
        onComplete: () => {
          smokeEmitter.destroy();
          sceneEl.hidden = true;
          sceneEl.setAttribute('aria-hidden', 'true');
          onComplete?.();
        }
      });
    } else {
      sceneEl.style.opacity = '0';
      smokeEmitter.destroy();
      sceneEl.hidden = true;
      sceneEl.setAttribute('aria-hidden', 'true');
      onComplete?.();
    }
  };

  const beginMicrophoneListening = async () => {
    if (extinguished) return;
    micEnableBtn.disabled = true;

    const showMicEnablePrompt = (statusMessage, buttonLabel = 'Enable Microphone') => {
      micStatusEl.textContent = statusMessage;
      breathMeterEl.hidden = true;
      micEnableBtn.textContent = buttonLabel;
      micEnableBtn.disabled = false;
      micEnableBtn.hidden = false;
      if (typeof window.gsap !== 'undefined' && !reducedMotion) {
        window.gsap.fromTo(
          micEnableBtn,
          { opacity: 0, y: 10 },
          { opacity: 1, y: 0, duration: 0.45, ease: 'power2.out' }
        );
      } else {
        micEnableBtn.style.opacity = '1';
      }
    };

    const micStarted = await blowDetector.start({
      onLevel: ({ progress, intensity }) => {
        if (extinguished) return;
        breathFillEl.style.width = `${Math.round(progress * 100)}%`;

        // Make flames quiver & lean gently with instantaneous breath intensity
        if (!reducedMotion) {
          const tilt = (intensity * 20).toFixed(1);
          const squash = (1 - intensity * 0.24).toFixed(2);
          flames.forEach((flame) => {
            flame.style.setProperty('--breath-tilt', `${tilt}deg`);
            flame.style.setProperty('--breath-squash', squash);
          });
        }
      },
      onBlowDetected: () => {
        breathFillEl.style.width = '100%';
        handleExtinguish();
      },
      onUnavailable: (reason) => {
        if (extinguished) return;
        const messages = {
          denied: 'Microphone permission is required to blow out the candles.',
          'no-device': 'No microphone detected — connect one to blow out the candles.',
          unsupported: 'Microphone blowing is not supported in this browser.',
          suspended: 'Tap below to enable your microphone and blow out the candles.',
          error: 'Could not access microphone — please allow microphone access and retry.'
        };
        const label = reason === 'suspended' ? 'Enable Microphone' : 'Retry Microphone';
        showMicEnablePrompt(messages[reason] || messages.error, label);
      }
    });

    if (micStarted && !extinguished) {
      micEnableBtn.hidden = true;
      micStatusEl.textContent = 'Listening for your breath…';
      breathFillEl.style.width = '0%';
      breathMeterEl.hidden = false;
    }
  };

  micEnableBtn.addEventListener('click', beginMicrophoneListening);

  // Begin microphone detection ONLY once candles are lit
  const startCandleInteraction = async () => {
    if (extinguished) return;

    // Candle blowing: decrease music volume slightly while making a wish
    audioEngine.setDucked(true, 0.85);

    showPromptText('Make a wish and blow out the candles.');

    // After a short delay, escalate gently to the second required prompt
    secondPromptTimer = window.setTimeout(() => {
      if (!extinguished) {
        showPromptText('Come on, blow harder!');
      }
    }, reducedMotion ? 3200 : 4800);

    await beginMicrophoneListening();
  };

  // Entrance Choreography: Cake emerges from darkness + gentle camera push-in
  if (typeof window.gsap !== 'undefined' && !reducedMotion) {
    const { gsap } = window;
    gsap.set(sceneEl, { opacity: 0 });
    gsap.set(cameraRig, { opacity: 0, y: 26, scale: 0.9 });

    const introTl = gsap.timeline();
    introTl
      .to(sceneEl, {
        opacity: 1,
        duration: 0.9,
        ease: 'power2.out',
        onStart: () => sceneEl.classList.add('is-lit')
      })
      .to(
        cameraRig,
        {
          opacity: 1,
          y: 0,
          scale: 1.03,
          duration: 2.2,
          ease: 'power2.out'
        },
        0.15
      );
  } else {
    sceneEl.style.opacity = '1';
    sceneEl.classList.add('is-lit');
    cameraRig.style.opacity = '1';
  }

  // Light the 5 candles sequentially one by one
  const initialDelayMs = reducedMotion ? 250 : 950;
  const stepDelayMs = reducedMotion ? 140 : 380;

  flames.forEach((flame, idx) => {
    const timer = window.setTimeout(() => {
      if (extinguished) return;
      if (typeof window.gsap !== 'undefined' && !reducedMotion) {
        window.gsap.fromTo(
          flame,
          { opacity: 0, scale: 0.2 },
          {
            opacity: 1,
            scale: 1,
            duration: 0.45,
            ease: 'back.out(1.8)',
            onComplete: () => flame.classList.add('is-burning')
          }
        );
      } else {
        flame.style.opacity = '1';
        flame.style.transform = 'scale(1)';
      }

      if (crownGlow) {
        const targetGlow = ((idx + 1) / flames.length).toFixed(2);
        animateElement(crownGlow, { opacity: Number(targetGlow) }, 0.35);
      }

      if (idx === flames.length - 1) {
        // Begin candle blowing interaction right after the final candle lights
        const readyTimer = window.setTimeout(startCandleInteraction, reducedMotion ? 200 : 450);
        lightingTimers.push(readyTimer);
      }
    }, initialDelayMs + idx * stepDelayMs);

    lightingTimers.push(timer);
  });

  // Return cleanup function
  return () => {
    blowDetector.stop();
    smokeEmitter.destroy();
    if (secondPromptTimer) clearTimeout(secondPromptTimer);
    lightingTimers.forEach((id) => clearTimeout(id));
    micEnableBtn.removeEventListener('click', beginMicrophoneListening);
  };
}
