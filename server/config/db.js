import mongoose from 'mongoose';
import { env } from './env.js';

// Serverless-safe connection cache across warm Vercel invocations
const cached = globalThis.__jnvMongoCache || (globalThis.__jnvMongoCache = { conn: null, promise: null });

export async function connectDB() {
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (!env.mongodbUri) {
    console.error('[DB] MONGODB_URI is not set in root .env');
    const err = new Error('Service temporarily unavailable. Please try again shortly.');
    err.statusCode = 503;
    throw err;
  }

  if (!cached.promise) {
    mongoose.set('strictQuery', true);
    cached.promise = mongoose
      .connect(env.mongodbUri, {
        bufferCommands: false,
        maxPoolSize: 5,
        serverSelectionTimeoutMS: 8000,
      })
      .then((m) => m)
      .catch((err) => {
        cached.promise = null;
        throw err;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}
