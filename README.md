# CampusCare — Smart Campus Complaint & Maintenance Management System

> **"Making Every Campus Better, One Complaint at a Time."**

CampusCare is a complete full-stack web application built for reporting, locating, assigning, and resolving campus maintenance issues across **Student**, **Administrator**, and **Maintenance Staff** portals.

---

## Key Features

- **Landing Page & Branding**: Responsive Navy/White/Sky-Blue SaaS landing page with custom SVG branding, campus illustration, workflow steps, benefits, contact desk, and direct Student/Admin/Staff login portals.
- **Role-Based Authentication & Security**:
  - Salted `scrypt` password hashing + HMAC-SHA256 JWT tokens.
  - Strict RBAC: Students access only their own complaints; Maintenance Staff access only assigned tickets; Administrators oversee all tickets, staff, and student accounts.
- **Live Browser GPS & Leaflet + OpenStreetMap Integration**:
  - Explicit `"Detect My Current Location"` button using the browser `navigator.geolocation` API (`enableHighAccuracy: true`).
  - Interactive Leaflet + OpenStreetMap map with accuracy radius, drag-to-adjust / click-to-adjust pin, confirmation state, and manual coordinate/landmark fallback if permission is denied.
  - Zero fabricated/random GPS coordinates.
- **Multiple Image Uploads**: Multer-powered local image storage (`5 MB` per file, up to `5` images per submission or completion update).
- **Real-Time Updates & Notifications**: Server-Sent Events (`/api/events`) deliver live in-app toast alerts, notification bell updates, and table refreshes, plus optional SMTP email notifications via `nodemailer`.
- **Admin Analytics & CSV Export**: Interactive Recharts dashboards (Category, Status, Monthly Trends, Resolution Statistics) and one-click filtered CSV exports.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons, Recharts, Leaflet + OpenStreetMap
- **Backend**: Node.js (v24+), Express, TypeScript, Multer, Helmet, Nodemailer, Server-Sent Events
- **Database**: SQLite (`node:sqlite` built-in `DatabaseSync`) with 6 normalized entities:
  1. `users` (`User`)
  2. `maintenance_staff` (`MaintenanceStaff`)
  3. `complaints` (`Complaint`)
  4. `assignments` (`Assignment`)
  5. `complaint_updates` (`ComplaintUpdate`)
  6. `notifications` (`Notification`)

---

## Getting Started Locally

### 1. Install Dependencies
```bash
npm install
npm --prefix server install
npm --prefix client install
```
*(On Windows PowerShell with script execution restricted, use `npm.cmd` instead of `npm`.)*

### 2. Configure Environment (Optional)
Copy `server/.env.example` to `server/.env` if you want to customize the port, JWT secret, default admin credentials, or SMTP email settings:
```bash
copy server\.env.example server\.env
```

### 3. Run Development Servers (API + Web)
```bash
npm run dev
```
- **Frontend**: `http://localhost:5173`
- **Backend API**: `http://localhost:4000`

### 4. Portal Routes & Initial Administrator Setup
On first startup, if no administrator exists in the database, CampusCare automatically creates one using `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `server/.env` (see `server/.env.example`):

- **Student Registration & Login**: `/register` and `/login`
- **Admin Login & Dashboard**: `/admin/login` → `/admin/dashboard` (discreet portal; no public admin registration)
- **Maintenance Staff Login**: `/staff/login` (accounts created by an authorized Admin inside `/admin/staff`)

### 5. Build & Run Tests
```bash
npm run build
npm test
```

---

## Optional Email Integration (SMTP)
To enable real email notifications alongside in-app real-time notifications, configure these variables in `server/.env`:
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM="CampusCare <your-email@gmail.com>"
```
If left blank, CampusCare runs cleanly with in-app notifications enabled and skips outgoing SMTP calls.

---

## Deploying to Render (Unified Full-Stack App)

CampusCare is packaged as a single unified Node.js + Express + React production app (`npm run render:build` builds both `server` and `client`, and `npm start` serves the API, uploads, and React SPA from one port).

### Option A: Render Blueprint (`render.yaml`)
1. Push this repository to GitHub.
2. In Render, click **New → Blueprint** and connect your GitHub repository.
3. Render automatically reads `render.yaml`, prompts you for `ADMIN_PASSWORD`, generates a secure `JWT_SECRET`, builds with `npm install && npm run render:build`, and starts with `npm start`.

### Option B: Manual Render Web Service
- **Runtime**: Node (`>= 22.18.0`, `.node-version` set to `24`)
- **Build Command**: `npm install && npm run render:build`
- **Start Command**: `npm start`
- **Health Check Path**: `/api/health`
- **Environment Variables**:
  - `NODE_ENV=production`
  - `JWT_SECRET=<strong-random-secret>`
  - `ADMIN_EMAIL=admin@campuscare.edu`
  - `ADMIN_PASSWORD=<your-admin-password>`

> **Note on Persistence**: Render's free tier uses an ephemeral filesystem across redeploys. For persistent SQLite storage and uploaded photos across deploys, attach a Render Disk (paid plan) mounted at `/var/data` and set `DATABASE_PATH=/var/data/campuscare.db` and `UPLOAD_DIR=/var/data/uploads`.
