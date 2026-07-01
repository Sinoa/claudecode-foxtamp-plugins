#!/bin/bash
# Confluence Page Fetcher
# Usage: fetch_confluence.sh <pageId> [expand_fields]
#
# Credentials are loaded from ~/.confluence/credentials (if present),
# otherwise from the environment:
#   CONFLUENCE_PAT       - Personal Access Token (required)
#   CONFLUENCE_BASE_URL  - Base URL (required, e.g. https://confluence.example.com)

set -euo pipefail

PAGE_ID="${1:?Usage: fetch_confluence.sh <pageId> [expand_fields]}"
EXPAND="${2:-body.storage,version,space,ancestors}"

# 認証情報を ~/.confluence/credentials から読み込む（存在すれば）
CRED_FILE="${HOME}/.confluence/credentials"
if [ -f "$CRED_FILE" ]; then
  # shellcheck source=/dev/null
  source "$CRED_FILE"
fi

BASE_URL="${CONFLUENCE_BASE_URL:?ERROR: CONFLUENCE_BASE_URL is not set. Add it to ~/.confluence/credentials}"

if [ -z "${CONFLUENCE_PAT:-}" ]; then
  echo "ERROR: CONFLUENCE_PAT is not set." >&2
  echo "Add it to ~/.confluence/credentials (see plugin README)." >&2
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
