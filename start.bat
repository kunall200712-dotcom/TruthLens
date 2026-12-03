@echo off
setlocal
title TruthLens Launcher

set "ROOT_DIR=%~dp0"
set "BACKEND_DIR=%ROOT_DIR%backend"
set "FRONTEND_DIR=%ROOT_DIR%frontend"

echo ==================================================
echo   Starting TruthLens (Backend + Frontend)
echo ==================================================
echo.

where python >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python is not installed or not in PATH.
    pause
    exit /b 1
)

where npm >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js / npm is not installed or not in PATH.
    pause
    exit /b 1
)

if not exist "%BACKEND_DIR%\venv\Scripts\python.exe" (
    echo [Setup] Creating Python virtual environment...
    python -m venv "%BACKEND_DIR%\venv"
    if errorlevel 1 (
        echo [ERROR] Failed to create virtual environment.
        pause
        exit /b 1
    )
    echo [Setup] Installing backend dependencies...
    "%BACKEND_DIR%\venv\Scripts\pip.exe" install --no-compile -r "%BACKEND_DIR%\requirements.txt"
    if errorlevel 1 (
        echo [ERROR] Failed to install backend dependencies.
        pause
        exit /b 1
    )
)

if not exist "%FRONTEND_DIR%\node_modules" (
    echo [Setup] Installing frontend dependencies...
    pushd "%FRONTEND_DIR%"
    call npm install
    if errorlevel 1 (
        popd
        echo [ERROR] Failed to install frontend dependencies.
        pause
        exit /b 1
    )
    popd
)

if not exist "%BACKEND_DIR%\.env" (
    echo [Note] backend\.env not found. API keys are optional for local ML mode,
    echo        or copy backend\.env.example to backend\.env to configure AI keys.
    echo.
)

echo [1/2] Launching Backend API on http://127.0.0.1:8000 ...
start "TruthLens Backend" /D "%BACKEND_DIR%" cmd /k "call venv\Scripts\activate.bat && uvicorn main:app --reload --host 127.0.0.1 --port 8000"

echo [2/2] Launching Frontend Dev Server (Vite)...
start "TruthLens Frontend" /D "%FRONTEND_DIR%" cmd /k "npm run dev -- --open"

echo.
echo ==================================================
echo   TruthLens is starting!
echo   Frontend : http://localhost:5173 (auto-opens actual port)
echo   Backend  : http://127.0.0.1:8000
echo   API Docs : http://127.0.0.1:8000/docs
echo ==================================================
echo.
endlocal
