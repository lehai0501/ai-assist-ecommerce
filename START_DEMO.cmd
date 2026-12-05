@echo off
setlocal EnableExtensions

cd /d "%~dp0"
set "DEMO_URL=http://127.0.0.1:4173"

echo ================================================
echo   Shop Premium - AI Ecommerce Demo
echo ================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Chua cai Node.js. Hay cai Node.js roi chay lai file nay.
  pause
  exit /b 1
)

powershell -NoProfile -Command "try { Invoke-RestMethod -Uri 'http://127.0.0.1:20128/v1/models' -TimeoutSec 3 ^| Out-Null; exit 0 } catch { exit 1 }"
if errorlevel 1 (
  echo [WARN] Khong ket noi duoc 9router tai http://127.0.0.1:20128/v1
  echo        Demo van co fallback mock, nhung hay khoi dong 9router truoc khi trinh bay.
) else (
  echo [OK] 9router dang san sang.
)

if not exist ".next\BUILD_ID" (
  echo [INFO] Chua co production build. Dang build lan dau...
  call npm run build
  if errorlevel 1 (
    echo [ERROR] Build that bai.
    pause
    exit /b 1
  )
)

powershell -NoProfile -Command "$c = Get-NetTCPConnection -LocalPort 4173 -State Listen -ErrorAction SilentlyContinue; if ($c) { exit 0 } else { exit 1 }"
if errorlevel 1 (
  echo [INFO] Dang khoi dong Next.js production server...
  start "Shop Premium Demo Server" powershell -NoProfile -ExecutionPolicy Bypass -NoExit -Command "Set-Location -LiteralPath '%~dp0'; npm start"
) else (
  echo [OK] Next.js server da dang chay tren cong 4173.
)

echo [INFO] Cho server san sang...
powershell -NoProfile -Command "$deadline=(Get-Date).AddSeconds(45); do { try { Invoke-WebRequest -Uri 'http://127.0.0.1:4173/api/store/status' -TimeoutSec 2 ^| Out-Null; exit 0 } catch { Start-Sleep -Milliseconds 500 } } while ((Get-Date) -lt $deadline); exit 1"
if errorlevel 1 (
  echo [ERROR] Khong ket noi duoc Next.js tai %DEMO_URL%.
  pause
  exit /b 1
)

echo [OK] Mo storefront va trang admin...
start "" "%DEMO_URL%/"
start "" "%DEMO_URL%/admin"

echo [INFO] Dang chay smoke test voi 9router. Co the mat vai chuc giay...
call npm run demo:smoke
if errorlevel 1 (
  echo [WARN] Smoke test chua pass. Xem terminal server de kiem tra chi tiet.
) else (
  echo [OK] Demo smoke: PASS
)

echo.
echo Storefront: %DEMO_URL%/
echo Admin:      %DEMO_URL%/admin
echo Tai khoan admin: doc trong file .env.local (ADMIN_DEMO_EMAIL / ADMIN_DEMO_PASSWORD)
echo.
pause
