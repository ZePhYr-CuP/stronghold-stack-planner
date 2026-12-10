@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 22+ first. & pause & exit /b 1)
if not exist ".venv\Scripts\python.exe" (
  py -3.12 -m venv .venv || (echo Install 64-bit Python 3.12 first. & pause & exit /b 1)
)
".venv\Scripts\python.exe" -c "import flask" >nul 2>nul
if errorlevel 1 (
  if exist "vendor\wheels\flask-3.1.3-py3-none-any.whl" (
    ".venv\Scripts\python.exe" -m pip install --no-index --find-links vendor\wheels -r flask-server\requirements.txt || (pause & exit /b 1)
  ) else (
    ".venv\Scripts\python.exe" -m pip install -r flask-server\requirements.txt || (pause & exit /b 1)
  )
)
if not exist "frontend\dist\index.html" (
  echo Frontend build missing. Run npm --prefix frontend ci and npm --prefix frontend run build.
  pause
  exit /b 1
)
".venv\Scripts\python.exe" scripts\run-local.py
pause
