# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## プロジェクト概要

Claude Codeプラグインマーケットプレイス。Claude Codeにスキル（Confluenceアクセス等）を追加するプラグインを管理・配布する。

## アーキテクチャ

```
Marketplace (.claude-plugin/marketplace.json)
  └── Plugin (plugins/<plugin-name>/.claude-plugin/plugin.json)
        ├── Skill (plugins/<plugin-name>/skills/<skill-name>/SKILL.md)
        │     ├── scripts/     … スキル付属スクリプト（confluence-plugin は Bash）
        │     └── references/  … スキルが参照する資料・テンプレート
        ├── scripts/           … プラグイン共通スクリプト（html-bookbinder は Node.js .mjs）
        ├── assets/            … 同梱アセット（テーマCSS/JS 等）
        └── agents/            … サブエージェント定義（novel-writing-assistant）
```

- **marketplace.json**: プラグイン一覧を宣言するマーケットプレイスルート設定
- **plugin.json**: 各プラグインのメタデータ（名前、説明、バージョン）
- **SKILL.md**: スキルの定義・トリガー条件・使用パターンをYAMLフロントマター付きMarkdownで記述
- **scripts/**: スキルの実装（Bash または Node.js。SKILL.md からは `${CLAUDE_PLUGIN_ROOT}` 経由で参照する）

## プラグイン追加手順

新規プラグインは既存の`confluence-plugin`と同じ構成に従う：

1. `plugins/<plugin-name>/.claude-plugin/plugin.json` を作成（name, description, version）
2. `plugins/<plugin-name>/skills/<skill-name>/SKILL.md` にスキル定義を記述
3. 必要に応じて `scripts/`（Bash/Node.js）、`references/`、`agents/` を配置
4. `.claude-plugin/marketplace.json` の `plugins` 配列にエントリを追加

## 認証情報（confluence-plugin）

認証情報は `~/.confluence/credentials` に記述する。スクリプトが実行時に `source` で読み込む（ファイルが無い場合は同名の環境変数にフォールバック）:

```bash
mkdir -p ~/.confluence
cat > ~/.confluence/credentials << 'EOF'
CONFLUENCE_BASE_URL="https://confluence.example.com"
CONFLUENCE_PAT="your-personal-access-token"
EOF
chmod 600 ~/.confluence/credentials
```

| 変数名 | 必須 | 説明 |
|--------|------|------|
| `CONFLUENCE_BASE_URL` | Yes | ConfluenceベースURL（例: `https://confluence.example.com`） |
| `CONFLUENCE_PAT` | Yes | Confluence Personal Access Token（Bearer認証） |
| `CONFLUENCE_VERIFY_TLS` | No | `1` でTLS証明書検証を有効化（既定は自己署名許可 `-k`） |

## スクリプト実行

```bash
# ページIDで取得
plugins/confluence-plugin/skills/confluence-reader/scripts/fetch_confluence.sh <pageId> [expand_fields]

# URLから取得（ページID自動抽出）
plugins/confluence-plugin/skills/confluence-reader/scripts/fetch_by_url.sh <confluence_url> [expand_fields]
```

## 依存ツール

- `curl` — HTTPクライアント（既定で自己署名証明書対応: `-k`。`CONFLUENCE_VERIFY_TLS=1` で検証有効化）
- `jq` — JSONパーサー（任意・推奨）
- `bash` 3.2+ — スクリプトはmacOS標準bashで動作（URL解析は組み込み正規表現を使用し、GNU grep等の追加ツールは不要）
- `node` — html-bookbinder のビルドスクリプト実行に使用
