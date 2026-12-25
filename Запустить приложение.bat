@echo off
cd /d "%~dp0"
if not exist node_modules\.bin\vite.cmd (
 call npm.cmd ci
 if errorlevel 1 goto failed
)
node -e "fetch('http://127.0.0.1:5173/api/faq',{signal:AbortSignal.timeout(2000)}).then(r=>r.json()).then(data=>process.exit(Array.isArray(data)?0:1)).catch(()=>process.exit(1))"
if not errorlevel 1 (
 start "" "http://127.0.0.1:5173/"
 exit /b
)
call npm.cmd run dev -- --open
if not errorlevel 1 exit /b
:failed
pause
