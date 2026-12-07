import { api } from "./client";
import { API_ENDPOINTS } from "./endpoints";
import type { User } from "@/types";

export interface AuthResponse {
  success: boolean;
  token: string;
  user: User;
  message?: string;
}

export interface SocialAuthPayload {
  email: string;
  name?: string;
  photo_url?: string | null;
  phone?: string | null;
  firebase_uid?: string;
  /** Firebase ID token; the backend verifies identity from this. */
  id_token?: string;
}

export async function login(email: string, password: string) {
  return api.post<AuthResponse>(API_ENDPOINTS.auth.login, { email, password });
}

export async function signup(payload: {
  name: string;
  email: string;
  password: string;
  phone?: string;
}) {
  return api.post<AuthResponse>(API_ENDPOINTS.auth.signup, payload);
}

export async function googleAuthLogin(payload: SocialAuthPayload) {
  return api.post<AuthResponse>(API_ENDPOINTS.auth.googleAuth, payload);
}

export async function appleAuthLogin(payload: SocialAuthPayload) {
  return api.post<AuthResponse>(API_ENDPOINTS.auth.appleAuth, payload);
}

export async function phoneAuthLogin(payload: {
  id_token: string;
  name?: string;
}) {
  return api.post<AuthResponse>(API_ENDPOINTS.auth.phoneAuth, payload);
}

export async function forgotPassword(email: string) {
  return api.post<{ success: boolean; message?: string }>(
    API_ENDPOINTS.auth.forgotPassword,
    { email }
  );
}

export async function getMe() {
  const res = await api.get<{ success: boolean; user: User }>(
    API_ENDPOINTS.auth.me
  );
  return res.user;
}

export async function updateProfile(
  payload:
    | FormData
    | { name?: string; phone?: string; password?: string; photo_url?: string }
) {
  return api.put<{ success: boolean; user: User; message?: string }>(
    API_ENDPOINTS.auth.profile,
    payload
  );
}

export async function logout() {
  return api.post<{ success: boolean }>(API_ENDPOINTS.auth.logout, {});
}

export async function deleteAccount() {
  return api.delete<{ success: boolean; message: string }>(
    API_ENDPOINTS.auth.deleteAccount
  );
}
