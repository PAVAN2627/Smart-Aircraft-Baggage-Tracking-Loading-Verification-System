import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import io from 'socket.io-client';
import QRCode from 'react-qr-code';

const FlightDetails = () => {
  const { id } = useParams();
  const [flight, setFlight] = useState(null);
  const [baggage, setBaggage] = useState([]);
  const [events, setEvents] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [socket, setSocket] = useState(null);
  const [selectedBag, setSelectedBag] = useState(null);

  useEffect(() => {
    fetchFlightDetails();
    fetchEvents();
    fetchStats();

    // Initialize socket connection
    const newSocket = io('http://localhost:5005');
    setSocket(newSocket);

    // Join flight room for real-time updates
    newSocket.emit('join-flight', id);

    // Listen for real-time updates
    newSocket.on('baggage-scanned', (data) => {
      fetchFlightDetails();
      fetchEvents();
    });

    newSocket.on('baggage-loaded', (data) => {
      fetchFlightDetails();
      fetchEvents();
      fetchStats();
    });

    newSocket.on('loading-completed', (data) => {
      fetchFlightDetails();
    });

    newSocket.on('loading-error', (data) => {
      fetchEvents();
    });

    return () => newSocket.close();
  }, [id]);

  const fetchFlightDetails = async () => {
    try {
      const response = await axios.get(`/api/flights/${id}`);
      setFlight(response.data);
      setBaggage(response.data.baggage || []);
    } catch (error) {
      console.error('Error fetching flight details:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchEvents = async () => {
    try {
      const response = await axios.get(`/api/loading/events/${id}`);
      setEvents(response.data);
    } catch (error) {
      console.error('Error fetching events:', error);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await axios.get(`/api/loading/stats/${id}`);
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      'checked-in': 'bg-gray-100 text-gray-800',
      'in-transit': 'bg-yellow-100 text-yellow-800',
      'at-gate': 'bg-blue-100 text-blue-800',
      'loaded': 'bg-green-100 text-green-800',
      'verified': 'bg-green-100 text-green-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const getEventColor = (status) => {
    const colors = {
      success: 'bg-green-100 text-green-800',
      error: 'bg-red-100 text-red-800',
      warning: 'bg-yellow-100 text-yellow-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!flight) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold text-gray-900">Flight not found</h2>
        <Link to="/" className="text-blue-600 hover:underline mt-4 inline-block">
          ← Back to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-100">
      <div className="container mx-auto px-6 py-8 space-y-8">
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <Link to="/" className="text-blue-600 hover:text-blue-800 mb-4 inline-flex items-center space-x-2 font-semibold transition-colors">
                <span>←</span>
                <span>Back to Dashboard</span>
              </Link>
              <h1 className="text-4xl font-bold text-gray-900 mb-2">
                Flight {flight.flightNumber}
              </h1>
              <p className="text-xl text-gray-600 flex items-center">
                <span className="mr-2">🌍</span>
                {flight.destination}
              </p>
            </div>
            <div className="text-right bg-gradient-to-br from-blue-50 to-indigo-50 p-6 rounded-xl border border-blue-200">
              <div className="text-4xl font-bold text-blue-600 mb-1">
                {flight.loadedBags || 0}/{flight.totalBags || 0}
              </div>
              <div className="text-lg text-gray-700 font-semibold">Bags Loaded</div>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white p-8 rounded-2xl shadow-xl border border-gray-200 hover:shadow-2xl transition-shadow">
            <div className="flex items-center justify-between mb-3">
              <div className="text-4xl font-bold text-blue-600">{stats.totalBags || 0}</div>
              <div className="text-3xl">📦</div>
            </div>
            <div className="text-lg font-semibold text-gray-700">Total Bags</div>
          </div>
          <div className="bg-white p-8 rounded-2xl shadow-xl border border-gray-200 hover:shadow-2xl transition-shadow">
            <div className="flex items-center justify-between mb-3">
              <div className="text-4xl font-bold text-green-600">{stats.loadedBags || 0}</div>
              <div className="text-3xl">✅</div>
            </div>
            <div className="text-lg font-semibold text-gray-700">Loaded</div>
          </div>
          <div className="bg-white p-8 rounded-2xl shadow-xl border border-gray-200 hover:shadow-2xl transition-shadow">
            <div className="flex items-center justify-between mb-3">
              <div className="text-4xl font-bold text-red-600">{stats.errors || 0}</div>
              <div className="text-3xl">⚠️</div>
            </div>
            <div className="text-lg font-semibold text-gray-700">Errors</div>
          </div>
          <div className="bg-white p-8 rounded-2xl shadow-xl border border-gray-200 hover:shadow-2xl transition-shadow">
            <div className="flex items-center justify-between mb-3">
              <div className="text-4xl font-bold text-purple-600">{stats.completionRate || 0}%</div>
              <div className="text-3xl">📊</div>
            </div>
            <div className="text-lg font-semibold text-gray-700">Complete</div>
          </div>
        </div>

      {/* Progress Bar */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-lg font-semibold mb-4">Loading Progress</h3>
        <div className="w-full bg-gray-200 rounded-full h-4">
          <div
            className="bg-blue-600 h-4 rounded-full transition-all duration-300"
            style={{
              width: flight.totalBags > 0 
                ? `${((flight.loadedBags || 0) / flight.totalBags) * 100}%` 
                : '0%'
            }}
          ></div>
        </div>
        <div className="flex justify-between text-sm text-gray-600 mt-2">
          <span>0 bags</span>
          <span>{flight.totalBags || 0} bags</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Baggage List */}
        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b">
            <h3 className="text-lg font-semibold">Baggage Manifest</h3>
          </div>
          <div className="max-h-96 overflow-y-auto">
            {baggage.map((bag) => (
              <div
                key={bag.bagId}
                className="p-4 border-b hover:bg-gray-50 cursor-pointer"
                onClick={() => setSelectedBag(bag)}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <div className="font-medium">{bag.bagId}</div>
                    <div className="text-sm text-gray-600">{bag.passengerName}</div>
                    <div className="text-sm text-gray-500">{bag.weight} kg</div>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(bag.status)}`}>
                    {bag.status.replace('-', ' ').toUpperCase()}
                  </span>
                </div>
                {bag.loadedAt && (
                  <div className="text-xs text-gray-500 mt-1">
                    Loaded: {new Date(bag.loadedAt).toLocaleString()}
                    {bag.loadedBy && ` by ${bag.loadedBy}`}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Recent Events */}
        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b">
            <h3 className="text-lg font-semibold">Recent Events</h3>
          </div>
          <div className="max-h-96 overflow-y-auto">
            {events.map((event) => (
              <div key={event._id} className="p-4 border-b">
                <div className="flex justify-between items-start">
                  <div>
                    <div className="font-medium">{event.bagId}</div>
                    <div className="text-sm text-gray-600">{event.message}</div>
                    <div className="text-xs text-gray-500">
                      {new Date(event.timestamp).toLocaleString()} • {event.scannedBy}
                    </div>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getEventColor(event.status)}`}>
                    {event.eventType.toUpperCase()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

        {/* QR Code Modal */}
        {selectedBag && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white p-6 rounded-lg max-w-md w-full mx-4">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold">Baggage QR Code</h3>
                <button
                  onClick={() => setSelectedBag(null)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  ✕
                </button>
              </div>
              
              <div className="text-center space-y-4">
                <div className="bg-white p-4 rounded-lg border">
                  {selectedBag.qrCode && selectedBag.qrCode.length < 1000 ? (
                    <QRCode value={selectedBag.qrCode} size={200} />
                  ) : (
                    <div className="w-48 h-48 bg-gray-100 flex items-center justify-center text-gray-500">
                      <div className="text-center">
                        <div className="text-4xl mb-2">📱</div>
                        <div className="text-sm">QR Code</div>
                        <div className="text-xs mt-1">{selectedBag.bagId}</div>
                      </div>
                    </div>
                  )}
                </div>
                
                <div className="text-left space-y-2">
                  <div><strong>Bag ID:</strong> {selectedBag.bagId}</div>
                  <div><strong>Passenger:</strong> {selectedBag.passengerName}</div>
                  <div><strong>Weight:</strong> {selectedBag.weight} kg</div>
                  <div><strong>Status:</strong> 
                    <span className={`ml-2 px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(selectedBag.status)}`}>
                      {selectedBag.status.replace('-', ' ').toUpperCase()}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default FlightDetails;