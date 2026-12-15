# Happy 20th Birthday — Interactive Experience

An intimate, single-page interactive birthday experience built with semantic HTML5, modular CSS3, ES Modules, GSAP + ScrollTrigger, and the Web Audio API.

## Experience Flow

1. **Scene 1 — Age Transition (`19 → 20`)**: Opens on a pure black screen (`#000000`) with `19` centred. Scrolling down reveals a dedicated full-screen `20` page featuring *"Happy Birthday Madam Jii"* and a celebratory particle burst.
2. **Interactive Birthday Wish Letter**: Displays the preparation intro, an interactive ivory stationery letter with an in-memory multiline wish textarea, a 3D folding/heart-seal envelope animation, and the promise message before handing off to the cake.
3. **Scene 2 — Three-Layer Cake & Candles**: Reveals a spotlighted three-layer cake with strawberries and five candles that light sequentially, followed by the prompts *"Make a wish and blow out the candles."* and *"Come on, blow harder!"*. Web Audio microphone blowing detection fills the breath meter and extinguishes the flames with rising smoke wisps once sustained breath reaches 100%.
4. **Scene 3 & 4 — Dinner Table & Three Interactive Gifts**: Transitions to a candlelit dinner table with a matching slice of the birthday cake on a porcelain plate and three independently clickable gift boxes. Each gift unties its ribbon, lifts its lid, and keeps its reveal open until closed by the visitor.

## Colour Palette

All visuals adhere strictly to the four-colour identity (with `#000000` for the opening scene):

- `#FFFBF1` — Warm ivory
- `#FFF2D0` — Pale butter
- `#FFB2B2` — Soft pink
- `#E36A6A` — Coral red

## Project Structure

```text
├── index.html              # Semantic scene markup
├── README.md               # Setup, customisation, and deployment guide
├── css/
│   ├── tokens.css          # Palette, typography, and z-index tokens
│   ├── base.css            # Base reset, accessibility, and reduced motion rules
│   └── scenes.css          # Scene layouts, 3D gift boxes, and responsive breakpoints
└── js/
    ├── gifts.config.js     # Personalisation, audio overrides, and gift configuration
    ├── audioEngine.js      # Scene-synced Web Audio music & sound effects engine
    ├── cakeArtwork.js      # Three-layer cake SVG, matching slice SVG, smoke canvas
    ├── micDetector.js      # Web Audio API sustained blow detection & cleanup
    ├── scrollScene.js      # Scene 1 GSAP ScrollTrigger orchestration (+ native fallback)
    ├── wishLetterScene.js  # Wish intro, interactive stationery letter, 3D fold, promise
    ├── candleScene.js      # Scene 2 cake reveal, prompts, and breath extinguish
    ├── tableGiftsScene.js  # Scene 3 & 4 dinner table parallax & independent gift logic
    └── main.js             # Experience state coordinator
```

## Running Locally

Because the site uses ES Modules (`<script type="module">`) and the Web Audio `getUserMedia()` API, serve the folder over `http://localhost` rather than opening `index.html` directly via `file://`:

```bash
python3 -m http.server 8000
```

Then open:

```text
http://localhost:8000
```

> **Secure Context Requirement (`HTTPS` / `localhost`):** Browsers restrict `navigator.mediaDevices.getUserMedia()` to secure contexts (`https://` or `http://localhost`). If the browser suspends audio until a click gesture or permission is declined, an *"Enable Microphone"* / *"Retry Microphone"* button prompts for microphone access so candles are only extinguished by real breath.

## Customising Gifts & Personalisation

Edit [`js/gifts.config.js`](js/gifts.config.js) without modifying any scene or animation code:

- `PERSONALISATION.recipientName` — Girlfriend's name (updates the dinner table heading).
- `PERSONALISATION.birthdayDate` — Optional date shown above the table heading.
- `PERSONALISATION.finalNote` — Closing birthday letter displayed beneath the table.
- `AUDIO_CONFIG.tracks` — Optional custom MP3/audio file paths per cue (`ambientSuspense`, `romantic`, `finalEmotional`). Leave empty to use the built-in Web Audio felt-piano, romantic instrumental, acoustic score, and SFX.
- `GIFTS_CONFIG` — Array of the 3 gifts (`id`, `label`, `title`, `message`, optional `image` path, `imageAlt`, and wrapping `theme`). Gift images are lazy-loaded only when a box is opened.

## Tuning Microphone Blow Detection

Threshold parameters are documented and configurable in `BLOW_DETECTION_CONFIG` inside [`js/micDetector.js`](js/micDetector.js):

- `minRmsThreshold`: Minimum absolute RMS amplitude.
- `baselineDelta`: Required energy above the calibrated room noise floor.
- `sustainedDurationMs`: Duration (ms) energy must stay elevated for the breath bar to reach 100% and extinguish the candles, helping filter short claps or brief taps.

*Note: Audio energy detection cannot perfectly distinguish blowing from every other loud ambient sound; microphone tracks are stopped immediately after the interaction.*

## Deploying to Static Hosting

Upload the entire directory as-is (no build step required) to any HTTPS static host:

- **GitHub Pages**: Push to a repository and enable Pages on the root directory.
- **Netlify / Vercel / Cloudflare Pages**: Drag-and-drop or connect the repository with no build command and publish directory `.`.
