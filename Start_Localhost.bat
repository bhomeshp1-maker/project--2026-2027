@echo off
title Navodaya Localhost Server (http://localhost:8080)
echo =================================================================
echo       JAWAHAR NAVODAYA VIDYALAYA STUDENT & ALUMNI PORTAL
echo            Starting Server on: http://localhost:8080
echo =================================================================
echo.

cd /d "%~dp0"

echo [1/2] Opening browser at http://localhost:8080 ...
start "" "http://localhost:8080"

echo [2/2] Starting Local Server...
powershell -ExecutionPolicy Bypass -File "start_server.ps1"

pause
