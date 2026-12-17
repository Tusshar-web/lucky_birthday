/**
 * ============================================================================
 * GIFT 2 — BIRTHDAY WISHES VIDEO EXPERIENCE (assets/wishes.mp4)
 * ----------------------------------------------------------------------------
 * Opens a dedicated pure-black full-viewport video viewer when the user clicks
 * "Play your wishes ♡" inside Gift 2. Plays wishes.mp4 with its original audio,
 * ensures background music does not overlap, shows a loading indicator while
 * buffering, handles errors with a retry button, and reveals "Replay video ♡"
 * and "Back to birthday table" strictly after playback ends.
 * ============================================================================
 */

import { WISHES_VIDEO_CONFIG } from './gifts.config.js';
import { audioEngine } from './audioEngine.js';

let activeInstanceCleanup = null;

function ensureVideoSources(videoEl) {
  if (!videoEl || videoEl.dataset.wishesLoaded === 'true') return;
  videoEl.innerHTML = '';
  const sources = WISHES_VIDEO_CONFIG?.sources || ['./assets/wishes.mp4'];
  sources.forEach((src) => {
    const sourceEl = document.createElement('source');
    sourceEl.src = src;
    sourceEl.type = 'video/mp4';
    videoEl.appendChild(sourceEl);
  });
  videoEl.dataset.wishesLoaded = 'true';
}

