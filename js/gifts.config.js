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
 * Photographs displayed on the moving memory line above the dinner table.
 * Edit each photo's `caption` and `message` directly below.
 */
export const TABLE_PHOTOS_CONFIG = [
  {
    src: './assets/table-photos/photo-01.jpg',
    alt: 'Memory 01',
    caption: 'Memory 01',
    message: 'Memory 01 — edit this message in js/gifts.config.js to share the story behind this photo.',
    tiltDeg: -3.2
  },
  {
    src: './assets/table-photos/photo-02.jpg',
    alt: 'Memory 02',
    caption: 'Memory 02',
    message: 'Memory 02 — edit this message in js/gifts.config.js to share the story behind this photo.',
    tiltDeg: 2.6
  },
  {
    src: './assets/table-photos/photo-03.jpg',
    alt: 'Memory 03',
    caption: 'Memory 03',
    message: 'Memory 03 — edit this message in js/gifts.config.js to share the story behind this photo.',
    tiltDeg: -2.1
  },
  {
    src: './assets/table-photos/photo-04.jpg',
    alt: 'Memory 04',
    caption: 'Memory 04',
    message: 'Memory 04 — edit this message in js/gifts.config.js to share the story behind this photo.',
    tiltDeg: 3.4
  },
  {
    src: './assets/table-photos/photo-05.jpg',
    alt: 'Memory 05',
    caption: 'Memory 05',
    message: 'Memory 05 — edit this message in js/gifts.config.js to share the story behind this photo.',
    tiltDeg: -2.8
  },
  {
    src: './assets/table-photos/photo-06.jpg',
    alt: 'Memory 06',
    caption: 'Memory 06',
    message: 'Memory 06 — edit this message in js/gifts.config.js to share the story behind this photo.',
    tiltDeg: 1.9
  },
  {
    src: './assets/table-photos/photo-07.jpg',
    alt: 'Memory 07',
    caption: 'Memory 07',
    message: 'Memory 07 — edit this message in js/gifts.config.js to share the story behind this photo.',
    tiltDeg: -2.5
  },
  {
    src: './assets/table-photos/photo-08.jpg',
    alt: 'Memory 08',
    caption: 'Memory 08',
    message: 'Memory 08 — edit this message in js/gifts.config.js to share the story behind this photo.',
    tiltDeg: 3.1
  },
  {
    src: './assets/table-photos/photo-09.jpg',
    alt: 'Memory 09',
    caption: 'Memory 09',
    message: 'Memory 09 — edit this message in js/gifts.config.js to share the story behind this photo.',
    tiltDeg: -1.8
  },
  {
    src: './assets/table-photos/photo-10.jpg',
    alt: 'Memory 10',
    caption: 'Memory 10',
    message: 'Memory 10 — edit this message in js/gifts.config.js to share the story behind this photo.',
    tiltDeg: 2.9
  },
  {
    src: './assets/table-photos/photo-11.jpg',
    alt: 'Memory 11',
    caption: 'Memory 11',
    message: 'Memory 11 — edit this message in js/gifts.config.js to share the story behind this photo.',
    tiltDeg: -3.4
  },
  {
    src: './assets/table-photos/photo-12.jpg',
    alt: 'Memory 12',
    caption: 'Memory 12',
    message: 'Memory 12 — edit this message in js/gifts.config.js to share the story behind this photo.',
    tiltDeg: 2.2
  },
  {
    src: './assets/table-photos/photo-13.jpg',
    alt: 'Memory 13',
    caption: 'Memory 13',
    message: 'Memory 13 — edit this message in js/gifts.config.js to share the story behind this photo.',
    tiltDeg: -2.6
  },
  {
    src: './assets/table-photos/photo-14.jpg',
    alt: 'Memory 14',
    caption: 'Memory 14',
    message: 'Memory 14 — edit this message in js/gifts.config.js to share the story behind this photo.',
    tiltDeg: 3.0
  },
  {
    src: './assets/table-photos/photo-15.jpg',
    alt: 'Memory 15',
    caption: 'Memory 15',
    message: 'Memory 15 — edit this message in js/gifts.config.js to share the story behind this photo.',
    tiltDeg: -1.9
  },
  {
    src: './assets/table-photos/photo-16.jpg',
    alt: 'Memory 16',
    caption: 'Memory 16',
    message: 'Memory 16 — edit this message in js/gifts.config.js to share the story behind this photo.',
    tiltDeg: 2.7
  },
  {
    src: './assets/table-photos/photo-17.jpg',
    alt: 'Memory 17',
    caption: 'Memory 17',
    message: 'Memory 17 — edit this message in js/gifts.config.js to share the story behind this photo.',
    tiltDeg: -3.1
  },
  {
    src: './assets/table-photos/photo-18.jpg',
    alt: 'Memory 18',
    caption: 'Memory 18',
    message: 'Memory 18 — edit this message in js/gifts.config.js to share the story behind this photo.',
    tiltDeg: 2.4
  }
];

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
