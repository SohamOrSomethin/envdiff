# EnvDiff

> A lightweight MERN-stack environment variable & configuration manager for dev teams to track `dev`, `staging`, and `prod` `.env` drift, manage immutable version history, mask secrets, and safely roll back bad configs.

---

## 1. Project Name and Description

**EnvDiff** helps engineering teams keep environment configuration consistent across `dev`, `staging`, and `prod`. Instead of sharing ad-hoc `.env` files in chat, teams can store immutable configuration snapshots per environment, mask sensitive values in the UI, and prepare for safe diffing, rollbacks, and encrypted storage.

This repository is the **base foundation** with a working vertical slice (Project CRUD + saving/reading latest environment snapshots + clean React UI shell) and clearly marked `TODO(code0)` stubs for the next wave of features.

---

## 2. Features and Functionality

### Implemented Features
- **Project Management:** Create, list, update, and cascade-delete projects with auto-generated URL-safe slugs.
- **Immutable Environment Snapshots:** Save versioned variable snapshots (`dev`, `staging`, `prod`) with auto-incrementing version numbers (`v1`, `v2`, ...).
- **Environment Diff Engine:** Compare any two environments (`dev`, `staging`, `prod`) with categorized `added`, `removed`, `changed`, and `unchanged` variables and summary counts.
- **Version History & Safe Rollback:** Browse historical snapshots per environment and roll back by creating a new immutable version without mutating past history.
- **`.env` File Export:** Download the latest environment snapshot as a properly quoted `.env` file with CRLF injection protection.
- **AES-256-GCM Secret Encryption & Masking:** Variables marked `isSecret: true` are encrypted at rest with a random 12-byte IV + auth tag and masked as `••••••••` in API responses and UI tables unless explicitly revealed.
- **Validation, Standardized Errors & Tests:** Zod request/env validation, consistent `{ success, data | error }` JSON responses, and Vitest + Supertest integration tests.
- **Seed Data:** Sample `payments-api` project with realistic fake drift across `dev`, `staging`, and `prod`.

### Known Limitations
- No user authentication or role-based access control (RBAC) is included; intended for local or internal team setups.
- Bulk `.env` paste import in the UI is not yet included (variables are added/edited via the snapshot row editor).
- Secret values in `ProjectDetailPage` are not pre-filled when editing an existing snapshot so secrets must be re-entered when saving a new version.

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

Code0 (VS Code extension) was used iteratively to implement the core differentiating features on top of the MERN base repository: tracing the Mongoose/Express/React data flow, implementing the diff comparison engine, building immutable rollback and `.env` export, adding AES-256-GCM secret encryption, auditing validation edge cases, and writing a Vitest + Supertest integration suite. Every generated change was independently reviewed, edge-tested, and verified with automated tests, ESLint, and a Vite production build.

---

## 9. Specific CodeZero Development Tasks

| Task | How CodeZero Helped | Independently Verified / Changed | Outcome |
| :--- | :--- | :--- | :--- |
| **1. Environment Diff Engine** | Implemented `compareEnvironments` in `config.service.js` and wired `DiffPage.jsx` with summary counts and side-by-side table. | Verified secrets are decrypted in memory before equality comparison so identical secrets with different IVs are marked `unchanged`, while output remains masked. Added `from !== to` guard. | Working diff API & UI |
| **2. History, Rollback & `.env` Export** | Implemented `getConfigHistory`, `rollbackConfig`, and `exportEnvFile` and wired them into `ProjectDetailPage.jsx`. | Verified rollback creates `latest + 1` immutably and `.env` export quotes special characters and escapes `\r`/`\n`. | Working history, rollback & export |
| **3. AES-256-GCM Secret Encryption** | Implemented `encryptSecret`/`decryptSecret` in `crypto.js` with random 12-byte IVs and auth tags. | Verified missing/invalid `ENCRYPTION_KEY` fails cleanly and raw DB documents store `enc:v1:` ciphertext while masked API responses return `••••••••`. | Secrets encrypted at rest |
| **4. Debug & Edge-Case Audit** | Traced end-to-end save/compare flow across `ProjectDetailPage.jsx`, `config.validator.js`, and `DiffPage.jsx`. | Fixed `from === to` self-diff, missing snapshot handling in diff, `undefined` value defaults, and client-side duplicate key checks. | Improved validation & resilience |
| **5. Integration Test Suite** | Added `crypto.test.js` and `api.test.js` using Vitest, Supertest, and `mongodb-memory-server`. | Verified 400/404/409 error paths, cascade delete, diff categorization, immutable rollback, and `.env` export formatting. | Full test suite passing |
