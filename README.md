# SwiftShip Pro — Courier Management System

SwiftShip Pro is a full-stack courier management, parcel tracking, and multi-role fleet dispatch web application built with React, Tailwind CSS, Framer Motion, Node.js, Express, JWT authentication, and MongoDB (via Mongoose) with an automatic persistent local store fallback.

## Project Structure

- `server.ts` — Express + Vite full-stack server entry point (port `3000`)
- `server/models.ts` — Mongoose schemas for `User` and `Shipment`
- `server/db.ts` — Database repository supporting MongoDB (`MONGODB_URI`) and atomic JSON persistence (`data/swiftship-db.json`)
- `server/auth.ts` — `scrypt` password hashing, JWT Bearer signing/verification, and role middleware
- `server/pricing.ts` — Authoritative shipping rate and delivery date calculator
- `server/routes.ts` — Complete REST API (`/api/track/:id`, `/api/pricing/calculate`, `/api/auth/*`, `/api/shipments/*`, `/api/staff/*`, `/api/admin/*`)
- `src/pages/` — `HomePage.tsx`, `TrackPage.tsx`, `BookingPage.tsx`, `AuthPage.tsx`, `CustomerDashboard.tsx`, `StaffDashboard.tsx`, `AdminDashboard.tsx`
- `src/components/` — `Navbar.tsx`, `Footer.tsx`, `AnimatedTruckScene.tsx`, `AnimatedCounter.tsx`, `TrackingTimeline.tsx`, `AdminCharts.tsx`

## Setup & Running Locally

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables (optional):**
   Copy `.env.example` to `.env`:
   - `MONGODB_URI`: Set your MongoDB connection string to persist data in MongoDB. If omitted, SwiftShip Pro persists all users and shipments in `data/swiftship-db.json`.
   - `ADMIN_PASSCODE`: Optional shared passcode for Admin Console access. If omitted, the Admin tab provides a one-time **Claim Initial Admin Workspace** setup form on first run.

3. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

4. **Build for production:**
   ```bash
   npm run build
   npm start
   ```
