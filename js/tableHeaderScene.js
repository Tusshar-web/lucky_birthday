/**
 * ============================================================================
 * DINNER TABLE PARTY HEADER & CURVED MOVING PHOTO STRIP
 * ----------------------------------------------------------------------------
 * Renders all photos from TABLE_PHOTOS_CONFIG (js/gifts.config.js) along the
 * exact 4-arch scalloped quadratic-Bezier path of ruffled-swags.svg, drifting
 * continuously from LEFT to RIGHT with hover & click/tap message previews.
 * ============================================================================
 */

import { TABLE_PHOTOS_CONFIG } from './gifts.config.js';

const SWAG_VIEW_W = 1440;
const SWAG_VIEW_H = 165;
const ARCH_COUNT = 4;
const ARCH_SPAN_SVG = SWAG_VIEW_W / ARCH_COUNT; // 360
const CORD_ANCHOR_Y = 46;
const CORD_CTRL_Y = 150;

function createPhotoSlotElement(photo, index) {
  const slot = document.createElement('div');
  slot.className = 'memory-photo-slot';

  const floatWrap = document.createElement('div');
  floatWrap.className = 'memory-photo-float';

  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'memory-photo-card';
  card.dataset.photoIndex = String(index);

  const label = photo.caption || `Memory ${index + 1}`;
  card.setAttribute('aria-label', `View ${label}`);

  const tilt = typeof photo.tiltDeg === 'number' ? photo.tiltDeg : (index % 2 === 0 ? -2.5 : 2.5);
  card.style.setProperty('--photo-tilt', `${tilt}deg`);

  const clip = document.createElement('span');
  clip.className = `photo-clip photo-clip-${index % 4}`;
  clip.setAttribute('aria-hidden', 'true');

  const img = document.createElement('img');
  img.className = 'memory-photo-img';
  img.src = photo.src;
  img.alt = photo.alt || label;
  img.loading = 'eager';
  img.decoding = 'async';

  card.appendChild(clip);
  card.appendChild(img);

  if (photo.caption) {
    const caption = document.createElement('span');
    caption.className = 'memory-photo-caption';
    caption.style.display = 'block';
    caption.textContent = photo.caption;
    card.appendChild(caption);
  }

  floatWrap.appendChild(card);
  slot.appendChild(floatWrap);
  return slot;
}

/**
 * Evaluates the exact scalloped ruffled-swags quadratic Bezier curve at xPx.
 * Returns y (px from canopy top) and gentle tangent tilt (degrees).
 */
function sampleSwagCurve(centerX, trackW, cordH) {
  const u = ((centerX / Math.max(1, trackW)) % 1 + 1) % 1;
  const scaled = u * ARCH_COUNT;
  const s = scaled - Math.floor(scaled);
  const inv = 1 - s;

  // Quadratic Bezier: P0.y = 46, P1.y = 150, P2.y = 46
  const ySvg = inv * inv * CORD_ANCHOR_Y + 2 * inv * s * CORD_CTRL_Y + s * s * CORD_ANCHOR_Y;
  const dySvgDs = 2 * (CORD_CTRL_Y - CORD_ANCHOR_Y) * (1 - 2 * s);

  const yPx = (ySvg / SWAG_VIEW_H) * cordH;
  const dyPx = (dySvgDs / SWAG_VIEW_H) * cordH;
  const dxPx = (ARCH_SPAN_SVG / SWAG_VIEW_W) * trackW;

  // Damp curve tilt gently so portraits hang naturally from their clip
  const angleDeg = Math.atan2(dyPx, Math.max(1, dxPx)) * (180 / Math.PI) * 0.45;
  return { yPx, angleDeg };
}

