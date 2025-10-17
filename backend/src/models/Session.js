import mongoose from 'mongoose';

const sessionSchema = new mongoose.Schema(
  {
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    type: { type: String, enum: ['session', 'workshop'], required: true },
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    location: { type: String, required: true },
    speaker: { type: String },
    capacity: { type: Number }, // for workshops with limited seats
    registeredAttendees: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    tags: [{ type: String, trim: true }]
  },
  { timestamps: true }
);

sessionSchema.methods.toPublicJSON = function () {
  const obj = this.toObject();
  delete obj.__v;
  return obj;
};

export const Session = mongoose.model('Session', sessionSchema);
