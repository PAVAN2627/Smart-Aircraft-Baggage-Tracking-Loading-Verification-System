const express = require('express');
const router = express.Router();

// Get all flights
router.get('/', async (req, res) => {
  try {
    const flights = await Flight.find();
    res.json(flights);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get flight by ID with baggage details
router.get('/:id', async (req, res) => {
  try {
    const flight = await Flight.findById(req.params.id);
    if (!flight) {
      return res.status(404).json({ error: 'Flight not found' });
    }

    const baggage = await Baggage.find({ flightId: req.params.id });
    
    res.json({
      ...flight,
      baggage
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create new flight
router.post('/', async (req, res) => {
  try {
    const flight = new Flight(req.body);
    await flight.save();
    res.status(201).json(flight);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Update flight status
router.patch('/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    const flight = await Flight.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    
    if (!flight) {
      return res.status(404).json({ error: 'Flight not found' });
    }

    // Emit real-time update
    const io = req.app.get('io');
    io.to(`flight-${req.params.id}`).emit('flight-status-updated', {
      flightId: req.params.id,
      status
    });

    res.json(flight);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get flight loading progress
router.get('/:id/progress', async (req, res) => {
  try {
    const flight = await Flight.findById(req.params.id);
    if (!flight) {
      return res.status(404).json({ error: 'Flight not found' });
    }

    const totalBags = await Baggage.countDocuments({ flightId: req.params.id });
    const loadedBags = await Baggage.countDocuments({ 
      flightId: req.params.id, 
      status: { $in: ['loaded', 'verified'] }
    });

    const progress = {
      flightNumber: flight.flightNumber,
      totalBags,
      loadedBags,
      pendingBags: totalBags - loadedBags,
      progressPercentage: totalBags > 0 ? Math.round((loadedBags / totalBags) * 100) : 0,
      status: flight.status
    };

    res.json(progress);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;