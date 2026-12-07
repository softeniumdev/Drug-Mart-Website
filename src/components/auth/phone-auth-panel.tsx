"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import type { RecaptchaVerifier } from "firebase/auth";
import {
  confirmPhoneOtp,
  createInvisibleRecaptcha,
  getFriendlyFirebasePhoneError,
  sendPhoneOtp,
  type PhoneConfirmation,
} from "@/lib/firebase";
import {
  normalizePakistanPhone,
  sanitizePkSubscriberInput,
} from "@/lib/phone";
import { phoneAuthLogin } from "@/services/api/auth";
import { useAuthStore } from "@/stores/auth-store";
import type { User } from "@/types";

interface PhoneAuthPanelProps {
  title?: string;
  subtitle?: string;
  submitLabel?: string;
  compact?: boolean;
  onSuccess?: (user: User) => void;
}

const OTP_LENGTH = 6;
const RESEND_SECONDS = 120;

function formatTimer(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function PhoneAuthPanel({
  title = "WELCOME!",
  subtitle = "Sign in to your Drug Mart account for online delivery.",
  submitLabel = "GET OTP",
  compact = false,
  onSuccess,
}: PhoneAuthPanelProps) {
  const setAuth = useAuthStore((s) => s.setAuth);
  const recaptchaUid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const recaptchaContainerId = `recaptcha-container-${recaptchaUid}`;
  const recaptchaRef = useRef<RecaptchaVerifier | null>(null);
  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Stores the 10-digit subscriber number after +92 (e.g. "3054294420")
  const [subscriberDigits, setSubscriberDigits] = useState("");
  const [normalizedPhone, setNormalizedPhone] = useState("");
  const [otpDigits, setOtpDigits] = useState<string[]>(
    Array(OTP_LENGTH).fill("")
  );
  const [confirmation, setConfirmation] = useState<PhoneConfirmation | null>(
    null
  );
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [resendSeconds, setResendSeconds] = useState(0);
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const e164Candidate = normalizePakistanPhone(
    subscriberDigits ? `+92${subscriberDigits}` : ""
  );
  const isPhoneValid = Boolean(e164Candidate);
  const startsInvalid =
    subscriberDigits.length > 0 &&
    subscriberDigits !== "0" &&
    !subscriberDigits.startsWith("3");

  const otpCode = otpDigits.join("");
  const isOtpComplete = otpCode.length === OTP_LENGTH;

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = setTimeout(() => setResendSeconds((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendSeconds]);

  useEffect(() => {
    return () => {
      if (recaptchaRef.current) {
        try {
          recaptchaRef.current.clear();
        } catch {
          // Ignore teardown errors
        }
        recaptchaRef.current = null;
      }
    };
  }, []);

  function resetRecaptcha() {
    if (recaptchaRef.current) {
      try {
        recaptchaRef.current.clear();
      } catch {
        // Ignore clear errors
      }
      recaptchaRef.current = null;
    }
  }

  async function requestOtp(targetE164: string) {
    setIsSending(true);
    setError(null);
    try {
      resetRecaptcha();
      const verifier = createInvisibleRecaptcha(recaptchaContainerId);
      recaptchaRef.current = verifier;
      const result = await sendPhoneOtp(targetE164, verifier);
      setConfirmation(result);
      setNormalizedPhone(targetE164);
      setStep("otp");
      setOtpDigits(Array(OTP_LENGTH).fill(""));
      setResendSeconds(RESEND_SECONDS);
      setTimeout(() => otpInputRefs.current[0]?.focus(), 50);
    } catch (err) {
      resetRecaptcha();
      setError(getFriendlyFirebasePhoneError(err));
    } finally {
      setIsSending(false);
    }
  }

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!e164Candidate) {
      setError(
        "Please enter a valid 10-digit Pakistani mobile number (e.g. +923054294420)."
      );
      return;
    }
    await requestOtp(e164Candidate);
  }

  function handleOtpChange(index: number, rawValue: string) {
    const cleaned = rawValue.replace(/\D/g, "");
    if (error) setError(null);

    // Handle paste or SMS autofill of multiple digits
    if (cleaned.length > 1) {
      const next = Array(OTP_LENGTH).fill("");
      for (let i = 0; i < OTP_LENGTH; i++) {
        next[i] = cleaned[i] || "";
      }
      setOtpDigits(next);
      const focusIdx = Math.min(cleaned.length, OTP_LENGTH - 1);
      otpInputRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...otpDigits];
    next[index] = cleaned;
    setOtpDigits(next);

    if (cleaned && index < OTP_LENGTH - 1) {
      otpInputRefs.current[index + 1]?.focus();
    }
  }

  function handleOtpKeyDown(
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) {
    if (e.key === "Backspace" && !otpDigits[index] && index > 0) {
      const next = [...otpDigits];
      next[index - 1] = "";
      setOtpDigits(next);
      otpInputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      otpInputRefs.current[index + 1]?.focus();
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!isOtpComplete) {
      setError("Please enter the 6-digit verification code.");
      return;
    }
    if (!confirmation) {
      setError("Session expired. Please request a new code.");
      setStep("phone");
      return;
    }

    setIsVerifying(true);
    setError(null);
    try {
      const firebasePhone = await confirmPhoneOtp(confirmation, otpCode);
      const res = await phoneAuthLogin({ id_token: firebasePhone.id_token });
      if (res.success && res.token && res.user) {
        setAuth(res.user, res.token);
        onSuccess?.(res.user);
      } else {
        setError(res.message || "Could not complete phone verification.");
      }
    } catch (err) {
      setError(getFriendlyFirebasePhoneError(err));
    } finally {
      setIsVerifying(false);
    }
  }

  return (
    <div className="w-full">
      <div id={recaptchaContainerId} />

      {step === "phone" ? (
        <>
          <div className="text-center">
            <h2
              className={
                compact
                  ? "text-2xl font-black tracking-tight text-[#111827] uppercase sm:text-[26px]"
                  : "text-2xl font-black tracking-tight text-[#111827] uppercase sm:text-3xl"
              }
            >
              {title}
            </h2>
            <p className="mx-auto mt-1.5 max-w-xs text-xs font-semibold leading-relaxed text-[#374151] sm:text-sm">
              {subtitle}
            </p>
          </div>

          <form onSubmit={handleSendOtp} className="mt-6 space-y-4">
            <div>
              {/* Outlined field with top-edge floating label matching sample UI */}
              <div className="relative">
                <label
                  htmlFor={`phone-input-${recaptchaUid}`}
                  className={`absolute -top-2.5 left-3.5 bg-white px-1.5 text-[11px] font-semibold ${
                    startsInvalid ? "text-[#D32F2F]" : "text-[#186139]"
                  }`}
                >
                  Phone Number (3XXXXXXXXX)*
                </label>
                <div
                  className={`flex items-center rounded-xl border bg-white px-3.5 py-3 transition ${
                    startsInvalid
                      ? "border-[#D32F2F]"
                      : isPhoneValid
                      ? "border-[#186139] ring-1 ring-[#186139]/20"
                      : "border-[#9CA3AF] focus-within:border-[#186139]"
                  }`}
                >
                  <span className="inline-flex shrink-0 items-center whitespace-nowrap pr-2.5 text-sm font-bold text-[#111827]">
                    +92 <span className="ml-2 text-[#9CA3AF] font-normal">|</span>
                  </span>
                  <input
                    id={`phone-input-${recaptchaUid}`}
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    value={subscriberDigits}
                    onChange={(e) => {
                      setSubscriberDigits(
                        sanitizePkSubscriberInput(e.target.value)
                      );
                      if (error) setError(null);
                    }}
                    placeholder="3054294420"
                    aria-invalid={startsInvalid}
                    className="min-w-0 flex-1 bg-transparent text-sm font-semibold tracking-wide text-[#111827] outline-none placeholder:font-normal placeholder:text-[#9CA3AF] sm:text-base"
                    required
                  />
                </div>
              </div>

              {startsInvalid ? (
                <p className="mt-1.5 text-[11px] font-semibold text-[#D32F2F]">
                  Pakistani mobile number must start with 3 (e.g. +923054294420).
                </p>
              ) : subscriberDigits.length > 0 && !isPhoneValid ? (
                <p className="mt-1.5 text-[11px] text-[#6B7280]">
                  Enter {10 - (subscriberDigits === "0" ? 0 : subscriberDigits.length)} more digits ({subscriberDigits === "0" ? 0 : subscriberDigits.length}/10).
                </p>
              ) : null}
            </div>

            {error && (
              <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-[#D32F2F]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isSending || !isPhoneValid}
              className={`flex h-12 w-full items-center justify-center gap-2 rounded-lg text-sm font-black tracking-wider uppercase transition ${
                isPhoneValid && !isSending
                  ? "bg-[#186139] text-white shadow-sm hover:opacity-95 active:scale-[0.99]"
                  : "cursor-not-allowed bg-[#EAEAEA] text-[#9CA3AF]"
              }`}
            >
              {isSending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>SENDING...</span>
                </>
              ) : (
                <span>{submitLabel}</span>
              )}
            </button>
          </form>
        </>
      ) : (
        <>
          <div className="text-center">
            <h2
              className={
                compact
                  ? "text-2xl font-black tracking-tight text-[#111827] uppercase sm:text-[26px]"
                  : "text-2xl font-black tracking-tight text-[#111827] uppercase sm:text-3xl"
              }
            >
              VERIFICATION
            </h2>
            <p className="mt-1.5 text-xs font-semibold text-[#374151] sm:text-sm">
              Please enter the OTP sent to your mobile number
            </p>
            <div className="mt-1 flex items-center justify-center gap-2">
              <span className="text-sm font-bold text-[#186139]">
                {normalizedPhone}
              </span>
              <button
                type="button"
                onClick={() => {
                  setStep("phone");
                  setOtpDigits(Array(OTP_LENGTH).fill(""));
                  setError(null);
                }}
                className="text-[11px] font-semibold text-[#6B7280] underline hover:text-[#186139]"
              >
                Change
              </button>
            </div>
          </div>

          <form onSubmit={handleVerifyOtp} className="mt-6 space-y-5">
            {/* 6 Square OTP Digit Boxes matching sample Verification UI */}
            <div className="flex items-center justify-center gap-2 sm:gap-2.5">
              {otpDigits.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => {
                    otpInputRefs.current[index] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  autoComplete={index === 0 ? "one-time-code" : "off"}
                  maxLength={OTP_LENGTH}
                  value={digit}
                  onChange={(e) => handleOtpChange(index, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(index, e)}
                  placeholder="•"
                  aria-label={`OTP digit ${index + 1}`}
                  className={`h-12 w-11 rounded-lg border text-center text-lg font-extrabold text-[#111827] outline-none transition placeholder:text-xl placeholder:text-[#9CA3AF] sm:h-13 sm:w-12 ${
                    digit
                      ? "border-[#186139] bg-white ring-1 ring-[#186139]/25"
                      : "border-transparent bg-[#DEDEDE] focus:border-[#186139] focus:bg-white"
                  }`}
                />
              ))}
            </div>

            <div className="text-center text-xs font-bold tabular-nums text-[#111827] sm:text-sm">
              {formatTimer(resendSeconds)}
            </div>

            {error && (
              <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-center text-xs font-semibold text-[#D32F2F]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isVerifying || !isOtpComplete}
              className={`flex h-12 w-full items-center justify-center gap-2 rounded-lg text-sm font-black tracking-wider uppercase transition ${
                isOtpComplete && !isVerifying
                  ? "bg-[#186139] text-white shadow-sm hover:opacity-95 active:scale-[0.99]"
                  : "cursor-not-allowed bg-[#EAEAEA] text-[#9CA3AF]"
              }`}
            >
              {isVerifying ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>VERIFYING...</span>
                </>
              ) : (
                <span>VERIFY</span>
              )}
            </button>

            <p className="text-center text-xs font-semibold text-[#374151]">
              Didn&apos;t receive OTP?{" "}
              {resendSeconds > 0 ? (
                <span className="cursor-not-allowed text-[#9CA3AF]">
                  Resend
                </span>
              ) : (
                <button
                  type="button"
                  disabled={isSending}
                  onClick={() => void requestOtp(normalizedPhone)}
                  className="font-bold text-[#186139] hover:underline disabled:opacity-50"
                >
                  {isSending ? "Sending..." : "Resend"}
                </button>
              )}
            </p>
          </form>
        </>
      )}
    </div>
  );
}
