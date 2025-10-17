import mongoose from 'mongoose';

const roles = ['admin', 'organization', 'attendee'];

const attendeeTypes = ['student', 'other'];

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    userName: { type: String, required: true, unique: true, trim: true, lowercase: true },
    email: { type: String, required: true, unique: true, lowercase: true, index: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: roles, default: 'attendee', index: true },

    // Attendee-specific
    attendeeType: { type: String, enum: attendeeTypes }, // required when role === 'attendee'
    profileImageUrl: { type: String },

    // Organization-specific
    organizationName: { type: String }, // required when role === 'organization'
    organizationLogoUrl: { type: String },
    organizationDescription: { type: String },
    companyDetails: { type: String },

    // password reset
    resetPasswordTokenHash: { type: String },
    resetPasswordExpiresAt: { type: Date }
  },
  { timestamps: true }
);

// Indexes are already defined by `unique: true` and `index: true` on fields above.

userSchema.methods.toSafeJSON = function () {
  const obj = this.toObject();
  delete obj.passwordHash;
  delete obj.resetPasswordTokenHash;
  delete obj.__v;
  return obj;
};

userSchema.methods.isOrganizationProfileComplete = function () {
  if (this.role !== 'organization') return false;
  return !!(this.organizationName && this.organizationLogoUrl && this.organizationDescription && this.companyDetails);
};

export const User = mongoose.model('User', userSchema);
export const UserRoles = roles;
export const AttendeeTypes = attendeeTypes;

