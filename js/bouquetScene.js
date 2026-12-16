/**
 * ============================================================================
 * GIFT 1 — PYTHON-GENERATED ASCII ROSE BOUQUET SCENE
 * ----------------------------------------------------------------------------
 * Renders the exact ASCII rose bouquet exported from flowers.py
 * (assets/bouquet-frames.bin.gz with assets/bouquet-still.png fallback)
 * inside a centered, responsive pure-black scene with replay and return controls.
 * ============================================================================
 */

import { BOUQUET_CONFIG } from './gifts.config.js';

const STAR_COLORS = [
  [255, 150, 175],
  [150, 180, 255],
  [255, 214, 130],
  [232, 238, 255]
];
const TAU = Math.PI * 2;
const GROW_END = 6.5;

let cachedBouquetData = null;
let loadPromise = null;

function smooth(x) {
  const c = Math.max(0, Math.min(1, x));
  return c * c * (3 - 2 * c);
}

/**
 * Parses the binary BQT1 stream exported by export_bouquet.py.
 */
function parseBouquetBinary(buffer) {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const decoder = new TextDecoder('utf-8');

  const magic = decoder.decode(bytes.subarray(0, 4));
  if (magic !== 'BQT1') {
    throw new Error(`Invalid bouquet asset header: ${magic}`);
  }

  let offset = 4;
  const width = view.getUint16(offset, true); offset += 2;
  const height = view.getUint16(offset, true); offset += 2;
  const cols = view.getUint16(offset, true); offset += 2;
  const rows = view.getUint16(offset, true); offset += 2;
  const cw = view.getUint8(offset); offset += 1;
  const ch = view.getUint8(offset); offset += 1;
  const fps = view.getUint8(offset); offset += 1;
  const frameCount = view.getUint16(offset, true); offset += 2;
  const starCount = view.getUint16(offset, true); offset += 2;
  const scaleS = view.getFloat32(offset, true); offset += 4;
  const nameLen = view.getUint16(offset, true); offset += 2;
  const tagCount = view.getUint8(offset); offset += 1;

  const name = decoder.decode(bytes.subarray(offset, offset + nameLen));
  offset += nameLen;

  const tags = [];
  for (let i = 0; i < tagCount; i += 1) {
    const wLen = view.getUint8(offset); offset += 1;
    tags.push(decoder.decode(bytes.subarray(offset, offset + wLen)));
    offset += wLen;
  }

  // Float32Array requires 4-byte aligned offset; copy safely
  const starByteLen = starCount * 7 * 4;
  const starsCopy = new Uint8Array(starByteLen);
  starsCopy.set(bytes.subarray(offset, offset + starByteLen));
  const stars = new Float32Array(starsCopy.buffer);
  offset += starByteLen;

  const frames = new Array(frameCount);
  for (let f = 0; f < frameCount; f += 1) {
    const cellCount = view.getUint16(offset, true); offset += 2;
    const openRoses = view.getUint8(offset); offset += 1;
    const fallingPetals = view.getUint8(offset); offset += 1;
    const hasTag = view.getUint8(offset); offset += 1;

    let tagCol = 0;
    let tagRow = 0;
    if (hasTag) {
      tagCol = view.getInt16(offset, true); offset += 2;
      tagRow = view.getInt16(offset, true); offset += 2;
    }

    const cells = new Uint16Array(cellCount);
    const codes = new Uint8Array(cellCount);
    const rg = new Uint8Array(cellCount);
    const b4 = new Uint8Array(cellCount);

    for (let i = 0; i < cellCount; i += 1) {
      cells[i] = view.getUint16(offset, true); offset += 2;
      codes[i] = bytes[offset]; offset += 1;
      rg[i] = bytes[offset]; offset += 1;
      b4[i] = bytes[offset]; offset += 1;
    }

    frames[f] = { cellCount, openRoses, fallingPetals, hasTag: Boolean(hasTag), tagCol, tagRow, cells, codes, rg, b4 };
  }

  return { width, height, cols, rows, cw, ch, fps, frameCount, starCount, scaleS, name, tags, stars, frames };
}

