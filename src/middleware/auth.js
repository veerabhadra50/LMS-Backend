const jwt = require('jsonwebtoken');
const supabase = require('../config/supabase');
const { unauthorized, forbidden } = require('../utils/response');
const logger = require('../config/logger');

/**
 * Verifies the JWT, then checks:
 *  1. The session_token still exists in user_sessions
 *  2. The session is active and not expired
 * Attaches `req.user` and `req.sessionId` for downstream use.
 */
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return unauthorized(res, 'Missing or malformed Authorization header');
    }

    const token = authHeader.split(' ')[1];

    // 1. Verify JWT signature & expiry
    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      return unauthorized(res, 'Invalid or expired token');
    }

    const { userId, sessionToken } = payload;

    // 2. Validate session in DB (checks admin-force-logout & manual logout)
    const { data: session, error } = await supabase
      .from('user_sessions')
      .select('id, is_active, expires_at, user_id')
      .eq('session_token', sessionToken)
      .single();

    if (error || !session) {
      return unauthorized(res, 'Session not found');
    }

    if (!session.is_active) {
      return unauthorized(res, 'Session has been terminated');
    }

    if (new Date(session.expires_at) < new Date()) {
      // Mark expired
      await supabase
        .from('user_sessions')
        .update({ is_active: false, logout_reason: 'timeout' })
        .eq('id', session.id);
      return unauthorized(res, 'Session expired');
    }

    // 3. Load profile
    const { data: profile, error: profileErr } = await supabase
      .from('profiles')
      .select('id, email, full_name, role, is_active')
      .eq('id', userId)
      .single();

    if (profileErr || !profile) {
      return unauthorized(res, 'User not found');
    }

    if (!profile.is_active) {
      return forbidden(res, 'Account is disabled');
    }

    // 4. Refresh last_seen_at
    await supabase
      .from('user_sessions')
      .update({ last_seen_at: new Date().toISOString() })
      .eq('id', session.id);

    req.user = profile;
    req.sessionId = session.id;
    req.sessionToken = sessionToken;
    next();
  } catch (err) {
    logger.error('authenticate middleware error', { err });
    return unauthorized(res, 'Authentication failed');
  }
};

/**
 * Role-guard factory.
 * Usage: requireRole('admin')  or  requireRole(['admin'])
 */
const requireRole = (...roles) => (req, res, next) => {
  const allowed = roles.flat();
  if (!req.user || !allowed.includes(req.user.role)) {
    return forbidden(res, 'Insufficient permissions');
  }
  next();
};

module.exports = { authenticate, requireRole };
