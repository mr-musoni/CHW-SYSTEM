const jwt = require('jsonwebtoken');

function authenticateToken(req, res, next) {
  // Get token from header
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // "Bearer TOKEN"

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Authentication token required'
    });
  }

  // Use same secret as token creation
  const secret = process.env.JWT_SECRET || 'your-secret-key-change-this';

  jwt.verify(token, secret, (err, user) => {
    if (err) {
      console.error('❌ Token verification error:', err.message);
      return res.status(403).json({
        success: false,
        message: 'Invalid or expired token'
      });
    }

    req.user = user; // Attach user to request
    next();
  });
}

module.exports = { authenticateToken };