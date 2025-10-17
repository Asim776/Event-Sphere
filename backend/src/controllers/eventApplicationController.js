import { EventApplication } from '../models/EventApplication.js';
import { Event } from '../models/Event.js';
import { Booth } from '../models/Booth.js';
import { User } from '../models/User.js';
import { createEventApplicationSchema, updateEventApplicationSchema, reviewApplicationSchema } from '../validators/exhibitorSchemas.js';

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

// Apply for an event
export async function applyForEvent(req, res, next) {
  try {
    console.log('applyForEvent called:', { user: req.user, eventId: req.params.eventId, body: req.body });
    const { eventId } = req.params;
    const input = parseBody(createEventApplicationSchema, req.body);
    
    // Check if event exists
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ 
        success: false,
        message: 'Event not found' 
      });
    }

    // Check if event date has passed
    const currentDate = new Date();
    const eventEndDate = new Date(event.endDate);
    if (eventEndDate < currentDate) {
      return res.status(400).json({
        success: false,
        message: 'Cannot apply for past events. This event has already ended.'
      });
    }

    // Check if event is completed or cancelled
    if (event.status === 'completed' || event.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: `Cannot apply for ${event.status} events`
      });
    }

    // Check if user already applied for this event
    const existingApplication = await EventApplication.findOne({
      eventId: eventId,
      exhibitorId: req.user.sub
    });

    if (existingApplication) {
      return res.status(400).json({
        success: false,
        message: 'You have already applied for this event'
      });
    }

    // Create new application with provided details (excluding booth assignment for now)
    const application = await EventApplication.create({
      eventId: eventId,
      exhibitorId: req.user.sub,
      companyName: input.companyName,
      description: input.description,
      products: input.products || [],
      expectedAttendees: input.expectedAttendees || 0,
      specialRequirements: input.specialRequirements,
      status: 'pending'
    });

    // Validate and assign booth immediately (organization-selected)
    const booth = await Booth.findById(input.boothId);
    if (!booth) {
      return res.status(404).json({ success: false, message: 'Booth not found' });
    }
    if (!booth.isAvailable) {
      return res.status(400).json({ success: false, message: 'Booth is not available' });
    }
    if (booth.eventId.toString() !== eventId.toString()) {
      return res.status(400).json({ success: false, message: 'Booth does not belong to this event' });
    }

    // Reserve booth and mark on application (keep status as pending until admin approves)
    booth.isAvailable = false;
    booth.assignedTo = application._id;
    await booth.save();

    application.assignedBoothId = booth._id;
    // Keep status as 'pending' until admin reviews and approves
    await application.save();

    // Populate the application with event and exhibitor details
    const populatedApplication = await EventApplication.findById(application._id)
      .populate('eventId', 'title startDate endDate location')
      .populate('exhibitorId', 'fullName email')
      .populate('assignedBoothId', 'boothNumber size price');

    return res.status(201).json({
      success: true,
      application: populatedApplication.toPublicJSON(),
      message: 'Application submitted successfully'
    });
  } catch (err) {
    next(err);
  }
}

// Get applications for an event (admin only)
export async function getEventApplications(req, res, next) {
  try {
    const { eventId } = req.params;
    const { status } = req.query;

    const filter = { eventId };
    if (status) {
      filter.status = status;
    }

    const applications = await EventApplication.find(filter)
      .populate('eventId', 'title startDate endDate location')
      .populate('exhibitorId', 'fullName email companyName')
      .sort({ createdAt: -1 });

    // Exclude applications whose related event has been deleted (missing populate)
    const visibleApplications = applications.filter(app => !!app.eventId);

    return res.json({
      success: true,
      applications: visibleApplications.map(app => app.toPublicJSON())
    });
  } catch (err) {
    next(err);
  }
}

// Get all applications (admin only)
export async function getAllApplications(req, res, next) {
  try {
    const { status, eventId } = req.query;
    const { page = 1, limit = 20 } = req.query;

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));

    const filter = {};
    if (status) filter.status = status;
    if (eventId) filter.eventId = eventId;

    const applications = await EventApplication.find(filter)
      .populate('eventId', 'title startDate endDate location')
      .populate('exhibitorId', 'fullName email companyName')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum);

    // Exclude applications whose related event has been deleted (missing populate)
    const visibleApplications = applications.filter(app => !!app.eventId);

    // Count reflects only visible applications in this page. For exact total of visible, a separate aggregation would be needed.
    const total = visibleApplications.length + ((pageNum - 1) * limitNum);

    return res.json({
      success: true,
      applications: visibleApplications.map(app => app.toPublicJSON()),
      page: pageNum,
      limit: limitNum,
      total
    });
  } catch (err) {
    next(err);
  }
}

// Get applications by exhibitor
export async function getExhibitorApplications(req, res, next) {
  try {
    const applications = await EventApplication.find({ exhibitorId: req.user.sub })
      .populate('eventId', 'title startDate endDate location image')
      .populate('exhibitorId', 'fullName email')
      .sort({ createdAt: -1 });

    // Exclude applications whose related event has been deleted (missing populate)
    const visibleApplications = applications.filter(app => !!app.eventId);

    return res.json({
      success: true,
      applications: visibleApplications.map(app => app.toPublicJSON())
    });
  } catch (err) {
    next(err);
  }
}

// Update application status (admin only)
export async function updateApplicationStatus(req, res, next) {
  try {
    const { applicationId } = req.params;
    const input = parseBody(reviewApplicationSchema, req.body);

    const application = await EventApplication.findById(applicationId);
    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found'
      });
    }

    application.status = input.status;
    application.adminNotes = input.adminNotes;
    application.reviewedBy = req.user.sub;
    application.reviewedAt = new Date();

    await application.save();

    // Populate the updated application
    const populatedApplication = await EventApplication.findById(application._id)
      .populate('eventId', 'title startDate endDate location')
      .populate('exhibitorId', 'fullName email companyName')
      .populate('reviewedBy', 'fullName email');

    return res.json({
      success: true,
      application: populatedApplication.toPublicJSON(),
      message: `Application ${input.status} successfully`
    });
  } catch (err) {
    next(err);
  }
}

// Get single application
export async function getApplication(req, res, next) {
  try {
    const { applicationId } = req.params;

    const application = await EventApplication.findById(applicationId)
      .populate('eventId', 'title startDate endDate location')
      .populate('exhibitorId', 'fullName email companyName')
      .populate('reviewedBy', 'fullName email');

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found'
      });
    }

    return res.json({
      success: true,
      application: application.toPublicJSON()
    });
  } catch (err) {
    next(err);
  }
}

// Delete application
export async function deleteApplication(req, res, next) {
  try {
    const { applicationId } = req.params;

    const application = await EventApplication.findById(applicationId);
    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found'
      });
    }

    // Check if user owns the application or is admin
    if (application.exhibitorId.toString() !== req.user.sub && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this application'
      });
    }

    await EventApplication.findByIdAndDelete(applicationId);

    return res.json({
      success: true,
      message: 'Application deleted successfully'
    });
  } catch (err) {
    next(err);
  }
}
