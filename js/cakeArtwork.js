/**
 * ============================================================================
 * CAKE ARTWORK & SMOKE PARTICLE EFFECTS
 * ----------------------------------------------------------------------------
 * Crafts the three-layer birthday cake SVG (with candles & dynamic lighting),
 * the matching cake slice SVG for the dinner table, and the HTML5 Canvas
 * smoke wisp animation when candles are extinguished.
 * ============================================================================
 */

/**
 * Exact wick positions inside the 460x440 cake viewBox so smoke particles
 * rise directly from each candle wick.
 */
export const CANDLE_WICK_POSITIONS = [
  { x: 174, y: 112 },
  { x: 201, y: 103 },
  { x: 230, y: 98 },
  { x: 259, y: 103 },
  { x: 286, y: 112 }
];

/**
 * Returns the layered SVG markup for the three-layer birthday cake,
 * porcelain stand, strawberry toppings, and five initially unlit candles.
 */
export function buildCakeSVG() {
  return `
    <svg viewBox="0 0 460 440" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Three-layer birthday cake with strawberries and candles">
      <defs>
        <!-- Porcelain Cake Stand Gradients -->
        <linearGradient id="standPlateGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#DDD2BA"/>
          <stop offset="30%" stop-color="#FFFBF1"/>
          <stop offset="70%" stop-color="#FFF2D0"/>
          <stop offset="100%" stop-color="#D4C7AD"/>
        </linearGradient>
        <linearGradient id="standStemGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#C9BCA3"/>
          <stop offset="40%" stop-color="#FFFBF1"/>
          <stop offset="72%" stop-color="#FFF2D0"/>
          <stop offset="100%" stop-color="#B9AC93"/>
        </linearGradient>

        <!-- Cake Tier Frosting Gradients (4-colour palette) -->
        <linearGradient id="tierBottomGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#E7DBC1"/>
          <stop offset="28%" stop-color="#FFFBF1"/>
          <stop offset="68%" stop-color="#FFF2D0"/>
          <stop offset="100%" stop-color="#DECFA9"/>
        </linearGradient>
        <linearGradient id="tierMiddleGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#E8D7B0"/>
          <stop offset="32%" stop-color="#FFF2D0"/>
          <stop offset="70%" stop-color="#FFFBF1"/>
          <stop offset="100%" stop-color="#DFC89D"/>
        </linearGradient>
        <linearGradient id="tierTopGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#EADEC4"/>
          <stop offset="34%" stop-color="#FFFBF1"/>
          <stop offset="74%" stop-color="#FFF2D0"/>
          <stop offset="100%" stop-color="#DFD0B1"/>
        </linearGradient>

        <!-- Soft Pink Frosting & Drip Gradients -->
        <linearGradient id="pinkDripGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#FFB2B2"/>
          <stop offset="100%" stop-color="#E36A6A"/>
        </linearGradient>
        <linearGradient id="softPinkFrosting" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#EEA0A0"/>
          <stop offset="45%" stop-color="#FFB2B2"/>
          <stop offset="100%" stop-color="#E89A9A"/>
        </linearGradient>

        <!-- Strawberry Gradient -->
        <radialGradient id="berryGrad" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#FFB2B2"/>
          <stop offset="38%" stop-color="#E36A6A"/>
          <stop offset="100%" stop-color="#A83C3C"/>
        </radialGradient>

        <!-- Candle Body Gradients -->
        <linearGradient id="candleIvory" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#E6D9BE"/>
          <stop offset="45%" stop-color="#FFFBF1"/>
          <stop offset="100%" stop-color="#DCCBA8"/>
        </linearGradient>
        <linearGradient id="candlePink" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#E89A9A"/>
          <stop offset="45%" stop-color="#FFB2B2"/>
          <stop offset="100%" stop-color="#D98282"/>
        </linearGradient>

        <!-- Dynamic Candlelight Glow Pool -->
        <radialGradient id="candleGlowHalo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#FFFBF1" stop-opacity="0.95"/>
          <stop offset="32%" stop-color="#FFF2D0" stop-opacity="0.55"/>
          <stop offset="68%" stop-color="#E36A6A" stop-opacity="0.20"/>
          <stop offset="100%" stop-color="#E36A6A" stop-opacity="0"/>
        </radialGradient>

        <radialGradient id="cakeCrownWarmth" cx="50%" cy="22%" r="55%">
          <stop offset="0%" stop-color="#FFF2D0" stop-opacity="0.48"/>
          <stop offset="55%" stop-color="#FFB2B2" stop-opacity="0.16"/>
          <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
        </radialGradient>

        <filter id="softGlowFilter" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="4.5" result="blur"/>
          <feMerge>
            <feMergeNode in="blur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
      </defs>

      <!-- Grounded cast shadow -->
      <ellipse cx="230" cy="408" rx="140" ry="18" fill="rgba(0,0,0,0.75)"/>

      <!-- Porcelain Cake Stand -->
      <g id="cake-stand">
        <ellipse cx="230" cy="398" rx="74" ry="12" fill="url(#standStemGrad)"/>
        <path d="M204 352 C208 370 198 386 178 394 L282 394 C262 386 252 370 256 352 Z" fill="url(#standStemGrad)"/>
        <ellipse cx="230" cy="350" rx="158" ry="22" fill="url(#standPlateGrad)"/>
        <ellipse cx="230" cy="347" rx="154" ry="18" fill="#FFFBF1" opacity="0.65"/>
        <ellipse cx="230" cy="346" rx="136" ry="13" fill="rgba(222,207,169,0.45)"/>
      </g>

      <!-- LAYER 1: Bottom Tier -->
      <g id="cake-tier-1">
        <path d="M104 282 L104 338 C104 351 160 361 230 361 C300 361 356 351 356 338 L356 282 Z" fill="url(#tierBottomGrad)"/>
        <ellipse cx="230" cy="282" rx="126" ry="18" fill="#FFFBF1"/>
        <!-- Soft pink drip edge -->
        <path d="M104 284 C118 296 122 312 132 312 C142 312 142 296 156 298 C168 300 172 318 184 318 C196 318 196 300 212 301 C224 302 230 322 242 322 C254 322 258 302 274 301 C288 300 292 316 304 316 C316 316 318 298 334 296 C344 294 348 306 356 298 L356 282 C356 293 300 301 230 301 C160 301 104 293 104 282 Z" fill="url(#pinkDripGrad)" opacity="0.88"/>
        <!-- Piped buttercream pearl border at base -->
        <g fill="#FFB2B2" opacity="0.92">
          <circle cx="114" cy="342" r="6"/><circle cx="130" cy="347" r="6"/><circle cx="147" cy="351" r="6"/>
          <circle cx="165" cy="354" r="6"/><circle cx="184" cy="356" r="6"/><circle cx="203" cy="358" r="6"/>
          <circle cx="222" cy="358" r="6"/><circle cx="241" cy="358" r="6"/><circle cx="260" cy="357" r="6"/>
          <circle cx="279" cy="355" r="6"/><circle cx="298" cy="352" r="6"/><circle cx="316" cy="349" r="6"/>
          <circle cx="333" cy="345" r="6"/><circle cx="347" cy="340" r="5.5"/>
        </g>
      </g>

      <!-- LAYER 2: Middle Tier -->
      <g id="cake-tier-2">
        <path d="M132 222 L132 276 C132 287 176 295 230 295 C284 295 328 287 328 276 L328 222 Z" fill="url(#tierMiddleGrad)"/>
        <ellipse cx="230" cy="222" rx="98" ry="15" fill="#FFF2D0"/>
        <!-- Ivory frosting drip -->
        <path d="M132 224 C144 236 146 250 156 250 C166 250 168 234 182 236 C194 238 198 256 210 256 C222 256 226 238 242 239 C254 240 258 254 270 254 C282 254 286 236 300 235 C312 234 316 246 328 238 L328 222 C328 231 284 238 230 238 C176 238 132 231 132 222 Z" fill="#FFFBF1" opacity="0.92"/>
        <!-- Seam pearl beads -->
        <g fill="#FFFBF1">
          <circle cx="142" cy="280" r="5"/><circle cx="157" cy="284" r="5"/><circle cx="174" cy="287" r="5"/>
          <circle cx="192" cy="290" r="5"/><circle cx="211" cy="291" r="5"/><circle cx="230" cy="292" r="5"/>
          <circle cx="249" cy="291" r="5"/><circle cx="268" cy="290" r="5"/><circle cx="286" cy="287" r="5"/>
          <circle cx="303" cy="284" r="5"/><circle cx="318" cy="280" r="5"/>
        </g>
      </g>

      <!-- LAYER 3: Top Tier -->
      <g id="cake-tier-3">
        <path d="M158 164 L158 216 C158 225 190 232 230 232 C270 232 302 225 302 216 L302 164 Z" fill="url(#tierTopGrad)"/>
        <ellipse cx="230" cy="164" rx="72" ry="12" fill="#FFFBF1"/>
        <!-- Strawberry glaze crown & drips -->
        <ellipse cx="230" cy="164" rx="68" ry="10.5" fill="url(#softPinkFrosting)"/>
        <path d="M158 166 C166 176 169 191 177 191 C185 191 188 175 198 177 C208 179 212 197 221 197 C230 197 234 179 246 180 C256 181 260 194 269 194 C278 194 281 177 291 176 C297 175 299 184 302 180 L302 164 C302 171 270 176 230 176 C190 176 158 171 158 164 Z" fill="url(#pinkDripGrad)" opacity="0.9"/>
        <!-- Glossy specular highlight on top glaze -->
        <ellipse cx="206" cy="161" rx="22" ry="3" fill="#FFFBF1" opacity="0.45"/>
        <!-- Soft pink piped seam -->
        <g fill="#FFB2B2">
          <circle cx="166" cy="220" r="4.5"/><circle cx="180" cy="223" r="4.5"/><circle cx="196" cy="226" r="4.5"/>
          <circle cx="213" cy="228" r="4.5"/><circle cx="230" cy="228.5" r="4.5"/><circle cx="247" cy="228" r="4.5"/>
          <circle cx="264" cy="226" r="4.5"/><circle cx="280" cy="223" r="4.5"/><circle cx="294" cy="220" r="4.5"/>
        </g>
      </g>

      <!-- Sculpted Strawberry Toppings -->
      <g id="cake-strawberries">
        <!-- Berry 1 (left front) -->
        <g transform="translate(178, 157)">
          <path d="M0 -11 C7 -11 10 -4 8 3 C6 9 2 12 0 12 C-2 12 -6 9 -8 3 C-10 -4 -7 -11 0 -11 Z" fill="url(#berryGrad)"/>
          <ellipse cx="-2.5" cy="-4" rx="2" ry="4" fill="#FFB2B2" opacity="0.55" transform="rotate(-14 -2.5 -4)"/>
          <g fill="#FFF2D0" opacity="0.85">
            <circle cx="-3" cy="1" r="0.8"/><circle cx="2" cy="-2" r="0.8"/><circle cx="3" cy="4" r="0.8"/><circle cx="-1" cy="6" r="0.8"/>
          </g>
          <path d="M-5 -10 Q0 -7 5 -10 Q2 -13 0 -11 Q-2 -13 -5 -10 Z" fill="#FFF2D0" opacity="0.75"/>
        </g>

        <!-- Berry 2 (center-left) -->
        <g transform="translate(205, 162)">
          <path d="M0 -10 C6.5 -10 9 -3 7 3 C5 8.5 2 11 0 11 C-2 11 -5 8.5 -7 3 C-9 -3 -6.5 -10 0 -10 Z" fill="url(#berryGrad)"/>
          <ellipse cx="-2" cy="-3.5" rx="1.8" ry="3.5" fill="#FFB2B2" opacity="0.55" transform="rotate(-12 -2 -3.5)"/>
          <g fill="#FFF2D0" opacity="0.85">
            <circle cx="-2.5" cy="2" r="0.75"/><circle cx="2" cy="-1" r="0.75"/><circle cx="2.5" cy="5" r="0.75"/>
          </g>
          <path d="M-4.5 -9 Q0 -6.5 4.5 -9 Q2 -12 0 -10 Q-2 -12 -4.5 -9 Z" fill="#FFF2D0" opacity="0.75"/>
        </g>

        <!-- Berry 3 (center front crown) -->
        <g transform="translate(230, 165)">
          <path d="M0 -12 C8 -12 11 -4 8.5 3.5 C6 10 2.5 13 0 13 C-2.5 13 -6 10 -8.5 3.5 C-11 -4 -8 -12 0 -12 Z" fill="url(#berryGrad)"/>
          <ellipse cx="-2.8" cy="-4.5" rx="2.2" ry="4.4" fill="#FFB2B2" opacity="0.6" transform="rotate(-14 -2.8 -4.5)"/>
          <g fill="#FFF2D0" opacity="0.9">
            <circle cx="-3.5" cy="1" r="0.85"/><circle cx="2.5" cy="-2" r="0.85"/><circle cx="3.2" cy="4.5" r="0.85"/><circle cx="-0.8" cy="7.5" r="0.85"/>
          </g>
          <path d="M-5.5 -11 Q0 -7.5 5.5 -11 Q2.5 -14 0 -12 Q-2.5 -14 -5.5 -11 Z" fill="#FFF2D0" opacity="0.8"/>
        </g>

        <!-- Berry 4 (center-right) -->
        <g transform="translate(256, 162)">
          <path d="M0 -10 C6.5 -10 9 -3 7 3 C5 8.5 2 11 0 11 C-2 11 -5 8.5 -7 3 C-9 -3 -6.5 -10 0 -10 Z" fill="url(#berryGrad)"/>
          <ellipse cx="-2" cy="-3.5" rx="1.8" ry="3.5" fill="#FFB2B2" opacity="0.55" transform="rotate(-12 -2 -3.5)"/>
          <g fill="#FFF2D0" opacity="0.85">
            <circle cx="-2.5" cy="2" r="0.75"/><circle cx="2" cy="-1" r="0.75"/><circle cx="2.5" cy="5" r="0.75"/>
          </g>
          <path d="M-4.5 -9 Q0 -6.5 4.5 -9 Q2 -12 0 -10 Q-2 -12 -4.5 -9 Z" fill="#FFF2D0" opacity="0.75"/>
        </g>

        <!-- Berry 5 (right front) -->
        <g transform="translate(282, 157)">
          <path d="M0 -11 C7 -11 10 -4 8 3 C6 9 2 12 0 12 C-2 12 -6 9 -8 3 C-10 -4 -7 -11 0 -11 Z" fill="url(#berryGrad)"/>
          <ellipse cx="-2.5" cy="-4" rx="2" ry="4" fill="#FFB2B2" opacity="0.55" transform="rotate(-14 -2.5 -4)"/>
          <g fill="#FFF2D0" opacity="0.85">
            <circle cx="-3" cy="1" r="0.8"/><circle cx="2" cy="-2" r="0.8"/><circle cx="3" cy="4" r="0.8"/><circle cx="-1" cy="6" r="0.8"/>
          </g>
          <path d="M-5 -10 Q0 -7 5 -10 Q2 -13 0 -11 Q-2 -13 -5 -10 Z" fill="#FFF2D0" opacity="0.75"/>
        </g>
      </g>

      <!-- Warm ambient glow overlay cast by lit candles -->
      <ellipse id="cake-candle-glow" cx="230" cy="142" rx="145" ry="90" fill="url(#cakeCrownWarmth)" opacity="0"/>

      <!-- Five Tapered Birthday Candles -->
      <g id="cake-candles">
        ${CANDLE_WICK_POSITIONS.map((pos, index) => {
          const baseBottom = index === 2 ? 156 : index === 1 || index === 3 ? 158 : 159;
          const candleTop = pos.y + 8;
          const height = baseBottom - candleTop;
          const bodyGrad = index % 2 === 0 ? 'url(#candleIvory)' : 'url(#candlePink)';
          const stripeColor = index % 2 === 0 ? '#FFB2B2' : '#FFFBF1';
          return `
            <g class="candle-unit" data-candle-index="${index}">
              <!-- Candle wax body -->
              <rect x="${pos.x - 4.5}" y="${candleTop}" width="9" height="${height}" rx="2.5" fill="${bodyGrad}"/>
              <!-- Delicate diagonal stripe accent -->
              <path d="M${pos.x - 4.5} ${candleTop + 12} L${pos.x + 4.5} ${candleTop + 7} M${pos.x - 4.5} ${candleTop + 26} L${pos.x + 4.5} ${candleTop + 21}" stroke="${stripeColor}" stroke-width="1.5" opacity="0.7"/>
              <!-- Wick -->
              <line x1="${pos.x}" y1="${candleTop}" x2="${pos.x}" y2="${pos.y}" stroke="#2b1e1a" stroke-width="1.5" stroke-linecap="round"/>
              <!-- Flame + Halo (initially hidden until lit sequentially) -->
              <g class="candle-flame-group" data-flame-index="${index}">
                <circle cx="${pos.x}" cy="${pos.y - 12}" r="22" fill="url(#candleGlowHalo)" opacity="0.75"/>
                <path d="M${pos.x} ${pos.y - 25} C${pos.x + 7} ${pos.y - 15} ${pos.x + 7} ${pos.y - 4} ${pos.x} ${pos.y - 1} C${pos.x - 7} ${pos.y - 4} ${pos.x - 7} ${pos.y - 15} ${pos.x} ${pos.y - 25} Z" fill="#E36A6A" opacity="0.7" filter="url(#softGlowFilter)"/>
                <path d="M${pos.x} ${pos.y - 23} C${pos.x + 5.5} ${pos.y - 14} ${pos.x + 5} ${pos.y - 4} ${pos.x} ${pos.y - 1.5} C${pos.x - 5} ${pos.y - 4} ${pos.x - 5.5} ${pos.y - 14} ${pos.x} ${pos.y - 23} Z" fill="#FFF2D0"/>
                <path d="M${pos.x} ${pos.y - 16} C${pos.x + 2.8} ${pos.y - 10} ${pos.x + 2.5} ${pos.y - 4} ${pos.x} ${pos.y - 2} C${pos.x - 2.5} ${pos.y - 4} ${pos.x - 2.8} ${pos.y - 10} ${pos.x} ${pos.y - 16} Z" fill="#FFFBF1"/>
              </g>
            </g>
          `;
        }).join('')}
      </g>
    </svg>
  `;
}

