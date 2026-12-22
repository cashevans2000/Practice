@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js first: https://nodejs.org & pause & exit /b)
if not exist node_modules call npm install
start "" http://localhost:3000/tv
call npm start
pause
