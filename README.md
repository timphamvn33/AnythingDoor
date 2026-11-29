# Anything Door – Food Delivery App
(https://anything-door.vercel.app/)

A full-stack food delivery web application inspired by DoorDash. Built using modern technologies with a monolithic architecture and modular design.

---

## Features

- **Authentication & Authorization** (JWT, OAuth)
- **User Roles**: Customer, Restaurant Owner, Delivery Driver
- **Browse & Search Restaurants**
- **Restaurant Management Dashboard**
- **AI restaurant discovery and owner business assistant** (configure an OpenAI-compatible API)
- **Cart & Order Placement**
- **Real-time Order Tracking**
- **Notifications System**
- **Admin Panel (optional)**

---

## Tech Stack

| Layer                          | Tech                                                                         |
| ------------------------------ | ---------------------------------------------------------------------------- |
| **Backend**                    | [NestJS](https://nestjs.com/), [TypeScript](https://www.typescriptlang.org/) |
| **Database**                   | [PostgreSQL](https://www.postgresql.org/), [Prisma](https://www.prisma.io/)  |
| **Auth**                       | [Passport.js](http://www.passportjs.org/), JWT, OAuth2 (Google)              |
| **Cache/Jobs**                 | [Redis](https://redis.io/), [BullMQ](https://docs.bullmq.io/)                |
| **Real-Time**                  | [Socket.IO](https://socket.io/)                                              |
| **DevOps**                     | Docker, Docker Compose, GitHub Actions (CI/CD), AWS (or local dev)           |
| **Mail**                       | nodemailer                                                                   |
| **Restaurant Discover**        | OpenStreetMap                                                                |
| **MenuItems Discover**         | SousLab                                                                      |
| **Real time Restaurant Photo** | GooglePlace                                                                  |

---

---

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/timphamvn33/AnythingDoor
cd AnythingDoor
```

### 2. Start PostgreSQL

```powershell
docker compose up -d db
```

### 3. Set up the database

In a PowerShell terminal:

```powershell
cd db
npm install
$env:DATABASE_URL = "postgresql://postgres:postgres@localhost:5432/anythingdoor?schema=public"
$env:DATABASE_URL_UNPOOLED = $env:DATABASE_URL
npx prisma migrate deploy
npx prisma generate
```

### 4. Start the backend

Open a **second PowerShell terminal** in the repository root:

```powershell
cd backend
npm install
$env:DATABASE_URL = "postgresql://postgres:postgres@localhost:5432/anythingdoor?schema=public"
npm run start:dev
```

The backend runs at `http://localhost:3000`. Keep this terminal open.

New accounts require email verification before they are created. Configure `FRONTEND_URL`,
`SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and `MAIL_FROM` in the
backend environment (see `backend/.env.example`). Verification links expire after five
minutes; sign up again to request another link. Existing accounts can sign in as before.
The verification page asks for the signup password before creating the account, so an
unsolicited email cannot create an account merely by being opened.

### 5. Start the frontend

Open a **third PowerShell terminal** in the repository root:

```powershell
cd frontend
npm install
npm run dev
```

### Restaurant discovery with OpenStreetMap

```text
OSM_GEOCODER_URL=https://your-geocoder.example/search
OSM_OVERPASS_URL=https://your-overpass.example/api/interpreter
```

### SousLab menu browsing

[SousLab](https://souslab.site/signin)

### Google Places restaurant photos
https://console.cloud.google.com/

## Deploy publicly using (Vercel + Render + Neon)
