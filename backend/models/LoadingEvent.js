const mongoose = require('mongoose');

const loadingEventSchema = new mongoose.Schema({
  bagId: {
    type: String,
    required: true
  },
  flightId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Flight',
    required: true
  },
  eventType: {
    type: String,
    enum: ['scan', 'verify', 'load', 'error'],
    required: true
  },
  status: {
    type: String,
    enum: ['success', 'error', 'warning'],
    required: true
  },
  message: {
    type: String,
    required: true
  },
  scannedBy: {
    type: String,
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed
  }
});

module.exports = mongoose.model('LoadingEvent', loadingEventSchema);