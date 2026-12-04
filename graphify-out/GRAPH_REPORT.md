# Graph Report - drug_mart_website  (2026-12-04)

## Corpus Check
- 50 files · ~18,425 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 1, .ico 1, .css 1)

## Summary
- 300 nodes · 617 edges · 22 communities (9 shown, 13 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `207ba5ad`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- package.json
- compilerOptions
- project.yml
- CategoryModel
- category-products-view.tsx
- orders.ts
- catalog.ts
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
- navbar.tsx
- ProductModel
- orders.ts

## God Nodes (most connected - your core abstractions)
1. `next` - 18 edges
2. `ROUTES` - 17 edges
3. `react` - 16 edges
4. `compilerOptions` - 16 edges
5. `useCartStore` - 15 edges
6. `formatPKR()` - 14 edges
7. `resolveMediaUrl()` - 14 edges
8. `ProductModel` - 14 edges
9. `ProductCard()` - 12 edges
10. `BRAND_COLORS` - 10 edges

## Surprising Connections (you probably didn't know these)
- `CartPage()` --calls--> `formatPKR()`  [EXTRACTED]
  src/app/cart/page.tsx → src/lib/constants.ts
- `CheckoutPage()` --calls--> `useCartStore`  [EXTRACTED]
  src/app/checkout/page.tsx → src/stores/cart-store.ts
- `handlePlaceOrder()` --calls--> `createOrder()`  [EXTRACTED]
  src/app/checkout/page.tsx → src/services/api/orders.ts
- `handleSelectOrder()` --calls--> `trackOrder()`  [EXTRACTED]
  src/app/orders/page.tsx → src/services/api/orders.ts
- `HomeContentSection()` --calls--> `ProductCard()`  [EXTRACTED]
  src/app/page.tsx → src/components/ui/product-card.tsx

## Import Cycles
- None detected.

## Communities (22 total, 13 thin omitted)

### Community 0 - "package.json"
Cohesion: 0.07
Nodes (34): eslintConfig, dependencies, lucide-react@^1.87.0, next@16.5.0, react@19.3.1, react-dom@19.3.1, zustand@^5.1.0, devDependencies (+26 more)

### Community 1 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 2 - "project.yml"
Cohesion: 0.09
Nodes (21): app, backend_api, framework, path, port, runtime, styling, backend (+13 more)

### Community 4 - "category-products-view.tsx"
Cohesion: 0.19
Nodes (20): nextConfig, lucide-react, next, CartPage(), handleApplyCoupon(), CategoryProductsView(), CategoryProductsViewProps, ProductDetailView() (+12 more)

### Community 5 - "orders.ts"
Cohesion: 0.11
Nodes (16): AuthResponse, API_ENDPOINTS, AuthState, CartState, computeEffectivePrice(), Address, Banner, Brand (+8 more)

### Community 6 - "catalog.ts"
Cohesion: 0.08
Nodes (34): react, AllCategoriesGrid(), CategoriesPage(), HomeContentSection(), HomePage(), ProductDetailContent(), ProductDetailPage(), ProductDetailPageProps (+26 more)

### Community 7 - "README.md"
Cohesion: 0.50
Nodes (3): Deploy on Vercel, Getting Started, Learn More

### Community 19 - "navbar.tsx"
Cohesion: 0.13
Nodes (14): manrope, metadata, RootLayout(), Footer(), NAV_ITEMS, Navbar(), API_BASE_URL, ORIGIN_URL (+6 more)

### Community 21 - "orders.ts"
Cohesion: 0.08
Nodes (24): CheckoutPage(), handlePlaceOrder(), getStatusBadgeStyle(), OrdersPage(), handleSelectOrder(), PrescriptionsPage(), handleSubmit(), SelectedFile (+16 more)

## Knowledge Gaps
- **13 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `category-products-view.tsx` to `package.json`, `navbar.tsx`, `orders.ts`, `catalog.ts`?**
  _High betweenness centrality (0.080) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.07301587301587302 - nodes in this community are weakly interconnected._
- **Why does `react` connect `catalog.ts` to `package.json`, `navbar.tsx`, `category-products-view.tsx`, `orders.ts`?**
  _High betweenness centrality (0.072) - this node is a cross-community bridge._
- **Should `compilerOptions` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._
- **Why does `ProductModel` connect `ProductModel` to `category-products-view.tsx`, `orders.ts`, `catalog.ts`?**
  _High betweenness centrality (0.042) - this node is a cross-community bridge._
- **Should `project.yml` be split into smaller, more focused modules?**
  _Cohesion score 0.09090909090909091 - nodes in this community are weakly interconnected._
- **Should `orders.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11076923076923077 - nodes in this community are weakly interconnected._