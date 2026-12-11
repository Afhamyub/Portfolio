/* Theme choice is applied before first paint; controls bind after parsing. */
(() => {
  const root = document.documentElement;
  try { if (sessionStorage.getItem('afham-intro-seen') === '1') root.classList.add('intro-seen'); } catch {}
  const systemTheme = matchMedia('(prefers-color-scheme: dark)');
  let preference;
  try { preference = localStorage.getItem('afham-theme'); } catch {}
  if (preference !== 'light' && preference !== 'dark') preference = null;
  function applyTheme(theme) {
    root.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]').content = theme === 'dark' ? '#111214' : '#eeede9';
    const button = document.querySelector('.theme-toggle');
    if (button) {
      button.setAttribute('aria-pressed', String(theme === 'dark'));
      button.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    }
  }
  applyTheme(preference === 'light' || preference === 'dark' ? preference : systemTheme.matches ? 'dark' : 'light');
  systemTheme.addEventListener('change', event => { if (!preference) applyTheme(event.matches ? 'dark' : 'light'); });
  document.addEventListener('DOMContentLoaded', () => {
    applyTheme(root.dataset.theme);
    document.querySelector('.theme-toggle').addEventListener('click', () => {
      preference = root.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme(preference);
      try { localStorage.setItem('afham-theme', preference); } catch {}
    });
    const dialog = document.querySelector('.command-dialog');
    const search = dialog.querySelector('input');
    const links = [...dialog.querySelectorAll('.command-links a')];
    const empty = dialog.querySelector('.command-empty');
    function filter() {
      const value = search.value.toLowerCase().trim();
      links.forEach(link => { link.hidden = !link.textContent.toLowerCase().includes(value); });
      empty.hidden = links.some(link => !link.hidden);
    }
    function open() {
      if (dialog.open) return;
      window.stopPageScroll?.(); window.stopWheelScroll?.();
      search.value = ''; filter(); dialog.showModal(); search.focus();
    }
    document.querySelector('.command-launch').addEventListener('click', open);
    dialog.querySelector('.command-close').addEventListener('click', () => dialog.close());
    search.addEventListener('input', filter);
    dialog.addEventListener('click', event => {
      if (event.target === dialog) {
        const rect = dialog.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
      }
      if (event.target.closest('.command-links a')) dialog.close();
    });
    dialog.addEventListener('keydown', event => {
      const visible = links.filter(link => !link.hidden);
      if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && visible.length) {
        event.preventDefault(); event.stopPropagation();
        const index = visible.indexOf(document.activeElement);
        visible[(index + (event.key === 'ArrowDown' ? 1 : -1) + visible.length) % visible.length].focus();
      } else if (event.key === 'Enter' && event.target === search && visible.length) {
        event.preventDefault(); visible[0].click();
      }
    });
    document.addEventListener('keydown', event => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault(); dialog.open ? dialog.close() : open();
      }
    });
  });
})();
