import { User } from '../models/User.js';
import { Event } from '../models/Event.js';
import { EventRegistration, RegistrationStatuses } from '../models/EventRegistration.js';
import { Session } from '../models/Session.js';
import { SessionBookmark } from '../models/SessionBookmark.js';
import { EventApplication } from '../models/EventApplication.js';
import { Booth } from '../models/Booth.js';
import { 
  createSessionSchema, 
  updateSessionSchema,
  registerForWorkshopSchema,
  searchExhibitorsSchema,
  updateEventSchema
} from '../validators/attendeeSchemas.js';

function parseBody(schema, data) {
  const result = schema.safeParse(data);
  if (!result.success) {
    const message = result.error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join(', ');
    const err = new Error(message);
    err.status = 400;
    throw err;
  }
  return result.data;
}

// Get upcoming published events for attendees
export async function getUpcomingEvents(req, res, next) {
  try {
    const { page = 1, limit = 20 } = req.query;
    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
    
    const events = await Event.find({ 
      isPublished: true,
      startAt: { $gte: new Date() }
    })
      .sort({ startAt: 1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum);
    
    const total = await Event.countDocuments({ 
      isPublished: true,
      startAt: { $gte: new Date() }
    });
    
    return res.json({ 
      events: events.map(e => e.toPublicJSON()), 
      page: pageNum, 
      limit: limitNum, 
      total 
    });
  } catch (err) {
    next(err);
  }
}

// Get event details with exhibitors and sessions
export async function getEventDetails(req, res, next) {
  try {
    const { eventId } = req.params;
    
    const event = await Event.findById(eventId);
    if (!event) return res.status(404).json({ message: 'Event not found' });
    if (!event.isPublished) return res.status(404).json({ message: 'Event not found' });
    
    // Get approved exhibitors
    const exhibitors = await EventApplication.find({ 
      eventId, 
      status: { $in: ['approved', 'booth_assigned'] }
    })
      .populate('exhibitorId', 'fullName organizationName organizationLogoUrl organizationDescription')
      .populate('assignedBoothId', 'boothNumber size location');
    
    // Get sessions
    const sessions = await Session.find({ eventId }).sort({ startTime: 1 });
    
    // Check if user is registered
    let isRegistered = false;
    if (req.user) {
      const registration = await EventRegistration.findOne({ 
        eventId, 
        attendeeId: req.user.sub,
        status: 'registered'
      });
      isRegistered = !!registration;
    }
    
    return res.json({
      event: event.toPublicJSON(),
      exhibitors: exhibitors.map(e => e.toPublicJSON()),
      sessions: sessions.map(s => s.toPublicJSON()),
      isRegistered
    });
  } catch (err) {
    next(err);
  }
}

// Register for an event
export async function registerForEvent(req, res, next) {
  try {
    const { eventId } = req.params;
    
    // Check if event exists and is published
    const event = await Event.findById(eventId);
    if (!event) return res.status(404).json({ message: 'Event not found' });
    if (!event.isPublished) return res.status(400).json({ message: 'Event is not available for registration' });
    
    // Check if already registered
    const existingRegistration = await EventRegistration.findOne({ 
      eventId, 
      attendeeId: req.user.sub 
    });
    if (existingRegistration) {
      if (existingRegistration.status === 'registered') {
        return res.status(409).json({ message: 'Already registered for this event' });
      } else {
        // Re-register if previously cancelled
        existingRegistration.status = 'registered';
        await existingRegistration.save();
        return res.json({ registration: existingRegistration.toPublicJSON() });
      }
    }
    
    const registration = await EventRegistration.create({
      eventId,
      attendeeId: req.user.sub,
    });
    
    return res.status(201).json({ registration: registration.toPublicJSON() });
  } catch (err) {
    next(err);
  }
}

// Get user's registered events
export async function getMyRegistrations(req, res, next) {
  try {
    const registrations = await EventRegistration.find({ 
      attendeeId: req.user.sub,
      status: 'registered'
    })
      .populate('eventId', 'title startAt endAt location')
      .sort({ registrationDate: -1 });
    
    return res.json({ registrations: registrations.map(r => r.toPublicJSON()) });
  } catch (err) {
    next(err);
  }
}

// Get event sessions
export async function getEventSessions(req, res, next) {
  try {
    const { eventId } = req.params;
    const { type } = req.query;
    
    const filter = { eventId };
    if (type) filter.type = type;
    
    const sessions = await Session.find(filter).sort({ startTime: 1 });
    
    // Check if user is registered for the event
    let isRegistered = false;
    if (req.user) {
      const registration = await EventRegistration.findOne({ 
        eventId, 
        attendeeId: req.user.sub,
        status: 'registered'
      });
      isRegistered = !!registration;
    }
    
    return res.json({ 
      sessions: sessions.map(s => s.toPublicJSON()),
      isRegistered
    });
  } catch (err) {
    next(err);
  }
}

// Bookmark a session
export async function bookmarkSession(req, res, next) {
  try {
    const { sessionId } = req.params;
    
    const session = await Session.findById(sessionId);
    if (!session) return res.status(404).json({ message: 'Session not found' });
    
    // Check if already bookmarked
    const existingBookmark = await SessionBookmark.findOne({ 
      sessionId, 
      attendeeId: req.user.sub 
    });
    if (existingBookmark) {
      return res.status(409).json({ message: 'Session already bookmarked' });
    }
    
    const bookmark = await SessionBookmark.create({
      sessionId,
      attendeeId: req.user.sub,
    });
    
    return res.status(201).json({ bookmark: bookmark.toPublicJSON() });
  } catch (err) {
    next(err);
  }
}

// Remove bookmark
export async function removeBookmark(req, res, next) {
  try {
    const { sessionId } = req.params;
    
    const bookmark = await SessionBookmark.findOneAndDelete({ 
      sessionId, 
      attendeeId: req.user.sub 
    });
    
    if (!bookmark) {
      return res.status(404).json({ message: 'Bookmark not found' });
    }
    
    return res.json({ message: 'Bookmark removed' });
  } catch (err) {
    next(err);
  }
}

// Get user's bookmarked sessions
export async function getMyBookmarks(req, res, next) {
  try {
    const bookmarks = await SessionBookmark.find({ attendeeId: req.user.sub })
      .populate({
        path: 'sessionId',
        populate: { path: 'eventId', select: 'title startAt endAt' }
      })
      .sort({ bookmarkedAt: -1 });
    
    return res.json({ bookmarks: bookmarks.map(b => b.toPublicJSON()) });
  } catch (err) {
    next(err);
  }
}

// Register for a workshop
export async function registerForWorkshop(req, res, next) {
  try {
    const input = parseBody(registerForWorkshopSchema, req.body);
    
    const session = await Session.findById(input.sessionId);
    if (!session) return res.status(404).json({ message: 'Session not found' });
    if (session.type !== 'workshop') {
      return res.status(400).json({ message: 'Only workshops can be registered for' });
    }
    
    // Check if user is registered for the event
    const eventRegistration = await EventRegistration.findOne({ 
      eventId: session.eventId, 
      attendeeId: req.user.sub,
      status: 'registered'
    });
    if (!eventRegistration) {
      return res.status(400).json({ message: 'Must register for event first' });
    }
    
    // Check capacity
    if (session.capacity && session.registeredAttendees.length >= session.capacity) {
      return res.status(400).json({ message: 'Workshop is full' });
    }
    
    // Check if already registered
    if (session.registeredAttendees.includes(req.user.sub)) {
      return res.status(409).json({ message: 'Already registered for this workshop' });
    }
    
    session.registeredAttendees.push(req.user.sub);
    await session.save();
    
    return res.json({ session: session.toPublicJSON() });
  } catch (err) {
    next(err);
  }
}

// Search exhibitors
export async function searchExhibitors(req, res, next) {
  try {
    const input = parseBody(searchExhibitorsSchema, req.query);
    const { eventId } = req.params;
    
    const { page = 1, limit = 20 } = input;
    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
    
    // Build search filter
    const filter = { 
      eventId, 
      status: { $in: ['approved', 'booth_assigned'] }
    };
    
    if (input.companyName) {
      filter['exhibitorId.organizationName'] = { $regex: input.companyName, $options: 'i' };
    }
    
    if (input.products) {
      filter.showcaseDescription = { $regex: input.products, $options: 'i' };
    }
    
    let applications = await EventApplication.find(filter)
      .populate('exhibitorId', 'fullName organizationName organizationLogoUrl organizationDescription')
      .populate('assignedBoothId', 'boothNumber size')
      .sort({ createdAt: -1 });
    
    // Filter by category if provided
    if (input.category) {
      applications = applications.filter(app => 
        app.showcaseDescription.toLowerCase().includes(input.category.toLowerCase()) ||
        app.productInfo?.toLowerCase().includes(input.category.toLowerCase())
      );
    }
    
    const total = applications.length;
    const paginatedApplications = applications.slice((pageNum - 1) * limitNum, pageNum * limitNum);
    
    return res.json({ 
      exhibitors: paginatedApplications.map(a => a.toPublicJSON()),
      page: pageNum,
      limit: limitNum,
      total
    });
  } catch (err) {
    next(err);
  }
}

// Get exhibitor profile
export async function getExhibitorProfile(req, res, next) {
  try {
    const { applicationId } = req.params;
    
    const application = await EventApplication.findById(applicationId)
      .populate('exhibitorId', 'fullName organizationName organizationLogoUrl organizationDescription companyDetails')
      .populate('assignedBoothId', 'boothNumber size amenities');
    
    if (!application) return res.status(404).json({ message: 'Exhibitor not found' });
    if (!['approved', 'booth_assigned'].includes(application.status)) {
      return res.status(404).json({ message: 'Exhibitor not found' });
    }
    
    return res.json({ exhibitor: application.toPublicJSON() });
  } catch (err) {
    next(err);
  }
}

// Get exhibitors and booths for events the attendee is registered for
export async function getRegisteredEventsExhibitors(req, res, next) {
  try {
    const attendeeId = req.user.sub;
    
    // Get all events the attendee is registered for
    const registrations = await EventRegistration.find({ 
      attendeeId, 
      status: 'registered' 
    }).populate('eventId', 'title startDate endDate location');
    
    if (registrations.length === 0) {
      return res.json({ events: [] });
    }
    
    // Get exhibitors and booths for each registered event
    const eventsWithExhibitors = await Promise.all(
      registrations.map(async (registration) => {
        const event = registration.eventId;
        
        // Get approved exhibitors for this event
        const exhibitors = await EventApplication.find({ 
          eventId: event._id, 
          status: { $in: ['approved', 'booth_assigned'] }
        })
          .populate('exhibitorId', 'fullName organizationName organizationLogoUrl organizationDescription')
          .populate('assignedBoothId', 'boothNumber size price description amenities');
        
        // Get all booths for this event
        const booths = await Booth.find({ 
          eventId: event._id 
        }).sort({ boothNumber: 1 });
        
        return {
          event: event.toPublicJSON(),
          exhibitors: exhibitors.map(e => e.toPublicJSON()),
          booths: booths.map(b => b.toPublicJSON()),
          registrationDate: registration.registrationDate
        };
      })
    );
    
    return res.json({ events: eventsWithExhibitors });
  } catch (err) {
    next(err);
  }
}

// Admin: Create session
export async function createSession(req, res, next) {
  try {
    const input = parseBody(createSessionSchema, req.body);
    const { eventId } = req.params;
    
    const event = await Event.findById(eventId);
    if (!event) return res.status(404).json({ message: 'Event not found' });
    
    const session = await Session.create({
      ...input,
      eventId,
    });
    
    return res.status(201).json({ session: session.toPublicJSON() });
  } catch (err) {
    next(err);
  }
}

// Admin: Update session
export async function updateSession(req, res, next) {
  try {
    const input = parseBody(updateSessionSchema, req.body);
    const { sessionId } = req.params;
    
    const session = await Session.findById(sessionId);
    if (!session) return res.status(404).json({ message: 'Session not found' });
    
    Object.assign(session, input);
    await session.save();
    
    return res.json({ session: session.toPublicJSON() });
  } catch (err) {
    next(err);
  }
}

// Admin: Delete session
export async function deleteSession(req, res, next) {
  try {
    const { sessionId } = req.params;
    
    const session = await Session.findById(sessionId);
    if (!session) return res.status(404).json({ message: 'Session not found' });
    
    await session.deleteOne();
    return res.json({ message: 'Session deleted' });
  } catch (err) {
    next(err);
  }
}

// Admin: Update event theme
export async function updateEventTheme(req, res, next) {
  try {
    const input = parseBody(updateEventSchema, req.body);
    const { eventId } = req.params;
    
    const event = await Event.findById(eventId);
    if (!event) return res.status(404).json({ message: 'Event not found' });
    
    Object.assign(event, input);
    await event.save();
    
    return res.json({ event: event.toPublicJSON() });
  } catch (err) {
    next(err);
  }
}

// Admin: Get all registrations for an event
export async function getEventRegistrations(req, res, next) {
  try {
    const { eventId } = req.params;

    const registrations = await EventRegistration.find({
      eventId,
      status: 'registered'
    })
      .populate('attendeeId', 'fullName email userName profileImageUrl attendeeType createdAt')
      .sort({ registrationDate: -1 });

    return res.json({
      registrations: registrations.map(r => r.toPublicJSON())
    });
  } catch (err) {
    next(err);
  }
}
