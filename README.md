# Utsava — Complete Event Management & Wedding Planning Platform

A full-stack Event Management and Wedding Planning Platform built with **React + Vite + Tailwind CSS** (JavaScript/JSX) and **Node.js + Express + MongoDB (Mongoose)**.

---

## Architecture & Directory Structure

```text
.
├── frontend/                 # React + Vite + Tailwind CSS (JS/JSX only)
│   ├── src/
│   │   ├── components/       # Layout, auth, home, common components
│   │   ├── context/          # AuthContext & AppContext
│   │   ├── data/             # Navigation & showcase metadata
│   │   ├── pages/            # Discovery, Packages & Builder, Planner, Portals
│   │   ├── services/         # Centralized API clients (credentials: 'include')
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   └── package.json
│
├── backend/                  # Express.js + Mongoose + Nodemailer + Meta WhatsApp Cloud API
│   ├── src/
│   │   ├── config/           # db.js, email.js, whatsapp.js
│   │   ├── controllers/      # auth, user, vendor, catalog, package, enquiry, quotation, event, notification, admin
│   │   ├── jobs/             # notificationRetryJob.js
│   │   ├── middleware/       # authMiddleware, roleMiddleware, csrfOriginMiddleware, rateLimitMiddleware, errorMiddleware
│   │   ├── models/           # 20+ Mongoose schemas with indexes & TTLs
│   │   ├── routes/           # Modular REST routes
│   │   ├── seed/             # seedDatabase.js
│   │   ├── services/         # emailService, whatsappService, otpService, notificationService, quotationService, reservationService, auditService
│   │   ├── templates/emails/ # Responsive branded HTML templates
│   │   ├── utils/            # ApiError, generateToken, sanitize
│   │   ├── validators/       # Zod validation schemas
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/                # Integration test suite using MongoDB + Supertest
│   ├── .env.example
│   └── package.json
└── README.md
```

---

## Prerequisites

- **Node.js** `>= 20`
- **MongoDB** `>= 6.0` (exclusively MongoDB via Mongoose)

---

## Installation & Environment Setup

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Configure `backend/.env`:
- `MONGODB_URI`: Your MongoDB connection string (e.g., `mongodb://127.0.0.1:27017/event_management`).
- `JWT_SECRET` & `COOKIE_SECRET`: Strong random secrets.
- `SMTP_*` & `EMAIL_FROM`: Nodemailer SMTP configuration for email verification, password recovery, and business notifications.
- `WHATSAPP_*`: Meta WhatsApp Cloud API credentials & approved template names (used strictly for mobile login OTP, forgot-password OTP, and password-changed security alerts).
- Optional `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_ADMIN_PHONE` for seeding an initial Admin account (or visit `/admin/setup` once when zero Admins exist).

Seed initial categories, demo venues, demo menus, demo packages, and demo vendors:

```bash
npm run seed
```

Run the backend server:

```bash
npm run dev
```

### 2. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
```

Ensure `frontend/.env` sets:

```env
VITE_API_URL=http://localhost:5000/api
```

Run the frontend development server:

```bash
npm run dev
```

Build for production:

```bash
npm run build
```

---

## Authentication & Notification Policy

- **Session Storage:** HTTP-only cookies (`utsava_session`) — never stored in `localStorage` or `sessionStorage`.
- **Roles:** `CUSTOMER`, `VENDOR`, `ADMIN`, `EVENT_MANAGER`. Public registration never accepts `ADMIN`.
- **Email Verification:** Dispatched via **Nodemailer** with hashed single-use token & 6-digit OTP stored in MongoDB (`EmailVerificationToken`).
- **WhatsApp OTP Policy:** Meta WhatsApp Cloud API is restricted to:
  1. Mobile-number login OTP (`POST /api/auth/request-login-otp`, `POST /api/auth/verify-login-otp`) — marks `isMobileVerified = true` only upon successful login verification.
  2. Forgot-password mobile OTP (`POST /api/auth/forgot-password/mobile`).
  3. Password-changed security alerts (`POST /api/auth/change-password`, `POST /api/auth/reset-password`).
  Ordinary business notifications via WhatsApp remain disabled in this release.

---

## Key REST API Endpoints

- **Auth:** `/api/auth/register`, `/api/auth/vendor/register`, `/api/auth/login`, `/api/auth/request-login-otp`, `/api/auth/verify-login-otp`, `/api/auth/verify-email`, `/api/auth/resend-email-verification`, `/api/auth/forgot-password/email`, `/api/auth/forgot-password/mobile`, `/api/auth/verify-forgot-password-otp`, `/api/auth/reset-password`, `/api/auth/change-password`, `/api/auth/logout`, `/api/auth/me`
- **Discovery & Catalog:** `/api/venues`, `/api/menus`, `/api/services`, `/api/media`, `/api/packages`, `/api/packages/custom-estimate`, `/api/vendor-categories`
- **Vendors:** `/api/vendors`, `/api/vendors/:idOrSlug`, `/api/vendors/me`, `/api/vendors/services`, `/api/vendors/me/availability`, `/api/vendors/me/enquiries`, `/api/vendors/me/assignments`
- **Enquiries, Events & Quotations:** `/api/enquiries`, `/api/events`, `/api/events/:id/functions`, `/api/events/:id/confirm`, `/api/events/:id/payments`, `/api/events/:id/expenses`, `/api/quotations`, `/api/quotations/:id/versions`, `/api/quotations/:id/approve`, `/api/quotations/:id/reject`
- **Admin:** `/api/admin/overview`, `/api/admin/vendors/pending`, `/api/admin/vendors/:id/approve`, `/api/admin/vendors/:id/reject`, `/api/admin/vendors/:id/suspend`, `/api/admin/vendors/:id/activate`, `/api/admin/audit-logs`, `/api/admin/notifications`

---

## Running Tests

```bash
cd backend
npm test
```
