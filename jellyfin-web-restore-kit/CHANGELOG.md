# Changelog

## Jellyfin Server 12.4 — 2026-12-05 update

- Clear the temporary alphabet selection when navigating away from a library; retain the other saved library view preferences.

## Jellyfin Server 12.4 compatibility — 2026-12-03

- Keep the compact `#`, Cyrillic, and Latin alphabet picker synchronized with the available library titles.
- Preserve Jellyfin's React picker and click handlers while hiding unavailable letters, preventing the index from appearing before the library data is ready, and allowing a second tap to clear the filter.
- Patch the Jellyfin Web library query to use the established `аа ` and `яя ` `SortName` prefixes for Russian and Latin letters.
- Keep the scheduled `SortName` normalizer so newly added movies and series enter the correct alphabet group.
- Add `nginx/jellyfin-mobile-alpha-proxy.conf` for the official iOS client. It translates single-letter `/Items` `NameStartsWith` filters into the corresponding `SortName` prefix while preserving the other query parameters. This keeps the server-side prefixes and the Russian-before-Latin ordering intact.
- Documented compatibility target: Jellyfin Server/Web 12.4 and Jellyfin for iOS 1.8.0. The mobile proxy adds a small extra request hop.

### Deployment notes

Install the Web changes with `scripts/Install-JellyfinWebRestoreKit.ps1`. The Nginx fragment is configured separately: include it inside the Windows Nginx `http {}` block, point the upstream at the local Jellyfin HTTPS listener, validate with `nginx -t`, and route the public Jellyfin HTTPS port through the Nginx listener. Keep the existing TLS certificate and the scheduled `Jellyfin SortName Normalizer` task enabled.
