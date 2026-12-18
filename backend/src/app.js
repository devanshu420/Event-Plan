import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import { sanitizeRequest } from './middleware/validateMiddleware.js';
import { csrfOriginCheck } from './middleware/csrfOriginMiddleware.js';
import { apiRateLimiter } from './middleware/rateLimitMiddleware.js';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware.js';
import { isMongoConnected } from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import vendorRoutes from './routes/vendorRoutes.js';
import catalogRoutes from './routes/catalogRoutes.js';
import packageRoutes from './routes/packageRoutes.js';
import enquiryRoutes from './routes/enquiryRoutes.js';
import eventRoutes from './routes/eventRoutes.js';
import quotationRoutes from './routes/quotationRoutes.js';
import savedRoutes from './routes/savedRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import mediaRoutes from './routes/mediaRoutes.js';
import { listVendorCategories } from './controllers/vendorController.js';
import { updateEventFunction } from './controllers/eventController.js';
import { protect } from './middleware/authMiddleware.js';
import { authorize } from './middleware/roleMiddleware.js';

export function createApiApp() {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      frameguard: false,
      crossOriginEmbedderPolicy: false,
    })
  );

  const allowedOrigins = [
    process.env.FRONTEND_URL,
    process.env.APP_URL,
    'http://localhost:3000',
    'http://localhost:5173',
    'https://utsava-dev.vercel.app'
  ].filter(Boolean);

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (allowedOrigins.includes(origin) || origin.endsWith('.run.app')) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: true,
    })
  );

  app.use('/api/media/upload', express.json({ limit: '10mb' }));
  app.use(
    express.json({
      limit: '2mb',
      verify: (req, _res, buf) => {
        req.rawBody = buf;
      },
    })
  );
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  app.use(cookieParser(process.env.COOKIE_SECRET || undefined));
  app.use(sanitizeRequest);

  // Exclude external Meta WhatsApp webhook from CSRF origin check (it uses X-Hub-Signature-256)
  app.use('/api', apiRateLimiter, (req, res, next) => {
    if (req.path === '/notifications/whatsapp/webhook') return next();
    return csrfOriginCheck(req, res, next);
  });

  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      success: true,
      service: 'utsava-api',
      database: isMongoConnected() ? 'mongodb_connected' : 'mongodb_disconnected',
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/vendors', vendorRoutes);
  app.get('/api/vendor-categories', listVendorCategories);
  app.use('/api', catalogRoutes);
  app.use('/api/packages', packageRoutes);
  app.use('/api/enquiries', enquiryRoutes);
  app.use('/api/events', eventRoutes);
  app.patch('/api/event-functions/:functionId', protect, authorize('ADMIN', 'EVENT_MANAGER'), updateEventFunction);
  app.use('/api/quotations', quotationRoutes);
  app.use('/api/saved', savedRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/media', mediaRoutes);

  app.use('/api', notFoundHandler);
  app.use(errorHandler);

  return app;
}

export default createApiApp;
