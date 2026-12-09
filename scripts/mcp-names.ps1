<#
.SYNOPSIS
  Lists MCP tool names without dumping their JSON schemas.

.EXAMPLE
  ./scripts/mcp-names.ps1 -Query mongo

.EXAMPLE
  ./scripts/mcp-names.ps1 -GatewayArg '--profile','ai_data' -Description
#>
param(
    [string]$Query = "",
    [string[]]$GatewayArg = @(),
    [switch]$Description
)

$cliArgs = @('mcp', 'tools')
foreach ($arg in $GatewayArg) { $cliArgs += @('--gateway-arg', $arg) }
$cliArgs += @('--format', 'json', 'ls')

$json = & docker @cliArgs 2>$null
if ($LASTEXITCODE -ne 0 -or -not $json) {
    throw "docker mcp tools ls failed. Is Docker Desktop (MCP Toolkit) running?"
}

$tools = $json | ConvertFrom-Json
$matches = $tools | Where-Object {
    -not $Query -or $_.name -match $Query -or $_.description -match $Query
}

if (-not $matches) {
    Write-Output "No tools matched '$Query'."
    exit 0
}

foreach ($tool in $matches) {
    if ($Description) {
        $firstLine = ($tool.description -split "`n")[0]
        "{0}`t{1}" -f $tool.name, $firstLine
    } else {
        $tool.name
    }
}

exit 0
