# EnvDiff

> A lightweight MERN-stack environment variable & configuration manager for dev teams to track `dev`, `staging`, and `prod` `.env` drift, manage immutable version history, mask secrets, and safely roll back bad configs.

---

## 1. Project Name and Description

**EnvDiff** helps engineering teams keep environment configuration consistent across `dev`, `staging`, and `prod`. Instead of sharing ad-hoc `.env` files in chat, teams can store immutable configuration snapshots per environment, mask sensitive values in the UI, and prepare for safe diffing, rollbacks, and encrypted storage.

This repository is the **base foundation** with a working vertical slice (Project CRUD + saving/reading latest environment snapshots + clean React UI shell) and clearly marked `TODO(code0)` stubs for the next wave of features.

---

## 2. Features and Functionality

### Implemented (Base Foundation)
- **Project Management:** Create, list, update, and cascade-delete projects with auto-generated URL-safe slugs.
- **Immutable Environment Snapshots:** Save versioned variable snapshots (`dev`, `staging`, `prod`) with auto-incrementing version numbers (`v1`, `v2`, ...).
- **Secret Masking:** Variables marked `isSecret: true` are masked as `••••••••` by default in API responses and UI tables.
- **Validation & Standardized Errors:** Zod request/env validation and consistent `{ success, data | error }` JSON responses.
- **Seed Data:** Sample `payments-api` project with realistic fake drift across `dev`, `staging`, and `prod`.

### Planned (`TODO(code0)` Stubs — `501 Not Implemented`)
- **Environment Diff Engine:** Compare `dev` vs `staging` vs `prod` to highlight missing, added, and changed keys.
- **Version History & Rollback:** Browse all historical snapshots for an environment and safely roll back by creating a new version.
- **`.env` Export & Bulk Import:** Download `.env` files and parse pasted `.env` blocks.
- **AES-256-GCM Encryption at Rest:** Encrypt `isSecret: true` values before storing in MongoDB.
- **Expanded API Test Suite:** Full Supertest coverage for validation, error paths, and workflows.

### Known Limitations
- Secret values are currently stored as plaintext in MongoDB and masked at the API response layer until AES-256-GCM encryption in `server/src/utils/crypto.js` is implemented.
- No user authentication or RBAC is included in the base repository; intended for local/internal team setups until auth is added.
- Diffing, history/rollback, and `.env` export/import endpoints currently return `501 Not Implemented`.

---

## 3. Technologies Used

- **Backend:** Node.js 20+ (ES Modules), Express, MongoDB, Mongoose, Zod, Helmet, CORS, Morgan, dotenv
- **Frontend:** React, Vite, React Router, Axios, Tailwind CSS, Lucide React
- **Testing & Quality:** Vitest, Supertest, ESLint, Prettier
- **Infrastructure:** Docker Compose (MongoDB 7)

---

## 4. Application Architecture

```mermaid
flowchart LR
    UI["React + Vite Client (Tailwind, Router, Axios)"] -->|HTTP /api/*| Express["Express App (Helmet, CORS, Morgan)"]
    Express --> Validate["Zod Validation Middleware"]
    Validate --> Controllers["Controllers"]
    Controllers --> Services["Services (Business Logic & Stubs)"]
    Services --> Models["Mongoose Models (Project, EnvConfig)"]
    Models --> DB[("MongoDB 7")]
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for full data models, API contracts, and the `TODO(code0)` roadmap.

---

## 5. Setup and Installation Instructions

### Prerequisites
- Node.js 20+ and npm 10+
- MongoDB 7 (local install or Docker Desktop)

### Steps
1. **Start MongoDB** (optional Docker Compose):
   ```bash
   docker compose up -d
   ```
2. **Configure environment variables:**
   ```bash
   cp server/.env.example server/.env
   cp client/.env.example client/.env
   ```
3. **Install dependencies:**
   ```bash
   npm --prefix server install
   npm --prefix client install
   ```

---

## 6. Instructions to Run the Application

1. **Seed sample data** (creates `payments-api` with `dev`, `staging`, and `prod` snapshots):
   ```bash
   npm run seed
   ```
2. **Start the backend API** (runs on `http://localhost:5000`):
   ```bash
   npm run dev:server
   ```
3. **Start the frontend** (runs on `http://localhost:5173`):
   ```bash
   npm run dev:client
   ```
4. **Run tests & lint:**
   ```bash
   npm test
   npm run lint
   ```

---

## 7. Screenshots or Short Demonstration

_Placeholder: Add screenshots or a short GIF/recording of the Dashboard, Project Detail (`dev`/`staging`/`prod` tabs), and Diff view once features are completed._

---

## 8. AI Development Experience

_Placeholder: Document how Frigga CodeZero was used during development — prompt strategies, iteration workflow, and verification steps._

---

## 9. Specific CodeZero Development Tasks

| Task | How CodeZero Helped | Independently Verified / Changed | Outcome |
| :--- | :--- | :--- | :--- |
| _Task 1: Environment Diff Engine_ | _TBD_ | _TBD_ | _Pending_ |
| _Task 2: Version History & Rollback_ | _TBD_ | _TBD_ | _Pending_ |
| _Task 3: `.env` Export & Bulk Import_ | _TBD_ | _TBD_ | _Pending_ |
| _Task 4: AES-256-GCM Secret Encryption_ | _TBD_ | _TBD_ | _Pending_ |
| _Task 5: Full API Integration Test Suite_ | _TBD_ | _TBD_ | _Pending_ |
