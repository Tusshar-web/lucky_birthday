/**
 * ============================================================================
 * GIFT 1 — PYTHON-GENERATED ASCII ROSE BOUQUET SCENE (FULL-SCREEN)
 * ----------------------------------------------------------------------------
 * Renders the exact ASCII rose bouquet exported from flowers.py
 * (assets/bouquet-frames.bin.gz with assets/bouquet-still.png fallback)
 * filling the entire viewport on pure #000000 black with proportional scaling,
 * full-screen stars & falling petals, replay, and return-to-table controls.
 * ============================================================================
 */

import { BOUQUET_CONFIG } from './gifts.config.js';

const STAR_COLORS = [
  [255, 150, 175],
  [150, 180, 255],
  [255, 214, 130],
  [232, 238, 255]
];
const PETAL_COLORS = ['rgb(196, 16, 48)', 'rgb(232, 220, 192)'];
const PETAL_GLYPHS = ['*', '~', '.', 'o'];
const TAU = Math.PI * 2;
const GROW_END = 6.5;
const PETALS_AT = 15.0;

let cachedBouquetData = null;
let loadPromise = null;

function smooth(x) {
  const c = Math.max(0, Math.min(1, x));
  return c * c * (3 - 2 * c);
}

/**
 * Deterministic ambient falling petals across wide/tall screens when t >= 15s,
 * matching flowers.py's wine & cream ASCII palette.
 */
function createScreenPetals(count = 26) {
  const petals = [];
  for (let i = 0; i < count; i += 1) {
    const seed = (i * 0.61803398875) % 1;
    const seed2 = ((i * 0.38196601125) + 0.17) % 1;
    petals.push({
      xNorm: seed,
      yOffset: seed2,
      speed: 0.065 + (i % 5) * 0.015,
      swayAmp: 14 + (i % 4) * 8,
      swayFreq: 0.9 + (i % 3) * 0.4,
      phase: i * 1.3,
      glyph: PETAL_GLYPHS[i % PETAL_GLYPHS.length],
      color: PETAL_COLORS[i % 3 === 0 ? 1 : 0]
    });
  }
  return petals;
}

const AMBIENT_PETALS = createScreenPetals(28);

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
 * Draws a single star glyph or ray glint onto the canvas.
 */
function drawStar(ctx, px, py, peak, glow, s5, s6, kindIdx, scaleFactor) {
  if (s6 < 0.06) {
    const L = (5 + 24 * peak * (0.5 + s5)) * scaleFactor;
    const inten = 0.35 + 0.65 * peak;
    const r = Math.trunc(STAR_COLORS[3][0] * inten);
    const g = Math.trunc(STAR_COLORS[3][1] * inten);
    const b = Math.trunc(STAR_COLORS[3][2] * inten);
    ctx.strokeStyle = `rgb(${r},${g},${b})`;
    ctx.lineWidth = Math.max(1, scaleFactor * 0.9);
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
    const col = STAR_COLORS[kindIdx];
    const r = Math.trunc(col[0] * glow);
    const g = Math.trunc(col[1] * glow);
    const b = Math.trunc(col[2] * glow);
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillText(glow > 0.55 ? '+' : '.', px, py);
  }
}

/**
 * Draws one full-screen frame:
 *  - Pure black background across viewW x viewH
 *  - Twinkling & glinting stars across the full screen
 *  - Proportionally scaled & centered flowers.py bouquet artwork
 *  - Full-screen falling petals once t >= 15.0s
 */
