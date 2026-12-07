"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { PhoneAuthPanel } from "@/components/auth/phone-auth-panel";
import { ROUTES } from "@/lib/constants";

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect") || ROUTES.home;

  return (
    <div className="flex min-h-[calc(100vh-120px)] w-full items-center justify-center bg-[#FBFBFB] px-4 py-10">
      <div className="w-full max-w-md rounded-[28px] border border-[#F0F0F0] bg-white p-7 shadow-[0_6px_28px_rgba(0,0,0,0.04)] sm:p-9">
        <PhoneAuthPanel
          title="Quick Phone Sign-In"
          subtitle="No account form or password needed — enter your mobile number to get a 6-digit SMS code."
          onSuccess={() => router.push(redirectTo)}
        />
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
