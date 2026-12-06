import Link from "next/link";
import type { CategoryDto } from "@/models/category.model";

interface CatalogTileCardProps {
  name: string;
  imageUrl: string;
  href: string;
  /** "plain" drops the green tile background (used for brand logos). */
  variant?: "tile" | "plain";
}

/** Shared tile used by "Shop by Category" and "Shop by Brand" on the home page. */
export function CatalogTileCard({
  name,
  imageUrl,
  href,
  variant = "tile",
}: CatalogTileCardProps) {
  return (
    <Link
      href={href}
      className={`group flex flex-col items-center justify-between rounded-[22px] px-3 py-3.5 text-center transition-transform duration-200 hover:-translate-y-0.5 ${
        variant === "tile" ? "bg-[#DCEADC]" : "bg-transparent"
      }`}
    >
      <div className="flex h-16 w-full items-center justify-center sm:h-20">
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt={name}
            className="max-h-full w-auto max-w-full object-contain transition-transform duration-300 ease-[var(--ease-out)] group-hover:scale-[1.03]"
            loading="lazy"
            decoding="async"
          />
        ) : (
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/70 text-lg font-extrabold text-[#186139]">
            {name.slice(0, 1).toUpperCase()}
          </span>
        )}
      </div>

      <span className="mt-2 line-clamp-1 text-xs font-semibold text-[#111827] sm:text-sm">
        {name}
      </span>
    </Link>
  );
}

interface CategoryCardProps {
  category: CategoryDto;
}

export function CategoryCard({ category }: CategoryCardProps) {
  return (
    <CatalogTileCard
      name={category.name}
      imageUrl={category.resolvedImageUrl}
      href={category.href}
    />
  );
}
