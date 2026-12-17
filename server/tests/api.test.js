import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { Project } from '../src/models/Project.js';
import { EnvConfig } from '../src/models/EnvConfig.js';

let mongoServer;
const TEST_ENCRYPTION_KEY = 'abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789';

beforeAll(async () => {
  env.ENCRYPTION_KEY = TEST_ENCRYPTION_KEY;
  mongoServer = await MongoMemoryServer.create();
  await connectDB(mongoServer.getUri());
}, 60000);

afterAll(async () => {
  await disconnectDB();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

beforeEach(async () => {
  await EnvConfig.deleteMany({});
  await Project.deleteMany({});
});

describe('EnvDiff API Integration Suite', () => {
  describe('Project CRUD & Validation', () => {
    it('creates, lists, fetches, updates, and cascade-deletes a project', async () => {
      const createRes = await request(app)
        .post('/api/projects')
        .send({ name: 'Billing Service', description: 'Handles invoices' });

      expect(createRes.status).toBe(201);
      expect(createRes.body.success).toBe(true);
      expect(createRes.body.data.slug).toBe('billing-service');
      const projectId = createRes.body.data._id;

      // Save a config snapshot so we can verify cascade delete
      await request(app)
        .post(`/api/projects/${projectId}/configs/dev`)
        .send({
          variables: [{ key: 'PORT', value: '3000', isSecret: false }],
          changeSummary: 'Initial dev',
        });

      const listRes = await request(app).get('/api/projects');
      expect(listRes.status).toBe(200);
      expect(listRes.body.data).toHaveLength(1);
      expect(listRes.body.data[0].latestVersions.dev).toBe(1);

      const getRes = await request(app).get(`/api/projects/${projectId}`);
      expect(getRes.status).toBe(200);
      expect(getRes.body.data.name).toBe('Billing Service');

      const patchRes = await request(app)
        .patch(`/api/projects/${projectId}`)
        .send({ description: 'Updated description' });
      expect(patchRes.status).toBe(200);
      expect(patchRes.body.data.description).toBe('Updated description');

      const delRes = await request(app).delete(`/api/projects/${projectId}`);
      expect(delRes.status).toBe(200);
      expect(delRes.body.data.deletedConfigsCount).toBe(1);

      const remainingConfigs = await EnvConfig.countDocuments({ projectId });
      expect(remainingConfigs).toBe(0);
    });

    it('returns 400 on invalid ObjectId', async () => {
      const res = await request(app).get('/api/projects/not-a-valid-id');
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('returns 409 on duplicate project slug', async () => {
      await request(app).post('/api/projects').send({ name: 'Auth API', slug: 'auth-api' });
      const dupRes = await request(app)
        .post('/api/projects')
        .send({ name: 'Auth API 2', slug: 'auth-api' });

      expect(dupRes.status).toBe(409);
      expect(dupRes.body.success).toBe(false);
      expect(dupRes.body.error.code).toBe('DUPLICATE_RESOURCE');
    });
  });

  describe('Snapshots, Encryption & Masking', () => {
    it('auto-increments versions, encrypts secrets at rest, and masks by default', async () => {
      const projRes = await request(app).post('/api/projects').send({ name: 'Orders API' });
      const projectId = projRes.body.data._id;

      const v1Res = await request(app)
        .post(`/api/projects/${projectId}/configs/staging`)
        .send({
          variables: [
            { key: 'PORT', value: '8080', isSecret: false },
            { key: 'API_SECRET', value: 'demo_secret_v1', isSecret: true },
          ],
          changeSummary: 'v1',
        });

      expect(v1Res.status).toBe(201);
      expect(v1Res.body.data.version).toBe(1);
      expect(v1Res.body.data.variables[1].value).toBe('••••••••');

      // Confirm DB stores ciphertext, not plaintext
      const rawDoc = await EnvConfig.findById(v1Res.body.data._id).lean();
      expect(rawDoc.variables[1].value).toMatch(/^enc:v1:/);
      expect(rawDoc.variables[1].value).not.toContain('demo_secret_v1');

      // Masked GET
      const maskedGet = await request(app).get(`/api/projects/${projectId}/configs`);
      expect(maskedGet.status).toBe(200);
      expect(maskedGet.body.data.staging.variables[1].value).toBe('••••••••');

      // Revealed GET
      const revealedGet = await request(app).get(`/api/projects/${projectId}/configs?reveal=true`);
      expect(revealedGet.status).toBe(200);
      expect(revealedGet.body.data.staging.variables[1].value).toBe('demo_secret_v1');
    });

    it('rejects duplicate variable keys in the same snapshot with 400', async () => {
      const projRes = await request(app).post('/api/projects').send({ name: 'Dup Keys' });
      const projectId = projRes.body.data._id;

      const res = await request(app)
        .post(`/api/projects/${projectId}/configs/dev`)
        .send({
          variables: [
            { key: 'PORT', value: '3000', isSecret: false },
            { key: 'PORT', value: '4000', isSecret: false },
          ],
        });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('Diff Engine, History, Rollback & .env Export', () => {
    it('categorizes added, removed, changed, and unchanged variables while masking secrets', async () => {
      const projRes = await request(app).post('/api/projects').send({ name: 'Payments' });
      const projectId = projRes.body.data._id;

      await request(app)
        .post(`/api/projects/${projectId}/configs/staging`)
        .send({
          variables: [
            { key: 'LOG_LEVEL', value: 'info', isSecret: false },
            { key: 'PORT', value: '8080', isSecret: false },
            { key: 'SHARED_SECRET', value: 'same_secret_val', isSecret: true },
            { key: 'STAGING_ONLY', value: 'true', isSecret: false },
          ],
        });

      await request(app)
        .post(`/api/projects/${projectId}/configs/prod`)
        .send({
          variables: [
            { key: 'LOG_LEVEL', value: 'warn', isSecret: false },
            { key: 'PORT', value: '8080', isSecret: false },
            { key: 'SHARED_SECRET', value: 'same_secret_val', isSecret: true },
            { key: 'PROD_ONLY_KEY', value: 'demo_prod_secret', isSecret: true },
          ],
        });

      const diffRes = await request(app).get(
        `/api/projects/${projectId}/diff?from=staging&to=prod`
      );

      expect(diffRes.status).toBe(200);
      expect(diffRes.body.data.summary).toEqual({
        added: 1,
        removed: 1,
        changed: 1,
        unchanged: 2,
      });

      // Secrets must remain masked in diff output
      expect(diffRes.body.data.added[0]).toMatchObject({
        key: 'PROD_ONLY_KEY',
        value: '••••••••',
        isSecret: true,
      });
      const secretUnchanged = diffRes.body.data.unchanged.find((u) => u.key === 'SHARED_SECRET');
      expect(secretUnchanged.value).toBe('••••••••');
    });

    it('rejects self-diff (from === to) with 400', async () => {
      const projRes = await request(app).post('/api/projects').send({ name: 'Self Diff' });
      const res = await request(app).get(
        `/api/projects/${projRes.body.data._id}/diff?from=dev&to=dev`
      );
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('lists history, performs immutable rollback, and exports properly quoted .env', async () => {
      const projRes = await request(app).post('/api/projects').send({ name: 'Export App' });
      const projectId = projRes.body.data._id;

      await request(app)
        .post(`/api/projects/${projectId}/configs/prod`)
        .send({
          variables: [
            { key: 'APP_NAME', value: 'EnvDiff Service', isSecret: false },
            { key: 'JWT_SECRET', value: 'demo_jwt_v1', isSecret: true },
          ],
          changeSummary: 'Initial prod',
        });

      await request(app)
        .post(`/api/projects/${projectId}/configs/prod`)
        .send({
          variables: [
            { key: 'APP_NAME', value: 'Broken\nName', isSecret: false },
            { key: 'JWT_SECRET', value: 'demo_jwt_v2', isSecret: true },
          ],
          changeSummary: 'Bad deploy',
        });

      const histRes = await request(app).get(`/api/projects/${projectId}/configs/prod/history`);
      expect(histRes.status).toBe(200);
      expect(histRes.body.data).toHaveLength(2);
      expect(histRes.body.data[0].version).toBe(2);

      // Export v2 first to test quoting & CRLF escaping
      const exportRes = await request(app).get(`/api/projects/${projectId}/configs/prod/export`);
      expect(exportRes.status).toBe(200);
      expect(exportRes.headers['content-type']).toContain('text/plain');
      expect(exportRes.headers['content-disposition']).toContain('export-app-prod-v2.env');
      expect(exportRes.text).toContain('APP_NAME="Broken\\nName"');
      expect(exportRes.text).toContain('JWT_SECRET=demo_jwt_v2');

      // Rollback to v1 -> creates v3 without mutating v1 or v2
      const rollbackRes = await request(app)
        .post(`/api/projects/${projectId}/configs/prod/rollback`)
        .send({ targetVersion: 1 });

      expect(rollbackRes.status).toBe(201);
      expect(rollbackRes.body.data.version).toBe(3);
      expect(rollbackRes.body.data.changeSummary).toBe('Rollback to v1');

      const revealedV3 = await request(app).get(
        `/api/projects/${projectId}/configs?reveal=true`
      );
      expect(revealedV3.body.data.prod.variables[0].value).toBe('EnvDiff Service');
      expect(revealedV3.body.data.prod.variables[1].value).toBe('demo_jwt_v1');
    });
  });
});
