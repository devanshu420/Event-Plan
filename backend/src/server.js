import dotenv from 'dotenv';
dotenv.config();

import { connectDB, disconnectDB } from './config/db.js';
import { getEmailConfig, resetMailTransporter, verifyMailTransporter } from './config/email.js';
import { createApiApp } from './app.js';
import logger, { formatErrorDetails } from './utils/logger.js';

const PORT = Number(process.env.PORT || process.env.BACKEND_PORT || 5000);
let server = null;
let isShuttingDown = false;

async function shutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;
  logger.info('SERVER', `Received ${signal}. Shutting down gracefully...`);

  try {
    resetMailTransporter(`shutdown_${signal}`);
    if (server) {
      await new Promise((resolve) => server.close(resolve));
      logger.info('SERVER', 'HTTP server closed.');
    }
    await disconnectDB();
    logger.info('SERVER', 'Shutdown complete.');
    process.exit(0);
  } catch (error) {
    logger.error('SERVER', 'Error during graceful shutdown', formatErrorDetails(error));
    process.exit(1);
  }
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

process.on('unhandledRejection', (reason) => {
  logger.error(
    'ERROR',
    'Unhandled promise rejection detected',
    reason instanceof Error ? formatErrorDetails(reason) : { reason: String(reason) }
  );
});

process.on('uncaughtException', (error) => {
  logger.error('ERROR', 'Uncaught exception detected', formatErrorDetails(error));
  shutdown('uncaughtException');
});

async function startBackend() {
  logger.info('SERVER', 'Server starting...', {
    port: PORT,
    nodeEnv: process.env.NODE_ENV || 'development',
    nodeVersion: process.version,
  });

  try {
    await connectDB();

    const app = createApiApp();

    server = app.listen(PORT, '0.0.0.0', () => {
      // Cloud Run load balancer keep-alive > 60s prevents premature 502s
      server.keepAliveTimeout = 65000;
      server.headersTimeout = 66000;
      server.requestTimeout = 30000;

      logger.info('SERVER', `Utsava Backend running on port ${PORT}`, {
        url: process.env.NODE_ENV === 'production' ? undefined : `http://localhost:${PORT}`,
        environment: process.env.NODE_ENV || 'development',
      });

      // Log SMTP config and verify connectivity asynchronously so HTTP readiness is not blocked
      const emailCfg = getEmailConfig();
      if (emailCfg.isConfigured) {
        verifyMailTransporter().catch((err) => {
          logger.error(
            'SMTP',
            'Unexpected error during startup SMTP verification',
            formatErrorDetails(err)
          );
        });
      } else {
        logger.warn(
          'SMTP',
          'SMTP is not fully configured at startup; OTP emails will fail until environment variables are set.',
          { missingEnvVars: emailCfg.missingVars }
        );
      }
    });
  } catch (error) {
    logger.error('SERVER', 'Startup failed', formatErrorDetails(error));
    process.exit(1);
  }
}

startBackend();
