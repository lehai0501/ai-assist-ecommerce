@echo off
setlocal EnableExtensions

cd /d "%~dp0"
set "DEMO_URL=http://127.0.0.1:4173"

echo ================================================
echo   Shop Premium - AI Ecommerce Demo (OFFLINE)
echo ================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Chua cai Node.js. Hay cai Node.js roi chay lai file nay.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo [INFO] Chua co node_modules. Dang cai dat dependencies...
  call npm install
  if errorlevel 1 (
    echo [ERROR] npm install that bai.
    pause
    exit /b 1
  )
)

if not exist ".env.local" (
  echo [INFO] Chua co .env.local. Dang tao cau hinh offline mac dinh...
  (
    echo PORT=4173
    echo STORE_BACKEND_MODE=mock
    echo AI_BACKEND_MODE=mock
    echo AI_ROUTER_FALLBACK_TO_MOCK=true
    echo.
    echo AI_ADVISOR_STRATEGY=balanced
    echo AI_ADVISOR_STOCK_PREFERENCE=neutral
    echo AI_ADVISOR_REQUIRE_KNOWN_STOCK=true
    echo AI_ADVISOR_MINIMUM_STOCK=1
    echo AI_ADVISOR_ALLOW_UPSELL=true
    echo AI_ADVISOR_MAX_UPSELL_PERCENT=60
    echo AI_ADVISOR_MAX_RECOMMENDATIONS=3
    echo.
    echo MOCK_PAYMENT_SECONDS=120
    echo MOCK_DELIVERY_SECONDS=150
    echo.
    echo # Local offline demo credentials only
    echo ADMIN_DEMO_EMAIL=admin@shop-premium.demo
    echo ADMIN_DEMO_PASSWORD=AdminDemo2026!
    echo ADMIN_SESSION_SECRET=shop-premium-local-admin-demo-only
    echo ADMIN_COOKIE_SECURE=false
  ) > ".env.local"
  echo [OK] Da tao .env.local cho che do offline.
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
  echo [INFO] Dang khoi dong Next.js server che do OFFLINE ^(mock^)...
  start "Shop Premium Offline Server" powershell -NoProfile -ExecutionPolicy Bypass -NoExit -Command "$env:STORE_BACKEND_MODE='mock'; $env:AI_BACKEND_MODE='mock'; Set-Location -LiteralPath '%~dp0'; npm start"
) else (
  echo [OK] Next.js server da dang chay tren cong 4173.
  echo [NOTE] Neu server truoc do dang chay che do router/khac, hay tat cua so server cu roi chay lai file nay.
)

echo [INFO] Cho server san sang...
powershell -NoProfile -Command "$deadline=(Get-Date).AddSeconds(45); do { try { $null = Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:4173/api/store/status' -TimeoutSec 2; exit 0 } catch { Start-Sleep -Milliseconds 500 } } while ((Get-Date) -lt $deadline); exit 1"
if errorlevel 1 (
  echo [ERROR] Khong ket noi duoc Next.js tai %DEMO_URL%.
  pause
  exit /b 1
)

echo [OK] Mo storefront va trang admin...
start "" "%DEMO_URL%/"
start "" "%DEMO_URL%/admin"

echo.
echo ================================================
echo   DEMO OFFLINE DA SAN SANG (khong can 9router/API key)
echo ================================================
echo Storefront: %DEMO_URL%/
echo Admin:      %DEMO_URL%/admin
powershell -NoProfile -Command "$lines = Get-Content '.env.local' -ErrorAction SilentlyContinue; $em = ($lines | Where-Object { $_ -like 'ADMIN_DEMO_EMAIL=*' } | Select-Object -First 1); $pw = ($lines | Where-Object { $_ -like 'ADMIN_DEMO_PASSWORD=*' } | Select-Object -First 1); Write-Host ('Admin Email:    ' + ($(if ($em) { $em.Substring(17) } else { 'admin@shop-premium.demo' }))); Write-Host ('Admin Password: ' + ($(if ($pw) { $pw.Substring(20) } else { 'AdminDemo2026!' })))"
echo.
pause