import Link from "next/link";
import { Suspense } from "react";
import { Mail, MapPin, Phone, User } from "lucide-react";
import { PRIVACY_POLICY_URL, ROUTES } from "@/lib/constants";
import { getContactInfo } from "@/lib/contact-info";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-[#E7E7E7] bg-white">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4 sm:px-6 lg:px-8">
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/drug-mart-logo.png"
            alt="Drug Mart"
            className="h-10 w-auto object-contain"
          />
          <p className="mt-3 text-sm leading-relaxed text-[#767A7D]">
            Your trusted online pharmacy for authentic medicines, healthcare
            devices, prescription verification, and fast doorstep delivery.
          </p>
        </div>

        <div>
          <h4 className="text-sm font-bold uppercase tracking-wider text-[#212121]">
            Quick Links
          </h4>
          <ul className="mt-3 space-y-2 text-sm text-[#767A7D]">
            <li>
              <Link href={ROUTES.products} className="hover:text-[#186139]">
                All Medicines
              </Link>
            </li>
            <li>
              <Link href={ROUTES.categories} className="hover:text-[#186139]">
                Categories
              </Link>
            </li>
            <li>
              <Link
                href={ROUTES.prescriptions}
                className="hover:text-[#186139]"
              >
                Upload Prescription
              </Link>
            </li>
            <li>
              <Link href={ROUTES.orders} className="hover:text-[#186139]">
                Track Orders
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-bold uppercase tracking-wider text-[#212121]">
            Legal &amp; Support
          </h4>
          <ul className="mt-3 space-y-2 text-sm text-[#767A7D]">
            <li>
              <a
                href={PRIVACY_POLICY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#186139]"
              >
                Privacy Policy
              </a>
            </li>
            <li>
              <Link href={ROUTES.about} className="hover:text-[#186139]">
                About Us
              </Link>
            </li>
            <li>
              <Link href={ROUTES.contact} className="hover:text-[#186139]">
                Contact Us
              </Link>
            </li>
            <li>
              <Link href={ROUTES.orders} className="hover:text-[#186139]">
                My Orders
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-bold uppercase tracking-wider text-[#212121]">
            Contact Us
          </h4>
          <Suspense fallback={<div className="mt-3 h-32 animate-pulse rounded-xl bg-[#F4F4F4]" />}>
            <FooterContactList />
          </Suspense>
        </div>
      </div>

      <div className="border-t border-[#F4F4F4] py-4 text-center text-xs text-[#767A7D]">
        © 2026 Drug Mart. All rights reserved.
      </div>
    </footer>
  );
}

/** Contact details from the Super Admin's General App Settings. */
async function FooterContactList() {
  const CONTACT_INFO = await getContactInfo();
  return (
    <ul className="mt-3 space-y-2.5 text-sm text-[#767A7D]">
      {CONTACT_INFO.ceo && (
        <li className="flex items-center gap-2 font-semibold text-[#212121]">
          <User className="h-4 w-4 shrink-0 text-[#186139]" />
          <span>{CONTACT_INFO.ceo}</span>
        </li>
      )}
      <li className="flex items-start gap-2">
        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#186139]" />
        <span>{CONTACT_INFO.address}</span>
      </li>
      <li className="flex items-center gap-2">
        <Phone className="h-4 w-4 shrink-0 text-[#186139]" />
        <div className="flex flex-col">
          {CONTACT_INFO.phones.map((p) => (
            <a
              key={p.tel}
              href={`tel:${p.tel}`}
              className="hover:text-[#186139] hover:underline"
            >
              {p.display}
            </a>
          ))}
        </div>
      </li>
      <li className="flex items-center gap-2">
        <Mail className="h-4 w-4 shrink-0 text-[#186139]" />
        <a
          href={`mailto:${CONTACT_INFO.email}`}
          className="break-all hover:text-[#186139] hover:underline"
        >
          {CONTACT_INFO.email}
        </a>
      </li>
    </ul>
  );
}
