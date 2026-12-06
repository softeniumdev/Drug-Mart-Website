import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { fetchProductById, fetchProducts } from "@/services/api/catalog";
import { ProductDetailView } from "@/components/products/product-detail-view";
import { ProductCard } from "@/components/ui/product-card";
import type { ProductDto } from "@/models/product.model";
import { ROUTES, SITE_NAME, SITE_URL } from "@/lib/constants";

interface ProductDetailPageProps {
  params: Promise<{ id: string }>;
}

function truncate(text: string, max: number) {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

export async function generateMetadata({
  params,
}: ProductDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  const decodedId = decodeURIComponent(id);
  try {
    const product = await fetchProductById(decodedId);
    if (!product) {
      return { title: "Product Not Found", robots: { index: false } };
    }
    const dto = product.toDto();
    const description = truncate(
      dto.description ||
        `Buy ${dto.name}${dto.formula ? ` (${dto.formula})` : ""}${
          dto.brandName ? ` by ${dto.brandName}` : ""
        } online at ${SITE_NAME}. ${dto.formattedPrice}. Fast doorstep delivery.`,
      160
    );
    const path = ROUTES.productDetail(encodeURIComponent(dto.id));
    return {
      title: dto.name,
      description,
      alternates: { canonical: path },
      openGraph: {
        type: "website",
        url: path,
        title: `${dto.name} | ${SITE_NAME}`,
        description,
        images: dto.resolvedImageUrl
          ? [{ url: dto.resolvedImageUrl, alt: dto.name }]
          : undefined,
      },
      twitter: {
        card: "summary_large_image",
        title: dto.name,
        description,
        images: dto.resolvedImageUrl ? [dto.resolvedImageUrl] : undefined,
      },
    };
  } catch {
    return { title: "Medicine Details" };
  }
}

function ProductJsonLd({ product }: { product: ProductDto }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.sku || product.id,
    description: product.description || undefined,
    image: product.resolvedImageUrl ? [product.resolvedImageUrl] : undefined,
    brand: product.brandName
      ? { "@type": "Brand", name: product.brandName }
      : undefined,
    category: product.categoryName || undefined,
    offers: {
      "@type": "Offer",
      url: `${SITE_URL}${ROUTES.productDetail(encodeURIComponent(product.id))}`,
      priceCurrency: "PKR",
      price: Number(product.effectivePrice || product.price || 0).toFixed(2),
      availability: product.inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
    },
  };
  return (
    <script
      type="application/ld+json"
      // JSON.stringify output with "<" escaped is safe to inline.
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
      }}
    />
  );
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

  return (
    <>
      <ProductJsonLd product={productDto} />
      <ProductDetailView
        product={productDto}
        relatedSlot={
          productDto.categoryId ? (
            <Suspense fallback={<RelatedProductsSkeleton />}>
              <RelatedProducts
                categoryId={productDto.categoryId}
                productId={productDto.id}
              />
            </Suspense>
          ) : null
        }
      />
    </>
  );
}

function RelatedProductsSkeleton() {
  return (
    <section className="pt-2">
      <div className="mb-4 h-7 w-44 animate-pulse rounded-lg bg-white" />
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-64 animate-pulse rounded-[24px] bg-white" />
        ))}
      </div>
    </section>
  );
}

async function RelatedProducts({
  categoryId,
  productId,
}: {
  categoryId: string;
  productId: string;
}) {
  let related: ProductDto[] = [];
  try {
    const models = await fetchProducts({ category: categoryId, limit: 6 });
    related = models
      .filter((p) => p.id !== productId)
      .slice(0, 5)
      .map((p) => p.toDto());
  } catch {
    related = [];
  }
  if (related.length === 0) return null;

  return (
    <section className="pt-2">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-lg font-extrabold text-[#212121] sm:text-xl">
          Related Products
        </h3>
        <Link
          href={`${ROUTES.products}?category=${encodeURIComponent(categoryId)}`}
          className="text-sm font-semibold text-[#186139] hover:underline"
        >
          View All
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {related.map((rel) => (
          <ProductCard key={rel.id} product={rel} />
        ))}
      </div>
    </section>
  );
}

export default function ProductDetailPage({ params }: ProductDetailPageProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen w-full bg-[#F7F6F4] py-6">
          <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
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
