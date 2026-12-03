[CmdletBinding()]
param(
    [string]$JellyfinWebPath = "C:\Program Files\Jellyfin\Server\jellyfin-web",
    [string]$TaskName = "Jellyfin SortName Normalizer",
    [switch]$RemoveSortNameTask
)

$ErrorActionPreference = "Stop"

function Write-Step {
    param([string]$Message)
    Write-Host "[jellyfin-web-restore-kit] $Message"
}

function Remove-InjectedBlocks {
    param([string]$Content)
    $ids = @(
        "codex-alpha-picker-style",
        "codex-alpha-picker-patch",
        "codex-jellyfin-ui-revival",
        "codex-scroll-restore-patch",
        "codex-display-defaults-patch",
        "codex-tmdb-image-proxy-patch"
    )
    foreach ($id in $ids) {
        $Content = [regex]::Replace($Content, "(?s)<(script|style) id=`"$id`".*?</\1>", "")
    }
    return $Content
}

$indexPath = Join-Path $JellyfinWebPath "index.html"
if (-not (Test-Path -LiteralPath $indexPath)) {
    throw "index.html not found: $indexPath"
}

$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
Copy-Item -LiteralPath $indexPath -Destination "$indexPath.codex-bak-web-restore-kit-uninstall-$stamp" -Force
$content = Get-Content -LiteralPath $indexPath -Raw
$content = Remove-InjectedBlocks -Content $content
Set-Content -LiteralPath $indexPath -Value $content -Encoding UTF8
Write-Step "Removed Jellyfin Web injected blocks"

$chunkBackups = @(Get-ChildItem -LiteralPath $JellyfinWebPath -File | Where-Object {
    $_.Name -match '^(10398\..*\.chunk\.js)(\.codex-bak-web-restore-kit-\d{8}-\d{6}|\.before-russian-filter-\d{8}-\d{6}|\.before-english-filter-\d{8}-\d{6})$'
} | Where-Object {
    [IO.File]::ReadAllText($_.FullName).Contains('nameStartsWith:"#"===i?void 0:i')
} | Sort-Object LastWriteTime -Descending)
if ($chunkBackups.Count -gt 0) {
    $chunkBackup = $chunkBackups[0]
    $liveChunkName = [regex]::Replace($chunkBackup.Name, '(\.codex-bak-web-restore-kit-\d{8}-\d{6}|\.before-russian-filter-\d{8}-\d{6}|\.before-english-filter-\d{8}-\d{6})$', '')
    $liveChunkPath = Join-Path $JellyfinWebPath $liveChunkName
    Copy-Item -LiteralPath $liveChunkPath -Destination "$liveChunkPath.codex-bak-uninstall-$stamp" -Force
    Copy-Item -LiteralPath $chunkBackup.FullName -Destination $liveChunkPath -Force
    Write-Step "Restored alpha query chunk from $($chunkBackup.Name)"
}

if ($RemoveSortNameTask) {
    Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false -ErrorAction SilentlyContinue
    Write-Step "Removed scheduled task: $TaskName"
}

Write-Step "Done"

