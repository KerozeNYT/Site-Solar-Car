/**
 * A box on the whole screen, made from a <template> of the section (src/templates/scenes/photo.js):
 * the photo (outil.js) or the camera (camera.js). Its cross, Escape and the « back » of the phone
 * all close it. Its style sheet comes with it: the pages without a box never load it.
 */
import css from './essai.css' with { type: 'text' };

export function openBox(template, leave) {
  const root = document.documentElement;
  if (!document.querySelector('style[data-essai]')) {
    const sheet = document.createElement('style');
    sheet.dataset.essai = '';
    sheet.textContent = css;
    document.head.append(sheet);
  }
  const before = document.activeElement;
  const dialog = template.content.querySelector('dialog').cloneNode(true);
  document.body.append(dialog);
  dialog.tabIndex = -1;
  dialog.showModal();
  dialog.focus({ preventScroll: true });
  root.classList.add('essai-open');

  let open = true;
  const close = () => {
    if (!open) return;
    open = false;
    removeEventListener('popstate', back);
    root.classList.remove('essai-open');
    leave();
    dialog.close();
    dialog.remove();
    before?.focus?.({ preventScroll: true });
  };
  // the « back » of the phone: a box opened over this one (the choice of the car) goes first
  function back() {
    const over = [...document.querySelectorAll('dialog[open]')].find((d) => d !== dialog);
    if (!over) return close();
    over.close();
    history.pushState({ essai: true }, '');
  }
  const out = () => (history.state?.essai ? history.back() : close());
  dialog.querySelector('.essai__close').addEventListener('click', out);
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    out();
  });
  // (from the camera to a photo: the same place in the history)
  if (!history.state?.essai) history.pushState({ essai: true }, '');
  addEventListener('popstate', back);

  // the visitor's car, when it is known: its name and its price in the sentence
  try {
    if (localStorage.getItem('sc37-voiture')) import('../../voiture.js').then((m) => m.applyCar(dialog));
  } catch {
    // no storage: the general sentence stays
  }
  return { dialog, close, $: (s) => dialog.querySelector(s), step: (name) => (dialog.dataset.step = name) };
}
