# EnvDiff Architecture & API Contract

## Data Models

### `Project`
| Field | Type | Constraints |
| :--- | :--- | :--- |
| `name` | String | Required, trimmed, 2–60 chars |
| `slug` | String | Required, unique, lowercase kebab-case (auto-generated from `name` if omitted) |
| `description` | String | Default `""`, max 300 chars |
| `createdAt` | Date | Managed by Mongoose `timestamps: true` |
| `updatedAt` | Date | Managed by Mongoose `timestamps: true` |

### `EnvConfig` (Immutable Snapshots)
| Field | Type | Constraints |
| :--- | :--- | :--- |
| `projectId` | ObjectId | Ref `Project`, required, indexed |
| `environment` | String | Enum `["dev", "staging", "prod"]`, required |
| `version` | Number | Required, integer `>= 1` |
| `variables` | Array | `{ key (^[A-Z_][A-Z0-9_]*$), value, isSecret (default false), note (default "") }`, unique keys per snapshot |
| `changeSummary` | String | Default `""`, max 200 chars |
| `createdAt` | Date | Managed by Mongoose (`updatedAt: false`) |

- Unique compound index: `{ projectId: 1, environment: 1, version: -1 }`

---

## Standardized Response Format

### Success
```json
{
  "success": true,
  "data": {}
}
```

### Error
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable message",
    "details": []
  }
}
```

| Condition | HTTP Status | Error Code |
| :--- | :--- | :--- |
| `ZodError` | `400` | `VALIDATION_ERROR` |
| Mongoose `ValidationError` | `400` | `VALIDATION_ERROR` |
| Mongoose `CastError` | `400` | `INVALID_ID` |
| MongoDB duplicate key (`11000`) | `409` | `DUPLICATE_RESOURCE` |
| Custom `ApiError` | Custom | Custom |
| Unhandled error | `500` | `INTERNAL_SERVER_ERROR` |

---

## API Endpoints

### Implemented
| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service & DB connectivity status |
| `GET` | `/api/projects` | List all projects (`updatedAt` desc) with latest snapshot version metadata |
| `POST` | `/api/projects` | Create a new project |
| `GET` | `/api/projects/:projectId` | Fetch a single project |
| `PATCH` | `/api/projects/:projectId` | Update `name` and/or `description` |
| `DELETE` | `/api/projects/:projectId` | Delete project and cascade-delete its `EnvConfig` snapshots |
| `GET` | `/api/projects/:projectId/configs` | Latest snapshot per environment (`dev`, `staging`, `prod`). Secrets masked unless `?reveal=true` |
| `POST` | `/api/projects/:projectId/configs/:env` | Save a new immutable snapshot for `:env` with auto-incremented `version` |

### Stubbed (`501 Not Implemented` — `TODO(code0)`)
| Method | Path | Planned Feature |
| :--- | :--- | :--- |
| `GET` | `/api/projects/:projectId/configs/:env/history` | List all historical versions for an environment |
| `POST` | `/api/projects/:projectId/configs/:env/rollback` | Roll back to a target version by creating a new snapshot |
| `GET` | `/api/projects/:projectId/configs/:env/export` | Export latest (or specified) snapshot as `.env` text |
| `GET` | `/api/projects/:projectId/diff?from=staging&to=prod` | Compare two environments and report added/removed/changed keys |

---

## `TODO(code0)` Backlog
1. **Diff Comparison Engine:** Implement `compareEnvironments` in `config.service.js` and wire `DiffPage.jsx`.
2. **Version History & Rollback:** Implement `getConfigHistory` and `rollbackConfig` in `config.service.js` (never mutate past versions; clone into `latest + 1`).
3. **`.env` Export & Bulk Import:** Implement `exportEnvFile` in `config.service.js` and add a `.env` paste parser on the client/server.
4. **AES-256-GCM Encryption at Rest:** Implement `encrypt` / `decrypt` in `server/src/utils/crypto.js` using `ENCRYPTION_KEY`, and encrypt `isSecret: true` values on write.
5. **Automated API Test Suite:** Add Vitest + Supertest tests covering validation, 404/409 error paths, and full project/config workflows.
