"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { BannerDto } from "@/models/banner.model";
import { ROUTES } from "@/lib/constants";
import { BRAND_COLORS } from "@/lib/theme";
import { AppButton } from "@/components/ui/button";

interface HomeBannerCarouselProps {
  banners: BannerDto[];
  autoPlayIntervalMs?: number;
}

export function HomeBannerCarousel({
  banners,
  autoPlayIntervalMs = 4500,
}: HomeBannerCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const count = banners.length;

  const goTo = useCallback(
    (index: number) => {
      if (count <= 0) return;
      setActiveIndex(((index % count) + count) % count);
    },
    [count]
  );

  const goNext = useCallback(() => goTo(activeIndex + 1), [activeIndex, goTo]);
  const goPrev = useCallback(() => goTo(activeIndex - 1), [activeIndex, goTo]);

  useEffect(() => {
    if (activeIndex >= count && count > 0) {
      setActiveIndex(0);
    }
  }, [activeIndex, count]);

  useEffect(() => {
    if (count <= 1 || isPaused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, autoPlayIntervalMs);
    return () => window.clearInterval(timer);
  }, [count, isPaused, autoPlayIntervalMs]);

  if (count === 0) {
    return null;
  }

  return (
    <section
      aria-label="Promotional Banners"
      className="relative w-full overflow-hidden border-b border-[#DCE8DC]"
      style={{
        animation: "dm-enter 700ms var(--ease-out) both",
        background:
          "linear-gradient(125deg, #F0F8F0 0%, #E7F4E8 48%, #DCEADC 100%)",
      }}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
        setIsPaused(true);
      }}
      onTouchEnd={(e) => {
        const startX = touchStartX.current;
        const endX = e.changedTouches[0]?.clientX ?? null;
        if (startX !== null && endX !== null) {
          const delta = startX - endX;
          if (Math.abs(delta) > 40) {
            if (delta > 0) goNext();
            else goPrev();
          }
        }
        touchStartX.current = null;
        setIsPaused(false);
      }}
    >
      {/* Subtle soft shadow/glow backdrop matching screenshot */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 top-1/2 h-80 w-80 -translate-y-1/2 rounded-full bg-[#186139]/10 blur-3xl sm:h-[420px] sm:w-[420px]"
      />

      {/* Slides Track */}
      <div
        className="flex transition-transform duration-500 ease-out"
        style={{ transform: `translateX(-${activeIndex * 100}%)` }}
      >
        {banners.map((banner, idx) => {
          const badge = banner.badgeText || "Your Trusted Pharmacy";
          const subtitle =
            banner.subtitle ||
            "Fast Delivery  •  Genuine Products  •  Best Prices";
          const ctaHref = banner.targetHref || ROUTES.products;

          return (
            <div
              key={banner.id || idx}
              className="w-full shrink-0 px-12 py-7 sm:px-16 sm:py-9 md:py-10 lg:px-20 lg:py-12"
            >
              <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-6 md:flex-row md:gap-10">
                {/* Left Side: Badge, Title, Subtitle, CTA Button */}
                <div className="w-full max-w-xl space-y-3 text-center md:w-1/2 md:space-y-4 md:text-left">
                  <span className="inline-block rounded-full bg-[#D8EED8] px-3.5 py-1 text-xs font-semibold text-[#186139] sm:text-sm">
                    {badge}
                  </span>

                  <h1 className="text-2xl font-extrabold leading-tight tracking-tight text-[#0D1B2A] sm:text-4xl lg:text-[42px]">
                    {banner.titlePrefix && (
                      <span>{banner.titlePrefix} </span>
                    )}
                    {banner.highlightTitle ? (
                      <span className="text-[#278B4A]">
                        {banner.highlightTitle}
                      </span>
                    ) : (
                      <span>{banner.title || "Get Medicines Online"}</span>
                    )}
                    {banner.titleSuffix && (
                      <span> {banner.titleSuffix}</span>
                    )}
                  </h1>

                  <p className="text-xs font-medium text-[#4B5563] sm:text-sm md:text-base">
                    {subtitle}
                  </p>

                  <div className="pt-1">
                    <AppButton href={ctaHref} size="md" pill showArrow>
                      {banner.buttonText || "Shop Now"}
                    </AppButton>
                  </div>
                </div>

                {/* Right Side: Transparent / Zoomed-out Banner Image directly on background */}
                <div className="flex w-full items-center justify-center md:w-1/2 md:justify-end">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={banner.resolvedImageUrl}
                    alt={banner.title || `Drug Mart Banner ${idx + 1}`}
                    className="max-h-[160px] w-auto max-w-full object-contain sm:max-h-[210px] md:max-h-[260px] lg:max-h-[300px]"
                    loading={idx === 0 ? "eager" : "lazy"}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Left / Right Navigation Arrows */}
      {count > 1 && (
        <>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous banner"
            className="absolute left-3 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-[#111827] shadow-sm backdrop-blur-sm transition hover:bg-white sm:left-5 sm:h-10 sm:w-10"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icons/chevron-left.svg"
              alt=""
              className="h-4 w-4 sm:h-5 sm:w-5"
            />
          </button>

          <button
            type="button"
            onClick={goNext}
            aria-label="Next banner"
            className="absolute right-3 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-[#111827] shadow-sm backdrop-blur-sm transition hover:bg-white sm:right-5 sm:h-10 sm:w-10"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icons/chevron-right.svg"
              alt=""
              className="h-4 w-4 sm:h-5 sm:w-5"
            />
          </button>
        </>
      )}

      {/* Bottom Pagination Dots */}
      {count > 1 && (
        <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 sm:bottom-4">
          {banners.map((banner, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={banner.id || idx}
                type="button"
                onClick={() => goTo(idx)}
                aria-label={`Go to banner ${idx + 1}`}
                aria-current={isActive ? "true" : "false"}
                className="h-2.5 w-2.5 rounded-full transition-[background-color,scale] duration-200"
                style={{
                  backgroundColor: isActive
                    ? BRAND_COLORS.primaryGreen
                    : "rgba(24, 97, 57, 0.28)",
                  transform: isActive ? "scale(1.1)" : "scale(1)",
                }}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
