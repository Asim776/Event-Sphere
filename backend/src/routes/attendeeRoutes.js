import express from 'express';
import { requireAuth, requireRoles } from '../middleware/auth.js';
import {
  getUpcomingEvents,
  getEventDetails,
  registerForEvent,
  getMyRegistrations,
  getEventSessions,
  bookmarkSession,
  removeBookmark,
  getMyBookmarks,
  registerForWorkshop,
  searchExhibitors,
  getExhibitorProfile,
  getRegisteredEventsExhibitors,
  createSession,
  updateSession,
  deleteSession,
  updateEventTheme,
  getEventRegistrations
} from '../controllers/attendeeController.js';

const router = express.Router();

// Public event browsing (no auth required)
router.get('/events', getUpcomingEvents);
router.get('/events/:eventId', getEventDetails);
router.get('/events/:eventId/sessions', getEventSessions);

// Attendee operations (require attendee role)
router.post('/events/:eventId/register', requireAuth, requireRoles('attendee'), registerForEvent);
router.get('/registrations', requireAuth, requireRoles('attendee'), getMyRegistrations);
router.get('/registered-events/exhibitors', requireAuth, requireRoles('attendee'), getRegisteredEventsExhibitors);
router.post('/sessions/:sessionId/bookmark', requireAuth, requireRoles('attendee'), bookmarkSession);
router.delete('/sessions/:sessionId/bookmark', requireAuth, requireRoles('attendee'), removeBookmark);
router.get('/bookmarks', requireAuth, requireRoles('attendee'), getMyBookmarks);
router.post('/workshops/register', requireAuth, requireRoles('attendee'), registerForWorkshop);

// Exhibitor search and profiles (public)
router.get('/events/:eventId/exhibitors', searchExhibitors);
router.get('/exhibitors/:applicationId', getExhibitorProfile);

// Admin operations for sessions and event theme
router.post('/events/:eventId/sessions', requireAuth, requireRoles('admin'), createSession);
router.put('/sessions/:sessionId', requireAuth, requireRoles('admin'), updateSession);
router.delete('/sessions/:sessionId', requireAuth, requireRoles('admin'), deleteSession);
router.put('/events/:eventId/theme', requireAuth, requireRoles('admin'), updateEventTheme);
router.get('/events/:eventId/registrations', requireAuth, requireRoles('admin'), getEventRegistrations);

export default router;
