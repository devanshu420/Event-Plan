import mongoose from 'mongoose';

let mongoConnected = false;

export function isMongoConnected() {
  return mongoConnected && mongoose.connection.readyState === 1;
}

export async function connectDB(customUri) {
  const uri = (customUri || process.env.MONGODB_URI || '').trim();
  if (!uri) {
    throw new Error(
      'MONGODB_URI is required. MongoDB is the exclusive database for this platform.'
    );
  }

  mongoose.set('strictQuery', true);

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 6000,
  });

  mongoConnected = true;
  console.log(`[DB] Connected to MongoDB: ${mongoose.connection.host}/${mongoose.connection.name}`);
  return mongoose.connection;
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  mongoConnected = false;
}

/**
 * Executes a callback inside a MongoDB transaction when the connected deployment
 * supports replica-set transactions, and falls back to direct execution on
 * standalone MongoDB instances where transactions are unsupported.
 */
export async function withOptionalTransaction(work) {
  let session = null;
  try {
    session = await mongoose.startSession();
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (error) {
    const msg = String(error?.message || '');
    const isStandaloneNoTxn =
      error?.code === 20 ||
      msg.includes('Transaction numbers are only allowed on a replica set') ||
      msg.includes('does not support retryable writes') ||
      msg.includes('replica set');
    if (isStandaloneNoTxn) {
      return work(null);
    }
    throw error;
  } finally {
    if (session) {
      await session.endSession();
    }
  }
}
