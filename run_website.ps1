Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "  Jawahar Navodaya Vidyalaya Student & Alumni Portal" -ForegroundColor Yellow
Write-Host "  Starting Localhost Web Server (http://localhost:8080)" -ForegroundColor Green
Write-Host "========================================================" -ForegroundColor Cyan

$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $dir

Start-Sleep -Seconds 1
Start-Process "http://localhost:8080"

if (Get-Command python -ErrorAction SilentlyContinue) {
    Write-Host "[OK] Python detected. Starting http.server on port 8080..." -ForegroundColor Green
    python -m http.server 8080
} elseif (Get-Command py -ErrorAction SilentlyContinue) {
    Write-Host "[OK] Python Launcher detected. Starting http.server on port 8080..." -ForegroundColor Green
    py -m http.server 8080
} elseif (Get-Command npx -ErrorAction SilentlyContinue) {
    Write-Host "[OK] Node.js detected. Starting npx serve on port 8080..." -ForegroundColor Green
    npx serve . -p 8080
} else {
    Write-Host "[INFO] Starting directly via browser..." -ForegroundColor Yellow
    Start-Process (Join-Path $dir "index.html")
}
