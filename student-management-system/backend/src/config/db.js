import mongoose from 'mongoose';

let memoryServer = null;

/**
 * Connects Mongoose to MongoDB.
 * Uses mongodb-memory-server when USE_MEMORY_DB=true (useful for zero-setup dev/testing).
 */
export async function connectDB(uriOverride) {
  let uri = uriOverride || process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/student_management';

  if (process.env.USE_MEMORY_DB === 'true' && !uriOverride) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  return { uri, connection: mongoose.connection };
}

/**
 * Cleanly closes Mongoose and stops any active in-memory MongoDB server.
 */
export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
