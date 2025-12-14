const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: ["http://localhost:3000", "http://localhost:3001"],
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(cors());
app.use(express.json());

// In-memory database (for development without MongoDB)
const db = {
  flights: [],
  baggage: [],
  loadingEvents: []
};

// Simple ID generator
const generateId = () => Date.now().toString() + Math.random().toString(36).substr(2, 9);

// Make models available globally
const { Flight, Baggage, LoadingEvent } = require('./models/InMemoryModels');
global.Flight = Flight;
global.Baggage = Baggage;
global.LoadingEvent = LoadingEvent;

// Routes
app.use('/api/flights', require('./routes/flights'));
app.use('/api/baggage', require('./routes/baggage'));
app.use('/api/loading', require('./routes/loading'));

// Socket.IO for real-time updates
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  
  socket.on('join-flight', (flightId) => {
    socket.join(`flight-${flightId}`);
    console.log(`Client joined flight room: flight-${flightId}`);
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// Make io accessible to routes
app.set('io', io);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'Baggage Tracking System is running' });
});

const PORT = process.env.PORT || 5005;
server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 Dashboard: http://localhost:3001`);
  console.log(`🔗 API: http://localhost:${PORT}`);
  console.log(`💾 Using in-memory database (no MongoDB required)`);
});