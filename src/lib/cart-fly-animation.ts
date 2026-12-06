"use client";

/**
 * "Add to cart" animation: a Drug Mart pharmacist in uniform walks in from the
 * right pushing a trolley with a Drug Mart bag in it and stops in the
 * bottom-right corner. The product flies along a smooth curve and drops into
 * the bag, the bag lifts out and flies into the navbar cart icon, and the
 * pharmacist pushes the trolley away.
 *
 * Plain DOM + Web Animations API (no provider, no dependency). Motion paths
 * are sampled into many keyframes so curves and springs stay smooth. The
 * overlay never takes pointer events.
 */

// Bag artwork size (SVG units = px at scale 1).
const BAG_W = 200;
const BAG_H = 232;
const OPENING_Y = 62; // top edge of the front panel
const OPENING_CX = 92; // where the product drops in
const PRODUCT_SIZE = 92;

const GREEN = "#186139";
const GREEN_DARK = "#0F4426";

// ---------- Artwork ----------

// Back of the bag (inside wall + back handle). Drawn behind the product.
export const BAG_BACK_SVG = `
<svg viewBox="0 0 ${BAG_W} ${BAG_H}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <path d="M74 58 C74 0, 142 0, 142 58" fill="none" stroke="${GREEN_DARK}" stroke-width="6.5" stroke-linecap="round"/>
  <path d="M74 58 C74 0, 142 0, 142 58" fill="none" stroke="#2E7D4F" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="2.5 4"/>
  <path d="M16 ${OPENING_Y} L42 50 L184 52 L158 ${OPENING_Y} Z" fill="#C3D6C8"/>
  <path d="M42 50 L184 52 L184 56 L44 54 Z" fill="#B3CAB9"/>
</svg>`;

// Front of the bag: branded panel, side gusset and front handle. Drawn in
// front of the product, so the product drops inside.
export const BAG_FRONT_SVG = `
<svg viewBox="0 0 ${BAG_W} ${BAG_H}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="dmFront" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#FFFFFF"/>
      <stop offset="0.65" stop-color="#FBFCFB"/>
      <stop offset="1" stop-color="#EEF4EF"/>
    </linearGradient>
    <linearGradient id="dmSide" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#DCE7DE"/>
      <stop offset="1" stop-color="#C9DACD"/>
    </linearGradient>
    <linearGradient id="dmBand" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${GREEN}"/>
      <stop offset="1" stop-color="#1F7445"/>
    </linearGradient>
  </defs>

  <!-- side gusset -->
  <path d="M158 ${OPENING_Y} L184 52 L184 212 L158 224 Z" fill="url(#dmSide)"/>
  <path d="M158 ${OPENING_Y} L171 72 L184 52 Z" fill="#B9CFBF"/>
  <path d="M171 72 L171 218" stroke="#BFD2C4" stroke-width="1.2"/>
  <path d="M158 206 L184 196 L184 212 L158 224 Z" fill="${GREEN_DARK}"/>

  <!-- front panel -->
  <path d="M16 ${OPENING_Y} L158 ${OPENING_Y} L158 224 L20 224 Q16 224 16 220 Z" fill="url(#dmFront)"/>
  <rect x="16" y="${OPENING_Y}" width="142" height="14" fill="#F2F7F3"/>
  <path d="M16 76 L158 76" stroke="#E0EAE2" stroke-width="1.2"/>
  <path d="M16 206 L158 206 L158 224 L20 224 Q16 224 16 220 Z" fill="url(#dmBand)"/>
  <rect x="16" y="202" width="142" height="2.2" fill="#8FCB9F"/>
  <path d="M16 ${OPENING_Y} L158 ${OPENING_Y} L158 224 L20 224 Q16 224 16 220 Z" fill="none" stroke="#D6E2D9" stroke-width="1.2"/>

  <!-- logo -->
  <image href="/images/drug-mart-logo.png" x="23" y="102" width="128" height="64" preserveAspectRatio="xMidYMid meet"/>

  <!-- front rope handle -->
  <path d="M54 72 C54 10, 120 10, 120 72" fill="none" stroke="${GREEN}" stroke-width="7" stroke-linecap="round"/>
  <path d="M54 72 C54 10, 120 10, 120 72" fill="none" stroke="#3E9463" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="2.5 4"/>
  <circle cx="54" cy="70" r="4.6" fill="#FFFFFF" stroke="${GREEN_DARK}" stroke-width="2"/>
  <circle cx="120" cy="70" r="4.6" fill="#FFFFFF" stroke="${GREEN_DARK}" stroke-width="2"/>
</svg>`;

