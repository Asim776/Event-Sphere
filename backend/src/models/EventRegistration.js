import mongoose from 'mongoose';

const registrationStatuses = ['registered', 'cancelled'];

const eventRegistrationSchema = new mongoose.Schema(
  {
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    attendeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    status: { type: String, enum: registrationStatuses, default: 'registered', index: true },
    registrationDate: { type: Date, default: Date.now },
    registrationNumber: { type: String, unique: true, index: true }
  },
  { timestamps: true }
);

// Compound index to ensure one registration per attendee per event
eventRegistrationSchema.index({ eventId: 1, attendeeId: 1 }, { unique: true });

eventRegistrationSchema.methods.toPublicJSON = function () {
  const obj = this.toObject();
  delete obj.__v;
  return obj;
};

export const EventRegistration = mongoose.model('EventRegistration', eventRegistrationSchema);
export const RegistrationStatuses = registrationStatuses;
