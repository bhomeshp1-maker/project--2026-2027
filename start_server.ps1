$port = 3000
$folder = $PSScriptRoot
if (-not $folder) { $folder = (Get-Location).Path }
$dataDir = Join-Path $folder "data"
$storeFile = Join-Path $dataDir "store.json"
$allowedKeys = @("students", "homework", "submissions", "notices", "notes", "chat", "teachers", "adminPin")

if (-not (Test-Path $dataDir)) {
    New-Item -ItemType Directory -Path $dataDir -Force | Out-Null
}

function Send-Json($response, $statusCode, $obj) {
    $json = $obj | ConvertTo-Json -Depth 20 -Compress
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($json)
    $response.StatusCode = $statusCode
    $response.ContentType = "application/json; charset=utf-8"
    $response.Headers.Add("Access-Control-Allow-Origin", "*")
    $response.Headers.Add("Access-Control-Allow-Methods", "GET, POST, PUT, OPTIONS")
    $response.Headers.Add("Access-Control-Allow-Headers", "Content-Type")
    $response.Headers.Add("Cache-Control", "no-store")
    $response.ContentLength64 = $bytes.Length
    $response.OutputStream.Write($bytes, 0, $bytes.Length)
}

function Read-Store {
    if (-not (Test-Path $storeFile)) { return $null }
    try {
        $raw = [System.IO.File]::ReadAllText($storeFile, [System.Text.Encoding]::UTF8)
        return $raw | ConvertFrom-Json
    } catch {
        return $null
    }
}

function Write-Store($storeObj) {
    $storeObj | Add-Member -NotePropertyName "updatedAt" -NotePropertyValue ((Get-Date).ToUniversalTime().ToString("o")) -Force
    $json = $storeObj | ConvertTo-Json -Depth 20
    [System.IO.File]::WriteAllText($storeFile, $json, [System.Text.Encoding]::UTF8)
    return $storeObj
}

function Normalize-Phone($phone) {
    $digits = ([string]$phone) -replace '\D', ''
    if ($digits.Length -eq 12 -and $digits.StartsWith("91")) { $digits = $digits.Substring(2) }
    if ($digits.Length -eq 11 -and $digits.StartsWith("0")) { $digits = $digits.Substring(1) }
    return $digits
}

Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "   Navodaya Tuition Classes - Shri Chander Prakash Sir  " -ForegroundColor Yellow
Write-Host "   Live Sync Web Server: http://localhost:$port/        " -ForegroundColor Green
Write-Host "   Data File: $storeFile" -ForegroundColor Gray
Write-Host "========================================================" -ForegroundColor Cyan

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$port/")

try {
    $listener.Start()
} catch {
    $port = 8080
    $listener = New-Object System.Net.HttpListener
    $listener.Prefixes.Add("http://localhost:$port/")
    $listener.Start()
}

Write-Host "[OK] Server started at http://localhost:$port/" -ForegroundColor Green
Start-Process "http://localhost:$port/"

$mimeTypes = @{
    ".html" = "text/html; charset=utf-8"
    ".htm"  = "text/html; charset=utf-8"
    ".css"  = "text/css; charset=utf-8"
    ".js"   = "application/javascript; charset=utf-8"
    ".json" = "application/json; charset=utf-8"
    ".png"  = "image/png"
    ".jpg"  = "image/jpeg"
    ".jpeg" = "image/jpeg"
    ".webp" = "image/webp"
    ".svg"  = "image/svg+xml"
    ".pdf"  = "application/pdf"
    ".txt"  = "text/plain; charset=utf-8"
    ".ico"  = "image/x-icon"
}

