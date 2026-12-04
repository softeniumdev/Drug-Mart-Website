# Graph Report - drug_mart_website  (2026-12-04)

## Corpus Check
- 62 files · ~26,884 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 1, .ico 1, .css 1)

## Summary
- 376 nodes · 840 edges · 24 communities (13 shown, 11 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `64ec4999`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- package.json
- compilerOptions
- project.yml
- login/page.tsx
- navbar.tsx
- orders.ts
- route.ts
- README.md
- AGENTS.md
- Changelog
- ARCHITECTURE.md
- DECISIONS.md
- FLOW.md
- .gsd/README.md
- ROADMAP.md
- STATE.md
- api_contract.md
- architecture.md
- .serena/README.md
- category-products-view.tsx
- prescriptions/page.tsx
- orders.ts
- ProductModel
- theme.ts

## God Nodes (most connected - your core abstractions)
1. `next` - 24 edges
2. `ROUTES` - 22 edges
3. `react` - 21 edges
4. `AddressModal()` - 17 edges
5. `useAuthStore` - 17 edges
6. `ProductCard()` - 16 edges
7. `resolveMediaUrl()` - 16 edges
8. `compilerOptions` - 16 edges
9. `useCartStore` - 15 edges
10. `BRAND_COLORS` - 14 edges

## Surprising Connections (you probably didn't know these)
- `CheckoutPage()` --calls--> `useLocationStore`  [EXTRACTED]
  src/app/checkout/page.tsx → src/stores/location-store.ts
- `handlePlaceOrder()` --calls--> `createOrder()`  [EXTRACTED]
  src/app/checkout/page.tsx → src/services/api/orders.ts
- `LoginFormContent()` --calls--> `useAuthStore`  [EXTRACTED]
  src/app/login/page.tsx → src/stores/auth-store.ts
- `handleSelectOrder()` --calls--> `trackOrder()`  [EXTRACTED]
  src/app/orders/page.tsx → src/services/api/orders.ts
- `HomeContentSection()` --calls--> `HomeBannerCarousel()`  [EXTRACTED]
  src/app/page.tsx → src/components/home/home-banner-carousel.tsx

## Import Cycles
- None detected.

## Communities (24 total, 11 thin omitted)

### Community 0 - "package.json"
Cohesion: 0.07
Nodes (38): eslintConfig, dependencies, firebase@^13.4.0, lucide-react@^1.87.0, next@16.5.0, react@19.3.1, react-dom@19.3.1, zustand@^5.1.0 (+30 more)

### Community 1 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 2 - "project.yml"
Cohesion: 0.09
Nodes (21): app, backend_api, framework, path, port, runtime, styling, backend (+13 more)

### Community 3 - "login/page.tsx"
Cohesion: 0.11
Nodes (28): LoginFormContent(), handleEmailLogin(), handleForgotSubmit(), handleGoogleLogin(), LoginPage(), ProfilePage(), handleLogout(), handleSaveProfile() (+20 more)

### Community 4 - "navbar.tsx"
Cohesion: 0.08
Nodes (33): manrope, metadata, RootLayout(), AddressModal(), handleDeleteSaved(), handleSaveAddress(), handleSelectSaved(), AddressModalProps (+25 more)

### Community 5 - "orders.ts"
Cohesion: 0.21
Nodes (12): CartState, computeEffectivePrice(), Address, Banner, Brand, CartItem, Category, Order (+4 more)

### Community 6 - "route.ts"
Cohesion: 0.67
Nodes (3): extractGoogleDetails(), GeocodePayload, GET()

### Community 7 - "README.md"
Cohesion: 0.50
Nodes (3): Deploy on Vercel, Getting Started, Learn More

### Community 19 - "category-products-view.tsx"
Cohesion: 0.10
Nodes (44): nextConfig, lucide-react, next, react, AllCategoriesGrid(), CategoriesPage(), FavoritesPage(), OffersContent() (+36 more)

### Community 20 - "prescriptions/page.tsx"
Cohesion: 0.16
Nodes (8): PrescriptionsPage(), handleSubmit(), SelectedFile, PrescriptionApiPayload, PrescriptionDto, PrescriptionModel, fetchMyPrescriptions(), uploadPrescription()

### Community 21 - "orders.ts"
Cohesion: 0.09
Nodes (23): CartPage(), CheckoutPage(), handlePlaceOrder(), getStatusBadgeStyle(), OrdersPage(), handleSelectOrder(), API_BASE_URL, formatPKR() (+15 more)

### Community 22 - "ProductModel"
Cohesion: 0.07
Nodes (5): BannerModel, CategoryModel, ProductModel, fetchHomeBundle(), PaginatedProductsResult

### Community 23 - "theme.ts"
Cohesion: 0.26
Nodes (9): HomeBannerCarousel(), HomeBannerCarouselProps, AppButton(), AppButtonProps, ButtonSize, ButtonVariant, SIZE_CLASSES, BRAND_COLORS (+1 more)

## Knowledge Gaps
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `category-products-view.tsx` to `package.json`, `login/page.tsx`, `navbar.tsx`, `route.ts`, `prescriptions/page.tsx`, `orders.ts`, `theme.ts`?**
  _High betweenness centrality (0.093) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.06666666666666667 - nodes in this community are weakly interconnected._
- **Why does `react` connect `category-products-view.tsx` to `package.json`, `login/page.tsx`, `navbar.tsx`, `prescriptions/page.tsx`, `orders.ts`, `theme.ts`?**
  _High betweenness centrality (0.084) - this node is a cross-community bridge._
- **Should `compilerOptions` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._
- **Why does `useAuthStore` connect `orders.ts` to `login/page.tsx`, `prescriptions/page.tsx`, `navbar.tsx`?**
  _High betweenness centrality (0.037) - this node is a cross-community bridge._
- **Should `project.yml` be split into smaller, more focused modules?**
  _Cohesion score 0.09090909090909091 - nodes in this community are weakly interconnected._
- **Should `login/page.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.11411411411411411 - nodes in this community are weakly interconnected._