/**
 * Fetches and caches the compressed bouquet animation data.
 */
export async function loadBouquetData() {
  if (cachedBouquetData) return cachedBouquetData;
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('DecompressionStream unavailable');
    }
    const resp = await fetch(BOUQUET_CONFIG.framesUrl);
    if (!resp.ok || !resp.body) {
      throw new Error(`Failed to fetch bouquet frames (${resp.status})`);
    }
    const decompressedStream = resp.body.pipeThrough(new DecompressionStream('gzip'));
    const buffer = await new Response(decompressedStream).arrayBuffer();
    cachedBouquetData = parseBouquetBinary(buffer);
    return cachedBouquetData;
  })();

  return loadPromise;
}

/**
 * Draws one frame matching flowers.py's Renderer.frame output.
 */
function renderBouquetFrame(ctx, data, frameIndex, t) {
  const { width, height, cols, rows, cw, ch, scaleS, name, tags, stars, starCount, frames } = data;
  const frame = frames[frameIndex];

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, width, height);

  // Build lookup of occupied bouquet cells so background stars sit behind the bouquet
  const occ = new Uint8Array(cols * rows);
  for (let i = 0; i < frame.cellCount; i += 1) {
    occ[frame.cells[i]] = 1;
  }

  // Camera sway rotation matching flowers.py
  const yaw = 0.42 * Math.sin(t * 0.32);
  const pitch = -0.08 + 0.03 * Math.sin(t * 0.21);
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);

  const fontPx = Math.max(8, Math.min(16, Math.floor(width / 72)));
  const hudPx = Math.max(11, fontPx + 2);
  ctx.textBaseline = 'top';
  ctx.font = `700 ${fontPx}px "DejaVu Sans Mono", Menlo, Consolas, "Courier New", monospace`;

  // 1. Twinkling & glinting background stars
  for (let i = 0; i < starCount; i += 1) {
    const base = i * 7;
    const s0 = stars[base];
    const s1 = stars[base + 1];
    const s2 = stars[base + 2];
    const s3 = stars[base + 3];
    const s4 = stars[base + 4];
    const s5 = stars[base + 5];
    const s6 = stars[base + 6];

    const x = (s0 - 0.5) * 3.8 + 0.04 * Math.sin(t * 0.5 + s5 * TAU);
    const y = -2.5 + 4.6 * ((s1 + t * 0.006 * (0.5 + s3)) % 1.0);
    const z = -1.3 + 2.2 * s2;

    // P @ R.T where R = rot_x(pitch) @ rot_y(yaw)
    const x1 = x * cy + z * sy;
    const z1 = -x * sy + z * cy;
    const y2 = y * cp - z1 * sp;
    const z2 = y * sp + z1 * cp;

    const f = 5.0 / (5.0 - z2);
    const px = Math.trunc(width / 2 + x1 * scaleS * f);
    const py = Math.trunc(height * 0.47 - (y2 + 0.7) * scaleS * f);
    if (px < 0 || px >= width || py < 0 || py >= height) continue;

    const beat = 2.5 + 4.5 * s3;
    const phase = ((t / beat + s4) % 1.0 + 1.0) % 1.0;
    const peak = Math.max(0, Math.min(1, 1 - Math.abs(phase - 0.5) * beat / 0.24));
    const glow = Math.max(0, Math.min(1, 0.30 + 0.35 * s5 + Math.pow(peak, 1.5)));

    let kindIdx = 3;
    if (s6 >= 0.5) {
      kindIdx = Math.min(2, Math.trunc((s6 - 0.5) * 6.4));
    }

    if (s6 < 0.06) {
      const L = 5 + 24 * peak * (0.5 + s5);
      const inten = 0.35 + 0.65 * peak;
      const r = Math.trunc(STAR_COLORS[3][0] * inten);
      const g = Math.trunc(STAR_COLORS[3][1] * inten);
      const b = Math.trunc(STAR_COLORS[3][2] * inten);
      ctx.strokeStyle = `rgb(${r},${g},${b})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px - L, py);
      ctx.lineTo(px + L, py);
      ctx.moveTo(px, py - L * 1.6);
      ctx.lineTo(px, py + L * 1.6);
      ctx.stroke();

      const d = L * 0.45;
      ctx.strokeStyle = `rgb(${Math.trunc(r * 0.5)},${Math.trunc(g * 0.5)},${Math.trunc(b * 0.5)})`;
      ctx.beginPath();
      ctx.moveTo(px - d, py - d);
      ctx.lineTo(px + d, py + d);
      ctx.moveTo(px - d, py + d);
      ctx.lineTo(px + d, py - d);
      ctx.stroke();
    } else {
      const cx = Math.trunc(px / cw);
      const cyCell = Math.trunc(py / ch);
      if (cyCell < rows && cx < cols && occ[cyCell * cols + cx]) continue;
      const col = STAR_COLORS[kindIdx];
      const r = Math.trunc(col[0] * glow);
      const g = Math.trunc(col[1] * glow);
      const b = Math.trunc(col[2] * glow);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillText(glow > 0.55 ? '+' : '.', cx * cw, cyCell * ch);
    }
  }

  // 2. Bouquet ASCII glyphs
  for (let i = 0; i < frame.cellCount; i += 1) {
    const cellIdx = frame.cells[i];
    const col = cellIdx % cols;
    const row = Math.trunc(cellIdx / cols);
    const rgByte = frame.rg[i];
    const r = ((rgByte >> 4) & 0xF) * 16 + 8;
    const g = (rgByte & 0xF) * 16 + 8;
    const b = (frame.b4[i] & 0xF) * 16 + 8;

    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillText(String.fromCharCode(frame.codes[i]), col * cw, row * ch);
  }

  let letters = frame.cellCount;

  // 3. Gift tag words ("happy", "20th", "birthday")
  if (frame.hasTag && tags.length > 0) {
    const r0 = frame.tagRow - Math.trunc(tags.length / 2);
    const wmax = Math.max(...tags.map((w) => w.length));
    const bx = (frame.tagCol - Math.trunc(wmax / 2) - 1) * cw;
    ctx.fillStyle = '#000000';
    ctx.fillRect(bx, (r0 - 1) * ch, (wmax + 2) * cw, (tags.length + 2) * ch);

    ctx.fillStyle = 'rgb(255, 246, 232)';
    for (let j = 0; j < tags.length; j += 1) {
      const word = tags[j];
      const c0 = frame.tagCol - Math.trunc(word.length / 2);
      for (let k = 0; k < word.length; k += 1) {
        const chx = word[k];
        if (chx !== ' ' && (j * 5 + k) * 0.04 + 6.0 < t) {
          ctx.fillText(chx, (c0 + k) * cw, (r0 + j) * ch);
          letters += 1;
        }
      }
    }
  }

  // 4. Greeting fade-in ("Happy Birthday Madam Jii")
  ctx.font = `400 ${hudPx}px "DejaVu Sans Mono", Menlo, Consolas, "Courier New", monospace`;
  if (name) {
    const fade = smooth((t - 16.5) / 1.8);
    if (fade > 0.01) {
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.fillStyle = 'rgb(255, 170, 190)';
      ctx.textAlign = 'center';
      ctx.fillText(name, width / 2, Math.trunc(height * 0.045));
      ctx.restore();
    }
  }

  // 5. Subtle ASCII HUD matching flowers.py
  const lineStep = Math.ceil(hudPx * 1.25);
  const hy = height - 3 * lineStep;
  ctx.fillStyle = 'rgb(128, 128, 140)';
  ctx.textAlign = 'left';

  const statusLine = t < GROW_END
    ? `growing  ${(100 * smooth(t / GROW_END)).toFixed(1).padStart(4, ' ')}%`
    : `roses open ${frame.openRoses}/19      petals falling ${frame.fallingPetals}`;

  ctx.fillText(statusLine, 14, hy);
  ctx.fillText(`letters ${letters.toLocaleString()}`, 14, hy + lineStep);

  ctx.fillStyle = 'rgb(255, 150, 160)';
  ctx.textAlign = 'right';
  ctx.fillText(`t ${t.toFixed(2).padStart(5, ' ')}s`, width - 14, 14);
  ctx.textAlign = 'left';
}

/**
 * Displays the dedicated Bouquet Reveal Scene for Gift 1.
 */
export function openBouquetScene({ gift, reducedMotion, onReturn }) {
  const sceneEl = document.getElementById('scene-bouquet');
  const canvas = document.getElementById('bouquet-canvas');
  const fallbackImg = document.getElementById('bouquet-fallback-img');
  const loadingEl = document.getElementById('bouquet-loading');
  const titleEl = document.getElementById('bouquet-message-title');
  const bodyEl = document.getElementById('bouquet-message-body');
  const replayBtn = document.getElementById('bouquet-replay-btn');
  const backBtn = document.getElementById('bouquet-back-btn');

  titleEl.textContent = gift.title;
  bodyEl.textContent = gift.message;

  fallbackImg.hidden = true;
  canvas.hidden = false;
  loadingEl.hidden = false;
  replayBtn.hidden = false;

  document.body.classList.add('state-scene-2-locked');
  sceneEl.hidden = false;
  sceneEl.setAttribute('aria-hidden', 'false');

  if (typeof window.gsap !== 'undefined' && !reducedMotion) {
    window.gsap.fromTo(sceneEl, { opacity: 0 }, { opacity: 1, duration: 0.65, ease: 'power2.out' });
  } else {
    sceneEl.style.opacity = '1';
  }

  let closed = false;
  let rafId = null;
  let startTimeMs = performance.now();
  let lastFrameRendered = -1;

  const cleanup = () => {
    closed = true;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    replayBtn.removeEventListener('click', handleReplay);
    backBtn.removeEventListener('click', handleReturn);
    window.removeEventListener('keydown', handleKeyDown);
  };

  const handleReturn = () => {
    if (closed) return;
    cleanup();

    const finishReturn = () => {
      sceneEl.hidden = true;
      sceneEl.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('state-scene-2-locked');
      onReturn?.();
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

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      handleReturn();
    }
  };

  const handleReplay = () => {
    startTimeMs = performance.now();
    lastFrameRendered = -1;
  };

  replayBtn.addEventListener('click', handleReplay);
  backBtn.addEventListener('click', handleReturn);
  window.addEventListener('keydown', handleKeyDown);

  // Load & play Python-generated bouquet animation (with PNG fallback)
  loadBouquetData()
    .then((data) => {
      if (closed) return;
      loadingEl.hidden = true;

      const ctx = canvas.getContext('2d');
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = data.width * dpr;
      canvas.height = data.height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (reducedMotion) {
        // Show calm fully-bloomed frame when user prefers reduced motion
        const bloomIdx = Math.min(data.frameCount - 1, Math.floor(18.0 * data.fps));
        renderBouquetFrame(ctx, data, bloomIdx, 18.0);
        replayBtn.hidden = true;
        return;
      }

      const totalDuration = data.frameCount / data.fps;
      const loopStart = 17.0;
      const loopLen = Math.max(2.0, totalDuration - loopStart);

      const tick = (now) => {
        if (closed) return;
        const elapsed = (now - startTimeMs) / 1000;
        const t = elapsed < totalDuration
          ? elapsed
          : loopStart + ((elapsed - totalDuration) % loopLen);

        const frameIdx = Math.min(data.frameCount - 1, Math.max(0, Math.floor(t * data.fps)));
        if (frameIdx !== lastFrameRendered) {
          lastFrameRendered = frameIdx;
          renderBouquetFrame(ctx, data, frameIdx, t);
        }

        rafId = requestAnimationFrame(tick);
      };

      rafId = requestAnimationFrame(tick);
    })
    .catch(() => {
      if (closed) return;
      loadingEl.hidden = true;
      canvas.hidden = true;
      replayBtn.hidden = true;
      fallbackImg.src = BOUQUET_CONFIG.stillUrl;
      fallbackImg.hidden = false;
    });

  return cleanup;
}
