import mongoose from 'mongoose';

const applicationStatuses = ['pending', 'approved', 'rejected', 'booth_assigned'];

const eventApplicationSchema = new mongoose.Schema(
  {
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    exhibitorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    boothId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booth' },
    status: { type: String, enum: applicationStatuses, default: 'pending', index: true },
    
    // Application details
    companyName: { type: String, required: true },
    description: { type: String, required: true },
    products: [{ type: String }],
    expectedAttendees: { type: Number, default: 0 },
    specialRequirements: { type: String },
    
    // Legacy fields for backward compatibility
    showcaseDescription: { type: String },
    productInfo: { type: String },
    staffDetails: { type: String },
    
    // Booth assignment
    assignedBoothId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booth' },
    
    // Admin notes
    adminNotes: { type: String },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
    
    // Timestamps
    applicationDate: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

// Compound index to ensure one application per exhibitor per event
eventApplicationSchema.index({ eventId: 1, exhibitorId: 1 }, { unique: true });

eventApplicationSchema.methods.toPublicJSON = function () {
  const obj = this.toObject();
  delete obj.__v;
  return obj;
};

export const EventApplication = mongoose.model('EventApplication', eventApplicationSchema);
export const ApplicationStatuses = applicationStatuses;
