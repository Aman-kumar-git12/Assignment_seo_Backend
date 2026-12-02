const path = require('path');
const express = require('express');
const dotenv = require('dotenv');
const helmet = require('helmet');
const cors = require('cors');

dotenv.config({ path: path.join(__dirname, '.env'), override: true });

const connectDB = require('./config/db');
const contactRoutes = require('./routes/contactRoutes');
const adminRoutes = require('./routes/adminRoutes');
const errorHandler = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 5001;
const FRONTEND_DIR = path.join(__dirname, '../frontend');

// Trust first proxy when deployed on Render, Railway, or behind Nginx
app.set('trust proxy', 1);

// Security headers
app.use(helmet());

// CORS configuration (allows same-origin, configured client origins, and localhost in dev)
const allowedOrigins = (process.env.CLIENT_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const isLocalDevOrigin = (origin) =>
  process.env.NODE_ENV !== 'production' &&
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

app.use(
  cors({
    origin: (origin, callback) => {
      if (
        !origin ||
        allowedOrigins.length === 0 ||
        allowedOrigins.includes(origin) ||
        isLocalDevOrigin(origin)
      ) {
        return callback(null, true);
      }
      return callback(new Error('Origin not allowed by CORS policy'));
    },
    methods: ['GET', 'POST', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'x-admin-key']
  })
);

// Parse incoming JSON payloads safely
app.use(express.json({ limit: '10kb' }));

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({ success: true, message: 'Server is healthy.' });
});

// API routes
app.use('/api/contact', contactRoutes);
app.use('/api/admin', adminRoutes);

// Dedicated admin page routes
app.get('/admin', (req, res, next) => {
  res.sendFile(path.join(FRONTEND_DIR, 'admin/index.html'), (err) => {
    if (err) next(err);
  });
});

app.get('/admin/requests', (req, res, next) => {
  res.sendFile(path.join(FRONTEND_DIR, 'admin/requests/index.html'), (err) => {
    if (err) next(err);
  });
});

// Serve frontend static files (public directory)
app.use(express.static(FRONTEND_DIR));

// Fallback to index.html for root or unmatched non-API GET routes
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ success: false, error: 'API endpoint not found.' });
  }
  return res.sendFile(path.join(FRONTEND_DIR, 'index.html'), (err) => {
    if (err) next(err);
  });
});

// Global error handler
app.use(errorHandler);

const startServer = async () => {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`NorthStar Web Studio server running at http://localhost:${PORT}`);
  });
};

startServer();
