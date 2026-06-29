# Foxtamp Plugins

狐印プラグインマーケットプレイス — Claude Code にスキルを追加するプラグインを管理・配布するマーケットプレイスです。

## プラグイン一覧

| プラグイン | バージョン | 説明 |
|-----------|-----------|------|
| [confluence-plugin](./plugins/confluence-plugin/) | 1.0.0 | セルフホスト型 Confluence のページ取得・検索・探索 |
| [novel-writing-assistant](./plugins/novel-writing-assistant/) | 1.0.0 | 小説執筆支援（キャラ設定・世界観・構成・執筆・整合性チェック・出版出力） |
| [html-bookbinder](./plugins/html-bookbinder/) | 1.0.0 | 自己完結した単一HTMLドキュメントの製本・組版（複数HTMLの結合／長文の新規執筆・ダーク対応・任意PDF） |

## インストール

### 前提条件

- [Claude Code](https://claude.ai/code) がインストール済みであること

### 1. マーケットプレイスの登録

Claude Code のプロンプトで以下を実行します:

```
/plugin marketplace add Sinoa/claudecode-foxtamp-plugins
```

またはターミナルからサブコマンドで登録することもできます:

```bash
claude plugin marketplace add Sinoa/claudecode-foxtamp-plugins
```

ローカルでテストする場合:

```
/plugin marketplace add ./path/to/this/repo
```

### 2. プラグインのインストール

マーケットプレイス登録後、プラグインマネージャーからインストールできます:

```
/plugin install confluence-plugin@foxtamp-plugins
/plugin install novel-writing-assistant@foxtamp-plugins
/plugin install html-bookbinder@foxtamp-plugins
```

ターミナルから:

```bash
claude plugin install confluence-plugin@foxtamp-plugins
claude plugin install novel-writing-assistant@foxtamp-plugins
claude plugin install html-bookbinder@foxtamp-plugins
```

または対話的 UI を使用:

```
/plugin
```

**Discover** タブからプラグインを選択してインストールしてください。

### 3. プラグインの反映

インストール後、現在のセッションに反映するには:

```
/reload-plugins
```

各プラグインの環境変数や詳細な使い方は、プラグインごとの README を参照してください。

## チームでの利用

プロジェクトの `.claude/settings.json` にマーケットプレイスを追加すると、チームメンバーが自動的にプラグインを発見できます:

```json
{
  "extraKnownMarketplaces": {
    "foxtamp-plugins": {
      "source": {
        "source": "github",
        "repo": "Sinoa/claudecode-foxtamp-plugins"
      }
    }
  }
}
```

## リポジトリ構成

```
.claude-plugin/
  marketplace.json              # マーケットプレイスルート設定
plugins/
  <plugin-name>/
    .claude-plugin/
      plugin.json               # プラグインメタデータ
    skills/
      <skill-name>/
        SKILL.md                # スキル定義（トリガー条件・使用パターン）
        scripts/                # スキルの実装スクリプト
```

## プラグインの追加方法

新しいプラグインを追加するには、既存の `confluence-plugin` と同じ構成に従います:

1. `plugins/<plugin-name>/.claude-plugin/plugin.json` を作成
2. `plugins/<plugin-name>/skills/<skill-name>/SKILL.md` にスキル定義を記述
3. 必要に応じて `scripts/` にスクリプトを配置
4. `.claude-plugin/marketplace.json` の `plugins` 配列にエントリを追加

## マーケットプレイスの検証

```bash
claude plugin validate .
```

## ライセンス

zlib
