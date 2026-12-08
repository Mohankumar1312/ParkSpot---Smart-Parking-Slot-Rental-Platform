# ParkSpot — PRD & Technical Documentation

---

## 1. Product Requirements Document (PRD)

### 1.1 Overview
ParkSpot is a web-based platform that connects private parking space owners with drivers seeking affordable, pre-bookable parking near metro stations, office complexes, and commercial hubs.

### 1.2 Problem Statement
Urban areas face significant parking challenges:
- Limited public parking infrastructure
- Poor visibility of available private slots
- Time wasted searching for parking in traffic
- Underutilised private spaces with no discovery channel
- Manual or informal rental arrangements with no accountability

### 1.3 Goals
| Priority | Goal |
|---|---|
| P0 | Drivers can find, view, and book nearby parking in under 3 minutes |
| P0 | Owners can list, manage, and track bookings for their spaces |
| P0 | Admins can verify listings and monitor platform health |
| P1 | Booking confirmation emails sent to both parties automatically |
| P1 | Owners can block unavailable dates |
| P2 | Revenue and utilisation reporting for owners and admins |

### 1.4 Non-Goals (Phase 1)
- Native mobile apps (iOS / Android)
- IoT / sensor-based real-time detection
- Automated gate / barrier control
- In-platform payment processing

### 1.5 User Personas

**Driver (Priya, 28, daily commuter)**
Needs: fast slot discovery near her metro station, confirmed booking before she leaves home, booking history.

**Owner (Ramesh, 45, apartment complex manager)**
Needs: easy listing creation, control over availability, visibility of bookings and earnings.

**Admin (Platform team)**
Needs: slot verification queue, user management, booking oversight, revenue reports.

### 1.6 User Stories

#### Driver
- As a driver, I can register and log in securely.
- As a driver, I can search for parking by location, date/time, and vehicle type.
- As a driver, I can view slot details (address, map, pricing, availability).
- As a driver, I can book a slot and receive email confirmation.
- As a driver, I can view and cancel my bookings.

#### Owner
- As an owner, I can register, create listings with pricing and availability.
- As an owner, I can block specific dates on my listing.
- As an owner, I can approve or auto-approve incoming bookings.
- As an owner, I can view all bookings and earnings per listing.
- As an owner, I can pause or reactivate a listing.

#### Admin
- As an admin, I can verify or reject parking listings.
- As an admin, I can manage all users and remove bad actors.
- As an admin, I can view all bookings and override their status.
- As an admin, I can view platform-wide revenue and top-utilised slots.

### 1.7 Key Performance Indicators
| KPI | Target |
|---|---|
| Search + booking flow | < 3 seconds |
| Registered users (Month 3) | 500+ |
| Parking slots listed (Month 3) | 100+ |
| Booking conversion rate | > 30% |
| Average slot utilisation | > 60% |
| Email delivery rate | > 95% |

---

## 2. Architecture Overview

```
┌────────────────────────────────────────────────────────┐
│                     Browser (React SPA)                 │
│  Home │ Search/Map │ Slot Detail │ Booking │ Dashboards │
└───────────────────────┬────────────────────────────────┘
                        │ HTTPS / REST
┌───────────────────────▼────────────────────────────────┐
│              Node.js + Express API  (:5000)             │
│  /api/auth  /api/slots  /api/bookings  /api/admin       │
│             JWT Middleware │ Role Guards                 │
└───────┬──────────────┬────────────────┬────────────────┘
        │              │                │
   MongoDB        Nodemailer       OpenStreetMap
  (Mongoose)        SMTP             (Leaflet)
```

---

## 3. Technical Stack

| Layer | Technology | Reason |
|---|---|---|
| Frontend | React 18, React Router v6 | Component model, SPA routing |
| State | React Context + hooks | Lightweight, no Redux needed |
| Map | React Leaflet + OpenStreetMap | Free, no API key required |
| HTTP client | Axios | Interceptors for auth headers |
| Backend | Node.js 18 + Express 4 | Fast REST API development |
| Database | MongoDB + Mongoose | Flexible schema, geospatial index |
| Auth | JWT + bcryptjs | Stateless, secure |
| Email | Nodemailer + SMTP | Booking notifications |
| Deployment | Vercel (frontend + backend) | Zero-config CI/CD |

---

## 4. Database Schema

### Users
```
_id, name, email, password (bcrypt), role (driver|owner|admin),
phone, isVerified, vehicles[{type, licensePlate}],
createdAt, updatedAt
```

### ParkingSlot
```
_id, owner (→User), title, description, address,
location { type: Point, coordinates: [lng, lat] },   ← 2dsphere index
photos[], totalSlots, vehicleTypes[],
pricing { hourly, daily, monthly },
availabilitySchedule { openTime, closeTime, daysOpen[] },
blockedDates[], autoApprove, isActive, isVerified,
createdAt, updatedAt
```

