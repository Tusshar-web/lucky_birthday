/**
 * ============================================================================
 * GIFT 3 — INTERACTIVE 3D GARDEN SCENE (lucky_garden.html)
 * ----------------------------------------------------------------------------
 * Opens lucky_garden.html full-screen inside #scene-garden when Gift 3 opens,
 * unloads the WebGL iframe cleanly upon returning to the dinner table, and
 * preserves all session/gift unlock state without leaving the main experience.
 * ============================================================================
 */

import { audioEngine } from './audioEngine.js';

let activeCleanup = null;

export function openGardenScene({ gift, reducedMotion, onReturn, onOpenFireworks }) {
  if (activeCleanup) {
    return activeCleanup;
  }

  const sceneEl = document.getElementById('scene-garden');
  const iframeEl = document.getElementById('garden-iframe');
  const loadingEl = document.getElementById('garden-loading');
  const backBtn = document.getElementById('garden-back-btn');
  const soundToggleBtn = document.getElementById('sound-toggle-btn');

  if (!sceneEl || !iframeEl || !backBtn) {
    onReturn?.();
    return () => {};
  }

  const soundWasHidden = soundToggleBtn ? soundToggleBtn.hidden : true;
  if (soundToggleBtn) {
    soundToggleBtn.hidden = true;
  }

  document.body.classList.add('state-scene-2-locked');
  if (loadingEl) {
    loadingEl.hidden = false;
  }

  // Garden scene: play ONLY garden.wav and silence any previous scene music
  audioEngine.enterSceneAudio('garden', { fadeSeconds: 0.9, loop: true, volume: 0.68 });

  sceneEl.style.opacity = reducedMotion ? '1' : '0';
  sceneEl.hidden = false;
  sceneEl.setAttribute('aria-hidden', 'false');

  iframeEl.src = gift?.sceneUrl || './lucky_garden.html';

  if (typeof window.gsap !== 'undefined' && !reducedMotion) {
    window.gsap.to(sceneEl, { opacity: 1, duration: 0.6, ease: 'power2.out' });
  } else {
    sceneEl.style.opacity = '1';
  }

  let closed = false;

  const handleLoad = () => {
    if (closed) return;
    if (loadingEl) {
      loadingEl.hidden = true;
    }
  };

  const cleanupListeners = () => {
    iframeEl.removeEventListener('load', handleLoad);
    backBtn.removeEventListener('click', handleBackClick);
    window.removeEventListener('keydown', handleKeyDown);
    window.removeEventListener('message', handleMessage);
  };

  const releaseResources = () => {
    closed = true;
    activeCleanup = null;
    cleanupListeners();
    audioEngine.stopSceneAudio('garden', 0.45);
    try {
      iframeEl.src = 'about:blank';
    } catch {
      // Ignore iframe reset errors
    }
    sceneEl.hidden = true;
    sceneEl.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('state-scene-2-locked');
    if (soundToggleBtn) {
      soundToggleBtn.hidden = soundWasHidden;
    }
  };

  const handleReturn = (afterClose) => {
    if (closed) return;
    closed = true;
    cleanupListeners();
    audioEngine.stopSceneAudio('garden', 0.45);

    const finishReturn = () => {
      activeCleanup = null;
      try {
        iframeEl.src = 'about:blank';
      } catch {
        // Ignore iframe reset errors
      }
      sceneEl.hidden = true;
      sceneEl.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('state-scene-2-locked');
      if (soundToggleBtn) {
        soundToggleBtn.hidden = soundWasHidden;
      }
      if (typeof afterClose === 'function') {
        afterClose();
      } else {
        onReturn?.();
      }
    };

    if (typeof window.gsap !== 'undefined' && !reducedMotion) {
      window.gsap.to(sceneEl, {
        opacity: 0,
        duration: 0.45,
        ease: 'power2.inOut',
        onComplete: finishReturn
      });
    } else {
      finishReturn();
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      handleReturn();
    }
  };

  const handleMessage = (event) => {
    if (event.source !== iframeEl.contentWindow) return;
    if (event.data?.type === 'lucky-garden-return') {
      handleReturn();
    } else if (event.data?.type === 'lucky-garden-fireworks') {
      handleReturn(onOpenFireworks);
    }
  };

  const handleBackClick = () => handleReturn();

  iframeEl.addEventListener('load', handleLoad);
  backBtn.addEventListener('click', handleBackClick);
  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('message', handleMessage);

  activeCleanup = () => {
    if (!closed) {
      releaseResources();
    }
  };

  return activeCleanup;
}
