#!/usr/bin/env python3
"""Append a dated one-line memo to the repository's memo.md."""

from datetime import date
from pathlib import Path
import sys


def main() -> int:
    if len(sys.argv) < 2:
        print('使い方: python3 tools/memo.py "一行の文"', file=sys.stderr)
        return 2

    text = " ".join(sys.argv[1:]).strip()
    if not text or "\n" in text or "\r" in text:
        print("一行の文を指定してください。", file=sys.stderr)
        return 2

    memo_path = Path(__file__).resolve().parent.parent / "memo.md"
    entry = f"- {date.today().isoformat()} {text}\n"

    needs_separator = memo_path.exists() and memo_path.stat().st_size > 0
    if needs_separator:
        with memo_path.open("rb") as memo:
            memo.seek(-1, 2)
            needs_separator = memo.read(1) != b"\n"

    with memo_path.open("a", encoding="utf-8", newline="") as memo:
        if needs_separator:
            memo.write("\n")
        memo.write(entry)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
