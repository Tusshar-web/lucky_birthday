/**
 * ============================================================================
 * SCENE 3 & 4 — INTIMATE DINNER TABLE & THREE INTERACTIVE GIFTS
 * ----------------------------------------------------------------------------
 * Renders the seated first-person dinner table perspective with the matching
 * plated cake slice and three independently interactive gift boxes driven
 * entirely by js/gifts.config.js.
 * ============================================================================
 */

import { GIFTS_CONFIG, PERSONALISATION, REACTION_BACKEND_CONFIG } from './gifts.config.js';
import { buildCakeSliceSVG } from './cakeArtwork.js';
import { audioEngine } from './audioEngine.js';
import { openBouquetScene, loadBouquetData } from './bouquetScene.js';
import { openWishesVideoScene } from './giftWishesVideo.js';
import { createSubmissionId, submitGiftReaction } from './giftMessagesService.js';

/**
 * Attaches loading, success, error, and duplicate-prevention logic to any
 * gift reaction or final message form.
 */
function wireReactionForm({ textarea, sendBtn, statusEl, giftType, giftName }) {
  let submissionId = createSubmissionId(giftType.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
  let isSending = false;
  let lastSentMessage = '';

  const defaultBtnText = REACTION_BACKEND_CONFIG?.sendButtonLabel || 'Send to me ♡';

  const setStatus = (text, stateClass = '') => {
    statusEl.textContent = text;
    statusEl.className = `gift-reaction-status${stateClass ? ` ${stateClass}` : ''}`;
  };

  textarea.addEventListener('click', (e) => e.stopPropagation());
  textarea.addEventListener('input', () => {
    const trimmed = textarea.value.trim();
    if (lastSentMessage && trimmed !== lastSentMessage) {
      lastSentMessage = '';
      submissionId = createSubmissionId(giftType.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
      sendBtn.disabled = false;
      sendBtn.textContent = defaultBtnText;
      setStatus('');
    } else if (!lastSentMessage && statusEl.classList.contains('is-error')) {
      setStatus('');
    }
  });

  sendBtn.addEventListener('click', async (e) => {
    e.stopPropagation();
    if (isSending) return;

    const clean = textarea.value.trim();
    if (!clean) {
      setStatus('Write a little note first if you want to send one.', 'is-error');
      textarea.focus();
      return;
    }

    if (lastSentMessage && clean === lastSentMessage) {
      return;
    }

    isSending = true;
    sendBtn.disabled = true;
    sendBtn.textContent = 'Sending...';
    setStatus('Sending your message...', 'is-loading');

    const result = await submitGiftReaction({
      giftType,
      giftName,
      message: clean,
      submissionId
    });

    isSending = false;

    if (result.ok) {
      lastSentMessage = clean;
      sendBtn.disabled = true;
      sendBtn.textContent = 'Sent ♡';
      setStatus('Message sent! Thank you ♡', 'is-success');
    } else {
      sendBtn.disabled = false;
      sendBtn.textContent = defaultBtnText;
      setStatus(result.error || 'Could not send message. Please try again.', 'is-error');
    }
  });
}

function createGiftSlotElement(gift) {
  const slot = document.createElement('article');
  slot.className = `gift-slot gift-theme-${gift.theme || 'ivory'}`;
  slot.dataset.giftId = gift.id;

  // Interactive gift box trigger (keyboard + touch accessible)
  const triggerBtn = document.createElement('button');
  triggerBtn.type = 'button';
  triggerBtn.className = 'gift-trigger';
  triggerBtn.setAttribute('aria-expanded', 'false');
  triggerBtn.setAttribute('aria-controls', `reveal-${gift.id}`);

  const box3d = document.createElement('div');
  box3d.className = 'gift-box-3d';
  box3d.setAttribute('aria-hidden', 'true');
  box3d.innerHTML = `
    <div class="gift-contact-shadow"></div>
    <div class="gift-inner-glow"></div>
    <div class="gift-bow">
      <span class="bow-loop bow-loop-left"></span>
      <span class="bow-loop bow-loop-right"></span>
      <span class="bow-knot"></span>
    </div>
    <div class="gift-lid">
      <span class="gift-lid-top"></span>
      <span class="gift-lid-side"></span>
      <span class="gift-ribbon-horizontal"></span>
    </div>
    <div class="gift-base-side"></div>
    <div class="gift-base">
      <span class="gift-ribbon-vertical"></span>
    </div>
  `;

  const pill = document.createElement('span');
  pill.className = 'gift-label-pill';
  pill.textContent = gift.label;

  triggerBtn.appendChild(box3d);
  triggerBtn.appendChild(pill);

  // Reveal card — stays independently open until visitor closes it
  const revealCard = document.createElement('div');
  revealCard.id = `reveal-${gift.id}`;
  revealCard.className = gift.specialScene === 'wishesVideo'
    ? 'gift-reveal-card gift-wishes-card'
    : 'gift-reveal-card';
  revealCard.hidden = true;

  const tag = document.createElement('span');
  tag.className = 'gift-card-tag';
  tag.textContent = gift.label;
  revealCard.appendChild(tag);

  if (gift.specialScene === 'wishesVideo') {
    const heartIcon = document.createElement('span');
    heartIcon.className = 'gift-wishes-heart';
    heartIcon.setAttribute('aria-hidden', 'true');
    heartIcon.textContent = '♡';
    revealCard.appendChild(heartIcon);
  }

  const title = document.createElement('h2');
  title.className = gift.specialScene === 'wishesVideo'
    ? 'gift-wishes-prompt'
    : 'gift-card-title';
  title.textContent = gift.title;
  revealCard.appendChild(title);

  // Optional lazy-loaded media slot (image src assigned only upon first open)
  let mediaContainer = null;
  if (gift.image) {
    mediaContainer = document.createElement('div');
    mediaContainer.className = 'gift-card-media';
    const img = document.createElement('img');
    img.dataset.src = gift.image;
    img.alt = gift.imageAlt || gift.title;
    img.loading = 'lazy';
    mediaContainer.appendChild(img);
    revealCard.appendChild(mediaContainer);
  }

  const message = document.createElement('p');
  message.className = 'gift-card-message';
  message.textContent = gift.message;
  revealCard.appendChild(message);

  // Optional reaction submission box inside each opened gift card
  const reactionBox = document.createElement('div');
  reactionBox.className = 'gift-reaction-box';

  const reactionPrompt = document.createElement('label');
  reactionPrompt.className = 'gift-reaction-prompt';
  reactionPrompt.setAttribute('for', `reaction-input-${gift.id}`);
  reactionPrompt.textContent = REACTION_BACKEND_CONFIG?.reactionPrompt || 'Now tell me what you think! ♡';

  const reactionTextarea = document.createElement('textarea');
  reactionTextarea.id = `reaction-input-${gift.id}`;
  reactionTextarea.className = 'gift-reaction-textarea';
  reactionTextarea.rows = 2;
  reactionTextarea.maxLength = 1000;
  reactionTextarea.placeholder = 'Write your reaction or note...';

  const reactionSendBtn = document.createElement('button');
  reactionSendBtn.type = 'button';
  reactionSendBtn.className = 'gift-reaction-send-btn';
  reactionSendBtn.textContent = REACTION_BACKEND_CONFIG?.sendButtonLabel || 'Send to me ♡';

  const reactionStatus = document.createElement('p');
  reactionStatus.className = 'gift-reaction-status';
  reactionStatus.setAttribute('role', 'status');
  reactionStatus.setAttribute('aria-live', 'polite');

  reactionBox.appendChild(reactionPrompt);
  reactionBox.appendChild(reactionTextarea);
  reactionBox.appendChild(reactionSendBtn);
  reactionBox.appendChild(reactionStatus);
  revealCard.appendChild(reactionBox);

  wireReactionForm({
    textarea: reactionTextarea,
    sendBtn: reactionSendBtn,
    statusEl: reactionStatus,
    giftType: gift.label,
    giftName: gift.title
  });

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'gift-card-close';
  closeBtn.textContent = 'Close gift';
  closeBtn.setAttribute('aria-label', `Close ${gift.label}`);

  let reopenBtn = null;
  let playWishesBtn = null;

  if (gift.specialScene === 'bouquet') {
    const actionsRow = document.createElement('div');
    actionsRow.className = 'gift-card-actions-row';

    reopenBtn = document.createElement('button');
    reopenBtn.type = 'button';
    reopenBtn.className = 'gift-card-reopen';
    reopenBtn.textContent = 'View Bouquet';
    reopenBtn.setAttribute('aria-label', 'View rose bouquet again');

    actionsRow.appendChild(reopenBtn);
    actionsRow.appendChild(closeBtn);
    revealCard.appendChild(actionsRow);
  } else if (gift.specialScene === 'wishesVideo') {
    playWishesBtn = document.createElement('button');
    playWishesBtn.type = 'button';
    playWishesBtn.className = 'btn-coral gift-wishes-play-btn';
    playWishesBtn.textContent = gift.playButtonLabel || 'Play your wishes ♡';

    revealCard.appendChild(playWishesBtn);
    revealCard.appendChild(closeBtn);
  } else {
    revealCard.appendChild(closeBtn);
  }

  slot.appendChild(triggerBtn);
  slot.appendChild(revealCard);

  return { slot, triggerBtn, revealCard, closeBtn, reopenBtn, playWishesBtn, mediaContainer };
}

export function enterTableGiftsScene({ reducedMotion }) {
  const sceneEl = document.getElementById('scene-table');
  const parallaxStage = document.getElementById('table-parallax-stage');
  const eyebrowEl = document.getElementById('table-eyebrow');
  const headingEl = document.getElementById('table-heading');
  const sliceContainer = document.getElementById('cake-slice-illustration');
  const giftsGrid = document.getElementById('gifts-grid');
  const footerEl = document.getElementById('table-footer');
  const finalNoteTitleEl = document.getElementById('final-note-title');
  const finalNoteEl = document.getElementById('final-note-text');
  const finalReactionSection = document.getElementById('final-reaction-section');
  const finalReactionTitle = document.getElementById('final-reaction-title');
  const finalReactionSubtitle = document.getElementById('final-reaction-subtitle');
  const finalReactionTextarea = document.getElementById('final-reaction-textarea');
  const finalReactionSendBtn = document.getElementById('final-reaction-send-btn');
  const finalReactionStatus = document.getElementById('final-reaction-status');

  if (finalReactionSection && finalReactionTextarea && finalReactionSendBtn && finalReactionStatus) {
    finalReactionSection.hidden = true;
    if (finalReactionTitle) {
      finalReactionTitle.textContent =
        REACTION_BACKEND_CONFIG?.reactionPrompt || 'Now tell me what you think! ♡';
    }
    if (finalReactionSubtitle) {
      finalReactionSubtitle.textContent =
        REACTION_BACKEND_CONFIG?.finalReactionSubtitle ||
        'You opened all three gifts — leave a final birthday message whenever you want.';
    }
    finalReactionSendBtn.textContent = REACTION_BACKEND_CONFIG?.sendButtonLabel || 'Send to me ♡';

    wireReactionForm({
      textarea: finalReactionTextarea,
      sendBtn: finalReactionSendBtn,
      statusEl: finalReactionStatus,
      giftType: 'Final Message',
      giftName: 'After All Three Gifts'
    });
  }

  // Dinner table: romantic instrumental continues smoothly at normal listening level
  audioEngine.setMusicCue('romantic', { fadeSeconds: 1.5 });
  audioEngine.setDucked(false, 1.4);

  let finalMusicTriggered = false;
  let finalMusicTimer = null;
  let footerObserver = null;

  const triggerFinalEmotionalMusic = () => {
    if (finalMusicTriggered) return;
    finalMusicTriggered = true;
    audioEngine.setMusicCue('finalEmotional', { fadeSeconds: 2.0 });
  };

  // Apply personalisation from config safely
  const eyebrowParts = [PERSONALISATION.birthdayDate, PERSONALISATION.tableEyebrow].filter(Boolean);
  eyebrowEl.textContent = eyebrowParts.join(' · ') || 'Your wish is made';

  if (PERSONALISATION.recipientName) {
    headingEl.textContent = `Happy 20th, ${PERSONALISATION.recipientName}`;
  } else {
    headingEl.textContent = PERSONALISATION.tableHeading || 'Twenty Looks Beautiful on You';
  }

  if (PERSONALISATION.finalNote) {
    finalNoteTitleEl.textContent = PERSONALISATION.finalNoteTitle || 'A Final Birthday Note';
    finalNoteEl.textContent = PERSONALISATION.finalNote;
    footerEl.hidden = false;
  } else {
    footerEl.hidden = true;
  }

  // Render matching cake slice on plate
  sliceContainer.innerHTML = buildCakeSliceSVG();

  // Pre-warm the Python-exported bouquet animation quietly in the background
  loadBouquetData().catch(() => {});

  // Build the 3 independent gift slots
  giftsGrid.innerHTML = '';
  const openState = new Map();

  const openedOnceSet = new Set();
  let bouquetActive = false;
  let bouquetTransitionTimer = null;
  let cleanupBouquet = null;
  let wishesVideoActive = false;
  let cleanupWishesVideo = null;

  GIFTS_CONFIG.forEach((gift, giftIndex) => {
    openState.set(gift.id, false);
    const {
      slot,
      triggerBtn,
      revealCard,
      closeBtn,
      reopenBtn,
      playWishesBtn,
      mediaContainer
    } = createGiftSlotElement(gift);

    const launchBouquet = () => {
      if (bouquetActive || wishesVideoActive) return;
      bouquetActive = true;
      cleanupBouquet = openBouquetScene({
        gift,
        reducedMotion,
        onReturn: () => {
          bouquetActive = false;
          cleanupBouquet = null;
          document.body.className = 'state-scene-3';
          triggerBtn.focus();
        }
      });
    };

    const launchWishesVideo = () => {
      if (wishesVideoActive || bouquetActive) return;
      wishesVideoActive = true;
      if (playWishesBtn) {
        playWishesBtn.disabled = true;
      }
      cleanupWishesVideo = openWishesVideoScene({
        reducedMotion,
        onReturn: () => {
          wishesVideoActive = false;
          cleanupWishesVideo = null;
          if (playWishesBtn) {
            playWishesBtn.disabled = false;
            playWishesBtn.focus();
          }
          document.body.className = 'state-scene-3';
        }
      });
    };

    const openGift = () => {
      if (openState.get(gift.id)) return;
      if (gift.specialScene === 'bouquet' && bouquetActive) return;

      openState.set(gift.id, true);
      openedOnceSet.add(gift.id);

      // Soft sound effect tailored for each gift
      audioEngine.playGiftOpen(giftIndex);

      slot.classList.add('is-open');
      triggerBtn.setAttribute('aria-expanded', 'true');
      revealCard.hidden = false;

      // Lazy-load optional gift image only when the visitor opens this box
      if (mediaContainer) {
        const img = mediaContainer.querySelector('img');
        if (img && img.dataset.src && !img.src) {
          img.src = img.dataset.src;
        }
      }

      if (typeof window.gsap !== 'undefined' && !reducedMotion) {
        window.gsap.fromTo(
          revealCard,
          { opacity: 0, y: 14, scale: 0.96 },
          { opacity: 1, y: 0, scale: 1, duration: 0.55, delay: 0.14, ease: 'power2.out' }
        );
      }

      // Gift 1 transitions smoothly after box-open animation into the bouquet scene
      if (gift.specialScene === 'bouquet') {
        bouquetActive = true;
        bouquetTransitionTimer = window.setTimeout(() => {
          bouquetTransitionTimer = null;
          bouquetActive = false;
          launchBouquet();
        }, reducedMotion ? 160 : 640);
      }

      // Reveal final optional reaction section & emotional music once all 3 gifts have opened
      if (openedOnceSet.size === GIFTS_CONFIG.length) {
        if (finalReactionSection && finalReactionSection.hidden) {
          finalReactionSection.hidden = false;
          if (typeof window.gsap !== 'undefined' && !reducedMotion) {
            window.gsap.fromTo(
              finalReactionSection,
              { opacity: 0, y: 18 },
              { opacity: 1, y: 0, duration: 0.75, delay: 0.35, ease: 'power2.out' }
            );
          }
        }
        if (!footerEl.hidden && !finalMusicTriggered) {
          finalMusicTimer = window.setTimeout(triggerFinalEmotionalMusic, 1100);
        }
      }
    };

    const closeGift = () => {
      if (!openState.get(gift.id)) return;
      if (gift.specialScene === 'bouquet' && bouquetActive) return;
      openState.set(gift.id, false);

      audioEngine.playGiftClose();

      slot.classList.remove('is-open');
      triggerBtn.setAttribute('aria-expanded', 'false');

      if (typeof window.gsap !== 'undefined' && !reducedMotion) {
        window.gsap.to(revealCard, {
          opacity: 0,
          y: 8,
          scale: 0.97,
          duration: 0.25,
          ease: 'power2.in',
          onComplete: () => {
            if (!openState.get(gift.id)) {
              revealCard.hidden = true;
            }
          }
        });
      } else {
        revealCard.hidden = true;
      }
    };

    // Clicking the gift box toggles only that specific box
    triggerBtn.addEventListener('click', () => {
      if (openState.get(gift.id)) {
        closeGift();
      } else {
        openGift();
      }
    });

    if (reopenBtn) {
      reopenBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        launchBouquet();
      });
    }

    if (playWishesBtn) {
      playWishesBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        launchWishesVideo();
      });
    }

    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      closeGift();
      triggerBtn.focus();
    });

    giftsGrid.appendChild(slot);
  });

  // Switch body state and scroll cleanly to top of dinner table
  document.body.className = 'state-scene-3';
  window.scrollTo(0, 0);

  sceneEl.hidden = false;
  sceneEl.setAttribute('aria-hidden', 'false');

  // Entrance transition for Scene 3 & 4
  if (typeof window.gsap !== 'undefined' && !reducedMotion) {
    const { gsap } = window;
    gsap.set(sceneEl, { opacity: 0 });
    gsap.set('.table-header', { opacity: 0, y: 14 });
    gsap.set('.cake-slice-placing', { opacity: 0, y: 20, scale: 0.95 });
    gsap.set('.gift-slot', { opacity: 0, y: 24 });

    const tl = gsap.timeline();
    tl.to(sceneEl, { opacity: 1, duration: 1.0, ease: 'power2.out' })
      .to('.table-header', { opacity: 1, y: 0, duration: 0.75, ease: 'power2.out' }, 0.2)
      .to(
        '.cake-slice-placing',
        { opacity: 1, y: 0, scale: 1, duration: 0.85, ease: 'power2.out' },
        0.35
      )
      .to(
        '.gift-slot',
        { opacity: 1, y: 0, duration: 0.75, stagger: 0.14, ease: 'power2.out' },
        0.5
      );
  } else {
    sceneEl.style.opacity = '1';
  }

  // Subtle first-person pointer parallax on desktop (skipped on touch & reduced-motion)
  let pointerHandler = null;
  const supportsHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  if (supportsHover && !reducedMotion && typeof window.gsap !== 'undefined') {
    pointerHandler = (e) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      window.gsap.to(parallaxStage, {
        x: nx * -8,
        y: ny * -5,
        duration: 1.1,
        ease: 'power2.out',
        overwrite: 'auto'
      });
    };
    window.addEventListener('pointermove', pointerHandler, { passive: true });
  }

  // Trigger emotional piano/acoustic music when the final birthday message enters view
  if (!footerEl.hidden && 'IntersectionObserver' in window) {
    footerObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
            triggerFinalEmotionalMusic();
          }
        });
      },
      { threshold: 0.5 }
    );
    footerObserver.observe(footerEl);
  }

  return () => {
    if (bouquetTransitionTimer) clearTimeout(bouquetTransitionTimer);
    cleanupBouquet?.();
    cleanupWishesVideo?.();
    if (finalMusicTimer) clearTimeout(finalMusicTimer);
    if (footerObserver) footerObserver.disconnect();
    if (pointerHandler) {
      window.removeEventListener('pointermove', pointerHandler);
    }
  };
}
