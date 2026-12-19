@echo off
cd /d C:\Users\Administrator\Desktop\viewer
pnpm --filter @ocean-office-viewer/core build > C:\Users\Administrator\build-core.log 2>&1
echo EXIT=%ERRORLEVEL%
