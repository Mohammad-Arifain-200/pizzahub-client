# PizzaHub — Pizza Ordering & Delivery Platform (Client)

PizzaHub is a full-stack, role-based pizza ordering and delivery marketplace connecting local pizzerias (Vendors), hungry Customers, and Platform Administrators.

---

## Repositories & Live Links

* **Live Client URL:** https://pizzahub-client-eosin.vercel.app/
* **Live Server API:** https://pizzahub-server-pi.vercel.app
* **Client Repository:** https://github.com/Mohammad-Arifain-200/pizzahub-client
* **Server Repository:** https://github.com/Mohammad-Arifain-200/Pizzahub-server

---

## Portal Links & Credentials

### Admin Access
* **Admin Login URL:** https://pizzahub-client-eosin.vercel.app/admin/login
* **Email:** `admin@pizzahub.com`
* **Password (`ADMIN_PASSWORD`):** `PizzaHub@123`

### Vendor Access
* **Vendor Login URL:** https://pizzahub-client-eosin.vercel.app/vendor/login
* **Vendor Registration URL:** https://pizzahub-client-eosin.vercel.app/vendor/register
* **Default Vendor Password (`vendor_PASSWORD`):** `PizzaHub@123`

| Vendor Email | Kitchen / Restaurant Name | Password |
| :--- | :--- | :--- |
| `vendor@pizzahub.bd` | Dhaka Woodfireco. | `PizzaHub@123` |
| `freevendor@pizzahub.bd` | Banani Crust Kitchen | `PizzaHub@123` |
| `hearth@pizzahub.bd` | Chattogram Bakehouse | `PizzaHub@123` |
| `vendor@pizzahub.com` | PizzaHub Official Kitchen | `PizzaHub@123` |

### Customer Access
* **Customer Login URL:** https://pizzahub-client-eosin.vercel.app/signin
* **Customer Sign Up URL:** https://pizzahub-client-eosin.vercel.app/signup

---

## Key Features

* **Customer Experience:** Interactive hero orbital pizza showcase, category exploration, advanced search & price sorting (`asc` / `desc`), location filtering, item details with multi-image view, wishlist/favorites, reviews & ratings, order placement with delivery date/address, and live order tracking/cancellation.
* **Vendor Dashboard:** Restaurant profile management, ImgBB/MongoDB image upload, menu CRUD with free-plan limit (3 items) vs. unlimited Premium listings, incoming order management (Accept / Reject), analytics charts, and Stripe Checkout subscription upgrade.
* **Admin Dashboard:** Overview statistics & charts, user management (search, role filter, block/unblock), menu moderation queue (pending / approved / rejected / inactive), and immutable platform transaction monitoring.
* **Security & Auth:** Better Auth + JWT role-based verification (`customer`, `vendor`, `admin`), Google OAuth support, dark/light theme toggle, toast notifications, and full reload persistence across protected routes.

---

## Technology Stack (Client)

* **Core & Build:** `react`, `react-dom`, `typescript`, `vite`, `@vitejs/plugin-react`
* **Styling & Animation:** `tailwindcss`, `@tailwindcss/vite`, `autoprefixer`, `motion`
* **Icons:** `lucide-react`

---

## Environment Variables (`client/.env`)

* `VITE_API_BASE_URL` — Backend API base URL (e.g., `http://localhost:3000` locally or `https://pizzahub-server-pi.vercel.app` in production)
* `VITE_APP_NAME` — Public brand name (`PizzaHub`)

---

## Local Installation & Setup

```bash
npm install
cp .env.example .env
# Set VITE_API_BASE_URL=http://localhost:3000
npm run dev