### Booking
```
_id, user (→User), slot (→ParkingSlot),
vehicle { type, licensePlate },
startTime, endTime, pricingType (hourly|daily|monthly),
totalAmount, status (pending|confirmed|cancelled|completed),
notes, createdAt, updatedAt
```

---

## 5. API Reference

### Auth
| Method | Endpoint | Body | Response |
|---|---|---|---|
| POST | /api/auth/register | name, email, password, role, phone | user + token |
| POST | /api/auth/login | email, password | user + token |

### Users
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | /api/users/me | JWT | Own profile |
| PUT | /api/users/me | JWT | Update name/phone/vehicles |
| GET | /api/users | Admin | All users |

### Parking Slots
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | /api/slots?lat&lng&vehicleType&maxDistance | — | Geo search |
| GET | /api/slots/:id | — | Slot details |
| POST | /api/slots | Owner | Create listing |
| PUT | /api/slots/:id | Owner | Update listing |
| DELETE | /api/slots/:id | Owner | Deactivate |
| GET | /api/slots/owner/my-listings | Owner | Own listings |

### Bookings
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | /api/bookings | JWT | Create booking |
| GET | /api/bookings/my | JWT | Driver's bookings |
| GET | /api/bookings/slot/:id | Owner | Slot's bookings |
| PATCH | /api/bookings/:id/status | JWT | Update status |

### Admin
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | /api/admin/stats | Admin | Platform KPI summary |
| GET | /api/admin/users | Admin | All users |
| DELETE | /api/admin/users/:id | Admin | Remove user |
| GET | /api/admin/slots | Admin | All slots (inc. unverified) |
| PATCH | /api/admin/slots/:id/verify | Admin | Verify/unverify slot |
| DELETE | /api/admin/slots/:id | Admin | Deactivate slot |
| GET | /api/admin/bookings | Admin | All bookings |
| PATCH | /api/admin/bookings/:id/status | Admin | Override status |
| GET | /api/admin/reports/revenue | Admin | Monthly revenue (6 mo) |
| GET | /api/admin/reports/utilization | Admin | Top slots by bookings |

---

## 6. Security

- Passwords hashed with bcryptjs (salt rounds: 10)
- JWT tokens expire in 30 days; stored in localStorage
- All mutation endpoints protected by `protect` middleware
- Role guards: `ownerOnly`, `adminOnly` on sensitive routes
- CORS configured; all API calls go through Axios interceptors

---

## 7. Setup & Running Locally

### Prerequisites
- Node.js 18+
- MongoDB (local) or MongoDB Atlas free tier

### Backend
```bash
cd backend
npm install
cp .env.example .env
# Edit .env: set MONGO_URI and JWT_SECRET
npm run dev          # http://localhost:5000
```

### Frontend
```bash
cd frontend
npm install
npm start            # http://localhost:3000
```

The frontend proxies `/api/*` to `localhost:5000` via the `proxy` field in `package.json`.

---

## 8. Deployment

### Frontend → Vercel
1. Push `frontend/` to a GitHub repo
2. Import into Vercel → it auto-detects Create React App
3. Set env variable: `REACT_APP_API_URL=https://your-backend.vercel.app/api`
4. Deploy — `vercel.json` handles SPA routing

### Backend → Vercel
1. Push `backend/` to a GitHub repo
2. Import into Vercel
3. Set env variables: `MONGO_URI`, `JWT_SECRET`, `SMTP_*`
4. Deploy — `vercel.json` routes all traffic to `server.js`

### Frontend → Netlify
1. Push `frontend/` to GitHub
2. Import into Netlify; build command: `npm run build`, publish: `build/`
3. `netlify.toml` handles redirect for SPA routing

---

## 9. Email Notifications

ParkSpot sends three types of transactional emails via Nodemailer:

| Event | Recipient | Template |
|---|---|---|
| Booking confirmed | Driver | Slot details, time, amount, booking ID |
| Booking cancelled | Driver | Cancellation notice |
| New booking received | Owner | Driver name, slot, time window |

**To enable:** set `SMTP_USER` and `SMTP_PASS` in `backend/.env`.
Works with Gmail App Passwords, SendGrid SMTP, or any SMTP provider.
Without SMTP config the app still works — notifications are logged to console only.

---

## 10. Future Enhancements

| Feature | Phase |
|---|---|
| Razorpay / Stripe payment integration | Phase 2 |
| Digital receipts (PDF) | Phase 2 |
| Mobile app (React Native) | Phase 3 |
| IoT-based real-time slot detection | Phase 3 |
| Dynamic pricing based on demand | Phase 3 |
| Metro / transit system integration | Phase 3 |
| Owner photo upload (AWS S3 / Cloudinary) | Phase 2 |
| In-app dispute resolution | Phase 2 |
