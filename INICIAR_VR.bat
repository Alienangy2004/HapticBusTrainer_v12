@echo off
chcp 65001 >nul
title DIAGNOS - servidor para el modo VR
cd /d "%~dp0"
echo.
echo  Iniciando DIAGNOS (deja esta ventana ABIERTA mientras usas la app y el visor)...
echo.
where py >nul 2>nul && (set PY=py) || (set PY=python)
%PY% --version >nul 2>nul
if errorlevel 1 (
  echo  No se encontro Python en esta computadora.
  echo  Instalalo desde https://www.python.org/downloads/  ^(marca "Add python.exe to PATH"^)
  echo  y vuelve a dar doble clic en este archivo.
  pause
  exit /b
)
start "" "http://localhost:8000"
%PY% servidor_vr.py
pause
