@echo off
cd /d "%~dp0"
if exist "dist\onedir\Electric Instruments Studio\Electric Instruments Studio.exe" (
  start "" "dist\onedir\Electric Instruments Studio\Electric Instruments Studio.exe"
) else (
  pythonw electric_instruments_studio_app.py
)
