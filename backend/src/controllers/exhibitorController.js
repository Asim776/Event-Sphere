import { User } from '../models/User.js';
import { Event } from '../models/Event.js';
import { EventApplication, ApplicationStatuses } from '../models/EventApplication.js';
import { Booth } from '../models/Booth.js';
import { EventRegistration } from '../models/EventRegistration.js';
import { 
  createEventApplicationSchema, 
  updateEventApplicationSchema, 
  assignBoothSchema,
  reviewApplicationSchema,
  updateOrganizationProfileSchema,
  createBoothSchema,
  updateBoothSchema
} from '../validators/exhibitorSchemas.js';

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

// Check if organization profile is complete
export async function checkProfileComplete(req, res, next) {
  try {
    const user = await User.findById(req.user.sub);
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    if (user.role !== 'organization') {
      return res.status(403).json({ message: 'Only organizations can apply for events' });
    }
    
    const isComplete = user.isOrganizationProfileComplete();
    return res.json({ 
      isComplete,
      missingFields: isComplete ? [] : getMissingFields(user)
    });
  } catch (err) {
    next(err);
  }
}

function getMissingFields(user) {
  const missing = [];
  if (!user.organizationName) missing.push('organizationName');
  if (!user.organizationLogoUrl) missing.push('organizationLogoUrl');
  if (!user.organizationDescription) missing.push('organizationDescription');
  if (!user.companyDetails) missing.push('companyDetails');
  return missing;
}

// Update organization profile
export async function updateOrganizationProfile(req, res, next) {
  try {
    const input = parseBody(updateOrganizationProfileSchema, req.body);
    const user = await User.findById(req.user.sub);
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    if (user.role !== 'organization') {
      return res.status(403).json({ message: 'Only organizations can update this profile' });
    }
    
    Object.assign(user, input);
    await user.save();
    
    return res.json({ 
      user: user.toSafeJSON(),
      isComplete: user.isOrganizationProfileComplete()
    });
  } catch (err) {
    next(err);
  }
}