export function openWishesVideoScene({ reducedMotion, onReturn }) {
  // Prevent duplicate playback instances
  if (activeInstanceCleanup) {
    return activeInstanceCleanup;
  }

  const sceneEl = document.getElementById('scene-wishes-video');
  const videoEl = document.getElementById('wishes-video-el');
  const loadingEl = document.getElementById('wishes-video-status');
  const endedOverlayEl = document.getElementById('wishes-ended-actions');
  const errorOverlayEl = document.getElementById('wishes-error-actions');
  const replayBtn = document.getElementById('wishes-replay-btn');
  const backFromEndedBtn = document.getElementById('wishes-back-btn');
  const retryBtn = document.getElementById('wishes-retry-btn');
  const backFromErrorBtn = document.getElementById('wishes-error-back-btn');
  const soundToggleBtn = document.getElementById('sound-toggle-btn');

  if (!sceneEl || !videoEl) {
    onReturn?.();
    return () => {};
  }

  let closed = false;
  let playAttemptId = 0;

  // Lock background scroll & hide floating music toggle while wishes video plays
  document.body.classList.add('state-scene-2-locked');
  if (soundToggleBtn) {
    soundToggleBtn.hidden = true;
  }

  ensureVideoSources(videoEl);
  videoEl.controls = false;
  videoEl.muted = false;
  videoEl.setAttribute('playsinline', '');
  videoEl.setAttribute('webkit-playsinline', '');
  videoEl.classList.remove('is-visible');

  loadingEl.hidden = false;
  endedOverlayEl.hidden = true;
  errorOverlayEl.hidden = true;

  sceneEl.style.opacity = reducedMotion ? '1' : '0';
  sceneEl.hidden = false;
  sceneEl.setAttribute('aria-hidden', 'false');

  if (typeof window.gsap !== 'undefined' && !reducedMotion) {
    window.gsap.to(sceneEl, { opacity: 1, duration: 0.5, ease: 'power2.out' });
  } else {
    sceneEl.style.opacity = '1';
  }

  const startPlayback = async ({ reload = false } = {}) => {
    if (closed) return;
    const currentAttempt = ++playAttemptId;

    endedOverlayEl.hidden = true;
    errorOverlayEl.hidden = true;
    loadingEl.hidden = false;
    videoEl.classList.remove('is-visible');

    // Stop dinner-table background music completely so audio never overlaps
    await audioEngine.stopBackgroundMusic(reducedMotion ? 0.15 : 0.35);
    if (closed || currentAttempt !== playAttemptId) return;

    if (reload) {
      videoEl.dataset.wishesLoaded = '';
      ensureVideoSources(videoEl);
      try {
        videoEl.load();
      } catch {
        // Ignore load errors
      }
    }

    try {
      videoEl.currentTime = 0;
    } catch {
      // Ignore seek error before metadata loads
    }
    videoEl.muted = false;

    try {
      await videoEl.play();
      if (closed || currentAttempt !== playAttemptId) return;
      loadingEl.hidden = true;
      videoEl.classList.add('is-visible');
    } catch {
      if (closed || currentAttempt !== playAttemptId) return;
      loadingEl.hidden = true;
      errorOverlayEl.hidden = false;
      retryBtn?.focus();
    }
  };

  const handlePlaying = () => {
    if (closed) return;
    loadingEl.hidden = true;
    errorOverlayEl.hidden = true;
    endedOverlayEl.hidden = true;
    videoEl.classList.add('is-visible');
  };

  const handleWaiting = () => {
    if (closed || !endedOverlayEl.hidden || !errorOverlayEl.hidden) return;
    loadingEl.hidden = false;
  };

  const handleCanPlay = () => {
    if (closed || !endedOverlayEl.hidden || !errorOverlayEl.hidden) return;
    if (!videoEl.paused) {
      loadingEl.hidden = true;
      videoEl.classList.add('is-visible');
    }
  };

  const handleEnded = () => {
    if (closed) return;
    loadingEl.hidden = true;
    errorOverlayEl.hidden = true;
    endedOverlayEl.hidden = false;
    replayBtn?.focus();
  };

  const handleError = () => {
    if (closed) return;
    if (videoEl.networkState === HTMLMediaElement.NETWORK_NO_SOURCE || videoEl.error) {
      loadingEl.hidden = true;
      endedOverlayEl.hidden = true;
      errorOverlayEl.hidden = false;
      retryBtn?.focus();
    }
  };

  const cleanupListeners = () => {
    videoEl.removeEventListener('playing', handlePlaying);
    videoEl.removeEventListener('waiting', handleWaiting);
    videoEl.removeEventListener('canplay', handleCanPlay);
    videoEl.removeEventListener('ended', handleEnded);
    videoEl.removeEventListener('error', handleError);
    replayBtn?.removeEventListener('click', handleReplay);
    retryBtn?.removeEventListener('click', handleRetry);
    backFromEndedBtn?.removeEventListener('click', handleBack);
    backFromErrorBtn?.removeEventListener('click', handleBack);
    window.removeEventListener('keydown', handleKeyDown);
  };

  const closeScene = () => {
    if (closed) return;
    closed = true;
    playAttemptId += 1;
    cleanupListeners();
    activeInstanceCleanup = null;

    try {
      videoEl.pause();
      videoEl.currentTime = 0;
    } catch {
      // Ignore pause/seek errors
    }

    const finalizeReturn = () => {
      videoEl.classList.remove('is-visible');
      endedOverlayEl.hidden = true;
      errorOverlayEl.hidden = true;
      loadingEl.hidden = true;
      sceneEl.hidden = true;
      sceneEl.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('state-scene-2-locked');

      if (soundToggleBtn) {
        soundToggleBtn.hidden = false;
      }

      // Restore dinner-table romantic instrumental without restarting the website
      audioEngine.resumeMusic('romantic', 1.2);
      onReturn?.();
    };

    if (typeof window.gsap !== 'undefined' && !reducedMotion) {
      window.gsap.to(sceneEl, {
        opacity: 0,
        duration: 0.45,
        ease: 'power2.inOut',
        onComplete: finalizeReturn
      });
    } else {
      finalizeReturn();
    }
  };

  const handleReplay = () => {
    startPlayback({ reload: false });
  };

  const handleRetry = () => {
    startPlayback({ reload: true });
  };

  const handleBack = () => {
    closeScene();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      closeScene();
    }
  };

  videoEl.addEventListener('playing', handlePlaying);
  videoEl.addEventListener('waiting', handleWaiting);
  videoEl.addEventListener('canplay', handleCanPlay);
  videoEl.addEventListener('ended', handleEnded);
  videoEl.addEventListener('error', handleError);
  replayBtn?.addEventListener('click', handleReplay);
  retryBtn?.addEventListener('click', handleRetry);
  backFromEndedBtn?.addEventListener('click', handleBack);
  backFromErrorBtn?.addEventListener('click', handleBack);
  window.addEventListener('keydown', handleKeyDown);

  activeInstanceCleanup = () => {
    if (closed) return;
    closed = true;
    playAttemptId += 1;
    cleanupListeners();
    activeInstanceCleanup = null;
    try {
      videoEl.pause();
      videoEl.currentTime = 0;
    } catch {
      // Ignore
    }
    sceneEl.hidden = true;
    sceneEl.setAttribute('aria-hidden', 'true');
  };

  startPlayback({ reload: false });
  return activeInstanceCleanup;
}
