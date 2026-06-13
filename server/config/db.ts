import mongoose from 'mongoose';

let isInMemoryDb = false;

export async function connectDB() {
  const mongoURI = process.env.MONGO_URI || '';
  if (!mongoURI || mongoURI.includes('example.com') || mongoURI === '') {
    console.warn('⚠️ No active MONGO_URI provided or using example. Falling back to robust in-memory persistence.');
    isInMemoryDb = true;
    return { isInMemoryDb: true };
  }

  try {
    // Set a short timeout so it doesn't hang the server startup if database is unreachable
    await mongoose.connect(mongoURI, {
      serverSelectionTimeoutMS: 4000,
      connectTimeoutMS: 4000,
    });
    console.log('✅ Connected to MongoDB successfully.');
    isInMemoryDb = false;
    return { isInMemoryDb: false };
  } catch (error) {
    console.error('❌ MongoDB Connection Error. Falling back to robust in-memory persistence:', error);
    isInMemoryDb = true;
    return { isInMemoryDb: true };
  }
}

export function isUsingInMemory() {
  return isInMemoryDb;
}