// Get available events for exhibitors
export async function getAvailableEvents(req, res, next) {
  try {
    const { page = 1, limit = 20 } = req.query;
    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
    
    // Filter out events that have already ended
    const currentDate = new Date();
    
    const events = await Event.find({ 
      isPublished: true,
      status: 'published',
      endDate: { $gte: currentDate } // Only show events that haven't ended yet
    })
      .sort({ startDate: 1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum);
    
    const total = await Event.countDocuments({ 
      isPublished: true,
      status: 'published',
      endDate: { $gte: currentDate }
    });
    
    return res.json({ 
      success: true,
      events: events.map(e => e.toPublicJSON()), 
      page: pageNum, 
      limit: limitNum, 
      total 
    });
  } catch (err) {
    next(err);
  }
}

// Apply for an event
export async function applyForEvent(req, res, next) {
  try {
    const input = parseBody(createEventApplicationSchema, req.body);
    const { eventId } = req.params;
    
    // Check if user profile is complete
    const user = await User.findById(req.user.sub);
    if (!user.isOrganizationProfileComplete()) {
      return res.status(400).json({ 
        message: 'Please complete your organization profile first',
        missingFields: getMissingFields(user)
      });
    }
    
    // Check if event exists and is published
    const event = await Event.findById(eventId);
    if (!event) return res.status(404).json({ message: 'Event not found' });
    if (!event.isPublished) return res.status(400).json({ message: 'Event is not available for applications' });
    
    // Check if already applied
    const existingApplication = await EventApplication.findOne({ 
      eventId, 
      exhibitorId: req.user.sub 
    });
    if (existingApplication) {
      return res.status(409).json({ message: 'Already applied for this event' });
    }
    
    const application = await EventApplication.create({
      eventId,
      exhibitorId: req.user.sub,
      companyName: user.organizationName,
      description: input.showcaseDescription || input.description,
      products: input.products || [],
      expectedAttendees: input.expectedAttendees || 0,
      specialRequirements: input.specialRequirements,
      showcaseDescription: input.showcaseDescription, // legacy field
    });
    
    return res.status(201).json({ application: application.toPublicJSON() });
  } catch (err) {
    next(err);
  }
}

// Get exhibitor's applications
export async function getMyApplications(req, res, next) {
  try {
    const applications = await EventApplication.find({ exhibitorId: req.user.sub })
      .populate('eventId', 'title startDate endDate location')
      .populate('assignedBoothId', 'boothNumber size')
      .sort({ createdAt: -1 });

    // Exclude applications whose related event has been deleted (missing populate)
    const visibleApplications = applications.filter(a => !!a.eventId);

    return res.json({ success: true, applications: visibleApplications.map(a => a.toPublicJSON()) });
  } catch (err) {
    next(err);
  }
}

// Update application with booth details
export async function updateApplicationDetails(req, res, next) {
  try {
    const input = parseBody(updateEventApplicationSchema, req.body);
    const { applicationId } = req.params;
    
    const application = await EventApplication.findById(applicationId);
    if (!application) return res.status(404).json({ message: 'Application not found' });
    
    if (application.exhibitorId.toString() !== req.user.sub) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    if (application.status !== 'approved') {
      return res.status(400).json({ message: 'Application must be approved first' });
    }
    
    Object.assign(application, input);
    await application.save();
    
    return res.json({ application: application.toPublicJSON() });
  } catch (err) {
    next(err);
  }
}

// Get available booths for an event
export async function getAvailableBooths(req, res, next) {
  try {
    const { eventId } = req.params;
    
    const booths = await Booth.find({ 
      eventId, 
      isAvailable: true 
    }).sort({ boothNumber: 1 });
    
    return res.json({ success: true, booths: booths.map(b => b.toPublicJSON()) });
  } catch (err) {
    next(err);
  }
}

// Select a booth
export async function selectBooth(req, res, next) {
  try {
    const input = parseBody(assignBoothSchema, req.body);
    const { applicationId } = req.params;
    
    const application = await EventApplication.findById(applicationId);
    if (!application) return res.status(404).json({ message: 'Application not found' });
    
    if (application.exhibitorId.toString() !== req.user.sub) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    if (application.status !== 'approved') {
      return res.status(400).json({ message: 'Application must be approved first' });
    }
    
    if (application.assignedBoothId) {
      return res.status(400).json({ message: 'Booth already assigned' });
    }
    
    const booth = await Booth.findById(input.boothId);
    if (!booth) return res.status(404).json({ message: 'Booth not found' });
    
    if (!booth.isAvailable) {
      return res.status(400).json({ message: 'Booth is not available' });
    }
    
    if (booth.eventId.toString() !== application.eventId.toString()) {
      return res.status(400).json({ message: 'Booth does not belong to this event' });
    }
    
    // Assign booth
    booth.isAvailable = false;
    booth.assignedTo = application._id;
    await booth.save();
    
    application.assignedBoothId = booth._id;
    application.status = 'booth_assigned';
    await application.save();
    
    return res.json({ 
      success: true,
      application: application.toPublicJSON(),
      booth: booth.toPublicJSON()
    });
  } catch (err) {
    next(err);
  }
}

// Admin: Assign a booth to an approved application
export async function adminAssignBooth(req, res, next) {
  try {
    const input = parseBody(assignBoothSchema, req.body);
    const { applicationId } = req.params;

    const application = await EventApplication.findById(applicationId);
    if (!application) return res.status(404).json({ message: 'Application not found' });

    if (application.status !== 'approved') {
      return res.status(400).json({ message: 'Application must be approved first' });
    }

    if (application.assignedBoothId) {
      return res.status(400).json({ message: 'Booth already assigned' });
    }

    const booth = await Booth.findById(input.boothId);
    if (!booth) return res.status(404).json({ message: 'Booth not found' });

    if (!booth.isAvailable) {
      return res.status(400).json({ message: 'Booth is not available' });
    }

    if (booth.eventId.toString() !== application.eventId.toString()) {
      return res.status(400).json({ message: 'Booth does not belong to this event' });
    }

    // Assign booth
    booth.isAvailable = false;
    booth.assignedTo = application._id;
    await booth.save();

    application.assignedBoothId = booth._id;
    application.status = 'booth_assigned';
    await application.save();

    return res.json({ 
      application: application.toPublicJSON(),
      booth: booth.toPublicJSON()
    });
  } catch (err) {
    next(err);
  }
}

// Admin: Get all applications for an event
export async function getEventApplications(req, res, next) {
  try {
    const { eventId } = req.params;
    const { status } = req.query;
    
    const filter = { eventId };
    if (status) filter.status = status;
    
    const applications = await EventApplication.find(filter)
      .populate('exhibitorId', 'fullName organizationName organizationLogoUrl')
      .populate('assignedBoothId', 'boothNumber size')
      .populate('reviewedBy', 'fullName')
      .sort({ createdAt: -1 });
    
    return res.json({ applications: applications.map(a => a.toPublicJSON()) });
  } catch (err) {
    next(err);
  }
}

// Admin: Review application
export async function reviewApplication(req, res, next) {
  try {
    const input = parseBody(reviewApplicationSchema, req.body);
    const { applicationId } = req.params;
    
    const application = await EventApplication.findById(applicationId);
    if (!application) return res.status(404).json({ message: 'Application not found' });
    
    if (application.status !== 'pending') {
      return res.status(400).json({ message: 'Application already reviewed' });
    }
    
    application.status = input.status;
    application.adminNotes = input.adminNotes;
    application.reviewedBy = req.user.sub;
    application.reviewedAt = new Date();
    
    await application.save();
    
    return res.json({ application: application.toPublicJSON() });
  } catch (err) {
    next(err);
  }
}

// Admin: Create booth
export async function createBooth(req, res, next) {
  try {
    const input = parseBody(createBoothSchema, req.body);
    const { eventId } = req.params;
    
    const event = await Event.findById(eventId);
    if (!event) return res.status(404).json({ message: 'Event not found' });
    
    const booth = await Booth.create({
      ...input,
      eventId,
    });
    
    return res.status(201).json({ booth: booth.toPublicJSON() });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'Booth number already exists for this event' });
    }
    next(err);
  }
}

