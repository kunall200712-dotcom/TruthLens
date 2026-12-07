@echo off
setlocal
title TruthLens Launcher

set "ROOT_DIR=%~dp0"
set "BACKEND_DIR=%ROOT_DIR%backend"
set "FRONTEND_DIR=%ROOT_DIR%frontend"
set "PORT=8000"
if not "%~1"=="" set "PORT=%~1"

:find_port
netstat -ano | findstr /R /C:":%PORT% .*LISTENING" >nul 2>&1
if not errorlevel 1 (
    set /a PORT+=1
    goto find_port
)

echo ==================================================
echo   Starting TruthLens (Unified Single-Port Server)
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

echo [1/2] Building Frontend bundle for single-port serving...
pushd "%FRONTEND_DIR%"
call npm run build
if errorlevel 1 (
    popd
    echo [ERROR] Frontend build failed.
    pause
    exit /b 1
)
popd

if not exist "%BACKEND_DIR%\.env" (
    echo [Note] backend\.env not found. API keys are optional for local ML mode,
    echo        or copy backend\.env.example to backend\.env to configure AI keys.
    echo.
)

echo [2/2] Launching Unified TruthLens Server on http://localhost:%PORT% ...
start "TruthLens Server (Port %PORT%)" /D "%BACKEND_DIR%" cmd /k "call venv\Scripts\activate.bat && uvicorn main:app --reload --host 127.0.0.1 --port %PORT%"

timeout /t 3 /nobreak >nul
start "" "http://localhost:%PORT%"

echo.
echo ==================================================
echo   TruthLens is running on ONE port (%PORT%)!
echo   App URL  : http://localhost:%PORT%
echo   API Base : http://localhost:%PORT%/api
echo   API Docs : http://localhost:%PORT%/docs
echo ==================================================
echo.
endlocal
