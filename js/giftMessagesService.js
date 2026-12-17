/**
 * ============================================================================
 * GIFT REACTION & FINAL MESSAGE SUBMISSION SERVICE
 * ----------------------------------------------------------------------------
 * Sends optional birthday gift reactions and the final message to the
 * configured Google Apps Script Web App endpoint (Code.gs).
 * Uses Content-Type: text/plain to keep requests CORS-simple for GitHub Pages
 * without exposing any credentials, API keys, or private email addresses.
 * ============================================================================
 */

import { REACTION_BACKEND_CONFIG } from './gifts.config.js';

const REQUEST_TIMEOUT_MS = 12000;
const completedSubmissionIds = new Set();
const inFlightKeys = new Set();

export function createSubmissionId(prefix = 'msg') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function isReactionBackendConfigured() {
  const url = (REACTION_BACKEND_CONFIG?.endpointUrl || '').trim();
  return /^https:\/\/script\.google\.com\/macros\/s\/.+\/exec(\?.*)?$/i.test(url) ||
    /^https?:\/\/.+/i.test(url);
}

/**
 * Submits a gift reaction or final birthday message to Google Apps Script.
 *
 * @param {Object} params
 * @param {string} params.giftType Gift number or type (e.g. 'Gift 1', 'Final Message')
 * @param {string} params.giftName Gift title/name
 * @param {string} params.message Reaction text written by the user
 * @param {string} params.submissionId Idempotency ID to prevent duplicate rows
 * @returns {Promise<{ ok: boolean, error?: string }>}
 */
export async function submitGiftReaction({ giftType, giftName, message, submissionId }) {
  const cleanMessage = String(message || '').trim();
  if (!cleanMessage) {
    return { ok: false, error: 'Write a little message before sending.' };
  }

  const endpointUrl = (REACTION_BACKEND_CONFIG?.endpointUrl || '').trim();
  if (!endpointUrl) {
    return {
      ok: false,
      error: 'Message endpoint is not configured yet (set REACTION_BACKEND_CONFIG.endpointUrl in js/gifts.config.js).'
    };
  }

  if (completedSubmissionIds.has(submissionId)) {
    return { ok: true, duplicate: true };
  }

  const lockKey = `${giftType}:${submissionId}`;
  if (inFlightKeys.has(lockKey)) {
    return { ok: false, error: 'Already sending your message...' };
  }

  inFlightKeys.add(lockKey);

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeoutId = controller
    ? window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
    : null;

  try {
    const payload = {
      giftType: String(giftType || '').trim(),
      giftName: String(giftName || '').trim(),
      message: cleanMessage,
      submittedAt: new Date().toISOString(),
      submissionId
    };

    const response = await fetch(endpointUrl, {
      method: 'POST',
      // text/plain avoids CORS OPTIONS preflight, which Google Apps Script does not handle
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
      keepalive: true,
      signal: controller ? controller.signal : undefined
    });

    if (!response.ok) {
      return {
        ok: false,
        error: 'Could not reach the message box right now. Please try again.'
      };
    }

    let data = null;
    try {
      data = await response.json();
    } catch {
      return {
        ok: false,
        error: 'Unexpected response from the message server. Please check your Apps Script deployment.'
      };
    }

    if (!data || data.ok !== true) {
      return {
        ok: false,
        error: (data && data.error) || 'Could not save your message. Please try again.'
      };
    }

    completedSubmissionIds.add(submissionId);
    return { ok: true };
  } catch (err) {
    if (err && err.name === 'AbortError') {
      return {
        ok: false,
        error: 'Request timed out. Please check your connection and try again.'
      };
    }
    return {
      ok: false,
      error: 'Could not send right now. Please check your connection and try again.'
    };
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
    inFlightKeys.delete(lockKey);
  }
}
