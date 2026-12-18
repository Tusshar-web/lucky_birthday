import { GIFTS_CONFIG, PERSONALISATION } from './gifts.config.js';
import { audioEngine } from './audioEngine.js';

/**
 * Validates the secret date challenge without exposing the expected date
 * in the DOM, placeholders, or hints.
 * Expected answer: 30 - Sept / September - 2024.
 */
function validateChallengeDate(dayRaw, monthRaw, yearRaw) {
  const day = dayRaw.trim();
  const month = monthRaw.trim().toLowerCase();
  const year = yearRaw.trim();

  if (!day || !month || !year) {
    return { valid: false, empty: true };
  }

  const dayOk = day === '30';
  const monthOk = month === 'sept' || month === 'september';
  const yearOk = year === '2024';

  return {
    valid: dayOk && monthOk && yearOk,
    empty: false
  };
}

/**
 * Attaches the locked final birthday note behaviour directly to the existing
 * pink folded card-like element on the LEFT side of the cake on the dinner table.
 * - Remains inactive and visually identical to its original state until all 3 gifts open.
 * - Unlocks after Gift 1 (bouquet), Gift 2 (wishes video), and Gift 3 have each opened.
 * - Prompts with the date challenge popup when clicked while unlocked.
 * - Unfolds the existing card into the handwritten final birthday message on success.
 */
