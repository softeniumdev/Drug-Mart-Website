# Drug Mart Website Architecture

- **Framework**: Next.js (App Router) + React 19 + TypeScript + Tailwind CSS v4
- **Backend API**: Shared Express + Neon PostgreSQL backend (`https://drugmartbackend.vercel.app/api`)
- **UI Standards (Responsive Web + Mobile)**:
  - Every page and component MUST be responsive across mobile and desktop viewports.
  - All colors and text styles are centralized in `src/lib/theme.ts` (`BRAND_COLORS`, `TEXT_STYLES`).
  - All SVG icons are stored locally in `public/icons/`.
- **Primary Features**:
  - SEO-friendly Home & Category medicine browsing
  - Product detail with Box vs Strip packaging & live price division (`strips_per_box`)
  - Shopping Cart, Prescription Upload, Address & Order Tracking
  - Customer Authentication (Email/Password + Google OAuth) & Account Deletion
