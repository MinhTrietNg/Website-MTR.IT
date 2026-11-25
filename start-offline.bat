@echo off
rem Chạy MTR.IT offline trên máy này: build nếu chưa có dist, rồi mở trình duyệt.
chcp 65001 >nul
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Chua cai Node.js. Tai tai https://nodejs.org roi chay lai file nay.
  pause
  exit /b 1
)

if not exist "dist\index.html" (
  if not exist "node_modules" (
    echo Dang cai thu vien lan dau...
    call npm ci || call npm install
    if errorlevel 1 goto :fail
  )
  echo Dang build ban offline...
  call npm run build
  if errorlevel 1 goto :fail
)

node scripts\serve-dist.mjs %1 --open
goto :eof

:fail
echo Build that bai. Xem thong bao loi o tren.
pause
exit /b 1
