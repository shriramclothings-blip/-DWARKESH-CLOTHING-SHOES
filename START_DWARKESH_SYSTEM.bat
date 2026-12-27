@echo off
title DWARKESH CLOTHING ^& SHOES - Local System
color 0B
echo.
echo  Starting DWARKESH CLOTHING ^& SHOES (Low-RAM Mode: Backend + Website + Admin + All Portals + POS)...
echo.
where node >nul 2>nul
if errorlevel 1 (
  echo  [ERROR] Node.js is not installed or not in PATH. Please install Node.js 20+.
  pause
  exit /b 1
)
cd /d "%~dp0"
set "GOMAXPROCS=1"
node "scripts\start-local-system.js" %*
pause
