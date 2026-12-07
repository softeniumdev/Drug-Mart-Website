"use client";

import { Suspense, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { PhoneAuthPanel } from "@/components/auth/phone-auth-panel";

interface LoginPromptModalProps {
  isOpen: boolean;
  onClose: () => void;
  message?: string;
}

const emptySubscribe = () => () => {};

function LoginPromptInner({
  isOpen,
  onClose,
  message = "Sign in to your Drug Mart account for online delivery.",
}: LoginPromptModalProps) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }}
    >
      <div
        className="relative w-full max-w-[460px] rounded-[24px] bg-white px-7 pb-8 pt-10 shadow-2xl sm:px-10 sm:pb-10 sm:pt-12"
        onClick={(e) => {
          e.stopPropagation();
        }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-md bg-[#186139] text-white transition hover:opacity-90"
        >
          <X className="h-4 w-4" strokeWidth={2.5} />
        </button>

        <PhoneAuthPanel
          title="WELCOME!"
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
