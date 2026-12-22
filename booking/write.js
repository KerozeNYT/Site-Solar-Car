/**
 * « Écrire » from a client's card (21 December 2026): the models of the e-mail, the button of each
 * (a page of the site), and the attachments' limits. Shared by the space's page (atelier.js) and
 * the database, which sends the e-mail with its files (store.js: client/write).
 */
import { business as B } from '../content/site.js';
import { giftCard as G, giftAmount } from '../content/offers.js';
import { formatEuros } from '../content/booking.js';

const STOP = '\n\nSi vous préférez ne plus recevoir ce genre de message, répondez simplement « stop ».';
export const WRITE_MODELS = {
  cadeau: {
    label: 'Carte cadeau',
    kicker: 'Carte cadeau',
    subject: `Votre carte cadeau ${B.name}`,
    path: '/carte-cadeau/',
    button: 'Choisir ma carte cadeau',
    text: (p) => `Bonjour ${p},\n\nComme convenu, voici le lien pour offrir une carte cadeau ${B.name} : vous choisissez le montant (de ${G.min} à ${formatEuros(G.max)}) et la finition, vous réglez en ligne, et la carte arrive par e-mail. Vous pouvez aussi la faire envoyer directement à la personne, le jour et à l’heure de votre choix.\n\nElle est valable ${G.months} mois sur toutes nos prestations, en une ou plusieurs fois.`,
  },
  rdv: {
    label: 'Prendre RDV en ligne',
    kicker: 'Votre rendez-vous',
    subject: `Prendre rendez-vous chez ${B.name}`,
    path: '/reservation/',
    button: 'Choisir mon créneau',
    text: (p) => `Bonjour ${p},\n\nVoici le lien pour prendre rendez-vous : vous choisissez la prestation et votre créneau directement dans notre agenda, puis vous réglez l’acompte en ligne pour le confirmer.`,
  },
  devis: {
    label: 'Demander un devis',
    kicker: 'Votre devis',
    subject: `Votre demande de devis ${B.name}`,
    path: '/contact/',
    button: 'Demander mon devis',
    text: (p) => `Bonjour ${p},\n\nPour votre demande, le plus simple est de passer par notre formulaire : décrivez votre véhicule et ce que vous souhaitez (vous pouvez joindre des photos), et je vous réponds rapidement avec un devis.`,
  },
  appli: {
    label: 'L’appli',
    kicker: 'L’appli SOLAR CAR 37',
    subject: `L’appli ${B.name}`,
    path: '/appli/',
    button: 'Installer l’appli',
    text: (p) => `Bonjour ${p},\n\nNotre appli est disponible : vos rendez-vous, vos factures et vos certificats de garantie au même endroit, la prise de rendez-vous en quelques secondes, et un bon d’achat de 10 € offert une fois l’appli installée sur votre téléphone.`,
  },
  // the clients to contact again (« Ma société », 22 December 2026): an offer to a client already
  // served, so each one says how to receive no more of them
  feux: {
    label: 'Proposer les feux',
    kicker: 'Pour votre véhicule',
    subject: 'Et si on s’occupait de vos feux ?',
    path: '/reservation/',
    button: 'Choisir mon créneau',
    text: (p) => `Bonjour ${p},\n\nJ’espère que vos vitres teintées vous donnent entière satisfaction. Beaucoup de clients poursuivent avec les feux : un film posé sur vos feux arrière, qui termine le look de la voiture et protège l’optique des rayures.\n\nVous pouvez choisir votre créneau en ligne, ou simplement répondre à cet e-mail avec une photo de vos feux : je vous dis ce qui est possible sur votre modèle.${STOP}`,
  },
  vitres: {
    label: 'Proposer les vitres',
    kicker: 'Pour votre véhicule',
    subject: 'Et si on teintait vos vitres ?',
    path: '/reservation/',
    button: 'Choisir mon créneau',
    text: (p) => `Bonjour ${p},\n\nJ’espère que vous êtes toujours content du travail réalisé sur votre véhicule. Si l’idée vous tente, je peux aussi m’occuper de vos vitres arrière : moins de chaleur, plus d’intimité, et une ligne plus affirmée.\n\nVous pouvez choisir votre créneau en ligne, ou répondre à cet e-mail : je vous donne le prix pour votre modèle.${STOP}`,
  },
  nouvelles: {
    label: 'Prendre des nouvelles',
    kicker: 'Un mot de l’atelier',
    subject: 'Des nouvelles de votre voiture ?',
    path: '/reservation/',
    button: 'Prendre rendez-vous',
    text: (p) => `Bonjour ${p},\n\nCela fait un moment que votre voiture est passée à l’atelier : tout tient bien ? Si vous voyez le moindre défaut, dites-le-moi, je regarde.\n\nEt si un nouveau projet vous tente (vitres, feux, covering, detailing), vous pouvez choisir votre créneau en ligne ou répondre à cet e-mail.${STOP}`,
  },
  libre: { label: 'Message libre', kicker: 'Un mot de l’atelier', subject: '', path: '', button: '', text: (p) => `Bonjour ${p},\n\n` },
};

export const signOff = () => `\n\nÀ très vite,\n${(B.owner || '').split(' ')[0]}`;

/** the button of a model: the site's page (the gift card: its amount already chosen) */
export const writeButton = (env, key, amount) => {
  const x = WRITE_MODELS[key];
  if (!x?.path) return null;
  const n = key === 'cadeau' ? giftAmount(amount) : null;
  return { href: `${String(env.SITE_URL || B.siteUrl).replace(/\/$/, '')}${x.path}${n ? `?montant=${encodeURIComponent(String(n))}` : ''}`, label: x.button };
};

/** the attachments: 25 MB together, Gmail's limit for an e-mail sent (and under the 40 MB of the
 *  sending service once encoded: 25 MB of files make 34 MB) */
export const WRITE_MAX = 25 * 1024 * 1024;
/** the files Gmail refuses, sent or received (support.google.com/mail/answer/6590) */
export const GMAIL_BLOCKED = 'ade adp apk appx appxbundle bat cab chm cmd com cpl diagcab diagcfg diagpack dll dmg ex ex_ exe hta img ins iso isp jar jnlp js jse lib lnk mde mjs msc msi msix msixbundle msp mst nsh pif ps1 scr sct shb sys vb vbe vbs vhd vxd wsc wsf wsh xll'.split(' ');
/** the extension Gmail refuses in a file's name, or '' */
export const blockedType = (filename) => {
  const m = /\.([a-z0-9_]+)$/i.exec(String(filename || '').trim());
  return m && GMAIL_BLOCKED.includes(m[1].toLowerCase()) ? m[1].toLowerCase() : '';
};
/** « 1,2 Mo », « 340 Ko » */
export const sizeText = (n) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1).replace('.', ',')} Mo` : `${Math.max(1, Math.round(n / 1024))} Ko`);
/** a file's name as sent: no path, no control character, 150 characters at most */
export const fileName = (s) =>
  String(s || '')
    .split(/[\\/]/)
    .pop()
    .replace(/[\u0000-\u001f\u007f"]/g, '')
    .trim()
    .slice(-150) || 'piece-jointe';
