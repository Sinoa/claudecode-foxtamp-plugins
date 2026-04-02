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
PAGE_ID=""

# Pattern 1: /spaces/SPACE/pages/12345/...
if echo "$URL" | grep -qoP '/pages/\d+'; then
  PAGE_ID=$(echo "$URL" | grep -oP '/pages/\K\d+')
fi

# Pattern 2: ?pageId=12345
if [ -z "$PAGE_ID" ] && echo "$URL" | grep -qoP 'pageId=\d+'; then
  PAGE_ID=$(echo "$URL" | grep -oP 'pageId=\K\d+')
fi

# Pattern 3: /rest/api/content/12345
if [ -z "$PAGE_ID" ] && echo "$URL" | grep -qoP '/rest/api/content/\d+'; then
  PAGE_ID=$(echo "$URL" | grep -oP '/rest/api/content/\K\d+')
fi

if [ -z "$PAGE_ID" ]; then
  echo "ERROR: Could not extract page ID from URL: ${URL}" >&2
  echo "Supported URL formats:" >&2
  echo "  https://confluence.example.com/spaces/SPACE/pages/12345/Page+Title" >&2
  echo "  https://confluence.example.com/pages/viewpage.action?pageId=12345" >&2
  exit 1
fi

echo "Fetching page ID: ${PAGE_ID}" >&2
exec bash "${SCRIPT_DIR}/fetch_confluence.sh" "$PAGE_ID" "$EXPAND"
