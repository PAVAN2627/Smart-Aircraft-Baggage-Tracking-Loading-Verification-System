const express = require('express');
const router = express.Router();

// Scan QR code and verify baggage
router.post('/scan', async (req, res) => {
  try {
    const { qrData, scannedBy, expectedFlightId } = req.body;
    
    // Parse QR code data (simple format: bagId|flightId|flightNumber)
    let bagData;
    try {
      const parts = qrData.split('|');
      if (parts.length !== 3) {
        throw new Error(`Invalid format - expected 3 parts, got ${parts.length}. Data: "${qrData}"`);
      }
      bagData = {
        bagId: parts[0],
        flightId: parts[1],
        flightNumber: parts[2]
      };
    } catch (parseError) {
      return res.status(400).json({ 
        error: `Invalid QR code format: ${parseError.message}. Expected format: BAG-ID|FLIGHT-ID|FLIGHT-NUMBER`,
        success: false,
        receivedData: qrData
      });
    }

    const { bagId, flightId, flightNumber } = bagData;

    // Find baggage
    const baggage = await Baggage.findOne({ bagId });
    console.log('Found baggage:', baggage ? `${baggage.bagId} for flight ${baggage.flightId}` : 'null');
    
    if (!baggage) {
      const event = new LoadingEvent({
        bagId,
        flightId: expectedFlightId,
        eventType: 'error',
        status: 'error',
        message: `Baggage ${bagId} not found in system`,
        scannedBy
      });
      await event.save();

      return res.status(404).json({ 
        error: `Baggage ${bagId} not found in system. Make sure you've generated baggage for this flight first.`,
        success: false,
        bagId,
        suggestion: 'Go to Dashboard → Select Flight → Generate Bags'
      });
    }

    // Verify flight match - check both ID and flight number
    const expectedFlight = await Flight.findById(expectedFlightId);
    const isWrongFlight = expectedFlightId && 
      baggage.flightId.toString() !== expectedFlightId && 
      baggage.flightNumber !== (expectedFlight ? expectedFlight.flightNumber : '');

    if (isWrongFlight) {
      const event = new LoadingEvent({
        bagId,
        flightId: expectedFlightId,
        eventType: 'error',
        status: 'error',
        message: `Wrong flight! Bag belongs to ${baggage.flightNumber}, expected ${expectedFlight.flightNumber}`,
        scannedBy,
        metadata: {
          expectedFlight: expectedFlightId,
          expectedFlightNumber: expectedFlight.flightNumber,
          actualFlight: baggage.flightId.toString(),
          actualFlightNumber: baggage.flightNumber
        }
      });
      await event.save();

      // Emit real-time alert
      const io = req.app.get('io');
      io.to(`flight-${expectedFlightId}`).emit('loading-error', {
        type: 'wrong-flight',
        bagId,
        message: `Wrong flight baggage detected: ${baggage.flightNumber} vs ${expectedFlight.flightNumber}`,
        baggage
      });

      return res.status(400).json({ 
        error: `Wrong flight! This bag belongs to flight ${baggage.flightNumber}, but you selected ${expectedFlight.flightNumber}`,
        success: false,
        baggage,
        wrongFlight: true,
        debug: {
          bagFlightId: baggage.flightId.toString(),
          expectedFlightId: expectedFlightId,
          bagFlightNumber: baggage.flightNumber,
          expectedFlightNumber: expectedFlight.flightNumber
        }
      });
    }

    // Check for duplicate scan
    if (baggage.status === 'loaded' || baggage.status === 'verified') {
      const event = new LoadingEvent({
        bagId,
        flightId: baggage.flightId,
        eventType: 'error',
        status: 'warning',
        message: 'Duplicate scan - baggage already loaded',
        scannedBy
      });
      await event.save();

      return res.status(400).json({ 
        error: 'Baggage already loaded',
        success: false,
        baggage,
        duplicate: true
      });
    }

    // Successful scan - update status
    await Baggage.findOneAndUpdate(
      { bagId },
      { status: 'at-gate' },
      { new: true }
    );

    // Log successful scan event
    const event = new LoadingEvent({
      bagId,
      flightId: baggage.flightId,
      eventType: 'scan',
      status: 'success',
      message: 'Baggage scanned successfully',
      scannedBy
    });
    await event.save();

    // Emit real-time update
    const io = req.app.get('io');
    io.to(`flight-${baggage.flightId}`).emit('baggage-scanned', {
      bagId,
      flightId: baggage.flightId,
      passengerName: baggage.passengerName,
      scannedBy
    });

    res.json({ 
      success: true,
      message: 'Baggage verified successfully',
      baggage,
      canLoad: true
    });

  } catch (error) {
    res.status(500).json({ error: error.message, success: false });
  }
});

