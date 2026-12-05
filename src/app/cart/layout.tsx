import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "My Cart",
  description: "Review the medicines in your cart.",
  robots: { index: false, follow: false },
};

export default function CartLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
