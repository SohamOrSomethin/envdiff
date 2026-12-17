import { z } from 'zod';
import { ENVIRONMENTS } from '../models/EnvConfig.js';
import { objectIdSchema } from './project.validator.js';

export const environmentSchema = z.enum(ENVIRONMENTS, {
  errorMap: () => ({ message: 'Environment must be one of dev, staging, prod' }),
});

export const projectEnvParamsSchema = z.object({
  projectId: objectIdSchema,
  env: environmentSchema,
});

export const variableSchema = z.object({
  key: z
    .string()
    .trim()
    .regex(/^[A-Z_][A-Z0-9_]*$/, 'Key must be uppercase SNAKE_CASE (e.g. DATABASE_URL)'),
  value: z.string().default(''),
  isSecret: z.boolean().optional().default(false),
  note: z.string().trim().max(200, 'Note cannot exceed 200 characters').optional().default(''),
});

export const createConfigBodySchema = z.object({
  variables: z
    .array(variableSchema)
    .refine(
      (vars) => {
        const keys = vars.map((v) => v.key);
        return new Set(keys).size === keys.length;
      },
      { message: 'Duplicate variable keys are not allowed in the same snapshot' }
    ),
  changeSummary: z
    .string()
    .trim()
    .max(200, 'Change summary cannot exceed 200 characters')
    .optional()
    .default(''),
});

export const getConfigsQuerySchema = z.object({
  reveal: z
    .enum(['true', 'false'])
    .optional()
    .transform((val) => val === 'true'),
});

export const diffQuerySchema = z
  .object({
    from: environmentSchema.default('staging'),
    to: environmentSchema.default('prod'),
    reveal: z
      .enum(['true', 'false'])
      .optional()
      .transform((val) => val === 'true'),
  })
  .refine((data) => data.from !== data.to, {
    message: 'Source and target environments must be different',
    path: ['to'],
  });

export const rollbackBodySchema = z.object({
  targetVersion: z.coerce.number().int().min(1, 'targetVersion must be >= 1'),
});
