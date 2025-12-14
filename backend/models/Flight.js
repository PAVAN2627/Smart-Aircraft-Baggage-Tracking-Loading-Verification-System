const mongoose = require('mongoose');

const flightSchema = new mongoose.Schema({
  flightNumber: {
    type: String,
    required: true,
    unique: true
  },
  destination: {
    type: String,
    required: true
  },
  departureTime: {
    type: Date,
    required: true
  },
  aircraft: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['preparing', 'loading', 'loaded', 'departed'],
    default: 'preparing'
  },
  totalBags: {
    type: Number,
    default: 0
  },
  loadedBags: {
    type: Number,
    default: 0
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Flight', flightSchema);