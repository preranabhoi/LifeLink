import mongoose from 'mongoose';
import { config } from './env.js';

let isConnecting = false;

// Register global Mongoose connection lifecycle listeners
mongoose.connection.on('connected', () => {
  const host = mongoose.connection.host || 'MongoDB Atlas';
  console.log(`✅ [LifeLink Database] MongoDB connection established successfully (${host})`);
});

mongoose.connection.on('error', (err) => {
  console.error(`❌ [LifeLink Database] MongoDB connection error: ${err.message}`);
});

mongoose.connection.on('disconnected', () => {
  console.warn('⚠️ [LifeLink Database] MongoDB disconnected');
});

mongoose.connection.on('reconnected', () => {
  console.log('🔄 [LifeLink Database] MongoDB reconnected');
});

/**
 * Connect to MongoDB Atlas with graceful handling of placeholder/unconfigured URI
 */
export const connectDB = async () => {
  if (!config.mongoUri || config.mongoUri.includes('<username>') || config.mongoUri.includes('<password>')) {
    console.warn('⚠️ [LifeLink Database] MONGODB_URI is not configured or contains placeholder credentials.');
    console.warn('ℹ️ [LifeLink Database] Running backend in decoupled mode. Set a valid MONGODB_URI in server/.env to enable live persistence.');
    return null;
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (isConnecting) {
    return null;
  }

  try {
    isConnecting = true;
    const conn = await mongoose.connect(config.mongoUri, {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
      autoIndex: !config.isProduction,
    });
    isConnecting = false;
    return conn;
  } catch (error) {
    isConnecting = false;
    console.error(`❌ [LifeLink Database] Failed to connect: ${error.message}`);
    if (config.isProduction) {
      console.error('Fatal: MongoDB connection required in production mode. Exiting.');
      process.exit(1);
    }
    return null;
  }
};

/**
 * Disconnect from MongoDB (useful for tests and graceful shutdown)
 */
export const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};

/**
 * Returns sanitized database connection status without exposing sensitive credentials or full URI
 */
export const getDatabaseStatus = () => {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
    99: 'uninitialized',
  };

  const stateCode = mongoose.connection.readyState;
  const isConnected = stateCode === 1;

  // Masked host information (only return cluster domain if available, never credentials)
  let safeHost = null;
  if (mongoose.connection.host) {
    // E.g. cluster0.mongodb.net or localhost
    safeHost = mongoose.connection.host.replace(/.*@/, '');
  }

  return {
    stateCode,
    status: states[stateCode] || 'unknown',
    isConnected,
    isConfigured: Boolean(config.mongoUri && !config.mongoUri.includes('<username>')),
    host: safeHost,
    name: mongoose.connection.name || null,
  };
};

/**
 * Ping database to verify live read/write responsiveness
 */
export const pingDatabase = async () => {
  const status = getDatabaseStatus();
  if (!status.isConnected || !mongoose.connection.db) {
    return {
      success: false,
      status: status.status,
      latencyMs: null,
      message: 'Database is not currently connected',
    };
  }

  try {
    const startTime = Date.now();
    await mongoose.connection.db.admin().ping();
    const latencyMs = Date.now() - startTime;

    return {
      success: true,
      status: 'connected',
      latencyMs,
      message: 'MongoDB ping successful',
    };
  } catch (err) {
    return {
      success: false,
      status: 'error',
      latencyMs: null,
      message: err.message,
    };
  }
};
