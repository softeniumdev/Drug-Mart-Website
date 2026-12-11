import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  BadgeCheck,
  ClipboardCheck,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { ROUTES, SITE_NAME } from "@/lib/constants";
import { getContactInfo } from "@/lib/contact-info";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Drug Mart is a licensed pharmacy in Rawalpindi delivering authentic medicines and healthcare essentials to your door, with pharmacist-verified prescriptions.",
  alternates: { canonical: "/about" },
};

const PILLARS = [
  {
    icon: BadgeCheck,
    title: "Authentic medicines",
    body: "Every product is sourced from licensed distributors and stored the way the manufacturer requires.",
  },
  {
    icon: ClipboardCheck,
    title: "Pharmacist-verified",
    body: "Prescription medicines are checked by a qualified pharmacist before they leave the store.",
  },
  {
    icon: Truck,
    title: "Doorstep delivery",
    body: "Order online and our riders bring your medicines to your home, with cash on delivery.",
  },
  {
    icon: ShieldCheck,
    title: "Your privacy",
    body: "Prescriptions and personal details are only used to fulfil your order.",
  },
];

export default function AboutPage() {
  return (
    <div className="w-full bg-[#F7F6F4] py-8">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
        <section className="grid grid-cols-1 items-center gap-8 overflow-hidden rounded-[28px] bg-white p-6 shadow-[0_2px_12px_rgba(0,0,0,0.04)] sm:p-10 lg:grid-cols-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#186139]">
              About {SITE_NAME}
            </p>
            <h1 className="mt-3 text-3xl font-extrabold leading-tight text-[#1B1A1F] sm:text-4xl">
              Your neighbourhood pharmacy, now online.
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-[#555555] sm:text-base">
              {SITE_NAME} serves families from{" "}
              <Suspense fallback="Rawalpindi.">
                <StoreAddress />
              </Suspense>{" "}
              We bring
              the same care you get at our counter to your phone and laptop:
              browse medicines, upload a prescription, and get your order
              delivered.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href={ROUTES.products}
                className="rounded-full bg-[#186139] px-6 py-3 text-sm font-bold text-white transition hover:opacity-95"
              >
                Browse Medicines
              </Link>
              <Link
                href={ROUTES.contact}
                className="rounded-full border border-[#186139] px-6 py-3 text-sm font-bold text-[#186139] transition hover:bg-[#EBF9E6]"
              >
                Contact Us
              </Link>
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/pharmacy-storefront.png"
            alt={`${SITE_NAME} pharmacy store`}
            className="mx-auto w-full max-w-md object-contain"
          />
        </section>

        <section>
          <h2 className="text-xl font-extrabold text-[#1B1A1F] sm:text-2xl">
            What we stand for
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PILLARS.map(({ icon: Icon, title, body }) => (
              <div
                key={title}
                className="rounded-[22px] border border-[#EAEFEA] bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.03)]"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EBF9E6] text-[#186139]">
                  <Icon className="h-5 w-5" strokeWidth={2.2} />
                </div>
                <h3 className="mt-4 text-sm font-bold text-[#1B1A1F] sm:text-base">
                  {title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#666666]">
                  {body}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="flex flex-col items-start justify-between gap-4 rounded-[24px] bg-[#186139] p-6 text-white sm:flex-row sm:items-center sm:p-8">
          <div>
            <h2 className="text-lg font-extrabold sm:text-xl">
              Have a prescription?
            </h2>
            <p className="mt-1 text-sm text-white/85">
              Upload a photo and our pharmacist will prepare your order.
            </p>
          </div>
          <Link
            href={ROUTES.prescriptions}
            className="shrink-0 rounded-full bg-white px-6 py-3 text-sm font-bold text-[#186139] transition hover:bg-[#EBF9E6]"
          >
            Upload Prescription
          </Link>
        </section>
      </div>
    </div>
  );
}

async function StoreAddress() {
  const { address } = await getContactInfo();
  return <>{address}</>;
}
