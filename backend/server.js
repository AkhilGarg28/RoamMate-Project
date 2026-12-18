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
const messageRoutes = require('./routes/messages');
const reviewRoutes = require('./routes/reviews');
const aiRoutes = require('./routes/ai');
const itineraryRoutes = require('./routes/itinerary');
const verificationRoutes = require('./routes/verification');
const emergencyRoutes = require('./routes/emergency');
const subscriptionRoutes = require('./routes/subscription');
const experienceRoutes = require('./routes/experiences');
const passportRoutes = require('./routes/passport');
const memoryRoutes = require('./routes/memories');
const quizRoutes = require('./routes/quiz');
const searchRoutes = require('./routes/search');
const paymentRoutes = require('./routes/payments');
const startCronJobs = require('./cron/tripCleanup');

const app = express();
const server = http.createServer(app);

// Enable CORS for frontend
app.use(cors({
  origin: true, // Allow all origins dynamically to support credentials true
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  credentials: true
}));
app.use(express.json());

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
    origin: true,
    methods: ['GET', 'POST']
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
    io.emit('online_users', Array.from(userSockets.keys()));
  });

  socket.on('get_online_users', () => {
    socket.emit('online_users', Array.from(userSockets.keys()));
  });

  // Client joins a generic chat room
  socket.on('joinRoom', (conversationId) => {
    socket.join(conversationId);
    console.log(`Socket ${socket.id} joined room ${conversationId}`);
  });

  // Client sends message to a generic chat room
  socket.on('sendMessage', async (data) => {
    // data: { conversationId, senderId, content, tripId }
    const Message = require('./models/Message');
    try {
      if (data.conversationId && data.senderId && data.content) {
         const newMessage = new Message({
           conversationId: data.conversationId,
           tripId: data.tripId || null,
           senderId: data.senderId,
           content: data.content
         });
         await newMessage.save();
         
         const populatedMsg = await newMessage.populate('senderId', 'name username profilePhoto');
         // Broadcast to everyone in room, including sender
         io.to(data.conversationId).emit('receiveMessage', populatedMsg);
      }
    } catch (err) {
      console.error('Socket message error:', err);
    }
  });

  // Typing indicators
  socket.on('typing', ({ conversationId, username }) => {
    socket.to(conversationId).emit('typing', { conversationId, username });
  });

  socket.on('stop_typing', ({ conversationId, username }) => {
    socket.to(conversationId).emit('stop_typing', { conversationId, username });
  });

  // Location Sharing (F-08)
  socket.on('share_location', ({ conversationId, username, userId, lat, lng }) => {
    socket.to(conversationId).emit('receive_location', { conversationId, username, userId, lat, lng });
  });

  socket.on('stop_location', ({ conversationId, userId }) => {
    socket.to(conversationId).emit('participant_stopped_location', { conversationId, userId });
  });

  // Itinerary collaboration
  socket.on('join_trip', (tripId) => {
    socket.join(tripId);
    console.log(`Socket ${socket.id} joined trip ${tripId}`);
  });

  socket.on('leave_trip', (tripId) => {
    socket.leave(tripId);
    console.log(`Socket ${socket.id} left trip ${tripId}`);
  });

  socket.on('disconnect', () => {
    console.log('User Disconnected', socket.id);
    let disconnectedUser = null;
    for (let [key, value] of userSockets.entries()) {
      if (value === socket.id) {
        disconnectedUser = key;
        userSockets.delete(key);
        break;
      }
    }
    if (disconnectedUser) {
      io.emit('online_users', Array.from(userSockets.keys()));
    }
  });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    dbConnected: mongoose.connection.readyState === 1
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/trips', tripRoutes);
app.use('/api/users', userRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/itinerary', itineraryRoutes);
app.use('/api/verification', verificationRoutes);
app.use('/api/emergency', emergencyRoutes);
app.use('/api/subscription', subscriptionRoutes);
app.use('/api/experiences', experienceRoutes);
app.use('/api/passport', passportRoutes);
app.use('/api/memories', memoryRoutes);
app.use('/api/quiz', quizRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/payments', paymentRoutes);
 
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
  });
