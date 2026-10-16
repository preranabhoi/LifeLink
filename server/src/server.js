import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import { config, getSafeEnvConfig, validateProductionConfig } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import apiRouter from './routes/index.js';
import { apiLimiter } from './middleware/rateLimiter.js';
import { notFoundHandler } from './middleware/notFoundHandler.js';
import { errorHandler } from './middleware/errorHandler.js';

// Initialize Express Application
const app = express();

// Trust reverse proxy if in production
if (config.isProduction) {
  app.set('trust proxy', 1);
}

// Allowed development & production origins for CORS
const allowedOrigins = [
  config.clientUrl,
  'http://localhost:5173',
  'http://localhost:3000',
  'http://127.0.0.1:5173',
];

// Middleware: CORS
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, postman) or matching client url
      if (!origin || allowedOrigins.includes(origin) || origin.startsWith('http://localhost:')) {
        callback(null, true);
      } else {
        callback(null, true); // Permissive in dev, tighten in production config
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  })
);

// Middleware: Request Body Size Limits (Requirement 6)
app.use(express.json({ limit: config.bodyLimit }));
app.use(express.urlencoded({ extended: true, limit: config.bodyLimit }));

// Middleware: Safe HTTP Request Logging (Never logs passwords/tokens/records)
if (config.nodeEnv !== 'test') {
  app.use(
    morgan(':method :url :status :res[content-length] - :response-time ms', {
      skip: (req) => req.url === '/api/health', // Avoid spamming logs with frequent health probes
    })
  );
}

// Normalize duplicate slashes in request URLs (e.g., //auth -> /auth)
app.use((req, res, next) => {
  if (req.url && req.url.includes('//')) {
    req.url = req.url.replace(/\/+/g, '/');
  }
  next();
});

// Middleware: Global API Rate Limiting (Requirement 6)
app.use('/api', apiLimiter);

// Mount Master API Router under /api and root fallback
app.use('/api', apiRouter);
app.use(apiRouter);

// Root & Health check routes for cloud hosting probes (Render, Railway, etc.)
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    service: 'LifeLink API',
  });
});

app.get('/', (req, res) => {
  res.json({
    name: 'LifeLink API',
    team: 'LifeSync',
    version: '1.0.0',
    description: 'QR-based Emergency Health Information Access System API',
    status: 'online',
    endpoints: {
      health: '/api/health',
      database: '/api/health/db',
      cloudProbe: '/health',
    },
    env: getSafeEnvConfig(),
  });
});

// Middleware: 404 & Global Error Handling (Requirement 5)
app.use(notFoundHandler);
app.use(errorHandler);

// Server Lifecycle Management
let serverInstance = null;

export const startServer = async () => {
  try {
    // Validate critical environment settings in production (Requirement 8)
    validateProductionConfig();

    // Attempt Mongoose DB connection
    await connectDB();

    serverInstance = app.listen(config.port, () => {
      console.log(`🚀 [LifeLink API] Server running on http://localhost:${config.port}`);
      console.log(`🩺 [LifeLink API] System Health Check: http://localhost:${config.port}/api/health`);
      console.log(`🗄️ [LifeLink API] Database Health Check: http://localhost:${config.port}/api/health/db`);
    });

    return serverInstance;
  } catch (err) {
    console.error(`❌ [LifeLink API] Failed to start server: ${err.message}`);
    if (config.isProduction) process.exit(1);
  }
};

export const stopServer = async () => {
  if (serverInstance) {
    await new Promise((resolve) => serverInstance.close(resolve));
  }
  await disconnectDB();
};

// Handle process termination signals
process.on('SIGTERM', async () => {
  console.log('Received SIGTERM. Shutting down gracefully...');
  await stopServer();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('Received SIGINT. Shutting down gracefully...');
  await stopServer();
  process.exit(0);
});

// Start automatically ONLY if run directly via node/nodemon CLI (not when imported in tests)
const isDirectCliExecution =
  process.argv[1] &&
  (process.argv[1].endsWith('server.js') || process.argv[1].includes('nodemon'));

if (isDirectCliExecution && process.env.NODE_ENV !== 'test') {
  startServer();
}

export default app;
