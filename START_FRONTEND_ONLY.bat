@echo off
title DWARKESH CLOTHING ^& SHOES - Frontend Only (Online Backend)
color 0B
echo.
echo  Starting DWARKESH CLOTHING ^& SHOES Frontends ONLY (connected to https://dwarkesh-clothing-shoes.onrender.com)...
echo.
where node >nul 2>nul
if errorlevel 1 (
  echo  [ERROR] Node.js is not installed or not in PATH. Please install Node.js 20+.
  pause
  exit /b 1
)
cd /d "%~dp0"
set "GOMAXPROCS=1"
node "scripts\start-frontend-only.js" %*
pause
