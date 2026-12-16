/**
 * ============================================================================
 * SURPRISE VIDEO SCENE — COMPLETE BLACKOUT -> PARTY POPPER -> SONG.MP4
 * ----------------------------------------------------------------------------
 * Runs immediately after the birthday candles extinguish and fade to black:
 *   1. Holds pure black (#000000) darkness
 *   2. Triggers the energetic Web Audio party-popper SFX in the dark
 *   3. Plays song.mp4 centered in full-screen aspect-ratio-safe presentation
 *   4. Hands off smoothly to Scene 3 & 4 (Dinner Table & Gifts) once finished
 * ============================================================================
 */

import { SURPRISE_VIDEO_CONFIG } from './gifts.config.js';
import { audioEngine } from './audioEngine.js';

function populateVideoSources(videoEl) {
  if (!videoEl || videoEl.dataset.sourcesLoaded === 'true') return;
  videoEl.innerHTML = '';
  const sources = SURPRISE_VIDEO_CONFIG?.sources || ['./song.mp4', './assets/song.mp4'];
  sources.forEach((src) => {
    const sourceEl = document.createElement('source');
    sourceEl.src = src;
    sourceEl.type = 'video/mp4';
    videoEl.appendChild(sourceEl);
  });
  videoEl.dataset.sourcesLoaded = 'true';
}

/**
 * Quietly prepares video metadata/buffering during the cake scene so playback
 * starts instantaneously after the party-popper SFX.
 */
export function preloadSurpriseVideo() {
  audioEngine.preloadPartyPop();
  const videoEl = document.getElementById('surprise-video');
  if (!videoEl) return;
  populateVideoSources(videoEl);
  videoEl.preload = 'auto';
  try {
    videoEl.load();
  } catch {
    // Ignore preload errors on restricted browsers
  }
}

function waitMs(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export function enterSurpriseVideoScene({ reducedMotion, onComplete }) {
  const sceneEl = document.getElementById('scene-surprise-video');
  const videoEl = document.getElementById('surprise-video');
  const unmuteBtn = document.getElementById('video-unmute-btn');
  const soundToggleBtn = document.getElementById('sound-toggle-btn');

  let finished = false;
  let errorFallbackTimer = null;

  // Keep page scroll locked and hide floating UI so video sits on pure #000000
  document.body.classList.add('state-scene-2-locked');
  if (soundToggleBtn) {
    soundToggleBtn.hidden = true;
  }

  populateVideoSources(videoEl);
  videoEl.controls = false;
  videoEl.currentTime = 0;
  videoEl.style.opacity = '0';
  unmuteBtn.hidden = true;

  sceneEl.style.opacity = '1';
  sceneEl.hidden = false;
  sceneEl.setAttribute('aria-hidden', 'false');

  // Adapt object-fit smoothly to viewport vs video aspect ratio without heavy cropping
  const syncVideoFit = () => {
    if (!videoEl.videoWidth || !videoEl.videoHeight) return;
    const videoRatio = videoEl.videoWidth / videoEl.videoHeight;
    const viewRatio = window.innerWidth / Math.max(1, window.innerHeight);
    const ratioDiff = Math.max(videoRatio / viewRatio, viewRatio / videoRatio);
    videoEl.style.objectFit = ratioDiff <= 1.38 ? 'cover' : 'contain';
  };

  const cleanup = () => {
    if (errorFallbackTimer) {
      clearTimeout(errorFallbackTimer);
      errorFallbackTimer = null;
    }
    videoEl.removeEventListener('loadedmetadata', syncVideoFit);
    videoEl.removeEventListener('ended', handleVideoEnded);
    videoEl.removeEventListener('error', handleVideoError);
    window.removeEventListener('resize', syncVideoFit);
    window.removeEventListener('orientationchange', syncVideoFit);
    unmuteBtn.removeEventListener('click', handleManualPlayOrUnmute);
  };

  const finishScene = () => {
    if (finished) return;
    finished = true;
    cleanup();

    unmuteBtn.hidden = true;

    const finalizeHandoff = () => {
      try {
        videoEl.pause();
      } catch {
        // Ignore pause errors
      }
      sceneEl.hidden = true;
      sceneEl.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('state-scene-2-locked');

      if (soundToggleBtn) {
        soundToggleBtn.hidden = false;
      }

      // Resume romantic instrumental cleanly as the dinner table arrives
      audioEngine.resumeMusic('romantic', 1.4);
      onComplete?.();
    };

    if (typeof window.gsap !== 'undefined') {
      window.gsap.to(sceneEl, {
        opacity: 0,
        duration: reducedMotion ? 0.25 : 0.75,
        ease: 'power2.inOut',
        onComplete: finalizeHandoff
      });
    } else {
      finalizeHandoff();
    }
  };

  const handleVideoEnded = () => {
    finishScene();
  };

  const handleVideoError = () => {
    // Only fall back if no source in the <video> succeeded
    if (videoEl.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) {
      errorFallbackTimer = window.setTimeout(finishScene, 1200);
    }
  };

  const revealVideo = () => {
    if (typeof window.gsap !== 'undefined' && !reducedMotion) {
      window.gsap.to(videoEl, { opacity: 1, duration: 0.35, ease: 'power2.out' });
    } else {
      videoEl.style.opacity = '1';
    }
  };

  const handleManualPlayOrUnmute = async () => {
    unmuteBtn.hidden = true;
    videoEl.muted = false;
    try {
      await videoEl.play();
      revealVideo();
    } catch {
      finishScene();
    }
  };

  videoEl.addEventListener('loadedmetadata', syncVideoFit);
  videoEl.addEventListener('ended', handleVideoEnded);
  videoEl.addEventListener('error', handleVideoError);
  window.addEventListener('resize', syncVideoFit, { passive: true });
  window.addEventListener('orientationchange', syncVideoFit, { passive: true });
  unmuteBtn.addEventListener('click', handleManualPlayOrUnmute);
  syncVideoFit();

  // Orchestrate: Pure Black Hold -> pop.mp3 -> Surprise Video Playback
  (async () => {
    // Hold complete darkness intentionally before pop.mp3
    await waitMs(reducedMotion ? 220 : 420);
    if (finished) return;

    // Ensure Web Audio is active and play pop.mp3 in complete darkness
    await audioEngine.unlock();
    await audioEngine.playPartyPopper();
    if (finished) return;

    // Start playing song.mp4 centered in pure black
    videoEl.muted = audioEngine.muted;

    try {
      await videoEl.play();
      revealVideo();
    } catch {
      // Autoplay fallback if browser blocks unmuted video without direct click gesture
      try {
        videoEl.muted = true;
        await videoEl.play();
        revealVideo();
        if (!audioEngine.muted) {
          unmuteBtn.textContent = 'Tap for sound';
          unmuteBtn.hidden = false;
        }
      } catch {
        // Fallback if browser blocks even muted play
        unmuteBtn.textContent = 'Tap to play surprise';
        unmuteBtn.hidden = false;
      }
    }
  })();

  return () => {
    finished = true;
    cleanup();
    try {
      videoEl.pause();
    } catch {
      // Ignore
    }
    sceneEl.hidden = true;
    sceneEl.setAttribute('aria-hidden', 'true');
  };
}
