import mongoose from 'mongoose';
import { env } from './env.js';

/**
 * Connect to MongoDB using Mongoose.
 * @param {string} [uri] - Optional MongoDB connection string override.
 * @returns {Promise<typeof mongoose>}
 */
export async function connectDB(uri = env.MONGODB_URI) {
  mongoose.set('strictQuery', true);
  return mongoose.connect(uri);
}

/**
 * Gracefully close the active MongoDB connection.
 * @returns {Promise<void>}
 */
export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
