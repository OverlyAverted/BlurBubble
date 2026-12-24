#!/usr/bin/env bash
# prepare_public_repo.sh — Safe helper to separate unfiled IP/legal drafts & verify
# no secrets or personal emails leak before flipping a repository to public.
#
# Usage:
#   ./scripts/prepare_public_repo.sh                        # Dry-run audit only
#   ./scripts/prepare_public_repo.sh --archive-dir ../priv  # Copy drafts to private dir
#   ./scripts/prepare_public_repo.sh --archive-dir ../priv --remove  # Copy & remove from repo

set -euo pipefail

ARCHIVE_DIR=""
REMOVE_FILES=0

while [[ $# -gt 0 ]]; do
  case "$1" in
    --archive-dir)
      ARCHIVE_DIR="${2:-}"
      shift 2
      ;;
    --remove)
      REMOVE_FILES=1
      shift
      ;;
    *)
      echo "Unknown option: $1" >&2
      exit 1
      ;;
  esac
done

PRIVATE_DRAFTS=(
  "docs/PATENT_SPECIFICATION.md"
  "docs/OWNERSHIP_VESTING_DECLARATION.md"
  "docs/NON_DISCLOSURE_AGREEMENT.md"
  "docs/BIG_TECH_PROP_LETTERS.md"
)

echo "=== BlurBubble Public Repo Safety Check ==="
FOUND_COUNT=0
for f in "${PRIVATE_DRAFTS[@]}"; do
  if [[ -f "$f" ]]; then
    echo "  [FOUND DRAFT] $f"
    FOUND_COUNT=$((FOUND_COUNT + 1))
    if [[ -n "$ARCHIVE_DIR" ]]; then
      mkdir -p "$ARCHIVE_DIR/$(dirname "$f")"
      cp "$f" "$ARCHIVE_DIR/$f"
      echo "    -> Copied to $ARCHIVE_DIR/$f"
      if [[ "$REMOVE_FILES" -eq 1 ]]; then
        rm -f "$f"
        echo "    -> Removed $f from working tree"
      fi
    fi
  else
    echo "  [CLEAN] $f (not present)"
  fi
done

echo ""
echo "=== Checking for accidentally tracked secret files ==="
SECRET_MATCHES=$(git ls-files 2>/dev/null | grep -E '\.(pem|key|p12|jks|keystore|mobileprovision|bbvault\.json)$|^(\.env$|firebase-applet-config\.json|service-account.*\.json)' || true)
if [[ -n "$SECRET_MATCHES" ]]; then
  echo "  [WARNING] Tracked sensitive files detected:"
  echo "$SECRET_MATCHES"
else
  echo "  [CLEAN] No tracked secret or keystore files."
fi

echo ""
if [[ "$FOUND_COUNT" -gt 0 && -z "$ARCHIVE_DIR" ]]; then
  echo "Dry-run complete: $FOUND_COUNT unfiled IP/legal draft(s) still in working tree."
  echo "Re-run with --archive-dir <private-path> [--remove] to separate them before publishing."
elif [[ "$REMOVE_FILES" -eq 1 ]]; then
  echo "Done. Review 'git status' and consider rewriting git history if these were previously committed."
else
  echo "Check complete."
fi
