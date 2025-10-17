import mongoose from 'mongoose';

const sessionBookmarkSchema = new mongoose.Schema(
  {
    sessionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Session', required: true, index: true },
    attendeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    bookmarkedAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

// Compound index to ensure one bookmark per attendee per session
sessionBookmarkSchema.index({ sessionId: 1, attendeeId: 1 }, { unique: true });

sessionBookmarkSchema.methods.toPublicJSON = function () {
  const obj = this.toObject();
  delete obj.__v;
  return obj;
};

export const SessionBookmark = mongoose.model('SessionBookmark', sessionBookmarkSchema);
