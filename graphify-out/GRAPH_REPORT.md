# Graph Report - drug_mart_website  (2026-12-05)

## Corpus Check
- 64 files · ~29,385 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 2 file(s) not represented in the graph (top: (none) 1, .css 1)

## Summary
- 391 nodes · 910 edges · 23 communities (12 shown, 11 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ca420058`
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
- layout.tsx
- orders.ts
- ProductModel

## God Nodes (most connected - your core abstractions)
1. `next` - 26 edges
2. `ROUTES` - 24 edges
3. `react` - 23 edges
4. `useAuthStore` - 23 edges
5. `AddressModal()` - 19 edges
6. `ProductCard()` - 18 edges
7. `useCartStore` - 17 edges
8. `resolveMediaUrl()` - 16 edges
9. `BRAND_COLORS` - 16 edges
10. `compilerOptions` - 16 edges

## Surprising Connections (you probably didn't know these)
- `CheckoutPage()` --calls--> `formatPKR()`  [EXTRACTED]
  src/app/checkout/page.tsx → src/lib/constants.ts
- `CheckoutPage()` --calls--> `useAuthStore`  [EXTRACTED]
  src/app/checkout/page.tsx → src/stores/auth-store.ts
- `CheckoutPage()` --calls--> `useCartStore`  [EXTRACTED]
  src/app/checkout/page.tsx → src/stores/cart-store.ts
- `handleSelectSavedAddress()` --calls--> `setDefaultUserAddress()`  [EXTRACTED]
  src/app/checkout/page.tsx → src/services/api/addresses.ts
- `handlePlaceOrder()` --calls--> `createOrder()`  [EXTRACTED]
  src/app/checkout/page.tsx → src/services/api/orders.ts

## Import Cycles
- None detected.

## Communities (23 total, 11 thin omitted)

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
Cohesion: 0.09
Nodes (33): LoginFormContent(), handleEmailLogin(), handleForgotSubmit(), handleGoogleLogin(), LoginPage(), ProfilePage(), handleLogout(), handleSaveProfile() (+25 more)

### Community 4 - "navbar.tsx"
Cohesion: 0.08
Nodes (34): CheckoutPage(), handlePlaceOrder(), handleSelectSavedAddress(), getAddressLabelIcon(), AddressModal(), handleDeleteSaved(), handleSaveAddress(), handleSelectSaved() (+26 more)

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
Cohesion: 0.12
Nodes (35): nextConfig, lucide-react, next, react, CartPage(), FavoritesPage(), OffersContent(), OffersPage() (+27 more)

### Community 20 - "layout.tsx"
Cohesion: 0.40
Nodes (4): manrope, metadata, RootLayout(), Footer()

### Community 21 - "orders.ts"
Cohesion: 0.06
Nodes (21): getStatusBadgeStyle(), OrdersPage(), handleSelectOrder(), PrescriptionsPage(), handleSubmit(), SelectedFile, resolveMediaUrl(), OrderApiPayload (+13 more)

### Community 22 - "ProductModel"
Cohesion: 0.07
Nodes (31): AllCategoriesGrid(), CategoriesPage(), HomeContentSection(), HomePage(), ProductsContent(), ProductsPage(), ProductsPageProps, CategoryCard() (+23 more)

## Knowledge Gaps
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `category-products-view.tsx` to `package.json`, `login/page.tsx`, `navbar.tsx`, `route.ts`, `layout.tsx`, `orders.ts`, `ProductModel`?**
  _High betweenness centrality (0.090) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.06666666666666667 - nodes in this community are weakly interconnected._
- **Why does `react` connect `category-products-view.tsx` to `package.json`, `login/page.tsx`, `navbar.tsx`, `layout.tsx`, `orders.ts`, `ProductModel`?**
  _High betweenness centrality (0.076) - this node is a cross-community bridge._
- **Should `compilerOptions` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._
- **Why does `useAuthStore` connect `category-products-view.tsx` to `login/page.tsx`, `navbar.tsx`, `orders.ts`?**
  _High betweenness centrality (0.059) - this node is a cross-community bridge._
- **Should `project.yml` be split into smaller, more focused modules?**
  _Cohesion score 0.09090909090909091 - nodes in this community are weakly interconnected._
- **Should `login/page.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.08985200845665962 - nodes in this community are weakly interconnected._