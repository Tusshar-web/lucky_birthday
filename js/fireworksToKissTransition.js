/**
 * ============================================================================
 * FIREWORKS -> GOLDEN WINDOW -> THE KISS CINEMATIC TRANSITION
 * ----------------------------------------------------------------------------
 * Connects the existing FireworksScene (city skyline with golden windows)
 * to the existing KissScene ("The Kiss" golden ASCII recreation) through:
 *   1. Natural fireworks finale + "Wanna see more?" invitation
 *   2. Selecting & illuminating a real golden window from the skyline canvas
 *   3. Smooth GSAP camera zoom into that window
 *   4. Golden-white light bloom bridging into KissScene + synchronised audio
 * ============================================================================
 */

import { audioEngine } from './audioEngine.js';

let activeCleanup = null;

/**
 * Starts the integrated Fireworks -> Golden Window -> Kiss transition scene.
 * Prevents duplicate instances if already running.
 */
export function startTransition({
  reducedMotion = false,
  duration = 28,
  onReturn = null,
  kissAudioSrc = './kiss-scene-audio.mp3'
} = {}) {
  if (activeCleanup) {
    return activeCleanup;
  }

  const rootEl = document.getElementById('scene-fireworks-kiss');
  const stageEl = document.getElementById('fw-camera-stage');
  const fwMountEl = document.getElementById('fw-mount');
  const dimEl = document.getElementById('fw-city-dim');
  const windowEl = document.getElementById('fw-featured-window');
  const inviteWrapEl = document.getElementById('fw-kiss-invite-wrap');
  const inviteBtn = document.getElementById('fw-kiss-invite-btn');
  const bloomEl = document.getElementById('fw-kiss-bloom');
  const kissHostEl = document.getElementById('kiss-scene');
  const controlsEl = document.getElementById('fw-kiss-controls');
  const replayBtn = document.getElementById('fw-kiss-replay-btn');
  const backBtn = document.getElementById('fw-kiss-back-btn');
  const soundToggleBtn = document.getElementById('sound-toggle-btn');

  if (!rootEl || !stageEl || !fwMountEl || !kissHostEl) {
    onReturn?.();
    return () => {};
  }

  const soundWasHidden = soundToggleBtn ? soundToggleBtn.hidden : true;
  if (soundToggleBtn) {
    soundToggleBtn.hidden = true;
  }

  document.body.classList.add('state-scene-2-locked');
  document.documentElement.classList.add('fw-scene-lock');

  let cleanedUp = false;
  let zooming = false;
  let kissInstance = null;
  let activeTimeline = null;
  let timers = [];

  const clearTimers = () => {
    timers.forEach((id) => window.clearTimeout(id));
    timers = [];
  };

  const resetVisualState = () => {
    zooming = false;
    if (activeTimeline) {
      activeTimeline.kill();
      activeTimeline = null;
    }
    if (window.gsap) {
      window.gsap.killTweensOf([stageEl, dimEl, windowEl, inviteWrapEl, bloomEl]);
    }

    stageEl.style.transform = 'translate3d(0px, 0px, 0px) scale(1)';
    stageEl.style.opacity = '1';
    stageEl.hidden = false;
    dimEl.style.opacity = '0';
    windowEl.style.opacity = '0';
    inviteWrapEl.style.opacity = '0';
    inviteWrapEl.hidden = true;
    inviteBtn.disabled = false;
    bloomEl.style.opacity = '0';

    kissHostEl.hidden = true;
    controlsEl?.classList.remove('is-visible');
    if (controlsEl) controlsEl.hidden = true;
  };

  const destroyKiss = () => {
    if (kissInstance) {
      try {
        kissInstance.destroy();
      } catch {
        // Ignore cleanup errors
      }
      kissInstance = null;
    }
    kissHostEl.hidden = true;
  };

  const stopFireworks = () => {
    if (window.FireworksScene) {
      try {
        window.FireworksScene.stop({ immediate: true });
      } catch {
        // Ignore
      }
    }
    fwMountEl.innerHTML = '';
  };

  const showInvitation = () => {
    if (cleanedUp || zooming) return;

    // Gradually fade out fireworks audio and background music at the finale
    audioEngine.stopSceneAudio('fireworks', 1.4).catch(() => {});
    audioEngine.stopBackgroundMusic(1.4).catch(() => {});

    inviteWrapEl.hidden = false;
    inviteBtn.disabled = false;
    if (window.gsap && !reducedMotion) {
      window.gsap.fromTo(
        inviteWrapEl,
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.9, ease: 'power2.out' }
      );
    } else {
      inviteWrapEl.style.opacity = '1';
    }
  };

  const enterKissScene = () => {
    if (cleanedUp) return;

    stopFireworks();
    stageEl.hidden = true;
    kissHostEl.hidden = false;

    if (window.KissScene) {
      kissInstance = window.KissScene.init({
        element: kissHostEl,
        audioSrc: kissAudioSrc,
        autoObserve: false
      });
      kissInstance.enter();
    }

    if (controlsEl) {
      controlsEl.hidden = false;
      timers.push(
        window.setTimeout(() => {
          if (!cleanedUp) controlsEl.classList.add('is-visible');
        }, 1200)
      );
    }

    // Dissolve the golden-white bloom gently into the golden ASCII world
    if (window.gsap && !reducedMotion) {
      window.gsap.to(bloomEl, {
        opacity: 0,
        duration: 1.5,
        delay: 0.15,
        ease: 'power2.out'
      });
    } else {
      bloomEl.style.opacity = '0';
    }
  };

  const runCameraZoom = () => {
    if (cleanedUp || zooming) return;
    zooming = true;
    inviteBtn.disabled = true;

    // Ensure fireworks & background audio are completely stopped before Kiss soundtrack starts
    audioEngine.stopSceneAudio('fireworks', 0.35).catch(() => {});
    audioEngine.stopBackgroundMusic(0.35).catch(() => {});

    const targetWin = window.FireworksScene?.getFeaturedWindow?.() || {
      x: window.innerWidth * 0.5 - 3,
      y: window.innerHeight * 0.91,
      w: 6,
      h: 8,
      cx: window.innerWidth * 0.5,
      cy: window.innerHeight * 0.91 + 4,
      viewportW: window.innerWidth,
      viewportH: window.innerHeight
    };

    const vw = Math.max(1, targetWin.viewportW || window.innerWidth);
    const vh = Math.max(1, targetWin.viewportH || window.innerHeight);
    const cx = targetWin.cx;
    const cy = targetWin.cy;

    // Position the glowing window highlight over the exact canvas window
    windowEl.style.left = `${targetWin.x}px`;
    windowEl.style.top = `${targetWin.y}px`;
    windowEl.style.width = `${Math.max(3, targetWin.w)}px`;
    windowEl.style.height = `${Math.max(4, targetWin.h)}px`;

    if (reducedMotion || !window.gsap) {
      inviteWrapEl.hidden = true;
      dimEl.style.opacity = '0.68';
      windowEl.style.opacity = '1';
      bloomEl.style.opacity = '1';
      timers.push(window.setTimeout(enterKissScene, 240));
      return;
    }

    const { gsap } = window;
    const targetScale = Math.max(
      vw / Math.max(2, targetWin.w),
      vh / Math.max(2, targetWin.h)
    ) * 1.45;

    const zoomProxy = { p: 0 };
    let kissStarted = false;

    activeTimeline = gsap.timeline();

    // Step 2: Fade out invitation, dim city, brighten the chosen golden window
    activeTimeline
      .to(inviteWrapEl, {
        opacity: 0,
        duration: 0.55,
        ease: 'power2.out',
        onComplete: () => {
          inviteWrapEl.hidden = true;
        }
      }, 0)
      .to(dimEl, { opacity: 0.68, duration: 1.0, ease: 'power2.inOut' }, 0.1)
      .to(windowEl, { opacity: 1, duration: 0.95, ease: 'power2.out' }, 0.18)
      // Step 3: Logarithmic scale camera zoom toward the window (smooth perspective)
      .to(zoomProxy, {
        p: 1,
        duration: 3.3,
        ease: 'power2.inOut',
        onUpdate: () => {
          const p = zoomProxy.p;
          const s = Math.pow(targetScale, p);
          const centerEase = 1 - Math.pow(1 - p, 2.2);
          const screenX = cx + (vw * 0.5 - cx) * centerEase;
          const screenY = cy + (vh * 0.5 - cy) * centerEase;
          const tx = screenX - s * cx;
          const ty = screenY - s * cy;
          stageEl.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0px) scale(${s.toFixed(4)})`;
        }
      }, 0.75)
      // Step 4: Golden-white bloom swells as the window fills the viewport
      .to(bloomEl, {
        opacity: 1,
        duration: 0.95,
        ease: 'power2.in'
      }, 3.1)
      .add(() => {
        if (!kissStarted) {
          kissStarted = true;
          enterKissScene();
        }
      }, 4.05);
  };

  const startFireworksShow = () => {
    if (cleanedUp) return;
    destroyKiss();
    stopFireworks();
    resetVisualState();

    rootEl.hidden = false;
    rootEl.setAttribute('aria-hidden', 'false');

    if (window.gsap && !reducedMotion) {
      window.gsap.fromTo(rootEl, { opacity: 0 }, { opacity: 1, duration: 0.65, ease: 'power2.out' });
    } else {
      rootEl.style.opacity = '1';
    }

    if (!window.FireworksScene) {
      showInvitation();
      return;
    }

    window.FireworksScene.start({
      container: fwMountEl,
      duration,
      loop: false,
      lockScroll: false,
      onStart: () => {
        if (!cleanedUp) {
          audioEngine.enterSceneAudio('fireworks', {
            fadeSeconds: 0.55,
            loop: true,
            volume: 0.72
          });
        }
      },
      onEnd: showInvitation
    });
  };

  const cleanup = () => {
    if (cleanedUp) return;
    cleanedUp = true;
    activeCleanup = null;

    clearTimers();
    if (activeTimeline) {
      activeTimeline.kill();
      activeTimeline = null;
    }
    if (window.gsap) {
      window.gsap.killTweensOf([rootEl, stageEl, dimEl, windowEl, inviteWrapEl, bloomEl]);
    }

    inviteBtn.removeEventListener('click', runCameraZoom);
    replayBtn?.removeEventListener('click', handleReplay);
    backBtn?.removeEventListener('click', handleBack);
    window.removeEventListener('keydown', handleKeyDown);

    stopFireworks();
    destroyKiss();
    audioEngine.stopSceneAudio('fireworks', 0.3).catch(() => {});

    rootEl.hidden = true;
    rootEl.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('state-scene-2-locked');
    document.documentElement.classList.remove('fw-scene-lock');
    if (soundToggleBtn) {
      soundToggleBtn.hidden = soundWasHidden;
    }
  };

  const handleBack = () => {
    if (cleanedUp) return;
    const finishExit = () => {
      cleanup();
      onReturn?.();
    };

    if (window.gsap && !reducedMotion) {
      window.gsap.to(rootEl, {
        opacity: 0,
        duration: 0.45,
        ease: 'power2.inOut',
        onComplete: finishExit
      });
    } else {
      finishExit();
    }
  };

  const handleReplay = () => {
    if (cleanedUp) return;
    clearTimers();
    startFireworksShow();
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      handleBack();
    }
  };

  inviteBtn.addEventListener('click', runCameraZoom);
  replayBtn?.addEventListener('click', handleReplay);
  backBtn?.addEventListener('click', handleBack);
  window.addEventListener('keydown', handleKeyDown);

  activeCleanup = cleanup;
  startFireworksShow();

  return cleanup;
}

export function cleanupTransition() {
  activeCleanup?.();
}
