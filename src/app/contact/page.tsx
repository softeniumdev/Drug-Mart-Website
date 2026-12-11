import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Mail, MapPin, Phone, User } from "lucide-react";
import { ROUTES, SITE_NAME } from "@/lib/constants";
import { getContactInfo } from "@/lib/contact-info";

export const metadata: Metadata = {
  title: "Contact Us",
  description: `Call, email or visit ${SITE_NAME} pharmacy in Chaklala Scheme-III, Rawalpindi.`,
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <div className="w-full bg-[#F7F6F4] py-8">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#186139]">
            Contact
          </p>
          <h1 className="mt-2 text-3xl font-extrabold text-[#1B1A1F] sm:text-4xl">
            We&apos;re here to help
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#555555] sm:text-base">
            Questions about an order, a prescription or a medicine? Reach the
            {` ${SITE_NAME}`} team using any of the options below.
          </p>
        </div>

        <Suspense fallback={<ContactCardsSkeleton />}>
          <ContactCards />
        </Suspense>

        <div className="flex flex-col items-start justify-between gap-4 rounded-[24px] bg-white p-6 shadow-[0_2px_12px_rgba(0,0,0,0.04)] sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-bold text-[#1B1A1F]">
              Already placed an order?
            </h2>
            <p className="mt-1 text-sm text-[#666666]">
              Track its status from your order history.
            </p>
          </div>
          <Link
            href={ROUTES.orders}
            className="shrink-0 rounded-full bg-[#186139] px-6 py-3 text-sm font-bold text-white transition hover:opacity-95"
          >
            Track My Orders
          </Link>
        </div>
      </div>
    </div>
  );
}

/** Contact details from the Super Admin's General App Settings. */
async function ContactCards() {
  const CONTACT_INFO = await getContactInfo();
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${SITE_NAME} ${CONTACT_INFO.address}`
  )}`;

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <div className="rounded-[22px] border border-[#EAEFEA] bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.03)] sm:p-6">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EBF9E6] text-[#186139]">
          <Phone className="h-5 w-5" />
        </div>
        <h2 className="mt-4 text-base font-bold text-[#1B1A1F]">Call us</h2>
        <div className="mt-2 flex flex-col gap-1.5">
          {CONTACT_INFO.phones.map((p) => (
            <a
              key={p.tel}
              href={`tel:${p.tel}`}
              className="text-sm font-semibold text-[#186139] hover:underline"
            >
              {p.display}
            </a>
          ))}
        </div>
      </div>

      <div className="rounded-[22px] border border-[#EAEFEA] bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.03)] sm:p-6">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EBF9E6] text-[#186139]">
          <Mail className="h-5 w-5" />
        </div>
        <h2 className="mt-4 text-base font-bold text-[#1B1A1F]">
          Email us
        </h2>
        <a
          href={`mailto:${CONTACT_INFO.email}`}
          className="mt-2 block break-all text-sm font-semibold text-[#186139] hover:underline"
        >
          {CONTACT_INFO.email}
        </a>
      </div>

      <div className="rounded-[22px] border border-[#EAEFEA] bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.03)] sm:p-6">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EBF9E6] text-[#186139]">
          <MapPin className="h-5 w-5" />
        </div>
        <h2 className="mt-4 text-base font-bold text-[#1B1A1F]">
          Visit the store
        </h2>
        <p className="mt-2 text-sm text-[#555555]">{CONTACT_INFO.address}</p>
        <a
          href={mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="group mt-3 inline-flex items-center gap-1 text-sm font-bold text-[#186139] hover:underline"
        >
          Open in Google Maps
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
        </a>
      </div>

      {CONTACT_INFO.ceo && (
      <div className="rounded-[22px] border border-[#EAEFEA] bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.03)] sm:p-6">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EBF9E6] text-[#186139]">
          <User className="h-5 w-5" />
        </div>
        <h2 className="mt-4 text-base font-bold text-[#1B1A1F]">
          Management
        </h2>
        <p className="mt-2 text-sm text-[#555555]">{CONTACT_INFO.ceo}</p>
      </div>
      )}
    </div>
  );
}

function ContactCardsSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          className="h-[170px] animate-pulse rounded-[22px] border border-[#EAEFEA] bg-white"
        />
      ))}
    </div>
  );
}
