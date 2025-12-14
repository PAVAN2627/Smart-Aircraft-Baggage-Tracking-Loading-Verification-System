import React from 'react';
import { Link, useLocation } from 'react-router-dom';

const Navigation = () => {
  const location = useLocation();

  const isActive = (path) => {
    return location.pathname === path ? 'bg-blue-800 text-white' : 'text-blue-100 hover:bg-blue-700 hover:text-white';
  };

  return (
    <nav className="bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-800 shadow-xl border-b border-blue-500">
      <div className="container mx-auto px-6">
        <div className="flex items-center justify-between h-20">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-lg">
                <span className="text-2xl">✈️</span>
              </div>
              <div>
                <div className="text-2xl font-bold text-white">
                  Smart Baggage Tracker
                </div>
                <div className="text-sm text-blue-200">
                  Aircraft Loading Verification System
                </div>
              </div>
            </div>
          </div>
          
          <div className="flex space-x-2">
            <Link
              to="/"
              className={`px-6 py-3 rounded-lg text-sm font-semibold transition-all duration-200 flex items-center space-x-2 ${isActive('/')}`}
            >
              <span className="text-lg">📊</span>
              <span>Operations Dashboard</span>
            </Link>
            <Link
              to="/scanner"
              className={`px-6 py-3 rounded-lg text-sm font-semibold transition-all duration-200 flex items-center space-x-2 ${isActive('/scanner')}`}
            >
              <span className="text-lg">📱</span>
              <span>QR Scanner</span>
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navigation;