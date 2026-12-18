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

  /** Final birthday letter/message revealed inside the left-side table card */
  finalNoteTitle: 'To my favourite person, ♡',
  finalNote: 'If you\'ve made it this far, then I guess you\'ve unlocked the last little piece of my heart.',
  finalLetterParagraphs: [
    { text: 'To my favourite person, ♡', strong: true, greeting: true },
    { text: 'If you\'ve made it this far, then I guess you\'ve unlocked the last little piece of my heart.' },
    { text: 'First of all, happy 20th birthday, my love. ♡' },
    { text: 'I wish I could put into words just how special you are to me, but somehow, no matter how much I write, words never seem enough.' },
    { text: 'I hope this little surprise made you smile. Every scene, every gift, every tiny detail was put together with one simple thought in mind: you deserve to feel loved, celebrated, and special.' },
    { text: 'I don\'t know what the future has planned for us, but I do know that I want to keep making memories with you. I want more silly conversations, random laughter, unexpected adventures, little arguments that end in smiles, and countless ordinary days that become extraordinary just because you\'re in them.' },
    { text: 'And if there\'s one thing I want you to remember, it\'s this:' },
    { text: 'You never have to be someone else to be loved. You don\'t have to be perfect, you don\'t have to have everything figured out, and you don\'t always have to be happy.' },
    { text: 'I hope you always feel comfortable being completely yourself with me.' },
    { text: 'Thank you for being you. Thank you for existing, for making my world a little brighter, and for giving me so many reasons to smile.' },
    { text: 'As you step into your twenties, I hope life gives you everything your heart quietly wishes for. I hope you achieve the dreams you sometimes doubt yourself about, discover beautiful things, and never forget how incredibly capable and wonderful you are.' },
    { text: 'And selfishly, I hope I get to be there for a lot of it.' },
    { text: 'Here\'s to 20, to you, to us, and to all the beautiful memories we haven\'t made yet.', strong: true },
    { text: 'I love you. More than this little website could ever show.' },
    { text: 'Happy Birthday, once again, my girl. ♡', strong: true },
    { text: 'Always yours.', italic: true }
  ],
  finalHiddenLine: 'And if I had to live this life all over again, I\'d still hope to find you.'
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
 * Scene-restricted environmental audio files:
 * - garden:    ONLY garden.wav
 * - fireworks: ONLY firework.mp3
 */