export function initTableHeaderScene({ reducedMotion }) {
  const sceneEl = document.getElementById('scene-table');
  const headerEl = document.getElementById('table-party-header');
  const viewportEl = document.getElementById('memory-strip-viewport');
  const trackEl = document.getElementById('memory-strip-track');
  const cordSvgEl = headerEl?.querySelector('.memory-line-cord-svg');
  const overlayEl = document.getElementById('memory-preview-overlay');
  const previewCardEl = document.getElementById('memory-preview-card');
  const previewImgEl = document.getElementById('memory-preview-img');
  const previewCaptionEl = document.getElementById('memory-preview-caption');
  const previewMsgEl = document.getElementById('memory-preview-message');
  const previewCloseBtn = document.getElementById('memory-preview-close');

  if (!sceneEl || !headerEl || !trackEl || !overlayEl) {
    return () => {};
  }

  sceneEl.classList.add('has-party-header');

  const photos = Array.isArray(TABLE_PHOTOS_CONFIG) ? TABLE_PHOTOS_CONFIG : [];
  trackEl.innerHTML = '';

  const slots = photos.map((photo, idx) => {
    const slot = createPhotoSlotElement(photo, idx);
    trackEl.appendChild(slot);
    return slot;
  });

  let isPinned = false;
  let isHovered = false;
  let activeTrigger = null;
  let hoverOpenTimer = null;
  let hoverCloseTimer = null;
  let rafId = null;

  const clearHoverTimers = () => {
    if (hoverOpenTimer) {
      clearTimeout(hoverOpenTimer);
      hoverOpenTimer = null;
    }
    if (hoverCloseTimer) {
      clearTimeout(hoverCloseTimer);
      hoverCloseTimer = null;
    }
  };

  const showPreview = (photo, { pinned = false, triggerEl = null } = {}) => {
    if (!photo) return;
    const wasHidden = overlayEl.hidden;

    isPinned = pinned;
    if (triggerEl) activeTrigger = triggerEl;

    previewImgEl.src = photo.src;
    previewImgEl.alt = photo.alt || photo.caption || 'Birthday memory';
    previewCaptionEl.textContent = photo.caption || '';
    previewMsgEl.textContent = photo.message || '';

    overlayEl.classList.toggle('is-hover-mode', !pinned);
    overlayEl.setAttribute('aria-modal', pinned ? 'true' : 'false');
    viewportEl?.classList.add('is-paused');
    overlayEl.hidden = false;

    if (wasHidden && typeof window.gsap !== 'undefined' && !reducedMotion) {
      window.gsap.fromTo(
        previewCardEl,
        { opacity: 0, scale: 0.94, y: 10 },
        { opacity: 1, scale: 1, y: 0, duration: 0.25, ease: 'power2.out' }
      );
    } else {
      previewCardEl.style.opacity = '1';
      previewCardEl.style.transform = 'none';
    }
  };

  const hidePreview = ({ restoreFocus = false } = {}) => {
    clearHoverTimers();
    isPinned = false;
    overlayEl.hidden = true;
    overlayEl.classList.remove('is-hover-mode');
    overlayEl.setAttribute('aria-modal', 'false');
    viewportEl?.classList.remove('is-paused');

    if (restoreFocus && activeTrigger && typeof activeTrigger.focus === 'function') {
      activeTrigger.focus();
      activeTrigger = null;
    }
  };

  const supportsHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const handleCardClick = (e) => {
    const card = e.target.closest('.memory-photo-card');
    if (!card) return;
    clearHoverTimers();
    const idx = Number(card.dataset.photoIndex);
    const photo = photos[idx];
    if (!photo) return;
    showPreview(photo, { pinned: true, triggerEl: card });
    previewCloseBtn?.focus();
  };

  const handleCardMouseOver = (e) => {
    if (!supportsHover || isPinned) return;
    const card = e.target.closest('.memory-photo-card');
    if (!card) return;
    isHovered = true;
    clearHoverTimers();
    const idx = Number(card.dataset.photoIndex);
    const photo = photos[idx];
    if (!photo) return;

    hoverOpenTimer = window.setTimeout(() => {
      if (!isPinned) {
        showPreview(photo, { pinned: false, triggerEl: card });
      }
    }, overlayEl.hidden ? 150 : 40);
  };

  const handleCardMouseOut = (e) => {
    if (!supportsHover || isPinned) return;
    const card = e.target.closest('.memory-photo-card');
    if (!card) return;
    const related = e.relatedTarget;
    if (related && card.contains(related)) return;

    if (!related || !trackEl.contains(related)) {
      isHovered = false;
    }

    clearHoverTimers();
    hoverCloseTimer = window.setTimeout(() => {
      if (!isPinned) {
        isHovered = false;
        hidePreview();
      }
    }, 150);
  };

  const handleTrackMouseLeave = () => {
    isHovered = false;
  };

  const handleOverlayClick = (e) => {
    if (!isPinned) return;
    if (e.target === overlayEl) {
      hidePreview({ restoreFocus: true });
    }
  };

  const handleCloseClick = () => {
    hidePreview({ restoreFocus: true });
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape' && !overlayEl.hidden) {
      hidePreview({ restoreFocus: true });
    }
  };

  trackEl.addEventListener('click', handleCardClick);
  trackEl.addEventListener('mouseover', handleCardMouseOver);
  trackEl.addEventListener('mouseout', handleCardMouseOut);
  trackEl.addEventListener('mouseleave', handleTrackMouseLeave);
  overlayEl.addEventListener('click', handleOverlayClick);
  previewCloseBtn?.addEventListener('click', handleCloseClick);
  window.addEventListener('keydown', handleKeyDown);

  // Curved path Left -> Right animation along ruffled-swags.svg
  let trackW = 1200;
  let cordH = 120;
  let cardW = 86;
  let spacing = 132;
  let cycleW = Math.max(1, slots.length * spacing);
  let travelPx = 0;
  let lastNow = performance.now();

  const measureLayout = () => {
    trackW = Math.max(240, trackEl.clientWidth || window.innerWidth);
    cordH = Math.max(64, cordSvgEl ? cordSvgEl.getBoundingClientRect().height : 110);
    const firstCard = slots[0]?.querySelector('.memory-photo-card');
    cardW = Math.max(52, firstCard ? firstCard.getBoundingClientRect().width : 82);
    spacing = Math.max(
      Math.round(cardW * 1.48),
      Math.ceil((trackW + cardW * 2.5) / Math.max(1, slots.length))
    );
    cycleW = Math.max(1, slots.length * spacing);
  };

  const positionSlotsAlongCurve = () => {
    for (let i = 0; i < slots.length; i += 1) {
      const slot = slots[i];
      const rawCenter = ((i * spacing + travelPx) % cycleW + cycleW) % cycleW - cardW;
      const visible = rawCenter >= -cardW * 1.35 && rawCenter <= trackW + cardW * 1.35;

      if (!visible) {
        slot.style.opacity = '0';
        slot.style.pointerEvents = 'none';
        continue;
      }

      const { yPx, angleDeg } = sampleSwagCurve(rawCenter, trackW, cordH);
      const xLeft = rawCenter - cardW / 2;
      const yTop = yPx + 4; // Align clothespin directly on the scalloped cord

      slot.style.opacity = '1';
      slot.style.pointerEvents = 'auto';
      slot.style.transform = `translate3d(${xLeft.toFixed(1)}px, ${yTop.toFixed(1)}px, 0) rotate(${angleDeg.toFixed(2)}deg)`;
    }
  };

  if (!reducedMotion && slots.length > 0) {
    measureLayout();
    positionSlotsAlongCurve();
    window.addEventListener('resize', measureLayout, { passive: true });

    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
      lastNow = now;

      if (!isPaused()) {
        const speedPxPerSec = Math.max(24, Math.min(38, trackW * 0.032));
        travelPx = (travelPx + dt * speedPxPerSec) % cycleW;
        positionSlotsAlongCurve();
      }

      rafId = requestAnimationFrame(tick);
    };

    const isPaused = () => isPinned || isHovered;
    rafId = requestAnimationFrame(tick);
  }

  if (typeof window.gsap !== 'undefined' && !reducedMotion) {
    window.gsap.fromTo(
      headerEl,
      { opacity: 0, y: -12 },
      { opacity: 1, y: 0, duration: 0.95, delay: 0.15, ease: 'power2.out' }
    );
  } else {
    headerEl.style.opacity = '1';
  }

  return () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    window.removeEventListener('resize', measureLayout);
    hidePreview();
    trackEl.removeEventListener('click', handleCardClick);
    trackEl.removeEventListener('mouseover', handleCardMouseOver);
    trackEl.removeEventListener('mouseout', handleCardMouseOut);
    trackEl.removeEventListener('mouseleave', handleTrackMouseLeave);
    overlayEl.removeEventListener('click', handleOverlayClick);
    previewCloseBtn?.removeEventListener('click', handleCloseClick);
    window.removeEventListener('keydown', handleKeyDown);
    trackEl.innerHTML = '';
    sceneEl.classList.remove('has-party-header');
  };
}
