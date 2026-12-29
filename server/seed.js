import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { User } from './models/User.js';
import { Lecture } from './models/Lecture.js';

// Public @JNVMISSIONS YouTube videos stay strictly on the public Landing Page.
// This seed script only creates the initial Admin account from .env.
const PUBLIC_YT_IDS = [
  'xbKveYslrPU',
  'B0ytCp3kA58',
  'rkGA7_5zLLk',
  'aNggLnJLebE',
  'tvc5tBrsGOY',
  'RUMcEJLHCNY',
];

async function seedDatabase() {
  if (!env.mongodbUri) {
    throw new Error('MONGODB_URI must be set in .env before running seed.');
  }
  if (!env.adminEmail || !env.adminPassword) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env before running seed.');
  }
  if (env.adminPassword.length < 6) {
    throw new Error('ADMIN_PASSWORD must be at least 6 characters long.');
  }

  await connectDB();

  const existing = await User.findOne({ email: env.adminEmail });
  if (existing) {
    if (existing.role !== 'admin') {
      existing.role = 'admin';
      await existing.save({ validateBeforeSave: false });
      console.log(`[Seed] Promoted ${env.adminEmail} to admin.`);
    } else {
      console.log(`[Seed] Admin account already exists: ${env.adminEmail}`);
    }
  } else {
    const passwordHash = await bcrypt.hash(env.adminPassword, 12);
    await User.create({
      name: env.adminName,
      email: env.adminEmail,
      passwordHash,
      role: 'admin',
      isActive: true,
    });
    console.log(`[Seed] Created initial Admin account: ${env.adminEmail}`);
  }

  // Clean up previously seeded public YouTube videos from batch Lectures collection
  const cleaned = await Lecture.deleteMany({
    youtubeVideoId: { $in: PUBLIC_YT_IDS },
    batchId: { $exists: false },
  });
  if (cleaned.deletedCount > 0) {
    console.log(`[Seed] Removed ${cleaned.deletedCount} public YouTube video(s) from Lectures.`);
  }
}

seedDatabase()
  .catch((err) => {
    console.error('[Seed Failed]', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect().catch(() => {});
  });
