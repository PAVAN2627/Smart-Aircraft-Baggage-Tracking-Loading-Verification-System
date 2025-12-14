import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import io from 'socket.io-client';

const Dashboard = () => {
  const [flights, setFlights] = useState([]);
  const [loading, setLoading] = useState(true);
  const [socket, setSocket] = useState(null);
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    fetchFlights();
    
    // Initialize socket connection
    const newSocket = io('http://localhost:5005');
    setSocket(newSocket);

    // Listen for real-time updates
    newSocket.on('baggage-loaded', (data) => {
      setAlerts(prev => [...prev, {
        id: Date.now(),
        type: 'success',
        message: `Bag loaded: ${data.passengerName} (${data.bagId})`,
        timestamp: new Date()
      }]);
      fetchFlights(); // Refresh flight data
    });

    newSocket.on('loading-error', (data) => {
      setAlerts(prev => [...prev, {
        id: Date.now(),
        type: 'error',
        message: data.message,
        timestamp: new Date()
      }]);
    });

    newSocket.on('loading-completed', (data) => {
      setAlerts(prev => [...prev, {
        id: Date.now(),
        type: 'success',
        message: `🎉 Loading completed for flight ${data.flightNumber}`,
        timestamp: new Date()
      }]);
      fetchFlights();
    });

    return () => newSocket.close();
  }, []);

  const fetchFlights = async () => {
    try {
      const response = await axios.get('/api/flights');
      setFlights(response.data);
    } catch (error) {
      console.error('Error fetching flights:', error);
    } finally {
      setLoading(false);
    }
  };

  const createSampleFlight = async () => {
    try {
      const sampleFlight = {
        flightNumber: `AA${Math.floor(Math.random() * 9000) + 1000}`,
        destination: ['New York', 'London', 'Tokyo', 'Paris', 'Dubai'][Math.floor(Math.random() * 5)],
        departureTime: new Date(Date.now() + Math.random() * 24 * 60 * 60 * 1000),
        aircraft: ['Boeing 737', 'Airbus A320', 'Boeing 777'][Math.floor(Math.random() * 3)],
        status: 'preparing'
      };

      await axios.post('/api/flights', sampleFlight);
      fetchFlights();
    } catch (error) {
      console.error('Error creating flight:', error);
    }
  };

  const generateBaggage = async (flightId) => {
    try {
      await axios.post('/api/baggage/bulk-generate', {
        flightId,
        count: 15
      });
      fetchFlights();
    } catch (error) {
      console.error('Error generating baggage:', error);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      preparing: 'bg-gradient-to-r from-yellow-400 to-orange-400 text-white shadow-md',
      loading: 'bg-gradient-to-r from-blue-500 to-indigo-500 text-white shadow-md',
      loaded: 'bg-gradient-to-r from-green-500 to-emerald-500 text-white shadow-md',
      departed: 'bg-gradient-to-r from-gray-400 to-gray-500 text-white shadow-md'
    };
    return colors[status] || 'bg-gradient-to-r from-gray-400 to-gray-500 text-white shadow-md';
  };

  const dismissAlert = (alertId) => {
    setAlerts(prev => prev.filter(alert => alert.id !== alertId));
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-100">
      <div className="container mx-auto px-6 py-8 space-y-8">
        {/* Header Section */}
        <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-200">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-4xl font-bold text-gray-900 mb-2">
                Flight Operations Center
              </h1>
              <p className="text-lg text-gray-600">
                Real-time baggage tracking and loading verification system
              </p>
            </div>
            <button
              onClick={createSampleFlight}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-8 py-4 rounded-xl hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 shadow-lg hover:shadow-xl flex items-center space-x-3 font-semibold"
            >
              <span className="text-xl">✈️</span>
              <span>Create New Flight</span>
            </button>
          </div>
        </div>

        {/* Real-time Alerts */}
        {alerts.length > 0 && (
          <div className="bg-white rounded-2xl shadow-xl p-6 border border-gray-200">
            <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
              <span className="text-2xl mr-3">🚨</span>
              Live Alerts
            </h2>
            <div className="space-y-3">
              {alerts.slice(-3).map((alert) => (
                <div
                  key={alert.id}
                  className={`p-4 rounded-xl flex justify-between items-center border-l-4 ${
                    alert.type === 'error' 
                      ? 'bg-red-50 text-red-800 border-red-400' 
                      : 'bg-green-50 text-green-800 border-green-400'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <span className="text-lg">
                      {alert.type === 'error' ? '⚠️' : '✅'}
                    </span>
                    <span className="font-medium">{alert.message}</span>
                  </div>
                  <button
                    onClick={() => dismissAlert(alert.id)}
                    className="text-sm opacity-70 hover:opacity-100 bg-white rounded-full w-6 h-6 flex items-center justify-center"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Flights Grid */}
        <div className="bg-white rounded-2xl shadow-xl p-6 border border-gray-200">
          <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
            <span className="text-3xl mr-3">✈️</span>
            Active Flights
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {flights.map((flight) => (
              <div key={flight._id} className="bg-gradient-to-br from-white to-gray-50 rounded-xl shadow-lg p-6 hover:shadow-xl transition-all duration-300 border border-gray-100 hover:border-blue-200">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-2xl font-bold text-gray-900 mb-1">
                      {flight.flightNumber}
                    </h3>
                    <p className="text-gray-600 flex items-center">
                      <span className="mr-2">🌍</span>
                      {flight.destination}
                    </p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide ${getStatusColor(flight.status)}`}>
                    {flight.status}
                  </span>
                </div>

                <div className="space-y-3 mb-6">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-600 flex items-center">
                      <span className="mr-2">🛩️</span>
                      Aircraft:
                    </span>
                    <span className="font-semibold text-gray-900">{flight.aircraft}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-600 flex items-center">
                      <span className="mr-2">🕒</span>
                      Departure:
                    </span>
                    <span className="font-semibold text-gray-900">
                      {new Date(flight.departureTime).toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Enhanced Progress Bar */}
                <div className="mb-6">
                  <div className="flex justify-between items-center text-sm mb-2">
                    <span className="font-semibold text-gray-700 flex items-center">
                      <span className="mr-2">📦</span>
                      Baggage Loading
                    </span>
                    <span className="font-bold text-blue-600">
                      {flight.loadedBags || 0}/{flight.totalBags || 0}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3 shadow-inner">
                    <div
                      className="bg-gradient-to-r from-blue-500 to-blue-600 h-3 rounded-full transition-all duration-500 shadow-sm"
                      style={{
                        width: flight.totalBags > 0 
                          ? `${((flight.loadedBags || 0) / flight.totalBags) * 100}%` 
                          : '0%'
                      }}
                    ></div>
                  </div>
                  <div className="text-xs text-gray-500 mt-1 text-center">
                    {flight.totalBags > 0 
                      ? `${Math.round(((flight.loadedBags || 0) / flight.totalBags) * 100)}% Complete`
                      : 'No baggage generated'
                    }
                  </div>
                </div>

                <div className="flex space-x-3">
                  <Link
                    to={`/flight/${flight._id}`}
                    className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-center py-3 px-4 rounded-lg hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 font-semibold shadow-md hover:shadow-lg"
                  >
                    View Details
                  </Link>
                  {flight.totalBags === 0 && (
                    <button
                      onClick={() => generateBaggage(flight._id)}
                      className="bg-gradient-to-r from-green-600 to-emerald-600 text-white py-3 px-4 rounded-lg hover:from-green-700 hover:to-emerald-700 transition-all duration-200 font-semibold shadow-md hover:shadow-lg"
                    >
                      Generate Bags
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {flights.length === 0 && (
          <div className="bg-white rounded-2xl shadow-xl p-12 text-center border border-gray-200">
            <div className="text-gray-300 text-8xl mb-6">✈️</div>
            <h3 className="text-2xl font-bold text-gray-900 mb-3">No Active Flights</h3>
            <p className="text-lg text-gray-600 mb-8">Create your first flight to start tracking baggage operations</p>
            <button
              onClick={createSampleFlight}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-8 py-4 rounded-xl hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 font-semibold shadow-lg hover:shadow-xl flex items-center space-x-3 mx-auto"
            >
              <span className="text-xl">🚀</span>
              <span>Create Your First Flight</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;