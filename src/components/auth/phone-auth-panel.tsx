"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Loader2, Phone, ShieldCheck, ArrowLeft, CheckCircle2 } from "lucide-react";
import type { RecaptchaVerifier } from "firebase/auth";
import {
  confirmPhoneOtp,
  createInvisibleRecaptcha,
  getFriendlyFirebasePhoneError,
  sendPhoneOtp,
  type PhoneConfirmation,
} from "@/lib/firebase";
import {
  formatPhoneDisplay,
  formatPkSubscriberDisplay,
  normalizePakistanPhone,
  sanitizePkSubscriberInput,
} from "@/lib/phone";
import { phoneAuthLogin } from "@/services/api/auth";
import { useAuthStore } from "@/stores/auth-store";
import { BRAND_COLORS } from "@/lib/theme";
import type { User } from "@/types";

interface PhoneAuthPanelProps {
  title?: string;
  subtitle?: string;
  submitLabel?: string;
  compact?: boolean;
  onSuccess?: (user: User) => void;
}

export function PhoneAuthPanel({
  title = "Verify Your Phone Number",
  subtitle = "No password needed. Enter your mobile number to get a 6-digit SMS code for login and order delivery.",
  submitLabel = "Send 6-Digit Code",
  compact = false,
  onSuccess,
}: PhoneAuthPanelProps) {
  const setAuth = useAuthStore((s) => s.setAuth);
  const recaptchaUid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const recaptchaContainerId = `recaptcha-container-${recaptchaUid}`;
  const recaptchaRef = useRef<RecaptchaVerifier | null>(null);

  // Stores the 10-digit subscriber number after +92 (e.g. "3054294420")
  const [subscriberDigits, setSubscriberDigits] = useState("");
  const [normalizedPhone, setNormalizedPhone] = useState("");
  const [otpCode, setOtpCode] = useState("");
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
      setOtpCode("");
      setResendSeconds(45);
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
      setError("Please enter a valid 10-digit Pakistani mobile number (e.g. +92 305 4294420).");
      return;
    }
    await requestOtp(e164Candidate);
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    const cleanOtp = otpCode.replace(/\D/g, "");
    if (cleanOtp.length !== 6) {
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
      const firebasePhone = await confirmPhoneOtp(confirmation, cleanOtp);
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

      <div className={compact ? "text-left" : "text-center"}>
        {!compact && (
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#EBF9E6] text-[#186139]">
            <Phone className="h-5 w-5" />
          </div>
        )}
        <h2
          className={
            compact
              ? "text-base font-extrabold text-[#1B1A1F] sm:text-lg"
              : "text-2xl font-extrabold text-[#212121] sm:text-3xl"
          }
        >
          {title}
        </h2>
        <p
          className={
            compact
              ? "mt-1 text-xs leading-relaxed text-[#666666] sm:text-sm"
              : "mt-1.5 text-sm font-medium leading-relaxed text-[#767A7D]"
          }
        >
          {subtitle}
        </p>
      </div>

      {step === "phone" ? (
        <form
          onSubmit={handleSendOtp}
          className={compact ? "mt-4 space-y-3" : "mt-6 space-y-4"}
        >
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor={`phone-input-${recaptchaUid}`}
                className="block text-xs font-bold uppercase tracking-wide text-[#4B5563]"
              >
                Mobile Number
              </label>
              <span className="text-[11px] font-semibold tabular-nums text-[#767A7D]">
                {subscriberDigits === "0" ? 0 : subscriberDigits.length}/10 digits
              </span>
            </div>

            <div
              className={`flex items-stretch overflow-hidden rounded-2xl border bg-[#FAFAFA] transition focus-within:bg-white ${
                startsInvalid
                  ? "border-[#D32F2F] focus-within:border-[#D32F2F]"
                  : isPhoneValid
                  ? "border-[#186139] bg-white"
                  : "border-[#E5E7EB] focus-within:border-[#186139]"
              }`}
            >
              <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap border-r border-[#E5E7EB] bg-[#F3F4F6] px-3.5 py-3.5 text-sm font-bold text-[#186139]">
                <span aria-hidden="true">🇵🇰</span>
                <span>PK +92</span>
              </span>
              <input
                id={`phone-input-${recaptchaUid}`}
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                value={formatPkSubscriberDisplay(subscriberDigits)}
                onChange={(e) => {
                  const next = sanitizePkSubscriberInput(e.target.value);
                  setSubscriberDigits(next);
                  if (error) setError(null);
                }}
                placeholder="305 4294420"
                aria-invalid={startsInvalid}
                className="min-w-0 flex-1 bg-transparent px-3.5 py-3.5 text-base font-semibold tracking-wide text-[#212121] outline-none placeholder:font-normal placeholder:tracking-normal placeholder:text-[#9CA3AF]"
                required
              />
              {isPhoneValid && (
                <span className="flex shrink-0 items-center pr-3 text-[#186139]">
                  <CheckCircle2 className="h-4 w-4" />
                </span>
              )}
            </div>

            {startsInvalid ? (
              <p className="mt-1.5 text-[11px] font-semibold text-[#D32F2F]">
                Pakistani mobile number must start with 3 (e.g. +92 305 4294420).
              </p>
            ) : isPhoneValid ? (
              <p className="mt-1.5 text-[11px] font-semibold text-[#186139]">
                Valid number: {e164Candidate} — used for order updates &amp; rider delivery.
              </p>
            ) : (
              <p className="mt-1.5 text-[11px] text-[#767A7D]">
                Enter 10 digits after +92 (e.g. +92 305 4294420). Used for order delivery &amp; updates.
              </p>
            )}
          </div>

          {error && (
            <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-[#D32F2F]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isSending || !isPhoneValid}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-full text-sm font-bold tracking-wide text-white shadow-sm transition hover:opacity-95 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45 sm:h-13 sm:text-base"
            style={{ backgroundColor: BRAND_COLORS.primaryGreen }}
          >
            {isSending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Sending Code...</span>
              </>
            ) : (
              <span>{submitLabel}</span>
            )}
          </button>
        </form>
      ) : (
        <form
          onSubmit={handleVerifyOtp}
          className={compact ? "mt-4 space-y-3" : "mt-6 space-y-4"}
        >
          <div className="flex items-center justify-between rounded-2xl bg-[#EBF9E6] px-4 py-2.5 text-xs font-semibold text-[#186139]">
            <span>
              Code sent to{" "}
              <strong className="font-bold">
                {formatPhoneDisplay(normalizedPhone)}
              </strong>
            </span>
            <button
              type="button"
              onClick={() => {
                setStep("phone");
                setOtpCode("");
                setError(null);
              }}
              className="inline-flex items-center gap-1 font-bold underline hover:opacity-80"
            >
              <ArrowLeft className="h-3 w-3" />
              Change
            </button>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#4B5563]">
              6-Digit SMS Code
            </label>
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={otpCode}
              onChange={(e) => {
                setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                if (error) setError(null);
              }}
              placeholder="• • • • • •"
              className="w-full rounded-2xl border border-[#E5E7EB] bg-[#FAFAFA] px-4 py-3.5 text-center text-xl font-extrabold tracking-[0.45em] text-[#212121] outline-none placeholder:tracking-[0.25em] placeholder:text-[#CFCFCF] focus:border-[#186139] focus:bg-white"
              autoFocus
              required
            />
          </div>

          {error && (
            <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-[#D32F2F]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isVerifying || otpCode.length !== 6}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-full text-sm font-bold tracking-wide text-white shadow-sm transition hover:opacity-95 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45 sm:h-13 sm:text-base"
            style={{ backgroundColor: BRAND_COLORS.primaryGreen }}
          >
            {isVerifying ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Verifying...</span>
              </>
            ) : (
              <>
                <ShieldCheck className="h-4 w-4" />
                <span>Verify &amp; Continue</span>
              </>
            )}
          </button>

          <div className="flex items-center justify-center text-xs text-[#666666]">
            {resendSeconds > 0 ? (
              <span>Resend code in {resendSeconds}s</span>
            ) : (
              <button
                type="button"
                disabled={isSending}
                onClick={() => void requestOtp(normalizedPhone)}
                className="font-bold text-[#186139] hover:underline disabled:opacity-50"
              >
                {isSending ? "Sending..." : "Resend 6-Digit Code"}
              </button>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
