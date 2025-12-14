import React, { useState, useEffect } from 'react';
import axios from 'axios';

const Scanner = () => {
  const [flights, setFlights] = useState([]);
  const [selectedFlight, setSelectedFlight] = useState('');
  const [qrInput, setQrInput] = useState('');
  const [scannerName, setScannerName] = useState('Ground Staff');
  const [scanResult, setScanResult] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchFlights();
  }, []);

  const fetchFlights = async () => {
    try {
      const response = await axios.get('/api/flights');
      setFlights(response.data.filter(f => f.status !== 'departed'));
    } catch (error) {
      console.error('Error fetching flights:', error);
    }
  };

  const simulateQRScan = (bagId) => {
    const selectedFlightData = flights.find(f => f._id === selectedFlight);
    if (!selectedFlightData) return;

    const qrData = `${bagId}|${selectedFlight}|${selectedFlightData.flightNumber}`;
    
    setQrInput(qrData);
  };

  const handleScan = async () => {
    if (!qrInput.trim() || !selectedFlight) {
      alert('Please select a flight and enter QR data');
      return;
    }

    setLoading(true);
    setScanResult(null);

    try {
      // Auto-complete QR data if user just entered bag ID
      let qrData = qrInput.trim();
      
      // If input looks like just a bag ID (starts with BAG- and no pipes), auto-complete it
      if (qrData.startsWith('BAG-') && !qrData.includes('|')) {
        const selectedFlightData = flights.find(f => f._id === selectedFlight);
        if (selectedFlightData) {
          qrData = `${qrData}|${selectedFlight}|${selectedFlightData.flightNumber}`;
          setQrInput(qrData); // Update the input to show complete format
          console.log('Auto-completed QR data:', qrData);
        } else {
          alert('Please select a flight first');
          return;
        }
      }
      
      console.log('Sending QR data:', qrData);

      // First scan to verify
      const scanResponse = await axios.post('/api/loading/scan', {
        qrData: qrData,
        scannedBy: scannerName,
        expectedFlightId: selectedFlight
      });

      if (scanResponse.data.success && scanResponse.data.canLoad) {
        // If scan successful, proceed to load
        const loadResponse = await axios.post('/api/loading/load', {
          bagId: scanResponse.data.baggage.bagId,
          loadedBy: scannerName
        });

        setScanResult({
          success: true,
          message: loadResponse.data.message,
          baggage: loadResponse.data.baggage,
          loadingComplete: loadResponse.data.loadingComplete
        });
      } else {
        setScanResult(scanResponse.data);
      }
    } catch (error) {
      setScanResult({
        success: false,
        error: error.response?.data?.error || 'Scan failed',
        ...error.response?.data
      });
    } finally {
      setLoading(false);
    }
  };

  const clearResult = () => {
    setScanResult(null);
    setQrInput('');
  };

  // Generate sample bag IDs that match the current flight's baggage
  const getSampleBagIds = () => {
    if (!selectedFlight) return [];
    
    // Generate some realistic bag IDs for testing
    const timestamp = Date.now();
    return [
      `BAG-${timestamp}-abc123`,
      `BAG-${timestamp + 1}-def456`,
      `BAG-${timestamp + 2}-ghi789`,
      `BAG-${timestamp + 3}-jkl012`,
      `BAG-${timestamp + 4}-mno345`
    ];
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-100">
      <div className="container mx-auto px-6 py-8">
        <div className="max-w-4xl mx-auto space-y-8">
          {/* Header */}
          <div className="bg-white rounded-2xl shadow-xl p-8 text-center border border-gray-200">
            <div className="w-20 h-20 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
              <span className="text-3xl text-white">📱</span>
            </div>
            <h1 className="text-4xl font-bold text-gray-900 mb-3">
              QR Code Scanner
            </h1>
            <p className="text-lg text-gray-600">
              Scan baggage QR codes to verify and load onto aircraft
            </p>
          </div>

          {/* Scanner Interface */}
          <div className="bg-white rounded-2xl shadow-xl p-8 space-y-6 border border-gray-200">
            {/* Flight Selection */}
            <div>
              <label className="block text-lg font-semibold text-gray-800 mb-3 flex items-center">
                <span className="text-xl mr-2">✈️</span>
                Select Flight
              </label>
              <select
                value={selectedFlight}
                onChange={(e) => setSelectedFlight(e.target.value)}
                className="w-full p-4 border-2 border-gray-300 rounded-xl focus:ring-4 focus:ring-blue-500 focus:border-blue-500 text-lg font-medium bg-gray-50 hover:bg-white transition-colors"
              >
                <option value="">Choose a flight...</option>
                {flights.map((flight) => (
                  <option key={flight._id} value={flight._id}>
                    {flight.flightNumber} → {flight.destination} 
                    ({flight.loadedBags || 0}/{flight.totalBags || 0} bags)
                  </option>
                ))}
              </select>
            </div>

            {/* Scanner Name */}
            <div>
              <label className="block text-lg font-semibold text-gray-800 mb-3 flex items-center">
                <span className="text-xl mr-2">👤</span>
                Operator Name
              </label>
              <input
                type="text"
                value={scannerName}
                onChange={(e) => setScannerName(e.target.value)}
                className="w-full p-4 border-2 border-gray-300 rounded-xl focus:ring-4 focus:ring-blue-500 focus:border-blue-500 text-lg bg-gray-50 hover:bg-white transition-colors"
                placeholder="Enter your name"
              />
            </div>

        {/* QR Input */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            QR Code Data
          </label>
          <textarea
            value={qrInput}
            onChange={(e) => setQrInput(e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            rows="4"
            placeholder="Format: BAG-ID|FLIGHT-ID|FLIGHT-NUMBER&#10;Example: BAG-1765725170297-j5vqxtd49|507f1f77bcf86cd799439011|AA1234&#10;&#10;Or just enter BAG-ID and we'll auto-complete it"
          />
          {selectedFlight && (
            <div className="mt-2 p-2 bg-gray-50 rounded text-sm">
              <div><strong>Selected Flight:</strong> {flights.find(f => f._id === selectedFlight)?.flightNumber}</div>
              <div><strong>Flight ID:</strong> {selectedFlight}</div>
              <div><strong>Destination:</strong> {flights.find(f => f._id === selectedFlight)?.destination}</div>
            </div>
          )}
        </div>

        {/* QR Format Helper */}
        {selectedFlight && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h4 className="font-medium text-blue-800 mb-2">💡 QR Code Format</h4>
            <div className="text-sm text-blue-700 space-y-1">
              <div><strong>Full Format:</strong> BAG-ID|FLIGHT-ID|FLIGHT-NUMBER</div>
              <div><strong>Your Flight:</strong> {flights.find(f => f._id === selectedFlight)?.flightNumber}</div>
              <div><strong>Example:</strong> BAG-1765725170297-j5vqxtd49|{selectedFlight}|{flights.find(f => f._id === selectedFlight)?.flightNumber}</div>
              <div className="text-xs mt-2">💡 <em>Tip: You can just enter the BAG-ID and we'll auto-complete it!</em></div>
              <div className="flex gap-2 mt-2">
                <button
                  onClick={() => setQrInput('BAG-1765725633545-4cmmm642i')}
                  className="px-3 py-1 bg-blue-100 text-blue-700 rounded text-xs hover:bg-blue-200"
                >
                  📋 Use Your Bag ID
                </button>
                <button
                  onClick={() => {
                    const selectedFlightData = flights.find(f => f._id === selectedFlight);
                    if (selectedFlightData) {
                      setQrInput(`BAG-1765725633545-4cmmm642i|${selectedFlight}|${selectedFlightData.flightNumber}`);
                    }
                  }}
                  className="px-3 py-1 bg-green-100 text-green-700 rounded text-xs hover:bg-green-200"
                >
                  ✅ Use Complete Format
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Quick Test Buttons */}
        {selectedFlight && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Quick Test (Simulate QR Scan)
            </label>
            <div className="flex flex-wrap gap-2">
              {getSampleBagIds().map((bagId) => (
                <button
                  key={bagId}
                  onClick={() => simulateQRScan(bagId)}
                  className="px-3 py-1 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 text-sm"
                >
                  {bagId.split('-')[2]}
                </button>
              ))}
            </div>
          </div>
        )}

            {/* Scan Button */}
            <button
              onClick={handleScan}
              disabled={loading || !selectedFlight || !qrInput.trim()}
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-4 px-6 rounded-xl hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 font-bold text-lg shadow-lg hover:shadow-xl"
            >
              {loading ? (
                <div className="flex items-center justify-center">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white mr-3"></div>
                  <span>Scanning & Verifying...</span>
                </div>
              ) : (
                <div className="flex items-center justify-center space-x-3">
                  <span className="text-xl">🔍</span>
                  <span>Scan & Load Baggage</span>
                </div>
              )}
            </button>
      </div>

          {/* Scan Result */}
          {scanResult && (
            <div className={`rounded-2xl p-8 shadow-xl border-2 ${
              scanResult.success 
                ? 'bg-gradient-to-br from-green-50 to-emerald-50 border-green-300' 
                : 'bg-gradient-to-br from-red-50 to-pink-50 border-red-300'
            }`}>
              <div className="flex justify-between items-start mb-6">
                <h3 className={`text-2xl font-bold flex items-center space-x-3 ${
                  scanResult.success ? 'text-green-800' : 'text-red-800'
                }`}>
                  <span className="text-3xl">
                    {scanResult.success ? '✅' : '❌'}
                  </span>
                  <span>
                    {scanResult.success ? 'Scan Successful' : 'Scan Failed'}
                  </span>
                </h3>
                <button
                  onClick={clearResult}
                  className="text-gray-500 hover:text-gray-700 bg-white rounded-full w-8 h-8 flex items-center justify-center shadow-md hover:shadow-lg transition-all"
                >
                  ✕
                </button>
              </div>

          <div className="space-y-2">
            <p className={scanResult.success ? 'text-green-700' : 'text-red-700'}>
              {scanResult.message || scanResult.error}
            </p>

            {scanResult.suggestion && (
              <div className="mt-2 p-3 bg-yellow-50 border border-yellow-200 rounded">
                <p className="text-yellow-800 text-sm">
                  💡 <strong>Suggestion:</strong> {scanResult.suggestion}
                </p>
              </div>
            )}

            {scanResult.baggage && (
              <div className="mt-4 p-4 bg-white rounded-lg border">
                <h4 className="font-medium mb-2">Baggage Details:</h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div><strong>Bag ID:</strong> {scanResult.baggage.bagId}</div>
                  <div><strong>Passenger:</strong> {scanResult.baggage.passengerName}</div>
                  <div><strong>Weight:</strong> {scanResult.baggage.weight} kg</div>
                  <div><strong>Status:</strong> {scanResult.baggage.status}</div>
                </div>
              </div>
            )}

            {scanResult.loadingComplete && (
              <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-yellow-800 font-medium">
                  🎉 All baggage loaded! Flight ready for departure.
                </p>
              </div>
            )}

            {scanResult.wrongFlight && (
              <div className="mt-4 p-4 bg-orange-50 border border-orange-200 rounded-lg">
                <p className="text-orange-800">
                  ⚠️ This bag belongs to a different flight. Please verify the correct flight.
                </p>
                {scanResult.debug && (
                  <div className="mt-2 text-xs text-orange-700 bg-orange-100 p-2 rounded">
                    <div><strong>Debug Info:</strong></div>
                    <div>Bag Flight: {scanResult.debug.bagFlightNumber} (ID: {scanResult.debug.bagFlightId})</div>
                    <div>Selected Flight: {scanResult.debug.expectedFlightNumber} (ID: {scanResult.debug.expectedFlightId})</div>
                  </div>
                )}
              </div>
            )}

            {scanResult.duplicate && (
              <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-yellow-800">
                  ⚠️ This bag has already been loaded. Check for duplicates.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

          {/* Instructions */}
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-2xl p-8 shadow-lg">
            <h3 className="text-2xl font-bold text-blue-800 mb-4 flex items-center">
              <span className="text-3xl mr-3">📋</span>
              Operating Instructions
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-3">
                <div className="flex items-start space-x-3">
                  <span className="bg-blue-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold">1</span>
                  <span className="text-blue-700 font-medium">Select the flight you're loading baggage for</span>
                </div>
                <div className="flex items-start space-x-3">
                  <span className="bg-blue-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold">2</span>
                  <span className="text-blue-700 font-medium">Enter your name as the scanner operator</span>
                </div>
                <div className="flex items-start space-x-3">
                  <span className="bg-blue-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold">3</span>
                  <span className="text-blue-700 font-medium">Scan the QR code on the baggage tag</span>
                </div>
              </div>
              <div className="space-y-3">
                <div className="flex items-start space-x-3">
                  <span className="bg-blue-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold">4</span>
                  <span className="text-blue-700 font-medium">System verifies bag belongs to correct flight</span>
                </div>
                <div className="flex items-start space-x-3">
                  <span className="bg-blue-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold">5</span>
                  <span className="text-blue-700 font-medium">Bag is marked as loaded automatically</span>
                </div>
                <div className="flex items-start space-x-3">
                  <span className="bg-blue-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold">6</span>
                  <span className="text-blue-700 font-medium">Monitor dashboard for real-time progress</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Scanner;