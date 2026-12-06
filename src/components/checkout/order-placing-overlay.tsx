"use client";

import { useEffect, useState } from "react";
import { BAG_BACK_SVG, BAG_FRONT_SVG } from "@/lib/cart-fly-animation";

const STEPS = [
  "Checking your cart",
  "Confirming with the pharmacy",
  "Packing your medicines",
  "Assigning a rider",
];

// Items that keep dropping into the bag while the order is placed.
const DROPS = [
  { color: "#186139", x: "-70px", delay: "0s", shape: "capsule" },
  { color: "#F5B82E", x: "60px", delay: "0.55s", shape: "pill" },
  { color: "#2E9E5B", x: "-30px", delay: "1.1s", shape: "box" },
  { color: "#E57373", x: "80px", delay: "1.65s", shape: "capsule" },
];

function DropItem({ color, shape }: { color: string; shape: string }) {
  if (shape === "box") {
    return (
      <div
        className="h-7 w-9 rounded-md border-2 border-white shadow-md"
        style={{ background: color }}
      >
        <div className="mx-auto mt-1.5 h-1 w-5 rounded bg-white/80" />
      </div>
    );
  }
  if (shape === "pill") {
    return (
      <div
        className="h-7 w-7 rounded-full border-2 border-white shadow-md"
        style={{ background: color }}
      >
        <div className="mx-auto mt-[10px] h-[3px] w-4 rounded bg-white/80" />
      </div>
    );
  }
  return (
    <div className="flex h-5 w-10 overflow-hidden rounded-full border-2 border-white shadow-md">
      <div className="h-full w-1/2" style={{ background: color }} />
      <div className="h-full w-1/2 bg-[#F1F5F2]" />
    </div>
  );
}

/**
 * Full-screen "placing your order" animation: medicines drop into a Drug Mart
 * bag while the order steps tick off one by one.
 */
export function OrderPlacingOverlay({ open }: { open: boolean }) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!open) return;
    const id = window.setInterval(() => {
      setStep((s) => Math.min(s + 1, STEPS.length - 1));
    }, 700);
    return () => {
      window.clearInterval(id);
      setStep(0);
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Placing your order"
      className="dm-motion fixed inset-0 z-[9998] flex items-center justify-center bg-[#0F2A1B]/35 px-4 backdrop-blur-[3px]"
      style={{ animation: "dm-fade-in 220ms ease-out both" }}
    >
      <div
        className="w-full max-w-sm overflow-hidden rounded-[28px] bg-white shadow-[0_24px_60px_rgba(15,68,38,0.25)]"
        style={{ animation: "dm-card-in 380ms cubic-bezier(.2,.9,.3,1.1) both" }}
      >
        {/* Scene */}
        <div className="relative flex h-[250px] items-end justify-center overflow-hidden bg-gradient-to-b from-[#EBF9E6] to-white pb-4">
          <div className="absolute bottom-4 h-4 w-40 rounded-[50%] bg-[#0F4426]/15 blur-[2px]" />
          <div
            className="relative h-[185px] w-[160px]"
            style={{ animation: "dm-bob 2.2s ease-in-out infinite" }}
          >
            <div
              className="absolute inset-0 origin-bottom"
              style={{ animation: "dm-squash 0.55s ease-out infinite" }}
            >
              <div
                className="absolute inset-0 [&_svg]:h-full [&_svg]:w-full"
                dangerouslySetInnerHTML={{ __html: BAG_BACK_SVG }}
              />
              {DROPS.map((d, i) => (
                <div
                  key={i}
                  className="absolute left-[46%] top-[22%] -translate-x-1/2"
                  style={
                    {
                      "--dm-x": d.x,
                      animation: `dm-drop 2.2s cubic-bezier(.45,.05,.55,.95) ${d.delay} infinite both`,
                    } as React.CSSProperties
                  }
                >
                  <DropItem color={d.color} shape={d.shape} />
                </div>
              ))}
              <div
                className="absolute inset-0 [&_svg]:h-full [&_svg]:w-full"
                style={{ filter: "drop-shadow(0 10px 16px rgba(24,97,57,0.2))" }}
                dangerouslySetInnerHTML={{ __html: BAG_FRONT_SVG }}
              />
            </div>
          </div>
        </div>

        {/* Text + steps */}
        <div className="px-6 pb-6 pt-2">
          <h2 className="text-center text-lg font-extrabold text-[#1B1A1F]">
            Placing your order
          </h2>
          <p className="mt-1 text-center text-xs font-medium text-[#747272]">
            Please don&apos;t close this page.
          </p>

          <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[#EEF3EF]">
            <div
              className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#186139] to-[#2E9E5B]"
              style={{ animation: "dm-progress 3.2s cubic-bezier(.3,.6,.4,1) forwards" }}
            />
          </div>

          <ul className="mt-4 space-y-2.5">
            {STEPS.map((label, i) => {
              const done = i < step;
              const current = i === step;
              return (
                <li
                  key={label}
                  className={`flex items-center gap-3 text-sm transition-colors duration-300 ${
                    done || current ? "text-[#1B1A1F]" : "text-[#B4B7B9]"
                  }`}
                >
                  <span
                    className={`relative flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-[background-color,border-color] duration-300 ${
                      done
                        ? "border-[#186139] bg-[#186139]"
                        : current
                          ? "border-[#186139] bg-white"
                          : "border-[#E2E5E3] bg-white"
                    }`}
                  >
                    {done ? (
                      <svg
                        viewBox="0 0 24 24"
                        className="h-3.5 w-3.5"
                        fill="none"
                        stroke="#fff"
                        strokeWidth="3.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        style={{ animation: "dm-pop 260ms ease-out both" }}
                      >
                        <path d="M5 12.5l4.5 4.5L19 7.5" />
                      </svg>
                    ) : current ? (
                      <>
                        <span className="h-2 w-2 rounded-full bg-[#186139]" />
                        <span
                          className="absolute inset-0 rounded-full border-2 border-[#186139]"
                          style={{ animation: "dm-ring 1.1s ease-out infinite" }}
                        />
                      </>
                    ) : null}
                  </span>
                  <span className={current ? "font-bold" : "font-medium"}>{label}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}

/** Confetti-style burst shown behind the success illustration. */
export function SuccessBurst() {
  const pieces = Array.from({ length: 14 }, (_, i) => {
    const angle = (i / 14) * Math.PI * 2;
    const dist = 90 + (i % 3) * 22;
    return {
      bx: `${Math.round(Math.cos(angle) * dist)}px`,
      by: `${Math.round(Math.sin(angle) * dist)}px`,
      color: ["#186139", "#8FCB9F", "#F5B82E", "#2E9E5B", "#E57373"][i % 5],
      round: i % 2 === 0,
      delay: `${(i % 4) * 40}ms`,
    };
  });
  return (
    <div className="dm-motion pointer-events-none absolute left-1/2 top-1/2" aria-hidden="true">
      {pieces.map((p, i) => (
        <span
          key={i}
          className={`absolute h-2.5 w-2.5 ${p.round ? "rounded-full" : "rounded-[2px]"}`}
          style={
            {
              background: p.color,
              "--dm-bx": p.bx,
              "--dm-by": p.by,
              animation: `dm-burst 900ms cubic-bezier(.2,.8,.3,1) ${p.delay} both`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
