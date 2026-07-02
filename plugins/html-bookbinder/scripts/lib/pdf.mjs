// PDF レンダリング（任意機能）。puppeteer-core は renderPdf 実行時に
// 利用者の作業ディレクトリ → プラグインディレクトリ の順で解決・遅延ロードする。
// HTML 生成本体はこのファイルに一切依存しない（依存ゼロ要件を満たす）。

import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { join } from 'node:path';

// プラットフォーム別のシステム Chrome/Chromium 候補。
const CANDIDATES = {
  darwin: [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  ],
  win32: [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ],
  linux: [
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/snap/bin/chromium',
  ],
};

// 使用する Chrome の実行パスを決める。
//   1) 明示の chromePath（config.pdf.chromePath）
//   2) 環境変数（既定 CHROME_PATH）
//   3) OS 別候補を existsSync 探索
// すべて外れたら案内付きで throw。
export function resolveChrome({ chromePath, chromePathEnv } = {}) {
  if (chromePath) {
    if (!existsSync(chromePath)) throw new Error(`config.pdf.chromePath が存在しません: ${chromePath}`);
    return chromePath;
  }
  const envName = chromePathEnv || 'CHROME_PATH';
  const envPath = process.env[envName];
  if (envPath) {
    if (!existsSync(envPath)) throw new Error(`${envName} が指すパスが存在しません: ${envPath}`);
    return envPath;
  }
  for (const p of CANDIDATES[process.platform] || []) {
    if (existsSync(p)) return p;
  }
  throw new Error(
    `システム Chrome が見つかりません。${envName} にパスを設定してください。\n` +
    `  例: ${envName}="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" node ... --pdf`,
  );
}

// puppeteer-core を 利用者の作業ディレクトリ → プラグインディレクトリ の順に解決して import する。
// bare import はこのファイルの場所（プラグイン側）基準でしか探索されず、インストール済み
// プラグインでは「作業ディレクトリで npm i puppeteer-core」した分が見つからないため。
async function loadPuppeteer() {
  const bases = [join(process.cwd(), '__resolve__.mjs'), import.meta.url];
  for (const base of bases) {
    let resolved;
    try {
      resolved = createRequire(base).resolve('puppeteer-core');
    } catch {
      continue;
    }
    const ns = await import(pathToFileURL(resolved).href);
    const mod = ns.default ?? ns; // CJS エントリ解決時は default = module.exports
    return mod.default ?? mod;    // その中の default（Puppeteer インスタンス）を優先
  }
  const err = new Error('puppeteer-core が見つかりません');
  err.code = 'PUPPETEER_CORE_NOT_FOUND';
  throw err;
}

// print 用 HTML を Chrome で開き、しおり付き単一 PDF を出力する。
export async function renderPdf(printHtmlPath, outPdfPath, pdfOpts, chromePath) {
  const puppeteer = await loadPuppeteer();
  const browser = await puppeteer.launch({ executablePath: chromePath, headless: true });
  try {
    const page = await browser.newPage();
    await page.goto(pathToFileURL(printHtmlPath).href, { waitUntil: 'load' });
    await page.pdf({
      path: outPdfPath,
      format: pdfOpts.format,
      printBackground: pdfOpts.printBackground,
      outline: pdfOpts.outline,
      tagged: pdfOpts.tagged,
      preferCSSPageSize: pdfOpts.preferCSSPageSize,
    });
    return outPdfPath;
  } finally {
    await browser.close();
  }
}