// Load baggage onto aircraft
router.post('/load', async (req, res) => {
  try {
    const { bagId, loadedBy } = req.body;

    const baggage = await Baggage.findOne({ bagId });
    if (!baggage) {
      return res.status(404).json({ 
        error: 'Baggage not found',
        success: false 
      });
    }

    if (baggage.status !== 'at-gate') {
      return res.status(400).json({ 
        error: 'Baggage must be scanned first',
        success: false 
      });
    }

    // Update baggage status
    await Baggage.findOneAndUpdate(
      { bagId },
      { 
        status: 'loaded',
        loadedAt: new Date(),
        loadedBy: loadedBy
      },
      { new: true }
    );

    // Update flight loaded count
    await Flight.findByIdAndUpdate(baggage.flightId, {
      $inc: { loadedBags: 1 }
    });

    // Log loading event
    const event = new LoadingEvent({
      bagId,
      flightId: baggage.flightId,
      eventType: 'load',
      status: 'success',
      message: 'Baggage loaded successfully',
      scannedBy: loadedBy
    });
    await event.save();

    // Check if all bags are loaded
    console.log('Looking for flight with ID:', baggage.flightId);
    const flight = await Flight.findById(baggage.flightId);
    console.log('Found flight:', flight ? `${flight.flightNumber} (${flight._id})` : 'null');
    
    if (!flight) {
      return res.status(404).json({
        error: `Flight not found with ID: ${baggage.flightId}`,
        success: false,
        baggage,
        debug: {
          baggageFlightId: baggage.flightId,
          baggageFlightIdType: typeof baggage.flightId
        }
      });
    }
    const allLoaded = flight.loadedBags >= flight.totalBags;

    // Emit real-time updates
    const io = req.app.get('io');
    io.to(`flight-${baggage.flightId}`).emit('baggage-loaded', {
      bagId,
      flightId: baggage.flightId,
      passengerName: baggage.passengerName,
      loadedBy,
      progress: {
        loaded: (flight.loadedBags || 0) + 1,
        total: flight.totalBags || 0,
        percentage: flight.totalBags > 0 ? Math.round((((flight.loadedBags || 0) + 1) / flight.totalBags) * 100) : 0
      }
    });

    if (allLoaded) {
      // Update flight status
      flight.status = 'loaded';
      await flight.save();

      io.to(`flight-${baggage.flightId}`).emit('loading-completed', {
        flightId: baggage.flightId,
        flightNumber: flight.flightNumber,
        message: 'All baggage loaded - Ready for departure'
      });
    }

    res.json({ 
      success: true,
      message: 'Baggage loaded successfully',
      baggage,
      loadingComplete: allLoaded
    });

  } catch (error) {
    res.status(500).json({ error: error.message, success: false });
  }
});

// Get loading events for a flight
router.get('/events/:flightId', async (req, res) => {
  try {
    const events = await LoadingEvent.find({ flightId: req.params.flightId });
    
    res.json(events);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get loading statistics
router.get('/stats/:flightId', async (req, res) => {
  try {
    const flightId = req.params.flightId;
    
    const [
      totalEvents,
      successfulScans,
      errors,
      loadedBags,
      flight
    ] = await Promise.all([
      LoadingEvent.countDocuments({ flightId }),
      LoadingEvent.countDocuments({ flightId, status: 'success' }),
      LoadingEvent.countDocuments({ flightId, status: 'error' }),
      Baggage.countDocuments({ flightId, status: { $in: ['loaded', 'verified'] } }),
      Flight.findById(flightId)
    ]);

    const stats = {
      totalEvents,
      successfulScans,
      errors,
      loadedBags,
      totalBags: flight ? flight.totalBags : 0,
      errorRate: totalEvents > 0 ? Math.round((errors / totalEvents) * 100) : 0,
      completionRate: flight && flight.totalBags > 0 ? 
        Math.round((loadedBags / flight.totalBags) * 100) : 0
    };

    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;