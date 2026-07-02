# Confluence Plugin

セルフホスト型 Confluence からページの取得・検索・探索を行う Claude Code プラグインです。

## 機能

- **URL 指定取得** — Confluence の URL を渡すとページ ID を自動抽出してコンテンツを取得
- **キーワード検索** — CQL（Confluence Query Language）によるタイトル・全文検索
- **ページツリー探索** — 子ページ一覧の取得、ドキュメント構造の把握
- **スペース操作** — スペース一覧・スペース内ページ一覧の取得
- **添付ファイル** — ページの添付ファイル一覧取得・ダウンロード

## 認証情報

認証情報は `~/.confluence/credentials` に記述する。スキル・スクリプトは実行時にこのファイルを読み込む（ファイルが無い場合は同名の環境変数にフォールバック）。

| 変数名 | 必須 | 説明 |
|--------|------|------|
| `CONFLUENCE_BASE_URL` | Yes | Confluence のベース URL（例: `https://confluence.example.com`） |
| `CONFLUENCE_PAT` | Yes | Personal Access Token（Bearer 認証） |
| `CONFLUENCE_VERIFY_TLS` | No | `1` で TLS 証明書検証を有効化（既定は自己署名許可 `-k`） |

```bash
mkdir -p ~/.confluence
cat > ~/.confluence/credentials << 'EOF'
CONFLUENCE_BASE_URL="https://confluence.example.com"
CONFLUENCE_PAT="your-personal-access-token"
EOF
chmod 600 ~/.confluence/credentials
```

## 依存ツール

- `curl` — HTTP クライアント（既定で自己署名証明書対応: `-k`。`CONFLUENCE_VERIFY_TLS=1` で検証有効化）
- `jq` — JSON パーサー（推奨、なくても動作可能）
- `bash` 3.2+ — macOS 標準 bash で動作（URL 解析は bash 組み込み正規表現。GNU grep 等の追加導入は不要）

## 使い方

### Claude Code から自動的に使用される場合

プラグインをインストールすると、以下のようなプロンプトで自動的にトリガーされます:

- 「この Confluence ページを参照して: https://...」
- 「Confluence で○○について調べて」
- 「このページの子ページも見て」

### スクリプトを直接実行する場合

```bash
# ページ ID を指定して取得
plugins/confluence-plugin/skills/confluence-reader/scripts/fetch_confluence.sh <pageId>

# URL を指定して取得（ページ ID 自動抽出）
plugins/confluence-plugin/skills/confluence-reader/scripts/fetch_by_url.sh <confluence_url>
```

対応する URL パターン:

| パターン | 例 |
|----------|-----|
| `/spaces/{spaceKey}/pages/{pageId}/{title}` | `https://confluence.example.com/spaces/DEV/pages/12345/Page+Title` |
| `/pages/viewpage.action?pageId={pageId}` | `https://confluence.example.com/pages/viewpage.action?pageId=12345` |
| `/rest/api/content/{pageId}` | `https://confluence.example.com/rest/api/content/12345` |

## スキル構成

```
skills/
  confluence-reader/
    SKILL.md                # スキル定義・トリガー条件・API使用パターン
    scripts/
      fetch_confluence.sh   # ページ ID 指定での取得
      fetch_by_url.sh       # URL 指定での取得（ID 自動抽出）
```

## エラーハンドリング

| HTTP ステータス | 原因 | 対処 |
|----------------|------|------|
| 401 | 認証失敗 | `CONFLUENCE_PAT` の有効期限・正誤を確認 |
| 403 | 権限不足 | 該当ページ/スペースへのアクセス権を確認 |
| 404 | ページ未発見 | ページ ID・スペースキーの正誤を確認 |
| 400 | CQL 構文エラー | CQL の構文・エスケープを見直す |
