# AnythingDoor

[Live application](https://anything-door.vercel.app/)

AnythingDoor is a food ordering and restaurant management application. It is implemented as a
**modular monolith**: a React single-page application communicates with a NestJS API, which owns
authentication, business rules, and persistence through Prisma and PostgreSQL.

## Contents

- [Architecture](#architecture)
- [Features](#features)
- [Technology](#technology)
- [Repository layout](#repository-layout)
- [Run locally](#run-locally)
- [Configuration and integrations](#configuration-and-integrations)
- [Build and tests](#build-and-tests)

## Architecture

```mermaid
flowchart LR
    Browser["Browser"]

    subgraph Frontend["React + TypeScript SPA"]
        Pages["Pages and components"]
        State["Auth and application contexts"]
        Client["API services / Axios"]
        Pages --> State --> Client
    end

    subgraph Backend["NestJS API — modular monolith"]
        Auth["JWT authentication and role guards"]
        Controllers["HTTP controllers"]
        Services["Domain services"]
        Prisma["Prisma client and shared database service"]
        Auth --> Controllers --> Services --> Prisma
        Events["Order events gateway<br/>Socket.IO"]
    end

    Database[("PostgreSQL")]
    Providers["External providers<br/>OpenStreetMap · Google Places<br/>SousLab · AI provider · email"]

    Browser --> Frontend
    Client -->|"HTTP / JSON · Bearer token"| Auth
    Client <-->|"Order updates"| Events
    Prisma --> Database
    Services <--> Providers
```

### Request flow

1. A page calls a frontend service, which sends an HTTP request through the shared Axios client.
   The client attaches the access token and handles token refresh.
2. NestJS authenticates protected requests with the JWT guard. Role guards restrict operations such
   as restaurant management and account administration.
3. Controllers route requests to domain services. Services apply validation and business rules,
   including restaurant ownership checks.
4. Services access PostgreSQL through Prisma. A response interceptor serializes Prisma decimal
   values for the API.
5. Order updates can also be delivered through the Socket.IO `/orders` namespace.

Frontend visibility is a UX affordance, not the security boundary: protected admin and owner
operations are checked by API guards and service-level ownership rules.

### Domain areas

| Area | Responsibility |
|---|---|
| Authentication and users | Signup verification, login, JWT sessions, profile and password flows |
| Restaurants and menu | Restaurant profiles, menu items, and menu sections |
| Orders and delivery | Cart/order lifecycle, restaurant order management, and delivery records |
| Employees | Restaurant employee records, schedules, shifts, and leave workflows |
| Administration | Owner/driver account creation and platform-wide restaurant, menu, and employee management |
| Discovery and integrations | Restaurant discovery, place photos, SousLab menu browsing, and chat assistance |

### Data model

```mermaid
erDiagram
    USER {
        String id PK
        Role_array role "buyer, admin, driver, restaurant_owner"
    }
    RESTAURANT {
        String id PK
        String ownerId FK "optional"
    }
    EMPLOYEE {
        String id PK
        String restaurantId FK
        String userId FK "optional"
    }
    USER o|--o{ RESTAURANT : owns
    RESTAURANT o|--o{ MENU_ITEM : offers
    USER ||--o{ ORDER : places
    RESTAURANT o|--o{ ORDER : receives
    ORDER ||--o{ ORDER_ITEM : contains
    MENU_ITEM o|--o{ ORDER_ITEM : references
    ORDER ||--o| DELIVERY : fulfilled_by
    USER o|--o{ DELIVERY : drives
    RESTAURANT ||--o{ EMPLOYEE : employs
    USER o|--o{ EMPLOYEE : linked_to
    EMPLOYEE ||--o{ WORK_SHIFT : clocks
    EMPLOYEE ||--o{ LEAVE_REQUEST : requests
```

The Prisma schema is the source for the relational model and its migrations. A user can hold multiple
roles. `restaurant_owner` and `admin` are user roles, not separate tables; an employee is a
restaurant-specific record, not a user role, and may optionally be linked to a user.

The following diagram shows management permissions, not additional database relationships:

```mermaid
flowchart LR
    Owner["User: restaurant_owner"] -->|owns and manages| OwnRestaurant["Owned restaurant"]
    OwnRestaurant -->|employs| OwnEmployee["Employee records"]
    Admin["User: admin"] -->|manages across restaurants| Restaurants["Restaurants and menus"]
    Admin -->|manages across restaurants| Employees["Employee records"]
    Admin -->|creates| Accounts["Owner and driver accounts"]
```

Owners manage employees at their own restaurants. Admin employee views omit private pay and personal
information. No direct admin-to-owner or admin-to-employee relationship is stored in the schema.

## Features

- Browse and search restaurants and menu items
- Create and manage restaurants and menus
- Place and manage orders, with live order events
- Manage employee records, schedules, shifts, and leave requests
- Admin tools for creating owner/driver accounts and managing restaurants, menus, and employees
- Admin employee views omit private pay and personal information
- JWT authentication, email verification, password reset, and role-based API access
- Restaurant discovery and photos, menu discovery, and AI-assisted chat

## Technology

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite, React Router, Tailwind CSS |
| Backend | NestJS, TypeScript, Passport, JWT, Socket.IO |
| Persistence | PostgreSQL, Prisma |
| Integrations | OpenStreetMap, Google Places, SousLab, email, AI provider |
| Local infrastructure | Docker Compose |

## Repository layout

```text
frontend/
  src/
    api/                  Axios client and API endpoint definitions
    components/           Shared layout, dialogs, tables, and UI
    context/              Authentication, cart, and order state
    pages/                Route-level screens
    schemas/              Frontend form and payload validation
    services/             API calls grouped by domain
backend/
  src/
    app/                  NestJS application composition
    auth/                 JWT, guards, roles, and authentication services
    restaurant/           Restaurant API and services
    menu-items/           Menu API and services
    orders/               Order domain
    restaurant-orders/    Restaurant order operations and order events
    employees/            Employee management and work flows
    admin/                Administrator account operations
    ...                   Other domain modules and integrations
  test/                   Node test-runner backend tests
db/
  prisma/
    schema.prisma         Data model
    migrations/           PostgreSQL schema migrations
  generated/prisma/       Generated Prisma client
docker-compose.yml        Local PostgreSQL and backend services
```

## Run locally

Requirements: Node.js, npm, and Docker Desktop.

### 1. Start PostgreSQL

From the repository root:

```powershell
docker compose up -d db
```

### 2. Install the schema and generate Prisma

In PowerShell:

```powershell
Set-Location db
npm install
$env:DATABASE_URL = "postgresql://postgres:postgres@localhost:5432/anythingdoor?schema=public"
$env:DATABASE_URL_UNPOOLED = $env:DATABASE_URL
npx prisma migrate deploy
npx prisma generate
```

### 3. Start the backend

Open another terminal at the repository root:

```powershell
Set-Location backend
npm install
npm run start:dev
```

The API listens on port `3000` by default.

### 4. Start the frontend

Open a third terminal at the repository root:

```powershell
Set-Location frontend
npm install
$env:VITE_API_BASE_URL = "http://localhost:3000"
npm run dev
```

Open the Vite URL printed in the terminal (normally `http://localhost:5173`).

## Configuration and integrations

The backend reads environment configuration from its `.env` files and process environment.
`DATABASE_URL` is required for database access. Configure application secrets and provider keys in
your local environment; do not commit them.

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection used by the application |
| `DATABASE_URL_UNPOOLED` | Direct PostgreSQL connection used for migrations |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | JWT signing secrets |
| `CORS_ORIGIN`, `FRONTEND_URL` | Frontend origin and email-link configuration |
| `OSM_GEOCODER_URL`, `OSM_OVERPASS_URL` | Restaurant discovery services |
| `GOOGLE_PLACES_API_KEY` | Restaurant place/photo integration |
| `SOUSLAB_API_KEY` | SousLab menu browsing integration |
| `OPENAI_API_KEY`, `OPENAI_BASE_URL`, `OPENAI_MODEL` | AI-assisted chat configuration |

Some integrations are optional; features that depend on an external provider require its
configuration.

## Build and tests

```powershell
Set-Location backend
npm run build
node --test
```

```powershell
Set-Location frontend
npm run build
```
