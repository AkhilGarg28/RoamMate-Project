const authRouter = require('../routes/auth');

// We proxy the verifyToken logic so all other older routes can just require this directly.
const authMiddleware = authRouter.verifyToken;

module.exports = authMiddleware;
