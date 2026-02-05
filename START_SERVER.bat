
@echo off
title LocoInspect Pro Local Backend
cd /d "%~dp0"
echo Starting Local Backend Server...
node local-server.js
if %errorlevel% neq 0 (
    echo.
    echo ERROR: Server failed to start. 
    echo Make sure Node.js is installed and you ran 'npm install express body-parser cors fs-extra'
    pause
)
