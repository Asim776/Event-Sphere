import { connectMongo } from '../config/db.js';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { hashPassword } from '../utils/password.js';

async function seedAdmin() {
  try {
    await connectMongo();

    const fullName = process.env.ADMIN_FULL_NAME || 'Asim sharif';
    const userName = (process.env.ADMIN_USERNAME || 'asim.15').toLowerCase();
    const email = (process.env.ADMIN_EMAIL || 'asim@gmail.com').toLowerCase();
    const password = process.env.ADMIN_PASSWORD || 'asim@2023';

    const existing = await User.findOne({ $or: [{ email }, { userName }] });
    if (existing) {
      console.log('Admin already exists:', existing.email);
      process.exit(0);
    }

    const passwordHash = await hashPassword(password);
    const admin = await User.create({
      fullName,
      userName,
      email,
      passwordHash,
      role: 'admin',
    });

    console.log('Admin created:', admin.toSafeJSON());
    console.log('IMPORTANT: Change the default password ASAP');
    process.exit(0);
  } catch (err) {
    console.error('Failed to seed admin:', err);
    process.exit(1);
  }
}

seedAdmin();


