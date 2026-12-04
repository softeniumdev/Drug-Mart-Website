"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Camera } from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";
import {
  fetchMyPrescriptions,
  uploadPrescription,
} from "@/services/api/orders";
import type { PrescriptionDto } from "@/models/prescription.model";
import { ROUTES } from "@/lib/constants";
import { BRAND_COLORS } from "@/lib/theme";

interface SelectedFile {
  file: File;
  previewUrl: string;
}

export default function PrescriptionsPage() {
  const router = useRouter();
  const token = useAuthStore((s) => s.token);

  const [activeTab, setActiveTab] = useState<"upload" | "history">("upload");
  const [selectedFiles, setSelectedFiles] = useState<SelectedFile[]>([]);
  const [instructions, setInstructions] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const [history, setHistory] = useState<PrescriptionDto[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const loadHistory = useCallback(async () => {
    if (!token) return;
    setIsLoadingHistory(true);
    try {
      const models = await fetchMyPrescriptions();
      setHistory(models.map((m) => m.toDto()));
    } catch {
      // Handle gracefully
    } finally {
      setIsLoadingHistory(false);
    }
  }, [token]);

  useEffect(() => {
    if (activeTab === "history") {
      loadHistory();
    }
  }, [activeTab, loadHistory]);

  function handleFilesAdded(files: FileList | null) {
    if (!files || files.length === 0) return;
    const remainingSlots = Math.max(0, 5 - selectedFiles.length);
    const toAdd = Array.from(files)
      .slice(0, remainingSlots)
      .map((file) => ({
        file,
        previewUrl: URL.createObjectURL(file),
      }));
    setSelectedFiles((prev) => [...prev, ...toAdd]);
    setSubmitError(null);
    setSubmitSuccess(false);
  }

  function handleRemoveFile(index: number) {
    setSelectedFiles((prev) => {
      const target = prev[index];
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, i) => i !== index);
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (selectedFiles.length === 0) {
      setSubmitError("Please upload at least one prescription image.");
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const formData = new FormData();
      selectedFiles.forEach((item) => {
        formData.append("images", item.file);
      });
      if (selectedFiles[0]) {
        formData.append("image", selectedFiles[0].file);
      }
      if (instructions.trim()) {
        formData.append("notes", instructions.trim());
        formData.append("instructions", instructions.trim());
      }

      await uploadPrescription(formData);
      selectedFiles.forEach((f) => URL.revokeObjectURL(f.previewUrl));
      setSelectedFiles([]);
      setInstructions("");
      setSubmitSuccess(true);
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Could not upload prescription. Please ensure you are logged in."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen w-full bg-[#FBFBFB] px-4 py-6 sm:px-6 lg:px-10">
      <div className="mx-auto w-full max-w-4xl space-y-6">
        {/* Top Header matching Mobile UploadScreen */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => router.back()}
              aria-label="Go back"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-[0_2px_6px_rgba(0,0,0,0.12)] transition hover:bg-[#EBF9E6]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/icons/back-arrow.svg" alt="" className="h-5 w-5" />
            </button>
            <h1 className="text-lg font-extrabold tracking-[0.08em] text-[#212121] sm:text-xl">
              PRESCRIPTION UPLOAD
            </h1>
          </div>

          {/* Toggle Upload / History */}
          <div className="inline-flex rounded-full bg-white p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setActiveTab("upload")}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                activeTab === "upload"
                  ? "bg-[#186139] text-white"
                  : "text-[#666666] hover:text-[#212121]"
              }`}
            >
              Upload Rx
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("history")}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                activeTab === "history"
                  ? "bg-[#186139] text-white"
                  : "text-[#666666] hover:text-[#212121]"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icons/prescription-history.svg"
                alt=""
                className={`h-3.5 w-3.5 ${activeTab === "history" ? "brightness-0 invert" : ""}`}
              />
              <span>History</span>
            </button>
          </div>
        </div>

        {activeTab === "upload" ? (
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Hero Image (matching Mobile kVerifiedPrescriptionHero) */}
            <div className="flex justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/verified-prescription-hero.png"
                alt="Verified Medical Prescription"
                className="h-48 w-auto object-contain sm:h-60"
              />
            </div>

            {!token && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#186139]/25 bg-[#EBF9E6] px-4 py-3 text-sm text-[#186139]">
                <span className="font-semibold">
                  Please login to submit your prescription to a pharmacy branch.
                </span>
                <Link
                  href={ROUTES.login}
                  className="rounded-full bg-[#186139] px-4 py-1.5 text-xs font-bold text-white"
                >
                  Login
                </Link>
              </div>
            )}

            {/* Upload Prescription Option Cards (Camera + Gallery matching Mobile) */}
            <div>
              <h2 className="mb-3 text-sm font-semibold text-[#1B1A1F] sm:text-base">
                Upload Prescription
              </h2>
              <div className="grid grid-cols-2 gap-3.5">
                {/* Camera Card (Primary Green) */}
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="flex flex-col items-center justify-center rounded-[20px] bg-[#186139] p-5 text-center text-white shadow-sm transition hover:opacity-95 active:scale-[0.99]"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/15">
                    <Camera className="h-6 w-6 text-white" />
                  </div>
                  <span className="mt-3 text-sm font-bold sm:text-base">
                    Camera
                  </span>
                  <span className="mt-0.5 text-xs text-white/80">
                    Take a photo
                  </span>
                </button>
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => handleFilesAdded(e.target.files)}
                />

                {/* Gallery Card (White) */}
                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="flex flex-col items-center justify-center rounded-[20px] border border-[#EDEDED] bg-white p-5 text-center text-[#1B1A1F] shadow-xs transition hover:border-[#186139]/40 active:scale-[0.99]"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EBF9E6]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/icons/upload-gallery.svg"
                      alt=""
                      className="h-6 w-6"
                    />
                  </div>
                  <span className="mt-3 text-sm font-bold sm:text-base">
                    Gallery
                  </span>
                  <span className="mt-0.5 text-xs text-[#767A7D]">
                    Choose from gallery
                  </span>
                </button>
                <input
                  ref={galleryInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => handleFilesAdded(e.target.files)}
                />
              </div>
            </div>

            {/* Uploaded Images (x/5) */}
            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-sm font-semibold text-[#1B1A1F]">
                  Uploaded Images ({selectedFiles.length}/5)
                </span>
              </div>

              {selectedFiles.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#D1D5DB] bg-white p-6 text-center text-xs font-medium text-[#767A7D]">
                  No prescription images selected yet. You can upload up to 5
                  clear photos.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                  {selectedFiles.map((item, idx) => (
                    <div
                      key={idx}
                      className="relative h-28 overflow-hidden rounded-2xl border border-[#EDEDED] bg-white p-1.5"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.previewUrl}
                        alt={`Prescription ${idx + 1}`}
                        className="h-full w-full rounded-xl object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveFile(idx)}
                        aria-label="Remove image"
                        className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white shadow-sm"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src="/icons/delete-red.svg"
                          alt=""
                          className="h-3.5 w-3.5"
                        />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Special Instructions */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-[#1B1A1F]">
                Special Instructions (Optional)
              </label>
              <textarea
                rows={3}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Write medicine quantities, preferred brand, or delivery notes..."
                className="w-full rounded-2xl border border-[#E7E7E7] bg-white p-4 text-sm text-[#212121] outline-none placeholder:text-[#9CA3AF] focus:border-[#186139]"
              />
            </div>

            {submitError && (
              <p className="rounded-xl bg-red-50 px-4 py-2.5 text-xs font-semibold text-[#D32F2F]">
                {submitError}
              </p>
            )}

            {submitSuccess && (
              <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#EBF9E6] px-4 py-3 text-sm font-semibold text-[#186139]">
                <div className="flex items-center gap-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/icons/check-circle.svg"
                    alt=""
                    className="h-5 w-5"
                  />
                  <span>Prescription uploaded successfully!</span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("history")}
                  className="text-xs font-bold underline"
                >
                  View History
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-full py-3.5 text-sm font-bold text-white shadow-sm transition hover:opacity-95 disabled:opacity-50 sm:text-base"
              style={{ backgroundColor: BRAND_COLORS.primaryGreen }}
            >
              {isSubmitting
                ? "Uploading Prescription..."
                : "Submit Prescription"}
            </button>
          </form>
        ) : !token ? (
          <div className="rounded-[24px] bg-white p-10 text-center shadow-xs">
            <p className="text-base font-bold text-[#212121]">
              Login to View Prescription History
            </p>
            <Link
              href={ROUTES.login}
              className="mt-4 inline-block rounded-full bg-[#186139] px-6 py-2.5 text-sm font-bold text-white"
            >
              Login / Register
            </Link>
          </div>
        ) : isLoadingHistory ? (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-32 animate-pulse rounded-[18px] bg-white"
              />
            ))}
          </div>
        ) : history.length === 0 ? (
          <div className="rounded-[24px] bg-white p-10 text-center shadow-xs">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/prescription-clipboard.png"
              alt=""
              className="mx-auto h-24 w-24 object-contain"
            />
            <p className="mt-3 text-base font-bold text-[#212121]">
              No Prescriptions Uploaded Yet
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {history.map((rx) => (
              <div
                key={rx.id}
                className="flex min-h-[120px] overflow-hidden rounded-[18px] bg-white shadow-[0_2px_9px_rgba(224,224,224,0.3)]"
              >
                <div className="flex w-28 shrink-0 items-center justify-center bg-[#E6F4E2]/80 p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={
                      rx.resolvedImageUrl ||
                      "/images/prescription-clipboard.png"
                    }
                    alt={`Prescription ${rx.code}`}
                    className="h-24 w-24 rounded-xl object-cover"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-bold text-[#212121]">
                      Rx #{rx.code}
                    </span>
                    <span className="rounded-full bg-[#EBF9E6] px-2.5 py-0.5 text-[10px] font-bold text-[#186139]">
                      {rx.status}
                    </span>
                  </div>
                  <p className="line-clamp-2 text-xs text-[#666666]">
                    {rx.notes || rx.pharmacyName}
                  </p>
                  <span className="text-[11px] font-medium text-[#767A7D]">
                    {rx.formattedDate}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
