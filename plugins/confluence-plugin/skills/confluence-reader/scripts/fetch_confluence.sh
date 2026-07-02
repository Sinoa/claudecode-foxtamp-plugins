#!/bin/bash
# Confluence Page Fetcher
# Usage: fetch_confluence.sh <pageId> [expand_fields]
#
# Credentials are loaded from ~/.confluence/credentials (if present),
# otherwise from the environment:
#   CONFLUENCE_PAT        - Personal Access Token (required)
#   CONFLUENCE_BASE_URL   - Base URL (required, e.g. https://confluence.example.com)
#   CONFLUENCE_VERIFY_TLS - Set to 1 to enable TLS certificate verification
#                           (default: verification disabled via -k, for self-signed certs)

set -euo pipefail

PAGE_ID="${1:?Usage: fetch_confluence.sh <pageId> [expand_fields]}"
EXPAND="${2:-body.storage,version,space,ancestors}"

# bash 3.2 互換のため正規表現は変数に入れてから =~ に渡す
RE_NUM='^[0-9]+$'
if ! [[ "$PAGE_ID" =~ $RE_NUM ]]; then
  echo "ERROR: pageId must be numeric: ${PAGE_ID}" >&2
  exit 1
fi

# 認証情報を ~/.confluence/credentials から読み込む（存在すれば）
CRED_FILE="${HOME}/.confluence/credentials"
if [ -f "$CRED_FILE" ]; then
  # source でシェル実行されるファイルなので、group/other にビットが立っていたら注意を促す
  # （GNU stat は -c、BSD/macOS stat は -f。取得できない環境では黙ってスキップ）
  PERMS="$(stat -c '%a' "$CRED_FILE" 2>/dev/null || stat -f '%Lp' "$CRED_FILE" 2>/dev/null || echo '')"
  case "$PERMS" in
    '' | *00) : ;;
    *) echo "WARNING: ${CRED_FILE} is accessible by group/other (permissions: ${PERMS}). Recommend: chmod 600 ${CRED_FILE}" >&2 ;;
  esac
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

# 既定は自己署名証明書を許可（-k）。CONFLUENCE_VERIFY_TLS=1 で証明書検証を有効化する。
TLS_OPT="-k"
if [ "${CONFLUENCE_VERIFY_TLS:-0}" = "1" ]; then
  TLS_OPT=""
fi

# Authorization ヘッダは -K -（stdin から読む curl 設定）で渡す。コマンドライン引数に
# トークンを載せると、実行中に ps 経由で他プロセスから見えるため。
HTTP_RESPONSE=$(printf 'header = "Authorization: Bearer %s"\n' "${CONFLUENCE_PAT}" \
  | curl -sS -K - \
      -w "\n%{http_code}" \
      -H "Accept: application/json" \
      --max-time 30 \
      ${TLS_OPT} \
      "${API_URL}") || {
  echo "ERROR: Request to ${API_URL} failed (network/TLS error, see curl message above)." >&2
  exit 1
}

HTTP_STATUS=$(echo "$HTTP_RESPONSE" | tail -1)
BODY=$(echo "$HTTP_RESPONSE" | sed '$d')

RE_2XX='^2[0-9][0-9]$'
if ! [[ "$HTTP_STATUS" =~ $RE_2XX ]]; then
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
