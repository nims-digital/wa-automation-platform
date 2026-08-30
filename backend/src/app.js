const express = require('express');
require('express-async-errors'); // patches Express so rejected promises in async route handlers reach errorHandler
const cors = require('cors');
const path = require('path');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');
const compression = require('compression');
const rateLimit = require('express-rate-limit');

const apiRoutes = require('./routes');
const webhookRoutes = require('./webhooks/whatsapp');
const { errorHandler, notFound } = require('./middleware/errorHandler');

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim());

function createApp() {
  const app = express();

  // Render, Vercel, and most PaaS hosts sit behind one reverse-proxy hop —
  // trusting it lets Express (and express-rate-limit) read the real client IP
  // from X-Forwarded-For instead of misreporting it as the proxy's own IP.
  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(compression());
  app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
        callback(new Error(`Origin ${origin} not allowed by CORS`));
      },
      credentials: true,
    })
  );
  app.use(cookieParser());

  // Global rate limit as defense-in-depth (route-specific limiters exist too, e.g. login).
  app.use(
    '/api/',
    rateLimit({ windowMs: 60 * 1000, max: 300, standardHeaders: true, legacyHeaders: false })
  );

  // Webhook needs the raw body for Meta signature verification, captured before JSON parsing.
  app.use(
    '/webhook',
    express.json({
      verify: (req, res, buf) => {
        req.rawBody = buf;
      },
    }),
    webhookRoutes
  );

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  app.get('/health', (req, res) => res.json({ status: 'ok', app: process.env.APP_NAME || 'NSK' }));

  // Media served here is content the account already has access to via the app
  // (message attachments); relax COEP/CORP just for this path so a cross-origin
  // frontend (e.g. Vercel) can actually render the images/files inline.
  app.use(
    '/media',
    (req, res, next) => {
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      next();
    },
    express.static(path.join(__dirname, '..', 'uploads', 'media'))
  );

  app.use('/api', apiRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = createApp;
