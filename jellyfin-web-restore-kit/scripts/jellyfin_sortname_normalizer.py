import argparse
import sqlite3
import sys
from datetime import datetime
from pathlib import Path


MOVIE = "MediaBrowser.Controller.Entities.Movies.Movie"
SERIES = "MediaBrowser.Controller.Entities.TV.Series"

PREFIX_NUMBER = "0 "
PREFIX_RU = "\u0410\u0410 "
PREFIX_EN = "\u042f\u042f "
PREFIX_OTHER = "\u042f\u042f\u042f "


def log(message: str, log_path: Path, quiet: bool) -> None:
    line = f"{datetime.now().isoformat(timespec='seconds')} {message}"
    try:
        log_path.parent.mkdir(parents=True, exist_ok=True)
        with log_path.open("a", encoding="utf-8") as fh:
            fh.write(line + "\n")
    except OSError:
        pass
    if not quiet:
        print(line)


def sort_prefix(name: str) -> str:
    title = (name or "").strip()
    if not title:
        return PREFIX_OTHER
    first = title[0].upper()
    code = ord(first)
    if first.isdigit():
        return PREFIX_NUMBER
    if 0x0410 <= code <= 0x042F or code == 0x0401:
        return PREFIX_RU
    if "A" <= first <= "Z":
        return PREFIX_EN
    return PREFIX_OTHER


def already_normalized(sort_name: str, prefix: str) -> bool:
    current = (sort_name or "").strip().casefold()
    if not current:
        return False
    if prefix == PREFIX_NUMBER:
        return True
    return current.startswith(prefix.casefold())


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--db", default=r"C:\ProgramData\Jellyfin\Server\data\jellyfin.db")
    parser.add_argument("--log", default=r"C:\ProgramData\Jellyfin\Server\logs\codex-sortname-normalizer.log")
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--quiet", action="store_true")
    args = parser.parse_args()

    db_path = Path(args.db)
    log_path = Path(args.log)
    if not db_path.exists():
        log(f"database not found: {db_path}", log_path, args.quiet)
        return 2

    con = sqlite3.connect(str(db_path), timeout=30)
    con.execute("pragma busy_timeout=30000")
    cur = con.cursor()

    rows = cur.execute(
        """
        select Id, Name, SortName, Type
        from BaseItems
        where Type in (?, ?)
        """,
        (MOVIE, SERIES),
    ).fetchall()

    checked = 0
    changed = 0
    for item_id, name, sort_name, item_type in rows:
        checked += 1
        title = (name or "").strip()
        prefix = sort_prefix(title)
        if already_normalized(sort_name, prefix):
            continue

        desired = prefix + title
        changed += 1
        log(f"{item_type.rsplit('.', 1)[-1]} {item_id}: {title!r} -> {desired!r}", log_path, args.quiet)

        if not args.dry_run:
            cur.execute(
                """
                update BaseItems
                set ForcedSortName = ?, SortName = ?
                where Id = ?
                """,
                (desired, desired.casefold(), item_id),
            )

    if not args.dry_run:
        con.commit()
    con.close()

    log(f"checked={checked} changed={changed} dry_run={args.dry_run}", log_path, args.quiet)
    return 0


if __name__ == "__main__":
    sys.exit(main())

