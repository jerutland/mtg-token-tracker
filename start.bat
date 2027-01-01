@echo off
chcp 1251 >nul
echo ================================================
echo MTG Token Tracker - Development Server
echo ================================================
echo.

cd /d "%~dp0"

REM Install dependencies if node_modules doesn't exist
if not exist "node_modules" (
    echo Installing dependencies...
    echo This may take 1-2 minutes...
    echo.
    
    REM Use full path to npm.cmd and Node.js
    set PATH=%PATH%;C:\Program Files\nodejs
    "%NodeExe%" "%~dp0node_modules\.bin\npm.cmd" install --loglevel=warning
    
    if %errorlevel% neq 0 (
        echo.
        echo ERROR: Failed to install dependencies!
        echo.
        echo Please verify Node.js is at: C:\Program Files\nodejs
        pause
        exit /b 1
    )
    
    echo.
    echo Dependencies installed successfully!
) else (
    echo Dependencies already installed.
    echo.
)

echo ================================================
echo Starting development server...
echo ================================================
echo.
echo Opening http://localhost:5173 in your browser...
echo If you're on the same network, other devices can access at:
echo http://%HOSTNAME%:5173
echo.
echo Press Ctrl+C to stop the server
echo ================================================
echo.

REM Start Vite dev server with full paths
set PATH=%PATH%;C:\Program Files\nodejs
"%NodeExe%" "%~dp0node_modules\.bin\vite.cmd" --host 0.0.0.0
