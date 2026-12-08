@echo off
cd /d "%~dp0"
echo Starting local OT Monitor Dashboard at http://127.0.0.1:5173
start "" http://127.0.0.1:5173
node server.js
pause
