import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Upload Prescription",
  description: "Upload your doctor's prescription and a licensed pharmacist will prepare your order.",
  alternates: { canonical: "/prescriptions" },
};

export default function PrescriptionsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
