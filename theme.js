/* Tema claro/escuro: lembra a escolha neste aparelho; sem escolha, segue o celular. Carrega antes da tela para não piscar. */
(function () {
  var t = null;
  try { t = localStorage.getItem('vc-theme'); } catch (e) { t = null; }
  if (!t && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches) t = 'dark';
  document.documentElement.setAttribute('data-theme', t === 'dark' ? 'dark' : 'light');
  window.vcTheme = function () {
    var n = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', n);
    try { localStorage.setItem('vc-theme', n); } catch (e) { /* sem armazenamento */ }
    return n;
  };
})();

/* sem zoom por gesto de pinça ou toque duplo (o iOS ignora maximum-scale) */
(function () {
  const stop = e => e.preventDefault();
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(n => document.addEventListener(n, stop, { passive: false }));
  document.addEventListener('touchmove', e => { if (e.touches && e.touches.length > 1) e.preventDefault(); }, { passive: false });
  let last = 0;
  document.addEventListener('touchend', e => { const n = Date.now(); if (n - last < 320 && !/^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName)) e.preventDefault(); last = n; }, { passive: false });
  document.addEventListener('dblclick', e => { if (!/^(INPUT|TEXTAREA)$/.test((e.target || {}).tagName)) e.preventDefault(); });
})();
