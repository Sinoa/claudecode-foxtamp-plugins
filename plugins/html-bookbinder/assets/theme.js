/* テーマ切替（OS 設定に追従しつつ、ボタンで上書き可能。外部依存なし・オフライン動作）
   - 実効テーマ = data-theme 属性があればそれ、無ければ OS の prefers-color-scheme
   - ボタン押下で data-theme を切替え、localStorage に記憶（file:// では失敗し得るが無害）
   - ナビ右端にボタンを実行時注入するので、シェルのナビ HTML を編集しなくてよい
   build.mjs が theme.toggle 有効時に <script> として本文へインライン化する。 */
(function () {
  var root = document.documentElement;
  var nav = document.querySelector('.topnav');
  if (!nav) return;
  var mq = window.matchMedia('(prefers-color-scheme: dark)');

  function current() {
    return root.getAttribute('data-theme') || (mq.matches ? 'dark' : 'light');
  }

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'theme-toggle';

  function paint() {
    var dark = current() === 'dark';
    btn.textContent = dark ? '☀ ライト' : '🌙 ダーク';
    btn.setAttribute('aria-label', dark ? 'ライトテーマに切り替え' : 'ダークテーマに切り替え');
  }

  btn.addEventListener('click', function () {
    var next = current() === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) { /* file:// 等で失敗しても無視 */ }
    paint();
  });

  // OS 設定の変化に追従（ユーザーが手動指定していない間だけラベルが変わる）
  if (mq.addEventListener) { mq.addEventListener('change', paint); }

  nav.appendChild(btn);
  paint();
})();
