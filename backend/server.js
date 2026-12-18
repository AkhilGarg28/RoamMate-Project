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

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/trips', tripRoutes);
app.use('/api/users', userRoutes);
app.use('/api/notifications', notificationRoutes);
 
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
