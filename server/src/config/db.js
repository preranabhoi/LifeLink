import mongoose from 'mongoose';
import { config } from './env.js';

/**
 * Connect to MongoDB Atlas
 * Handles connection lifecycle events and logs connection status
 */
export const connectDB = async () => {
  if (!config.mongoUri || config.mongoUri.includes('<username>')) {
    console.warn('⚠️ [LifeLink Database] MONGODB_URI is not set or contains placeholders. MongoDB connection skipped for initial foundation setup.');
    return;
  }

  try {
    const conn = await mongoose.connect(config.mongoUri);
    console.log(`✅ [LifeLink Database] MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ [LifeLink Database] Connection Error: ${error.message}`);
    // Do not crash server in dev so health checks and frontend can still run during setup
    if (config.isProduction) {
      process.exit(1);
    }
  }
};

/**
 * Get human-readable connection status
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
  return {
    stateCode,
    status: states[stateCode] || 'unknown',
    host: mongoose.connection.host || null,
    name: mongoose.connection.name || null,
  };
};
