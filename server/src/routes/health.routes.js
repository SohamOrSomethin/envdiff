import { Router } from 'express';
import mongoose from 'mongoose';

const router = Router();

router.get('/', (_req, res) => {
  const dbState = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
  res.json({
    success: true,
    data: {
      status: 'ok',
      db: dbState,
      timestamp: new Date().toISOString(),
    },
  });
});

export default router;
