import { connectDB, disconnectDB } from '../config/db.js';
import { Project } from '../models/Project.js';
import { EnvConfig } from '../models/EnvConfig.js';
import { encryptSecret } from './crypto.js';

const SEED_PROJECT = {
  name: 'payments-api',
  slug: 'payments-api',
  description: 'Core checkout and billing microservice with dev/staging/prod drift examples.',
};

const SEED_SNAPSHOTS = {
  dev: {
    changeSummary: 'Initial local development config',
    variables: [
      { key: 'NODE_ENV', value: 'development', isSecret: false, note: 'Runtime mode' },
      { key: 'PORT', value: '4000', isSecret: false, note: 'Local HTTP port' },
      {
        key: 'DATABASE_URL',
        value: 'mongodb://127.0.0.1:27017/payments_dev',
        isSecret: true,
        note: 'Local MongoDB',
      },
      {
        key: 'PAYMENT_GATEWAY_KEY',
        value: 'demo_placeholder_key_dev',
        isSecret: true,
        note: 'Sandbox fake key',
      },
      { key: 'FEATURE_NEW_CHECKOUT', value: 'true', isSecret: false, note: 'Enabled in dev' },
      { key: 'LOG_LEVEL', value: 'debug', isSecret: false, note: 'Verbose logging locally' },
    ],
  },
  staging: {
    changeSummary: 'Staging release v1 with webhook secret',
    variables: [
      { key: 'NODE_ENV', value: 'staging', isSecret: false, note: 'Runtime mode' },
      { key: 'PORT', value: '8080', isSecret: false, note: 'Container port' },
      {
        key: 'DATABASE_URL',
        value: 'mongodb://staging-db.internal:27017/payments_staging',
        isSecret: true,
        note: 'Staging cluster',
      },
      {
        key: 'PAYMENT_GATEWAY_KEY',
        value: 'demo_placeholder_key_staging',
        isSecret: true,
        note: 'Staging fake key',
      },
      {
        key: 'WEBHOOK_SIGNING_SECRET',
        value: 'demo_placeholder_webhook_secret',
        isSecret: true,
        note: 'Added in staging, missing in dev',
      },
      { key: 'FEATURE_NEW_CHECKOUT', value: 'true', isSecret: false, note: 'QA testing' },
      { key: 'LOG_LEVEL', value: 'info', isSecret: false, note: '' },
    ],
  },
  prod: {
    changeSummary: 'Production baseline v1',
    variables: [
      { key: 'NODE_ENV', value: 'production', isSecret: false, note: 'Runtime mode' },
      { key: 'PORT', value: '8080', isSecret: false, note: 'Container port' },
      {
        key: 'DATABASE_URL',
        value: 'mongodb://prod-db.internal:27017/payments_prod',
        isSecret: true,
        note: 'Production cluster',
      },
      {
        key: 'PAYMENT_GATEWAY_KEY',
        value: 'demo_placeholder_key_prod',
        isSecret: true,
        note: 'Production fake key',
      },
      { key: 'FEATURE_NEW_CHECKOUT', value: 'false', isSecret: false, note: 'Not yet rolled out' },
      { key: 'LOG_LEVEL', value: 'warn', isSecret: false, note: '' },
    ],
  },
};

async function seed() {
  try {
    await connectDB();
    console.log('Connected to MongoDB for seeding...');

    const existing = await Project.findOne({ slug: SEED_PROJECT.slug });
    if (existing) {
      await EnvConfig.deleteMany({ projectId: existing._id });
      await Project.deleteOne({ _id: existing._id });
    }

    const project = await Project.create(SEED_PROJECT);

    for (const [environment, snapshot] of Object.entries(SEED_SNAPSHOTS)) {
      const preparedVars = snapshot.variables.map((v) => ({
        ...v,
        value: v.isSecret ? encryptSecret(v.value) : v.value,
      }));
      await EnvConfig.create({
        projectId: project._id,
        environment,
        version: 1,
        variables: preparedVars,
        changeSummary: snapshot.changeSummary,
      });
    }

    console.log(`Seeded project "${project.name}" (${project._id}) with dev, staging, and prod v1 snapshots.`);
  } catch (err) {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}

seed();
