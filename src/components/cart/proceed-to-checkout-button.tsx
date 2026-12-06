"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ROUTES } from "@/lib/constants";

/**
 * "Proceed to Checkout" with motion: a light sweep runs across the button,
 * the arrow nudges on hover, and on click the arrow shoots out, a fill bar
 * runs along the bottom and the label switches while checkout opens.
 */
export function ProceedToCheckoutButton({ className = "" }: { className?: string }) {
  const [going, setGoing] = useState(false);

  return (
    <Link
      href={ROUTES.checkout}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        setGoing(true);
      }}
      aria-busy={going}
      className={`dm-shine group inline-flex items-center justify-center gap-2 rounded-full bg-[#186139] text-sm font-bold text-white shadow-[0_8px_20px_rgba(24,97,57,0.28)] transition-[translate,box-shadow,scale] duration-200 ease-[var(--ease-out)] hover:-translate-y-0.5 hover:shadow-[0_12px_26px_rgba(24,97,57,0.34)] active:translate-y-0 active:scale-[0.97] ${className}`}
    >
      <span className="transition-opacity duration-200">
        {going ? "Opening checkout" : "Proceed to Checkout"}
      </span>
      {going ? (
        <span className="flex items-center gap-1" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="h-1.5 w-1.5 rounded-full bg-white"
              style={{ animation: `dm-bob 0.7s ease-in-out ${i * 0.12}s infinite` }}
            />
          ))}
        </span>
      ) : (
        <ArrowRight
          aria-hidden="true"
          className="h-4 w-4 group-hover:[animation:dm-arrow-nudge_0.8s_ease-in-out_infinite]"
        />
      )}
      {going && (
        <span
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[3px] origin-left bg-white/70"
          style={{ animation: "dm-fill 1.2s cubic-bezier(.3,.6,.4,1) forwards" }}
        />
      )}
    </Link>
  );
}