export function initFinalCard({ reducedMotion = false } = {}) {
  const triggerBtn = document.getElementById('final-card-trigger');

  // Date challenge popup elements
  const challengeEl = document.getElementById('scene-card-challenge');
  const challengeModalEl = document.getElementById('card-challenge-modal');
  const challengeCloseBtn = document.getElementById('card-challenge-close-btn');
  const challengeFormEl = document.getElementById('card-challenge-form');
  const dayInputEl = document.getElementById('card-date-day');
  const monthInputEl = document.getElementById('card-date-month');
  const yearInputEl = document.getElementById('card-date-year');
  const challengeErrorEl = document.getElementById('card-challenge-error');

  // Unfolding card reveal modal elements
  const modalEl = document.getElementById('scene-final-card');
  const stageEl = document.getElementById('final-card-stage');
  const paperEl = document.getElementById('final-card-paper');
  const coverFlapEl = document.getElementById('final-card-cover-flap');
  const contentEl = document.getElementById('final-card-content');
  const titleEl = document.getElementById('final-card-title');
  const bodyEl = document.getElementById('final-card-body');
  const hiddenWrapEl = document.getElementById('final-card-hidden-wrap');
  const hiddenLineEl = document.getElementById('final-card-hidden-line');
  const signatureEl = document.getElementById('final-card-signature');
  const closeBtn = document.getElementById('final-card-close-btn');

  if (!triggerBtn || !challengeEl || !modalEl) {
    return {
      markGiftOpened() { },
      cleanup() { }
    };
  }

  const requiredGiftIds = new Set(GIFTS_CONFIG.map((gift) => gift.id));
  const completedGifts = new Set();

  let unlocked = false;
  let challengeSolved = false;
  let challengeOpen = false;
  let modalOpen = false;
  let finalMusicPlayed = false;
  let wrongShakeTimer = null;
  let hiddenLineTimer = null;
  let previousBodyClass = '';

  const populateCardMessage = () => {
    if (titleEl) {
      titleEl.textContent = PERSONALISATION.finalNoteTitle || 'A Final Birthday Note';
      titleEl.textContent = PERSONALISATION.finalNoteTitle || 'To my favourite person, ♡';
    }
    if (bodyEl) {
      bodyEl.textContent =
        PERSONALISATION.finalNote ||
        'Placeholder for your final birthday letter — edit PERSONALISATION.finalNote in js/gifts.config.js with your heartfelt message for her twentieth birthday.';
      bodyEl.innerHTML = '';
      const paragraphs = Array.isArray(PERSONALISATION.finalLetterParagraphs) &&
        PERSONALISATION.finalLetterParagraphs.length
        ? PERSONALISATION.finalLetterParagraphs
        : [{ text: PERSONALISATION.finalNote || '' }];

      paragraphs.forEach((item) => {
        if (item.greeting) return;
        const p = document.createElement('p');
        p.className = 'final-letter-p';
        if (item.italic) p.classList.add('is-italic');

        if (item.strong) {
          const strong = document.createElement('strong');
          strong.textContent = item.text;
          p.appendChild(strong);
        } else if (item.italic) {
          const em = document.createElement('em');
          em.textContent = item.text;
          p.appendChild(em);
        } else {
          p.textContent = item.text;
        }
        bodyEl.appendChild(p);
      });
    }
    if (hiddenLineEl) {
      hiddenLineEl.textContent =
        PERSONALISATION.finalHiddenLine ||
        'And if I had to live this life all over again, I\'d still hope to find you.';
    }
    if (signatureEl) {
      const name = PERSONALISATION.recipientName?.trim();
      const date = PERSONALISATION.birthdayDate?.trim();
      if (name && date) {
        signatureEl.textContent = `Always yours — Happy Birthday, ${name} (${date}) ♡`;
      } else if (name) {
        signatureEl.textContent = `Always yours — Happy Birthday, ${name} ♡`;
      } else {
        signatureEl.textContent = 'Always yours ♡';
      }
      signatureEl.hidden = true;
    }
  };

  const unlockCard = () => {
    if (unlocked) return;
    unlocked = true;

    triggerBtn.classList.remove('is-locked');
    triggerBtn.classList.add('is-unlocked');
    triggerBtn.setAttribute('aria-disabled', 'false');
    triggerBtn.setAttribute(
      'aria-label',
      'Birthday table card unlocked — tap to open'
    );

    audioEngine.playWishFloatSparkle();
  };

  const markGiftOpened = (giftId) => {
    if (!requiredGiftIds.has(giftId) || completedGifts.has(giftId)) return;
    completedGifts.add(giftId);

    if (completedGifts.size === requiredGiftIds.size && !unlocked) {
      unlockCard();
    }
  };

  /* ------------------------------------------------------------------------
     DATE CHALLENGE POPUP
     ------------------------------------------------------------------------ */

  const clearChallengeError = () => {
    if (challengeErrorEl) {
      challengeErrorEl.hidden = true;
      challengeErrorEl.textContent = '';
    }
  };

  const showChallengeError = (message) => {
    if (challengeErrorEl) {
      challengeErrorEl.textContent = message;
      challengeErrorEl.hidden = false;
    }
    if (!reducedMotion && challengeModalEl) {
      challengeModalEl.classList.remove('is-wrong-shake');
      void challengeModalEl.offsetWidth;
      challengeModalEl.classList.add('is-wrong-shake');
      if (wrongShakeTimer) window.clearTimeout(wrongShakeTimer);
      wrongShakeTimer = window.setTimeout(() => {
        challengeModalEl.classList.remove('is-wrong-shake');
        wrongShakeTimer = null;
      }, 450);
    }
  };

  const openChallengePopup = () => {
    if (!unlocked || challengeOpen || modalOpen) return;
    challengeOpen = true;
    clearChallengeError();

    challengeEl.hidden = false;
    challengeEl.setAttribute('aria-hidden', 'false');

    if (window.gsap && !reducedMotion && challengeModalEl) {
      window.gsap.killTweensOf([challengeEl, challengeModalEl]);
      window.gsap.fromTo(
        challengeEl,
        { opacity: 0 },
        { opacity: 1, duration: 0.34, ease: 'power2.out' }
      );
      window.gsap.fromTo(
        challengeModalEl,
        { y: 18, scale: 0.94, opacity: 0 },
        { y: 0, scale: 1, opacity: 1, duration: 0.44, ease: 'back.out(1.25)' }
      );
    } else {
      challengeEl.style.opacity = '1';
      if (challengeModalEl) challengeModalEl.style.opacity = '1';
    }

    window.setTimeout(() => {
      dayInputEl?.focus({ preventScroll: true });
    }, 90);
  };

  const closeChallengePopup = ({ restoreFocus = true } = {}) => {
    if (!challengeOpen) return;
    challengeOpen = false;

    const finishHide = () => {
      challengeEl.hidden = true;
      challengeEl.setAttribute('aria-hidden', 'true');
      if (restoreFocus) {
        triggerBtn.focus({ preventScroll: true });
      }
    };

    if (window.gsap && !reducedMotion && challengeModalEl) {
      window.gsap.to(challengeModalEl, {
        y: 12,
        scale: 0.95,
        opacity: 0,
        duration: 0.22,
        ease: 'power2.in'
      });
      window.gsap.to(challengeEl, {
        opacity: 0,
        duration: 0.24,
        ease: 'power2.in',
        onComplete: finishHide
      });
    } else {
      finishHide();
    }
  };

  /* ------------------------------------------------------------------------
     EXISTING CARD UNFOLD & FINAL MESSAGE REVEAL
     ------------------------------------------------------------------------ */

  const openCardModal = ({ isFirstReveal = false } = {}) => {
    if (!unlocked || modalOpen) return;
    modalOpen = true;
    populateCardMessage();

    previousBodyClass = document.body.className;
    modalEl.hidden = false;
    modalEl.setAttribute('aria-hidden', 'false');
    if (paperEl) {
      paperEl.scrollTop = 0;
    }

    if (isFirstReveal) {
      audioEngine.playExtinguishMagic();
    } else {
      audioEngine.playPaperFold();
    }

    if (!finalMusicPlayed) {
      finalMusicPlayed = true;
      audioEngine.setMusicCue('finalEmotional', { fadeSeconds: 2.2 });
    }

    if (window.gsap && !reducedMotion && stageEl && contentEl) {
      window.gsap.killTweensOf([modalEl, stageEl, coverFlapEl, contentEl]);

      // Compute origin offset from the left-side table card so the modal visually
      // rises and unfolds directly out of the existing card.
      const cardRect = triggerBtn.getBoundingClientRect();
      const stageRect = stageEl.getBoundingClientRect();
      const cardCx = cardRect.left + cardRect.width / 2;
      const cardCy = cardRect.top + cardRect.height / 2;
      const stageCx = stageRect.left + stageRect.width / 2;
      const stageCy = stageRect.top + stageRect.height / 2;
      const dx = cardRect.width > 0 ? cardCx - stageCx : -120;
      const dy = cardRect.height > 0 ? cardCy - stageCy : 0;
      const startScale = cardRect.width > 0
        ? Math.max(0.14, Math.min(0.28, cardRect.width / Math.max(1, stageRect.width)))
        : 0.2;

      const tl = window.gsap.timeline();
      tl.fromTo(modalEl, { opacity: 0 }, { opacity: 1, duration: 0.4, ease: 'power2.out' });

      if (coverFlapEl) {
        window.gsap.set(coverFlapEl, {
          opacity: 1,
          rotateY: 0,
          scaleX: 1
        });
      }
      window.gsap.set(contentEl, { opacity: 0, y: 10 });

      tl.fromTo(
        stageEl,
        {
          x: dx,
          y: dy,
          scale: startScale,
          rotation: -5,
          opacity: 0.9
        },
        {
          x: 0,
          y: 0,
          scale: 1,
          rotation: 0,
          opacity: 1,
          duration: isFirstReveal ? 0.72 : 0.56,
          ease: 'power3.out'
        },
        0.04
      );

      if (coverFlapEl) {
        tl.add(() => audioEngine.playPaperFold(), isFirstReveal ? 0.48 : 0.34)
          .to(
            coverFlapEl,
            {
              rotateY: -102,
              opacity: 0,
              duration: isFirstReveal ? 0.72 : 0.5,
              ease: 'power2.inOut'
            },
            isFirstReveal ? 0.46 : 0.32
          );
      }

      tl.to(
        contentEl,
        {
          opacity: 1,
          y: 0,
          duration: 0.58,
          ease: 'power2.out'
        },
        isFirstReveal ? 0.85 : 0.58
      );

      const paragraphEls = bodyEl ? Array.from(bodyEl.querySelectorAll('.final-letter-p')) : [];
      if (paragraphEls.length) {
        window.gsap.set(paragraphEls, { opacity: 0, y: 8 });
        tl.to(
          paragraphEls,
          {
            opacity: 1,
            y: 0,
            duration: isFirstReveal ? 0.48 : 0.28,
            stagger: isFirstReveal ? 0.13 : 0.04,
            ease: 'power2.out'
          },
          isFirstReveal ? 0.98 : 0.65
        );
      }

      if (hiddenWrapEl) {
        if (hiddenLineTimer) window.clearTimeout(hiddenLineTimer);
        if (isFirstReveal) {
          hiddenWrapEl.hidden = true;
          window.gsap.set(hiddenWrapEl, { opacity: 0, y: 10 });
          const revealAfterMs = 1100 + paragraphEls.length * 130 + 1800;
          hiddenLineTimer = window.setTimeout(() => {
            if (!modalOpen) return;
            hiddenWrapEl.hidden = false;
            window.gsap.fromTo(
              hiddenWrapEl,
              { opacity: 0, y: 10 },
              { opacity: 1, y: 0, duration: 1.15, ease: 'power2.out' }
            );
          }, revealAfterMs);
        } else {
          hiddenWrapEl.hidden = false;
          window.gsap.set(hiddenWrapEl, { opacity: 1, y: 0 });
        }
      }
    } else {
      modalEl.style.opacity = '1';
      if (stageEl) stageEl.style.opacity = '1';
      if (contentEl) contentEl.style.opacity = '1';
      if (coverFlapEl) coverFlapEl.style.opacity = '0';
      if (hiddenWrapEl) {
        hiddenWrapEl.hidden = false;
        hiddenWrapEl.style.opacity = '1';
      }
    }

    window.setTimeout(() => {
      closeBtn?.focus({ preventScroll: true });
    }, isFirstReveal ? 950 : 200);
  };

  const closeCardModal = () => {
    if (!modalOpen) return;
    modalOpen = false;
    if (hiddenLineTimer) {
      window.clearTimeout(hiddenLineTimer);
      hiddenLineTimer = null;
    }

    const finishHide = () => {
      modalEl.hidden = true;
      modalEl.setAttribute('aria-hidden', 'true');
      if (previousBodyClass) {
        document.body.className = previousBodyClass;
      }
      triggerBtn.focus({ preventScroll: true });
    };

    if (window.gsap && !reducedMotion && stageEl) {
      const cardRect = triggerBtn.getBoundingClientRect();
      const stageRect = stageEl.getBoundingClientRect();
      const dx = cardRect.width > 0
        ? (cardRect.left + cardRect.width / 2) - (stageRect.left + stageRect.width / 2)
        : -120;
      const dy = cardRect.height > 0
        ? (cardRect.top + cardRect.height / 2) - (stageRect.top + stageRect.height / 2)
        : 0;

      window.gsap.to(stageEl, {
        x: dx * 0.45,
        y: dy * 0.45,
        scale: 0.84,
        opacity: 0,
        duration: 0.3,
        ease: 'power2.in'
      });
      window.gsap.to(modalEl, {
        opacity: 0,
        duration: 0.32,
        ease: 'power2.in',
        onComplete: finishHide
      });
    } else {
      finishHide();
    }
  };

  /* ------------------------------------------------------------------------
     EVENT HANDLERS
     ------------------------------------------------------------------------ */

  const handleTriggerClick = () => {
    // Card stays completely inactive until all 3 gifts have been opened
    if (!unlocked) return;

    if (challengeSolved) {
      openCardModal({ isFirstReveal: false });
    } else {
      openChallengePopup();
    }
  };

  const handleChallengeSubmit = (event) => {
    event.preventDefault();
    const result = validateChallengeDate(
      dayInputEl?.value || '',
      monthInputEl?.value || '',
      yearInputEl?.value || ''
    );

    if (result.empty) {
      showChallengeError('Please fill in the day, month, and year first ♡');
      if (!dayInputEl?.value.trim()) {
        dayInputEl?.focus();
      } else if (!monthInputEl?.value.trim()) {
        monthInputEl?.focus();
      } else {
        yearInputEl?.focus();
      }
      return;
    }

    if (!result.valid) {
      showChallengeError('Hehe, try remembering again! ♡');
      return;
    }

    clearChallengeError();
    challengeSolved = true;
    triggerBtn.classList.add('is-solved');
    triggerBtn.setAttribute(
      'aria-label',
      'Birthday table card unsealed — tap to read your final note'
    );

    closeChallengePopup({ restoreFocus: false });
    window.setTimeout(() => {
      openCardModal({ isFirstReveal: true });
    }, reducedMotion ? 80 : 250);
  };

  const handleChallengeCloseClick = () => closeChallengePopup({ restoreFocus: true });

  const handleChallengeBackdrop = (event) => {
    if (event.target === challengeEl) {
      closeChallengePopup({ restoreFocus: true });
    }
  };

  const handleModalBackdrop = (event) => {
    if (event.target === modalEl) {
      closeCardModal();
    }
  };

  const handleKeyDown = (event) => {
    if (event.key !== 'Escape') return;
    if (modalOpen) {
      closeCardModal();
    } else if (challengeOpen) {
      closeChallengePopup({ restoreFocus: true });
    }
  };

  const handleInputChange = () => clearChallengeError();

  triggerBtn.classList.add('is-locked');
  triggerBtn.setAttribute('aria-disabled', 'true');
  triggerBtn.addEventListener('click', handleTriggerClick);

  challengeFormEl?.addEventListener('submit', handleChallengeSubmit);
  challengeCloseBtn?.addEventListener('click', handleChallengeCloseClick);
  challengeEl.addEventListener('click', handleChallengeBackdrop);
  dayInputEl?.addEventListener('input', handleInputChange);
  monthInputEl?.addEventListener('input', handleInputChange);
  yearInputEl?.addEventListener('input', handleInputChange);

  closeBtn?.addEventListener('click', closeCardModal);
  modalEl.addEventListener('click', handleModalBackdrop);
  window.addEventListener('keydown', handleKeyDown);

  return {
    markGiftOpened,
    cleanup() {
      if (wrongShakeTimer) window.clearTimeout(wrongShakeTimer);
      if (hiddenLineTimer) window.clearTimeout(hiddenLineTimer);

      triggerBtn.removeEventListener('click', handleTriggerClick);
      challengeFormEl?.removeEventListener('submit', handleChallengeSubmit);
      challengeCloseBtn?.removeEventListener('click', handleChallengeCloseClick);
      challengeEl.removeEventListener('click', handleChallengeBackdrop);
      dayInputEl?.removeEventListener('input', handleInputChange);
      monthInputEl?.removeEventListener('input', handleInputChange);
      yearInputEl?.removeEventListener('input', handleInputChange);

      closeBtn?.removeEventListener('click', closeCardModal);
      modalEl.removeEventListener('click', handleModalBackdrop);
      window.removeEventListener('keydown', handleKeyDown);

      challengeEl.hidden = true;
      challengeEl.setAttribute('aria-hidden', 'true');
      modalEl.hidden = true;
      modalEl.setAttribute('aria-hidden', 'true');
    }
  };
}
