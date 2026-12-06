/* Header navigation menu, after neobrutalism.dev's NavigationMenu (a Base UI
   component there), rebuilt without React. Triggers are disclosure buttons:
   click or Enter toggles a panel; on a mouse, hovering opens it too. Escape
   closes and returns focus to the trigger, the arrow keys move between links,
   and moving focus or clicking outside closes it. Scrolling itself is left to
   script.js; arrow keys handled here are marked defaultPrevented so its page
   scroller ignores them. */
(function () {
  const nav = document.querySelector('.nav-menu');
  if (!nav) return;
  const items = [...nav.querySelectorAll('.nav-item[data-menu]')];
  const hover = matchMedia('(hover: hover) and (pointer: fine)');
  let current = null, closeTimer = 0, openTimer = 0, hoverOpenedAt = 0;

  const trigger = item => item.querySelector('.nav-trigger');
  const links = item => [...item.querySelectorAll('.nav-content a')];

  function open(item) {
    if (current === item) return;
    if (current) close(false);
    current = item;
    item.classList.add('is-open');
    trigger(item).setAttribute('aria-expanded', 'true');
  }
  function close(returnFocus) {
    if (!current) return;
    const item = current;
    current = null;
    item.classList.remove('is-open');
    trigger(item).setAttribute('aria-expanded', 'false');
    if (returnFocus) trigger(item).focus({ preventScroll: true });
  }

  items.forEach(item => {
    trigger(item).addEventListener('click', () => {
      // A click right after hover opened the panel should not shut it again.
      if (current === item && performance.now() - hoverOpenedAt > 400) close(false);
      else open(item);
    });
    item.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'mouse' || !hover.matches) return;
      clearTimeout(closeTimer);
      clearTimeout(openTimer);
      if (current === item) return;
      openTimer = setTimeout(() => { open(item); hoverOpenedAt = performance.now(); }, current ? 0 : 90);
    });
    item.addEventListener('pointerleave', event => {
      if (event.pointerType !== 'mouse') return;
      clearTimeout(openTimer);
      closeTimer = setTimeout(() => { if (current === item) close(false); }, 220);
    });
    item.addEventListener('keydown', event => {
      const list = links(item);
      const index = list.indexOf(document.activeElement);
      if (event.key === 'Escape' && current === item) {
        event.preventDefault();
        close(true);
      } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        open(item);
        const step = event.key === 'ArrowDown' ? 1 : -1;
        const next = index < 0 ? (step > 0 ? 0 : list.length - 1) : (index + step + list.length) % list.length;
        list[next].focus({ preventScroll: true });
      }
    });
  });

  // Following a link closes the menu; script.js handles the scroll.
  nav.addEventListener('click', event => { if (event.target.closest('.nav-content a')) close(false); });
  nav.addEventListener('focusout', event => { if (!nav.contains(event.relatedTarget)) close(false); });
  document.addEventListener('pointerdown', event => { if (!nav.contains(event.target)) close(false); });
  addEventListener('resize', () => close(false));
})();
