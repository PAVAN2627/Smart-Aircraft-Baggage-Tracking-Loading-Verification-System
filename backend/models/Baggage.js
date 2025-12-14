const mongoose = require('mongoose');

const baggageSchema = new mongoose.Schema({
  bagId: {
    type: String,
    required: true,
    unique: true
  },
  qrCode: {
    type: String,
    required: true
  },
  flightId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Flight',
    required: true
  },
  flightNumber: {
    type: String,
    required: true
  },
  passengerName: {
    type: String,
    required: true
  },
  weight: {
    type: Number,
    required: true
  },
  status: {
    type: String,
    enum: ['checked-in', 'in-transit', 'at-gate', 'loaded', 'verified'],
    default: 'checked-in'
  },
  loadedAt: {
    type: Date
  },
  loadedBy: {
    type: String
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Baggage', baggageSchema);