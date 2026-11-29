@echo off
setlocal enabledelayedexpansion
title ware_chart startup

echo ============================================
echo   ware_chart - Hackathon App Startup
echo ============================================
echo.

if not exist ".env" (
    echo WARNING: .env was not found.
    echo Copy .env.example to .env and set API_TOKEN before saving records.
    echo Chart pages still open. Writes, seed, and reset stay blocked until then.
    echo.
)

echo [1/4] Checking Docker Desktop...
tasklist /fi "imagename eq Docker Desktop.exe" 2>nul | find /i "Docker Desktop.exe" >nul
if errorlevel 1 (
    echo    Starting Docker Desktop...
    start "" "C:\Program Files\Docker\Docker\Docker Desktop.exe"
    echo    Waiting 90 seconds for Docker to start...
    timeout /t 90 /nobreak >nul
) else (
    echo    Docker Desktop is running.
)

echo [2/4] Waiting for Docker engine...
set /a retry=0
:check_docker
docker --context desktop-linux info >nul 2>&1
if errorlevel 1 (
    set /a retry+=1
    if !retry! geq 12 (
        echo    ERROR: Cannot connect to Docker engine.
        echo    Please start Docker Desktop manually and run this script again.
        pause
        exit /b 1
    )
    echo    Waiting... (!retry!/12)
    timeout /t 10 /nobreak >nul
    goto check_docker
)
echo    Docker engine connected!

echo [3/4] Starting containers (first build may take a few minutes)...
docker --context desktop-linux compose up --build -d
if errorlevel 1 (
    echo    ERROR: Failed to start containers
    pause
    exit /b 1
)

echo.
echo [4/4] Container status:
timeout /t 3 /nobreak >nul
docker --context desktop-linux compose ps

echo.
echo ============================================
echo   READY!
echo   Frontend : http://localhost:3000
echo   API      : http://localhost:8000
echo   API Docs : http://localhost:8000/docs
echo ============================================
echo.
start http://localhost:3000
echo Press any key to exit this window.
pause >nul
