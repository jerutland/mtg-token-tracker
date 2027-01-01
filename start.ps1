# MTG Token Tracker - Start Development Server (PowerShell)
# This script runs continuously and won't close automatically

Write-Host "============================================" -ForegroundColor Cyan
Write-Host "MTG Token Tracker - Development Server" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""

$projectDir = $PSScriptRoot
Set-Location $projectDir

# Check if dependencies are installed
if (-not (Test-Path "node_modules")) {
    Write-Host "Installing dependencies..." -ForegroundColor Yellow
    Write-Host "This may take 1-2 minutes..." -ForegroundColor Yellow
    Write-Host ""
    
    # Install with Node.js from the system location
    $nodeExe = "C:\Program Files\nodejs\node.exe"
    $npmPath = Join-Path $projectDir "node_modules\.bin\npm.cmd"
    $env:PATH = "C:\Program Files\nodejs;" + $env:PATH
    
    # Run npm install
    & $nodeExe $npmPath install --loglevel=warning
    
    if ($LASTEXITCODE -ne 0) {
        Write-Host ""
        Write-Host "ERROR: Failed to install dependencies!" -ForegroundColor Red
        Write-Host ""
        Write-Host "Please verify Node.js is installed at: C:\Program Files\nodejs" -ForegroundColor Yellow
        Write-Host "You can check by opening Command Prompt and typing: node --version" -ForegroundColor Gray
        Write-Host ""
        Start-Sleep -Seconds 5
        exit
    }
    
    Write-Host ""
    Write-Host "Dependencies installed successfully!" -ForegroundColor Green
} else {
    Write-Host "Dependencies already installed." -ForegroundColor Green
    Write-Host ""
}

Write-Host "============================================" -ForegroundColor Cyan
Write-Host "Starting development server..." -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Opening http://localhost:5173 in your browser..." -ForegroundColor Yellow
Write-Host "If you're on the same network, other devices can access at:" -ForegroundColor Yellow
Write-Host ([System.Net.Dns]::GetHostName()) + ":5173" -ForegroundColor Yellow
Write-Host ""
Write-Host "Press Ctrl+C to stop the server" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""

# Update PATH and start Vite
$nodeExe = "C:\Program Files\nodejs\node.exe"
$vitePath = Join-Path $projectDir "node_modules\.bin\vite.cmd"
$env:PATH = "C:\Program Files\nodejs;" + $env:PATH

Write-Host "Starting Vite dev server..." -ForegroundColor Green
& $nodeExe $vitePath --host 0.0.0.0
