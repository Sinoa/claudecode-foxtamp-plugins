// 共有組版コア（viewer HTML / print HTML 双方が使う・純粋ロジック）。
//
//   1) 各ページの本文を取り出す（source=既存HTMLから抽出 / html=インライン本文）
//   2) 図ごとの SVG <style> をスコープ化（章をまたぐ短いクラス名 .s/.c… の衝突を根絶）
//   3) 文書間リンク（foo.html → #id）を 1 ページ内アンカーへ書き換え
//   4) <section class="chapter" id="..."> として連結
//
// build-book.mjs（参照実装）の一般化版。固定値はすべて config から受け取る。

import { readFile } from 'node:fs/promises';

// selector（タグ名: main/article/body/section 等）に一致する最初の要素の innerHTML を返す。
// 0 個 → throw（ファイル名付き）、複数 → 先頭採用＋警告。
// 同名タグのネストに深さ計数で対応し、コメント内のタグ（<!-- <main>… -->）は誤検出しない。
export function extractBody(html, selector, label, warn) {
  const tag = String(selector).trim().replace(/[^A-Za-z0-9]/g, '');
  if (!tag) throw new Error(`bodySelector が不正です: "${selector}"`);

  // コメントを同じ長さの空白で伏せた走査用コピー（index は原文と一致）。
  // 検出はこのコピーで行い、抽出は原文から行うので本文中の実コメントは保持される。
  const scan = html.replace(/<!--[\s\S]*?-->/g, (m) => ' '.repeat(m.length));

  const tokenRe = new RegExp(`<(/)?${tag}\\b[^>]*>`, 'gi');
  let m;
  let depth = 0;
  let openEnd = -1;     // 先頭要素の開始タグ直後（innerHTML 開始）
  let closeStart = -1;  // 先頭要素の閉じタグ開始（innerHTML 終端）
  let topLevelCount = 0;
  while ((m = tokenRe.exec(scan))) {
    const isClose = !!m[1];
    if (!isClose) {
      if (depth === 0) {
        topLevelCount += 1;
        if (openEnd === -1) openEnd = tokenRe.lastIndex;
      }
      depth += 1;
    } else if (depth > 0) {
      depth -= 1;
      if (depth === 0 && closeStart === -1) closeStart = m.index;
    }
  }

  if (openEnd === -1) {
    if (tag.toLowerCase() === 'body') return html; // 断片 HTML はそのまま本文扱い
    throw new Error(`${label}: <${tag}> が見つかりません（content.bodySelector を見直してください）`);
  }
  if (closeStart === -1) throw new Error(`${label}: <${tag}> の閉じタグが見つかりません`);
  if (topLevelCount > 1 && warn) {
    warn(`${label}: <${tag}> が ${topLevelCount} 個あります。先頭のみ採用しました。`);
  }
  return html.slice(openEnd, closeStart);
}

// フラットなルール列（@規則・ネストなし）を #scopeId 配下へ限定する。
//   .s{…}   → #fig-… .s{…}
//   text{…} → #fig-… text{…}
// 戻り値 { css, ok }。@規則やネストを検出したら ok=false で原文を返す（誤爆回避）。
export function scopeCss(css, scopeId) {
  if (/@/.test(css)) return { css, ok: false };

  let between = '';   // マッチ外（ルール間）の文字。フラット前提なら波括弧を含まない。
  let prevEnd = 0;
  const scoped = css.replace(/([^{}]+)\{([^{}]*)\}/g, (all, selectors, body, offset) => {
    between += css.slice(prevEnd, offset);
    prevEnd = offset + all.length;
    const s = selectors
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean)
      .map((x) => `#${scopeId} ${x}`)
      .join(', ');
    return `${s}{${body.trim()}}`;
  });
  between += css.slice(prevEnd);
  // フラット前提が崩れていれば（ネスト等で波括弧が残る）スコープ化しない（1パスで判定）。
  if (/[{}]/.test(between)) return { css, ok: false };

  return { css: scoped, ok: true };
}

// 開始タグ属性から既存 id を取り出す（"…" / '…' / 引用符なし のいずれにも対応）。
function readId(attrs) {
  const m = attrs.match(/\bid\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i);
  return m ? (m[1] ?? m[2] ?? m[3]) : null;
}

