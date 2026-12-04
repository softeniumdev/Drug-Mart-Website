import { Suspense } from "react";
import Link from "next/link";
import { fetchProductById, fetchProducts } from "@/services/api/catalog";
import { ProductDetailView } from "@/components/products/product-detail-view";
import type { ProductDto } from "@/models/product.model";
import { ROUTES } from "@/lib/constants";

interface ProductDetailPageProps {
  params: Promise<{ id: string }>;
}

async function ProductDetailContent({
  params,
}: {
  params: ProductDetailPageProps["params"];
}) {
  const { id } = await params;
  const decodedId = decodeURIComponent(id);

  let productModel = null;
  try {
    productModel = await fetchProductById(decodedId);
  } catch {
    productModel = null;
  }

  if (!productModel) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center bg-[#F7F6F4] px-4 text-center">
        <h1 className="text-2xl font-extrabold text-[#212121]">
          Product Not Found
        </h1>
        <p className="mt-2 text-sm text-[#666666]">
          The product you are looking for may have been removed or is unavailable.
        </p>
        <Link
          href={ROUTES.products}
          className="mt-5 rounded-full bg-[#186139] px-6 py-2.5 text-sm font-semibold text-white"
        >
          Browse Products
        </Link>
      </div>
    );
  }

  const productDto = productModel.toDto();

  let relatedDtos: ProductDto[] = [];
  if (productDto.categoryId) {
    try {
      const relatedModels = await fetchProducts({
        category: productDto.categoryId,
        limit: 12,
      });
      relatedDtos = relatedModels
        .filter((p) => p.id !== productDto.id)
        .slice(0, 5)
        .map((p) => p.toDto());
    } catch {
      relatedDtos = [];
    }
  }

  return (
    <ProductDetailView product={productDto} relatedProducts={relatedDtos} />
  );
}

export default function ProductDetailPage({ params }: ProductDetailPageProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen w-full bg-[#F7F6F4] px-4 py-6 sm:px-6 lg:px-10">
          <div className="mx-auto max-w-6xl space-y-6">
            <div className="h-10 w-48 animate-pulse rounded-xl bg-white" />
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="h-80 animate-pulse rounded-[24px] bg-white lg:col-span-5" />
              <div className="h-80 animate-pulse rounded-[24px] bg-white lg:col-span-7" />
            </div>
          </div>
        </div>
      }
    >
      <ProductDetailContent params={params} />
    </Suspense>
  );
}
