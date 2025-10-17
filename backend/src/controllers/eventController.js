import { Event } from '../models/Event.js';
import { Booth } from '../models/Booth.js';
import { EventApplication } from '../models/EventApplication.js';
import { EventRegistration } from '../models/EventRegistration.js';
import { Session } from '../models/Session.js';
import { SessionBookmark } from '../models/SessionBookmark.js';
import { createEventSchema, updateEventSchema } from '../validators/eventSchemas.js';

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

export async function createEvent(req, res, next) {
  try {
    console.log('Creating event with data:', JSON.stringify(req.body, null, 2));
    const input = parseBody(createEventSchema, req.body);
    console.log('Parsed input:', JSON.stringify(input, null, 2));
    
    // Extract booth and session data from input
    const { booths, sessions, ...eventData } = input;
    
    // Validate booth count
    if (booths && booths.length > 50) {
      return res.status(400).json({ 
        message: 'Maximum 50 booths allowed per event' 
      });
    }
    
    // Create the event
    const event = await Event.create({
      ...eventData,
      createdBy: req.user.sub,
    });
    
    // Create booths if provided
    if (booths && booths.length > 0) {
      // Get the highest booth number for this specific event to ensure uniqueness
      const lastBooth = await Booth.findOne({ eventId: event._id }).sort({ boothNumber: -1 });
      let boothCounter = 0;
      
      if (lastBooth && lastBooth.boothNumber) {
        // Extract number from booth number (e.g., "B001" -> 1)
        const match = lastBooth.boothNumber.match(/B(\d+)/);
        if (match) {
          boothCounter = parseInt(match[1]);
        }
      }
      
      const boothData = booths.map((booth, index) => {
        // Auto-assign price based on booth size
        let autoPrice = booth.price; // Keep existing price if provided
        
        if (!autoPrice) {
          const size = booth.size.toLowerCase();
          if (size.includes('small') || size.includes('10x10') || size.includes('8x8')) {
            autoPrice = 500;
          } else if (size.includes('medium') || size.includes('20x20') || size.includes('15x15')) {
            autoPrice = 700;
          } else if (size.includes('large') || size.includes('30x30') || size.includes('20x30')) {
            autoPrice = 1000;
          } else {
            // Default to medium price if size is unclear
            autoPrice = 700;
          }
        }
        
        // Generate unique booth number for this event
        boothCounter++;
        const uniqueBoothNumber = booth.boothNumber || `B${String(boothCounter).padStart(3, '0')}`;
        
        return {
          ...booth,
          eventId: event._id,
          boothNumber: uniqueBoothNumber,
          price: autoPrice,
        };
      });
      
      try {
        await Booth.insertMany(boothData);
      } catch (insertError) {
        // If there's a duplicate key error, clean up the event and throw a more specific error
        if (insertError.code === 11000) {
          await Event.findByIdAndDelete(event._id);
          return res.status(400).json({ 
            message: 'Booth number conflict detected. Please try again with different booth numbers.',
            error: insertError.message
          });
        }
        throw insertError;
      }
    }
    
    // Create sessions if provided
    let createdSessions = [];
    if (sessions && sessions.length > 0) {
      try {
        const sessionData = sessions.map((session) => ({
          ...session,
          eventId: event._id,
        }));
        createdSessions = await Session.insertMany(sessionData);
      } catch (insertError) {
        console.error('Error creating sessions:', insertError);
        // Non-fatal error - event is already created
      }
    }
    
    // Fetch the event with populated booths
    const populatedEvent = await Event.findById(event._id);
    const eventBooths = await Booth.find({ eventId: event._id });
    
    return res.status(201).json({ 
      success: true,
      event: populatedEvent.toPublicJSON(),
      booths: eventBooths.map(b => b.toPublicJSON()),
      sessions: createdSessions.map(s => s.toPublicJSON()),
      message: 'Event created successfully'
    });
  } catch (err) {
    next(err);
  }
}

export async function updateEvent(req, res, next) {
  try {
    const input = parseBody(updateEventSchema, req.body);
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: 'Event not found' });
    Object.assign(event, input);
    await event.save();
    return res.json({ success: true, event: event.toPublicJSON() });
  } catch (err) {
    next(err);
  }
}

export async function deleteEvent(req, res, next) {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: 'Event not found' });
    const eventId = event._id;

    // Delete related resources: booths, applications, registrations, sessions, and bookmarks
    // 1) Gather session ids first for bookmark cleanup
    const sessions = await Session.find({ eventId }).select('_id');
    const sessionIds = sessions.map(s => s._id);

    // 2) Remove dependent documents
    await Promise.all([
      Booth.deleteMany({ eventId }),
      EventApplication.deleteMany({ eventId }),
      EventRegistration.deleteMany({ eventId }),
      Session.deleteMany({ eventId }),
      sessionIds.length > 0 ? SessionBookmark.deleteMany({ sessionId: { $in: sessionIds } }) : Promise.resolve()
    ]);

    // 3) Finally remove the event
    await event.deleteOne();
    return res.json({ success: true, message: 'Event deleted' });
  } catch (err) {
    next(err);
  }
}



export async function getEvent(req, res, next) {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ success: false, message: 'Event not found' });
    return res.json({ success: true, data: event.toPublicJSON() });
  } catch (err) {
    next(err);
  }
}

export async function listEvents(req, res, next) {
  try {
    const { page = 1, limit = 20, published } = req.query;
    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
    const filter = {};
    if (published !== undefined) filter.isPublished = published === 'true';
    const events = await Event.find(filter)
      .sort({ startDate: 1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum);
    const total = await Event.countDocuments(filter);
    return res.json({ success: true, data: events.map(e => e.toPublicJSON()), page: pageNum, limit: limitNum, total });
  } catch (err) {
    next(err);
  }
}

export async function getEventBooths(req, res, next) {
  try {
    const { eventId } = req.params;
    const booths = await Booth.find({ eventId }).sort({ boothNumber: 1 });
    return res.json({ success: true, booths: booths.map(b => b.toPublicJSON()) });
  } catch (err) {
    next(err);
  }
}

export async function publishEvent(req, res, next) {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ success: false, message: 'Event not found' });
    
    event.isPublished = true;
    event.status = 'published';
    await event.save();
    
    return res.json({ 
      success: true, 
      event: event.toPublicJSON(),
      message: 'Event published successfully' 
    });
  } catch (err) {
    next(err);
  }
}

export async function unpublishEvent(req, res, next) {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ success: false, message: 'Event not found' });
    
    event.isPublished = false;
    if (event.status === 'published') {
      event.status = 'draft';
    }
    await event.save();
    
    return res.json({ 
      success: true, 
      event: event.toPublicJSON(),
      message: 'Event unpublished successfully' 
    });
  } catch (err) {
    next(err);
  }
}

export async function cancelEvent(req, res, next) {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ success: false, message: 'Event not found' });
    
    event.status = 'cancelled';
    event.isPublished = false; // Unpublish cancelled events
    await event.save();
    
    return res.json({ 
      success: true, 
      event: event.toPublicJSON(),
      message: 'Event cancelled successfully' 
    });
  } catch (err) {
    next(err);
  }
}

export async function completeEvent(req, res, next) {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ success: false, message: 'Event not found' });
    
    event.status = 'completed';
    await event.save();
    
    return res.json({ 
      success: true, 
      event: event.toPublicJSON(),
      message: 'Event marked as completed successfully' 
    });
  } catch (err) {
    next(err);
  }
}


