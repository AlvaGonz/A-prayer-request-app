param(
    [string]$EvidenceDir = ""
)

$ErrorActionPreference = 'Stop'

if (-not $EvidenceDir) {
    throw "Pass -EvidenceDir <the run directory produced by launch.ps1>"
}
$EvidenceDir = (Resolve-Path $EvidenceDir).Path
$runFile = Join-Path $EvidenceDir 'run.json'
$failures = 0

function Add-Check {
    param([string]$Name, [bool]$Ok, [string]$Detail = "")
    if ($Ok) {
        Write-Host ("PASS  {0}  {1}" -f $Name, $Detail)
    } else {
        $script:failures++
        Write-Host ("FAIL  {0}  {1}" -f $Name, $Detail)
    }
}

if (-not (Test-Path $runFile)) {
    Write-Host "FAIL  run.json  missing at $runFile; run launch.ps1 first"
    exit 1
}

$run = Get-Content -Raw -Path $runFile | ConvertFrom-Json
$baseUrl = $run.baseUrl
$apiBase = $run.apiBase
$port = [int]$run.port
$previewPid = [int]$run.pid
$appDir = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..\..\prayer-board')).Path

Write-Host "Doctor for Prayer Board proof"
Write-Host "  evidence: $EvidenceDir"
Write-Host "  baseUrl:  $baseUrl"
Write-Host "  apiBase:  $apiBase"
Write-Host ""

# Process / port ownership.
$proc = Get-Process -Id $previewPid -ErrorAction SilentlyContinue
Add-Check 'process-alive' ($null -ne $proc) "pid=$previewPid"

$cmdLine = ''
if ($proc) {
    $cim = Get-CimInstance Win32_Process -Filter "ProcessId = $previewPid" -ErrorAction SilentlyContinue
    if ($cim) { $cmdLine = [string]$cim.CommandLine }
}
$isOurPreview = $cmdLine -match 'vite\.js\s+preview'
Add-Check 'process-is-preview' $isOurPreview $cmdLine.Trim()

$listener = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
$ownerPid = if ($listener) { [int]$listener.OwningProcess } else { -1 }
Add-Check 'port-owned-by-us' ($ownerPid -eq $previewPid) "port=$port owner=$ownerPid expected=$previewPid"

# Served app and production build identity.
$html = ''
try {
    $resp = Invoke-WebRequest -Uri "$baseUrl/" -UseBasicParsing -TimeoutSec 10
    $html = [string]$resp.Content
    Add-Check 'preview-http' ($resp.StatusCode -eq 200) "GET / -> $($resp.StatusCode)"
    Add-Check 'app-identity' ($html -match 'Prayer Board') 'HTML contains Prayer Board'
} catch {
    Add-Check 'preview-http' $false $_.Exception.Message
}

$bundleOk = $false
$bundleDetail = 'index bundle not found in HTML'
if ($html) {
    $m = [regex]::Match($html, 'src="([^"]*assets/index-[^"]+\.js)"')
    if ($m.Success) {
        $bundleUrl = if ($m.Groups[1].Value.StartsWith('http')) { $m.Groups[1].Value } else { "$baseUrl$($m.Groups[1].Value)" }
        try {
            $bundle = [string](Invoke-WebRequest -Uri $bundleUrl -UseBasicParsing -TimeoutSec 20).Content
            $hasLive = $bundle -match 'prayer-board-api\.onrender\.com'
            $hasLocal = $bundle -match 'localhost:5000'
            $bundleOk = $hasLive -and (-not $hasLocal)
            $bundleDetail = "liveApi=$hasLive localApi=$hasLocal url=$bundleUrl"
        } catch {
            $bundleDetail = $_.Exception.Message
        }
    }
}
Add-Check 'production-bundle' $bundleOk $bundleDetail

# Live API and CORS.
try {
    $health = Invoke-RestMethod -Uri "$apiBase/api/health" -Method Get -TimeoutSec 20
    Add-Check 'live-api-health' ($health.status -eq 'ok') ($health | ConvertTo-Json -Compress)
} catch {
    Add-Check 'live-api-health' $false $_.Exception.Message
}

$origin = $baseUrl
try {
    $cors = Invoke-WebRequest -Uri "$apiBase/api/requests?page=1&limit=1&status=open" -Method Get -UseBasicParsing -TimeoutSec 20 -Headers @{ Origin = $origin }
    $acao = [string]$cors.Headers['Access-Control-Allow-Origin']
    Add-Check 'cors-get' ($cors.StatusCode -eq 200 -and $acao -eq $origin) "status=$($cors.StatusCode) allow-origin=$acao"
} catch {
    Add-Check 'cors-get' $false $_.Exception.Message
}

try {
    $preflight = Invoke-WebRequest -Uri "$apiBase/api/requests?page=1&limit=1&status=open" -Method Options -UseBasicParsing -TimeoutSec 20 -Headers @{ Origin = $origin; 'Access-Control-Request-Method' = 'GET' }
    $pacao = [string]$preflight.Headers['Access-Control-Allow-Origin']
    Add-Check 'cors-preflight' ($pacao -eq $origin) "status=$($preflight.StatusCode) allow-origin=$pacao"
} catch {
    Add-Check 'cors-preflight' $false $_.Exception.Message
}

# Seed state, for feature preconditions.
try {
    $open = Invoke-RestMethod -Uri "$apiBase/api/requests?page=1&limit=20&status=open" -Method Get -TimeoutSec 20
    $answered = Invoke-RestMethod -Uri "$apiBase/api/requests?page=1&limit=1&status=answered" -Method Get -TimeoutSec 20
    Write-Host ("INFO  live-data  open={0} openPages={1} answered={2}" -f $open.pagination.totalCount, $open.pagination.totalPages, $answered.pagination.totalCount)
} catch {
    Write-Host "INFO  live-data  unavailable: $($_.Exception.Message)"
}

# Browser binary this Playwright install will actually launch.
Push-Location $appDir
try {
    $env:PRAYER_BOARD_DIR = $appDir
    $browserLine = (& node.exe (Join-Path $PSScriptRoot 'browser.js') --print 2>$null)
    $browserLine = ([string]$browserLine).Trim()
    $parts = $browserLine -split '\|', 2
    $browserKind = if ($parts.Count -eq 2) { $parts[0] } else { 'unknown' }
    $browserExe = if ($parts.Count -eq 2) { $parts[1] } else { '' }
    Add-Check 'playwright-browser' (($browserExe -ne '') -and (Test-Path $browserExe)) "$browserKind $browserExe"
} catch {
    Add-Check 'playwright-browser' $false $_.Exception.Message
} finally {
    Pop-Location
}

Write-Host ""
if ($failures -gt 0) {
    Write-Host "DOCTOR FAILED: $failures check(s). Do not drive this instance."
    exit 1
}
Write-Host "DOCTOR PASSED. Instance is worth driving."
exit 0
