---
name: bookbind
description: >-
  長文・多セクションの「自己完結した単一HTMLドキュメント」（学習ガイド・レポート・マニュアル・設計書など）を
  高品質に製本・組版するスキル。外部依存ゼロで file:// やメール添付でもそのまま開ける1枚のHTMLを作る。
  2モード対応 ―― (A) 既存の複数HTML（章ごとのファイル等）を1枚に束ねる「製本」、(B) 長文を新規に書き起こす「執筆」。
  次のような依頼で使用すること: 「単一HTML」「1ファイルにまとめて」「1枚のHTMLに」「自己完結HTML」
  「オフラインで開けるHTML」「外部依存ゼロのHTML」「章立ての長いHTMLドキュメント」「複数のHTMLを1枚に束ねる」
  「HTMLを製本」「学習ガイド/レポート/手順書/設計書をHTML化」、または
  "single self-contained HTML" "bundle multiple HTML into one" "offline-readable HTML" "longform HTML document"
  "HTML book / booklet"。明示的に "single-file" と言われなくても、図やナビ付きの長いHTMLドキュメントを
  求めていれば拾うこと。テーマ自動ダーク/ライト・固定ナビ・章アンカー・印刷/任意PDF出力に対応。
  （単発のUIコンポーネントやWebアプリ雛形は web-artifacts-builder / frontend-design、配色トークン生成は
  theme-factory、既存PDFの読取は pdf、採用評価表は candidate-scorecard を使う。本スキルは「長文・多章を
  1枚のHTMLに綴じる」ことに特化する。）
version: 1.0.0
allowed-tools: Read, Write, Edit, Bash, Glob, Grep
---

# html-bookbinder — 自己完結・単一HTMLドキュメントの製本/執筆

長文・多セクションの **自己完結した単一HTML** を生成・組版する。成果物は外部依存ゼロ（CSS は1つの `<style>` にインライン、JS も `<script>` にインライン、図はインライン SVG、ラスタ画像は `data:` URI）。`file://` でもメール添付でもそのまま開ける。

組版ロジックは bundled スクリプトに同梱済み（毎回作り直さない）。`${CLAUDE_PLUGIN_ROOT}/scripts/build.mjs` を `config.json` で駆動する。

## いつ使うか（トリガー条件）

- 「複数のHTML（章ごとのファイル）を1枚にまとめたい / 束ねたい / 製本したい」
- 「学習ガイド・レポート・マニュアル・設計書を、オフラインで開ける単一HTMLにしたい」
- 「図やナビ付きの、章立ての長いHTMLドキュメントが欲しい」
- ダーク/ライト切替・固定ナビ・章アンカー・印刷/PDF を備えた読みやすい長文HTMLが要るとき

## 2つのモード

### A. 製本：複数HTMLを1枚に束ねる
章ごとに分かれた既存 HTML 群を、各ファイルの本文（既定 `<main>…</main>`）だけ抜き出して1枚に連結する。`config.pages[].source` にファイルを指定する。図の `<style>` スコープ化・文書間リンクのアンカー化が自動で効く。

### B. 執筆：長文を新規に書き起こす
本文 HTML を `config.pages[].html` に直接書く（または別ファイルに書いて `source` で指す）。製本と同じ config・同じスクリプトで処理できるので、A と B は**1つの config 内で混在可**（例: 表紙と付録はインライン、本編は既存ファイル）。

本文の書き方の規約（見出し階層・利用クラス・図のダーク追従・リンク）は **`references/authoring-guide.md`** に従う。

## bundled ビルド vs インライン直書きの判断

| 条件 | 手段 |
|---|---|
| 既存の複数HTMLを束ねる／SVG図のスコープ化が要る／印刷・PDF化したい／固定ナビ・テーマ切替が要る／章が多く章間アンカーがある | **bundled `build.mjs` を使う** |
| 短く単純な書き下ろし1枚（おおむね3セクション未満）・図のクラス衝突なし・PDF不要・凝った印刷不要 | Claude が**インライン直書き**で1ファイルを書いてもよい（テーマCSSを `<style>` に取り込む） |

迷ったら **bundled を選ぶ**（後から再ビルド・PDF化・テーマ切替が効く）。

## クイックスタート

