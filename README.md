# ParkSpot — Smart Parking Slot Rental Platform

A full-stack web application for discovering, reserving, and managing private parking spaces near metro stations, offices, and commercial hubs.

---

## Project Structure

```
parkspot/
├── backend/          # Node.js + Express REST API
│   ├── config/       # DB connection
│   ├── middleware/   # JWT auth
│   ├── models/       # Mongoose schemas (User, ParkingSlot, Booking)
│   ├── routes/       # API route handlers
│   └── server.js     # Entry point
│
└── frontend/         # React SPA
    └── src/
        ├── components/  # Navbar, SlotCard
        ├── context/     # AuthContext (global user state)
        ├── hooks/       # useSlots, useBookings
        ├── pages/       # Home, Search, SlotDetail, Auth, Bookings, Dashboard
        └── utils/       # Axios instance with interceptors
```

---

## Database Setup

### Option A — Seed with full sample data (recommended for dev/demo)
```bash
cd backend
npm run seed
```
Creates 5 users, 4 parking slots, 4 bookings and prints all login credentials.

### Option B — Create admin only (for fresh production setup)
```bash
cd backend
npm run create-admin
```
Creates only the admin account. Owners and drivers register through the UI.

**Default credentials after seeding:**

| Role | Email | Password |
|---|---|---|
| Admin | admin@parkspot.com | Admin@1234 |
| Owner 1 | owner1@parkspot.com | Owner@1234 |
| Owner 2 | owner2@parkspot.com | Owner@1234 |
| Driver 1 | driver1@parkspot.com | Driver@1234 |
| Driver 2 | driver2@parkspot.com | Driver@1234 |

> ⚠️ Change all passwords after first login in any non-dev environment.

---

## Quick Start

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env        # fill in MONGO_URI and JWT_SECRET
npm run dev                 # starts on :5000
```

### 2. Frontend

```bash
cd frontend
npm install
npm start                   # starts on :3000
```

---

## API Endpoints

| Method | Endpoint                    | Auth        | Description                     |
|--------|-----------------------------|-------------|---------------------------------|
| POST   | /api/auth/register          | —           | Register as driver or owner     |
| POST   | /api/auth/login             | —           | Login, returns JWT              |
| GET    | /api/users/me               | JWT         | Get own profile                 |
| PUT    | /api/users/me               | JWT         | Update profile                  |
| GET    | /api/slots                  | —           | Search slots (geo + filter)     |
| GET    | /api/slots/:id              | —           | Get one slot's details          |
| POST   | /api/slots                  | Owner JWT   | Create a listing                |
| PUT    | /api/slots/:id              | Owner JWT   | Update a listing                |
| DELETE | /api/slots/:id              | Owner JWT   | Deactivate a listing            |
| GET    | /api/slots/owner/my-listings| Owner JWT   | Owner's own listings            |
| POST   | /api/bookings               | JWT         | Book a slot                     |
| GET    | /api/bookings/my            | JWT         | Driver's booking history        |
| GET    | /api/bookings/slot/:slotId  | Owner JWT   | Bookings for a slot             |
| PATCH  | /api/bookings/:id/status    | JWT         | Confirm / cancel a booking      |

---

## Data Models

### User
`name · email · password (hashed) · role (driver/owner/admin) · phone · vehicles[]`

### ParkingSlot
`owner · title · address · location (GeoJSON Point) · totalSlots · vehicleTypes[] · pricing (hourly/daily/monthly) · availabilitySchedule · blockedDates[] · autoApprove`

### Booking
`user · slot · vehicle · startTime · endTime · pricingType · totalAmount · status (pending/confirmed/cancelled/completed)`

---

## Key Features Implemented

- **JWT authentication** with role-based access (driver / owner / admin)
- **Geospatial slot search** using MongoDB 2dsphere index + `$near`
- **Real-time map** with OpenStreetMap + React Leaflet
- **Automatic pricing calculation** at booking time
- **Owner dashboard** — list, pause/activate, view bookings
- **Driver dashboard** — booking history, cancel bookings
- **Protected routes** on both frontend and backend

---

## Tech Stack

| Layer     | Technology                        |
|-----------|-----------------------------------|
| Frontend  | React 18, React Router v6, Axios  |
| Map       | React Leaflet + OpenStreetMap     |
| Backend   | Node.js, Express.js               |
| Database  | MongoDB + Mongoose                |
| Auth      | JWT + bcryptjs                    |
| Styling   | Custom CSS (no framework)         |

---

## Next Steps

- [ ] Payment integration (Razorpay / Stripe)
- [ ] Email notifications on booking
- [ ] Admin panel for slot verification
- [ ] Image upload for listings (AWS S3 / Cloudinary)
- [ ] Dynamic pricing engine
