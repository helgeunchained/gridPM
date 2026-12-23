(() => {
  const system = matchMedia('(prefers-color-scheme: dark)');
  const previewTheme = location.pathname === '/demo/vorschau' && new URLSearchParams(location.search).get('theme') === 'dark';
  const key = 'suprgrid-theme';
  let choice;
  try { choice = localStorage.getItem(key); } catch {}
  function apply() {
    document.documentElement.dataset.theme = previewTheme ? 'dark' : choice === 'light' || choice === 'dark'
      ? choice : system.matches ? 'dark' : 'light';
  }
  apply();
  system.addEventListener('change', apply);
  document.addEventListener('click', event => {
    if (!event.target.closest('.theme-switch')) return;
    choice = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    apply();
    try { localStorage.setItem(key, choice); } catch {}
  });
})();
