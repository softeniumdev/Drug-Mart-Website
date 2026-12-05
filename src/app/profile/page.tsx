"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, LogOut, Trash2, TriangleAlert } from "lucide-react";
import { deleteAccount, getMe, logout, updateProfile } from "@/services/api/auth";
import { useCartStore } from "@/stores/cart-store";
import { useAuthStore } from "@/stores/auth-store";
import { resolveMediaUrl, ROUTES } from "@/lib/constants";
import { BRAND_COLORS } from "@/lib/theme";

export default function ProfilePage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);
  const updateUser = useAuthStore((s) => s.updateUser);
  const clearAuth = useAuthStore((s) => s.clearAuth);

  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");

  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [avatarLoadError, setAvatarLoadError] = useState(false);

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const clearCart = useCartStore((s) => s.clearCart);

  const photoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!token) return;
    getMe()
      .then((freshUser) => {
        if (freshUser) {
          updateUser(freshUser);
          setName(freshUser.name || "");
          setPhone(freshUser.phone || "");
          setAvatarLoadError(false);
        }
      })
      .catch(() => {});
  }, [token, updateUser]);

  useEffect(() => {
    if (user) {
      setName((prev) => prev || user.name || "");
      setPhone((prev) => prev || user.phone || "");
    }
  }, [user]);

  function handlePhotoSelected(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
    setAvatarLoadError(false);
    setError(null);
    setSuccessMessage(null);
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError("Name cannot be empty.");
      return;
    }

    setIsSaving(true);
    setError(null);
    setSuccessMessage(null);

    try {
      let res;
      if (photoFile) {
        const formData = new FormData();
        formData.append("name", name.trim());
        formData.append("phone", phone.trim());
        formData.append("photo", photoFile);
        res = await updateProfile(formData);
      } else {
        res = await updateProfile({
          name: name.trim(),
          phone: phone.trim(),
        });
      }

      if (res.success && res.user) {
        updateUser(res.user);
        setName(res.user.name || "");
        setPhone(res.user.phone || "");
        setPhotoFile(null);
        setAvatarLoadError(false);
        if (photoPreview) {
          URL.revokeObjectURL(photoPreview);
          setPhotoPreview(null);
        }
        setSuccessMessage(res.message || "Profile updated successfully!");
      } else {
        setError(res.message || "Could not update profile.");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update profile."
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleLogout() {
    try {
      await logout();
    } catch {
      // Clear local auth state even if server logout call fails
    }
    clearAuth();
    router.push(ROUTES.home);
  }

  async function handleDeleteAccount() {
    if (deleteConfirmText.trim().toUpperCase() !== "DELETE") {
      setDeleteError('Please type "DELETE" to confirm.');
      return;
    }
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await deleteAccount();
      clearCart();
      clearAuth();
      router.push(ROUTES.home);
    } catch (err) {
      setDeleteError(
        err instanceof Error
          ? err.message
          : "Could not delete your account. Please try again."
      );
      setIsDeleting(false);
    }
  }

  const avatarSrc =
    photoPreview || (user?.photo_url ? resolveMediaUrl(user.photo_url) : "");

  return (
    <div className="min-h-screen w-full bg-[#F7F6F4] px-4 py-6 sm:px-6 lg:px-10">
      <div className="mx-auto w-full max-w-3xl space-y-6">
        {/* Top Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => router.back()}
              aria-label="Go back"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-xs transition hover:bg-[#EBF9E6]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/icons/back-arrow.svg" alt="" className="h-5 w-5" />
            </button>
            <h1 className="text-lg font-extrabold tracking-wide text-[#212121] sm:text-xl">
              MY PROFILE
            </h1>
          </div>

          {token && (
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-[#D32F2F] shadow-xs transition hover:bg-red-50 sm:text-sm"
            >
              <LogOut className="h-4 w-4" />
              <span>Logout</span>
            </button>
          )}
        </div>

        {!token ? (
          <div className="flex flex-col items-center justify-center rounded-[24px] bg-white px-6 py-16 text-center shadow-[0_2px_9px_rgba(224,224,224,0.3)]">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#EBF9E6]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/icons/profile-edit.svg" alt="" className="h-9 w-9" />
            </div>
            <h2 className="mt-5 text-xl font-bold text-[#212121]">
              Login to Manage Your Profile
            </h2>
            <p className="mt-1.5 max-w-sm text-sm text-[#666666]">
              Sign in to update your name, phone number, and profile photo.
            </p>
            <Link
              href={`${ROUTES.login}?redirect=${encodeURIComponent(ROUTES.profile)}`}
              className="mt-6 rounded-full bg-[#186139] px-7 py-3 text-sm font-bold text-white transition hover:opacity-95"
            >
              Login / Register
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Avatar & Summary Card */}
            <div className="flex flex-col items-center gap-4 rounded-[24px] bg-white p-6 text-center shadow-[0_2px_9px_rgba(224,224,224,0.3)] sm:flex-row sm:text-left">
              <div className="relative">
                <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-2 border-[#EBF9E6] bg-[#EBF9E6] text-3xl font-extrabold text-[#186139]">
                  {avatarSrc && !avatarLoadError ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={avatarSrc}
                      alt={user?.name || "Profile"}
                      className="h-full w-full object-cover"
                      onError={() => setAvatarLoadError(true)}
                    />
                  ) : (
                    <span>{(user?.name || "U").slice(0, 1).toUpperCase()}</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  aria-label="Change profile photo"
                  className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border border-[#EDEDED] bg-white shadow-sm transition hover:scale-105"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/icons/edit-green.svg"
                    alt=""
                    className="h-4 w-4"
                  />
                </button>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handlePhotoSelected(e.target.files)}
                />
              </div>

              <div className="min-w-0 flex-1">
                <h2 className="truncate text-xl font-extrabold text-[#212121]">
                  {user?.name || "Customer"}
                </h2>
                <p className="truncate text-sm font-medium text-[#666666]">
                  {user?.email}
                </p>
                {user?.user_code && (
                  <span className="mt-2 inline-block rounded-full bg-[#EBF9E6] px-3 py-0.5 text-xs font-bold text-[#186139]">
                    {user.user_code}
                  </span>
                )}
              </div>
            </div>

            {/* Edit Profile Form */}
            <form
              onSubmit={handleSaveProfile}
              className="space-y-4 rounded-[24px] bg-white p-6 shadow-[0_2px_9px_rgba(224,224,224,0.3)]"
            >
              <div className="flex items-center gap-2 border-b border-[#F2F2F2] pb-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/icons/profile-edit.svg"
                  alt=""
                  className="h-5 w-5"
                />
                <h3 className="text-base font-bold text-[#212121]">
                  Edit Profile Details
                </h3>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#4B5563]">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full rounded-2xl border border-[#E5E7EB] bg-[#FAFAFA] px-4 py-3 text-sm text-[#212121] outline-none focus:border-[#186139] focus:bg-white"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#4B5563]">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="03XX-XXXXXXX"
                    className="w-full rounded-2xl border border-[#E5E7EB] bg-[#FAFAFA] px-4 py-3 text-sm text-[#212121] outline-none focus:border-[#186139] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#4B5563]">
                  Email Address
                </label>
                <input
                  type="email"
                  value={user?.email || ""}
                  disabled
                  className="w-full cursor-not-allowed rounded-2xl border border-[#E5E7EB] bg-[#F3F4F6] px-4 py-3 text-sm text-[#6B7280]"
                />
              </div>

              {error && (
                <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-[#D32F2F]">
                  {error}
                </p>
              )}

              {successMessage && (
                <div className="flex items-center gap-2 rounded-xl bg-[#EBF9E6] px-3.5 py-2.5 text-xs font-semibold text-[#186139]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/icons/check-circle.svg"
                    alt=""
                    className="h-4 w-4"
                  />
                  <span>{successMessage}</span>
                </div>
              )}

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSaving}
                  className="w-full rounded-full py-3.5 text-sm font-bold text-white shadow-sm transition hover:opacity-95 active:scale-[0.99] disabled:opacity-60 sm:text-base"
                  style={{ backgroundColor: BRAND_COLORS.primaryGreen }}
                >
                  {isSaving ? "Saving Changes..." : "Save & Update Profile"}
                </button>
              </div>
            </form>
          </div>
        )}

        {user && (
          <div className="rounded-[24px] border border-red-100 bg-white p-5 shadow-[0_2px_9px_rgba(224,224,224,0.3)] sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-sm font-bold text-[#1B1A1F] sm:text-base">
                  Delete Account
                </h2>
                <p className="mt-1 text-xs text-[#666666]">
                  Permanently delete your Drug Mart account and personal data.
                  This cannot be undone.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDeleteConfirmText("");
                  setDeleteError(null);
                  setIsDeleteOpen(true);
                }}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-[#D32F2F] px-5 py-2.5 text-xs font-bold text-[#D32F2F] transition hover:bg-red-50 sm:text-sm"
              >
                <Trash2 className="h-4 w-4" />
                Delete Account
              </button>
            </div>
          </div>
        )}
      </div>

      {isDeleteOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-account-title"
        >
          <div className="w-full max-w-md rounded-[24px] bg-white p-6 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-[#D32F2F]">
                <TriangleAlert className="h-5 w-5" />
              </div>
              <div>
                <h3
                  id="delete-account-title"
                  className="text-base font-bold text-[#1B1A1F]"
                >
                  Delete your account?
                </h3>
                <p className="mt-1 text-sm text-[#666666]">
                  Your profile, saved addresses and login will be removed
                  permanently. Type <strong>DELETE</strong> to confirm.
                </p>
              </div>
            </div>

            <input
              type="text"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="DELETE"
              autoFocus
              className="mt-4 h-11 w-full rounded-xl border border-[#E2E8E2] bg-[#FAFBF9] px-3.5 text-sm font-semibold text-[#212121] outline-none focus:border-[#D32F2F] focus:ring-2 focus:ring-[#D32F2F]/15"
            />

            {deleteError && (
              <p className="mt-3 rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-[#D32F2F]">
                {deleteError}
              </p>
            )}

            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => setIsDeleteOpen(false)}
                disabled={isDeleting}
                className="flex-1 rounded-full border border-[#E5E7EB] py-3 text-sm font-bold text-[#4B5563] transition hover:bg-[#F7F6F4] disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleDeleteAccount()}
                disabled={isDeleting}
                className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#D32F2F] py-3 text-sm font-bold text-white transition hover:opacity-95 disabled:opacity-60"
              >
                {isDeleting && <Loader2 className="h-4 w-4 animate-spin" />}
                {isDeleting ? "Deleting..." : "Delete Permanently"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
