import { Router } from 'express';
import { body } from 'express-validator';
import * as auth from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authLimiter } from '../middleware/rateLimiter.middleware.js';
import { validateRequest } from '../middleware/validate.middleware.js';

const router = Router();

const emailValidation = () => body('email')
  .isString().withMessage('Email must be text.')
  .trim()
  .isEmail().withMessage('A valid email address is required.')
  .normalizeEmail();

router.post('/login', authLimiter, emailValidation(), body('password').isString().isLength({ min: 1, max: 128 }), validateRequest, auth.login);
router.post('/logout', auth.logout);
router.get('/me', authenticate, auth.me);
router.post('/change-password', authenticate, body('currentPassword').isString().isLength({ min: 1, max: 128 }), body('newPassword').isString().isLength({ min: 12, max: 128 }), validateRequest, auth.changePassword);
router.post('/forgot-password', authLimiter, emailValidation(), validateRequest, auth.forgotPassword);
router.post('/reset-password', authLimiter, body('token').isHexadecimal().isLength({ min: 64, max: 64 }), body('newPassword').isString().isLength({ min: 12, max: 128 }), validateRequest, auth.resetPassword);

export default router;
