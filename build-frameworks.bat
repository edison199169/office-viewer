@echo off
cd /d C:\Users\Administrator\Desktop\viewer
pnpm --filter @ocean-office-viewer/vue build > C:\Users\Administrator\build-vue.log 2>&1
echo VUE_EXIT=%ERRORLEVEL%
pnpm --filter @ocean-office-viewer/react build > C:\Users\Administrator\build-react.log 2>&1
echo REACT_EXIT=%ERRORLEVEL%
