import { Router } from 'express';
import { login, me, refresh, register, requestPasswordReset, resetPassword } from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.post('/register', register);
router.post('/signup', register);
router.post('/login', login);
router.post('/signin', login);
router.post('/refresh', refresh);
router.get('/me', requireAuth, me);
router.post('/request-reset', requestPasswordReset);
router.post('/reset-password', resetPassword);

export default router;

