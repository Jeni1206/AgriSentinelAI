@echo off
setlocal
title AgriSentinel AI - Launcher

set "APP_DIR=%~dp0"
set "BACKEND_DIR=%APP_DIR%backend"
set "FRONTEND_DIR=%APP_DIR%frontend"

echo Starting AgriSentinel AI Backend (FastAPI on port 8000)...
start "AgriSentinel Backend" /D "%BACKEND_DIR%" cmd /k python run.py

timeout /t 3 /nobreak >nul

echo Starting AgriSentinel AI Frontend (Vite on port 5173)...
start "AgriSentinel Frontend" /D "%FRONTEND_DIR%" cmd /k npm.cmd run dev

timeout /t 4 /nobreak >nul

echo Opening browser at http://localhost:5173 ...
start "" "http://localhost:5173"

echo.
echo Both servers started!
echo   Frontend: http://localhost:5173
echo   Backend:  http://localhost:8000/docs
echo.
echo Keep the Backend and Frontend terminal windows open while using the app.
pause