/**
 * Returns the layered SVG markup for the plated birthday cake slice
 * matching the three-layer strawberry cake's sponge, frosting, and berries.
 */
export function buildCakeSliceSVG() {
  return `
    <svg viewBox="0 0 320 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="A slice of the three-layer strawberry birthday cake on an ivory ceramic dessert plate">
      <defs>
        <radialGradient id="plateGrad" cx="46%" cy="40%" r="58%">
          <stop offset="0%" stop-color="#FFFBF1"/>
          <stop offset="68%" stop-color="#F5EBD4"/>
          <stop offset="88%" stop-color="#E3D4B7"/>
          <stop offset="100%" stop-color="#C6B392"/>
        </radialGradient>
        <radialGradient id="plateWellGrad" cx="45%" cy="42%" r="60%">
          <stop offset="0%" stop-color="#FFFBF1"/>
          <stop offset="76%" stop-color="#F1E4CB"/>
          <stop offset="100%" stop-color="#DECDAE"/>
        </radialGradient>
        <linearGradient id="spongeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#FFF2D0"/>
          <stop offset="55%" stop-color="#F4DFAD"/>
          <stop offset="100%" stop-color="#DFC48B"/>
        </linearGradient>
        <linearGradient id="sliceFrostingBack" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#FFFBF1"/>
          <stop offset="100%" stop-color="#E8D8BC"/>
        </linearGradient>
        <linearGradient id="dessertForkGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#B9AC98"/>
          <stop offset="40%" stop-color="#FFFBF1"/>
          <stop offset="72%" stop-color="#E8DEC9"/>
          <stop offset="100%" stop-color="#9A8C79"/>
        </linearGradient>
        <radialGradient id="sliceBerryGrad" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#FFB2B2"/>
          <stop offset="40%" stop-color="#E36A6A"/>
          <stop offset="100%" stop-color="#A83C3C"/>
        </radialGradient>
      </defs>

      <!-- Soft contact shadow under ceramic dessert plate -->
      <ellipse cx="160" cy="179" rx="136" ry="32" fill="rgba(22, 12, 8, 0.52)"/>
      <ellipse cx="160" cy="174" rx="126" ry="26" fill="rgba(18, 9, 6, 0.34)"/>

      <!-- Ceramic Dessert Plate with Visible Rim & Gilded Edge -->
      <ellipse cx="160" cy="166" rx="132" ry="31" fill="url(#plateGrad)"/>
      <ellipse cx="160" cy="164.5" rx="128" ry="28.5" fill="none" stroke="#D3B37B" stroke-width="1.5" opacity="0.86"/>
      <ellipse cx="160" cy="165" rx="94" ry="19.5" fill="url(#plateWellGrad)" stroke="rgba(195, 174, 140, 0.45)" stroke-width="1"/>
      <!-- Porcelain rim specular highlight -->
      <path d="M58,154 C84,142 128,137 176,139" stroke="#FFFBF1" stroke-width="2" stroke-linecap="round" opacity="0.72" fill="none"/>

      <!-- Brushed metallic dessert fork beside plate -->
      <g transform="translate(22, 177) rotate(-14)">
        <rect x="2" y="2" width="56" height="3.8" rx="1.9" fill="rgba(22, 12, 8, 0.25)"/>
        <rect x="0" y="0" width="56" height="3.8" rx="1.9" fill="url(#dessertForkGrad)"/>
        <path d="M54 -2.6 L70 -3.6 M54 0.6 L71 0.6 M54 3.8 L70 4.8" stroke="#FFFBF1" stroke-width="1.45" stroke-linecap="round"/>
      </g>

      <!-- Soft slice contact shadow on ceramic plate -->
      <polygon points="94,162 214,144 238,167 114,175" fill="rgba(42,24,18,0.26)"/>

      <!-- Back frosting wall of the 3-layer wedge -->
      <path d="M192 66 L228 84 L228 156 L192 142 Z" fill="url(#sliceFrostingBack)"/>
      <!-- Soft pink glaze drip on back edge -->
      <path d="M192 66 L228 84 L228 102 C220 108 214 96 206 105 C200 112 196 100 192 104 Z" fill="#FFB2B2" opacity="0.92"/>

      <!-- Cut face showing 3 distinct sponge layers + cream filling -->
      <!-- Bottom sponge -->
      <polygon points="96,138 192,118 192,142 96,160" fill="url(#spongeGrad)"/>
      <!-- Filling 1 (Strawberry Cream) -->
      <polygon points="96,133 192,112 192,119 96,139" fill="#FFB2B2"/>
      <!-- Middle sponge -->
      <polygon points="96,115 192,92 192,113 96,134" fill="url(#spongeGrad)"/>
      <!-- Filling 2 (Vanilla Buttercream) -->
      <polygon points="96,109 192,86 192,93 96,116" fill="#FFFBF1"/>
      <!-- Top sponge -->
      <polygon points="96,92 192,68 192,87 96,110" fill="url(#spongeGrad)"/>

      <!-- Top buttercream & soft-pink strawberry glaze surface -->
      <polygon points="96,92 192,68 228,84 122,102" fill="#FFFBF1"/>
      <polygon points="103,91 190,70 220,83 125,99" fill="#FFB2B2" opacity="0.88"/>
      <!-- Subtle gloss highlight across glaze -->
      <path d="M114,91 L182,74" stroke="#FFFBF1" stroke-width="1.8" stroke-linecap="round" opacity="0.6" fill="none"/>
      <!-- Piped buttercream rosette swirl at back corner -->
      <circle cx="204" cy="76" r="7.5" fill="#FFFBF1"/>
      <circle cx="204" cy="73" r="4.8" fill="#FFF2D0"/>
      <circle cx="203" cy="71" r="2" fill="#FFFBF1"/>

      <!-- Matching Strawberry perched on the slice -->
      <g transform="translate(168, 72) rotate(-8)">
        <path d="M0 -13 C9 -13 13 -4 10 4 C7 12 2.5 16 0 16 C-2.5 16 -7 12 -10 4 C-13 -4 -9 -13 0 -13 Z" fill="url(#sliceBerryGrad)"/>
        <ellipse cx="-3" cy="-5" rx="2.4" ry="5" fill="#FFB2B2" opacity="0.65" transform="rotate(-14 -3 -5)"/>
        <ellipse cx="-3.6" cy="-6" rx="1" ry="2.4" fill="#FFFBF1" opacity="0.7" transform="rotate(-14 -3.6 -6)"/>
        <g fill="#FFF2D0" opacity="0.9">
          <circle cx="-4" cy="1" r="0.9"/><circle cx="3" cy="-2" r="0.9"/>
          <circle cx="3.5" cy="5" r="0.9"/><circle cx="-1" cy="8.5" r="0.9"/>
        </g>
        <path d="M-6 -12 Q0 -8 6 -12 Q2.5 -15 0 -13 Q-2.5 -15 -6 -12 Z" fill="#FFF2D0" opacity="0.88"/>
      </g>
    </svg>
  `;
}

