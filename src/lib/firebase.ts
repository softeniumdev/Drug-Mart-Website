"use client";

import { getApp, getApps, initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  OAuthProvider,
  signInWithPopup,
} from "firebase/auth";

const firebaseConfig = {
  apiKey:
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
    "AIzaSyD4qLxQvlCM7iKh_JyJcnp7jskyQZVoNsM",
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
    "1:147601529815:android:8d96129aa99afc9ff50992",
};

/**
 * With NEXT_PUBLIC_FIREBASE_AUTH_PROXY=true the sign-in handler is served from
 * the site's own domain (next.config.ts proxies /__/auth/* to Firebase), so
 * Google's account chooser shows "drugmart.store" instead of the
 * firebaseapp.com domain. Needs https://<site>/__/auth/handler added as an
 * authorized redirect URI on the OAuth client (and the Apple Services ID).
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

export async function signInWithGooglePopup() {
  const auth = getFirebaseAuth();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  const result = await signInWithPopup(auth, provider);
  const user = result.user;
  const idToken = await user.getIdToken();
  return {
    email: user.email || "",
    name: user.displayName || "Customer",
    photo_url: user.photoURL,
    phone: user.phoneNumber,
    firebase_uid: user.uid,
    id_token: idToken,
  };
}

export async function signInWithApplePopup() {
  const auth = getFirebaseAuth();
  const provider = new OAuthProvider("apple.com");
  provider.addScope("email");
  provider.addScope("name");
  const result = await signInWithPopup(auth, provider);
  const user = result.user;
  const idToken = await user.getIdToken();
  return {
    email: user.email || "",
    name: user.displayName || "Customer",
    photo_url: user.photoURL,
    phone: user.phoneNumber,
    firebase_uid: user.uid,
    id_token: idToken,
  };
}
