import Link from "next/link";
import { PRIVACY_POLICY_URL, ROUTES } from "@/lib/constants";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-[#E7E7E7] bg-white">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-10 sm:grid-cols-3 sm:px-6 lg:px-8">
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
            Legal & Support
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
              <Link href={ROUTES.profile} className="hover:text-[#186139]">
                My Account
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#F4F4F4] py-4 text-center text-xs text-[#767A7D]">
        © 2026 Drug Mart. All rights reserved.
      </div>
    </footer>
  );
}
