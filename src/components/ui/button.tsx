import Link from "next/link";
import type { ReactNode } from "react";
import { BRAND_COLORS } from "@/lib/theme";

type ButtonVariant = "primary" | "outline" | "ghost";
type ButtonSize = "sm" | "md" | "lg";

interface AppButtonProps {
  children: ReactNode;
  href?: string | null;
  onClick?: () => void;
  type?: "button" | "submit" | "reset";
  variant?: ButtonVariant;
  size?: ButtonSize;
  pill?: boolean;
  showArrow?: boolean;
  className?: string;
  disabled?: boolean;
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "px-4 py-2 text-xs sm:text-sm",
  md: "px-5 py-2.5 text-sm sm:px-6 sm:py-3",
  lg: "px-6 py-3 text-sm sm:px-7 sm:py-3.5 sm:text-base",
};

export function AppButton({
  children,
  href,
  onClick,
  type = "button",
  variant = "primary",
  size = "md",
  pill = true,
  showArrow = false,
  className = "",
  disabled = false,
}: AppButtonProps) {
  const radiusClass = pill ? "rounded-full" : "rounded-xl";
  const variantStyle =
    variant === "primary"
      ? {
          backgroundColor: BRAND_COLORS.primaryGreen,
          color: "#FFFFFF",
        }
      : variant === "outline"
        ? {
            border: `1.5px solid ${BRAND_COLORS.primaryGreen}`,
            color: BRAND_COLORS.primaryGreen,
            backgroundColor: "transparent",
          }
        : {
            color: BRAND_COLORS.primaryGreen,
            backgroundColor: "transparent",
          };

  const baseClasses = `inline-flex items-center justify-center gap-2 font-semibold shadow-sm transition-[opacity,scale,background-color] duration-150 ease-[var(--ease-out)] hover:opacity-95 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 ${radiusClass} ${SIZE_CLASSES[size]} ${className}`;

  const content = (
    <>
      <span>{children}</span>
      {showArrow && (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 20 20"
          fill="currentColor"
          className="h-4 w-4 shrink-0"
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            d="M3 10a.75.75 0 01.75-.75h10.638L10.23 5.29a.75.75 0 111.04-1.08l5.5 5.25a.75.75 0 010 1.08l-5.5 5.25a.75.75 0 11-1.04-1.08l4.158-3.96H3.75A.75.75 0 013 10z"
            clipRule="evenodd"
          />
        </svg>
      )}
    </>
  );

  if (href) {
    const isExternal = /^https?:\/\//i.test(href);
    if (isExternal) {
      return (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className={baseClasses}
          style={variantStyle}
        >
          {content}
        </a>
      );
    }
    return (
      <Link href={href} className={baseClasses} style={variantStyle}>
        {content}
      </Link>
    );
  }

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={baseClasses}
      style={variantStyle}
    >
      {content}
    </button>
  );
}
