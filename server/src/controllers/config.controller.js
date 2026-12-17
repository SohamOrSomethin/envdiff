import * as configService from '../services/config.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getLatestConfigs = asyncHandler(async (req, res) => {
  const data = await configService.getLatestConfigs(req.params.projectId, {
    reveal: Boolean(req.query.reveal),
  });
  res.json({ success: true, data });
});

export const createConfigSnapshot = asyncHandler(async (req, res) => {
  const snapshot = await configService.createConfigSnapshot(
    req.params.projectId,
    req.params.env,
    req.body
  );
  res.status(201).json({ success: true, data: snapshot });
});

export const getConfigHistory = asyncHandler(async (req, res) => {
  const history = await configService.getConfigHistory(req.params.projectId, req.params.env);
  res.json({ success: true, data: history });
});

export const rollbackConfig = asyncHandler(async (req, res) => {
  const snapshot = await configService.rollbackConfig(
    req.params.projectId,
    req.params.env,
    req.body.targetVersion
  );
  res.status(201).json({ success: true, data: snapshot });
});

export const exportEnvFile = asyncHandler(async (req, res) => {
  const reveal = req.query.reveal !== 'false';
  const { filename, content } = await configService.exportEnvFile(
    req.params.projectId,
    req.params.env,
    { reveal }
  );
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(content);
});

export const compareEnvironments = asyncHandler(async (req, res) => {
  const diff = await configService.compareEnvironments(
    req.params.projectId,
    req.query.from,
    req.query.to,
    { reveal: Boolean(req.query.reveal) }
  );
  res.json({ success: true, data: diff });
});
