(function () {
  const html = document.documentElement;
  const STORAGE_KEY = 'theme';

  function isDark() {
    return html.classList.contains('dark');
  }

  function updateToggleIcons() {
    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(isDark()));
    });
  }

  function setTheme(dark) {
    html.classList.toggle('dark', dark);
    updateToggleIcons();
  }

  // Toggle handler
  document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var next = !isDark();
      btn.classList.add('theme-changed');
      setTheme(next);
      try {
        localStorage.setItem(STORAGE_KEY, next ? 'dark' : 'light');
      } catch {}
    });
  });

  // Listen for OS preference changes (only when no manual override)
  var mq = window.matchMedia('(prefers-color-scheme: dark)');
  mq.addEventListener('change', function (e) {
    try {
      if (localStorage.getItem(STORAGE_KEY)) return;
    } catch {}
    setTheme(e.matches);
  });

  // Initial icon sync (class is already applied by inline head script)
  updateToggleIcons();
})();
