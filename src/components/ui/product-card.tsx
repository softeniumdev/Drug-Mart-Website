"use client";

import { playAddToCartAnimation } from "@/lib/cart-fly-animation";

import { useState } from "react";
import Link from "next/link";
import { Heart, ShoppingCart, Check } from "lucide-react";
import {
  productDtoToCartProduct,
  type ProductDto,
} from "@/models/product.model";
import { LoginPromptModal } from "@/components/auth/login-prompt-modal";
import { useCartStore } from "@/stores/cart-store";
import { useFavoritesStore } from "@/stores/favorites-store";
import { useAuthStore } from "@/stores/auth-store";
import { BRAND_COLORS } from "@/lib/theme";

interface ProductCardProps {
  product: ProductDto;
  showInStock?: boolean;
}

export function ProductCard({
  product,
  showInStock = true,
}: ProductCardProps) {
  const [loginPromptOpen, setLoginPromptOpen] = useState(false);

  // Select only this product's state so one cart/favorite change doesn't re-render every card.
  const matchingCartItem = useCartStore((s) =>
    s.items.find((item) => item.productId === product.id)
  );
  const addItem = useCartStore((s) => s.addItem);
  const removeItem = useCartStore((s) => s.removeItem);

  const isFavorite = useFavoritesStore((s) => s.favoriteIds.includes(product.id));
  const toggleFavorite = useFavoritesStore((s) => s.toggleFavorite);
  const isLoggedIn = useAuthStore((s) => Boolean(s.token || s.user));

  const isInCart = Boolean(matchingCartItem);

  function handleCartToggle(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!product.inStock) return;

    if (!isLoggedIn) {
      setLoginPromptOpen(true);
      return;
    }

    if (matchingCartItem) {
      removeItem(matchingCartItem.cartKey);
    } else {
      addItem(productDtoToCartProduct(product), { quantity: 1 });
      const card = (e.currentTarget as HTMLElement).closest("a");
      playAddToCartAnimation({
        imageEl: card?.querySelector("img") ?? null,
        fallbackEl: e.currentTarget as HTMLElement,
      });
    }
  }

  function handleFavoriteToggle(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    toggleFavorite(product.id);
  }

  return (
    <Link
      href={product.href}
      className="group flex flex-col rounded-[24px] border border-[#F1F1F3] bg-white p-2.5 shadow-[0_4px_14px_rgba(0,0,0,0.04)] transition-[translate,border-color,box-shadow] duration-200 ease-[var(--ease-out)] hover:-translate-y-0.5 hover:border-[#186139]/30 hover:shadow-[0_10px_24px_rgba(24,97,57,0.08)]"
    >
      {/* Top Image Container with Badges */}
      <div className="relative flex h-44 w-full items-center justify-center overflow-hidden rounded-[18px] bg-[#F6F7FA] p-2 sm:h-48">
        {product.resolvedImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.resolvedImageUrl}
            alt={product.name}
            className="h-full w-full object-contain transition-transform duration-300 ease-[var(--ease-out)] group-hover:scale-[1.03]"
            loading="lazy"
            decoding="async"
          />
        ) : (
          <span className="text-xs font-medium text-[#767A7D]">No Image</span>
        )}

        {/* Top-Left Pill Badge (Stock Status) */}
        {showInStock && (
          <span
            className="absolute left-2 top-2 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold tracking-tight shadow-[0_2px_6px_rgba(0,0,0,0.05)]"
            style={{
              color: product.inStock ? "#1E222B" : BRAND_COLORS.danger,
            }}
          >
            {product.inStock ? "In Stock" : product.stockStatus || "Out of Stock"}
          </span>
        )}

        {/* Top-Right Heart Button (Favorites Toggle) */}
        <button
          type="button"
          onClick={handleFavoriteToggle}
          aria-label={
            isFavorite ? "Remove from favorites" : "Add to favorites"
          }
          className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white shadow-[0_2px_8px_rgba(0,0,0,0.08)] transition-transform active:scale-90"
        >
          <Heart
            className="h-4 w-4 text-[#E53935]"
            fill={isFavorite ? "#E53935" : "none"}
            strokeWidth={2}
          />
        </button>
      </div>

      {/* Bottom Content: Name, Price, and Circular Cart Button */}
      <div className="mt-2.5 flex items-center justify-between gap-2 px-0.5">
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-1 text-sm font-bold leading-snug text-[#1A1C1E]">
            {product.name}
          </h3>
          <p
            className="mt-0.5 line-clamp-1 text-base font-bold leading-tight tabular-nums"
            style={{ color: BRAND_COLORS.primaryGreen }}
          >
            {product.formattedPrice}
          </p>
        </div>

        <button
          type="button"
          onClick={handleCartToggle}
          disabled={!product.inStock}
          aria-label={isInCart ? "Remove from cart" : "Add to cart"}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white shadow-[0_3px_8px_rgba(0,0,0,0.16)] transition-[scale,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.92] disabled:cursor-not-allowed disabled:opacity-40"
          style={{
            backgroundColor: isInCart
              ? BRAND_COLORS.primaryGreen
              : "#111111",
          }}
        >
          {isInCart ? (
            <Check className="h-4 w-4" strokeWidth={2.5} />
          ) : (
            <ShoppingCart className="h-4 w-4" strokeWidth={2.2} />
          )}
        </button>
      </div>

      <LoginPromptModal
        isOpen={loginPromptOpen}
        onClose={() => setLoginPromptOpen(false)}
      />
    </Link>
  );
}