const CHECK_SVG = `
<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;

// ---------- Motion helpers ----------

const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInCubic = (t: number) => t * t * t;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Damped spring from 0 to 1 (overshoots slightly, then settles). */
const spring = (t: number, damping = 6.5, freq = 2.4) =>
  1 - Math.exp(-damping * t) * Math.cos(freq * Math.PI * 2 * t);

/** Point on a quadratic Bézier curve. */
function bezier(
  p0: [number, number],
  c: [number, number],
  p1: [number, number],
  t: number
): [number, number] {
  const u = 1 - t;
  return [
    u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0],
    u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1],
  ];
}

/** Samples fn over [0,1] into keyframes, played back linearly. */
function sample(steps: number, fn: (t: number) => Keyframe): Keyframe[] {
  const frames: Keyframe[] = [];
  for (let i = 0; i <= steps; i += 1) frames.push(fn(i / steps));
  return frames;
}

// ---------- DOM helpers ----------

let active: { overlay: HTMLElement; timer: number } | null = null;

export interface AddToCartAnimationOptions {
  /** The product image on screen; the flying copy starts from here. */
  imageEl?: HTMLImageElement | null;
  /** Used for the start position when there is no image (e.g. the button). */
  fallbackEl?: Element | null;
}

function findCartIcon(): DOMRect | null {
  const icons = document.querySelectorAll<HTMLElement>("[data-cart-icon]");
  for (const icon of icons) {
    const r = icon.getBoundingClientRect();
    if (r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight) {
      return r;
    }
  }
  return null;
}

function bounceCartIcon() {
  document.querySelectorAll<HTMLElement>("[data-cart-icon]").forEach((icon) => {
    icon.animate(
      sample(30, (t) => {
        const s = 1 + 0.32 * Math.exp(-5 * t) * Math.sin(t * Math.PI * 5);
        const r = -10 * Math.exp(-5 * t) * Math.sin(t * Math.PI * 4);
        return { transform: `scale(${s}) rotate(${r}deg)` };
      }),
      { duration: 650, easing: "linear" }
    );
  });
}

function el(tag: string, style: Partial<CSSStyleDeclaration>, html = "") {
  const node = document.createElement(tag);
  Object.assign(node.style, style);
  if (html) node.innerHTML = html;
  return node;
}


// ---------- Pharmacist + trolley scene ----------

const SCENE_W = 360;
const SCENE_H = 340;
// Where the bag sits inside the trolley basket (scene units). The logo stays
// above the basket rim so it is readable.
const BAG_IN_SCENE = { x: 69, y: 40, w: 140 };

// Behind the bag: inside of the trolley basket.
const SCENE_BACK_SVG = `
<svg viewBox="0 0 ${SCENE_W} ${SCENE_H}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <path d="M26 160 L234 160 L214 240 L46 240 Z" fill="#F1F5F2" opacity="0.75"/>
  <g stroke="#C3CEC7" stroke-width="1.4"><path d="M31.0 180 L229.0 180"/><path d="M36.0 200 L224.0 200"/><path d="M41.0 220 L219.0 220"/></g>
