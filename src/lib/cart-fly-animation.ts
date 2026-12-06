"use client";

/**
 * "Add to cart" animation: a Drug Mart shopping bag slides up into the
 * bottom-right corner, the product flies along a smooth curve and drops into
 * it, the bag settles with a spring, then flies into the navbar cart icon.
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
  const scale = mobile ? 0.72 : 1;
  const bagW = BAG_W * scale;
  const bagH = BAG_H * scale;
  const margin = mobile ? 12 : 28;

  // Resting spot: bottom-right corner, standing on the bottom edge.
  const bagLeft = vw - bagW - margin;
  const bagTop = vh - bagH - (mobile ? 14 : 22);
  const openX = bagLeft + OPENING_CX * scale;
  const openY = bagTop + OPENING_Y * scale;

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

  const shadow = el("div", {
    position: "absolute",
    left: `${bagLeft + 8 * scale}px`,
    top: `${bagTop + bagH - 10 * scale}px`,
    width: `${bagW - 6 * scale}px`,
    height: `${20 * scale}px`,
    borderRadius: "50%",
    background: "radial-gradient(ellipse at center, rgba(15,68,38,0.32) 0%, rgba(15,68,38,0) 70%)",
    opacity: "0",
  });

  const bagBox: Partial<CSSStyleDeclaration> = {
    position: "absolute",
    left: `${bagLeft}px`,
    top: `${bagTop}px`,
    width: `${bagW}px`,
    height: `${bagH}px`,
    transformOrigin: "50% 100%",
    opacity: "0",
    willChange: "transform, opacity",
  };
  const back = el("div", { ...bagBox }, BAG_BACK_SVG);
  const front = el(
    "div",
    { ...bagBox, filter: "drop-shadow(0 10px 18px rgba(24,97,57,0.22))" },
    BAG_FRONT_SVG
  );
  for (const layer of [back, front]) {
    const svg = layer.querySelector("svg");
    svg?.setAttribute("width", String(bagW));
    svg?.setAttribute("height", String(bagH));
  }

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

  const badge = el(
    "div",
    {
      position: "absolute",
      left: `${bagLeft + 162 * scale}px`,
      top: `${bagTop + 32 * scale}px`,
      width: "38px",
      height: "38px",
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

  overlay.append(shadow, back, product, front, badge);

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

  // ---- Timeline (ms) ----
  const T_BAG_IN = 560;
  const T_FLY_START = 160;
  const T_FLY = 720;
  const T_DROP_START = T_FLY_START + T_FLY;
  const T_DROP = 220;
  const T_CATCH = T_DROP_START + 110;
  const T_EXIT_START = T_CATCH + 640;
  const T_EXIT = 640;
  const T_END = T_EXIT_START + T_EXIT;

  const lin = (duration: number, delay = 0): KeyframeAnimationOptions => ({
    duration,
    delay,
    easing: "linear",
    fill: "both",
  });

  // Bag slides up from below the screen and settles with a spring.
  const enter = sample(36, (t) => {
    const p = spring(t, 6, 1.6);
    return {
      opacity: Math.min(1, t * 4),
      transform: `translateY(${(1 - p) * (bagH + 40)}px) rotate(${(1 - p) * 6}deg)`,
    };
  });
  back.animate(enter, lin(T_BAG_IN));
  front.animate(enter, lin(T_BAG_IN));
  shadow.animate(
    sample(12, (t) => ({ opacity: easeOutCubic(t), transform: `scaleX(${0.6 + 0.4 * easeOutCubic(t)})` })),
    lin(T_BAG_IN)
  );

  // Product: smooth Bézier arc from its card into the bag opening.
  const w = startRect.width;
  const h = startRect.height;
  const targetScale = Math.min((PRODUCT_SIZE * scale) / w, (PRODUCT_SIZE * scale) / h, 1);
  const p0: [number, number] = [startRect.left + w / 2, startRect.top + h / 2];
  const p1: [number, number] = [openX, openY - 10 * scale];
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
      const r = Math.sin(e * Math.PI) * -12;
      return {
        opacity: Math.min(1, t * 8),
        transform: `translate(${x - w / 2}px, ${y - h / 2}px) scale(${s}) rotate(${r}deg)`,
      };
    }),
    lin(T_FLY, T_FLY_START)
  );
  // Then it drops inside, behind the front panel.
  product.animate(
    sample(16, (t) => {
      const e = easeInCubic(t);
      return {
        opacity: 1 - easeInCubic(Math.max(0, (t - 0.55) / 0.45)),
        transform: `translate(${p1[0] - w / 2}px, ${p1[1] - h / 2 + e * 70 * scale}px) scale(${
          targetScale * (1 - 0.15 * e)
        })`,
      };
    }),
    { ...lin(T_DROP, T_DROP_START), fill: "forwards" }
  );

  // Bag catches it: spring squash, settles back to rest.
  const squash = sample(30, (t) => {
    const k = Math.exp(-6 * t) * Math.sin(t * Math.PI * 3.2);
    return { opacity: 1, transform: `scale(${1 + 0.07 * k}, ${1 - 0.11 * k})` };
  });
  back.animate(squash, { ...lin(520, T_CATCH), fill: "forwards" });
  front.animate(squash, { ...lin(520, T_CATCH), fill: "forwards" });

  badge.animate(
    sample(24, (t) => {
      const p = spring(t, 7, 1.4);
      return { opacity: Math.min(1, t * 5), transform: `scale(${p}) rotate(${(1 - p) * -45}deg)` };
    }),
    { ...lin(480, T_CATCH + 60), fill: "forwards" }
  );

  sparkles.forEach((s, i) => {
    const angle = -Math.PI / 2 + ((i - (sparkles.length - 1) / 2) / sparkles.length) * Math.PI * 1.3;
    const d = (60 + (i % 3) * 20) * scale;
    s.animate(
      sample(16, (t) => {
        const e = easeOutCubic(t);
        return {
          opacity: t < 0.25 ? t * 4 : 1 - (t - 0.25) / 0.75,
          transform: `translate(${Math.cos(angle) * d * e}px, ${Math.sin(angle) * d * e}px) scale(${
            1.2 - 0.7 * t
          }) rotate(${t * 180}deg)`,
        };
      }),
      { ...lin(620, T_CATCH), fill: "forwards" }
    );
  });

  // Exit: the bag lifts off and flies along a curve into the cart icon.
  const cart = findCartIcon();
  const exitFrames = cart
    ? (() => {
        const endScale = 0.12;
        const b0: [number, number] = [bagLeft + bagW / 2, bagTop + bagH]; // bottom-centre
        // Bag scales from its bottom edge, so aim the bottom below the icon.
        const b1: [number, number] = [
          cart.left + cart.width / 2,
          cart.top + cart.height / 2 + (endScale * bagH) / 2,
        ];
        const c: [number, number] = [
          Math.min(b0[0], b1[0]) - Math.max(80, vw * 0.08),
          lerp(b0[1], b1[1], 0.55),
        ];
        return sample(40, (t) => {
          const e = easeInOutCubic(t);
          const [x, y] = bezier(b0, c, b1, e);
          const s = lerp(1, endScale, easeInOutCubic(Math.min(1, t * 1.1)));
          return {
            opacity: t > 0.85 ? 1 - ((t - 0.85) / 0.15) * 0.7 : 1,
            transform: `translate(${x - b0[0]}px, ${y - b0[1]}px) scale(${s}) rotate(${
              Math.sin(e * Math.PI) * -10
            }deg)`,
          };
        });
      })()
    : sample(12, (t) => ({
        opacity: 1 - t,
        transform: `translateY(${-30 * easeOutCubic(t)}px) scale(${1 - 0.3 * t})`,
      }));
  back.animate(exitFrames, { ...lin(T_EXIT, T_EXIT_START), fill: "forwards" });
  front.animate(exitFrames, { ...lin(T_EXIT, T_EXIT_START), fill: "forwards" });
  badge.animate(
    [{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(0.3)" }],
    { duration: 200, delay: T_EXIT_START, easing: "ease-in", fill: "forwards" }
  );
  shadow.animate([{ opacity: 1 }, { opacity: 0, transform: "scaleX(0.4)" }], {
    duration: 260,
    delay: T_EXIT_START,
    easing: "ease-out",
    fill: "forwards",
  });

  const timer = window.setTimeout(() => {
    bounceCartIcon();
    window.setTimeout(() => overlay.remove(), 60);
    if (active?.overlay === overlay) active = null;
  }, T_END - 40);

  active = { overlay, timer };
}
