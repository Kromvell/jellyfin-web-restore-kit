# Набор восстановления Jellyfin Web для русской медиатеки

Это набор наших доработок веб-интерфейса Jellyfin для `cronas.animestav.ru`.
Он предназначен для установки на чистый Jellyfin под Windows, а также для быстрого
восстановления после обновления сервера, когда файлы `jellyfin-web` были заменены.

Важно: это **не серверный DLL-плагин Jellyfin**. Доработки встраиваются в файл
веб-интерфейса `jellyfin-web/index.html`, потому что меняют именно отображение
списков и окон выбора обложек. Поэтому установить их из раздела «Плагины» в панели
Jellyfin нельзя: этот раздел умеет ставить только серверные плагины в формате DLL.

## Что устанавливается

- Русско-латинский алфавитный указатель справа в списках фильмов и сериалов.
- Необязательная задача нормализации `SortName`: сначала `#`, затем кириллица,
  затем латиница.
- Сохранение позиции прокрутки: после редактирования фильма или сериала список
  возвращается примерно на прежнее место вместо перехода в начало.
- Настройка размера страниц списка, чтобы библиотека продолжала показывать все элементы.
- Исправление предпросмотра удалённых обложек TMDb в окне «Поиск / Выбор изображения».
- Необязательное правило Nginx `/tmdb-img/` для проксирования картинок TMDb.
- Примеры Nginx-конфигураций VPS: прокси Seerr на `:5055` и прокси TMDb
  внутри уже используемого Jellyfin-порта `:4443`.

## Быстрая установка на сервере Jellyfin

Запустите PowerShell **от имени администратора** на машине, где работает Jellyfin:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\Install-JellyfinWebRestoreKit.ps1 `
  -JellyfinWebPath "C:\Program Files\Jellyfin\Server\jellyfin-web" `
  -JellyfinDataPath "C:\ProgramData\Jellyfin\Server" `
  -PythonExe "C:\Program Files\Python311\python.exe" `
  -InstallSortNameNormalizer `
  -NginxConfPath "C:\Nginx\conf\nginx.conf" `
  -InstallTmdbNginxProxy `
  -TmdbProxyBase "https://cronas.animestav.ru:4443/tmdb-img"
```

Если нужны только доработки веб-интерфейса Jellyfin:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\Install-JellyfinWebRestoreKit.ps1
```

Веб-установка добавит алфавитный указатель, запоминание позиции, настройки отображения
и подмену адресов картинок TMDb. Задача `SortName` и правило Nginx ставятся только
при явном указании соответствующих параметров.

## Прокси на VPS

Конфигурации `nginx/vps-jellyfin-4443.conf` и `nginx/vps-seerr-proxy.conf` рассчитаны
на текущий сервер `cronas.animestav.ru`. Перед заменой файлов на VPS сохраните копии
исходных конфигураций. После копирования выполните от `root`:

```sh
install -o root -g root -m 0644 /tmp/cronas-jellyfin-4443.conf /etc/nginx/sites-enabled/cronas-jellyfin-4443
install -o root -g root -m 0644 /tmp/cronas-seerr-proxy.conf /etc/nginx/sites-enabled/cronas-seerr-tmdb
nginx -t && systemctl reload nginx
```

Прокси TMDb использует VPS, так как запросы с домашнего сервера могут блокироваться
CDN по региону. Правило Nginx на `:4443` также переписывает адрес старого патча
`:3443` на рабочий `:4443`.

## После установки

- Закройте и заново откройте Jellyfin Media Player.
- В браузере нажмите `Ctrl+F5`.
- Если остаётся старый интерфейс, очистите кэш Jellyfin Media Player или браузера.

## Откат изменений

Перед изменением установщик создаёт резервные копии рядом с затронутыми файлами:

```text
index.html.codex-bak-web-restore-kit-YYYYMMDD-HHMMSS
nginx.conf.codex-bak-web-restore-kit-YYYYMMDD-HHMMSS
```

Либо запустите удаление патчей:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\Uninstall-JellyfinWebRestoreKit.ps1
```

Скрипт удалит добавленные блоки из Jellyfin Web и при необходимости задачу `SortName`.

## Важные детали

- Исправление предпросмотра TMDb находится на машине с Jellyfin, не на OpenWrt.
- Роутер OpenWrt только маршрутизирует и пробрасывает трафик как обычно.
- По умолчанию используется прокси `https://cronas.animestav.ru:4443/tmdb-img/...`.
- Для настройки VPS используйте `nginx/vps-seerr-proxy.conf` и обновлённый блок
  `nginx/vps-jellyfin-4443.conf`. Картинки идут через VPS, поскольку прямой запрос
  с домашнего сервера может блокироваться CDN TMDb по региону.