</svg>`;

// In front of the bag: basket mesh, chassis, caster wheels and the pharmacist.
const SCENE_FRONT_SVG = `
<svg viewBox="0 0 ${SCENE_W} ${SCENE_H}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="dmChrome" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#C9D3CD"/><stop offset="0.5" stop-color="#8D9B93"/><stop offset="1" stop-color="#5F6D66"/>
    </linearGradient>
    <radialGradient id="dmTire" cx="0.4" cy="0.35" r="0.7">
      <stop offset="0" stop-color="#4A4F4C"/><stop offset="1" stop-color="#121413"/>
    </radialGradient>
    <radialGradient id="dmHub" cx="0.35" cy="0.3" r="0.8">
      <stop offset="0" stop-color="#F4F6F5"/><stop offset="1" stop-color="#A9B4AE"/>
    </radialGradient>
    <linearGradient id="dmCoat" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#FFFFFF"/><stop offset="0.6" stop-color="#F6F8F7"/><stop offset="1" stop-color="#DCE4DF"/>
    </linearGradient>
    <linearGradient id="dmSleeve" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#E1E8E3"/>
    </linearGradient>
    <radialGradient id="dmSkin" cx="0.4" cy="0.4" r="0.75">
      <stop offset="0" stop-color="#E8B996"/><stop offset="1" stop-color="#C98F6B"/>
    </radialGradient>
    <linearGradient id="dmHair" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#3B2A21"/><stop offset="1" stop-color="#1A120D"/>
    </linearGradient>
    <linearGradient id="dmScrub" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#1F7445"/><stop offset="1" stop-color="#145232"/>
    </linearGradient>
    <linearGradient id="dmTrouser" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#34433B"/><stop offset="1" stop-color="#202B25"/>
    </linearGradient>
  </defs>

  <ellipse cx="185" cy="324" rx="160" ry="7" fill="rgba(15,40,25,0.18)"/>

  <!-- ===== trolley ===== -->
  <g stroke="url(#dmChrome)" stroke-width="1.8" opacity="0.9"><path d="M30.0 160 L46.0 240"/><path d="M46.0 160 L60.0 240"/><path d="M62.0 160 L74.0 240"/><path d="M78.0 160 L88.0 240"/><path d="M94.0 160 L102.0 240"/><path d="M110.0 160 L116.0 240"/><path d="M126.0 160 L130.0 240"/><path d="M142.0 160 L144.0 240"/><path d="M158.0 160 L158.0 240"/><path d="M174.0 160 L172.0 240"/><path d="M190.0 160 L186.0 240"/><path d="M206.0 160 L200.0 240"/><path d="M222.0 160 L214.0 240"/><path d="M31.0 180 L229.0 180"/><path d="M36.0 200 L224.0 200"/><path d="M41.0 220 L219.0 220"/></g>
  <path d="M26 160 L46 240 L214 240 L234 160" fill="none" stroke="#66746C" stroke-width="3.5" stroke-linejoin="round"/>
  <path d="M22 160 L238 160" stroke="${GREEN}" stroke-width="7" stroke-linecap="round"/>
  <path d="M24 157.6 L236 157.6" stroke="#3E9463" stroke-width="1.4" stroke-linecap="round"/>
  <rect x="92" y="222" width="76" height="15" rx="3.5" fill="${GREEN}"/>
  <text x="130" y="232.8" text-anchor="middle" font-family="Manrope, system-ui, sans-serif" font-size="8.5" font-weight="800" letter-spacing="1.3" fill="#FFFFFF">DRUG MART</text>

  <!-- handle -->
  <path d="M234 160 L252 146" stroke="url(#dmChrome)" stroke-width="5" stroke-linecap="round"/>
  <rect x="244" y="140" width="28" height="12" rx="6" fill="${GREEN_DARK}"/>
  <rect x="247" y="141.5" width="22" height="3" rx="1.5" fill="#2E7D4F"/>

  <!-- chassis + lower tray -->
  <g stroke="url(#dmChrome)" stroke-width="5" stroke-linecap="round" fill="none">
    <path d="M52 240 L62 290"/><path d="M208 240 L198 290"/><path d="M54 290 L206 290"/>
  </g>
  <path d="M62 272 L198 272" stroke="#8D9B93" stroke-width="3" stroke-linecap="round"/>
  <g stroke="#A7B3AC" stroke-width="1.4"><path d="M80 272 L84 290"/><path d="M110 272 L112 290"/><path d="M140 272 L140 290"/><path d="M170 272 L168 290"/></g>
  
  <g>
    <rect x="58" y="289" width="16" height="5" rx="1.5" fill="#56635C"/>
    <circle cx="66" cy="309" r="13.5" fill="url(#dmTire)"/>
    <path d="M57 299 A13 13 0 0 1 75 299" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="2"/>
    <g data-wheel style="transform-box:fill-box;transform-origin:50% 50%">
      <circle cx="66" cy="309" r="7" fill="url(#dmHub)" stroke="#8C9892" stroke-width="1"/>
      <circle cx="66" cy="304" r="1.3" fill="#7A8680"/><circle cx="70.8" cy="307.5" r="1.3" fill="#7A8680"/>
      <circle cx="69" cy="313" r="1.3" fill="#7A8680"/><circle cx="63" cy="313" r="1.3" fill="#7A8680"/>
      <circle cx="61.2" cy="307.5" r="1.3" fill="#7A8680"/>
    </g>
    <circle cx="66" cy="309" r="2" fill="#3B4540"/>
    <path d="M59 293 L59 309 M73 293 L73 309" stroke="#6B7871" stroke-width="3" stroke-linecap="round"/>
  </g>
  <g>
    <rect x="186" y="289" width="16" height="5" rx="1.5" fill="#56635C"/>
    <circle cx="194" cy="309" r="13.5" fill="url(#dmTire)"/>
    <path d="M185 299 A13 13 0 0 1 203 299" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="2"/>
    <g data-wheel style="transform-box:fill-box;transform-origin:50% 50%">
      <circle cx="194" cy="309" r="7" fill="url(#dmHub)" stroke="#8C9892" stroke-width="1"/>
      <circle cx="194" cy="304" r="1.3" fill="#7A8680"/><circle cx="198.8" cy="307.5" r="1.3" fill="#7A8680"/>
      <circle cx="197" cy="313" r="1.3" fill="#7A8680"/><circle cx="191" cy="313" r="1.3" fill="#7A8680"/>
      <circle cx="189.2" cy="307.5" r="1.3" fill="#7A8680"/>
    </g>
    <circle cx="194" cy="309" r="2" fill="#3B4540"/>
    <path d="M187 293 L187 309 M201 293 L201 309" stroke="#6B7871" stroke-width="3" stroke-linecap="round"/>
  </g>

  <!-- ===== pharmacist (lab coat over green scrubs) ===== -->
  <g data-person>
    <!-- legs -->
    <g data-leg style="transform-box:fill-box;transform-origin:50% 0%">
      <path d="M286 222 L301 222 L299 311 L288 311 Z" fill="url(#dmTrouser)"/>
      <path d="M299 310 L287 310 Q275 312 274 318 Q274 322 280 322 L300 322 Z" fill="#161616"/>
      <path d="M275 321 L300 321" stroke="#3A3A3A" stroke-width="1.2"/>
    </g>
    <g data-leg style="transform-box:fill-box;transform-origin:50% 0%">
      <path d="M302 222 L318 222 L315 311 L303 311 Z" fill="url(#dmTrouser)"/>
      <path d="M315 310 L302 310 Q290 312 289 318 Q289 322 295 322 L316 322 Z" fill="#1B1B1B"/>
      <path d="M290 321 L316 321" stroke="#3A3A3A" stroke-width="1.2"/>
    </g>

    <!-- far arm (behind body) -->
    <path d="M284 99 Q273 112 271 128 L257 145 L264 152 L279 135 Q286 119 291 105 Z" fill="#E6ECE8" stroke="#CDD8D0" stroke-width="1"/>
    <ellipse cx="258" cy="148" rx="6" ry="5" fill="#C98F6B"/>

    <!-- coat -->
    <path d="M282 94 Q301 86 320 94 Q326 98 327 112 L331 229 Q302 237 273 229 L276 112 Q277 98 282 94 Z" fill="url(#dmCoat)" stroke="#C9D5CD" stroke-width="1.4"/>
    <path d="M293 90 L301 113 L309 90 Z" fill="url(#dmScrub)"/>
    <path d="M293 90 L287 97 L297 124 L301 113 Z" fill="#F7FAF8" stroke="#D0DBD3" stroke-width="1"/>
    <path d="M309 90 L315 97 L305 124 L301 113 Z" fill="#EEF3F0" stroke="#D0DBD3" stroke-width="1"/>
    <path d="M301 113 L299 232" stroke="#D2DCD5" stroke-width="1.3"/>
    <path d="M284 150 Q287 190 282 227" fill="none" stroke="#E3EAE5" stroke-width="1.4"/>
    <path d="M320 140 Q322 190 325 228" fill="none" stroke="#D6DFD9" stroke-width="1.4"/>
    <circle cx="302" cy="148" r="1.6" fill="#C2CFC6"/><circle cx="301.5" cy="172" r="1.6" fill="#C2CFC6"/><circle cx="301" cy="196" r="1.6" fill="#C2CFC6"/>
    <rect x="279" y="176" width="15" height="14" rx="1.5" fill="none" stroke="#D2DCD5" stroke-width="1.2"/>
    <path d="M284 169 L284 179" stroke="${GREEN}" stroke-width="2" stroke-linecap="round"/>
    <image href="/images/drug-mart-logo.png" x="306" y="102" width="18" height="9" preserveAspectRatio="xMidYMid meet"/>
    <rect x="306" y="114" width="16" height="5" rx="1.2" fill="${GREEN}"/>

    <!-- neck + head -->
    <path d="M294 77 L306 77 L307 91 Q300 94 293 91 Z" fill="#C98F6B"/>
    <ellipse cx="314" cy="61" rx="3.6" ry="6" fill="#C98F6B"/>
    <path d="M286 52 Q286 38 300 37 Q315 37 316 54 Q317 66 312 74 Q306 81 298 80 Q290 79 287 70 Q284 62 286 52 Z" fill="url(#dmSkin)"/>
    <path d="M312 56 Q316 66 311 74 Q306 80 300 80 Q308 72 312 56 Z" fill="rgba(120,60,30,0.12)"/>
    <path d="M285 55 Q283 35 300 32 Q319 31 318 53 Q316 46 311 44 Q300 41 292 46 Q288 49 286 57 Z" fill="url(#dmHair)"/>
    <path d="M311 44 Q318 48 317 60 L313.5 57 Z" fill="#241913"/>
    <path d="M289 52.5 Q293 50.8 297 51.8" fill="none" stroke="#2E211A" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M302.5 51.8 Q306 50.8 309 52.6" fill="none" stroke="#2E211A" stroke-width="1.5" stroke-linecap="round"/>
    <ellipse cx="293.2" cy="57" rx="2.3" ry="1.4" fill="#FFFFFF"/><circle cx="292.8" cy="57" r="1.15" fill="#2A1C14"/>
    <ellipse cx="305.4" cy="57" rx="2.3" ry="1.4" fill="#FFFFFF"/><circle cx="305" cy="57" r="1.15" fill="#2A1C14"/>
    <path d="M297 58 Q294.8 64.5 296.6 66.6 Q298.4 67.6 300 66.6" fill="none" stroke="#B57E5C" stroke-width="1.3" stroke-linecap="round"/>
    <path d="M292.5 71.6 Q296.5 73.6 301.5 71.8" fill="none" stroke="#9C5444" stroke-width="1.5" stroke-linecap="round"/>

    <!-- near arm (in front) -->
    <path d="M312 96 Q327 104 325 124 L321 138 L270 156 L264 146 L308 129 Q312 116 306 102 Z" fill="url(#dmSleeve)" stroke="#C9D5CD" stroke-width="1.2"/>
    <path d="M271 155.5 L266 146.5" stroke="${GREEN}" stroke-width="3" stroke-linecap="round"/>
    <ellipse cx="262" cy="151" rx="6.5" ry="5.5" fill="url(#dmSkin)"/>
    <path d="M257 149 Q256 152 258 154" fill="none" stroke="#B57E5C" stroke-width="1"/>
  </g>
