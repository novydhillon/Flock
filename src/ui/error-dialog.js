import { createModalAccessibility } from './modal-accessibility.js';

// A terminal graphics failure: input stays inside until the page reloads.
export function showErrorDialog({
  document: doc = globalThis.document,
  window: win = doc.defaultView,
  reload = () => win.location.reload(),
} = {}) {
  const modal = doc.getElementById('error');
  const card = modal.querySelector('.modal-card');
  const access = createModalAccessibility({
    document: doc,
    window: win,
    modal,
    card,
    background: 'body > :not(#error):not(script)',
  });
  const retry = doc.getElementById('error-retry');
  modal.classList.remove('hidden');
  modal.inert = false;
  access.open();
  doc.addEventListener(
    'keydown',
    (event) => {
      access.trapTab(event);
      event.stopImmediatePropagation();
      if (event.key === 'Escape') event.preventDefault();
    },
    true,
  );
  retry.addEventListener('click', () => {
    if (retry.disabled) return;
    retry.disabled = true;
    reload();
  });
  retry.focus();
  return access;
}
