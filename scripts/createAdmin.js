import mongoose from 'mongoose';
import { randomBytes } from 'node:crypto';
import User from '../models/User.js';
import { connectDB } from '../server/config/db.js';
import { hashPassword } from '../utils/password.js';
import { registrationSchema } from '../validators/auth.validators.js';

async function createAdmin() {
  const generatedPassword = randomBytes(18).toString('base64url');
  const result = registrationSchema.safeParse({
    name: process.env.ADMIN_NAME || 'Administrator',
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD || generatedPassword,
  });

  if (!result.success) {
    const invalidFields = [
      ...new Set(result.error.issues.map((issue) => issue.path[0])),
    ].join(', ');
    console.error(
      `Set valid ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD values. Check: ${invalidFields}.`,
    );
    process.exitCode = 1;
    return;
  }

  const { name, email, password } = result.data;
  const wasPasswordGenerated = !process.env.ADMIN_PASSWORD;

  try {
    await connectDB();

    try {
      const passwordHash = await hashPassword(password);
      const existingUser = await User.findOne({ email }).select('+passwordHash');

      if (existingUser) {
        existingUser.name = name;
        existingUser.passwordHash = passwordHash;
        existingUser.role = 'admin';
        existingUser.isActive = true;
        await existingUser.save();
        console.log(`Administrator account updated for ${email}.`);
      } else {
        await User.create({
          name,
          email,
          passwordHash,
          role: 'admin',
        });
        console.log(`Administrator account created for ${email}.`);
      }

      if (wasPasswordGenerated) {
        console.log(`Generated password: ${password}`);
      }
    } finally {
      await mongoose.disconnect();
    }
  } catch (error) {
    const errorType = error instanceof Error ? error.name : 'UnknownError';
    console.error(`Admin creation failed (${errorType}).`);
    process.exitCode = 1;
  }
}

createAdmin();
