import express from 'express';
import { requireAuth, requireRoles } from '../middleware/auth.js';
import {
  applyForEvent,
  getEventApplications,
  getAllApplications,
  getExhibitorApplications,
  updateApplicationStatus,
  getApplication,
  deleteApplication
} from '../controllers/eventApplicationController.js';

const router = express.Router();

// Apply for an event (organization only)
router.post('/events/:eventId/apply', requireAuth, requireRoles('organization'), applyForEvent);

// Get applications for a specific event (admin only)
router.get('/events/:eventId/applications', requireAuth, requireRoles('admin'), getEventApplications);

// Get all applications (admin only)
router.get('/applications', requireAuth, requireRoles('admin'), getAllApplications);

// Get applications by exhibitor (organization only)
router.get('/exhibitor/applications', requireAuth, requireRoles('organization'), getExhibitorApplications);

// Get single application
router.get('/applications/:applicationId', requireAuth, getApplication);

// Update application status (admin only)
router.put('/applications/:applicationId/status', requireAuth, requireRoles('admin'), updateApplicationStatus);

// Delete application
router.delete('/applications/:applicationId', requireAuth, deleteApplication);

export default router;
