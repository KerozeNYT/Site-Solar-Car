/**
 * What is missing in a form is said where it is missing (booking, gift card, Premium): the line comes right
 * under the field, the field comes to the middle of the screen and takes the cursor, and the line goes as
 * soon as the field changes. What concerns no field is said in the box above the button ([data-error]).
 */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const nameOf = (el) => el.labels[0].firstChild.textContent.trim();

/** what is wrong with a compulsory field (the server asks the same), or '' */
export function wrong(el) {
  const v = el.value.trim();
  if (!v) return `${nameOf(el)}\u00a0: à compléter.`;
  if (el.type === 'email' && !EMAIL.test(v)) return 'Indiquez une adresse e-mail valide, par exemple prenom.nom@exemple.fr.';
  if (el.type === 'tel' && v.replace(/\D/g, '').length < 9) return 'Numéro de téléphone à vérifier.';
  return el.checkValidity() ? '' : `${nameOf(el)}\u00a0: à vérifier.`;
}

/** the function that says it: `fail(message, field)`; `fail('')` clears all; `fail(message, null, true)` for
 *  what is no mistake (back from a payment page left halfway) */
export function sayWrong(form) {
  const box = form.querySelector('[data-error]');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let clear = () => {};
  return (msg, el, note = false) => {
    clear();
    box.textContent = el ? '' : msg;
    box.hidden = !box.textContent;
    box.classList.toggle('is-note', note);
    if (!msg) return;
    if (!el) return box.scrollIntoView({ block: 'center' });
    const line = document.createElement('p');
    line.className = 'form__error';
    line.id = `${el.id || el.name}-erreur`;
    line.textContent = msg;
    // (the cursor is already there: a screen reader does not read the field again, only the line)
    if (document.activeElement === el) line.setAttribute('role', 'alert');
    (el.closest('.check, .input-eur') || el).after(line);
    el.setAttribute('aria-invalid', 'true');
    el.setAttribute('aria-describedby', line.id);
    clear = () => {
      line.remove();
      el.removeAttribute('aria-invalid');
      el.removeAttribute('aria-describedby');
      el.removeEventListener('input', clear);
      clear = () => {};
    };
    el.addEventListener('input', clear);
    el.focus({ preventScroll: true });
    // (the message, not its field: on a phone the field was seen and what is written under it lay behind the bar)
    line.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
  };
}
