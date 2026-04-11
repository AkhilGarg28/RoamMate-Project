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

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/trips', tripRoutes);
app.use('/api/users', userRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/messages', messageRoutes);
 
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
