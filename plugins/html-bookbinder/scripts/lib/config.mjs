// config.json の読込・検証・既定値補完・パス解決。
//
// - ${CLAUDE_PLUGIN_ROOT} トークンを展開（bundled テーマ等を簡潔に参照するため）。
//   env が無い場合は呼び出し側が渡す pluginRoot で代替する（dev で node 直叩き時に有効）。
// - 相対パス（source / output / theme.css）は config ファイルのあるディレクトリ基準で解決。
// - pages[] の検証: 非空配列・id 必須・source と html の排他・id 一意。

import { readFile } from 'node:fs/promises';
import { dirname, resolve, isAbsolute, basename } from 'node:path';

// "${CLAUDE_PLUGIN_ROOT}/..." 等のトークンを展開する。
// 置換値を関数で渡し、pluginRoot に含まれる '$'（$&/$1 等）が特殊置換として解釈されるのを防ぐ。
export function expandTokens(str, pluginRoot) {
  if (typeof str !== 'string') return str;
  return str.replace(/\$\{CLAUDE_PLUGIN_ROOT\}/g, () => pluginRoot);
}

// 相対パスを baseDir 基準で絶対化（${...} 展開後）。
function resolvePath(p, baseDir, pluginRoot) {
  const expanded = expandTokens(p, pluginRoot);
  return isAbsolute(expanded) ? expanded : resolve(baseDir, expanded);
}

// html 出力パスから "<name>.print.html" / "<name>.pdf" を導出する。
function deriveSibling(htmlPath, ext) {
  return htmlPath.replace(/\.html?$/i, '') + ext;
}

// セクション/ナビ id の許容形式（英字始まり・英数/-/_）。HTML アンカーや属性に安全に埋め込める。
const ID_RE = /^[A-Za-z][\w-]*$/;

// config を読み込み、正規化済みオブジェクトを返す。
//   戻り値: { ...normalizedConfig, baseDir }
export async function loadConfig(configPath, pluginRoot) {
  const absConfig = resolve(configPath);
  const baseDir = dirname(absConfig);

  let raw;
  try {
    raw = JSON.parse(await readFile(absConfig, 'utf8'));
  } catch (e) {
    throw new Error(`config を読めません/パースできません: ${absConfig}\n  ${e.message}`);
  }

  // ---- pages 検証 ----
  if (!Array.isArray(raw.pages) || raw.pages.length === 0) {
    throw new Error('config.pages は 1 要素以上の配列が必要です。');
  }
  const seen = new Set();
  const pages = raw.pages.map((page, i) => {
    const id = page.id;
    if (!id || typeof id !== 'string') {
      throw new Error(`pages[${i}] に文字列の id が必要です。`);
    }
    if (!ID_RE.test(id)) {
      throw new Error(`pages[${i}] の id "${id}" が不正です（英字始まり・英数/-/_ のみ）。`);
    }
    if (seen.has(id)) throw new Error(`pages の id が重複しています: "${id}"`);
    seen.add(id);

    const hasSource = typeof page.source === 'string' && page.source.length > 0;
    const hasHtml = typeof page.html === 'string' && page.html.length > 0; // 空文字は source と同様に「無し」扱い（非対称を解消）
    if (hasSource === hasHtml) {
      throw new Error(`pages[${i}] ("${id}") は source か html のいずれか一方（非空）が必要です。`);
    }
    return {
      id,
      nav: typeof page.nav === 'string' ? page.nav : null,
      source: hasSource ? resolvePath(page.source, baseDir, pluginRoot) : null,
      sourceName: hasSource ? basename(expandTokens(page.source, pluginRoot)) : null,
      html: hasHtml ? page.html : null,
    };
  });

  // ---- content 既定値 ----
  const content = {
    bodySelector: raw.content?.bodySelector ?? 'main',
    scopeSvgStyles: raw.content?.scopeSvgStyles ?? true,
    rewriteLinks: raw.content?.rewriteLinks ?? true,
  };

  // ---- theme 既定値 ----
  const themeCssRaw = raw.theme?.css ?? '${CLAUDE_PLUGIN_ROOT}/assets/themes/document.css';
  const themeDefault = raw.theme?.default ?? 'auto';
  if (!['auto', 'light', 'dark'].includes(themeDefault)) {
    throw new Error(`theme.default は auto|light|dark のいずれか（現在: "${themeDefault}"）。`);
  }
  const theme = {
    css: resolvePath(themeCssRaw, baseDir, pluginRoot),
    default: themeDefault,
    toggle: raw.theme?.toggle ?? true,
  };

  // ---- output 既定値（html 必須相当。未指定は dist/document.html） ----
  const htmlOut = resolvePath(raw.output?.html ?? 'dist/document.html', baseDir, pluginRoot);
  const output = {
    html: htmlOut,
    printHtml: raw.output?.printHtml
      ? resolvePath(raw.output.printHtml, baseDir, pluginRoot)
      : deriveSibling(htmlOut, '.print.html'),
    pdf: raw.output?.pdf
      ? resolvePath(raw.output.pdf, baseDir, pluginRoot)
      : deriveSibling(htmlOut, '.pdf'),
  };

  // ---- nav 既定値 ----
  const navAuto = raw.nav?.auto ?? true;
  const coverId = raw.nav?.coverId ?? pages[0].id;
  if (raw.nav?.coverId !== undefined && !ID_RE.test(coverId)) {
    throw new Error(`nav.coverId "${coverId}" が不正です（英字始まり・英数/-/_ のみ）。`);
  }
  // nav.items の明示指定が最優先。無ければ auto のとき pages の nav からリンクを自動生成、
  // auto:false なら章リンクなし（ブランドのみ）。
  let navItems;
  if (Array.isArray(raw.nav?.items)) {
    navItems = raw.nav.items.map((it, i) => {
      if (!it || !ID_RE.test(it.id ?? '')) {
        throw new Error(`nav.items[${i}] の id が不正です（英字始まり・英数/-/_ のみ）。`);
      }
      return { id: it.id, label: typeof it.label === 'string' ? it.label : it.id };
    });
  } else if (navAuto) {
    navItems = pages.filter((p) => p.nav).map((p) => ({ id: p.id, label: p.nav }));
  } else {
    navItems = [];
  }
  const nav = {
    auto: navAuto,
    brand: raw.nav?.brand ?? raw.title ?? 'Document',
    coverId,
    items: navItems,
  };

  // ---- pdf 既定値 ----
  const pdf = {
    format: raw.pdf?.format ?? 'A4',
    printBackground: raw.pdf?.printBackground ?? true,
    outline: raw.pdf?.outline ?? true,
    tagged: raw.pdf?.tagged ?? true,
    preferCSSPageSize: raw.pdf?.preferCSSPageSize ?? true,
    chromePathEnv: raw.pdf?.chromePathEnv ?? 'CHROME_PATH',
    chromePath: raw.pdf?.chromePath ? expandTokens(raw.pdf.chromePath, pluginRoot) : null,
  };

  return {
    title: raw.title ?? 'Document',
    lang: raw.lang ?? 'ja',
    footer: typeof raw.footer === 'string' ? raw.footer : null,
    output,
    theme,
    content,
    nav,
    pages,
    pdf,
    baseDir,
  };
}
