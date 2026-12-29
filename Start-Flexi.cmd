@echo off
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
 echo Install Node.js LTS and reopen this launcher.
 pause
 exit /b 1
)
if not exist ".env" echo Demo mode. Copy your V6 .env next to server.js to enable provider searches.
node server.js
pause
