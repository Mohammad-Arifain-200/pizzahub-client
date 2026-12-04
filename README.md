# PizzaHub — Pizza Ordering & Delivery Platform (Client)

PizzaHub is a full-stack, role-based pizza ordering and delivery marketplace connecting local pizzerias (Vendors), hungry Customers, and Platform Administrators.

## Repositories & Live Links

- **Client Repository:** https://github.com/Mohammad-Arifain-200/pizzahub-client
- **Server Repository:** https://github.com/Mohammad-Arifain-200/Pizzahub-server
- **Live Server API:** https://pizzahub-server-pi.vercel.app

## Key Features

- **Customer Experience:** Interactive hero orbital pizza showcase, category exploration, advanced search & price sorting (`asc` / `desc`), location filtering, item details with multi-image view, wishlist/favorites, reviews & ratings, order placement with delivery date/address, and live order tracking/cancellation.
- **Vendor Dashboard:** Restaurant profile management, ImgBB/MongoDB image upload, menu CRUD with free-plan limit (`3` items) vs. unlimited Premium listings, incoming order management (Accept / Reject), analytics charts, and Stripe Checkout subscription upgrade.
- **Admin Dashboard:** Overview statistics & charts, user management (search, role filter, block/unblock), menu moderation queue (`pending` / `approved` / `rejected` / `inactive`), and immutable platform transaction monitoring.
- **Security & Auth:** Better Auth + JWT role-based verification (`customer`, `vendor`, `admin`), Google OAuth support, dark/light theme toggle, toast notifications, and full reload persistence across protected routes.

## Technology Stack (Client)

- **Core & Build:** `react`, `react-dom`, `typescript`, `vite`, `@vitejs/plugin-react`
- **Styling & Animation:** `tailwindcss`, `@tailwindcss/vite`, `autoprefixer`, `motion`
- **Icons:** `lucide-react`

## Environment Variables (`client/.env`)

- `VITE_API_BASE_URL` — Backend API base URL (e.g. `http://localhost:3000` locally or `https://pizzahub-server-pi.vercel.app` in production)
- `VITE_APP_NAME` — Public brand name (`PizzaHub`)

## Local Installation & Setup

```bash
npm install
cp .env.example .env
# Set VITE_API_BASE_URL=http://localhost:3000
npm run dev
```

Build and type-check:

```bash
npm run lint
npm run build
```

## Challenge Implementation Notes

- **Advanced Search & Price Sorting:** `BrowseMenuPage` and `GET /api/menu` accept `search`, `category`, `location`, `sort` (`featured`, `price_asc`, `price_desc`, `rating`), `page`, and `limit` query parameters to filter approved active items and sort prices cleanly on the server.
- **JWT & Role-Based Middleware Flow:** Authenticated requests attach both the signed `Authorization: Bearer <token>` header and HttpOnly `credentials: 'include'` cookies. On the Express backend, `verifyJwt` validates the JWT or Better Auth session, checks `isBlocked`, and passes `req.user` to `requireRole(...)` before any protected controller runs.

## Vercel Deployment

1. Import `Mohammad-Arifain-200/pizzahub-client` in Vercel (**Framework Preset:** `Vite`, **Build Command:** `npm run build`, **Output Directory:** `dist`).
2. Set `VITE_API_BASE_URL` and `VITE_APP_NAME` for both **Production** and **Preview**.
3. `vercel.json` rewrites SPA routes to `/index.html` while keeping `/assets/*` and `/src/assets/*` static so refreshing any route works cleanly.