/**
 * Lightweight Canvas smoke wisp emitter triggered when candles extinguish.
 */
export class SmokeEmitter {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.particles = [];
    this.rafId = null;
    this.running = false;
  }

  resizeToContainer() {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    this.canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    this.scaleX = this.canvas.width / 460;
    this.scaleY = this.canvas.height / 440;
  }

  /**
   * Emits soft curling smoke wisps from all 5 candle wicks.
   * Resolves after the smoke animation completes (~1.6s).
   */
  emitFromCandles(reducedMotion = false) {
    if (!this.ctx || reducedMotion) {
      return Promise.resolve();
    }

    this.resizeToContainer();
    this.particles = [];

    // Seed several staggered puffs per wick for organic curling trails
    CANDLE_WICK_POSITIONS.forEach((wick, wickIdx) => {
      for (let i = 0; i < 12; i += 1) {
        this.particles.push({
          x: wick.x * this.scaleX,
          y: (wick.y - 4) * this.scaleY,
          vx: (Math.random() - 0.5) * 0.45 * this.scaleX,
          vy: -(0.85 + Math.random() * 0.75) * this.scaleY,
          radius: (3.2 + Math.random() * 4.5) * this.scaleX,
          alpha: 0.42 + Math.random() * 0.22,
          life: 0,
          maxLife: 62 + Math.random() * 38,
          delay: i * 4 + wickIdx * 2,
          waveOffset: Math.random() * Math.PI * 2
        });
      }
    });

    this.running = true;

    return new Promise((resolve) => {
      const start = performance.now();
      const step = (now) => {
        if (!this.running) {
          resolve();
          return;
        }

        const { ctx, canvas } = this;
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        let aliveCount = 0;

        for (const p of this.particles) {
          if (p.delay > 0) {
            p.delay -= 1;
            aliveCount += 1;
            continue;
          }

          if (p.life >= p.maxLife) continue;

          aliveCount += 1;
          p.life += 1;
          const progress = p.life / p.maxLife;

          // Subtle sinusoidal drift as warm smoke rises
          const sway = Math.sin(p.life * 0.12 + p.waveOffset) * 0.35 * this.scaleX;
          p.x += p.vx + sway;
          p.y += p.vy * (1 - progress * 0.32);

          const currentRadius = p.radius * (1 + progress * 2.4);
          const currentAlpha = p.alpha * (1 - progress) * (progress < 0.15 ? progress / 0.15 : 1);

          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, currentRadius);
          grad.addColorStop(0, `rgba(255, 251, 241, ${currentAlpha.toFixed(3)})`);
          grad.addColorStop(0.55, `rgba(255, 242, 208, ${(currentAlpha * 0.45).toFixed(3)})`);
          grad.addColorStop(1, 'rgba(255, 242, 208, 0)');

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, currentRadius, 0, Math.PI * 2);
          ctx.fill();
        }

        if (aliveCount > 0 && now - start < 2400) {
          this.rafId = requestAnimationFrame(step);
        } else {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          this.running = false;
          resolve();
        }
      };

      this.rafId = requestAnimationFrame(step);
    });
  }

  destroy() {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.ctx && this.canvas) {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }
}
