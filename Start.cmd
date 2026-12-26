@echo off
cd /d "%~dp0"
if exist "D:\Tools\blender-4.5.17-windows-x64\4.5\python\bin\python.exe" (
  "D:\Tools\blender-4.5.17-windows-x64\4.5\python\bin\python.exe" server.py
) else (
  py -3 server.py
)
if errorlevel 1 pause
