const rateLimit = require('express-rate-limit');

/**
 * Limit contact form submissions to 10 requests per 15 minutes per IP.
 */
const contactRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Too many requests from this IP address. Please try again in 15 minutes.'
  }
});

module.exports = contactRateLimiter;
