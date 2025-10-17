import mongoose from 'mongoose';

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    theme: { type: String, trim: true },
    location: {
      venue: { type: String, required: true },
      address: { type: String, required: true },
      city: { type: String, required: true },
      country: { type: String, required: true },
      coordinates: {
        lat: { type: Number },
        lng: { type: Number }
      }
    },
    startDate: { type: Date, required: true, index: true },
    endDate: { type: Date, required: true, index: true },
    organizer: {
      name: { type: String, required: true },
      email: { type: String, required: true },
      phone: { type: String },
      website: { type: String }
    },
    category: { type: String, required: true },
    tags: [{ type: String, trim: true }],
    capacity: { type: Number },
    currentAttendees: { type: Number, default: 0 },
    ticketPrice: { type: Number, default: 0 },
    currency: { type: String, default: 'PKR' },
    image: { type: String, required: true },
    status: { type: String, enum: ['draft', 'published', 'cancelled', 'completed'], default: 'published', index: true },
    features: {
      hasNetworking: { type: Boolean, default: false },
      hasExhibitors: { type: Boolean, default: false },
      hasSessions: { type: Boolean, default: false },
      hasWorkshops: { type: Boolean, default: false },
      hasCatering: { type: Boolean, default: false }
    },
    isPublished: { type: Boolean, default: true, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true }
  },
  { timestamps: true }
);

eventSchema.methods.toPublicJSON = function () {
  const obj = this.toObject();
  delete obj.__v;
  return obj;
};

export const Event = mongoose.model('Event', eventSchema);

// Cascade delete related documents when an Event is deleted
async function cascadeDeleteForEventId(eventId) {
  // Import here to avoid circular deps at file load time
  const { Booth } = await import('./Booth.js');
  const { EventApplication } = await import('./EventApplication.js');
  const { EventRegistration } = await import('./EventRegistration.js');
  const { Session } = await import('./Session.js');
  const { SessionBookmark } = await import('./SessionBookmark.js');

  // Collect session ids for bookmark cleanup
  const sessions = await Session.find({ eventId }).select('_id');
  const sessionIds = sessions.map(s => s._id);

  await Promise.all([
    Booth.deleteMany({ eventId }),
    EventApplication.deleteMany({ eventId }),
    EventRegistration.deleteMany({ eventId }),
    Session.deleteMany({ eventId }),
    sessionIds.length > 0 ? SessionBookmark.deleteMany({ sessionId: { $in: sessionIds } }) : Promise.resolve()
  ]);
}

// When deleting via document.deleteOne()
eventSchema.pre('deleteOne', { document: true, query: false }, async function (next) {
  try {
    await cascadeDeleteForEventId(this._id);
    next();
  } catch (err) {
    next(err);
  }
});

// When deleting via Model.findOneAndDelete()
eventSchema.pre('findOneAndDelete', async function (next) {
  try {
    const doc = await this.model.findOne(this.getFilter()).select('_id');
    if (doc) {
      await cascadeDeleteForEventId(doc._id);
    }
    next();
  } catch (err) {
    next(err);
  }
});


