const express = require('express');
const router = express.Router();
const QRCode = require('qrcode');
const { v4: uuidv4 } = require('uuid');

// Generate baggage with QR code
router.post('/generate', async (req, res) => {
  try {
    const { flightId, passengerName, weight } = req.body;
    
    // Verify flight exists
    const flight = await Flight.findById(flightId);
    if (!flight) {
      return res.status(404).json({ error: 'Flight not found' });
    }

    // Generate unique bag ID
    const bagId = `BAG-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    // Generate QR code data (simplified)
    const qrData = `${bagId}|${flightId}|${flight.flightNumber}`;

    // Create baggage record
    const baggage = new Baggage({
      bagId,
      qrCode: qrData, // Store simple data, not data URL
      flightId,
      flightNumber: flight.flightNumber,
      passengerName,
      weight,
      status: 'checked-in'
    });

    await baggage.save();

    // Update flight total bags count
    await Flight.findByIdAndUpdate(flightId, {
      $inc: { totalBags: 1 }
    });

    res.status(201).json({
      baggage
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get baggage by bag ID
router.get('/:bagId', async (req, res) => {
  try {
    const baggage = await Baggage.findOne({ bagId: req.params.bagId });
    
    if (!baggage) {
      return res.status(404).json({ error: 'Baggage not found' });
    }

    res.json(baggage);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all baggage for a flight
router.get('/flight/:flightId', async (req, res) => {
  try {
    const baggage = await Baggage.find({ flightId: req.params.flightId });
    
    res.json(baggage);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update baggage status
router.patch('/:bagId/status', async (req, res) => {
  try {
    const { status, loadedBy } = req.body;
    
    const updateData = { status };
    if (status === 'loaded' || status === 'verified') {
      updateData.loadedAt = new Date();
      if (loadedBy) updateData.loadedBy = loadedBy;
    }

    const baggage = await Baggage.findOneAndUpdate(
      { bagId: req.params.bagId },
      updateData,
      { new: true }
    );

    if (!baggage) {
      return res.status(404).json({ error: 'Baggage not found' });
    }

    // Update flight loaded bags count
    if (status === 'loaded' || status === 'verified') {
      await Flight.findByIdAndUpdate(baggage.flightId, {
        $inc: { loadedBags: 1 }
      });
    }

    // Emit real-time update
    const io = req.app.get('io');
    io.to(`flight-${baggage.flightId}`).emit('baggage-status-updated', {
      bagId: req.params.bagId,
      status,
      flightId: baggage.flightId,
      passengerName: baggage.passengerName
    });

    res.json(baggage);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Bulk generate baggage for testing
router.post('/bulk-generate', async (req, res) => {
  try {
    const { flightId, count = 10 } = req.body;
    
    const flight = await Flight.findById(flightId);
    if (!flight) {
      return res.status(404).json({ error: 'Flight not found' });
    }

    const passengers = [
      'John Smith', 'Sarah Johnson', 'Mike Brown', 'Lisa Davis',
      'David Wilson', 'Emma Taylor', 'James Anderson', 'Maria Garcia',
      'Robert Martinez', 'Jennifer Lopez', 'William Rodriguez', 'Ashley Lee'
    ];

    const baggageList = [];
    
    for (let i = 0; i < count; i++) {
      const bagId = `BAG-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const passengerName = passengers[i % passengers.length];
      const weight = Math.floor(Math.random() * 20) + 15; // 15-35 kg
      
      const qrData = `${bagId}|${flightId}|${flight.flightNumber}`;

      const baggage = new Baggage({
        bagId,
        qrCode: qrData,
        flightId,
        flightNumber: flight.flightNumber,
        passengerName,
        weight,
        status: 'checked-in'
      });

      await baggage.save();
      baggageList.push(baggage);
    }

    // Update flight total bags count
    await Flight.findByIdAndUpdate(flightId, {
      $inc: { totalBags: count }
    });

    res.status(201).json({
      message: `Generated ${count} baggage items`,
      baggage: baggageList
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;