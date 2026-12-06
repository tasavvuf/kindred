import express from 'express';
import cors from 'cors';
import { toNodeHandler } from 'better-auth/node';
import { auth } from './config/auth.js';
import routes from './routes/index.js';

const app = express();

// Enable CORS for the frontend
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    credentials: true,
  })
);

// Mount Better Auth routes BEFORE express.json() (Express v5 wildcard syntax)
app.all('/api/auth/*splat', toNodeHandler(auth));

// Parse incoming JSON request bodies
app.use(express.json());

// Register all API routes under /api
app.use('/api', routes);

// 404 handler for unknown routes
app.use((req, res) => {
  res.status(404).json({
    message: `Route not found: ${req.originalUrl}`,
  });
});


// Centralized error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    message: err.message || 'Internal Server Error',
  });
});

export default app;
