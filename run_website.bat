@echo off
title Navodaya Vidyalaya Student Portal - Local Server
echo =================================================================
echo       JAWAHAR NAVODAYA VIDYALAYA STUDENT & ALUMNI PORTAL
echo            Starting Server on: http://localhost:8080
echo =================================================================
echo.

cd /d "%~dp0"

echo [1/2] Opening browser at http://localhost:8080 ...
start "" "http://localhost:8080"

echo [2/2] Starting Native Windows Web Server on port 8080...
powershell -ExecutionPolicy Bypass -File "start_server.ps1"

pause
