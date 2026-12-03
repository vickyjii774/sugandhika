import Router from 'express';
import { generalLimiter } from '../middleware/rateLimiter.middleware.js';
import authRoutes from './auth.routes.js';
import publicRoutes from './public.routes.js';
import adminRoutes from './admin.routes.js';

const router = Router();

// Minimal liveness response; never disclose deployment environment or secrets.
router.get('/health', (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, message: 'Sugandhika API is running' });
});

router.use('/auth', authRoutes);
router.use('/', generalLimiter, publicRoutes);
router.use('/admin', generalLimiter, adminRoutes);

export default router;
