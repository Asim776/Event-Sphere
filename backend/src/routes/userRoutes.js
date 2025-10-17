import { Router } from 'express';
import { requireAuth, requireRoles } from '../middleware/auth.js';
import { changePassword, getProfile, updateProfile, getAllUsers, updateUser, deleteUser } from '../controllers/userController.js';

const router = Router();

// Profile routes
router.get('/profile', requireAuth, getProfile);
router.put('/profile', requireAuth, updateProfile);
router.post('/change-password', requireAuth, changePassword);

// Admin routes
router.get('/', requireAuth, requireRoles('admin'), getAllUsers);
router.put('/:id', requireAuth, requireRoles('admin'), updateUser);
router.delete('/:id', requireAuth, requireRoles('admin'), deleteUser);

// RBAC placeholder routes for dashboards
router.get('/admin/overview', requireAuth, requireRoles('admin'), (req, res) => {
  res.json({ message: 'Admin overview', user: req.user });
});

router.get('/org/overview', requireAuth, requireRoles('organization'), (req, res) => {
  res.json({ message: 'Organization overview', user: req.user });
});

router.get('/attendee/overview', requireAuth, requireRoles('attendee'), (req, res) => {
  res.json({ message: 'Attendee overview', user: req.user });
});

export default router;

