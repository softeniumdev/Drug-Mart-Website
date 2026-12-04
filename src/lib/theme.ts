/**
 * Centralized Drug Mart Website Design Tokens (Colors & Text Styles)
 * Used across all pages and components for consistent Desktop + Mobile UI.
 */

export const BRAND_COLORS = {
  primaryGreen: "#186139",
  primaryGreenDark: "#124B2C",
  primaryGreenHover: "#1F7445",
  mintBg: "#EBF9E6",
  mintLight: "#E2FFEF",
  surfaceBg: "#F7F6F4",
  searchBg: "#F2F3F5",
  white: "#FFFFFF",
  textPrimary: "#212121",
  textSecondary: "#666666",
  textMuted: "#767A7D",
  borderLight: "#E7E7E7",
  danger: "#D32F2F",
} as const;

export const TEXT_STYLES = {
  h1: "text-3xl font-extrabold tracking-tight text-[#212121] sm:text-4xl lg:text-5xl",
  h2: "text-xl font-extrabold tracking-tight text-[#212121] sm:text-2xl",
  h3: "text-base font-bold text-[#212121] sm:text-lg",
  body: "text-sm leading-relaxed text-[#666666] sm:text-base",
  bodySmall: "text-xs leading-normal text-[#767A7D] sm:text-sm",
  navLink: "text-sm font-semibold text-white/95 transition hover:text-white",
  price: "text-base font-extrabold text-[#186139]",
  badge: "text-[11px] font-bold tracking-wide",
} as const;
