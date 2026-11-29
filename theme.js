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
