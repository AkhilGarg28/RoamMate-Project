// Central JWT secret handling.
// In production JWT_SECRET MUST be set in the environment (Render dashboard).
// The fallback below is only for local development and is deliberately labelled.
function getJwtSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET environment variable is required in production');
  }
  console.warn('[auth] JWT_SECRET not set — using insecure development fallback. Never use this in production.');
  return 'insecure-dev-only-jwt-secret-change-me';
}
module.exports = { getJwtSecret };
