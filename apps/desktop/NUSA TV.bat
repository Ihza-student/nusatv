@echo off
rem NUSA TV Desktop - klik dua kali untuk membuka aplikasi.
cd /d "%~dp0"
where pythonw >nul 2>nul
if %errorlevel%==0 (
  start "" pythonw "%~dp0nusatv_desktop.py"
) else (
  start "" python "%~dp0nusatv_desktop.py"
)