try {
    while ($listener.IsListening) {
        $context = $listener.GetContext()
        $request = $context.Request
        $response = $context.Response
        $urlPath = $request.Url.LocalPath
        $method = $request.HttpMethod

        if ($urlPath.StartsWith("/api/")) {
            if ($method -eq "OPTIONS") {
                Send-Json $response 200 @{ ok = $true }
            } elseif ($urlPath -eq "/api/health" -and $method -eq "GET") {
                Send-Json $response 200 @{
                    ok = $true
                    mode = "server"
                    teacher = "Shri Chander Prakash"
                    hasStore = (Test-Path $storeFile)
                }
            } elseif ($urlPath -eq "/api/store" -and $method -eq "GET") {
                $store = Read-Store
                if ($null -eq $store) {
                    Send-Json $response 200 @{ ok = $true; isEmpty = $true; store = $null }
                } else {
                    Send-Json $response 200 @{ ok = $true; isEmpty = $false; store = $store }
                }
            } elseif ($urlPath -eq "/api/store" -and $method -eq "PUT") {
                $reader = New-Object System.IO.StreamReader($request.InputStream, [System.Text.Encoding]::UTF8)
                $bodyText = $reader.ReadToEnd()
                $reader.Close()
                $body = $bodyText | ConvertFrom-Json
                $saved = Write-Store $body
                Send-Json $response 200 @{ ok = $true; updatedAt = $saved.updatedAt }
            } elseif ($urlPath -eq "/api/sync" -and $method -eq "POST") {
                $reader = New-Object System.IO.StreamReader($request.InputStream, [System.Text.Encoding]::UTF8)
                $bodyText = $reader.ReadToEnd()
                $reader.Close()
                $body = $bodyText | ConvertFrom-Json
                $key = [string]$body.key
                if ($allowedKeys -notcontains $key) {
                    Send-Json $response 400 @{ ok = $false; error = "Invalid sync key" }
                } else {
                    $store = Read-Store
                    if ($null -eq $store) { $store = New-Object PSObject }
                    $store | Add-Member -NotePropertyName $key -NotePropertyValue $body.value -Force
                    $saved = Write-Store $store
                    Send-Json $response 200 @{ ok = $true; key = $key; updatedAt = $saved.updatedAt }
                }
            } elseif ($urlPath -eq "/api/students/login" -and $method -eq "POST") {
                $reader = New-Object System.IO.StreamReader($request.InputStream, [System.Text.Encoding]::UTF8)
                $bodyText = $reader.ReadToEnd()
                $reader.Close()
                $body = $bodyText | ConvertFrom-Json
                $name = ([string]$body.name).Trim()
                $phone = Normalize-Phone $body.phone
                $batch = ([string]$body.batch).Trim()
                if (-not $batch) { $batch = "Navodaya Batch" }
                if ($name.Length -lt 2 -or $phone.Length -ne 10) {
                    Send-Json $response 400 @{ ok = $false; error = "Valid name and 10-digit phone required." }
                } else {
                    $store = Read-Store
                    if ($null -eq $store) {
                        $store = [PSCustomObject]@{ students = @(); homework = @(); submissions = @(); notices = @(); notes = @(); chat = @(); teachers = @(); adminPin = "1234" }
                    }
                    $list = @()
                    if ($null -ne $store.students) { $list = @($store.students) }
                    $nowStr = (Get-Date).ToString("hh:mm tt")
                    $existing = $null
                    foreach ($st in $list) {
                        if ((Normalize-Phone $st.phone) -eq $phone) { $existing = $st; break }
                    }
                    if ($null -ne $existing) {
                        $existing.name = $name
                        $existing.batch = $batch
                        $existing | Add-Member -NotePropertyName "lastActive" -NotePropertyValue ("Today, " + $nowStr) -Force
                        $existing | Add-Member -NotePropertyName "lastLoginAt" -NotePropertyValue ((Get-Date).ToUniversalTime().ToString("o")) -Force
                        $cnt = 1
                        if ($existing.PSObject.Properties["loginCount"]) { $cnt = [int]$existing.loginCount + 1 }
                        $existing | Add-Member -NotePropertyName "loginCount" -NotePropertyValue $cnt -Force
                        $student = $existing
                    } else {
                        $houses = @("aravali", "nilgiri", "shivalik", "udaygiri")
                        $student = [PSCustomObject]@{
                            id = "NVT-$((Get-Date).Year)-$('{0:D3}' -f ($list.Count + 1))"
                            name = $name
                            phone = $phone
                            whatsapp = $phone
                            batch = $batch
                            classYear = "Class 5th"
                            targetJnv = "JNV"
                            house = $houses[$list.Count % 4]
                            joinedAt = (Get-Date).ToUniversalTime().ToString("o")
                            lastLoginAt = (Get-Date).ToUniversalTime().ToString("o")
                            lastActive = ("Today, " + $nowStr)
                            loginCount = 1
                            totalSubmitted = 0
                        }
                        $list = @($student) + $list
                    }
                    $store | Add-Member -NotePropertyName "students" -NotePropertyValue $list -Force
                    $saved = Write-Store $store
                    Send-Json $response 200 @{ ok = $true; student = $student; store = $saved }
                }
            } else {
                Send-Json $response 404 @{ ok = $false; error = "API route not found" }
            }
            $response.Close()
            continue
        }

        $relPath = $urlPath.TrimStart('/')
        if ([string]::IsNullOrEmpty($relPath)) { $relPath = "index.html" }
        $filePath = Join-Path $folder $relPath

        if ($relPath.StartsWith("data/") -or $relPath.StartsWith("data\")) {
            $response.StatusCode = 403
            $response.Close()
            continue
        }

        if (Test-Path $filePath -PathType Leaf) {
            $ext = [System.IO.Path]::GetExtension($filePath).ToLower()
            $mime = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { "application/octet-stream" }
            $response.ContentType = $mime
            $bytes = [System.IO.File]::ReadAllBytes($filePath)
            $response.ContentLength64 = $bytes.Length
            $response.OutputStream.Write($bytes, 0, $bytes.Length)
            $response.StatusCode = 200
        } else {
            $response.StatusCode = 404
            $msg = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
            $response.OutputStream.Write($msg, 0, $msg.Length)
        }
        $response.Close()
    }
} finally {
    $listener.Stop()
}
