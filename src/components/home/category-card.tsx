import Link from "next/link";
import type { CategoryDto } from "@/models/category.model";

interface CategoryCardProps {
  category: CategoryDto;
}

export function CategoryCard({ category }: CategoryCardProps) {
  return (
    <Link
      href={category.href}
      className="group flex flex-col items-center justify-between rounded-[22px] bg-[#DCEADC] px-3 py-3.5 text-center transition-transform duration-200 hover:-translate-y-0.5"
    >
      <div className="flex h-16 w-full items-center justify-center sm:h-20">
        {category.resolvedImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={category.resolvedImageUrl}
            alt={category.name}
            className="max-h-full w-auto max-w-full object-contain transition-transform duration-200 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/70 text-lg font-extrabold text-[#186139]">
            {category.name.slice(0, 1).toUpperCase()}
          </span>
        )}
      </div>

      <span className="mt-2 line-clamp-1 text-xs font-semibold text-[#111827] sm:text-sm">
        {category.name}
      </span>
    </Link>
  );
}
