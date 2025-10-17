import express from 'express';
import { requireAuth, requireRoles } from '../middleware/auth.js';
import { createEvent, updateEvent, deleteEvent, getEvent, listEvents, getEventBooths, publishEvent, unpublishEvent, cancelEvent, completeEvent } from '../controllers/eventController.js';

const router = express.Router();

// Public reads
router.get('/', listEvents);
router.get('/:id', getEvent);
router.get('/:eventId/booths', getEventBooths);

// Admin-only writes
router.post('/', requireAuth, requireRoles('admin'), createEvent);
router.put('/:id', requireAuth, requireRoles('admin'), updateEvent);
router.delete('/:id', requireAuth, requireRoles('admin'), deleteEvent);
router.post('/:id/publish', requireAuth, requireRoles('admin'), publishEvent);
router.post('/:id/unpublish', requireAuth, requireRoles('admin'), unpublishEvent);
router.post('/:id/cancel', requireAuth, requireRoles('admin'), cancelEvent);
router.post('/:id/complete', requireAuth, requireRoles('admin'), completeEvent);

export default router;


