/**
 * ============================================================================
 * BIRTHDAY EXPERIENCE CONFIGURATION
 * ----------------------------------------------------------------------------
 * Edit this file to personalise names, gift titles, images, and messages
 * without touching any scene, scroll, or animation logic.
 * ============================================================================
 */

export const PERSONALISATION = {
  /** Optional: Girlfriend's name (e.g., 'Maya'). Leave empty string if omitted. */
  recipientName: '',

  /** Optional: Birthday date label shown subtly above the dinner table heading. */
  birthdayDate: '',

  /** Heading displayed above the dinner table scene */
  tableEyebrow: 'Your wish is made',
  tableHeading: 'Twenty Looks Beautiful on You',

  /** Final birthday letter/message shown beneath the dinner table */
  finalNoteTitle: 'A Final Birthday Note',
  finalNote: 'Placeholder for your final birthday letter — edit PERSONALISATION.finalNote in js/gifts.config.js with your heartfelt message for her twentieth birthday.'
};

/**
 * Optional custom audio file paths.
 * Leave empty ('') to use the built-in Web Audio API felt-piano, romantic
 * instrumental, acoustic score, and magical/gift sound effects.
 */
export const AUDIO_CONFIG = {
  tracks: {
    ambientSuspense: '', // e.g., './assets/audio/19-to-20-piano.mp3'
    romantic: '',        // e.g., './assets/audio/romantic-instrumental.mp3'
    finalEmotional: ''   // e.g., './assets/audio/final-emotional-piano.mp3'
  },
  popSoundSources: ['./pop.mp3', './assets/pop.mp3']
};

/**
 * Surprise video played after the birthday candles are extinguished.
 * Searches paths in order (supports root ./song.mp4 and ./assets/song.mp4).
 */
export const SURPRISE_VIDEO_CONFIG = {
  sources: ['./song.mp4', './assets/song.mp4']
};

/**
 * Python-generated ASCII rose bouquet assets (exported from flowers.py).
 */
export const BOUQUET_CONFIG = {
  framesUrl: './assets/bouquet-frames.bin.gz',
  stillUrl: './assets/bouquet-still.png'
};

/**
 * Three interactive gifts displayed on the dinner table.
 * - id: Unique identifier ('gift-1', 'gift-2', 'gift-3')
 * - label: Text shown on the gift box button before opening
 * - title: Headline revealed inside the gift card
 * - message: Personalised message shown when the box opens
 * - image: Optional relative image path (e.g., './assets/gift1.jpg').
 *          Images are lazy-loaded only when the gift is opened.
 * - imageAlt: Accessible description if an image is provided
 * - theme: Visual wrapping style ('ivory' | 'pink' | 'butter')
 */
export const GIFTS_CONFIG = [
  {
    id: 'gift-1',
    label: 'Gift 1',
    title: 'Nineteen Roses for Twenty',
    message: 'A bouquet of nineteen roses crafted just for you — blooming softly as you step into twenty. Happy Birthday Madam Jii.',
    image: '',
    imageAlt: '',
    theme: 'ivory',
    specialScene: 'bouquet'
  },
  {
    id: 'gift-2',
    label: 'Gift 2',
    title: 'SURPRISE 2',
    message: 'Placeholder for Gift 2 — replace this message in js/gifts.config.js with your personal surprise.',
    image: '',
    imageAlt: '',
    theme: 'pink'
  },
  {
    id: 'gift-3',
    label: 'Gift 3',
    title: 'SURPRISE 3',
    message: 'Placeholder for Gift 3 — replace this message in js/gifts.config.js with your personal surprise.',
    image: '',
    imageAlt: '',
    theme: 'butter'
  }
];
