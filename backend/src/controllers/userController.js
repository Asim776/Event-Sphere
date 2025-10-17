import { User } from '../models/User.js';
import { hashPassword, verifyPassword } from '../utils/password.js';

export async function getProfile(req, res, next) {
  try {
    const user = await User.findById(req.user.sub);
    if (!user) return res.status(404).json({ message: 'User not found' });
    return res.json({ user: user.toSafeJSON() });
  } catch (err) {
    next(err);
  }
}

export async function updateProfile(req, res, next) {
  try {
    const user = await User.findById(req.user.sub);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const { fullName, userName, profileImageUrl, attendeeType, organizationName, organizationLogoUrl } = req.body || {};

    if (fullName !== undefined) user.fullName = fullName;
    if (userName !== undefined) user.userName = userName;

    if (user.role === 'attendee') {
      if (attendeeType !== undefined) user.attendeeType = attendeeType;
      if (profileImageUrl !== undefined) user.profileImageUrl = profileImageUrl;
    }
    if (user.role === 'organization') {
      if (organizationName !== undefined) user.organizationName = organizationName;
      if (organizationLogoUrl !== undefined) user.organizationLogoUrl = organizationLogoUrl;
    }

    await user.save();
    return res.json({ user: user.toSafeJSON() });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'Email or username already in use' });
    }
    next(err);
  }
}

export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || !newPassword) return res.status(400).json({ message: 'Missing fields' });
    const user = await User.findById(req.user.sub);
    if (!user) return res.status(404).json({ message: 'User not found' });
    const ok = await verifyPassword(currentPassword, user.passwordHash);
    if (!ok) return res.status(401).json({ message: 'Invalid current password' });
    user.passwordHash = await hashPassword(newPassword);
    await user.save();
    return res.json({ message: 'Password updated' });
  } catch (err) {
    next(err);
  }
}

export async function getAllUsers(req, res, next) {
  try {
    const users = await User.find({}).sort({ createdAt: -1 });
    const safeUsers = users.map(user => user.toSafeJSON());
    return res.json({ success: true, data: safeUsers });
  } catch (err) {
    next(err);
  }
}

export async function updateUser(req, res, next) {
  try {
    const { id } = req.params;
    const { role } = req.body;

    // Prevent updating own role
    if (req.user.sub === id) {
      return res.status(400).json({ message: 'Cannot update your own role' });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Only allow role updates for non-admin users
    if (user.role === 'admin') {
      return res.status(400).json({ message: 'Cannot update admin user role' });
    }

    if (role && ['attendee', 'organization', 'admin'].includes(role)) {
      user.role = role;
      await user.save();
      return res.json({ success: true, data: user.toSafeJSON() });
    }

    return res.status(400).json({ message: 'Invalid role' });
  } catch (err) {
    next(err);
  }
}

export async function deleteUser(req, res, next) {
  try {
    const { id } = req.params;

    // Prevent deleting own account
    if (req.user.sub === id) {
      return res.status(400).json({ message: 'Cannot delete your own account' });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Prevent deleting admin users
    if (user.role === 'admin') {
      return res.status(400).json({ message: 'Cannot delete admin users' });
    }

    await User.findByIdAndDelete(id);
    return res.json({ success: true, message: 'User deleted successfully' });
  } catch (err) {
    next(err);
  }
}

