import express from 'express';
import { requireAuth, requireRoles } from '../middleware/auth.js';
import {
  checkProfileComplete,
  updateOrganizationProfile,
  getAvailableEvents,
  applyForEvent,
  getMyApplications,
  updateApplicationDetails,
  getAvailableBooths,
  selectBooth,
  adminAssignBooth,
  getEventApplications,
  reviewApplication,
  createBooth,
  updateBooth,
  getEventBooths,
  getMyEventAttendeeCounts
} from '../controllers/exhibitorController.js';

const router = express.Router();

// Organization profile management
router.get('/profile/complete', requireAuth, checkProfileComplete);
router.put('/profile', requireAuth, requireRoles('organization'), updateOrganizationProfile);

// Event browsing and applications (for organizations)
router.get('/events', requireAuth, requireRoles('organization'), getAvailableEvents);
router.post('/events/:eventId/apply', requireAuth, requireRoles('organization'), applyForEvent);
router.get('/applications', requireAuth, requireRoles('organization'), getMyApplications);
router.get('/event-stats', requireAuth, requireRoles('organization'), getMyEventAttendeeCounts);
router.put('/applications/:applicationId/details', requireAuth, requireRoles('organization'), updateApplicationDetails);

// Booth selection (for organizations)
router.get('/events/:eventId/booths', requireAuth, requireRoles('organization'), getAvailableBooths);
router.post('/applications/:applicationId/select-booth', requireAuth, requireRoles('organization'), selectBooth);

// Admin can assign a booth to any approved application
router.post('/applications/:applicationId/assign-booth', requireAuth, requireRoles('admin'), adminAssignBooth);

// Admin operations
router.get('/events/:eventId/applications', requireAuth, requireRoles('admin'), getEventApplications);
router.put('/applications/:applicationId/review', requireAuth, requireRoles('admin'), reviewApplication);
router.post('/events/:eventId/booths', requireAuth, requireRoles('admin'), createBooth);
router.put('/booths/:boothId', requireAuth, requireRoles('admin'), updateBooth);
router.get('/events/:eventId/booths', requireAuth, requireRoles('admin'), getEventBooths);

export default router;
