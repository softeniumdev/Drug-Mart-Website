"use client";

import { getApp, getApps, initializeApp } from "firebase/app";
import {
  getAuth,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  type ConfirmationResult,
} from "firebase/auth";

const firebaseConfig = {
  apiKey:
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
    "AIzaSyAadDu0pkizQBvfb3-l3LobwRqlaKwdEIU",
  authDomain:
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ||
    "drug-mart-pharmacy.firebaseapp.com",
  projectId:
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "drug-mart-pharmacy",
  storageBucket:
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ||
    "drug-mart-pharmacy.firebasestorage.app",
  messagingSenderId:
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "147601529815",
  appId:
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID ||
    "1:147601529815:web:209537ad7a209756f50992",
  measurementId:
    process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID || "G-KCRPDTGRKN",
};

/**
 * With NEXT_PUBLIC_FIREBASE_AUTH_PROXY=true the sign-in handler is served from
 * the site's own domain (next.config.ts proxies /__/auth/* to Firebase).
 */
function resolveAuthDomain(): string {
  if (
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_PROXY === "true" &&
    typeof window !== "undefined" &&
    window.location.protocol === "https:"
  ) {
    return window.location.host;
  }
  return firebaseConfig.authDomain;
}

function getFirebaseAuth() {
  const app =
    getApps().length > 0
      ? getApp()
      : initializeApp({ ...firebaseConfig, authDomain: resolveAuthDomain() });
  return getAuth(app);
}

export type PhoneConfirmation = ConfirmationResult;

export function createInvisibleRecaptcha(containerId: string): RecaptchaVerifier {
  const auth = getFirebaseAuth();
  return new RecaptchaVerifier(auth, containerId, {
    size: "invisible",
  });
}

export async function sendPhoneOtp(
  phoneE164: string,
  recaptchaVerifier: RecaptchaVerifier
): Promise<ConfirmationResult> {
  const auth = getFirebaseAuth();
  return signInWithPhoneNumber(auth, phoneE164, recaptchaVerifier);
}

export async function confirmPhoneOtp(
  confirmationResult: ConfirmationResult,
  otpCode: string
) {
  const credential = await confirmationResult.confirm(otpCode);
  const user = credential.user;
  const idToken = await user.getIdToken();
  return {
    phone_number: user.phoneNumber || "",
    firebase_uid: user.uid,
    id_token: idToken,
  };
}

export function getFriendlyFirebasePhoneError(err: unknown): string {
  const code =
    typeof err === "object" && err !== null && "code" in err
      ? String((err as { code?: unknown }).code || "")
      : "";
  const msg = err instanceof Error ? err.message : String(err || "");
  const combined = `${code} ${msg}`.toLowerCase();

  if (combined.includes("billing-not-enabled") || combined.includes("billing_not_enabled")) {
    return "SMS verification is waiting on Firebase Blaze billing activation. Please try again shortly.";
  }
  if (combined.includes("operation-not-allowed")) {
    return "Phone Sign-In is not enabled yet in Firebase Console -> Authentication -> Sign-in method.";
  }
  if (combined.includes("unauthorized-domain")) {
    const host = typeof window !== "undefined" ? window.location.hostname : "this domain";
    return `Domain (${host}) is not authorized in Firebase Console -> Authentication -> Settings -> Authorized domains.`;
  }
  if (combined.includes("invalid-phone-number")) {
    return "Please enter a valid mobile number (e.g. 0300 1234567).";
  }
  if (combined.includes("invalid-verification-code")) {
    return "Incorrect 6-digit code. Please check the SMS and try again.";
  }
  if (combined.includes("code-expired") || combined.includes("session-expired")) {
    return "Verification code expired. Please request a new code.";
  }
  if (combined.includes("too-many-requests")) {
    return "Too many verification attempts. Please wait a few minutes and try again.";
  }
  if (combined.includes("captcha-check-failed")) {
    return "Security check failed. Please refresh the page and try again.";
  }
  return msg || "Could not verify phone number. Please try again.";
}