1. `config.json` を作る（`references/config.example.json` を雛形にコピーして編集）。製本なら `pages[].source` に各 HTML、執筆なら `pages[].html` に本文を書く。各ページに一意な `id`（ページ内アンカー）と `nav`（ナビ表示名）を付ける。
2. ビルド（HTML のみ。依存ゼロ・node だけで動く）:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/build.mjs" config.json
   ```

3. 確認: 出力 HTML をブラウザで開く（検証手順は後述）。
4. （任意）PDF も出す:

   ```bash
   npm i puppeteer-core          # 一度だけ。作業ディレクトリで
   export CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
   node "${CLAUDE_PLUGIN_ROOT}/scripts/build.mjs" config.json --pdf
   ```

CLI オプション: `--pdf`（PDF も出力）, `--print`（print 用 HTML も書き出す）, `--quiet`（警告以外を抑制）, `--help`。

## config.json スキーマ

```jsonc
{
  "title": "ドキュメント名",          // <title>・ナビのブランド既定値
  "lang": "ja",                       // <html lang>
  "footer": "フッタ文（任意）",
  "output": {
    "html":      "dist/out.html",     // 既定 dist/document.html
    "printHtml": "dist/out.print.html",// 既定: html から派生
    "pdf":       "dist/out.pdf"        // 既定: html から派生
  },
  "theme": {
    "css": "${CLAUDE_PLUGIN_ROOT}/assets/themes/document.css", // 既定。独自テーマは相対/絶対パス可
    "default": "auto",                // auto(OS追従+保存) | light | dark
    "toggle": true                    // 右上にダーク/ライト切替ボタンを注入
  },
  "content": {
    "bodySelector": "main",           // 製本時に本文を抜く要素（main|article|body 等）
    "scopeSvgStyles": true,           // 図の <style> を #fig-… にスコープ化（章跨ぎ衝突防止）
    "rewriteLinks": true              // 文書間リンク foo.html → #id
  },
  "nav": { "brand": "短い名", "coverId": "cover", "auto": true }, // auto: nav 付き pages から自動生成
  "pages": [
    { "id": "cover", "nav": "表紙", "html": "<h1>…</h1>…" },     // 執筆: インライン本文
    { "id": "ch01",  "nav": "①導入", "source": "src/ch01.html" } // 製本: 既存HTMLから抽出
  ],
  "pdf": {                            // すべて既定値あり
    "format": "A4", "printBackground": true, "outline": true,
    "tagged": true, "preferCSSPageSize": true, "chromePathEnv": "CHROME_PATH"
  }
}
```

- 各 `page` は `source`（ファイル）か `html`（インライン本文）の**いずれか一方**。`id` は英字始まりの英数/`-`/`_`、ページ内で一意。
- `${CLAUDE_PLUGIN_ROOT}` トークンは展開される。bundled テーマをそのまま使うなら `theme` は省略してよい（既定で `document.css`）。

## ワークフロー（製本）

1. 対象 HTML 群を把握（章の順序は glob に頼らず **config の `pages` 配列で固定**する）。
2. 各ソースに安定した `id`（`ch01` 等）と `nav` ラベルを割り当て、`config.json` の `pages[].source` に**順番どおり**並べる。
3. `bodySelector` を確認（既定 `main`。ソースが `<article>` 中心ならそれに変更）。
4. `node "${CLAUDE_PLUGIN_ROOT}/scripts/build.mjs" config.json` でビルド。
5. **警告を読む**: 「文書間リンクが対象に無い」「図の `<style>` をスコープ化skip」等が出たら原因に対処（authoring-guide 参照）。
6. 検証手順でブラウザ確認。

## ワークフロー（新規執筆）

1. 章立てを決め、各章を `pages[].html` に本文だけ書く（`<h1>` から始める。`<head>` や `<body>` ラッパは不要）。
2. 図はインライン SVG（`<figure class="fig">`）、章間リンクは `href="#<id>"` か `href="<id>.html"`。
3. テーマ提供クラス（`.note/.warn/.tip/.card/.lead/.math/details.qa/table` 等）を活用（authoring-guide）。
4. ビルド・検証は製本と同じ。

## テーマと同梱アセット

- 既定テーマ `assets/themes/document.css`: CSS 変数ベース。ライト/ダークの色は `light-dark()` 関数で1か所に集約し、`color-scheme: light dark` で OS 追従。`:root[data-theme="light"|"dark"]` の `color-scheme` 上書きで手動固定に対応。`@media print` と `@page { size:A4 }` を内蔵。
- `assets/theme.js`: ナビ右端に切替ボタンを注入し `localStorage('theme')` に永続。`theme.toggle:true` 時に build がインライン化。
- ちらつき防止: `theme.default:"auto"` またはトグル有効時、`<head>` 内で保存テーマを初回描画前に適用するスクリプトが入る。
- 配色を変えたい場合は `document.css` をコピーして変数値を編集し、`theme.css` でそれを指す。

## PDF出力（任意・opt-in）

- HTML 生成は **puppeteer 非依存**。PDF だけが `puppeteer-core` ＋ システム Chrome を要する。
- 手順: 作業ディレクトリで `npm i puppeteer-core` → `CHROME_PATH`（または `config.pdf.chromePath`）にシステム Chrome を指定 → `--pdf` 付きでビルド。
- 未導入で `--pdf` を付けても **HTML は正常に生成**され、PDF 部分だけ「`npm i puppeteer-core` が必要」と案内される。
- PDF はビューアとは別の **print 用 HTML（light 固定）** をレンダリングするので暗色が紙に焼き付かない。`outline:true` で見出しからしおりを生成、`@page` で A4 余白。

## 検証手順

ビルド後、生成 HTML を grep で構造チェック（読み取りのみ）:

```bash
OUT=dist/out.html
grep -c 'class="chapter"' "$OUT"                         # セクション数 == pages.length
grep -oE 'id="[^"]+"' "$OUT" | sort | uniq -d            # id 重複なし（出力が空ならOK）
grep -nE 'href="[^"#]*\.html(#|")' "$OUT"                # 残存文書間リンク（外部URL以外が出たら要対処）
grep -nE '<link[^>]+stylesheet|<script[^>]+src=' "$OUT"  # 外部参照なし（空＝自己完結）
grep -c "localStorage.getItem('theme')" "$OUT"           # テーマ初期化（auto モード時）
grep -c 'id="fig-' "$OUT"                                # SVG スコープ化の付与数
```

ブラウザ確認（拡張は file:// をブロックし得るので HTTP 配信して開く）:

```bash
python3 -m http.server -d dist 8000   # → http://localhost:8000/out.html
```

確認チェックリスト:
- [ ] 単一ファイルで全セクション表示（ネットワーク切断でも崩れない）。
- [ ] 固定ナビの各リンクで該当セクションへジャンプ。見出しがナビ下に隠れない。
- [ ] ダーク/ライトのトグルが効き、リロード後も維持。OS のカラースキーム変更に追従（未手動指定時）。
- [ ] 章をまたぐ同名クラスの SVG 図が相互に色崩れしない。
- [ ] ブラウザ印刷プレビュー: 地色白・背景塗りが印字・章ごと改ページ・図/コード/表が途中分断されない・ダークが固定化されていない。
- [ ] （PDF時）`outline` でしおりが付き、A4 余白が反映。

> スクリーンショット撮影時の注意: navigate/click 直後はレイアウト確定前を捉えることがある。1tick スクロールしてから撮り直す。

## エッジケースと注意点

- **SVG `<style>` が `@`規則/ネストを含む** → スコープ化を skip し警告。当該図のクラス名が他章と衝突し得る。図ごとにユニークなクラス名にするか、インライン属性で塗る（authoring-guide）。
- **`bodySelector` の一致が 0 個/複数** → 0 個はファイル名付きエラー（`bodySelector` 見直し）、複数は先頭採用＋警告。
- **ソース `<head>` 内の style/script は失われる** → 共有テーマへ寄せるか本文内に inline。
- **外部相対リンク/画像（`../img/…`）は単一ファイルで解決しない** → 画像はインライン SVG か `data:` URI に。絶対URL（`http(s)://`）は外部依存として残る。
- **深い文書間リンク** → 変換はセクション頭に丸まる。細かい飛び先には本文に明示 `id` を振り `href="#その id"` を直接書く。

## 他スキルとの違い

- **web-artifacts-builder / frontend-design**: React/Tailwind の複雑アプリ・UI 雛形・美的方針。単純な単一HTML長文ドキュメントは対象外 → 本スキル。
- **theme-factory**: 既存成果物への配色テーマ適用のみ。
- **pdf**: 既存 PDF の操作・読取。HTML→PDF を内蔵する本スキルとは別。
- **candidate-scorecard**: 自己完結HTMLだが「採用評価スコアカード」固定用途。
- 本スキルの独自領域 = **長文・多セクション・自己完結の単一HTMLドキュメントの組版（＋任意でPDF化）**。
