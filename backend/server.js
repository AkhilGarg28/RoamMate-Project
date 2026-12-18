require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const mongoose = require('mongoose');
const { Server } = require('socket.io');
const path = require('path');
const fs = require('fs');

const authRoutes = require('./routes/auth');
const tripRoutes = require('./routes/trips');
const userRoutes = require('./routes/users');
const notificationRoutes = require('./routes/notifications');
const startCronJobs = require('./cron/tripCleanup');

const app = express();
const server = http.createServer(app);

// CORS: only allow the configured frontend origin(s).
// CLIENT_URL may hold several comma-separated origins, e.g.
// CLIENT_URL=https://roammate.example.com,https://www.roammate.example.com
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

function isOriginAllowed(origin) {
  // Allow non-browser clients (curl, health checks) that send no Origin.
  return !origin || allowedOrigins.includes(origin);
}

app.use(cors({
  origin(origin, callback) {
    if (isOriginAllowed(origin)) return callback(null, true);
    return callback(new Error(`Origin ${origin} is not allowed by CORS`));
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  credentials: true
}));

// Limit JSON body size; image uploads go through multer, not JSON.
app.use(express.json({ limit: '100kb' }));

// Basic security headers (avoids adding a helmet dependency for now).
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-XSS-Protection', '0');
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});

// Simple in-memory rate limit for auth endpoints (per IP).
// Fine for a single instance; use a shared store (e.g. Redis) if scaled out.
const authAttempts = new Map();
const AUTH_WINDOW_MS = 15 * 60 * 1000;
const AUTH_MAX_ATTEMPTS = 30;
function authRateLimit(req, res, next) {
  const now = Date.now();
  const key = req.ip || req.socket.remoteAddress || 'unknown';
  const attempts = (authAttempts.get(key) || []).filter((ts) => now - ts < AUTH_WINDOW_MS);
  if (attempts.length >= AUTH_MAX_ATTEMPTS) {
    return res.status(429).json({ error: 'Too many attempts. Please try again later.' });
  }
  attempts.push(now);
  authAttempts.set(key, attempts);
  return next();
}

// Create uploads directory if doesn't exist
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)){
    fs.mkdirSync(uploadsDir);
}
// Serve static uploads
app.use('/uploads', express.static(uploadsDir));

// Initializing Socket.io
const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// Middleware to inject io into requests if needed
app.use((req, res, next) => {
  req.io = io;
  next();
});

// Connect mapping of userId to socketId
const userSockets = new Map();

io.on('connection', (socket) => {
  console.log(`User Connected: ${socket.id}`);

  // When user logs in or connects, map their mongo User ID to this socket
  socket.on('register_user', (userId) => {
    userSockets.set(userId, socket.id);
    console.log(`Registered user ${userId} to socket ${socket.id}`);
  });

  // Client joins a trip chat room
  socket.on('join_trip_chat', (tripId) => {
    socket.join(tripId);
    console.log(`Socket ${socket.id} joined trip chat ${tripId}`);
  });

  // Client sends message to a trip chat room
  socket.on('send_message', async (data) => {
    // data: { tripId, senderId, content }
    const Message = require('./models/Message');
    try {
      if (data.tripId && data.senderId && data.content) {
         const newMessage = new Message({
           tripId: data.tripId,
           senderId: data.senderId,
           content: data.content
         });
         await newMessage.save();
         
         // Broadcast to everyone in room, including sender so they can verify it was stored
         io.to(data.tripId).emit('receive_message', newMessage);
      }
    } catch (err) {
      console.error('Socket message error:', err);
    }
  });

  socket.on('disconnect', () => {
    console.log('User Disconnected', socket.id);
    for (let [key, value] of userSockets.entries()) {
      if (value === socket.id) {
        userSockets.delete(key);
        break;
      }
    }
  });
});

// Health check for uptime monitors / load balancers
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    uptime: process.uptime(),
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
  });
});

// API Routes
app.use('/api/auth', authRateLimit, authRoutes);
app.use('/api/trips', tripRoutes);
app.use('/api/users', userRoutes);
app.use('/api/notifications', notificationRoutes);

// JSON 404 for unknown API routes
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'API route not found' });
});

// Serve the built frontend when present (single-service deployment:
// build the frontend with VITE_API_URL="" so it calls this same origin).
const frontendDist = path.join(__dirname, '..', 'frontend', 'dist');
if (fs.existsSync(path.join(frontendDist, 'index.html'))) {
  app.use(express.static(frontendDist));
  app.get(/^\/(?!api\/|uploads\/|socket\.io\/).*/, (req, res) => {
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
}

// Central error handler (e.g. CORS rejections, malformed JSON)
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status || err.statusCode || 500;
  res.status(status).json({
    error: process.env.NODE_ENV === 'production' && status >= 500
      ? 'Internal server error'
      : err.message || 'Internal server error'
  });
});
 
// Database Connection
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/roammate';

mongoose.connect(MONGO_URI)
  .then(() => {
    console.log('Connected to MongoDB');
    startCronJobs(); // Launch node-cron scheduler
    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err);
    // Fail fast in production so the host restarts/alerts instead of
    // serving a broken API. Locally, stay up so the error is visible.
    if (process.env.NODE_ENV === 'production') {
      process.exit(1);
    }
  });