function renderBouquetFrame(ctx, data, frameIndex, t, viewW, viewH) {
  const { width, height, cols, rows, cw, ch, scaleS, name, tags, stars, starCount, frames } = data;
  const frame = frames[frameIndex];

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, viewW, viewH);

  // Proportional scale fitting the entire viewport without stretching or cropping
  const scale = Math.min(viewW / width, viewH / height);
  const drawW = width * scale;
  const drawH = height * scale;
  const offsetX = (viewW - drawW) / 2;
  const offsetY = (viewH - drawH) / 2;

  // Lookup of occupied bouquet cells so background stars remain behind the bouquet
  const occ = new Uint8Array(cols * rows);
  for (let i = 0; i < frame.cellCount; i += 1) {
    occ[frame.cells[i]] = 1;
  }

  const yaw = 0.42 * Math.sin(t * 0.32);
  const pitch = -0.08 + 0.03 * Math.sin(t * 0.21);
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);

  const fontPx = Math.max(8, Math.min(16, Math.floor(width / 72)));
  const hudPx = Math.max(11, fontPx + 2);
  const scaledFontPx = Math.max(9, fontPx * scale);

  ctx.textBaseline = 'top';
  ctx.font = `700 ${scaledFontPx}px "DejaVu Sans Mono", Menlo, Consolas, "Courier New", monospace`;

  // 1. Stars across the full viewport (preserving exact center star field & extending into margins)
  const widthRatio = viewW / Math.max(1, drawW);
  const heightRatio = viewH / Math.max(1, drawH);

  for (let i = 0; i < starCount; i += 1) {
    const base = i * 7;
    const s0 = stars[base];
    const s1 = stars[base + 1];
    const s2 = stars[base + 2];
    const s3 = stars[base + 3];
    const s4 = stars[base + 4];
    const s5 = stars[base + 5];
    const s6 = stars[base + 6];

    const x = (s0 - 0.5) * 3.8 * Math.max(1, widthRatio * 0.92) + 0.04 * Math.sin(t * 0.5 + s5 * TAU);
    const y = -2.5 + 4.6 * ((s1 + t * 0.006 * (0.5 + s3)) % 1.0) * Math.max(1, heightRatio * 0.92);
    const z = -1.3 + 2.2 * s2;

    const x1 = x * cy + z * sy;
    const z1 = -x * sy + z * cy;
    const y2 = y * cp - z1 * sp;
    const z2 = y * sp + z1 * cp;

    const f = 5.0 / (5.0 - z2);
    // Project onto full-screen coordinates centered on the bouquet
    const localX = width / 2 + x1 * scaleS * f;
    const localY = height * 0.47 - (y2 + 0.7) * scaleS * f;
    const screenX = offsetX + localX * scale;
    const screenY = offsetY + localY * scale;

    if (screenX < 0 || screenX >= viewW || screenY < 0 || screenY >= viewH) continue;

    // Occlude non-glint stars if inside an occupied bouquet cell
    if (s6 >= 0.06 && localX >= 0 && localX < width && localY >= 0 && localY < height) {
      const cx = Math.trunc(localX / cw);
      const cyCell = Math.trunc(localY / ch);
      if (cyCell < rows && cx < cols && occ[cyCell * cols + cx]) continue;
    }

    const beat = 2.5 + 4.5 * s3;
    const phase = ((t / beat + s4) % 1.0 + 1.0) % 1.0;
    const peak = Math.max(0, Math.min(1, 1 - Math.abs(phase - 0.5) * beat / 0.24));
    const glow = Math.max(0, Math.min(1, 0.30 + 0.35 * s5 + Math.pow(peak, 1.5)));

    let kindIdx = 3;
    if (s6 >= 0.5) {
      kindIdx = Math.min(2, Math.trunc((s6 - 0.5) * 6.4));
    }

    drawStar(ctx, screenX, screenY, peak, glow, s5, s6, kindIdx, scale);
  }

  // 2. Centered, proportionally scaled flowers.py bouquet artwork
  ctx.save();
  ctx.translate(offsetX, offsetY);
  ctx.scale(scale, scale);
  ctx.font = `700 ${fontPx}px "DejaVu Sans Mono", Menlo, Consolas, "Courier New", monospace`;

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
  ctx.restore();

  // 6. Subtle full-screen falling ASCII petals when t >= PETALS_AT
  if (t >= PETALS_AT) {
    const petalAlpha = smooth((t - PETALS_AT) / 1.5) * 0.72;
    ctx.save();
    ctx.globalAlpha = petalAlpha;
    ctx.font = `700 ${Math.max(10, fontPx * scale)}px "DejaVu Sans Mono", Menlo, Consolas, "Courier New", monospace`;

    for (const p of AMBIENT_PETALS) {
      const yProg = (p.yOffset + (t - PETALS_AT) * p.speed) % 1.0;
      const px = p.xNorm * viewW + Math.sin(t * p.swayFreq + p.phase) * p.swayAmp;
      const py = yProg * viewH;

      // Avoid drawing extra ambient petals right over the center bouquet core
      const inCenterColumn = px > offsetX + drawW * 0.2 && px < offsetX + drawW * 0.8;
      const inBouquetHeight = py > offsetY + drawH * 0.12 && py < offsetY + drawH * 0.65;
      if (inCenterColumn && inBouquetHeight) continue;

      ctx.fillStyle = p.color;
      ctx.fillText(p.glyph, px, py);
    }
    ctx.restore();
  }
}

/**
 * Displays the dedicated full-screen Bouquet Reveal Scene for Gift 1.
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
  let viewW = window.innerWidth;
  let viewH = window.innerHeight;
  let ctx = null;
  let loadedData = null;

  const resizeCanvas = () => {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewW = Math.max(1, window.innerWidth);
    viewH = Math.max(1, window.innerHeight);
    canvas.width = Math.floor(viewW * dpr);
    canvas.height = Math.floor(viewH * dpr);
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    lastFrameRendered = -1;

    // Re-draw static reduced-motion frame immediately on resize/rotation
    if (reducedMotion && loadedData && ctx) {
      const bloomIdx = Math.min(loadedData.frameCount - 1, Math.floor(18.0 * loadedData.fps));
      renderBouquetFrame(ctx, loadedData, bloomIdx, 18.0, viewW, viewH);
    }
  };

  const cleanup = () => {
    closed = true;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    window.removeEventListener('resize', resizeCanvas);
    window.removeEventListener('orientationchange', resizeCanvas);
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

  window.addEventListener('resize', resizeCanvas, { passive: true });
  window.addEventListener('orientationchange', resizeCanvas, { passive: true });
  replayBtn.addEventListener('click', handleReplay);
  backBtn.addEventListener('click', handleReturn);
  window.addEventListener('keydown', handleKeyDown);

  loadBouquetData()
    .then((data) => {
      if (closed) return;
      loadingEl.hidden = true;
      loadedData = data;
      ctx = canvas.getContext('2d');
      resizeCanvas();

      if (reducedMotion) {
        const bloomIdx = Math.min(data.frameCount - 1, Math.floor(18.0 * data.fps));
        renderBouquetFrame(ctx, data, bloomIdx, 18.0, viewW, viewH);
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
          renderBouquetFrame(ctx, data, frameIdx, t, viewW, viewH);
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
