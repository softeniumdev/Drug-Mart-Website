"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Heart } from "lucide-react";
import {
  productDtoToCartProduct,
  type ProductDto,
} from "@/models/product.model";
import { ProductCard } from "@/components/ui/product-card";
import { LoginPromptModal } from "@/components/auth/login-prompt-modal";
import { useCartStore } from "@/stores/cart-store";
import { useFavoritesStore } from "@/stores/favorites-store";
import { useAuthStore } from "@/stores/auth-store";
import { BRAND_COLORS } from "@/lib/theme";
import { formatPKR, ROUTES } from "@/lib/constants";

interface ProductDetailViewProps {
  product: ProductDto;
  relatedProducts: ProductDto[];
}

export function ProductDetailView({
  product,
  relatedProducts,
}: ProductDetailViewProps) {
  const router = useRouter();
  const [quantity, setQuantity] = useState(1);
  const [loginPromptOpen, setLoginPromptOpen] = useState(false);

  const hasStripsOption =
    product.unit.toLowerCase() === "box" && product.stripsPerBox > 1;
  const [purchaseUnit, setPurchaseUnit] = useState<"Box" | "Strip">("Box");

  const items = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const favoriteIds = useFavoritesStore((s) => s.favoriteIds);
  const toggleFavorite = useFavoritesStore((s) => s.toggleFavorite);
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);

  const isFavorite = favoriteIds.includes(product.id);
  const totalCartCount = items.reduce((sum, item) => sum + item.quantity, 0);

  const isStripSelected = hasStripsOption && purchaseUnit === "Strip";
  const effectiveUnitPrice =
    isStripSelected && product.stripsPerBox > 0
      ? product.effectivePrice / product.stripsPerBox
      : product.effectivePrice;

  const selectedUnitLabel = isStripSelected
    ? "Strip"
    : product.unit || "Unit";

  const cartItem = items.find(
    (item) =>
      item.productId === product.id &&
      (!hasStripsOption ||
        item.selectedUnit.toLowerCase() === selectedUnitLabel.toLowerCase())
  );
  const isInCart = Boolean(cartItem);
  const displayQuantity = cartItem ? cartItem.quantity : quantity;

  const totalPrice = effectiveUnitPrice * displayQuantity;
  const formattedTotalPrice = formatPKR(totalPrice);
  const formattedUnitPrice = formatPKR(effectiveUnitPrice);

  function handleDecreaseQuantity() {
    if (cartItem) {
      if (cartItem.quantity <= 1) {
        setQuantity(1);
      }
      updateQuantity(cartItem.cartKey, cartItem.quantity - 1);
      return;
    }
    setQuantity((q) => Math.max(1, q - 1));
  }

  function handleIncreaseQuantity() {
    if (cartItem) {
      updateQuantity(cartItem.cartKey, cartItem.quantity + 1);
      return;
    }
    setQuantity((q) => q + 1);
  }

  function handleAddToCart() {
    if (!product.inStock) return;
    if (!token && !user) {
      setLoginPromptOpen(true);
      return;
    }
    if (cartItem) {
      router.push(ROUTES.cart);
      return;
    }
    addItem(productDtoToCartProduct(product), {
      quantity,
      selectedUnit: selectedUnitLabel,
    });
  }

  const descriptionText =
    product.description ||
    `${product.name} — authentic healthcare product available at Drug Mart Pharmacy.`;

  return (
    <div className="min-h-screen w-full bg-[#F7F6F4] px-4 py-6 sm:px-6 lg:px-10">
      <div className="mx-auto w-full max-w-6xl space-y-6">
        {/* Top App Bar matching Mobile ProductDetailScreen */}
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
            <h1 className="text-base font-extrabold tracking-wide text-[#212121] sm:text-lg">
              PRODUCT DETAILS
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => toggleFavorite(product.id)}
              aria-label={
                isFavorite ? "Remove from favorites" : "Add to favorites"
              }
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-xs transition active:scale-90"
            >
              <Heart
                className="h-5 w-5 text-[#E53935]"
                fill={isFavorite ? "#E53935" : "none"}
              />
            </button>

            <Link
              href={ROUTES.cart}
              aria-label="Open Cart"
              className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-xs transition hover:bg-[#EBF9E6]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/icons/mobile-cart.svg" alt="" className="h-5 w-5" />
              {totalCartCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#186139] px-1 text-[10px] font-bold text-white">
                  {totalCartCount}
                </span>
              )}
            </Link>
          </div>
        </div>

        {/* Main 2-Column Responsive Layout (Mobile stacked, Desktop side-by-side) */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Hero Image Card (matching ProductDetailHeaderCard) */}
          <div className="lg:col-span-5">
            <div className="flex h-72 w-full items-center justify-center rounded-[24px] bg-white p-6 shadow-[0_2px_9px_rgba(224,224,224,0.3)] sm:h-80 lg:h-96">
              {product.resolvedImageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={product.resolvedImageUrl}
                  alt={product.name}
                  className="max-h-full w-auto max-w-full object-contain"
                />
              ) : (
                <span className="text-sm font-medium text-[#767A7D]">
                  No Image Available
                </span>
              )}
            </div>
          </div>

          {/* Right: Title, Brand, Price, Badges, Unit Toggle, Quantity & Cart */}
          <div className="flex flex-col justify-between space-y-5 lg:col-span-7">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                {product.categoryName && (
                  <Link
                    href={`${ROUTES.products}?category=${encodeURIComponent(product.categoryId)}`}
                    className="rounded-full bg-[#EBF9E6] px-3 py-1 text-xs font-semibold text-[#186139]"
                  >
                    {product.categoryName}
                  </Link>
                )}
                <span
                  className="rounded-full px-3 py-1 text-xs font-semibold"
                  style={{
                    backgroundColor: product.inStock ? "#EBF9E6" : "#FDECEC",
                    color: product.inStock
                      ? BRAND_COLORS.primaryGreen
                      : BRAND_COLORS.danger,
                  }}
                >
                  {product.inStock ? "In Stock" : "Out of Stock"}
                </span>
              </div>

              <h2 className="text-2xl font-bold leading-snug text-[#212121] sm:text-[28px]">
                {product.name}
              </h2>

              <p className="text-base font-semibold text-[#666666] sm:text-lg">
                Brand: {product.brandName}
              </p>

              <p
                className="text-2xl font-bold"
                style={{ color: BRAND_COLORS.primaryGreen }}
              >
                {formattedTotalPrice}
                {quantity > 1 && (
                  <span className="ml-2 text-xs font-medium text-[#767A7D]">
                    ({formattedUnitPrice} / {selectedUnitLabel})
                  </span>
                )}
              </p>

              {product.requiresPrescription && (
                <div className="inline-flex items-center gap-2 rounded-[10px] bg-[#EBF9E6] px-3 py-1.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/icons/prescription-badge.svg"
                    alt=""
                    className="h-4 w-4"
                  />
                  <span className="text-xs font-semibold text-[#186139]">
                    Prescription Required
                  </span>
                </div>
              )}

              {/* Box / Strip Selector when unit is Box and stripsPerBox > 1 */}
              {hasStripsOption && (
                <div className="pt-2">
                  <p className="mb-2 text-xs font-bold uppercase tracking-wide text-[#666666]">
                    Select Pack Option
                  </p>
                  <div className="inline-flex rounded-full bg-white p-1 shadow-xs">
                    {(["Box", "Strip"] as const).map((option) => {
                      const active = purchaseUnit === option;
                      return (
                        <button
                          key={option}
                          type="button"
                          onClick={() => setPurchaseUnit(option)}
                          className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                            active
                              ? "bg-[#186139] text-white"
                              : "text-[#666666] hover:text-[#212121]"
                          }`}
                        >
                          {option === "Box"
                            ? `Full Box (${product.stripsPerBox} Strips)`
                            : "Per Strip"}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Quantity Pill + Add to Cart CTA matching ProductQuantityCard */}
            <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center">
              <div className="flex h-[52px] w-44 items-center justify-between rounded-full border border-[#F4F4F4] bg-white px-1.5 shadow-[0_2px_9px_rgba(207,207,207,0.25)]">
                <button
                  type="button"
                  onClick={handleDecreaseQuantity}
                  aria-label="Decrease quantity"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FEFEFE] text-xl font-semibold text-[#787877] shadow-[0_2px_6px_rgba(207,207,207,0.3)] transition active:scale-95"
                >
                  −
                </button>
                <span className="text-lg font-semibold text-[#787877]">
                  {displayQuantity}
                </span>
                <button
                  type="button"
                  onClick={handleIncreaseQuantity}
                  aria-label="Increase quantity"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FEFEFE] text-xl font-semibold text-[#787877] shadow-[0_2px_6px_rgba(207,207,207,0.3)] transition active:scale-95"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                onClick={handleAddToCart}
                disabled={!product.inStock}
                className={`flex h-[52px] flex-1 items-center justify-center gap-2.5 rounded-full px-6 text-sm font-bold shadow-sm transition active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 sm:text-base ${
                  isInCart
                    ? "border-2 border-[#186139] bg-[#EBF9E6] text-[#186139] hover:bg-[#DCEADC]"
                    : "bg-[#186139] text-white hover:opacity-95"
                }`}
              >
                {!product.inStock ? (
                  <span>Out of Stock</span>
                ) : isInCart ? (
                  <>
                    <Check className="h-5 w-5 shrink-0" strokeWidth={2.5} />
                    <span>Added to Cart • View Cart</span>
                  </>
                ) : (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/icons/mobile-cart.svg"
                      alt=""
                      className="h-5 w-5 brightness-0 invert"
                    />
                    <span>Add to Cart • {formattedTotalPrice}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        <LoginPromptModal
          isOpen={loginPromptOpen}
          onClose={() => setLoginPromptOpen(false)}
        />

        {/* Info Section Cards (Description & Dosage / Formula) matching ProductInfoSectionCard */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-[24px] bg-white p-5 shadow-[0_2px_9px_rgba(224,224,224,0.3)]">
            <h3 className="text-base font-semibold text-[#1B1A1F]">
              Product Description
            </h3>
            <p className="mt-3 text-sm font-medium leading-relaxed text-[#7C7979]">
              {descriptionText}
            </p>
          </div>

          <div className="rounded-[24px] bg-white p-5 shadow-[0_2px_9px_rgba(224,224,224,0.3)]">
            <h3 className="text-base font-semibold text-[#1B1A1F]">
              Dosage &amp; Usage
            </h3>
            <ul className="mt-3 space-y-2">
              {product.dosageList.map((point, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-sm font-medium leading-relaxed text-[#7C7979]"
                >
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#7C7979]" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Related Products Section */}
        {relatedProducts.length > 0 && (
          <section className="pt-2">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#212121] sm:text-xl">
                Related Products
              </h3>
              {product.categoryId && (
                <Link
                  href={`${ROUTES.products}?category=${encodeURIComponent(product.categoryId)}`}
                  className="text-sm font-semibold text-[#186139] hover:underline"
                >
                  View All
                </Link>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {relatedProducts.slice(0, 5).map((rel) => (
                <ProductCard key={rel.id} product={rel} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
