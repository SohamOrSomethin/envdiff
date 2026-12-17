# CodeZero Development Log

Completed development log for **EnvDiff** using Code0 in VS Code.

---

## Entry 1: Environment Diff Comparison Engine
- **Target Files:** `server/src/services/config.service.js`, `server/src/controllers/config.controller.js`, `server/src/validators/config.validator.js`, `client/src/pages/DiffPage.jsx`, `client/src/api/configs.js`
- **Prompt / Approach:** Traced `Project`, `EnvConfig`, and the React API layer, then implemented `GET /api/projects/:projectId/diff?from=<env>&to=<env>` with categorized `added`, `removed`, `changed`, and `unchanged` variables and wired `DiffPage.jsx` with project/env selectors, summary cards, and a side-by-side comparison table.
- **What CodeZero Generated:** `compareEnvironments` in `config.service.js`, `diffQuerySchema` in `config.validator.js`, `compareEnvironments` API client helper, and the interactive `DiffPage.jsx` comparison UI.
- **What I Verified / Changed:** Verified that encrypted secrets with different random IVs are decrypted in memory before equality comparison so identical secrets are not falsely marked as `changed`, while still returning `'••••••••'` in masked responses. Added `from !== to` validation in `diffQuerySchema` and graceful handling when one environment has no snapshot yet (`fromVersion: null` / `toVersion: null`).
- **Outcome:** Diff API and `DiffPage.jsx` work end-to-end without leaking secret plaintext or ciphertext.

---

## Entry 2: Version History, Safe Rollback & `.env` Export
- **Target Files:** `server/src/services/config.service.js`, `server/src/controllers/config.controller.js`, `client/src/pages/ProjectDetailPage.jsx`, `client/src/api/configs.js`
- **Prompt / Approach:** Implemented `getConfigHistory`, `rollbackConfig`, and `exportEnvFile` in `config.service.js` and connected the History drawer, Rollback actions, and `.env` download button in `ProjectDetailPage.jsx`.
- **What CodeZero Generated:** Version history listing (metadata-only, no secret values), immutable rollback creating `latest + 1` with `Rollback to v<N>`, and `text/plain` `.env` export with `Content-Disposition` attachment headers.
- **What I Verified / Changed:** Confirmed rollback never mutates or deletes prior snapshots and re-encrypts cloned secrets with a fresh random IV. Verified `.env` export quotes values containing spaces, `#`, `=`, `$`, or quotes, and escapes `\r`/`\n` to prevent CRLF injection.
- **Outcome:** History, immutable rollback, and `.env` export are live and tested.

---

## Entry 3: AES-256-GCM Encryption at Rest
- **Target Files:** `server/src/utils/crypto.js`, `server/src/config/env.js`, `server/src/services/config.service.js`, `server/src/utils/seed.js`
- **Prompt / Approach:** Replaced passthrough stubs in `crypto.js` with Node `node:crypto` AES-256-GCM encryption/decryption using a 32-byte hex `ENCRYPTION_KEY`, random 12-byte IV, and auth tag stored as `enc:v1:<ivHex>:<authTagHex>:<ciphertextHex>`.
- **What CodeZero Generated:** `getEncryptionKey`, `encryptSecret`, and `decryptSecret` in `crypto.js`, `ENCRYPTION_KEY` format validation in `env.js`, and encrypted seed data in `seed.js`.
- **What I Verified / Changed:** Verified that missing or malformed `ENCRYPTION_KEY` fails cleanly with a clear `ApiError` (`INVALID_ENCRYPTION_KEY`), tampered payloads throw `DECRYPTION_FAILED`, and masked `GET`/`diff` responses never expose ciphertext or plaintext.
- **Outcome:** All `isSecret: true` values are encrypted at rest in MongoDB and masked by default in API responses.

---

## Entry 4: Debug & Edge-Case Audit
- **Target Files:** `server/src/validators/config.validator.js`, `server/src/services/config.service.js`, `client/src/pages/ProjectDetailPage.jsx`, `client/src/pages/DiffPage.jsx`
- **Prompt / Approach:** Traced the end-to-end flow from `ConfigTable.jsx` and `ProjectDetailPage.jsx` through `config.validator.js` to MongoDB and back to `DiffPage.jsx` to catch edge cases.
- **What CodeZero Generated:** Identified and fixed edge cases: `from === to` self-diff validation (`400`), missing environment snapshots in diff, `undefined` variable values defaulting to `""`, and client-side duplicate key validation before submit.
- **What I Verified / Changed:** Confirmed duplicate keys are rejected both client-side and server-side (`400 VALIDATION_ERROR`), and updated `health.test.js` after removing the `501` diff stub.
- **Outcome:** Cleaner validation errors and resilient handling of empty/missing environment states.

---

## Entry 5: Automated Vitest + Supertest Integration Suite
- **Target Files:** `server/tests/health.test.js`, `server/tests/crypto.test.js`, `server/tests/api.test.js`
- **Prompt / Approach:** Built an automated test suite using `mongodb-memory-server`, Vitest, and Supertest covering Project CRUD, error paths (`400`, `404`, `409`), cascade delete, snapshot versioning, AES-256-GCM encryption/masking, diff categorization, immutable rollback, and `.env` export.
- **What CodeZero Generated:** `crypto.test.js` (unit tests for AES-256-GCM) and `api.test.js` (end-to-end Supertest suite against `app.js` + in-memory MongoDB).
- **What I Verified / Changed:** Verified tests assert raw MongoDB documents contain `enc:v1:` ciphertext while masked API responses return `••••••••`, and `.env` exports escape `\n` and quote values with spaces.
- **Outcome:** Full API and crypto test suite passes alongside ESLint and Vite production build.
