@echo off
title Stop DWARKESH CLOTHING ^& SHOES Local Services
echo Stopping local services on ports 5000, 5173, 5174, 5175, 5176, 5177, 5178, 5180...
powershell -NoProfile -Command "$ports = @(5000,5173,5174,5175,5176,5177,5178,5180); foreach ($p in $ports) { Get-NetTCPConnection -LocalPort $p -State Listen -ErrorAction SilentlyContinue | ForEach-Object { Write-Host ('Stopping PID ' + $_.OwningProcess + ' on port ' + $p); Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue } }"
echo Done. All local Dwarkesh services stopped.
pause
