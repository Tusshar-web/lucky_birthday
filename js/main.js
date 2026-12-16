/**
 * ============================================================================
 * MAIN EXPERIENCE ORCHESTRATOR
 * ----------------------------------------------------------------------------
 * Coordinates the continuous journey & scene-synced audio:
 *   Scene 1 (19 -> Page 20 + celebration)
 *     -> Scene 2 (Three-layer cake, candle lighting, blow/manual extinguish, smoke)
 *       -> Scene 3 & 4 (Dinner table, cake slice, three interactive gifts, final note)
 * ============================================================================
 */

import { initAgeScrollScene } from './scrollScene.js';
import { enterWishLetterScene } from './wishLetterScene.js';
import { enterCandleScene } from './candleScene.js';
import { enterSurpriseVideoScene } from './surpriseVideoScene.js';
import { initTableHeaderScene } from './tableHeaderScene.js';
import { enterTableGiftsScene } from './tableGiftsScene.js';
import { audioEngine } from './audioEngine.js';

function setupAudioControls() {
  const soundBtn = document.getElementById('sound-toggle-btn');
  const soundLabel = document.getElementById('sound-toggle-label');

  const syncButtonUI = ({ muted, unlocked }) => {
    if (!soundBtn || !soundLabel) return;
    if (muted) {
      soundBtn.classList.remove('is-active');
      soundBtn.setAttribute('aria-pressed', 'false');
      soundBtn.setAttribute('aria-label', 'Unmute sound');
      soundLabel.textContent = 'Sound Off';
    } else if (!unlocked) {
      soundBtn.classList.remove('is-active');
      soundBtn.setAttribute('aria-pressed', 'false');
      soundBtn.setAttribute('aria-label', 'Enable sound');
      soundLabel.textContent = 'Tap for Sound';
    } else {
      soundBtn.classList.add('is-active');
      soundBtn.setAttribute('aria-pressed', 'true');
      soundBtn.setAttribute('aria-label', 'Mute sound');
      soundLabel.textContent = 'Sound On';
    }
  };

  audioEngine.onStateChange = syncButtonUI;

  const revealSoundButton = () => {
    if (soundBtn && soundBtn.hidden) {
      soundBtn.hidden = false;
    }
  };

  soundBtn?.addEventListener('click', async () => {
    await audioEngine.toggleMute();
  });

  // Unlock Web Audio transparently on the visitor's first gesture anywhere
  const handleFirstGesture = async () => {
    revealSoundButton();
    const unlocked = await audioEngine.unlock();
    if (unlocked) {
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('touchstart', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
    }
  };

  window.addEventListener('pointerdown', handleFirstGesture, { passive: true });
  window.addEventListener('touchstart', handleFirstGesture, { passive: true });
  window.addEventListener('keydown', handleFirstGesture, { passive: true });

  return { revealSoundButton, syncButtonUI };
}

function initExperience() {
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const reducedMotion = motionQuery.matches;

  const { revealSoundButton, syncButtonUI } = setupAudioControls();
  let cleanupCurrentScene = null;

  // Scene 1: Soft ambient piano creating suspense
  audioEngine.setMusicCue('ambientSuspense', { fadeSeconds: 1.8 });
  syncButtonUI(audioEngine.getStatus());

  const startTableScene = () => {
    cleanupCurrentScene?.();
    const cleanupHeader = initTableHeaderScene({ reducedMotion });
    const cleanupTable = enterTableGiftsScene({ reducedMotion });
    cleanupCurrentScene = () => {
      cleanupHeader?.();
      cleanupTable?.();
    };
  };

  const startSurpriseVideoScene = () => {
    cleanupCurrentScene?.();
    cleanupCurrentScene = enterSurpriseVideoScene({
      reducedMotion,
      onComplete: startTableScene
    });
  };

  const startCandleScene = () => {
    revealSoundButton();
    cleanupCurrentScene?.();
    cleanupCurrentScene = enterCandleScene({
      reducedMotion,
      onComplete: startSurpriseVideoScene
    });
  };

  const startWishLetterScene = () => {
    revealSoundButton();
    cleanupCurrentScene?.();
    cleanupCurrentScene = enterWishLetterScene({
      reducedMotion,
      onComplete: startCandleScene
    });
  };

  cleanupCurrentScene = initAgeScrollScene({
    reducedMotion,
    onPageTwentyReveal: () => {
      revealSoundButton();
    },
    onComplete: startWishLetterScene
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initExperience);
} else {
  initExperience();
}
