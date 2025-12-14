// In-memory database models for development
const db = {
  flights: [],
  baggage: [],
  loadingEvents: []
};

const generateId = () => Date.now().toString() + Math.random().toString(36).substr(2, 9);

class Flight {
  constructor(data) {
    this._id = generateId();
    this.flightNumber = data.flightNumber;
    this.destination = data.destination;
    this.departureTime = data.departureTime;
    this.aircraft = data.aircraft;
    this.status = data.status || 'preparing';
    this.totalBags = data.totalBags || 0;
    this.loadedBags = data.loadedBags || 0;
    this.createdAt = new Date();
  }

  static async find(query = {}) {
    let results = [...db.flights];
    if (query._id) {
      results = results.filter(f => f._id === query._id);
    }
    return results.sort((a, b) => new Date(a.departureTime) - new Date(b.departureTime));
  }

  static async findById(id) {
    return db.flights.find(f => f._id === id) || null;
  }

  static async findByIdAndUpdate(id, update, options = {}) {
    const flight = db.flights.find(f => f._id === id);
    if (!flight) return null;

    // Handle $inc operations
    if (update.$inc) {
      Object.keys(update.$inc).forEach(key => {
        flight[key] = (flight[key] || 0) + update.$inc[key];
      });
    }

    // Handle regular updates
    Object.keys(update).forEach(key => {
      if (key !== '$inc') {
        flight[key] = update[key];
      }
    });

    return flight;
  }

  async save() {
    const existing = db.flights.find(f => f._id === this._id);
    if (existing) {
      Object.assign(existing, this);
    } else {
      db.flights.push(this);
    }
    return this;
  }

  toObject() {
    return { ...this };
  }
}

class Baggage {
  constructor(data) {
    this._id = generateId();
    this.bagId = data.bagId;
    this.qrCode = data.qrCode;
    this.flightId = data.flightId;
    this.flightNumber = data.flightNumber;
    this.passengerName = data.passengerName;
    this.weight = data.weight;
    this.status = data.status || 'checked-in';
    this.loadedAt = data.loadedAt;
    this.loadedBy = data.loadedBy;
    this.createdAt = new Date();
  }

  static async find(query = {}) {
    let results = [...db.baggage];
    if (query.flightId) {
      results = results.filter(b => b.flightId === query.flightId);
    }
    if (query.status && query.status.$in) {
      results = results.filter(b => query.status.$in.includes(b.status));
    }
    return results.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  static async findOne(query) {
    if (query.bagId) {
      const baggage = db.baggage.find(b => b.bagId === query.bagId);
      if (baggage) {
        // Return baggage with original flightId (don't populate)
        return { ...baggage };
      }
    }
    return null;
  }

  static async countDocuments(query) {
    let results = db.baggage;
    if (query.flightId) {
      results = results.filter(b => b.flightId === query.flightId);
    }
    if (query.status && query.status.$in) {
      results = results.filter(b => query.status.$in.includes(b.status));
    }
    return results.length;
  }

  static async findOneAndUpdate(query, update, options = {}) {
    const baggage = db.baggage.find(b => b.bagId === query.bagId);
    if (!baggage) return null;

    Object.keys(update).forEach(key => {
      baggage[key] = update[key];
    });

    // Return baggage with original flightId (don't populate)
    return { ...baggage };
  }

  async save() {
    const existing = db.baggage.find(b => b._id === this._id);
    if (existing) {
      Object.assign(existing, this);
    } else {
      db.baggage.push(this);
    }
    return this;
  }

  populate() {
    const flight = db.flights.find(f => f._id === this.flightId);
    return { ...this, flightId: flight };
  }
}

class LoadingEvent {
  constructor(data) {
    this._id = generateId();
    this.bagId = data.bagId;
    this.flightId = data.flightId;
    this.eventType = data.eventType;
    this.status = data.status;
    this.message = data.message;
    this.scannedBy = data.scannedBy;
    this.timestamp = data.timestamp || new Date();
    this.metadata = data.metadata;
  }

  static async find(query = {}) {
    let results = [...db.loadingEvents];
    if (query.flightId) {
      results = results.filter(e => e.flightId === query.flightId);
    }
    return results.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  }

  static async countDocuments(query) {
    let results = db.loadingEvents;
    if (query.flightId) {
      results = results.filter(e => e.flightId === query.flightId);
    }
    if (query.status) {
      results = results.filter(e => e.status === query.status);
    }
    return results.length;
  }

  async save() {
    const existing = db.loadingEvents.find(e => e._id === this._id);
    if (existing) {
      Object.assign(existing, this);
    } else {
      db.loadingEvents.push(this);
    }
    return this;
  }
}

module.exports = { Flight, Baggage, LoadingEvent, db };