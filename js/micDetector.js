/**
 * ============================================================================
 * MICROPHONE BLOWING DETECTOR (Web Audio API)
 * ----------------------------------------------------------------------------
 * Uses navigator.mediaDevices.getUserMedia(), AudioContext, and AnalyserNode
 * to detect sustained airflow/audio energy consistent with blowing candles.
 *
 * IMPORTANT LIMITATION:
 * Acoustic energy alone cannot reliably distinguish blowing into a mic from
 * every other loud sound (clapping, nearby speech, tapping the device).
 * Sustained-duration gating and ambient baseline calibration reduce false
 * triggers while keeping real breath detection responsive across devices.
 * ============================================================================
 */

/**
 * TUNING GUIDE FOR BLOW DETECTION:
 * - minRmsThreshold (0.03 - 0.12):
 *   Absolute minimum RMS amplitude required. Lowered slightly so mobile and
 *   built-in laptop mics register natural breath without needing to shout.
 *
 * - baselineDelta (0.025 - 0.08):
 *   Required increase ABOVE the calibrated ambient noise floor.
 *
 * - sustainedDurationMs (200 - 450):
 *   Duration of sustained breath required to fill the meter to 100% and
 *   extinguish the candles.
 */
export const BLOW_DETECTION_CONFIG = {
  fftSize: 1024,
  smoothingTimeConstant: 0.72,
  calibrationMs: 300,
  minRmsThreshold: 0.045,
  baselineDelta: 0.032,
  sustainedDurationMs: 280
};

export class BlowDetector {
  constructor(config = {}) {
    this.config = { ...BLOW_DETECTION_CONFIG, ...config };
    this.audioContext = null;
    this.analyser = null;
    this.stream = null;
    this.source = null;
    this.rafId = null;
    this.active = false;
    this.triggered = false;

    this.timeData = null;
  }

  /**
   * Checks basic browser capability & secure-context readiness before requesting mic.
   */
  static isSupported() {
    return Boolean(
      typeof window !== 'undefined' &&
      navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === 'function' &&
      (window.AudioContext || window.webkitAudioContext)
    );
  }

  /**
   * Requests microphone permission and begins monitoring audio energy.
   * Should ONLY be called when the candle blowing interaction begins.
   *
   * @param {Object} callbacks
   * @param {(metrics: { progress: number, intensity: number }) => void} [callbacks.onLevel]
   * @param {() => void} callbacks.onBlowDetected Fired once sustained blow fills progress to 1
   * @param {(reason: string) => void} callbacks.onUnavailable Fired on denial/unsupported/error
   */
  async start({ onLevel, onBlowDetected, onUnavailable }) {
    if (!BlowDetector.isSupported()) {
      onUnavailable?.('unsupported');
      return false;
    }

    try {
      // Request raw microphone audio without aggressive noise suppression,
      // which otherwise filters out steady blowing wind sounds.
      try {
        this.stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false
          }
        });
      } catch (constraintErr) {
        if (constraintErr && constraintErr.name === 'OverconstrainedError') {
          this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        } else {
          throw constraintErr;
        }
      }

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.audioContext = new AudioCtx();

      if (this.audioContext.state === 'suspended') {
        try {
          await Promise.race([
            this.audioContext.resume(),
            new Promise((_, reject) =>
              window.setTimeout(() => reject(new Error('AudioContext resume timeout')), 250)
            )
          ]);
        } catch {
          this.stop();
          onUnavailable?.('suspended');
          return false;
        }

        if (this.audioContext.state !== 'running') {
          this.stop();
          onUnavailable?.('suspended');
          return false;
        }
      }

      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = this.config.fftSize;
      this.analyser.smoothingTimeConstant = this.config.smoothingTimeConstant;

      this.source = this.audioContext.createMediaStreamSource(this.stream);
      this.source.connect(this.analyser);

      this.timeData = new Uint8Array(this.analyser.fftSize);

      this.active = true;
      this.triggered = false;

      this.#monitorLoop({ onLevel, onBlowDetected });
      return true;
    } catch (err) {
      this.stop();
      const reason =
        err && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')
          ? 'denied'
          : err && err.name === 'NotFoundError'
            ? 'no-device'
            : 'error';
      onUnavailable?.(reason);
      return false;
    }
  }

  #monitorLoop({ onLevel, onBlowDetected }) {
    const startTime = performance.now();
    const baselineSamples = [];
    let baselineRms = 0.015;
    let calibrated = false;
    let sustainedMs = 0;
    let lastFrameTime = startTime;

    const sample = (now) => {
      if (!this.active || this.triggered || !this.analyser) return;

      const dt = Math.min(60, Math.max(8, now - lastFrameTime));
      lastFrameTime = now;

      this.analyser.getByteTimeDomainData(this.timeData);

      // Compute normalized RMS amplitude (0..1)
      let sumSquares = 0;
      for (let i = 0; i < this.timeData.length; i += 1) {
        const centered = (this.timeData[i] - 128) / 128;
        sumSquares += centered * centered;
      }
      const rms = Math.sqrt(sumSquares / this.timeData.length);

      // Calibrate ambient noise floor briefly at the start
      if (!calibrated) {
        baselineSamples.push(rms);
        if (now - startTime >= this.config.calibrationMs) {
          const avg =
            baselineSamples.reduce((acc, v) => acc + v, 0) /
            Math.max(1, baselineSamples.length);
          // Cap baseline so early blowing cannot skew the threshold out of reach
          baselineRms = Math.min(avg, 0.045);
          calibrated = true;
        }
        onLevel?.({ progress: 0, intensity: 0 });
        this.rafId = requestAnimationFrame(sample);
        return;
      }

      const effectiveThreshold = Math.max(
        this.config.minRmsThreshold,
        baselineRms + this.config.baselineDelta
      );

      // Instantaneous breath strength (0..1) for live candle flame quivering
      const intensity = Math.max(
        0,
        Math.min(1, (rms - baselineRms) / (effectiveThreshold * 1.25))
      );

      if (rms >= effectiveThreshold) {
        // Stronger blows fill the breath progress bar proportionally faster
        const boost = Math.min(1.6, rms / effectiveThreshold);
        sustainedMs += dt * boost;
      } else {
        // Gentle decay so minor dips between breaths don't wipe progress
        sustainedMs = Math.max(0, sustainedMs - dt * 0.42);
      }

      // Progress bar directly mirrors blow-out completion (1.0 === candles blow out)
      const progress = Math.max(
        0,
        Math.min(1, sustainedMs / this.config.sustainedDurationMs)
      );

      onLevel?.({ progress, intensity });

      if (progress >= 1) {
        this.triggered = true;
        this.stop();
        onBlowDetected?.();
        return;
      }

      this.rafId = requestAnimationFrame(sample);
    };

    this.rafId = requestAnimationFrame(sample);
  }

  /**
   * Cleanly stops the animation loop, closes AudioContext, and releases all
   * microphone hardware tracks so the browser recording indicator turns off.
   */
  stop() {
    this.active = false;

    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    if (this.source) {
      try {
        this.source.disconnect();
      } catch {
        // Ignore disconnect errors on already-closed nodes
      }
      this.source = null;
    }

    if (this.stream) {
      this.stream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore track stop errors
        }
      });
      this.stream = null;
    }

    if (this.audioContext) {
      if (this.audioContext.state !== 'closed') {
        this.audioContext.close().catch(() => {});
      }
      this.audioContext = null;
    }

    this.analyser = null;
  }
}
