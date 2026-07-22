# Jellyfin Web Restore Kit

Small recovery kit for the custom Jellyfin Web patches used on `cronas.animestav.ru`.

It is intended for a clean Jellyfin Windows install, after an update, or after `jellyfin-web`
files are replaced.

## What It Installs

- Cyrillic + Latin right-side alpha picker for movie/series lists.
- Optional SortName normalizer task so Jellyfin sorts as `#`, Cyrillic, then Latin.
- Scroll position restore: after editing a movie/series and returning to the library,
  Jellyfin tries to restore the previous list position instead of jumping to the top.
- Default display page size patch, so library pages keep showing all items.
- TMDb remote-image preview proxy patch for the "Search / Choose image" dialog.
- Optional Nginx `/tmdb-img/` proxy location.

## Quick Install On Jellyfin Host

Run PowerShell as Administrator on the Jellyfin machine:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\Install-JellyfinWebRestoreKit.ps1 `
  -JellyfinWebPath "C:\Program Files\Jellyfin\Server\jellyfin-web" `
  -JellyfinDataPath "C:\ProgramData\Jellyfin\Server" `
  -PythonExe "C:\Program Files\Python311\python.exe" `
  -InstallSortNameNormalizer `
  -NginxConfPath "C:\Nginx\conf\nginx.conf" `
  -InstallTmdbNginxProxy `
  -TmdbProxyBase "https://cronas.animestav.ru:3443/tmdb-img"
```

If only the Jellyfin Web patches are needed:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\Install-JellyfinWebRestoreKit.ps1
```

The web-only install includes the alpha picker, scroll-position restore, display defaults,
and TMDb image URL rewrite. The SortName scheduled task and Nginx config are opt-in.

## After Install

- Close and reopen Jellyfin Media Player.
- In a browser, use `Ctrl+F5`.
- If the old UI still appears, clear Jellyfin web/app cache.

## Rollback

The installer creates backups next to changed files:

```text
index.html.codex-bak-web-restore-kit-YYYYMMDD-HHMMSS
nginx.conf.codex-bak-web-restore-kit-YYYYMMDD-HHMMSS
```

You can also run:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\Uninstall-JellyfinWebRestoreKit.ps1
```

This removes the injected Jellyfin Web blocks and optionally removes the scheduled SortName task.

## Notes

- The TMDb preview fix lives on the Jellyfin host, not on OpenWrt.
- OpenWrt only has to route/forward traffic to the host as usual.
- The default TMDb proxy URL is `https://cronas.animestav.ru:3443/tmdb-img/...`.
