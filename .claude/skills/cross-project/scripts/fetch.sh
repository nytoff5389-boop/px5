#!/usr/bin/env bash
# Usage: fetch.sh <source> [--list | path...]
# source: local dir | owner/repo[@ref] | git-url[@ref]
set -euo pipefail
[ $# -ge 1 ] || { echo "usage: $0 <source> [--list|path...]"; exit 1; }
SRC="$1"; shift
ROOT="$(git rev-parse --show-toplevel 2>/dev/null || pwd)"
OUT_BASE="$ROOT/.cross"; mkdir -p "$OUT_BASE"
grep -qxF '.cross/' "$ROOT/.gitignore" 2>/dev/null || echo '.cross/' >> "$ROOT/.gitignore"

if [ -d "$SRC" ]; then
  NAME="$(basename "$(cd "$SRC" && pwd)")"; DEST="$OUT_BASE/$NAME"
  if [ "${1:-}" = "--list" ]; then
    (cd "$SRC" && (git ls-files 2>/dev/null || find . -type f -not -path './.git/*')) | head -300; exit 0
  fi
  [ $# -ge 1 ] || { echo "ระบุ path ที่ต้องการ"; exit 1; }
  mkdir -p "$DEST"
  for p in "$@"; do mkdir -p "$DEST/$(dirname "$p")"; cp -r "$SRC/$p" "$DEST/$(dirname "$p")/"; done
  REV="$(git -C "$SRC" rev-parse --short HEAD 2>/dev/null || echo local)"
else
  REF=""; URL="$SRC"
  if [[ "$URL" == *@* && "$URL" != git@* ]]; then REF="${URL##*@}"; URL="${URL%@*}"; fi
  [[ "$URL" =~ ^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$ ]] && URL="https://github.com/$URL.git"
  NAME="$(basename "$URL" .git)"; DEST="$OUT_BASE/$NAME"
  rm -rf "$DEST"
  git clone -q --depth 1 --filter=blob:none --sparse ${REF:+--branch "$REF"} "$URL" "$DEST"
  if [ "${1:-}" = "--list" ]; then git -C "$DEST" ls-tree -r --name-only HEAD | head -300; exit 0; fi
  [ $# -ge 1 ] || { echo "ระบุ path ที่ต้องการ"; exit 1; }
  git -C "$DEST" sparse-checkout set --no-cone "$@"
  REV="$(git -C "$DEST" rev-parse --short HEAD)"; rm -rf "$DEST/.git"
fi

{ echo "# Cross-project import"; echo "- source: $SRC"; echo "- revision: $REV"; echo "- fetched: $(date -u +%FT%TZ)"
  echo "## files"; (cd "$DEST" && find . -type f -not -name MANIFEST.md | sed 's|^\./|- |' | head -500); } > "$DEST/MANIFEST.md"
echo "OK → $DEST"; cat "$DEST/MANIFEST.md"
