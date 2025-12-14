@echo off
echo Starting Baggage Tracking System...
echo.

echo Installing backend dependencies...
cd backend
call npm install
echo.

echo Starting backend server...
start "Backend Server" cmd /k "npm run dev"
echo Backend server starting on http://localhost:5000
echo.

echo Installing frontend dependencies...
cd ../frontend
call npm install
echo.

echo Starting frontend application...
start "Frontend App" cmd /k "npm start"
echo Frontend app starting on http://localhost:3000
echo.

echo Both servers are starting...
echo Backend: http://localhost:5000
echo Frontend: http://localhost:3000
echo.
pause