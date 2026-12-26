import mongoose from 'mongoose';
import { config } from './env.js';

export async function connectDB() {
  try {
    await mongoose.connect(config.mongodbUri, {
      serverSelectionTimeoutMS: 5000,
    });

    console.log('MongoDB connected successfully.');
  } catch (error) {
    const errorType = error instanceof Error ? error.name : 'UnknownError';
    console.error(
      `MongoDB connection failed (${errorType}). Check MONGODB_URI and confirm MongoDB is available.`,
    );
    throw error;
  }
}