// 1 つの top-level svg を処理: id を付与/流用し、内部すべての <style>（入れ子 svg の分も含む）を
// その figId 配下へスコープ化する。
function processSvg(openTag, inner, closeTag, sectionId, n, warn) {
  const attrs = openTag.replace(/^<svg/i, '').replace(/>$/, '');
  const existingId = readId(attrs);
  const figId = existingId || `fig-${sectionId}-${n}`;
  const newOpen = existingId ? `<svg${attrs}>` : `<svg id="${figId}"${attrs}>`;

  const scopedInner = inner.replace(/<style\b[^>]*>([\s\S]*?)<\/style>/gi, (s, cssBody) => {
    const { css, ok } = scopeCss(cssBody, figId);
    if (!ok && warn) {
      warn(`section "${sectionId}" の図 #${figId}: <style> に @規則/ネストを検出したためスコープ化をskip。` +
        `章をまたぐクラス名衝突に注意（authoring-guide 参照）。`);
    }
    return `<style>${css}</style>`;
  });
  return `${newOpen}${scopedInner}${closeTag}`;
}

// section 内の各 top-level <svg> に一意 id を付与し、その配下 <style> をスコープ化する。
// 既に id を持つ svg はそれをスコープ id として流用（重複付与しない）。
// 入れ子 <svg>（合法）は深さ計数で扱い、外側だけを 1 図として処理する。
export function scopeSvgStyles(sectionHtml, sectionId, warn) {
  const tokenRe = /<(\/)?svg\b[^>]*>/gi;
  let m;
  let depth = 0;
  let openStart = -1;  // top-level 開始タグの先頭
  let openEnd = -1;    // top-level 開始タグの直後
  let n = 0;
  let out = '';
  let lastIndex = 0;
  while ((m = tokenRe.exec(sectionHtml))) {
    const isClose = !!m[1];
    if (!isClose) {
      if (/\/>$/.test(m[0])) continue; // 自己終了 <svg/> は中身なし。素通し。
      if (depth === 0) { openStart = m.index; openEnd = tokenRe.lastIndex; }
      depth += 1;
    } else if (depth > 0) {
      depth -= 1;
      if (depth === 0) {
        n += 1;
        const openTag = sectionHtml.slice(openStart, openEnd);
        const inner = sectionHtml.slice(openEnd, m.index);
        const closeTag = sectionHtml.slice(m.index, tokenRe.lastIndex);
        out += sectionHtml.slice(lastIndex, openStart) + processSvg(openTag, inner, closeTag, sectionId, n, warn);
        lastIndex = tokenRe.lastIndex;
      }
    }
  }
  out += sectionHtml.slice(lastIndex);
  return out;
}

// pages から「ソース basename / "<id>.html"（小文字） → #id」の対応表を作る。
// 製本(source)はファイル名で、新規執筆(html)は "<id>.html" で相互リンクできる。
export function buildLinkMap(pages) {
  const map = new Map();
  for (const p of pages) {
    map.set(`${p.id}.html`.toLowerCase(), `#${p.id}`);
  }
  for (const p of pages) {
    if (p.sourceName) map.set(p.sourceName.toLowerCase(), `#${p.id}`); // ファイル名は明示的なので優先
  }
  return map;
}

// 文書間リンク href="…/foo.html#x" を linkMap で #id に書き換える。
// 絶対URL（http(s):// 等・プロトコル相対）は外部リンクとして対象外。
// 相対 .html で map に無いものは温存（＋一度だけ警告）。
export function rewriteLinks(html, linkMap, sectionId, warn) {
  const warned = new Set();
  // 二重引用符・単一引用符のどちらの href も対象（\1 で開始引用符を一致させる）。
  return html.replace(/href=(["'])([^"']+?\.html)(#[^"']*)?\1/gi, (all, q, path) => {
    if (/^([a-z][a-z0-9+.-]*:|\/\/)/i.test(path)) return all; // 絶対URL/プロトコル相対は触らない
    const base = path.split(/[\\/]/).pop().toLowerCase();
    const anchor = linkMap.get(base);
    if (anchor) return `href=${q}${anchor}${q}`;
    if (warn && !warned.has(base)) {
      warned.add(base);
      warn(`section "${sectionId}": 文書間リンク "${path}" は対象ページに無いため温存しました（単一HTMLでは解決しない可能性）。`);
    }
    return all;
  });
}

// 全ページを 1 本に連結する。戻り値 { css, sections, ids }。
export async function assembleSections(config, warn) {
  const css = await readFile(config.theme.css, 'utf8');
  const linkMap = buildLinkMap(config.pages);

  const sections = [];
  const ids = [];
  for (const page of config.pages) {
    let body;
    if (page.source) {
      const html = await readFile(page.source, 'utf8');
      body = extractBody(html, config.content.bodySelector, page.sourceName, warn);
    } else {
      body = page.html;
    }
    if (config.content.scopeSvgStyles) body = scopeSvgStyles(body, page.id, warn);
    if (config.content.rewriteLinks) body = rewriteLinks(body, linkMap, page.id, warn);

    sections.push(`<section class="chapter" id="${page.id}">\n${body}\n</section>`);
    ids.push(page.id);
  }
  return { css, sections, ids };
}
