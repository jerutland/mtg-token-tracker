@echo off
chcp 1251 >nul
title MTG Token Tracker - Dev Server Running

REM Add Node.js to PATH for this session
set "PATH=%PATH%;C:\Program Files\nodejs"

cd /d "%~dp0"

REM Set paths for npm and vite
set "npmCmd=C:\Program Files\nodejs\npm.cmd"
for /f "delims=" %%i in ('where vite') do set "VitePath=%%i" 2>nul || set "VitePath=%CD%\node_modules\.bin\vite.cmd"

REM Check if node_modules exists
if not exist "node_modules" (
    echo Installing dependencies...
    call "%NodeExe%" "%npmCmd%" install --loglevel=warn
) else (
    echo Dependencies already installed.
)

REM Start vite dev server
echo Starting development server...
call "%NodeExe%" node "%CD%\node_modules\vite\bin\vite.js" --host 0.0.0.0
