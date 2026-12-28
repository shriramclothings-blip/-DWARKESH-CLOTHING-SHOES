@echo off
title DWARKESH SHOES STORE - Footwear Studio (http://localhost:5180)
color 0B
cd /d "%~dp0"
echo.
echo  ================================================================
echo   DWARKESH CLOTHING ^& SHOES - Dedicated Footwear Studio
echo   Backend: https://dwarkesh-clothing-shoes.onrender.com/api
echo   Local URL: http://localhost:5180
echo  ================================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo  [ERROR] Node.js is not installed or not in PATH. Please install Node.js 20+.
  pause
  exit /b 1
)

if not exist "node_modules\vite\bin\vite.js" (
  echo  [SETUP] Installing dependencies for the first time...
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo  [ERROR] Failed to install dependencies.
    pause
    exit /b 1
  )
)

set "GOMAXPROCS=1"
set "NODE_OPTIONS=--max-old-space-size=768"
echo  [START] Launching Footwear Studio on http://localhost:5180 ...
echo  [TIP]   Press Ctrl+C to stop the server.
echo.
node "node_modules\vite\bin\vite.js" --port 5180 --host --open
pause
