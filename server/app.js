import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { getAllowedOrigins } from './config/env.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/auth.js';
import lectureRoutes from './routes/lectures.js';
import batchRoutes from './routes/batches.js';
import doubtRoutes from './routes/doubts.js';
import livekitRoutes from './routes/livekit.js';
import youtubeRoutes from './routes/youtube.js';
import progressRoutes from './routes/progress.js';
import notificationRoutes from './routes/notifications.js';
import settingsRoutes from './routes/settings.js';
import adminRoutes from './routes/admin.js';

const app = express();

// Vercel / reverse proxy trust (needed for accurate rate-limit IPs & secure cookies)
app.set('trust proxy', 1);
app.disable('x-powered-by');

// Security headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// Strict CORS allowlist driven by CLIENT_URL in .env
const allowedOrigins = getAllowedOrigins();
app.use(
  cors({
    origin(origin, callback) {
      // Allow same-origin / server-to-server requests with no Origin header
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Body parsing with strict size limit to prevent payload abuse
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: false, limit: '10kb' }));
app.use(cookieParser());

// General API rate limit
app.use('/api', apiLimiter);

// Health check
app.get('/api/health', (req, res) => {
  return res.status(200).json({
    success: true,
    service: 'JNV MISSIONS API',
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/batches', batchRoutes);
app.use('/api/lectures', lectureRoutes);
app.use('/api/doubts', doubtRoutes);
app.use('/api/livekit', livekitRoutes);
app.use('/api/youtube', youtubeRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/admin', adminRoutes);

// 404 & safe error handler
app.use('/api/*', notFoundHandler);
app.use(errorHandler);

export default app;
