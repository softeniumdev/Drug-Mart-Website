# Shared Backend API Contract

- **Base URL**: `https://drugmartbackend.vercel.app/api`
- **Public Catalog**: `GET /categories`, `GET /brands`, `GET /products`, `GET /banners`
- **Auth**: `POST /auth/login`, `POST /auth/signup`, `POST /auth/google-auth`, `GET /auth/me`, `DELETE /auth/account`
- **Orders & Prescriptions**: `POST /orders`, `GET /orders`, `POST /prescriptions`, `GET /prescriptions`
- **Coupons & Delivery**: `POST /coupons/validate`, `GET /delivery/settings`
