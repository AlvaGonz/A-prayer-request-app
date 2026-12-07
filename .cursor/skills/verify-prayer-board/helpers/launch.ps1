param(
    [int]$Port = 5173,
    [string]$EvidenceDir = "",
    [switch]$SkipBuild
)

$ErrorActionPreference = 'Stop'

$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..\..')).Path
$AppDir = Join-Path $RepoRoot 'prayer-board'
$ApiBase = 'https://prayer-board-api.onrender.com'
$AllowedPorts = @(5173, 3000)

if (-not $EvidenceDir) {
    $EvidenceDir = Join-Path $env:TEMP ("opencode\verify-prayer-board\" + (Get-Date -Format 'yyyyMMdd-HHmmss'))
}
New-Item -ItemType Directory -Force $EvidenceDir | Out-Null
$EvidenceDir = (Resolve-Path $EvidenceDir).Path

if ($AllowedPorts -notcontains $Port) {
    throw "Port $Port is not allowed by the live API CORS allowlist. Use 5173 (preferred) or 3000. All other ports fail every API call."
}

if (-not (Test-Path (Join-Path $AppDir 'node_modules\@playwright\test'))) {
    throw "Dependencies missing in $AppDir. Run: cd prayer-board; npm ci; cd .."
}

$listener = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
if ($listener) {
    $owner = ($listener | Select-Object -First 1).OwningProcess
    throw "Port $Port is already owned by PID $owner. Refusing to double-drive. Stop it or pass -Port 3000."
}

$outLog = Join-Path $EvidenceDir 'preview.out.log'
$errLog = Join-Path $EvidenceDir 'preview.err.log'
$buildLog = Join-Path $EvidenceDir 'build.log'
$runFile = Join-Path $EvidenceDir 'run.json'
$pidFile = Join-Path $EvidenceDir 'preview.pid'
$baseUrl = "http://localhost:$Port"

if (-not $SkipBuild) {
    Write-Host "[launch] building production bundle (live API base)..."
    Push-Location $AppDir
    try {
        # cmd owns the redirection: PS 5.1 treats npm's stderr notices as terminating errors under Stop.
        $buildCmd = "npm run build > `"$buildLog`" 2>&1"
        $buildProc = Start-Process -FilePath 'cmd.exe' -ArgumentList '/c', $buildCmd -WorkingDirectory $AppDir -Wait -PassThru -NoNewWindow
        $buildExit = $buildProc.ExitCode
    } finally {
        Pop-Location
    }
    if ($buildExit -ne 0) { throw "npm run build failed (exit $buildExit). See $buildLog" }
} else {
    Set-Content -Path $buildLog -Value "[launch] build skipped (-SkipBuild)"
}

Write-Host "[launch] starting preview on $baseUrl"
$preview = Start-Process -FilePath 'node.exe' `
    -ArgumentList @('node_modules/vite/bin/vite.js', 'preview', '--port', "$Port", '--strictPort') `
    -WorkingDirectory $AppDir `
    -RedirectStandardOutput $outLog `
    -RedirectStandardError $errLog `
    -PassThru -WindowStyle Hidden

Set-Content -Path $pidFile -Value $preview.Id

function Stop-OurPreview {
    if ($preview -and -not $preview.HasExited) {
        Stop-Process -Id $preview.Id -Force -ErrorAction SilentlyContinue
        Write-Host "[launch] stopped preview PID $($preview.Id) after failed startup"
    }
}

try {
    $deadline = (Get-Date).AddSeconds(60)
    $served = $false
    while ((Get-Date) -lt $deadline) {
        Start-Sleep -Milliseconds 500
        try {
            $resp = Invoke-WebRequest -Uri "$baseUrl/" -UseBasicParsing -TimeoutSec 5
            if ($resp.StatusCode -eq 200 -and $resp.Content -match 'Prayer Board') {
                $served = $true
                break
            }
        } catch { }
    }
    if (-not $served) { throw "Preview did not serve Prayer Board at $baseUrl within 60s. See $outLog / $errLog" }

    Write-Host "[launch] preview ready; waiting for live API $ApiBase"
    $apiReady = $false
    $apiLast = ''
    $apiDeadline = (Get-Date).AddSeconds(120)
    while ((Get-Date) -lt $apiDeadline) {
        try {
            $health = Invoke-RestMethod -Uri "$ApiBase/api/health" -Method Get -TimeoutSec 15
            if ($health.status -eq 'ok') {
                $apiReady = $true
                break
            }
            $apiLast = "unexpected payload: $($health | ConvertTo-Json -Compress)"
        } catch {
            $apiLast = $_.Exception.Message
        }
        Start-Sleep -Seconds 5
    }
    if (-not $apiReady) { throw "Live API health did not pass within 120s. Last error: $apiLast" }

    $run = [ordered]@{
        port        = $Port
        pid         = $preview.Id
        baseUrl     = $baseUrl
        apiBase     = $ApiBase
        evidenceDir = $EvidenceDir
        startedAt   = (Get-Date).ToUniversalTime().ToString('o')
        build       = if ($SkipBuild) { 'skipped' } else { 'production' }
    }
    $run | ConvertTo-Json | Set-Content -Path $runFile

    $summary = @(
        "READY base=$baseUrl pid=$($preview.Id)",
        "evidence=$EvidenceDir",
        "api=$ApiBase"
    ) -join [Environment]::NewLine
    Set-Content -Path (Join-Path $EvidenceDir 'launch.log') -Value $summary
    Write-Host $summary
} catch {
    Stop-OurPreview
    throw
}
