[CmdletBinding()]
param(
    [string]$JellyfinWebPath = "C:\Program Files\Jellyfin\Server\jellyfin-web",
    [string]$JellyfinDataPath = "C:\ProgramData\Jellyfin\Server",
    [string]$PythonExe = "C:\Program Files\Python311\python.exe",
    [string]$TmdbProxyBase = "https://cronas.animestav.ru:4443/tmdb-img",
    [string]$NginxConfPath = "",
    [string]$TaskName = "Jellyfin SortName Normalizer",
    [int]$IntervalMinutes = 15,
    [switch]$InstallSortNameNormalizer,
    [switch]$InstallTmdbNginxProxy,
    [switch]$RestartJellyfin,
    [string]$JellyfinServiceName = "JellyfinServer",
    [switch]$RestartNginx,
    [string]$NginxServiceName = "NginxWindows"
)

$ErrorActionPreference = "Stop"

function Write-Step {
    param([string]$Message)
    Write-Host "[jellyfin-web-restore-kit] $Message"
}

function Assert-Path {
    param([string]$Path, [string]$Description)
    if (-not (Test-Path -LiteralPath $Path)) {
        throw "$Description not found: $Path"
    }
}

function Backup-File {
    param([string]$Path, [string]$Stamp)
    $backup = "$Path.codex-bak-web-restore-kit-$Stamp"
    Copy-Item -LiteralPath $Path -Destination $backup -Force
    return $backup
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

function Patch-RussianAlphaQuery {
    param([string]$Path, [string]$Stamp)

    $chunks = @(Get-ChildItem -LiteralPath $Path -Filter "10398.*.chunk.js" -File)
    if ($chunks.Count -ne 1) {
        throw "Expected one Jellyfin library query chunk matching 10398.*.chunk.js, found $($chunks.Count)"
    }

    $chunkPath = $chunks[0].FullName
    $content = [IO.File]::ReadAllText($chunkPath)
    $old = 'v=function(e){var i=null!==e.Alphabet?e.Alphabet:void 0;return{nameLessThan:"#"===i?"A":void 0,nameStartsWith:"#"===i?void 0:i}}'
    $russian = 'v=function(e){var i=null!==e.Alphabet?e.Alphabet:void 0;return{nameLessThan:"#"===i?"A":void 0,nameStartsWith:"#"===i?void 0:/[\u0410-\u042f\u0401]/i.test(i)?"\u0430\u0430 "+i:/[A-Za-z]/.test(i)?"\u044f\u044f "+i:i}}'
    $raw = 'v=function(e){var i=e.Alphabet;if(!i)return{};return"#"===i?{nameLessThan:"A"}:{nameStartsWith:i}}'
    $prefixed = 'v=function(e){var i=e.Alphabet;if(!i)return{};return"#"===i?{nameLessThan:"A"}:{nameStartsWith:/[\u0410-\u042f\u0401]/i.test(i)?"\u0430\u0430 "+i:/[A-Za-z]/.test(i)?"\u044f\u044f "+i:i}}'
    $new = $prefixed

    if ($content.Contains($new)) {
        Write-Step "Russian and English SortName prefix mappings already present: $($chunks[0].Name)"
        return
    }
    if ($content.Contains($raw)) {
        $content = $content.Replace($raw, $new)
    } elseif ($content.Contains($prefixed)) {
        $content = $content.Replace($prefixed, $new)
    } elseif ($content.Contains($russian)) {
        $content = $content.Replace($russian, $new)
    } elseif ($content.Contains($old)) {
        $content = $content.Replace($old, $new)
    } else {
        throw "Could not identify the expected alpha query mapping in $($chunks[0].Name)"
    }

    Backup-File -Path $chunkPath -Stamp $Stamp | Out-Null
    [IO.File]::WriteAllText($chunkPath, $content, [Text.UTF8Encoding]::new($false))
    Write-Step "Mapped picker letters to SortName group prefixes in $($chunks[0].Name)"
}

function Get-PatchText {
    param([string]$Name)
    return Get-Content -LiteralPath (Join-Path $PSScriptRoot "..\patches\$Name") -Raw
}

function Add-NginxTmdbLocation {
    param([string]$Path, [string]$Stamp)

    Assert-Path -Path $Path -Description "Nginx config"
    $content = Get-Content -LiteralPath $Path -Raw
    if ($content -match "location\s+/tmdb-img/") {
        Write-Step "Nginx TMDb proxy already present: $Path"
        return
    }

    Backup-File -Path $Path -Stamp $Stamp | Out-Null
    $location = Get-Content -LiteralPath (Join-Path $PSScriptRoot "..\nginx\tmdb-img-location.conf") -Raw

    $serverPattern = "(?s)(server\s*\{(?:(?!server\s*\{).)*?listen\s+\d+\s+ssl;.*?ssl_prefer_server_ciphers\s+on;\s*)"
    if ($content -notmatch $serverPattern) {
        throw "Could not find an SSL server block in $Path. Add nginx/tmdb-img-location.conf manually inside the intended server block."
    }

    $content = [regex]::Replace($content, $serverPattern, ('$1' + "`r`n" + $location + "`r`n"), 1)
    Set-Content -LiteralPath $Path -Value $content -Encoding ASCII
    Write-Step "Added /tmdb-img/ proxy to $Path"
}

$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$indexPath = Join-Path $JellyfinWebPath "index.html"
Assert-Path -Path $JellyfinWebPath -Description "Jellyfin web path"
Assert-Path -Path $indexPath -Description "Jellyfin index.html"

Write-Step "Backing up and patching index.html"
Backup-File -Path $indexPath -Stamp $stamp | Out-Null

$patches = @()
$patches += Get-PatchText "alpha-picker.css"
$patches += Get-PatchText "alpha-picker.js"
$patches += Get-PatchText "scroll-restore.js"
$patches += Get-PatchText "display-defaults.js"
$tmdbPatch = Get-PatchText "tmdb-image-proxy.js.template"
$tmdbPatch = $tmdbPatch.Replace("__TMDB_PROXY_BASE__", $TmdbProxyBase.TrimEnd("/"))
$patches += $tmdbPatch

$content = Get-Content -LiteralPath $indexPath -Raw
$content = Remove-InjectedBlocks -Content $content
$payload = ($patches -join "`r`n") + "`r`n"
if ($content -match "</body>") {
    $content = $content -replace "</body>", ($payload + "</body>")
} else {
    $content += $payload
}
Set-Content -LiteralPath $indexPath -Value $content -Encoding UTF8

Patch-RussianAlphaQuery -Path $JellyfinWebPath -Stamp $stamp

if ($InstallSortNameNormalizer) {
    Assert-Path -Path $JellyfinDataPath -Description "Jellyfin data path"
    Assert-Path -Path $PythonExe -Description "Python executable"
    $source = Join-Path $PSScriptRoot "jellyfin_sortname_normalizer.py"
    Assert-Path -Path $source -Description "SortName normalizer"

    Write-Step "Installing SortName normalizer"
    $toolDir = Join-Path $JellyfinDataPath "codex-tools"
    New-Item -ItemType Directory -Force -Path $toolDir | Out-Null
    $dest = Join-Path $toolDir "jellyfin_sortname_normalizer.py"
    Copy-Item -LiteralPath $source -Destination $dest -Force

    $dbPath = Join-Path $JellyfinDataPath "data\jellyfin.db"
    $logPath = Join-Path $JellyfinDataPath "logs\codex-sortname-normalizer.log"
    $arguments = ('"{0}" --db "{1}" --log "{2}" --quiet' -f $dest, $dbPath, $logPath)
    $action = New-ScheduledTaskAction -Execute $PythonExe -Argument $arguments
    $trigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes $IntervalMinutes) -RepetitionDuration (New-TimeSpan -Days 3650)
    $principal = New-ScheduledTaskPrincipal -UserId "SYSTEM" -LogonType ServiceAccount -RunLevel Highest
    $settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable
    Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger -Principal $principal -Settings $settings -Force | Out-Null

    Write-Step "Running SortName normalizer once"
    & $PythonExe $dest --db $dbPath --log $logPath --quiet
    if ($LASTEXITCODE -ne 0) {
        throw "SortName normalizer failed with exit code $LASTEXITCODE"
    }
}

if ($InstallTmdbNginxProxy) {
    if (-not $NginxConfPath) {
        throw "-NginxConfPath is required with -InstallTmdbNginxProxy"
    }
    Add-NginxTmdbLocation -Path $NginxConfPath -Stamp $stamp
}

if ($RestartJellyfin) {
    Write-Step "Restarting $JellyfinServiceName"
    Restart-Service -Name $JellyfinServiceName -Force
}

if ($RestartNginx) {
    Write-Step "Restarting $NginxServiceName"
    Restart-Service -Name $NginxServiceName -Force
}

Write-Step "Done. Backup stamp: $stamp"

