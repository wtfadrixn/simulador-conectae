@echo off
cd /d "%~dp0"
where py >nul 2>nul
if not errorlevel 1 (
  py -3 servidor.py
  if errorlevel 1 pause
  exit /b
)
where python >nul 2>nul
if errorlevel 1 (
  echo Instale o Python 3 para abrir o simulador: https://www.python.org/downloads/
  pause
  exit /b 1
)
python servidor.py
if errorlevel 1 pause
