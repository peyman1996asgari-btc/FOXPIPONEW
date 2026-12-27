// Runs before the first paint, from a separate file because the host cannot allow inline scripts (CSP).
// It sets theme, language and direction from the saved choice so the page never flashes the wrong look.
// Keep in sync with src/modules/theme/theme.ts and src/modules/locale/locale.ts (same keys, same rules).
(function () {
  try {
    var root = document.documentElement;
    var store = null;
    try {
      store = window.localStorage;
    } catch {
      store = null;
    }
    var read = function (key) {
      try {
        return store ? store.getItem(key) : null;
      } catch {
        return null;
      }
    };

    // Allowed themes come from <html data-themes="dark,light">. Dark is always allowed and is the default.
    var allowed = (root.getAttribute('data-themes') || 'dark,light').split(',').map(function (x) {
      return x.trim();
    });
    if (allowed.indexOf('dark') < 0) allowed.push('dark');
    var theme = read('theme.foxpipo');
    if (theme !== 'dark' && theme !== 'light') theme = 'dark';
    if (allowed.indexOf(theme) < 0) theme = 'dark';
    root.setAttribute('data-theme', theme);

    var locale = read('locale.foxpipo');
    if (locale !== 'fa' && locale !== 'en') locale = 'fa';
    root.lang = locale;
    root.dir = locale === 'fa' ? 'rtl' : 'ltr';

    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'light' ? '#aeb5da' : '#090b1c');

    // Decorative motion: the saved choice, otherwise the operating system's "reduce motion" setting.
    var motion = read('motion.foxpipo');
    if (motion !== 'on' && motion !== 'off') {
      var reduce = false;
      try {
        reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      } catch {
        reduce = false;
      }
      motion = reduce ? 'off' : 'on';
    }
    root.setAttribute('data-motion', motion);
  } catch {
    // Never block the page: the HTML already carries the dark, Persian, right-to-left defaults.
  }
})();
