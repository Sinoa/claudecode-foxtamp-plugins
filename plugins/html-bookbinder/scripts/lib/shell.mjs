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
// id は config 側で検証済みだが、属性に埋め込むので念のため escAttr で多重防御する。
export function renderNav({ brand, coverId, items }) {
  const brandHref = coverId ? `#${escAttr(coverId)}` : '#';
  const links = (items || [])
    .map((it) => `      <a href="#${escAttr(it.id)}">${escHtml(it.label)}</a>`)
    .join('\n');
  const navlinks = links ? `\n    <div class="navlinks">\n${links}\n    </div>` : '';
  return `<nav class="topnav">
    <a class="brand" href="${brandHref}">${escHtml(brand)}</a>${navlinks}
</nav>`;
}

// viewer / print 共通の自己完結ドキュメント骨格。差分（html属性・head追加・body中身）だけ受け取る。
function renderDoc({ lang, htmlAttr = '', headTop = '', title, headAfterTitle = '', css, bodyInner }) {
  return `<!DOCTYPE html>
<html lang="${escAttr(lang)}"${htmlAttr}>
<head>
<meta charset="utf-8">${headTop}
<title>${escHtml(title)}</title>${headAfterTitle}
<style>
${css}
</style>
</head>
<body>
${bodyInner}
</body>
</html>
`;
}

// 閲覧用の自己完結 HTML。
//   themeDefault: "auto" → data-theme 固定せず、保存テーマ/OS 設定に追従
//                 "light"/"dark" → 初期値はその値で固定。ただしトグル有効時は保存値で上書き
//   toggle:      true → theme.js をインライン化（右上に切替ボタン）
export function renderViewerHtml({ title, lang, css, themeJs, navHtml, sectionsHtml, footer, themeDefault, toggle }) {
  const auto = themeDefault === 'auto';
  const htmlAttr = auto ? '' : ` data-theme="${escAttr(themeDefault)}"`;
  // 保存テーマの復元スクリプト。auto（OS追従＋保存復元）か、トグル有効（手動切替を次回も維持）なら出す。
  // 固定 light/dark でもトグルが有効なら、初期の data-theme を保存値で上書きして永続を効かせる。
  const restore = (auto || toggle)
    ? `\n<script>try{var t=localStorage.getItem('theme');if(t)document.documentElement.setAttribute('data-theme',t);}catch(e){}</script>`
    : '';
  const toggleScript = toggle ? `\n<script>\n${guardScript(themeJs)}\n</script>` : '';
  const footerHtml = footer ? `\n<footer>\n  ${escHtml(footer)}\n</footer>` : '';

  return renderDoc({
    lang,
    htmlAttr,
    headTop: '\n<meta name="viewport" content="width=device-width, initial-scale=1">',
    title,
    headAfterTitle: restore,
    css,
    bodyInner: `${navHtml}\n<main>\n${sectionsHtml}\n</main>${footerHtml}${toggleScript}`,
  });
}

// PDF 用の自己完結 HTML。data-theme="light" 固定・localStorage 非参照・画面クロムなし
// （暗色が紙へ焼き付かない／@media print と組み合わせて整版）。
export function renderPrintHtml({ title, lang, css, sectionsHtml }) {
  return renderDoc({
    lang,
    htmlAttr: ' data-theme="light"',
    title,
    css,
    bodyInner: `<main>\n${sectionsHtml}\n</main>`,
  });
}
