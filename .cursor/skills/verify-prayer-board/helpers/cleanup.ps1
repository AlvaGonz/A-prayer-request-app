param(
    [string]$EvidenceDir = ""
)

$ErrorActionPreference = 'Stop'

if (-not $EvidenceDir) {
    throw "Pass -EvidenceDir <the run directory produced by launch.ps1>"
}
$EvidenceDir = (Resolve-Path $EvidenceDir).Path
$runFile = Join-Path $EvidenceDir 'run.json'
$pidFile = Join-Path $EvidenceDir 'preview.pid'
$cleanupLog = Join-Path $EvidenceDir 'cleanup.log'
$lines = @()

if (-not (Test-Path $runFile)) {
    $lines += "Nothing to clean: run.json missing in $EvidenceDir"
    $lines | Set-Content -Path $cleanupLog
    Write-Host ($lines -join [Environment]::NewLine)
    exit 0
}

$run = Get-Content -Raw -Path $runFile | ConvertFrom-Json
$previewPid = [int]$run.pid
$port = [int]$run.port
$lines += "Cleanup for PID $previewPid on port $port"

$proc = Get-Process -Id $previewPid -ErrorAction SilentlyContinue
if ($proc) {
    $cim = Get-CimInstance Win32_Process -Filter "ProcessId = $previewPid" -ErrorAction SilentlyContinue
    $cmdLine = if ($cim) { [string]$cim.CommandLine } else { '' }
    if ($cmdLine -notmatch 'vite\.js\s+preview') {
        $lines += "REFUSED: PID $previewPid is not this worktree's vite preview: $cmdLine"
        $lines | Set-Content -Path $cleanupLog
        Write-Host ($lines -join [Environment]::NewLine)
        throw "Refusing to kill PID ${previewPid}: command line does not match vite.js preview"
    }

    Stop-Process -Id $previewPid -Force
    $lines += "Stopped preview PID $previewPid"

    $deadline = (Get-Date).AddSeconds(15)
    while ((Get-Date) -lt $deadline) {
        $listener = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
        if (-not $listener) { break }
        Start-Sleep -Milliseconds 500
    }
    $still = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
    if ($still) {
        $lines += "WARNING: port $port still has a listener after stopping PID $previewPid"
    } else {
        $lines += "Port $port released"
    }
} else {
    $lines += "PID $previewPid already stopped"
}

if (Test-Path $pidFile) {
    Remove-Item $pidFile -Force
    $lines += "Removed preview.pid (evidence and run.json retained)"
}

$lines += "Evidence retained at $EvidenceDir"
$lines | Set-Content -Path $cleanupLog
Write-Host ($lines -join [Environment]::NewLine)
