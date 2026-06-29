# HTML Bookbinder

長文・多セクションの **自己完結した単一HTMLドキュメント**（学習ガイド・レポート・マニュアル・設計書など）を、高品質に製本・組版する Claude Code プラグインです。成果物は外部依存ゼロ。CSS は 1 つの `<style>` に、JS は `<script>` にインライン、図はインライン SVG なので、`file://` でもメール添付でもそのまま開けます。

## 機能

| スキル | コマンド | 説明 |
|--------|---------|------|
| 製本 / 執筆 | `/bookbind` | 複数HTMLを1枚に束ねる「製本」、または長文を一から書き起こす「執筆」。テーマ自動ダーク/ライト・固定ナビ・章アンカー・印刷/任意PDF対応 |

### 2つのモード

- **A. 製本** — 章ごとに分かれた既存 HTML 群の本文（既定 `<main>`）を抜き出し、1 枚に連結。図の `<style>` スコープ化・文書間リンクのアンカー化が自動。
- **B. 執筆** — 本文 HTML を `config` に直接書いて新規に組版。A と B は 1 つの `config` 内で混在可能。

## 使い方

### 1. config を用意

`skills/bookbind/references/config.example.json` を雛形にコピーして編集します。各ページに一意な `id`（ページ内アンカー）と `nav`（ナビ表示名）を付け、製本なら `source`、執筆なら `html` を指定します。

### 2. ビルド（HTML のみ・依存ゼロ）

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/build.mjs" config.json
```

`node` だけで動きます（外部 npm 依存なし）。

### 3. （任意）PDF も出力

PDF 出力のときだけ `puppeteer-core` ＋ システム Chrome が必要です:

```bash
npm i puppeteer-core
export CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
node "${CLAUDE_PLUGIN_ROOT}/scripts/build.mjs" config.json --pdf
```

未導入で `--pdf` を付けても HTML は正常に生成され、PDF 部分だけ案内が出ます。

### Claude Code から自動的に使用される場合

以下のようなプロンプトで自動的にトリガーされます:

- 「複数のHTMLを1枚にまとめて」「自己完結HTMLにして」→ 製本
- 「章立ての長いHTMLドキュメントを作って」「オフラインで開けるレポートを」→ 執筆
- 「学習ガイド/マニュアルをHTML化して」→ 製本/執筆

## CLI オプション

| オプション | 説明 |
|-----------|------|
| `--pdf` | PDF も出力（要 `npm i puppeteer-core` ＋ システム Chrome） |
| `--print` | print 用 HTML も書き出す（`--pdf` 時は自動） |
| `--quiet` | 警告以外の出力を抑制 |
| `--help` | 使い方を表示 |

## プラグイン構成

```
html-bookbinder/
├── .claude-plugin/plugin.json
├── package.json                    # type:module, optionalDependencies:{puppeteer-core}
├── skills/bookbind/
│   ├── SKILL.md                    # スキル定義・トリガー・ワークフロー
│   └── references/
│       ├── config.example.json     # 製本＋執筆 混在のフル例
│       └── authoring-guide.md      # 本文HTMLの書き方規約（図/テーマ/リンク）
├── scripts/
│   ├── build.mjs                   # CLI エントリ
│   └── lib/
│       ├── config.mjs              # config 読込・検証・パス解決
│       ├── assemble.mjs            # 共有組版コア（本文抽出・SVGスコープ化・リンク書換え）
│       ├── shell.mjs               # viewer/print シェル・ナビ生成
│       └── pdf.mjs                 # puppeteer-core 駆動（動的import専用）
└── assets/
    ├── themes/document.css         # 既定テーマ（ライト/ダーク・印刷・@page）
    └── theme.js                    # ダーク/ライト切替トグル
```

## config スキーマ（要点）

| キー | 既定 | 説明 |
|------|------|------|
| `title` / `lang` / `footer` | `Document` / `ja` / なし | 文書メタ |
| `output.html` / `.printHtml` / `.pdf` | `dist/document.html` ほか | 出力先 |
| `theme.css` | bundled `document.css` | 配色テーマ（コピーして変数編集で差し替え可） |
| `theme.default` | `auto` | `auto`(OS追従+保存) / `light` / `dark` |
| `theme.toggle` | `true` | ダーク/ライト切替ボタン注入 |
| `content.bodySelector` | `main` | 製本時に本文を抜く要素 |
| `content.scopeSvgStyles` | `true` | 図の `<style>` を `#fig-…` にスコープ化 |
| `content.rewriteLinks` | `true` | 文書間リンク `foo.html` → `#id` |
| `nav.auto` | `true` | `nav` 付き pages からナビ自動生成 |
| `pages[]` | （必須） | 各 `{ id, nav, source | html }` |
| `pdf.*` | A4/印字/しおり等 | PDF オプション |

詳細な本文の書き方は [`skills/bookbind/references/authoring-guide.md`](./skills/bookbind/references/authoring-guide.md) を参照してください。

## 依存ツール

- `node`（HTML 生成。外部 npm 依存なし）
- `puppeteer-core`（**PDF 出力時のみ**・`optionalDependencies`）＋ システム Chrome/Chromium
- 検証用に `python3`（`-m http.server`）、`grep`

## ライセンス

zlib
