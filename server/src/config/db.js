
import mongoose from 'mongoose';
import { config } from './env.js';

let connectionPromise = null;

mongoose.connection.on('connected', () => {
  console.log(
    `✅ [LifeLink Database] MongoDB connected (${mongoose.connection.host || 'host unavailable'})`
  );
});

mongoose.connection.on('error', (error) => {
  console.error(
    `❌ [LifeLink Database] MongoDB connection error: ${error.message}`
  );
});

mongoose.connection.on('disconnected', () => {
  console.warn('⚠️ [LifeLink Database] MongoDB disconnected');
});

mongoose.connection.on('reconnected', () => {
  console.log('🔄 [LifeLink Database] MongoDB reconnected');
});

const isValidMongoUri = (uri) => {
  if (!uri || typeof uri !== 'string') return false;

  const value = uri.trim().toLowerCase();

  return (
    (value.startsWith('mongodb://') ||
      value.startsWith('mongodb+srv://')) &&
    !value.includes('<username>') &&
    !value.includes('<password>') &&
    !value.includes('your_username') &&
    !value.includes('your_password')
  );
};

/**
 * Connect to MongoDB.
 * In production, the app must not continue without a database.
 */
export const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!isValidMongoUri(config.mongoUri)) {
    const message =
      'MONGODB_URI is missing or contains placeholder credentials.';

    if (config.isProduction) {
      throw new Error(`[LifeLink Database] ${message}`);
    }

    console.warn(`⚠️ [LifeLink Database] ${message}`);
    console.warn(
      'ℹ️ Configure server/.env to enable persistent database operations.'
    );

    return null;
  }

  if (connectionPromise) {
    return connectionPromise;
  }

  connectionPromise = mongoose
    .connect(config.mongoUri, {
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
      autoIndex: !config.isProduction,
    })
    .then(() => mongoose.connection)
    .catch((error) => {
      console.error(
        `❌ [LifeLink Database] Connection failed: ${error.message}`
      );

      if (config.isProduction) {
        throw error;
      }

      return null;
    })
    .finally(() => {
      connectionPromise = null;
    });

  return connectionPromise;
};

/**
 * Disconnect from MongoDB, useful for tests and graceful shutdown.
 */
export const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};

/**
 * Return database status without exposing the connection URI.
 */
export const getDatabaseStatus = () => {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };

  const stateCode = mongoose.connection.readyState;
  const host = mongoose.connection.host || null;

  return {
    stateCode,
    status: states[stateCode] || 'unknown',
    isConnected: stateCode === 1,
    isConfigured: isValidMongoUri(config.mongoUri),
    host,
    name: mongoose.connection.name || null,
  };
};

/**
 * Check whether MongoDB is responding.
 */
export const pingDatabase = async () => {
  const status = getDatabaseStatus();

  if (!status.isConnected || !mongoose.connection.db) {
    return {
      success: false,
      status: status.status,
      latencyMs: null,
      message: 'Database is not currently connected.',
    };
  }

  try {
    const startTime = Date.now();

    await mongoose.connection.db.admin().ping();

    return {
      success: true,
      status: 'connected',
      latencyMs: Date.now() - startTime,
      message: 'MongoDB ping successful.',
    };
  } catch (error) {
    console.error(
      `[LifeLink Database] Ping failed: ${error.message}`
    );

    return {
      success: false,
      status: 'error',
      latencyMs: null,
      message: 'MongoDB ping failed.',
    };
  }
};
