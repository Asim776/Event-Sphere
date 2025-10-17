import mongoose from 'mongoose';

const boothSchema = new mongoose.Schema(
  {
    boothNumber: { type: String, required: true, trim: true },
    size: { type: String, required: true }, // e.g., "10x10", "20x20"
    price: { type: Number, required: true },
    isAvailable: { type: Boolean, default: true, index: true },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'EventApplication' }, // assigned application
    description: { type: String },
    amenities: [{ type: String }] // e.g., ["electricity", "internet", "furniture"]
  },
  { timestamps: true }
);

// Compound index to ensure booth numbers are unique per event
boothSchema.index({ eventId: 1, boothNumber: 1 }, { unique: true });

boothSchema.methods.toPublicJSON = function () {
  const obj = this.toObject();
  delete obj.__v;
  return obj;
};

export const Booth = mongoose.model('Booth', boothSchema);
