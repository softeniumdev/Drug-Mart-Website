import { api } from "./client";
import { API_ENDPOINTS } from "./endpoints";
import type { User } from "@/types";

interface AuthResponse {
  success: boolean;
  token: string;
  user: User;
  message?: string;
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

export async function getMe() {
  const res = await api.get<{ success: boolean; user: User }>(API_ENDPOINTS.auth.me);
  return res.user;
}

export async function logout() {
  return api.post<{ success: boolean }>(API_ENDPOINTS.auth.logout, {});
}

export async function deleteAccount() {
  return api.delete<{ success: boolean; message: string }>(
    API_ENDPOINTS.auth.deleteAccount
  );
}
