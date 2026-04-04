# Grand Oryx - 5-Star Hotel Management System

A full-stack staff and guest-facing platform for operations, bookings, billing, and in-room services — built for the hackathon demo with Grand Oryx branding (teal palette, Poppins, Material Rounded icons).

## Team credits

| Name | Role |
|------|------|
| **Yousef Masri** | Team Leader & Backend Architect |
| **Mustafa Shimmari** | Frontend Specialist & Full-Stack Developer |

## Features

- **Multi-currency (AED / USD)** — Staff toggle persists via `?curr=` and cookie; amounts stored in AED, USD derived at display time.
- **VIP guest system** — Staff-controlled `is_vip` flag, gold VIP treatment on dashboard arrivals, rooms, booking form alert, and guest profile.
- **180-room live floor plan** — Collapsible grid on the dashboard with status-colored tiles and hover detail (primary room-status visual).
- **Promo code engine** — Admin-managed codes for public booking discounts; snapshot on checkout for invoicing.
- **Early checkout penalty** — 50% of prorated remaining nights when checkout occurs before scheduled departure; reflected on folio and PDF.
- **Guest service portal** — `/guest-portal` for in-stay requests (food, laundry, cleaning, maintenance).

## Setup instructions

1. **Clone** this repository.
2. Install dependencies: `npm install`
3. Configure **`.env.local`** with at least:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `AUTH_SECRET` (long random string; required for staff sessions)
4. Apply **`database-schema.sql`** (and optional **`demo-seed-guests-bookings.sql`**) in the Supabase SQL Editor so tables, invoice columns, VIP flag, and demo data exist.
5. Start the dev server: `npm run dev`
6. Production build: `npm run build`

## Test accounts (for judges / grading)

**Admin (full permissions)**  
- Username: `admin_yousef`  
- Password: `Admin123!`

**Front desk (limited — no Management, Invoices, Billing, Services)**  
- Username: `desk_staff`  
- Password: `Staff123!`

---

*Grand Oryx HMS — hackathon submission build.*
