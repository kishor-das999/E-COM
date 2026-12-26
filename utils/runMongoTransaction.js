import mongoose from 'mongoose';
import { ApiError } from './ApiError.js';

export async function runMongoTransaction(work) {
  const session = await mongoose.startSession();

  try {
    return await session.withTransaction(() => work(session));
  } catch (error) {
    if (error.code === 20 || error.codeName === 'IllegalOperation') {
      throw new ApiError(
        503,
        'This operation requires MongoDB transaction support. Use Atlas or a replica-set deployment.',
      );
    }

    throw error;
  } finally {
    await session.endSession();
  }
}