</svg>`;

// ---------- Main ----------

export function playAddToCartAnimation(options: AddToCartAnimationOptions = {}) {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion || typeof Element.prototype.animate !== "function") {
    bounceCartIcon();
    return;
  }

  // A new add replaces the one still playing.
  if (active) {
    window.clearTimeout(active.timer);
    active.overlay.remove();
    active = null;
  }

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const mobile = vw < 640;
  const k = mobile ? 0.58 : 1; // px per scene unit
  const sceneW = SCENE_W * k;
  const sceneH = SCENE_H * k;
  const margin = mobile ? 8 : 24;
  const sceneLeft = vw - sceneW - margin;
  const sceneTop = vh - sceneH - (mobile ? 4 : 8);

  // Bag inside the basket, in screen px.
  const bagW = BAG_IN_SCENE.w * k;
  const bagScale = bagW / BAG_W;
  const bagH = BAG_H * bagScale;
  const bagLeft = sceneLeft + BAG_IN_SCENE.x * k;
  const bagTop = sceneTop + BAG_IN_SCENE.y * k;
  const openX = bagLeft + OPENING_CX * bagScale;
  const openY = bagTop + OPENING_Y * bagScale;

  const imageEl = options.imageEl ?? null;
  const hasImage = Boolean(imageEl?.currentSrc || imageEl?.src);
  const source = (imageEl ?? options.fallbackEl)?.getBoundingClientRect();
  const startRect =
    source && source.width > 0 ? source : new DOMRect(vw / 2 - 40, vh / 2 - 40, 80, 80);

  // ---- Elements ----
  const overlay = el("div", {
    position: "fixed",
    inset: "0",
    zIndex: "9999",
    pointerEvents: "none",
    overflow: "hidden",
  });
  overlay.setAttribute("aria-hidden", "true");

  const sizeSvg = (node: HTMLElement, w: number, h: number) => {
    const svg = node.querySelector("svg");
    svg?.setAttribute("width", String(w));
    svg?.setAttribute("height", String(h));
  };

  const sceneBox: Partial<CSSStyleDeclaration> = {
    position: "absolute",
    left: `${sceneLeft}px`,
    top: `${sceneTop}px`,
    width: `${sceneW}px`,
    height: `${sceneH}px`,
    willChange: "transform",
  };
  const sceneBack = el("div", { ...sceneBox }, SCENE_BACK_SVG);
  const sceneFront = el(
    "div",
    { ...sceneBox, filter: "drop-shadow(0 8px 14px rgba(15,68,38,0.16))" },
    SCENE_FRONT_SVG
  );
  sizeSvg(sceneBack, sceneW, sceneH);
  sizeSvg(sceneFront, sceneW, sceneH);

  const bagBox: Partial<CSSStyleDeclaration> = {
    position: "absolute",
    left: `${bagLeft}px`,
    top: `${bagTop}px`,
    width: `${bagW}px`,
    height: `${bagH}px`,
    transformOrigin: "50% 100%",
    willChange: "transform, opacity",
  };
  const bagBack = el("div", { ...bagBox }, BAG_BACK_SVG);
  const bagFront = el("div", { ...bagBox }, BAG_FRONT_SVG);
  sizeSvg(bagBack, bagW, bagH);
  sizeSvg(bagFront, bagW, bagH);

  const product = el("div", {
    position: "absolute",
    left: "0",
    top: "0",
    width: `${startRect.width}px`,
    height: `${startRect.height}px`,
    transformOrigin: "50% 50%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    willChange: "transform, opacity",
    opacity: "0",
  });
  if (hasImage && imageEl) {
    const img = document.createElement("img");
    img.src = imageEl.currentSrc || imageEl.src;
    img.alt = "";
    Object.assign(img.style, {
      width: "100%",
      height: "100%",
      objectFit: "contain",
      borderRadius: "14px",
      filter: "drop-shadow(0 10px 18px rgba(0,0,0,0.18))",
    });
    product.appendChild(img);
  } else {
    Object.assign(product.style, { background: GREEN, borderRadius: "50%" });
    product.innerHTML =
      '<img src="/icons/capsule.svg" alt="" style="width:50%;height:50%;filter:brightness(0) invert(1)"/>';
  }

  const badgeSize = mobile ? 30 : 38;
  const badge = el(
    "div",
    {
      position: "absolute",
      left: `${bagLeft + bagW - badgeSize * 0.4}px`,
      top: `${bagTop - badgeSize * 0.2}px`,
      width: `${badgeSize}px`,
      height: `${badgeSize}px`,
      borderRadius: "50%",
      background: GREEN,
      border: "3px solid #fff",
      boxShadow: "0 6px 16px rgba(24,97,57,0.35)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      opacity: "0",
    },
    CHECK_SVG
  );

  // Order matters: basket inside, bag back, product, bag front, then the
  // basket wires + pharmacist in front of everything.
  overlay.append(sceneBack, bagBack, product, bagFront, sceneFront, badge);

  const sparkles: HTMLElement[] = [];
  const sparkleColors = [GREEN, "#8FCB9F", "#F5B82E", "#2E9E5B", "#CDEBD5"];
  for (let i = 0; i < 9; i += 1) {
    const size = i % 3 === 0 ? 9 : 6;
    const s = el("div", {
      position: "absolute",
      left: `${openX - size / 2}px`,
      top: `${openY - size / 2}px`,
      width: `${size}px`,
      height: `${size}px`,
      borderRadius: i % 2 === 0 ? "50%" : "2px",
      background: sparkleColors[i % sparkleColors.length],
      opacity: "0",
    });
    sparkles.push(s);
    overlay.appendChild(s);
  }

  document.body.appendChild(overlay);

  const wheels = sceneFront.querySelectorAll<SVGGElement>("[data-wheel]");
  const legs = sceneFront.querySelectorAll<SVGGElement>("[data-leg]");
  const person = sceneFront.querySelector<SVGGElement>("[data-person]");

  // ---- Timeline (ms) ----
  const T_ENTER = 760;
  const T_FLY_START = 420;
  const T_FLY = 700;
  const T_DROP_START = T_FLY_START + T_FLY;
  const T_DROP = 220;
  const T_CATCH = T_DROP_START + 110;
  const T_BAG_EXIT = T_CATCH + 560;
  const T_BAG_FLY = 900;
  const T_LEAVE = T_BAG_EXIT + 120;
  const T_LEAVE_DUR = 700;
  const T_END = Math.max(T_BAG_EXIT + T_BAG_FLY, T_LEAVE + T_LEAVE_DUR);

  const lin = (duration: number, delay = 0): KeyframeAnimationOptions => ({
    duration,
    delay,
    easing: "linear",
    fill: "both",
  });

  // Walk + roll helpers.
  const travel = sceneW + margin + 40; // fully off-screen to the right
  const walk = (duration: number, delay: number, cycles: number) => {
    legs.forEach((leg, i) => {
      leg.animate(
        sample(40, (t) => ({
          transform: `rotate(${Math.sin(t * Math.PI * 2 * cycles + (i ? Math.PI : 0)) * 14 * (1 - t * 0.35)}deg)`,
        })),
        { duration, delay, easing: "linear" }
      );
    });
    person?.animate(
      sample(40, (t) => ({
        transform: `translateY(${-Math.abs(Math.sin(t * Math.PI * 2 * cycles)) * 3}px)`,
      })),
      { duration, delay, easing: "linear" }
    );
  };
  const roll = (duration: number, delay: number, turns: number, ease: (t: number) => number) => {
    wheels.forEach((w) =>
      w.animate(
        sample(30, (t) => ({ transform: `rotate(${ease(t) * 360 * turns}deg)` })),
        { duration, delay, easing: "linear", fill: "forwards" }
      )
    );
  };

  // 1) Pharmacist walks in from the right pushing the trolley.
  const enter = sample(40, (t) => ({ transform: `translateX(${(1 - easeOutCubic(t)) * travel}px)` }));
  for (const layer of [sceneBack, sceneFront, bagBack, bagFront]) {
    layer.animate(enter, lin(T_ENTER));
  }
  roll(T_ENTER, 0, -2.2, easeOutCubic);
  walk(T_ENTER, 0, 3);

  // 2) Product flies along a smooth curve into the bag in the trolley.
  const w = startRect.width;
  const h = startRect.height;
  const targetScale = Math.min((PRODUCT_SIZE * 0.85 * k) / w, (PRODUCT_SIZE * 0.85 * k) / h, 1);
  const p0: [number, number] = [startRect.left + w / 2, startRect.top + h / 2];
  const p1: [number, number] = [openX, openY - 8 * k];
  const dist = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
  const ctrl: [number, number] = [
    lerp(p0[0], p1[0], 0.45),
    Math.max(40, Math.min(p0[1], p1[1]) - Math.max(110, dist * 0.32)),
  ];
  product.animate(
    sample(48, (t) => {
      const e = easeInOutCubic(t);
      const [x, y] = bezier(p0, ctrl, p1, e);
      const s = lerp(1, targetScale, easeInOutCubic(Math.min(1, t * 1.15)));
      return {
        opacity: Math.min(1, t * 8),
        transform: `translate(${x - w / 2}px, ${y - h / 2}px) scale(${s}) rotate(${Math.sin(e * Math.PI) * -12}deg)`,
      };
    }),
    lin(T_FLY, T_FLY_START)
  );
  product.animate(
    sample(16, (t) => {
      const e = easeInCubic(t);
      return {
        opacity: 1 - easeInCubic(Math.max(0, (t - 0.55) / 0.45)),
        transform: `translate(${p1[0] - w / 2}px, ${p1[1] - h / 2 + e * 60 * k}px) scale(${targetScale * (1 - 0.15 * e)})`,
      };
    }),
    { ...lin(T_DROP, T_DROP_START), fill: "forwards" }
  );

  // 3) Bag catches it, pharmacist does a happy little hop.
  const squash = sample(30, (t) => {
    const q = Math.exp(-6 * t) * Math.sin(t * Math.PI * 3.2);
    return { transform: `scale(${1 + 0.07 * q}, ${1 - 0.11 * q})` };
  });
  bagBack.animate(squash, { ...lin(520, T_CATCH), fill: "forwards" });
  bagFront.animate(squash, { ...lin(520, T_CATCH), fill: "forwards" });
  person?.animate(
    sample(24, (t) => ({ transform: `translateY(${-Math.sin(t * Math.PI) * 7}px)` })),
    { duration: 360, delay: T_CATCH + 40, easing: "linear" }
  );

  badge.animate(
    sample(24, (t) => {
      const p = spring(t, 7, 1.4);
      // Never grow from nothing: start at half size.
      return { opacity: Math.min(1, t * 5), transform: `scale(${0.5 + 0.5 * p}) rotate(${(1 - p) * -30}deg)` };
    }),
    { ...lin(480, T_CATCH + 60), fill: "forwards" }
  );
  badge.animate(
    [{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(0.8)" }],
    { duration: 180, delay: T_BAG_EXIT, easing: "cubic-bezier(0.23, 1, 0.32, 1)", fill: "forwards" }
  );

  sparkles.forEach((s, i) => {
    const angle = -Math.PI / 2 + ((i - (sparkles.length - 1) / 2) / sparkles.length) * Math.PI * 1.3;
    const d = (55 + (i % 3) * 18) * k;
    s.animate(
      sample(16, (t) => {
        const e = easeOutCubic(t);
        return {
          opacity: t < 0.25 ? t * 4 : 1 - (t - 0.25) / 0.75,
          transform: `translate(${Math.cos(angle) * d * e}px, ${Math.sin(angle) * d * e}px) scale(${1.2 - 0.7 * t}) rotate(${t * 180}deg)`,
        };
      }),
      { ...lin(620, T_CATCH), fill: "forwards" }
    );
  });

  // 4) Bag lifts out of the trolley and flies into the cart icon.
  const cart = findCartIcon();
  const bagExit = cart
    ? (() => {
        const lift = 34 * k;
        const pop = 1.3;
        const endScale = Math.min(1, 26 / bagH);
        const b0: [number, number] = [bagLeft + bagW / 2, bagTop + bagH]; // bottom-centre
        const bl: [number, number] = [b0[0], b0[1] - lift]; // lifted out of the trolley
        // Bag scales from its bottom edge, so aim the bottom below the icon.
        const b1: [number, number] = [
          cart.left + cart.width / 2,
          cart.top + cart.height / 2 + (endScale * bagH) / 2,
        ];
        const c: [number, number] = [
          Math.min(bl[0], b1[0]) - Math.max(80, vw * 0.08),
          lerp(bl[1], b1[1], 0.55),
        ];
        const LIFT = 0.28; // share of the time spent lifting + growing
        return sample(48, (t) => {
          if (t <= LIFT) {
            const e = easeOutCubic(t / LIFT);
            return {
              opacity: 1,
              transform: `translate(0px, ${-lift * e}px) scale(${lerp(1, pop, e)}) rotate(${-3 * e}deg)`,
            };
          }
          const u = (t - LIFT) / (1 - LIFT);
          const e = easeInOutCubic(u);
          const [x, y] = bezier(bl, c, b1, e);
          return {
            opacity: u > 0.85 ? 1 - ((u - 0.85) / 0.15) * 0.7 : 1,
            transform: `translate(${x - b0[0]}px, ${y - b0[1]}px) scale(${lerp(pop, endScale, e)}) rotate(${-3 + Math.sin(e * Math.PI) * -8}deg)`,
          };
        });
      })()
    : sample(12, (t) => ({
        opacity: 1 - t,
        transform: `translateY(${-40 * easeOutCubic(t)}px) scale(${1 + 0.2 * t})`,
      }));
  bagBack.animate(bagExit, { ...lin(T_BAG_FLY, T_BAG_EXIT), fill: "forwards" });
  bagFront.animate(bagExit, { ...lin(T_BAG_FLY, T_BAG_EXIT), fill: "forwards" });

  // 5) Pharmacist pushes the empty trolley away to the right.
  const leave = sample(40, (t) => ({ transform: `translateX(${easeInCubic(t) * travel}px)` }));
  sceneBack.animate(leave, { ...lin(T_LEAVE_DUR, T_LEAVE), fill: "forwards" });
  sceneFront.animate(leave, { ...lin(T_LEAVE_DUR, T_LEAVE), fill: "forwards" });
  roll(T_LEAVE_DUR, T_LEAVE, 2.2, easeInCubic);
  walk(T_LEAVE_DUR, T_LEAVE, 3);

  const timer = window.setTimeout(() => {
    window.setTimeout(() => overlay.remove(), 60);
    if (active?.overlay === overlay) active = null;
  }, T_END - 40);
  window.setTimeout(bounceCartIcon, T_BAG_EXIT + T_BAG_FLY - 40);

  active = { overlay, timer };
}
