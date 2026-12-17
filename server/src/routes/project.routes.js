import { Router } from 'express';
import * as projectController from '../controllers/project.controller.js';
import * as configController from '../controllers/config.controller.js';
import { validate } from '../middleware/validate.js';
import {
  createProjectBodySchema,
  projectIdParamsSchema,
  updateProjectBodySchema,
} from '../validators/project.validator.js';
import {
  createConfigBodySchema,
  diffQuerySchema,
  getConfigsQuerySchema,
  projectEnvParamsSchema,
  rollbackBodySchema,
} from '../validators/config.validator.js';

const router = Router();

// Project CRUD
router.get('/', projectController.listProjects);
router.post('/', validate({ body: createProjectBodySchema }), projectController.createProject);
router.get('/:projectId', validate({ params: projectIdParamsSchema }), projectController.getProjectById);
router.patch(
  '/:projectId',
  validate({ params: projectIdParamsSchema, body: updateProjectBodySchema }),
  projectController.updateProject
);
router.delete('/:projectId', validate({ params: projectIdParamsSchema }), projectController.deleteProject);

// Environment configs (working vertical slice)
router.get(
  '/:projectId/configs',
  validate({ params: projectIdParamsSchema, query: getConfigsQuerySchema }),
  configController.getLatestConfigs
);
router.post(
  '/:projectId/configs/:env',
  validate({ params: projectEnvParamsSchema, body: createConfigBodySchema }),
  configController.createConfigSnapshot
);

// TODO(code0): Stubbed differentiating feature routes (return 501 Not Implemented)
router.get(
  '/:projectId/configs/:env/history',
  validate({ params: projectEnvParamsSchema }),
  configController.getConfigHistory
);
router.post(
  '/:projectId/configs/:env/rollback',
  validate({ params: projectEnvParamsSchema, body: rollbackBodySchema }),
  configController.rollbackConfig
);
router.get(
  '/:projectId/configs/:env/export',
  validate({ params: projectEnvParamsSchema }),
  configController.exportEnvFile
);
router.get(
  '/:projectId/diff',
  validate({ params: projectIdParamsSchema, query: diffQuerySchema }),
  configController.compareEnvironments
);

export default router;
