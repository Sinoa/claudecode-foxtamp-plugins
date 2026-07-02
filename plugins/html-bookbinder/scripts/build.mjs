#!/usr/bin/env node
// html-bookbinder ビルド CLI。
//
//   node scripts/build.mjs <config.json> [--pdf] [--print] [--quiet]
//
//   <config.json>  製本/執筆の設定（references/config.example.json 参照）
//   --pdf          PDF も出力（要 `npm i puppeteer-core` ＋ システム Chrome）
//   --print        viewer に加え print 用 HTML も書き出す（--pdf 時は自動）
//   --quiet        警告以外の出力を抑制
//
// HTML 生成は外部依存ゼロ（node のみ）。PDF パスだけが puppeteer-core を動的 import する。

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve, relative } from 'node:path';
import { loadConfig } from './lib/config.mjs';
import { assembleSections } from './lib/assemble.mjs';
import { renderNav, renderViewerHtml, renderPrintHtml } from './lib/shell.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
// プラグインルート（scripts/ の親）。env が無い dev 実行でも ${CLAUDE_PLUGIN_ROOT} を解決できるよう代替する。
const PLUGIN_ROOT = process.env.CLAUDE_PLUGIN_ROOT || resolve(HERE, '..');

function parseArgs(argv) {
  const flags = { pdf: false, print: false, quiet: false };
  let configPath = null;
  for (const a of argv) {
    if (a === '--pdf') flags.pdf = true;
    else if (a === '--print') flags.print = true;
    else if (a === '--quiet') flags.quiet = true;
    else if (a === '-h' || a === '--help') flags.help = true;
    else if (!a.startsWith('-') && !configPath) configPath = a;
  }
  return { configPath, flags };
}

const USAGE = `使い方: node scripts/build.mjs <config.json> [--pdf] [--print] [--quiet]

  <config.json>  製本/執筆の設定（references/config.example.json 参照）
  --pdf          PDF も出力（要 npm i puppeteer-core ＋ システム Chrome）
  --print        print 用 HTML も書き出す（--pdf 時は自動）
  --quiet        警告以外の出力を抑制`;

async function main() {
  const { configPath, flags } = parseArgs(process.argv.slice(2));
  if (flags.help || !configPath) {
    console.log(USAGE);
    process.exit(flags.help ? 0 : 1); // 明示的なヘルプ要求は成功(0)、config 不足は失敗(1)
  }

  const warnings = [];
  const warn = (m) => warnings.push(m);
  const log = (m) => { if (!flags.quiet) console.log(m); };
  const rel = (p) => relative(process.cwd(), p) || p;

  const config = await loadConfig(configPath, PLUGIN_ROOT);
  const { css, sections, ids } = await assembleSections(config, warn);
  const sectionsHtml = sections.join('\n');

  // ---- viewer HTML（常に出力） ----
  const navHtml = renderNav(config.nav);
  const themeJs = config.theme.toggle
    ? await readFile(resolve(PLUGIN_ROOT, 'assets/theme.js'), 'utf8')
    : '';
  const viewer = renderViewerHtml({
    title: config.title,
    lang: config.lang,
    css,
    themeJs,
    navHtml,
    sectionsHtml,
    footer: config.footer,
    themeDefault: config.theme.default,
    toggle: config.theme.toggle,
  });
  await mkdir(dirname(config.output.html), { recursive: true });
  await writeFile(config.output.html, viewer, 'utf8');
  log(`✓ HTML を生成: ${rel(config.output.html)}  （${ids.length} セクション）`);

  // ---- print HTML（--print か --pdf 時） ----
  if (flags.print || flags.pdf) {
    const printDoc = renderPrintHtml({ title: config.title, lang: config.lang, css, sectionsHtml });
    await mkdir(dirname(config.output.printHtml), { recursive: true });
    await writeFile(config.output.printHtml, printDoc, 'utf8');
    log(`✓ print HTML を生成: ${rel(config.output.printHtml)}`);
  }

  // ---- PDF（--pdf 時のみ・動的 import でゲート） ----
  if (flags.pdf) {
    try {
      const { resolveChrome, renderPdf } = await import('./lib/pdf.mjs');
      const chrome = resolveChrome(config.pdf);
      await mkdir(dirname(config.output.pdf), { recursive: true });
      await renderPdf(config.output.printHtml, config.output.pdf, config.pdf, chrome);
      log(`✓ PDF を生成: ${rel(config.output.pdf)}  （Chrome: ${chrome}）`);
    } catch (e) {
      if (e && (e.code === 'ERR_MODULE_NOT_FOUND' || e.code === 'PUPPETEER_CORE_NOT_FOUND')) {
        console.error(
          `\n⚠ PDF 出力には puppeteer-core が必要です。HTML は生成済みです。\n` +
          `  作業ディレクトリで次を実行してください:\n` +
          `    npm i puppeteer-core\n` +
          `  さらに CHROME_PATH（または config.pdf.chromePath）にシステム Chrome を指してください。`,
        );
        process.exitCode = 2;
      } else {
        console.error(`\n⚠ PDF 出力に失敗しました（HTML は生成済み）:\n  ${e.message}`);
        process.exitCode = 2;
      }
    }
  }

  // ---- 警告まとめ ----
  if (warnings.length) {
    console.error(`\n⚠ 警告 ${warnings.length} 件:`);
    for (const w of warnings) console.error(`  - ${w}`);
  }
}

main().catch((e) => {
  console.error(`エラー: ${e.message}`);
  process.exit(1);
});
