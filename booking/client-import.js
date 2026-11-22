// A client file (Excel or CSV) turned into clients: its columns recognised by their titles (the
// workshop corrects them on the preview), each line a client, and the ones already known found
// (same e-mail, same phone, same plate, or same name when the contact is missing): completed,
// never doubled nor overwritten. Used by the database (booking/store.js) and the space's pages.

/** what a column can be */
export const FIELDS = [
  ['', '— Ignorer —'],
  ['prenom', 'Prénom'],
  ['nom', 'Nom'],
  ['nomcomplet', 'Nom et prénom (une colonne)'],
  ['tel', 'Téléphone'],
  ['email', 'E-mail'],
  ['marque', 'Marque'],
  ['modele', 'Modèle'],
  ['vehicule', 'Véhicule (marque et modèle)'],
  ['annee', 'Année du véhicule'],
  ['plaque', 'Immatriculation'],
  ['societe', 'Société'],
  ['type', 'Type (particulier / pro)'],
  ['source', 'Nous a connus'],
  ['date', 'Client depuis (date)'],
  ['notes', 'Ajouter aux notes'],
];
const IDS = new Set(FIELDS.map(([k]) => k));
export const fieldOk = (k) => IDS.has(k);

export const norm = (s) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

/** a column's field, by its title (« Portable » → tel, « Immat » → plaque…) */
export function guessField(title) {
  const k = norm(title);
  if (!k) return '';
  if (/^(nometprenom|prenometnom|nomprenom|prenomnom|nomcomplet|client|nomduclient|contact|fullname|name|identite)$/.test(k)) return 'nomcomplet';
  if (/prenom|firstname/.test(k)) return 'prenom';
  if (/^(nom|noms|nomdefamille|lastname|surname|nomclient)$/.test(k)) return 'nom';
  if (/mail|courriel/.test(k)) return 'email';
  if (/immat|plaque|plate/.test(k)) return 'plaque';
  if (/^(tel|telephone|telephones|portable|mobile|phone|gsm|numero|numerodetelephone|telportable|telmobile|telfixe)/.test(k) || /telephone|portable/.test(k)) return 'tel';
  // (« Remarques » holds « marque »: the notes first)
  if (/remarque|commentaire|observation|^notes?$/.test(k)) return 'notes';
  if (/marque|constructeur|make|brand/.test(k)) return 'marque';
  if (/modele|model/.test(k)) return 'modele';
  if (/vehicule|voiture|auto|vehicle|^car$/.test(k)) return 'vehicule';
  if (/annee|year|millesime|miseencirculation/.test(k)) return 'annee';
  if (/societe|entreprise|raisonsociale|company/.test(k)) return 'societe';
  if (/^(type|typeclient|typedeclient|categorie|particulierpro)$/.test(k)) return 'type';
  if (/nousaconnu|connu|^source|provenance|apporteur/.test(k)) return 'source';
  if (/premiercontact|clientdepuis|datedecreation|creele|inscrit|premierevisite|1erevisite|datepremiere|^date$|^datedevisite/.test(k)) return 'date';
  if (/note|remarque|commentaire|observation|^info|adresse|ville|codepostal|^cp$/.test(k)) return 'notes';
  return '';
}

/** « DUPONT Marie » → [Marie, DUPONT]; « Marie Dupont » → [Marie, Dupont] */
export function splitName(full) {
  const w = String(full || '').trim().split(/\s+/).filter(Boolean);
  if (w.length < 2) return ['', w[0] || ''];
  const caps = (x) => x.length > 1 && x === x.toUpperCase() && /\p{L}/u.test(x);
  if (caps(w[0]) && !w.every(caps)) {
    const n = w.findIndex((x) => !caps(x));
    return [w.slice(n).join(' '), w.slice(0, n).join(' ')];
  }
  return [w[0], w.slice(1).join(' ')];
}

/** a French number written « 06 12 34 56 78 » (a number Excel lost the 0 of, a +33 too) */
export function normPhone(raw) {
  const s = String(raw || '').trim();
  let d = s.replace(/\D/g, '');
  if (d.startsWith('0033')) d = d.slice(2);
  if (d.startsWith('33') && d.length === 11) d = `0${d.slice(2)}`;
  else if (d.length === 9 && /^[1-9]/.test(d)) d = `0${d}`;
  return d.length === 10 && d[0] === '0' ? d.replace(/(\d{2})(?=\d)/g, '$1 ') : s.slice(0, 30);
}

/** a date as written (2024-03-15, 15/03/2024, 15-03-24): its noon in ms, else 0 */
export function parseDay(v) {
  const s = String(v || '').trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return Date.UTC(+m[1], +m[2] - 1, +m[3], 12);
  m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/);
  if (m) {
    const y = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
    if (+m[2] >= 1 && +m[2] <= 12 && +m[1] >= 1 && +m[1] <= 31) return Date.UTC(y, +m[2] - 1, +m[1], 12);
  }
  return 0;
}

const plateText = (p) => {
  const s = String(p || '').toUpperCase().replace(/\s+/g, '').slice(0, 15);
  const m = s.match(/^([A-Z]{2})-?(\d{3})-?([A-Z]{2})$/);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : s;
};
export const plateKey = (p) => String(p || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
export const phoneKey = (p) => {
  const d = String(p || '').replace(/\D/g, '');
  return d.length >= 9 ? d.slice(-9) : '';
};

/** one line of the file, the columns read as `map` says: the client it gives */
export function rowToClient(cells, header, map) {
  const all = (f) => map.map((m, i) => (m === f ? String(cells[i] ?? '').trim() : '')).filter(Boolean);
  const one = (f) => all(f)[0] || '';
  let first = one('prenom');
  let last = one('nom');
  if (!first && !last && one('nomcomplet')) [first, last] = splitName(one('nomcomplet'));
  const company = one('societe');
  if (!first && !last && company) last = company;
  const notes = [];
  const rawMail = one('email').toLowerCase();
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(rawMail) ? rawMail.slice(0, 120) : '';
  if (rawMail && !email) notes.push(`E-mail (à vérifier) : ${one('email')}`);
  const phones = all('tel').map(normPhone);
  if (phones.length > 1) notes.push(`Autre téléphone : ${phones.slice(1).join(', ')}`);
  const year = (one('annee').match(/(19|20)\d{2}/) || [''])[0];
  const car = one('vehicule') || [one('marque'), one('modele')].filter(Boolean).join(' ');
  const vehicle = car ? `${car}${year ? ` (${year})` : ''}`.slice(0, 80) : '';
  const plate = plateText(one('plaque'));
  const kind = one('type');
  const type = company || /pro|soci|entreprise|garage|sarl|sas\b/i.test(kind) ? 'pro' : /part/i.test(kind) ? 'particulier' : '';
  // (the company in its own field of the card)
  map.forEach((m, i) => {
    const v = String(cells[i] ?? '').trim();
    if (m === 'notes' && v) notes.push(/^(notes?|remarques?|commentaires?|observations?)$/i.test(String(header[i] || '').trim()) ? v : `${String(header[i] || 'Note').trim()} : ${v}`);
  });
  return { company: company.slice(0, 120), first: first.slice(0, 60), last: last.slice(0, 60), email, phone: phones[0] || '', vehicle, plate, type, source: one('source').slice(0, 180), created: parseDay(one('date')), notes: notes.join('\n').slice(0, 2000) };
}
