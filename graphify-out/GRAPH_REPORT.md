# Graph Report - drug_mart_website  (2026-12-04)

## Corpus Check
- 61 files · ~26,553 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 1, .ico 1, .css 1)

## Summary
- 373 nodes · 827 edges · 24 communities (12 shown, 12 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `e1f9d781`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- package.json
- compilerOptions
- project.yml
- login/page.tsx
- navbar.tsx
- orders.ts
- next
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
- ProductModel
- orders.ts
- catalog.ts
- client.ts

## God Nodes (most connected - your core abstractions)
1. `next` - 23 edges
2. `ROUTES` - 21 edges
3. `react` - 20 edges
4. `AddressModal()` - 17 edges
5. `useAuthStore` - 17 edges
6. `resolveMediaUrl()` - 16 edges
7. `compilerOptions` - 16 edges
8. `useCartStore` - 15 edges
9. `ProductCard()` - 14 edges
10. `BRAND_COLORS` - 14 edges

## Surprising Connections (you probably didn't know these)
- `CheckoutPage()` --calls--> `formatPKR()`  [EXTRACTED]
  src/app/checkout/page.tsx → src/lib/constants.ts
- `CheckoutPage()` --calls--> `useAuthStore`  [EXTRACTED]
  src/app/checkout/page.tsx → src/stores/auth-store.ts
- `CheckoutPage()` --calls--> `useCartStore`  [EXTRACTED]
  src/app/checkout/page.tsx → src/stores/cart-store.ts
- `CheckoutPage()` --calls--> `useLocationStore`  [EXTRACTED]
  src/app/checkout/page.tsx → src/stores/location-store.ts
- `handlePlaceOrder()` --calls--> `createOrder()`  [EXTRACTED]
  src/app/checkout/page.tsx → src/services/api/orders.ts

## Import Cycles
- None detected.

## Communities (24 total, 12 thin omitted)

### Community 0 - "package.json"
Cohesion: 0.07
Nodes (39): eslintConfig, dependencies, firebase@^13.4.0, lucide-react@^1.87.0, next@16.5.0, react@19.3.1, react-dom@19.3.1, zustand@^5.1.0 (+31 more)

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
Cohesion: 0.10
Nodes (29): AddressModal(), handleDeleteSaved(), handleSaveAddress(), handleSelectSaved(), AddressModalProps, CITIES, LABELS, NAV_ITEMS (+21 more)

### Community 5 - "orders.ts"
Cohesion: 0.21
Nodes (12): CartState, computeEffectivePrice(), Address, Banner, Brand, CartItem, Category, Order (+4 more)

### Community 6 - "next"
Cohesion: 0.17
Nodes (10): nextConfig, next, extractGoogleDetails(), GeocodePayload, GET(), manrope, metadata, RootLayout() (+2 more)

### Community 7 - "README.md"
Cohesion: 0.50
Nodes (3): Deploy on Vercel, Getting Started, Learn More

### Community 19 - "category-products-view.tsx"
Cohesion: 0.15
Nodes (30): lucide-react, CartPage(), FavoritesPage(), ProductDetailContent(), ProductDetailPage(), ProductDetailPageProps, ProductsContent(), ProductsPage() (+22 more)

### Community 21 - "orders.ts"
Cohesion: 0.07
Nodes (22): CheckoutPage(), handlePlaceOrder(), getStatusBadgeStyle(), OrdersPage(), handleSelectOrder(), PrescriptionsPage(), handleSubmit(), SelectedFile (+14 more)

### Community 22 - "catalog.ts"
Cohesion: 0.08
Nodes (24): AllCategoriesGrid(), CategoriesPage(), HomeContentSection(), HomePage(), CategoryCard(), CategoryCardProps, HomeBannerCarousel(), HomeBannerCarouselProps (+16 more)

### Community 23 - "client.ts"
Cohesion: 0.40
Nodes (5): API_BASE_URL, api, getStoredToken(), request(), RequestOptions

## Knowledge Gaps
- **12 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `next` to `package.json`, `login/page.tsx`, `navbar.tsx`, `category-products-view.tsx`, `orders.ts`, `catalog.ts`?**
  _High betweenness centrality (0.092) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.06585365853658537 - nodes in this community are weakly interconnected._
- **Why does `react` connect `package.json` to `login/page.tsx`, `navbar.tsx`, `next`, `category-products-view.tsx`, `orders.ts`, `catalog.ts`?**
  _High betweenness centrality (0.082) - this node is a cross-community bridge._
- **Should `compilerOptions` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._
- **Why does `useAuthStore` connect `navbar.tsx` to `login/page.tsx`, `category-products-view.tsx`, `orders.ts`?**
  _High betweenness centrality (0.038) - this node is a cross-community bridge._
- **Should `project.yml` be split into smaller, more focused modules?**
  _Cohesion score 0.09090909090909091 - nodes in this community are weakly interconnected._
- **Should `login/page.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.11411411411411411 - nodes in this community are weakly interconnected._