import dns from 'dns';
import mongoose from 'mongoose';
import logger, { formatErrorDetails } from '../utils/logger.js';

try {
  dns.setDefaultResultOrder('ipv4first');
} catch {
  // Ignore on runtimes where setDefaultResultOrder is unsupported
}

let mongoConnected = false;
let listenersAttached = false;

const TRANSIENT_CONNECT_CODES = new Set(['EREFUSED', 'EAI_AGAIN', 'ETIMEOUT', 'ENOTFOUND', 'ECONNREFUSED']);

function attachConnectionListeners() {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on('disconnected', () => {
    mongoConnected = false;
    logger.warn('DATABASE', 'MongoDB disconnected.');
  });

  mongoose.connection.on('reconnected', () => {
    mongoConnected = true;
    logger.info('DATABASE', 'MongoDB connection re-established.', {
      host: mongoose.connection.host,
      db: mongoose.connection.name,
    });
  });

  mongoose.connection.on('error', (error) => {
    logger.error('DATABASE', 'MongoDB connection error.', formatErrorDetails(error));
  });
}

export function isMongoConnected() {
  return mongoConnected && mongoose.connection.readyState === 1;
}

export async function connectDB(customUri, { maxRetries = 2, retryDelayMs = 1000 } = {}) {
  const uri = (customUri || process.env.MONGODB_URI || '').trim();
  if (!uri) {
    logger.error('DATABASE', 'MongoDB connection failed: MONGODB_URI is missing.');
    throw new Error(
      'MONGODB_URI is required. MongoDB is the exclusive database for this platform.'
    );
  }

  mongoose.set('strictQuery', true);
  attachConnectionListeners();

  let lastError = null;
  for (let attempt = 1; attempt <= maxRetries + 1; attempt += 1) {
    try {
      await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 6000,
        socketTimeoutMS: 20000,
      });

      mongoConnected = true;
      logger.info(
        'DATABASE',
        `MongoDB connection established: ${mongoose.connection.host}/${mongoose.connection.name}`
      );
      return mongoose.connection;
    } catch (error) {
      lastError = error;
      mongoConnected = false;
      const isTransient =
        TRANSIENT_CONNECT_CODES.has(error?.code) ||
        error?.name === 'MongoServerSelectionError' ||
        error?.name === 'MongoNetworkError';

      if (attempt <= maxRetries && isTransient) {
        const waitMs = retryDelayMs * attempt;
        logger.warn('DATABASE', `MongoDB connection attempt ${attempt} failed; retrying in ${waitMs}ms...`, {
          code: error?.code,
          syscall: error?.syscall,
          message: error?.message,
        });
        await new Promise((resolve) => setTimeout(resolve, waitMs));
        continue;
      }

      const hint =
        error?.syscall === 'querySrv'
          ? 'DNS SRV lookup failed (check internet/DNS resolver or use a standard non-SRV MongoDB URI for offline/local dev).'
          : undefined;
      logger.error(
        'DATABASE',
        'MongoDB connection failed.',
        formatErrorDetails(error, { attempt, hint })
      );
      throw error;
    }
  }

  throw lastError;
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    logger.info('DATABASE', 'MongoDB connection closed cleanly.');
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
