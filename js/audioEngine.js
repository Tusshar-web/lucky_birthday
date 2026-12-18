/**
 * ============================================================================
 * CINEMATIC AUDIO ENGINE (Web Audio API + Optional Custom Track Support)
 * ----------------------------------------------------------------------------
 * Provides continuous, gapless scene-synced music and subtle sound effects:
 *   - 19 -> 20: Soft ambient felt piano creating gentle suspense
 *   - Page 20 reveal: Warm luminous chime flourish
 *   - Cake reveal: Romantic instrumental gradually fades in
 *   - Candle blowing: Music ducks slightly
 *   - Candles extinguished: Subtle magical shimmer & breath-puff SFX
 *   - Dinner table: Romantic instrumental continues at warm listening level
 *   - Gift opening: Distinct soft ribbon-swish & chime SFX per gift
 *   - Final birthday message: Emotional piano & warm acoustic arpeggio
 *
 * Also supports optional custom audio files configured in js/gifts.config.js.
 * ============================================================================
 */

import { AUDIO_CONFIG, SCENE_AUDIO_CONFIG } from './gifts.config.js';

const MIDI_TO_HZ = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

// Musical note helpers (MIDI note numbers)
const N = {
  F2: 41, G2: 43, A2: 45, Bb2: 46, C3: 48, D3: 50, E3: 52, F3: 53, G3: 55, A3: 57, Bb3: 58, B3: 59,
  C4: 60, D4: 62, E4: 64, F4: 65, G4: 67, A4: 69, Bb4: 70, B4: 71,
  C5: 72, Cs5: 73, D5: 74, Ds5: 75, E5: 76, F5: 77, G5: 79, A5: 81, B5: 83,
  C6: 84, Cs6: 85, D6: 86, Ds6: 87, E6: 88, G6: 91, B6: 95, D7: 98, G7: 103
};

class CinematicAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicBus = null;
    this.sfxBus = null;
    this.reverbNode = null;
    this.noiseBuffer = null;

    this.muted = false;
    this.unlocked = false;
    this.currentSceneCue = null; // 'ambientSuspense' | 'romantic' | 'finalEmotional'
    this.isDucked = false;
    this.loopTimer = null;
    this.stepIndex = 0;

    // Optional custom <audio> elements if user configures file paths
    this.customTracks = new Map();
    this.activeCustomAudio = null;
    this.activeMusicNodes = new Set();
    this.musicStopped = false;

    // Scene-isolated environmental <audio> elements (e.g., garden.wav, firework.mp3)
    this.sceneAudioChannels = new Map();
    this.activeSceneAudio = null;
    this.sceneAudioRetryCleanup = null;

    // Preloaded party-pop audio asset (pop.mp3)
    this.popRawBytes = null;
    this.popBuffer = null;
    this.popResolvedUrl = null;
    this.popPreloadPromise = null;

    this.onStateChange = null;
  }

  /**
   * Initializes AudioContext and audio graph lazily on first gesture or cue.
   */
  #ensureContext() {
    if (this.ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    this.ctx = new AudioCtx();

    // Master dynamics & warmth
    const compressor = this.ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 18;
    compressor.ratio.value = 3;
    compressor.attack.value = 0.015;
    compressor.release.value = 0.25;

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.88;

    this.musicBus = this.ctx.createGain();
    this.musicBus.gain.value = 0.85;

    this.sfxBus = this.ctx.createGain();
    this.sfxBus.gain.value = 0.9;

    // Warm stereo room reverb
    this.reverbNode = this.#createWarmReverb(2.5, 2.2);
    const reverbReturn = this.ctx.createGain();
    reverbReturn.gain.value = 0.38;

    this.musicBus.connect(compressor);
    this.musicBus.connect(this.reverbNode);
    this.sfxBus.connect(compressor);
    this.sfxBus.connect(this.reverbNode);

    this.reverbNode.connect(reverbReturn);
    reverbReturn.connect(compressor);

    compressor.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    this.noiseBuffer = this.#createNoiseBuffer(2.0);
    return true;
  }

  #createWarmReverb(durationSec, decay) {
    const rate = this.ctx.sampleRate;
    const length = Math.floor(rate * durationSec);
    const impulse = this.ctx.createBuffer(2, length, rate);

    for (let ch = 0; ch < 2; ch += 1) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i += 1) {
        const env = Math.pow(1 - i / length, decay);
        const white = (Math.random() * 2 - 1) * env;
        // Simple 1-pole lowpass to keep reverb tail silky & warm
        lp = lp * 0.72 + white * 0.28;
        data[i] = lp;
      }
    }

    const convolver = this.ctx.createConvolver();
    convolver.buffer = impulse;
    return convolver;
  }

  #createNoiseBuffer(durationSec) {
    const rate = this.ctx.sampleRate;
    const length = Math.floor(rate * durationSec);
    const buffer = this.ctx.createBuffer(1, length, rate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  /**
   * Unlocks Web Audio on user interaction (click, tap, keydown).
   */
  async unlock() {
    if (!this.#ensureContext()) return false;
    if (this.ctx.state === 'suspended') {
      try {
        await Promise.race([
          this.ctx.resume(),
          new Promise((_, reject) => window.setTimeout(() => reject(new Error('timeout')), 300))
        ]);
      } catch {
        this.onStateChange?.(this.getStatus());
        return false;
      }
    }

    this.unlocked = this.ctx.state === 'running';
    if (
      this.unlocked &&
      !this.musicStopped &&
      this.currentSceneCue &&
      !this.loopTimer &&
      !this.activeCustomAudio
    ) {
      this.#startSceneLoop(this.currentSceneCue);
    }
    this.onStateChange?.(this.getStatus());
    return this.unlocked;
  }

  getStatus() {
    return {
      muted: this.muted,
      unlocked: this.unlocked,
      cue: this.currentSceneCue
    };
  }

  async toggleMute() {
    this.muted = !this.muted;
    if (!this.muted && !this.unlocked) {
      await this.unlock();
    }
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.88, now, 0.08);
    }
    if (this.activeCustomAudio) {
      this.activeCustomAudio.muted = this.muted;
    }
    if (this.activeSceneAudio?.audio) {
      this.activeSceneAudio.audio.muted = this.muted;
    }
    this.onStateChange?.(this.getStatus());
    return this.muted;
  }

  /**
   * Switches or crossfades to the named music cue:
   * 'ambientSuspense' | 'romantic' | 'finalEmotional'
   */
  setMusicCue(cueName, { fadeSeconds = 1.6 } = {}) {
    if (this.activeSceneAudio) {
      this.stopSceneAudio(null, 0.45);
    }
    if (this.currentSceneCue === cueName && !this.musicStopped) return;
    this.musicStopped = false;
    this.currentSceneCue = cueName;
    this.stepIndex = 0;

    // If user configured a custom MP3/audio path for this cue, use it
    const customUrl = AUDIO_CONFIG?.tracks?.[cueName];
    if (customUrl) {
      this.#playCustomTrack(cueName, customUrl, fadeSeconds);
      return;
    }

    this.#stopCustomTrack(fadeSeconds * 0.6);

    if (!this.#ensureContext()) return;
    if (this.ctx.state === 'running') {
      this.unlocked = true;
      this.#startSceneLoop(cueName, fadeSeconds);
    }
    this.onStateChange?.(this.getStatus());
  }

  /**
   * Gently reduces or restores music volume (used during candle blowing -> dinner table).
   */
  setDucked(ducked, transitionSeconds = 0.85) {
    this.isDucked = ducked;
    const targetLevel = ducked ? 0.36 : 0.85;

    if (this.musicBus && this.ctx) {
      const now = this.ctx.currentTime;
      this.musicBus.gain.cancelScheduledValues(now);
      this.musicBus.gain.setTargetAtTime(targetLevel, now, Math.max(0.12, transitionSeconds / 3));
    }

    if (this.activeCustomAudio) {
      this.activeCustomAudio.volume = ducked ? 0.32 : 0.82;
    }
  }

  /**
   * Fades out and completely stops all background music sources (Web Audio loops
   * and oscillators + custom <audio> tracks) so pop.mp3 and song.mp4 play cleanly.
   */
  async stopBackgroundMusic(fadeSeconds = 0.85) {
    this.musicStopped = true;
    this.currentSceneCue = null;
    this.#stopLoop();

    if (this.musicBus && this.ctx) {
      const now = this.ctx.currentTime;
      this.musicBus.gain.cancelScheduledValues(now);
      this.musicBus.gain.setTargetAtTime(0.0001, now, Math.max(0.04, fadeSeconds / 4));
    }

    const customPromise = this.activeCustomAudio
      ? this.#stopCustomTrack(fadeSeconds)
      : Promise.resolve();

    const waitMs = Math.max(80, Math.round(fadeSeconds * 550));
    await Promise.all([
      customPromise,
      new Promise((resolve) => window.setTimeout(resolve, waitMs))
    ]);

    // Stop and disconnect every scheduled background oscillator node
    this.activeMusicNodes.forEach((node) => {
      try {
        node.stop();
      } catch {
        // Ignore already-stopped nodes
      }
      try {
        node.disconnect();
      } catch {
        // Ignore disconnect errors
      }
    });
    this.activeMusicNodes.clear();

    if (this.musicBus && this.ctx) {
      const now = this.ctx.currentTime;
      this.musicBus.gain.cancelScheduledValues(now);
      this.musicBus.gain.setValueAtTime(0.0001, now);
    }
  }

  /**
   * Plays a strictly scene-restricted environmental audio file ('garden' -> garden.wav,
   * 'fireworks' -> firework.mp3). Stops any previous scene audio and background music
   * so only the active scene's environmental sound plays, without duplicate instances.
   */
  async enterSceneAudio(sceneName, { fadeSeconds = 0.85, loop = true, volume = 0.72 } = {}) {
    const src = SCENE_AUDIO_CONFIG?.[sceneName];
    if (!src) return false;

    if (this.sceneAudioRetryCleanup) {
      this.sceneAudioRetryCleanup();
      this.sceneAudioRetryCleanup = null;
    }

    await Promise.all([
      this.stopSceneAudio(null, 0.35),
      this.stopBackgroundMusic(0.35)
    ]);

    let audio = this.sceneAudioChannels.get(sceneName);
    if (!audio) {
      audio = new Audio(src);
      audio.preload = 'auto';
      audio.setAttribute('playsinline', '');
      this.sceneAudioChannels.set(sceneName, audio);
    }

    audio.loop = !!loop;
    audio.muted = this.muted;
    audio.volume = 0;
    try {
      audio.currentTime = 0;
    } catch {
      // Ignore seek errors before metadata loads
    }

    const entry = {
      scene: sceneName,
      audio,
      fadeTimer: null,
      targetVolume: volume,
      stopped: false
    };
    this.activeSceneAudio = entry;

    const fadeIn = () => {
      if (entry.stopped || this.activeSceneAudio !== entry) return;
      if (entry.fadeTimer) clearInterval(entry.fadeTimer);
      const steps = 16;
      const stepMs = Math.max(20, Math.round((fadeSeconds * 1000) / steps));
      let count = 0;
      entry.fadeTimer = window.setInterval(() => {
        if (entry.stopped || this.activeSceneAudio !== entry) {
          clearInterval(entry.fadeTimer);
          entry.fadeTimer = null;
          return;
        }
        count += 1;
        audio.volume = Math.min(entry.targetVolume, (count / steps) * entry.targetVolume);
        if (count >= steps) {
          clearInterval(entry.fadeTimer);
          entry.fadeTimer = null;
        }
      }, stepMs);
    };

    const tryPlay = () => {
      if (entry.stopped || this.activeSceneAudio !== entry) return Promise.resolve(false);
      return audio.play().then(() => {
        fadeIn();
        return true;
      }).catch(() => {
        // Respect browser autoplay: retry once on next user interaction while still in scene
        if (!entry.stopped && this.activeSceneAudio === entry && !this.sceneAudioRetryCleanup) {
          const onGesture = () => {
            this.sceneAudioRetryCleanup?.();
            this.sceneAudioRetryCleanup = null;
            if (!entry.stopped && this.activeSceneAudio === entry) {
              tryPlay();
            }
          };
          window.addEventListener('pointerdown', onGesture, { once: true, passive: true });
          window.addEventListener('keydown', onGesture, { once: true, passive: true });
          this.sceneAudioRetryCleanup = () => {
            window.removeEventListener('pointerdown', onGesture);
            window.removeEventListener('keydown', onGesture);
          };
        }
        return false;
      });
    };

    return tryPlay();
  }

  /**
   * Fades out and stops the active scene environmental audio (or only if matching sceneName).
   */
  async stopSceneAudio(sceneName = null, fadeSeconds = 0.5) {
    if (this.sceneAudioRetryCleanup) {
      this.sceneAudioRetryCleanup();
      this.sceneAudioRetryCleanup = null;
    }

    const entry = this.activeSceneAudio;
    if (!entry) return;
    if (sceneName && entry.scene !== sceneName) return;

    entry.stopped = true;
    this.activeSceneAudio = null;
    if (entry.fadeTimer) {
      clearInterval(entry.fadeTimer);
      entry.fadeTimer = null;
    }

    const { audio } = entry;
    const startVol = audio.volume;
    const steps = 10;
    const stepMs = Math.max(15, Math.round((fadeSeconds * 1000) / steps));

    await new Promise((resolve) => {
      if (audio.paused || startVol <= 0.001 || fadeSeconds <= 0.05) {
        audio.pause();
        try {
          audio.currentTime = 0;
        } catch {
          // Ignore seek errors
        }
        resolve();
        return;
      }

      let count = 0;
      const timer = window.setInterval(() => {
        count += 1;
        audio.volume = Math.max(0, startVol * (1 - count / steps));
        if (count >= steps) {
          clearInterval(timer);
          audio.pause();
          try {
            audio.currentTime = 0;
          } catch {
            // Ignore seek errors
          }
          resolve();
        }
      }, stepMs);
    });
  }

  /**
   * Smoothly fades out and stops background music (delegates to stopBackgroundMusic).
   */
  pauseMusic(fadeSeconds = 1.0) {
    return this.stopBackgroundMusic(fadeSeconds);
  }

  /**
   * Resumes background music smoothly after the surprise video finishes.
   */
  resumeMusic(cueName = 'romantic', fadeSeconds = 1.4) {
    this.musicStopped = false;
    this.currentSceneCue = null; // Force re-start cleanly
    this.isDucked = false;
    this.setMusicCue(cueName, { fadeSeconds });
  }

  #trackMusicNode(node) {
    this.activeMusicNodes.add(node);
    node.onended = () => {
      this.activeMusicNodes.delete(node);
      try {
        node.disconnect();
      } catch {
        // Ignore
      }
    };
  }

  #stopLoop() {
    if (this.loopTimer) {
      clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
  }

  #startSceneLoop(cueName, fadeSeconds = 1.5) {
    this.#stopLoop();
    if (!this.ctx || this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    const baseGain = this.isDucked ? 0.36 : 0.85;
    this.musicBus.gain.cancelScheduledValues(now);
    this.musicBus.gain.setValueAtTime(Math.max(0.001, this.musicBus.gain.value * 0.35), now);
    this.musicBus.gain.setTargetAtTime(baseGain, now, Math.max(0.2, fadeSeconds / 2.5));

    if (cueName === 'ambientSuspense') {
      this.#tickAmbientSuspense();
      this.loopTimer = window.setInterval(() => this.#tickAmbientSuspense(), 2100);
    } else if (cueName === 'romantic') {
      this.#tickRomantic();
      this.loopTimer = window.setInterval(() => this.#tickRomantic(), 820);
    } else if (cueName === 'finalEmotional') {
      this.#tickFinalEmotional();
      this.loopTimer = window.setInterval(() => this.#tickFinalEmotional(), 760);
    }
  }

  /* ------------------------------------------------------------------------
     INSTRUMENT SYNTHESIS VOICES
     ------------------------------------------------------------------------ */

  #playFeltPiano(midi, { gain = 0.14, duration = 2.6, brightness = 1350, delay = 0 } = {}) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime + delay;
    const freq = MIDI_TO_HZ(midi);

    const oscMain = this.ctx.createOscillator();
    const oscHarm = this.ctx.createOscillator();
    oscMain.type = 'sine';
    oscHarm.type = 'triangle';
    oscMain.frequency.setValueAtTime(freq, t);
    oscHarm.frequency.setValueAtTime(freq * 2, t);
    oscHarm.detune.setValueAtTime(3.5, t);

    const harmGain = this.ctx.createGain();
    harmGain.gain.setValueAtTime(0.18, t);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(brightness, t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(380, brightness * 0.45), t + duration);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(gain, t + 0.022);
    env.gain.exponentialRampToValueAtTime(gain * 0.38, t + duration * 0.35);
    env.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    oscMain.connect(filter);
    oscHarm.connect(harmGain);
    harmGain.connect(filter);
    filter.connect(env);
    env.connect(this.musicBus);

    this.#trackMusicNode(oscMain);
    this.#trackMusicNode(oscHarm);
    oscMain.start(t);
    oscHarm.start(t);
    oscMain.stop(t + duration + 0.05);
    oscHarm.stop(t + duration + 0.05);
  }

  #playWarmPad(midis, { gain = 0.045, duration = 4.2, delay = 0 } = {}) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime + delay;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(760, t);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(gain, t + 1.15);
    env.gain.setValueAtTime(gain, t + duration * 0.55);
    env.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    filter.connect(env);
    env.connect(this.musicBus);

    midis.forEach((midi, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(MIDI_TO_HZ(midi), t);
      osc.detune.setValueAtTime((idx - 1) * 4.5, t);
      osc.connect(filter);
      this.#trackMusicNode(osc);
      osc.start(t);
      osc.stop(t + duration + 0.06);
    });
  }

  #playAcousticPluck(midi, { gain = 0.11, duration = 2.1, delay = 0 } = {}) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime + delay;
    const freq = MIDI_TO_HZ(midi);

    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);

    const oscSub = this.ctx.createOscillator();
    oscSub.type = 'sine';
    oscSub.frequency.setValueAtTime(freq, t);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, t);
    filter.frequency.exponentialRampToValueAtTime(520, t + 0.45);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(gain, t + 0.012);
    env.gain.exponentialRampToValueAtTime(gain * 0.28, t + 0.45);
    env.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    osc.connect(filter);
    oscSub.connect(filter);
    filter.connect(env);
    env.connect(this.musicBus);

    this.#trackMusicNode(osc);
    this.#trackMusicNode(oscSub);
    osc.start(t);
    oscSub.start(t);
    osc.stop(t + duration + 0.04);
    oscSub.stop(t + duration + 0.04);
  }

  /* ------------------------------------------------------------------------
     SCENE SCORE SEQUENCERS
     ------------------------------------------------------------------------ */

  #tickAmbientSuspense() {
    // Gentle suspended felt-piano voicings in D minor -> Asus4
    const phrases = [
      { pad: [N.D3, N.A3, N.E4], notes: [N.D4, N.A4, N.E5] },
      { pad: [N.Bb2, N.F3, N.D4], notes: [N.Bb3, N.F4, N.A4] },
      { pad: [N.G2, N.D3, N.A3], notes: [N.G3, N.D4, N.Bb4] },
      { pad: [N.A2, N.E3, N.D4], notes: [N.A3, N.E4, N.A4] }
    ];
    const phrase = phrases[this.stepIndex % phrases.length];
    this.stepIndex += 1;

    this.#playWarmPad(phrase.pad, { gain: 0.032, duration: 3.4 });
    phrase.notes.forEach((midi, i) => {
      this.#playFeltPiano(midi, {
        gain: 0.11 - i * 0.015,
        duration: 2.8,
        brightness: 1050,
        delay: i * 0.46
      });
    });
  }

  #tickRomantic() {
    // 4-bar romantic progression: Fmaj7 -> Dm9 -> Bbmaj7 -> C6 (8 eighth-like steps per bar)
    const chords = [
      { pad: [N.F3, N.A3, N.C4, N.E4], arp: [N.F3, N.C4, N.E4, N.A4, N.G4, N.E4, N.C5, N.A4] },
      { pad: [N.D3, N.A3, N.E4, N.F4], arp: [N.D3, N.A3, N.E4, N.F4, N.A4, N.F4, N.E4, N.A3] },
      { pad: [N.Bb2, N.F3, N.A3, N.D4], arp: [N.Bb2, N.F3, N.A3, N.D4, N.F4, N.D4, N.A4, N.F4] },
      { pad: [N.C3, N.G3, N.A3, N.E4], arp: [N.C3, N.G3, N.A3, N.E4, N.G4, N.E4, N.C5, N.G4] }
    ];

    const bar = Math.floor(this.stepIndex / 8) % chords.length;
    const beat = this.stepIndex % 8;
    const chord = chords[bar];
    this.stepIndex += 1;

    if (beat === 0) {
      this.#playWarmPad(chord.pad, { gain: 0.044, duration: 6.2 });
    }

    const note = chord.arp[beat];
    this.#playFeltPiano(note, {
      gain: beat === 0 ? 0.14 : 0.10,
      duration: 2.4,
      brightness: beat % 4 === 0 ? 1450 : 1200
    });
  }

  #tickFinalEmotional() {
    // Emotional piano + warm acoustic progression: Cadd9 -> G/B -> Am7 -> Fmaj7
    const chords = [
      { pad: [N.C3, N.G3, N.D4, N.E4], arp: [N.C3, N.G3, N.D4, N.E4, N.G4, N.E4, N.D4, N.G3], melody: N.E5 },
      { pad: [N.B3, N.G3, N.D4, N.G4], arp: [N.G2, N.D3, N.B3, N.D4, N.G4, N.D4, N.B3, N.D3], melody: N.D5 },
      { pad: [N.A2, N.E3, N.G3, N.C4], arp: [N.A2, N.E3, N.C4, N.E4, N.G4, N.E4, N.C4, N.E3], melody: N.C5 },
      { pad: [N.F2, N.C3, N.A3, N.E4], arp: [N.F2, N.C3, N.A3, N.C4, N.E4, N.C4, N.A3, N.C3], melody: N.A4 }
    ];

    const bar = Math.floor(this.stepIndex / 8) % chords.length;
    const beat = this.stepIndex % 8;
    const chord = chords[bar];
    this.stepIndex += 1;

    if (beat === 0) {
      this.#playWarmPad(chord.pad, { gain: 0.036, duration: 5.8 });
      this.#playFeltPiano(chord.melody, { gain: 0.14, duration: 3.4, brightness: 1550 });
    } else if (beat === 4) {
      this.#playFeltPiano(chord.melody + 2, { gain: 0.11, duration: 2.4, brightness: 1400 });
    }

    this.#playAcousticPluck(chord.arp[beat], {
      gain: beat === 0 ? 0.11 : 0.085,
      duration: 1.9
    });
  }

  /* ------------------------------------------------------------------------
     SCENE SOUND EFFECTS (20 REVEAL, EXTINGUISH MAGIC, GIFT OPEN/CLOSE)
     ------------------------------------------------------------------------ */

  /**
   * Subtle celebratory chime flourish when Page 2 ("20 — Happy Birthday Madam Jii") enters view.
   */
  playCelebrationShimmer() {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const shimmerNotes = [N.D5, N.F5, N.A5, N.C6, N.E6];
    shimmerNotes.forEach((midi, idx) => {
      this.#playBellTone(midi, { gain: 0.048, duration: 1.8, delay: idx * 0.085 });
    });
  }

  /**
   * Subtle magical shimmer + airy breath puff when birthday candles extinguish.
   */
  playExtinguishMagic() {
    if (this.muted) return;
    if (!this.#ensureContext() || this.ctx.state !== 'running') return;

    // Gentle airy puff (filtered noise)
    if (this.noiseBuffer) {
      const t = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 1.6;
      filter.frequency.setValueAtTime(1100, t);
      filter.frequency.exponentialRampToValueAtTime(280, t + 0.65);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.075, t + 0.06);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);

      src.connect(filter);
      filter.connect(env);
      env.connect(this.sfxBus);
      src.start(t);
      src.stop(t + 0.75);
    }

    // Magical celesta sparkle cascade
    const sparkle = [N.C6, N.E6, N.G6, N.B6, N.D7, N.G7];
    sparkle.forEach((midi, idx) => {
      this.#playBellTone(midi, {
        gain: 0.055 - idx * 0.005,
        duration: 2.1,
        delay: 0.08 + idx * 0.065
      });
    });
  }

  /**
   * Soft ribbon-untie + distinct warm chime SFX for each opened gift box.
   */
  playGiftOpen(giftIndex = 0) {
    if (this.muted) return;
    if (!this.#ensureContext() || this.ctx.state !== 'running') return;

    // Subtle silk-ribbon swish
    if (this.noiseBuffer) {
      const t = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 2.4;
      filter.frequency.setValueAtTime(1400, t);
      filter.frequency.exponentialRampToValueAtTime(2600, t + 0.22);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.032, t + 0.05);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);

      src.connect(filter);
      filter.connect(env);
      env.connect(this.sfxBus);
      src.start(t);
      src.stop(t + 0.28);
    }

    // Distinct gentle harp/music-box chime per gift
    const giftChimes = [
      [N.G5, N.B5, N.D6],
      [N.A5, N.Cs6, N.E6],
      [N.F5, N.A5, N.C6, N.E6]
    ];
    const notes = giftChimes[giftIndex % giftChimes.length];
    notes.forEach((midi, i) => {
      this.#playBellTone(midi, {
        gain: 0.055,
        duration: 1.5,
        delay: 0.06 + i * 0.075
      });
    });
  }

  playGiftClose() {
    if (this.muted) return;
    if (!this.#ensureContext() || this.ctx.state !== 'running') return;
    this.#playBellTone(N.D5, { gain: 0.032, duration: 0.55, delay: 0 });
    this.#playBellTone(N.A4, { gain: 0.025, duration: 0.65, delay: 0.06 });
  }

  /**
   * Gentle crisp paper-fold rustle when folding the wish letter into an envelope.
   */
  playPaperFold() {
    if (this.muted) return;
    if (!this.#ensureContext() || this.ctx.state !== 'running') return;

    if (this.noiseBuffer) {
      const t = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 1.9;
      filter.frequency.setValueAtTime(1600, t);
      filter.frequency.exponentialRampToValueAtTime(950, t + 0.24);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.034, t + 0.04);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);

      src.connect(filter);
      filter.connect(env);
      env.connect(this.sfxBus);
      src.start(t);
      src.stop(t + 0.3);
    }
  }

  /**
   * Delicate ascending sparkle chime as the sealed wish note floats away.
   */
  playWishFloatSparkle() {
    if (this.muted) return;
    if (!this.#ensureContext() || this.ctx.state !== 'running') return;
    [N.A5, N.C6, N.E6, N.G6].forEach((midi, i) => {
      this.#playBellTone(midi, { gain: 0.042, duration: 1.8, delay: i * 0.09 });
    });
  }

  /**
   * Preloads pop.mp3 into memory during the cake scene so it fires instantaneously
   * in complete darkness after the candles extinguish.
   */
  preloadPartyPop() {
    if (this.popPreloadPromise) return this.popPreloadPromise;

    const sources = AUDIO_CONFIG?.popSoundSources || ['./pop.mp3', './assets/pop.mp3'];
    this.popPreloadPromise = (async () => {
      for (const src of sources) {
        try {
          const resp = await fetch(src);
          if (!resp.ok) continue;
          const bytes = await resp.arrayBuffer();
          this.popRawBytes = bytes;
          this.popResolvedUrl = src;
          if (this.ctx) {
            try {
              this.popBuffer = await this.ctx.decodeAudioData(bytes.slice(0));
            } catch {
              // Decode can retry later when ctx is running
            }
          }
          return true;
        } catch {
          // Try next candidate path
        }
      }
      return false;
    })();

    return this.popPreloadPromise;
  }

  /**
   * Plays pop.mp3 once when the screen goes black after candles extinguish.
   * Resolves once the pop sound finishes (or after a safe fallback timeout).
   */
  async playPartyPopper() {
    if (this.muted) return;

    await this.preloadPartyPop();
    const canUseWebAudio = this.#ensureContext();

    if (canUseWebAudio && this.ctx.state === 'running' && this.popRawBytes) {
      try {
        if (!this.popBuffer) {
          this.popBuffer = await this.ctx.decodeAudioData(this.popRawBytes.slice(0));
        }
        const src = this.ctx.createBufferSource();
        src.buffer = this.popBuffer;

        const gainNode = this.ctx.createGain();
        gainNode.gain.value = 0.85;

        src.connect(gainNode);
        gainNode.connect(this.sfxBus);

        await new Promise((resolve) => {
          const durationMs = Math.min(1800, Math.max(450, Math.round(this.popBuffer.duration * 1000)));
          const timer = window.setTimeout(resolve, durationMs);
          src.onended = () => {
            clearTimeout(timer);
            resolve();
          };
          src.start(this.ctx.currentTime);
        });
        return;
      } catch {
        // Fall through to HTMLAudioElement playback
      }
    }

    // HTMLAudioElement fallback if Web Audio context/decode was unavailable
    const url = this.popResolvedUrl || (AUDIO_CONFIG?.popSoundSources?.[0] ?? './pop.mp3');
    try {
      const popAudio = new Audio(url);
      popAudio.volume = 0.85;
      await new Promise((resolve) => {
        const timer = window.setTimeout(resolve, 1400);
        popAudio.addEventListener('ended', () => {
          clearTimeout(timer);
          resolve();
        }, { once: true });
        popAudio.addEventListener('error', () => {
          clearTimeout(timer);
          resolve();
        }, { once: true });
        popAudio.play().catch(() => {
          clearTimeout(timer);
          resolve();
        });
      });
    } catch {
      // Ignore audio errors if blocked
    }
  }

  #playBellTone(midi, { gain = 0.05, duration = 1.6, delay = 0 } = {}) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime + delay;
    const freq = MIDI_TO_HZ(midi);

    const osc = this.ctx.createOscillator();
    const oscOver = this.ctx.createOscillator();
    osc.type = 'sine';
    oscOver.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    oscOver.frequency.setValueAtTime(freq * 2, t);

    const overGain = this.ctx.createGain();
    overGain.gain.setValueAtTime(0.22, t);
    overGain.gain.exponentialRampToValueAtTime(0.01, t + duration * 0.4);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(gain, t + 0.014);
    env.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    osc.connect(env);
    oscOver.connect(overGain);
    overGain.connect(env);
    env.connect(this.sfxBus);

    osc.start(t);
    oscOver.start(t);
    osc.stop(t + duration + 0.05);
    oscOver.stop(t + duration + 0.05);
  }

  /* ------------------------------------------------------------------------
     OPTIONAL CUSTOM AUDIO FILE PLAYBACK (IF CONFIGURED IN gifts.config.js)
     ------------------------------------------------------------------------ */

  #playCustomTrack(cueName, url, fadeSeconds) {
    this.#stopLoop();
    this.#stopCustomTrack(fadeSeconds * 0.6);

    let audio = this.customTracks.get(cueName);
    if (!audio) {
      audio = new Audio(url);
      audio.loop = true;
      audio.preload = 'auto';
      this.customTracks.set(cueName, audio);
    }

    audio.muted = this.muted;
    audio.volume = 0;
    this.activeCustomAudio = audio;

    const targetVol = this.isDucked ? 0.32 : 0.82;
    audio.play().then(() => {
      this.unlocked = true;
      this.onStateChange?.(this.getStatus());
      const steps = 20;
      const stepMs = (fadeSeconds * 1000) / steps;
      let count = 0;
      const fadeTimer = window.setInterval(() => {
        count += 1;
        if (this.activeCustomAudio !== audio) {
          clearInterval(fadeTimer);
          return;
        }
        audio.volume = Math.min(targetVol, (count / steps) * targetVol);
        if (count >= steps) clearInterval(fadeTimer);
      }, stepMs);
    }).catch(() => {
      // Blocked by autoplay until first gesture; unlock() or toggleMute() will start it
      this.onStateChange?.(this.getStatus());
    });
  }

  #stopCustomTrack(fadeSeconds = 0.8) {
    const prev = this.activeCustomAudio;
    if (!prev) return Promise.resolve();
    this.activeCustomAudio = null;
    const startVol = prev.volume;
    const steps = 12;
    let count = 0;
    return new Promise((resolve) => {
      const timer = window.setInterval(() => {
        count += 1;
        prev.volume = Math.max(0, startVol * (1 - count / steps));
        if (count >= steps) {
          clearInterval(timer);
          prev.pause();
          try {
            prev.currentTime = 0;
          } catch {
            // Ignore seek errors if not loaded
          }
          resolve();
        }
      }, Math.max(15, (fadeSeconds * 1000) / steps));
    });
  }
}

export const audioEngine = new CinematicAudioEngine();
