"use client";

import { Suspense, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { PhoneAuthPanel } from "@/components/auth/phone-auth-panel";
import { BRAND_COLORS } from "@/lib/theme";

interface LoginPromptModalProps {
  isOpen: boolean;
  onClose: () => void;
  message?: string;
}

function LoginPromptInner({
  isOpen,
  onClose,
  message = "Verify your mobile number once to add items to your cart and place orders.",
}: LoginPromptModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!isOpen || !mounted) return null;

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
        className="relative w-full max-w-md rounded-[24px] border-2 bg-white p-6 shadow-2xl"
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

        <PhoneAuthPanel
          title="Verify Phone Number"
          subtitle={message}
          compact
          onSuccess={() => onClose()}
        />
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