// Admin: Update booth
export async function updateBooth(req, res, next) {
  try {
    const input = parseBody(updateBoothSchema, req.body);
    const { boothId } = req.params;
    
    const booth = await Booth.findById(boothId);
    if (!booth) return res.status(404).json({ message: 'Booth not found' });
    
    Object.assign(booth, input);
    await booth.save();
    
    return res.json({ booth: booth.toPublicJSON() });
  } catch (err) {
    next(err);
  }
}

// Admin: Get all booths for an event
export async function getEventBooths(req, res, next) {
  try {
    const { eventId } = req.params;
    
    const booths = await Booth.find({ eventId })
      .populate('assignedTo', 'exhibitorId showcaseDescription')
      .sort({ boothNumber: 1 });
    
    return res.json({ booths: booths.map(b => b.toPublicJSON()) });
  } catch (err) {
    next(err);
  }
}

// Get attendee counts for events the organization has applied to
export async function getMyEventAttendeeCounts(req, res, next) {
  try {
    // Get all events the organization has applied to (all statuses)
    const applications = await EventApplication.find({ 
      exhibitorId: req.user.sub
    })
    .populate('eventId', 'title startDate endDate location')
    .sort({ createdAt: -1 }); // Newest applications first

    // Filter out applications whose related event has been deleted
    const visibleApplications = applications.filter(a => !!a.eventId);

    // Get attendee counts for each event
    const eventStats = await Promise.all(
      visibleApplications.map(async (application) => {
        const attendeeCount = await EventRegistration.countDocuments({
          eventId: application.eventId._id,
          status: 'registered'
        });

        return {
          event: application.eventId.toPublicJSON(),
          application: application.toPublicJSON(),
          attendeeCount
        };
      })
    );

    return res.json({ success: true, eventStats });
  } catch (err) {
    next(err);
  }
}
