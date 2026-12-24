@echo off
title Navodaya Tuition Classes - Teacher Shri Chander Prakash Sir
echo =================================================================
echo   Navodaya Tuition Classes - Shri Chander Prakash Sir
echo   Starting Live Sync Server on http://localhost:3000 ...
echo =================================================================

where node >nul 2>&1
if %errorlevel% == 0 (
    echo [OK] Starting Node.js Live Sync Server...
    start "" http://localhost:3000
    node server.js
    pause
    exit /b
)

python -c "print('ok')" >nul 2>&1
if %errorlevel% == 0 (
    echo [OK] Starting Python Live Sync Server...
    start "" http://localhost:3000
    python server.py
    pause
    exit /b
)

echo [INFO] Starting Native Windows PowerShell Live Sync Server...
powershell -ExecutionPolicy Bypass -File "%~dp0start_server.ps1"
pause
