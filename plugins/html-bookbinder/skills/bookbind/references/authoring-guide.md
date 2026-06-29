# 本文HTML 執筆ガイド（html-bookbinder）

`build.mjs` が各ページの本文を 1 枚に連結するときの前提と、図・テーマ・リンクで崩れないための書き方をまとめる。製本（既存HTMLの `source`）でも新規執筆（インライン `html`）でも同じ規約が効く。

## 本文の取り出し範囲

- 製本モード（`page.source`）は、ソース HTML から `content.bodySelector`（既定 `main`）の**中身だけ**を抜き出す。つまり `<main>…</main>` の内側が本文。
- ソースの `<head>` 内 `<style>` / `<script>`、`<header>` / `<footer>` 等は**取り込まれない**。ページ固有のスタイルは次のいずれかにする:
  - 共有テーマ（`assets/themes/document.css`）の変数・クラスに寄せる（推奨）。
  - どうしても必要なら本文内に `<style>` を置く（ただしグローバルに効くので衝突注意）。
- `<main>` が無いソースは `content.bodySelector` を `article` や `body` に変更する。`body` 指定かつ要素が無い断片HTMLは全体を本文として扱う。

## セクションと見出し階層

- 各ページは `<section class="chapter" id="<page.id>">` で包まれる。`page.id` がページ内アンカー（`#<id>`）になる。
- 本文の最上位見出しは `<h1>`、以下 `<h2>`→`<h3>`→`<h4>` と素直に下る。テーマが見出しの体裁・`scroll-margin`（固定ナビ下に隠れない量）を当てる。
- 章の冒頭の副題は `<p class="subtitle">…</p>`。

## 利用できる主なクラス（テーマ提供）

| 用途 | 書き方 |
|---|---|
| 注記 / 警告 / ヒント | `<div class="note">` / `<div class="warn">` / `<div class="tip">` |
| カード | `<div class="card">…</div>` |
| リード文 | `<div class="lead">…</div>` |
| 数式（等幅・整形済み） | `<div class="math">…</div>` |
| 折りたたみ（答えを隠す等） | `<details class="qa"><summary>問</summary><div class="ans">答</div></details>` |
| 図 | `<figure class="fig"><svg …>…</svg><figcaption>…</figcaption></figure>` |
| コード | `<pre><code>…</code></pre>`（`<code>` 単体はインライン） |
| 控えめな文字色 | `class="muted"` |

表は素の `<table><thead><tbody>` で縞・枠が付く。

## リンク

- 文書間リンクは `rewriteLinks` が自動でページ内アンカーへ変換する:
  - 製本: ソースのファイル名（`href="ch02-main.html"`）→ そのページの `#<id>`。
  - 執筆: `href="<id>.html"` でも、直接 `href="#<id>"` でもよい。
- 変換はセクション単位アンカーへ向く（章内の細かい `#fragment` は章頭に丸められる）。深いリンクが要るなら本文に明示の `id` を振り、`href="#その id"` を直接書く。
- `http(s)://` などの絶対URLは外部リンクとして**そのまま**残る（オフライン単一ファイルでは外部依存になる点に注意）。
- 画像など外部相対参照（`../img/foo.png`）は解決しない。完全自己完結が要件なら画像は**インライン SVG** か **data: URI**（`<img src="data:image/png;base64,…">`）にする。

## 図（インライン SVG）のテーマ追従

図は `<figure class="fig">` 内のインライン SVG で描く（外部画像を作らない）。ダーク/印刷で破綻させないコツ:

1. **章をまたぐ `<style>` クラス名の衝突**は `build.mjs` が自動で防ぐ。各 `<svg>` に一意 id（`fig-<sectionId>-<n>`）を付け、その `<style>` 内セレクタを `#fig-… .cls` へスコープ化する。
   - 前提: SVG の `<style>` は**フラットなルール列**（`@media` や CSS ネストを含まない）。`@`規則やネストを検出した図はスコープ化を**スキップ**し警告する（その図だけ短いクラス名が他章と衝突し得る）。回避策: 図ごとにユニークなクラス名を使うか、`<style>` を使わずインライン属性で塗る。
2. **ダーク同化**は2系統:
   - **CSS変数で指定（推奨・確実）**: 図の色を `var(--fig-*)` で指定すると、ライト/ダークの両方で確実に追従する。例 `<rect fill="var(--fig-soft)"/>`、テキストは `fill="var(--fig-ink)"`。テーマが用意する図用変数: `--fig-bg --fig-box --fig-soft --fig-soft2 --fig-faint --fig-ink --fig-head --fig-sub --fig-line --fig-line2 --fig-line3`。
   - **インライン属性で塗る（手軽・限定的）**: `fill="#ffffff"` / `stroke="#94a3b8"` 等は、テーマの属性セレクタが拾って暗トーンへ写像する。**ただし写像されるのは `document.css` に列挙された“小文字hex”の中立色だけ**（`#ffffff`/`#fff`/`#f1f5f9` …）。大文字 `#FFFFFF` や列挙外の色（`#fafafa` 等）は**マッチせずダークで明色のまま残る**ので、確実性が要るなら上の `var(--fig-*)` を使うこと。
   - `<style>` クラスで `fill:#ffffff` のように**固定色**を書くと、スコープ化はされるがダークには追従しない（属性セレクタはクラス由来の塗りにマッチしないため）。ダーク追従が要るならクラス内でも `var(--fig-*)` を使う。
3. テキストのフォントはテーマが `.fig svg text` に当てるので、SVG 側で指定しなくてよい。

## 印刷 / PDF を見据える

- テーマの `@media print` が、地色を白に・背景塗りを強制印字（`print-color-adjust: exact`）・章ごと改ページ・図表/コードの分断禁止を行う。
- 「途中で割れたくない」かたまりは上記クラス（`figure.fig` `pre` `.card` `.note` `table` 等）に載せておくと `break-inside: avoid` が効く。
- PDF はビューア用とは別に **print 用 HTML（`data-theme="light"` 固定）** をレンダリングするので、ダークのまま紙に焼き付くことはない。

## チェックリスト（崩れの早期発見）

- [ ] 各ページ本文の最上位が `<h1>` から始まる。
- [ ] 図は `<figure class="fig">` 内のインライン SVG。外部画像ファイルを作っていない。
- [ ] ダーク追従させたい図は、インライン `fill=`/`stroke=` 属性か `var(--fig-*)` で塗っている。
- [ ] 章をまたぐ図の `<style>` は `@media`/ネストを含まない（含むなら警告を確認）。
- [ ] 文書間リンクは相対 `.html` か `#id`。深いリンクには明示 `id` を振った。
- [ ] 完全オフラインが要件なら、外部画像・外部 CSS/JS・絶対URL依存が無い。
