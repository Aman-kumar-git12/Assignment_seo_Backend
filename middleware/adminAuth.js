/**
 * Express middleware that verifies the x-admin-key request header.
 */
const requireAdminKey = (req, res, next) => {
  const adminKey = process.env.ADMIN_KEY;
  const providedKey = req.get('x-admin-key');

  if (!adminKey || !providedKey || providedKey !== adminKey) {
    return res.status(401).json({
      success: false,
      error: 'Unauthorized: invalid or missing x-admin-key header.'
    });
  }

  return next();
};

module.exports = requireAdminKey;
