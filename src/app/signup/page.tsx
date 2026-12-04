"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  googleAuthLogin,
  signup,
} from "@/services/api/auth";
import { signInWithGooglePopup } from "@/lib/firebase";
import { useAuthStore } from "@/stores/auth-store";
import { ROUTES } from "@/lib/constants";
import { BRAND_COLORS } from "@/lib/theme";

function SignupFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect") || ROUTES.home;

  const setAuth = useAuthStore((s) => s.setAuth);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !password) {
      setError("Please fill in all required fields.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const res = await signup({
        name: name.trim(),
        email: email.trim(),
        password,
        phone: phone.trim() || undefined,
      });
      if (res.success && res.token && res.user) {
        setAuth(res.user, res.token);
        router.push(redirectTo);
      } else {
        setError(res.message || "Registration failed. Please try again.");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not create account."
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function handleGoogleSignup() {
    setIsLoading(true);
    setError(null);
    try {
      const socialUser = await signInWithGooglePopup();
      const res = await googleAuthLogin(socialUser);
      if (res.success && res.token && res.user) {
        setAuth(res.user, res.token);
        router.push(redirectTo);
      } else {
        setError(res.message || "Google sign-up failed.");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (msg.includes("auth/unauthorized-domain")) {
        setError(
          `Domain (${window.location.hostname}) is not authorized in Firebase Console -> Authentication -> Settings -> Authorized domains.`
        );
      } else {
        setError(msg || "Google sign-up was cancelled.");
      }
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="flex min-h-[calc(100vh-120px)] w-full items-center justify-center bg-[#FBFBFB] px-4 py-10">
      <div className="w-full max-w-md rounded-[28px] border border-[#F0F0F0] bg-white p-7 shadow-[0_6px_28px_rgba(0,0,0,0.04)] sm:p-9">
        {/* Header matching Mobile SignupScreen */}
        <div className="text-center">
          <h1 className="text-2xl font-extrabold text-[#212121] sm:text-3xl">
            Create Account
          </h1>
          <p className="mt-1.5 text-sm font-medium text-[#767A7D]">
            Sign up to get started with Drug Mart
          </p>
        </div>

        <form onSubmit={handleSignup} className="mt-6 space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#4B5563]">
              Full Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your full name"
              className="w-full rounded-2xl border border-[#E5E7EB] bg-[#FAFAFA] px-4 py-3 text-sm text-[#212121] outline-none placeholder:text-[#9CA3AF] focus:border-[#186139] focus:bg-white"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#4B5563]">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Type your email"
              className="w-full rounded-2xl border border-[#E5E7EB] bg-[#FAFAFA] px-4 py-3 text-sm text-[#212121] outline-none placeholder:text-[#9CA3AF] focus:border-[#186139] focus:bg-white"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#4B5563]">
              Phone Number
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="03XX-XXXXXXX"
              className="w-full rounded-2xl border border-[#E5E7EB] bg-[#FAFAFA] px-4 py-3 text-sm text-[#212121] outline-none placeholder:text-[#9CA3AF] focus:border-[#186139] focus:bg-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#4B5563]">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a password"
                className="w-full rounded-2xl border border-[#E5E7EB] bg-[#FAFAFA] py-3 pl-4 pr-12 text-sm text-[#212121] outline-none placeholder:text-[#9CA3AF] focus:border-[#186139] focus:bg-white"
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

          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#4B5563]">
              Confirm Password
            </label>
            <div className="relative">
              <input
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm your password"
                className="w-full rounded-2xl border border-[#E5E7EB] bg-[#FAFAFA] py-3 pl-4 pr-12 text-sm text-[#212121] outline-none placeholder:text-[#9CA3AF] focus:border-[#186139] focus:bg-white"
                required
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={
                  showConfirmPassword ? "Hide password" : "Show password"
                }
                className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 opacity-70 hover:opacity-100"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={
                    showConfirmPassword
                      ? "/icons/eye-off.svg"
                      : "/icons/eye.svg"
                  }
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

          <div className="pt-2">
            <button
              type="submit"
              disabled={isLoading}
              className="flex h-14 w-full items-center justify-center gap-3 rounded-full text-base font-bold tracking-[0.06em] text-white shadow-sm transition hover:opacity-95 active:scale-[0.99] disabled:opacity-60"
              style={{ backgroundColor: BRAND_COLORS.primaryGreen }}
            >
              <span>{isLoading ? "CREATING ACCOUNT..." : "Sign Up"}</span>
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

        {/* OR Divider */}
        <div className="my-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-[#E5E7EB]" />
          <span className="text-xs font-semibold text-[#9CA3AF]">OR</span>
          <div className="h-px flex-1 bg-[#E5E7EB]" />
        </div>

        {/* Social Sign Up Button: Google */}
        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={handleGoogleSignup}
            disabled={isLoading}
            aria-label="Sign up with Google"
            className="flex h-14 w-14 items-center justify-center rounded-full border border-[#EDEDED] bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-md disabled:opacity-50"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icons/google-logo.svg" alt="Google" className="h-6 w-6" />
          </button>
        </div>

        {/* Login Redirect */}
        <p className="mt-6 text-center text-sm text-[#666666]">
          Already have an account?{" "}
          <Link
            href={
              redirectTo !== ROUTES.home
                ? `${ROUTES.login}?redirect=${encodeURIComponent(redirectTo)}`
                : ROUTES.login
            }
            className="font-bold text-[#186139] hover:underline"
          >
            Login
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function SignupPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[70vh] items-center justify-center bg-[#FBFBFB]">
          <div className="h-96 w-full max-w-md animate-pulse rounded-[28px] bg-white" />
        </div>
      }
    >
      <SignupFormContent />
    </Suspense>
  );
}
