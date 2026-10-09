import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import { config } from './config/env.js';
import { connectDB } from './config/db.js';
import apiRouter from './routes/index.js';
import { notFoundHandler } from './middleware/notFoundHandler.js';
import { errorHandler } from './middleware/errorHandler.js';

// Initialize Express Application
const app = express();

// Middleware: CORS
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, postman) or matching client url
      if (!origin || origin === config.clientUrl || origin.startsWith('http://localhost')) {
        callback(null, true);
      } else {
        callback(null, true); // Permissive in dev, tighten in production config
      }
    },
    credentials: true,
  })
);

// Middleware: Request Body Parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Middleware: Logger
if (config.nodeEnv !== 'test') {
  app.use(morgan('dev'));
}

// Mount Master API Router under /api
app.use('/api', apiRouter);

// Root Index route for friendly greeting
app.get('/', (req, res) => {
  res.json({
    name: 'LifeLink API',
    team: 'LifeSync',
    message: 'Welcome to LifeLink Backend API. Access /api/health for system status.',
    docs: '/api/health',
  });
});

// Middleware: 404 & Global Error Handling
app.use(notFoundHandler);
app.use(errorHandler);

// Start Server & Connect to Database
const startServer = async () => {
  try {
    // Attempt DB connection
    await connectDB();

    app.listen(config.port, () => {
      console.log(`🚀 [LifeLink API] Server running on http://localhost:${config.port}`);
      console.log(`🩺 [LifeLink API] Health check endpoint: http://localhost:${config.port}/api/health`);
    });
  } catch (err) {
    console.error(`❌ [LifeLink API] Failed to start server:`, err.message);
  }
};

startServer();

export default app;
