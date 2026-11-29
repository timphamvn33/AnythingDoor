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

Make sure Docker Desktop is running, then from the repository root start the database:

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

For an existing database, run these migration and generation commands after updating to use named
menu tables. Existing menu items remain in the default "Menu items" table. New table rows must be
saved before they are visible to other users.
Owners can use the settings icon beside a table title to rename it. Save or cancel edits
to existing tables first; a new table can be renamed while its rows are being entered.
Duplicate drafts in a renamed table move with it.
The same settings menu can delete a table and all its menu items, including unsaved rows
and duplicate drafts, after confirmation. Items already in carts become unavailable.

### 4. Start the backend

Open a **second PowerShell terminal** in the repository root:

```powershell
cd backend
npm install
$env:DATABASE_URL = "postgresql://postgres:postgres@localhost:5432/anythingdoor?schema=public"
npm run start:dev
```

The backend runs at `http://localhost:3000`. Keep this terminal open.

### 5. Start the frontend

Open a **third PowerShell terminal** in the repository root:

```powershell
cd frontend
npm install
npm run dev
```

Open the URL printed by Vite (typically `http://localhost:5173`) in your browser. The frontend connects to the backend at `http://localhost:3000` by default. Keep the database, backend, and frontend running while using the app.

### Restaurant discovery with OpenStreetMap

```text
OSM_GEOCODER_URL=https://your-geocoder.example/search
OSM_OVERPASS_URL=https://your-overpass.example/api/interpreter
```

### SousLab menu browsing

Create an account at [SousLab](https://souslab.site/signin)

### Google Places restaurant photos
https://console.cloud.google.com/

## Deploy publicly (Vercel + Render + Neon)

This setup hosts the Vite frontend on Vercel, the NestJS API on Render, and PostgreSQL on Neon. You will need the repository pushed to GitHub.

### 1. Create the hosted database

In `Neon`

### 2. Deploy the backend

In `render`

### 3. Deploy the frontend

In `Vercel`
