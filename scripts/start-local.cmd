@echo off
rem Start the local site if needed, then open it in the default browser.
cd /d "%~dp0.."
set URL=http://localhost:25175/
curl -s -o nul --max-time 3 %URL% && goto open
start "AWS cert prep - close this window to stop" /min cmd /c "npm run dev -- --port 25175 --strictPort || pause"
for /l %%i in (1,1,30) do (
  curl -s -o nul --max-time 2 %URL% && goto open
  ping -n 2 127.0.0.1 >nul
)
echo The site did not start. Check the other window for the error.
pause
exit /b 1
:open
if not defined NO_OPEN start "" %URL%
