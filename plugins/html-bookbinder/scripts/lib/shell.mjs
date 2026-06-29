// viewer 用（テーマ切替つき閲覧 HTML）と print 用（PDF 向け light 固定）のシェルを生成。
// build-html.mjs / build-pdf.mjs（参照実装）の一般化版。

// インライン <script> 終端の誤閉じを防ぐ（JS 文字列内に "</script" があっても安全に）。
function guardScript(js) {
  return js.replace(/<\/(script)/gi, '<\\/$1');
}

function escAttr(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function escHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// 固定ナビ HTML。items が空ならブランドのみ。
export function renderNav({ brand, coverId, items }) {
  const brandHref = coverId ? `#${coverId}` : '#';
  const links = (items || [])
    .map((it) => `      <a href="#${it.id}">${escHtml(it.label)}</a>`)
    .join('\n');
  const navlinks = links ? `\n    <div class="navlinks">\n${links}\n    </div>` : '';
  return `<nav class="topnav">
    <a class="brand" href="${brandHref}">${escHtml(brand)}</a>${navlinks}
</nav>`;
}

// 閲覧用の自己完結 HTML。
//   themeDefault: "auto" → data-theme 固定せず、保存テーマ/OS 設定に追従（ちらつき防止スクリプト付き）
//                 "light"/"dark" → その値を固定
//   toggle:      true → theme.js をインライン化（右上に切替ボタン）
export function renderViewerHtml({ title, lang, css, themeJs, navHtml, sectionsHtml, footer, themeDefault, toggle }) {
  const auto = themeDefault === 'auto';
  const htmlAttr = auto ? '' : ` data-theme="${escAttr(themeDefault)}"`;
  const flicker = auto
    ? `\n<script>try{var t=localStorage.getItem('theme');if(t)document.documentElement.setAttribute('data-theme',t);}catch(e){}</script>`
    : '';
  const toggleScript = toggle ? `\n<script>\n${guardScript(themeJs)}\n</script>` : '';
  const footerHtml = footer ? `\n<footer>\n  ${escHtml(footer)}\n</footer>` : '';

  return `<!DOCTYPE html>
<html lang="${escAttr(lang)}"${htmlAttr}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escHtml(title)}</title>${flicker}
<style>
${css}
</style>
</head>
<body>
${navHtml}
<main>
${sectionsHtml}
</main>${footerHtml}${toggleScript}
</body>
</html>
`;
}

// PDF 用の自己完結 HTML。data-theme="light" 固定・localStorage 非参照・画面クロムなし
// （暗色が紙へ焼き付かない／@media print と組み合わせて整版）。
export function renderPrintHtml({ title, lang, css, sectionsHtml }) {
  return `<!DOCTYPE html>
<html lang="${escAttr(lang)}" data-theme="light">
<head>
<meta charset="utf-8">
<title>${escHtml(title)}</title>
<style>
${css}
</style>
</head>
<body>
<main>
${sectionsHtml}
</main>
</body>
</html>
`;
}
