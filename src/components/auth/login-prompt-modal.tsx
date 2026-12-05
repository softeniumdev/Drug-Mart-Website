"use client";

import { Suspense, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { X } from "lucide-react";
import { ROUTES } from "@/lib/constants";
import { BRAND_COLORS } from "@/lib/theme";

interface LoginPromptModalProps {
  isOpen: boolean;
  onClose: () => void;
  message?: string;
}

function LoginPromptInner({
  isOpen,
  onClose,
  message = "Please login first to add items to your cart and place an order.",
}: LoginPromptModalProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!isOpen || !mounted) return null;

  const qs = searchParams.toString();
  const currentUrl = qs ? `${pathname}?${qs}` : pathname;
  const loginHref = `${ROUTES.login}?redirect=${encodeURIComponent(currentUrl)}`;
  const signupHref = `${ROUTES.signup}?redirect=${encodeURIComponent(currentUrl)}`;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }}
    >
      <div
        className="relative w-full max-w-sm rounded-[24px] border-2 bg-white p-6 text-center shadow-2xl"
        style={{ borderColor: BRAND_COLORS.primaryGreen }}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3.5 top-3.5 rounded-full p-1.5 text-[#666666] transition hover:bg-[#F4F4F4]"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#EBF9E6]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/drug-mart-logo.png"
            alt="Drug Mart"
            className="h-8 w-8 object-contain"
          />
        </div>

        <h3 className="mt-4 text-xl font-extrabold text-[#212121]">
          Login Required
        </h3>
        <p className="mt-1.5 text-sm text-[#666666]">{message}</p>

        <div className="mt-6 flex flex-col gap-2.5">
          <Link
            href={loginHref}
            onClick={onClose}
            className="w-full rounded-full bg-[#186139] py-3 text-sm font-bold text-white shadow-xs transition hover:opacity-95"
          >
            Login Now
          </Link>
          <Link
            href={signupHref}
            onClick={onClose}
            className="w-full rounded-full border border-[#186139] py-3 text-sm font-bold text-[#186139] transition hover:bg-[#EBF9E6]"
          >
            Create Account
          </Link>
        </div>
      </div>
    </div>,
    document.body
  );
}

export function LoginPromptModal(props: LoginPromptModalProps) {
  if (!props.isOpen) return null;
  return (
    <Suspense fallback={null}>
      <LoginPromptInner {...props} />
    </Suspense>
  );
}