export const SCENE_AUDIO_CONFIG = {
  garden: './garden.wav',
  fireworks: './firework.mp3'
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
    message: 'My favourite human being, obviously.',
    tiltDeg: -3.2
  },
  {
    src: './assets/table-photos/photo-02.jpg',
    alt: 'Memory 02',
    caption: 'Memory 02',
    message: 'Certified heart-stealer.',
    tiltDeg: 2.6
  },
  {
    src: './assets/table-photos/photo-03.jpg',
    alt: 'Memory 03',
    caption: 'Memory 03',
    message: 'If happiness had a photograph, it\'d look like this.',
    tiltDeg: -2.1
  },
  {
    src: './assets/table-photos/photo-04.jpg',
    alt: 'Memory 04',
    caption: 'Memory 04',
    message: 'One of my favourite little moments.',
    tiltDeg: 3.4
  },
  {
    src: './assets/table-photos/photo-05.jpg',
    alt: 'Memory 05',
    caption: 'Memory 05',
    message: 'A thousand little reasons to smile.',
    tiltDeg: -2.8
  },
  {
    src: './assets/table-photos/photo-06.jpg',
    alt: 'Memory 06',
    caption: 'Memory 06',
    message: 'How can someone be this photogenic?',
    tiltDeg: 1.9
  },
  {
    src: './assets/table-photos/photo-07.jpg',
    alt: 'Memory 07',
    caption: 'Memory 07',
    message: 'HeheheHAHHHHH.',
    tiltDeg: -2.5
  },
  {
    src: './assets/table-photos/photo-08.jpg',
    alt: 'Memory 08',
    caption: 'Memory 08',
    message: 'Bombastic Side Eye! (Mafiiiiiiiiii)',
    tiltDeg: 3.1
  },
  {
    src: './assets/table-photos/photo-09.jpg',
    alt: 'Memory 09',
    caption: 'Memory 09',
    message: 'And that\'s my favourite smile again!',
    tiltDeg: -1.8
  },
  {
    src: './assets/table-photos/photo-10.jpg',
    alt: 'Memory 10',
    caption: 'Memory 10',
    message: 'Two beautiful ladies in a single frame.',
    tiltDeg: 2.9
  },
  {
    src: './assets/table-photos/photo-11.jpg',
    alt: 'Memory 11',
    caption: 'Memory 11',
    message: 'The SUN to my SUNFLOWERS.',
    tiltDeg: -3.4
  },
  {
    src: './assets/table-photos/photo-12.jpg',
    alt: 'Memory 12',
    caption: 'Memory 12',
    message: 'Proof that you\'re effortlessly adorable..',
    tiltDeg: 2.2
  },
  {
    src: './assets/table-photos/photo-13.jpg',
    alt: 'Memory 13',
    caption: 'Memory 13',
    message: 'Still not over this moment..',
    tiltDeg: -2.6
  },
  {
    src: './assets/table-photos/photo-14.jpg',
    alt: 'Memory 14',
    caption: 'Memory 14',
    message: 'One picture, approximately a million memories.',
    tiltDeg: 3.0
  },
  {
    src: './assets/table-photos/photo-15.jpg',
    alt: 'Memory 15',
    caption: 'Memory 15',
    message: 'My heart just skipped a beat.',
    tiltDeg: -1.9
  },
  {
    src: './assets/table-photos/photo-16.jpg',
    alt: 'Memory 16',
    caption: 'Memory 16',
    message: 'The smile I\'ll never stop falling for.',
    tiltDeg: 2.7
  },
  {
    src: './assets/table-photos/photo-17.jpg',
    alt: 'Memory 17',
    caption: 'Memory 17',
    message: 'Baprehhh Madam ziii ko SHY arai.',
    tiltDeg: -3.1
  },
  {
    src: './assets/table-photos/photo-18.jpg',
    alt: 'Memory 18',
    caption: 'Memory 18',
    message: 'Durga Puja ka DON ayooo!!!.',
    tiltDeg: 2.4
  }
];

/**
 * Gift 2 video wishes file location.
 * Place your video file at assets/wishes.mp4.
 */
export const WISHES_VIDEO_CONFIG = {
  sources: ['./assets/wishes.mp4']
};

/**
 * Google Apps Script Web App endpoint for saving the wish written in the wish letter.
 * Paste ONLY your deployed Apps Script Web App URL (https://script.google.com/macros/s/.../exec)
 * into endpointUrl below. Do not put any API keys or private credentials here.
 */
export const REACTION_BACKEND_CONFIG = {
  endpointUrl: 'https://script.google.com/macros/s/AKfycbzD3ANeFHDEmU1luwuV_OsiFAfw7lY4o9Mywt3tdMtR6I4q4_274WtRZtuoAFaGLppRzA/exec'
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
    title: 'People are waiting to tell you something >3',
    message: 'A few special voices gathered just to wish you a happy twentieth birthday.',
    playButtonLabel: 'Play your wishes ♡',
    image: '',
    imageAlt: '',
    theme: 'pink',
    specialScene: 'wishesVideo'
  },
  {
    id: 'gift-3',
    label: 'Gift 3',
    title: 'Her Garden',
    message: 'A meadow grown just for your twentieth birthday — walk through until the fireflies spell your name.',
    sceneUrl: './lucky_garden.html',
    reopenButtonLabel: 'Enter Garden',
    image: '',
    imageAlt: '',
    theme: 'butter',
    specialScene: 'garden'
  }
];
