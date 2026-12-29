@echo off
title Swamp Training - Local Server
cd /d "%~dp0"
echo Starting server on http://127.0.0.1:8899 ...
start "" "http://127.0.0.1:8899/?v=7"
"C:\Users\Lenovo\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe" -m http.server 8899 --bind 127.0.0.1
pause