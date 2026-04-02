#!/bin/bash
# Confluence Page Fetcher
# Usage: fetch_confluence.sh <pageId> [expand_fields]
#
# Environment variables:
#   CONFLUENCE_PAT       - Personal Access Token (required)
#   CONFLUENCE_BASE_URL  - Base URL (required, e.g. https://confluence.example.com)

set -euo pipefail

PAGE_ID="${1:?Usage: fetch_confluence.sh <pageId> [expand_fields]}"
EXPAND="${2:-body.storage,version,space,ancestors}"
BASE_URL="${CONFLUENCE_BASE_URL:?ERROR: CONFLUENCE_BASE_URL environment variable is not set.}"

if [ -z "${CONFLUENCE_PAT:-}" ]; then
  echo "ERROR: CONFLUENCE_PAT environment variable is not set." >&2
  echo "Please set it: export CONFLUENCE_PAT=\"your-personal-access-token\"" >&2
  exit 1
fi

API_URL="${BASE_URL}/rest/api/content/${PAGE_ID}?expand=${EXPAND}"

HTTP_RESPONSE=$(curl -s -w "\n%{http_code}" \
  -H "Authorization: Bearer ${CONFLUENCE_PAT}" \
  -H "Accept: application/json" \
  -k \
  "${API_URL}")

HTTP_STATUS=$(echo "$HTTP_RESPONSE" | tail -1)
BODY=$(echo "$HTTP_RESPONSE" | sed '$d')

if [ "$HTTP_STATUS" -ne 200 ]; then
  echo "ERROR: HTTP ${HTTP_STATUS}" >&2
  case "$HTTP_STATUS" in
    401) echo "Authentication failed. Check your CONFLUENCE_PAT." >&2 ;;
    403) echo "Permission denied. You may not have access to this page." >&2 ;;
    404) echo "Page not found. Check if pageId=${PAGE_ID} is correct." >&2 ;;
    *)   echo "Unexpected error. Response: ${BODY}" >&2 ;;
  esac
  exit 1
fi

echo "$BODY"
