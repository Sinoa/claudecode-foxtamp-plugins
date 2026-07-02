#!/bin/bash
# Confluence URL Parser & Fetcher
# Usage: fetch_by_url.sh <confluence_url> [expand_fields]
#
# Parses a Confluence URL to extract the page ID, then fetches the content.
# Supports URL formats:
#   https://confluence.example.com/spaces/SPACE/pages/12345/Page+Title
#   https://confluence.example.com/pages/viewpage.action?pageId=12345
#   https://confluence.example.com/rest/api/content/12345

set -euo pipefail

URL="${1:?Usage: fetch_by_url.sh <confluence_url> [expand_fields]}"
EXPAND="${2:-body.storage,version,space,ancestors}"

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

# Extract page ID from URL
# bash 組み込みの =~ を使う（macOS 標準の BSD grep は -P 非対応のため grep に依存しない）。
# bash 3.2 互換のため正規表現は変数に入れてから =~ に渡す。
PAGE_ID=""

RE_PAGES='/pages/([0-9]+)'            # Pattern 1: /spaces/SPACE/pages/12345/...
RE_PAGEID='pageId=([0-9]+)'           # Pattern 2: ?pageId=12345
RE_REST='/rest/api/content/([0-9]+)'  # Pattern 3: /rest/api/content/12345

if [[ "$URL" =~ $RE_PAGES ]]; then
  PAGE_ID="${BASH_REMATCH[1]}"
elif [[ "$URL" =~ $RE_PAGEID ]]; then
  PAGE_ID="${BASH_REMATCH[1]}"
elif [[ "$URL" =~ $RE_REST ]]; then
  PAGE_ID="${BASH_REMATCH[1]}"
fi

if [ -z "$PAGE_ID" ]; then
  echo "ERROR: Could not extract page ID from URL: ${URL}" >&2
  echo "Supported URL formats:" >&2
  echo "  https://confluence.example.com/spaces/SPACE/pages/12345/Page+Title" >&2
  echo "  https://confluence.example.com/pages/viewpage.action?pageId=12345" >&2
  echo "  https://confluence.example.com/rest/api/content/12345" >&2
  exit 1
fi

echo "Fetching page ID: ${PAGE_ID}" >&2
exec bash "${SCRIPT_DIR}/fetch_confluence.sh" "$PAGE_ID" "$EXPAND"
