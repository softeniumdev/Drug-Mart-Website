"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  forgotPassword,
  googleAuthLogin,
  login,
} from "@/services/api/auth";
import { signInWithGooglePopup } from "@/lib/firebase";
import { useAuthStore } from "@/stores/auth-store";
import { ROUTES } from "@/lib/constants";
import { BRAND_COLORS } from "@/lib/theme";

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect") || ROUTES.home;

  const setAuth = useAuthStore((s) => s.setAuth);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotMessage, setForgotMessage] = useState<string | null>(null);
  const [isSendingReset, setIsSendingReset] = useState(false);

  async function handleEmailLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Please enter both email and password.");
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const res = await login(email.trim(), password);
      if (res.success && res.token && res.user) {
        setAuth(res.user, res.token);
        router.push(redirectTo);
      } else {
        setError(res.message || "Login failed. Please try again.");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Invalid email or password."
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function handleGoogleLogin() {
    setIsLoading(true);
    setError(null);
    try {
      const socialUser = await signInWithGooglePopup();
      const res = await googleAuthLogin(socialUser);
      if (res.success && res.token && res.user) {
        setAuth(res.user, res.token);
        router.push(redirectTo);
      } else {
        setError(res.message || "Google sign-in failed.");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (msg.includes("auth/unauthorized-domain")) {
        setError(
          `Domain (${window.location.hostname}) is not authorized in Firebase Console -> Authentication -> Settings -> Authorized domains.`
        );
      } else {
        setError(msg || "Google sign-in was cancelled.");
      }
    } finally {
      setIsLoading(false);
    }
  }

  async function handleForgotSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!forgotEmail.trim()) return;
    setIsSendingReset(true);
    setForgotMessage(null);
    try {
      const res = await forgotPassword(forgotEmail.trim());
      setForgotMessage(
        res.message || "Password reset instructions sent to your email."
      );
    } catch (err) {
      setForgotMessage(
        err instanceof Error ? err.message : "Could not send reset email."
      );
    } finally {
      setIsSendingReset(false);
    }
  }

  return (
    <div className="flex min-h-[calc(100vh-120px)] w-full items-center justify-center bg-[#FBFBFB] px-4 py-10">
      <div className="w-full max-w-md rounded-[28px] border border-[#F0F0F0] bg-white p-7 shadow-[0_6px_28px_rgba(0,0,0,0.04)] sm:p-9">
        {/* Header matching Mobile LoginScreen */}
        <div className="text-center">
          <h1 className="text-2xl font-extrabold text-[#212121] sm:text-3xl">
            Welcome Back!
          </h1>
          <p className="mt-1.5 text-sm font-medium text-[#767A7D]">
            Login to continue to your pharmacy account
          </p>
        </div>

        <form onSubmit={handleEmailLogin} className="mt-7 space-y-4">
          {/* Email */}
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#4B5563]">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Type your email"
              className="w-full rounded-2xl border border-[#E5E7EB] bg-[#FAFAFA] px-4 py-3.5 text-sm text-[#212121] outline-none placeholder:text-[#767A7D] focus:border-[#186139] focus:bg-white"
              required
            />
          </div>

          {/* Password */}
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#4B5563]">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Type your password"
                className="w-full rounded-2xl border border-[#E5E7EB] bg-[#FAFAFA] py-3.5 pl-4 pr-12 text-sm text-[#212121] outline-none placeholder:text-[#767A7D] focus:border-[#186139] focus:bg-white"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 opacity-70 hover:opacity-100"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={showPassword ? "/icons/eye-off.svg" : "/icons/eye.svg"}
                  alt=""
                  className="h-5 w-5"
                />
              </button>
            </div>
          </div>

          {error && (
            <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-[#D32F2F]">
              {error}
            </p>
          )}

          {/* Login Now Pill Button matching Mobile AppFilledButton */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isLoading}
              className="flex h-14 w-full items-center justify-center gap-3 rounded-full text-base font-bold tracking-[0.06em] text-white shadow-sm transition hover:opacity-95 active:scale-[0.99] disabled:opacity-60"
              style={{ backgroundColor: BRAND_COLORS.primaryGreen }}
            >
              <span>{isLoading ? "LOGGING IN..." : "Login Now"}</span>
              {!isLoading && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src="/icons/login-arrow.svg"
                  alt=""
                  className="h-5 w-5 brightness-0 invert"
                />
              )}
            </button>
          </div>
        </form>

        {/* Forgot Password Pill */}
        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={() => {
              setForgotEmail(email);
              setForgotMessage(null);
              setShowForgotModal((prev) => !prev);
            }}
            className="rounded-full border border-[#E5E7EB] px-5 py-1.5 text-xs font-medium text-[#666666] transition hover:border-[#186139] hover:text-[#186139]"
          >
            Forgot Password?
          </button>
        </div>

        {showForgotModal && (
          <form
            onSubmit={handleForgotSubmit}
            className="mt-4 space-y-2.5 rounded-2xl border border-[#E5E7EB] bg-[#F9FAF9] p-4"
          >
            <p className="text-xs font-bold text-[#212121]">
              Reset your password
            </p>
            <div className="flex gap-2">
              <input
                type="email"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="Enter registered email"
                className="flex-1 rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-xs outline-none focus:border-[#186139]"
                required
              />
              <button
                type="submit"
                disabled={isSendingReset}
                className="rounded-xl bg-[#186139] px-3.5 py-2 text-xs font-bold text-white"
              >
                {isSendingReset ? "Sending..." : "Send"}
              </button>
            </div>
            {forgotMessage && (
              <p className="text-xs font-medium text-[#186139]">
                {forgotMessage}
              </p>
            )}
          </form>
        )}

        {/* OR Divider */}
        <div className="my-7 flex items-center gap-3">
          <div className="h-px flex-1 bg-[#E5E7EB]" />
          <span className="text-xs font-semibold text-[#767A7D]">OR</span>
          <div className="h-px flex-1 bg-[#E5E7EB]" />
        </div>

        {/* Social Login Button: Google */}
        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={isLoading}
            aria-label="Continue with Google"
            className="flex h-14 w-14 items-center justify-center rounded-full border border-[#EDEDED] bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-md disabled:opacity-50"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icons/google-logo.svg" alt="Google" className="h-6 w-6" />
          </button>
        </div>

        {/* Sign Up Redirect */}
        <p className="mt-7 text-center text-sm text-[#666666]">
          Don&apos;t have an account?{" "}
          <Link
            href={
              redirectTo !== ROUTES.home
                ? `${ROUTES.signup}?redirect=${encodeURIComponent(redirectTo)}`
                : ROUTES.signup
            }
            className="font-bold text-[#186139] hover:underline"
          >
            Sign Up
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[70vh] items-center justify-center bg-[#FBFBFB]">
          <div className="h-96 w-full max-w-md animate-pulse rounded-[28px] bg-white" />
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
