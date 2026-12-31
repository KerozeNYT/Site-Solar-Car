/**
 * The picture made on the visitor's own photo (src/js/scenes/photo/outil.js), carried to the quote
 * form: it waits in this browser (IndexedDB) while the page changes, is attached there like any
 * photo the visitor would have chosen, in front of them, and leaves only when they send the form.
 * Deleted once the form is sent (it is then emptied: `reset`) or the picture taken off. Until then a
 * page that reloads, or a sending that failed, finds it again; after an hour the form no longer
 * takes it, and deletes it.
 */
const KEEP = 36e5;
const store = (mode, act) =>
  new Promise((ok, no) => {
    const ask = indexedDB.open('sc37', 1);
    ask.onupgradeneeded = () => ask.result.createObjectStore('images');
    ask.onerror = () => no(ask.error);
    ask.onsuccess = () => {
      const db = ask.result;
      const t = db.transaction('images', mode);
      const r = act(t.objectStore('images'));
      t.oncomplete = () => (db.close(), ok(r.result));
      t.onerror = t.onabort = () => (db.close(), no(t.error));
    };
  });

export const keepImage = (blob) => store('readwrite', (s) => s.put({ blob, at: Date.now() }, 'simulation'));
const forget = () => store('readwrite', (s) => s.delete('simulation')).catch(() => {});

/** puts the picture into the file input of the form, with a small view of it */
export async function attach(input) {
  const kept = await store('readonly', (s) => s.get('simulation')).catch(() => null);
  if (!kept) return;
  if (Date.now() - kept.at > KEEP) return forget();
  const image = new File([kept.blob], kept.blob.name || 'simulation.jpg', { type: 'image/jpeg' });
  const give = (list) => {
    const all = new DataTransfer();
    for (const f of list) all.items.add(f);
    input.files = all.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  };
  give([...input.files, image]);

  const url = URL.createObjectURL(image);
  const box = document.createElement('p');
  box.className = 'upload__sim';
  box.innerHTML = '<img alt="" width="64" height="48"><span>Votre simulation est jointe.</span><button type="button">La retirer</button>';
  box.querySelector('img').src = url;
  const gone = () => (forget(), URL.revokeObjectURL(url), box.remove());
  box.querySelector('button').addEventListener('click', () => {
    give([...input.files].filter((f) => f.name !== image.name));
    gone();
  });
  input.form?.addEventListener('reset', gone, { once: true });
  (input.closest('.upload') || input).after(box);
}
