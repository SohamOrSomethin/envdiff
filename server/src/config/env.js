import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  MONGODB_URI: z.string().min(1).default('mongodb://127.0.0.1:27017/envdiff'),
  CLIENT_URL: z.string().min(1).default('http://localhost:5173'),
  ENCRYPTION_KEY: z
    .string()
    .optional()
    .default('')
    .refine((val) => val === '' || /^[0-9a-fA-F]{64}$/.test(val), {
      message: 'ENCRYPTION_KEY must be a 64-character hex string (32 bytes)',
    }),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

/**
 * Validated application environment variables.
 */
export const env = parsed.data;
