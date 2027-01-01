@echo off
REM Setup Node.js in PATH for this session
set "PATH=%PATH%;C:\Program Files\nodejs"

REM Install npm dependencies
cd /d "%~dp0"
npm install

if %errorlevel% neq 0 (
    echo.
    echo Failed to install dependencies. Error code: %errorlevel%
) else (
    echo.
    echo Dependencies installed successfully!
)
