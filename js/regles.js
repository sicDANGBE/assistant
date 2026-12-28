/* ============================================================================
   RÈGLES ET MONTANTS : le seul fichier à modifier quand un barème change.
   Partie 1 : chiffres.   Partie 2 : sources.   Partie 3 : démarches.
   Aucun code d'affichage ici. Utilisable dans le navigateur et dans Node.
   ========================================================================== */
(function (racine) {
'use strict';

/* ---------- 1. CHIFFRES ---------------------------------------------------- */
const CHIFFRES = {
  verifieLe: '2026-12-28',
  valableJusquau: '2026-12-31', // réversion, Aspa et allocation veuvage changent au 1er janvier ; RSA au 1er avril
  reversionBase: { taux: 54, age: 55, plafondSeul: 25001.60, plafondCouple: 40002.56, partSalairePriseEnCompte: 0.70, delaiMois: 12 },
  agirc: { taux: 60, age: 55, enfantsSansAge: 2, rappelMois: 12 },
  rci: { taux: 60, age: 55 },
  reversionPublique: { taux: 50, mariageAns: 4 },
  aspa: { age: 65, ageExceptions: 62, seul: 1043.59, couple: 1620.18, successionMetropole: 108586.14 },
  rsa: {
    age: 25,
    seul: [651.69, 977.54, 1173.05], parEnfantEnPlus: 260.68,
    majore: [836.85, 1115.80, 1394.75], majoreParEnfantEnPlus: 278.95,
    forfaitLogement: [78.20, 156.41, 193.55], // 1, 2, 3 personnes et plus
    plafondRevenuEnfant: 1162.80,
    majorationDureeMois: 12, majorationPeriodeMois: 18, majorationDemandeMois: 6
  },
  cej: { max: 566.17, reduit: 339.70, ageMin: 16, ageMax: 25 },
  capitalDeces: { salarie: 4009, publicMinimum: 16036, prioriteMois: 1, delaiMois: 24 },
  veuvage: { montant: 719.58, plafondMois: 899.48, ageMax: 55, delaiMois: 24, retroMois: 12 },
  c2s: { gratuite: [10421, 15632, 18758, 21885], gratuitePlus: 4169, payante: [14069, 21103, 25324, 29544], payantePlus: 5628 },
  logementProprietaireMois: 12,
  impotsMois: 2,
  asfAgeMax: 20,
  // [né à partir de (AAAA-MM), âge en mois]
  ageRetraite: [['1963-01', 753], ['1965-04', 756], ['1966-01', 759], ['1967-01', 762], ['1968-01', 765], ['1969-01', 768]]
};

/* ---------- 2. SOURCES ------------------------------------------------------
   maj = date affichée par l'organisme. verifie = date de notre lecture.
   etat : 'confirmee' (page lue) ou 'partielle' (un point reste à confirmer). */
const SP = 'https://www.service-public.gouv.fr/particuliers/vosdroits/';
const V = CHIFFRES.verifieLe;
const SOURCES = {
  proche: { titre: 'Un proche est décédé', org: 'Service Public', url: SP + 'F16507', maj: '1er octobre 2026', verifie: V, etat: 'confirmee' },
  base: { titre: 'Pension de réversion de l’Assurance retraite', org: 'Service Public', url: SP + 'F13104', maj: '1er janvier 2026', verifie: V, etat: 'confirmee' },
  msa: { titre: 'La retraite de réversion', org: 'MSA', url: 'https://www.msa.fr/lfp/retraite/reversion', maj: 'plafonds du 1er janvier 2026', verifie: V, etat: 'partielle', note: 'Âge et plafonds lus. Le taux de 54 % n’a pas été retrouvé sur la page de la MSA.' },
  agirc: { titre: 'La réversion Agirc-Arrco pour le conjoint', org: 'Agirc-Arrco', url: 'https://www.agirc-arrco.fr/mes-services-particuliers/les-experts-retraite/parole-experts/conditions-reversion-agirc-arrco/', maj: 'non indiquée', verifie: V, etat: 'confirmee' },
  rci: { titre: 'Réversion complémentaire des indépendants', org: 'Sécurité sociale des indépendants', url: 'https://www.secu-independants.fr/retraite/veuvage/pension-de-reversion/regime-complementaire/', maj: 'non indiquée', verifie: V, etat: 'partielle', note: 'Règles lues dans un extrait de recherche seulement. Le site affiche encore d’anciens plafonds.' },
  publicSP: { titre: 'Pension de réversion en cas de décès d’un fonctionnaire', org: 'Service Public', url: SP + 'F21819', maj: '21 février 2026', verifie: V, etat: 'confirmee' },
  sre: { titre: 'La veuve, le veuf et les ex-conjoints', org: 'Service des retraites de l’État', url: 'https://retraitesdeletat.gouv.fr/deces/la-reversion-les-droits/la-veuve-le-veuf-et-les-ex-conjoints', maj: '2026', verifie: V, etat: 'confirmee' },
  l38: { titre: 'Article L38 du Code des pensions civiles et militaires (loi du 19 février 2026)', org: 'Légifrance', url: 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000053549564', maj: '21 février 2026', verifie: V, etat: 'partielle', note: 'Texte lu dans un extrait de recherche : Légifrance bloque la lecture automatique. L’âge de 65 ans est confirmé par Service Public pour l’État et l’armée. Pour les agents territoriaux et hospitaliers, la fiche officielle ne mentionne pas cette condition d’âge.' },
  reversions: { titre: 'Demander ma réversion', org: 'Info Retraite', url: 'https://www.info-retraite.fr/portail-info/services/demander-ma-reversion', maj: 'service en ligne', verifie: V, etat: 'confirmee' },
  rsa: { titre: 'RSA : demandeur de 25 ans et plus', org: 'Service Public', url: SP + 'F19778', maj: '1er avril 2026', verifie: V, etat: 'confirmee' },
  rsaMajore: { titre: 'RSA parent isolé', org: 'Service Public', url: SP + 'F15553', maj: '1er avril 2026', verifie: V, etat: 'confirmee' },
  rsaCaf: { titre: 'Le RSA, support de présentation 2026', org: 'Caf des Hauts-de-Seine', url: 'https://www.caf.fr/sites/default/files/medias/921/Partenaires/visuels/Actualit%C3%A9/Supports_Webinaires/2026/RSA2026.pdf', maj: 'février 2026', verifie: V, etat: 'confirmee' },
  rsaSixMois: { titre: 'Code de l’action sociale et des familles, RSA (partie réglementaire)', org: 'Légifrance', url: 'https://www.legifrance.gouv.fr/codes/section_lc/LEGITEXT000006074069/LEGISCTA000006160902/', maj: 'non indiquée', verifie: V, etat: 'partielle', note: 'Le délai de 6 mois a été lu dans un extrait de recherche. À faire confirmer par la Caf.' },
  enfantCharge: { titre: 'Enfant à charge pour le RSA', org: 'Service Public', url: SP + 'F20199', maj: '1er décembre 2026', verifie: V, etat: 'confirmee' },
  cej: { titre: 'Contrat d’engagement jeune', org: 'Service Public', url: SP + 'F32700', maj: '1er avril 2026', verifie: V, etat: 'confirmee' },
  aspa: { titre: 'Allocation de solidarité aux personnes âgées (Aspa)', org: 'Service Public', url: SP + 'F16871', maj: '23 juin 2026', verifie: V, etat: 'confirmee' },
  aspaInapte: { titre: 'Aspa : notice de l’Assurance retraite', org: 'Assurance retraite', url: 'https://www.lassuranceretraite.fr/portail-info/files/live/sites/pub/files/PDF/allocation-solidarite-personnes-agees-aspa.pdf', maj: 'non indiquée', verifie: V, etat: 'partielle', note: 'L’accès dès 62 ans en cas d’inaptitude a été lu dans un extrait de recherche.' },
  capital: { titre: 'Capital décès d’un salarié du privé', org: 'Service Public', url: SP + 'F3005', maj: '1er avril 2026', verifie: V, etat: 'confirmee' },
  capitalPublic: { titre: 'Capital décès dans la fonction publique', org: 'Service Public', url: SP + 'F1544', maj: '1er avril 2026', verifie: V, etat: 'confirmee' },
  capitalIndep: { titre: 'Décès d’un proche : prestations et formalités', org: 'Assurance Maladie', url: 'https://www.ameli.fr/assure/remboursements/pensions-allocations-rentes/deces-proche-capital-deces', maj: '1er avril 2026', verifie: V, etat: 'partielle', note: 'Le site bloque la lecture automatique : montants des indépendants non affichés ici.' },
  veuvage: { titre: 'Allocation veuvage', org: 'Service Public', url: SP + 'F744', maj: '5 janvier 2026', verifie: V, etat: 'confirmee' },
  c2s: { titre: 'Complémentaire santé solidaire', org: 'Service Public', url: SP + 'F10027', maj: '1er juillet 2026', verifie: V, etat: 'confirmee' },
  apl: { titre: 'Aide personnalisée au logement (APL)', org: 'Service Public', url: SP + 'F12006', maj: '1er juillet 2026', verifie: V, etat: 'confirmee' },
  hlm: { titre: 'Logement social : transfert de bail après un décès', org: 'Service Public', url: SP + 'F1170', maj: '9 avril 2025', verifie: V, etat: 'confirmee' },
  logement: { titre: 'Droits du conjoint sur le logement du défunt', org: 'Service Public', url: SP + 'F1725', maj: '27 janvier 2026', verifie: V, etat: 'confirmee' },
  fsl: { titre: 'Fonds de solidarité pour le logement (FSL)', org: 'Service Public', url: SP + 'F1334', maj: '12 décembre 2025', verifie: V, etat: 'confirmee' },
  orphelinPrive: { titre: 'Pension d’orphelin au décès d’un salarié', org: 'Service Public', url: SP + 'F38890', maj: '1er janvier 2026', verifie: V, etat: 'confirmee' },
  orphelinPublic: { titre: 'Pension d’orphelin au décès d’un fonctionnaire', org: 'Service Public', url: SP + 'F21820', maj: '1er décembre 2026', verifie: V, etat: 'confirmee' },
  retraite: { titre: 'Âge de départ à la retraite', org: 'Service Public', url: SP + 'F14043', maj: '14 août 2026', verifie: V, etat: 'confirmee' }
};

/* ---------- Outils de date et de calcul ------------------------------------ */
const lire = s => { const [a, m, j] = s.split('-').map(Number); return new Date(a, m - 1, j || 1); };
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const plusMois = (d, n) => { const r = new Date(d.getFullYear(), d.getMonth() + n, 1); r.setDate(Math.min(d.getDate(), new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate())); return r; };
const finMois = d => new Date(d.getFullYear(), d.getMonth() + 1, 0);
const euros = (n, dec = 2) => n.toLocaleString('fr-FR', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + ' €';
const environ = n => 'environ ' + euros(Math.round(n), 0);
const dateFr = d => (d.getDate() === 1 ? '1er' : d.getDate()) + ' ' + d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
const moisFr = d => d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
const palier = (t, n, plus) => n < t.length ? t[n] : t[t.length - 1] + (n - t.length + 1) * plus;
const somme = o => Object.values(o).reduce((s, x) => s + (Number(x) || 0), 0);

/* Prochain anniversaire : 1er jour du mois donné (1-12), ou null si inconnu. */
function prochainAnniversaire(mois, auj) {
  if (!mois) return null;
  const a = new Date(auj.getFullYear(), mois - 1, 1);
  return a > auj ? a : new Date(auj.getFullYear() + 1, mois - 1, 1);
}
const dateAge = (age, mois, cible, auj) => { const p = prochainAnniversaire(mois, auj); return p && age < cible ? new Date(p.getFullYear() + cible - age - 1, p.getMonth(), 1) : null; };

/* Calcul du RSA pour une personne seule, avec ou sans enfants à charge. */
function calculRsa({ enfants = [], revenus = 0, forfait = true, majore = false }) {
  const R = CHIFFRES.rsa, n = enfants.length;
  const montant = majore ? palier(R.majore, n, R.majoreParEnfantEnPlus) : palier(R.seul, n, R.parEnfantEnPlus);
  const logement = forfait ? R.forfaitLogement[Math.min(n, 2)] : 0;
  const revEnfants = enfants.reduce((s, e) => s + (e.revenu || 0), 0);
  const total = Math.max(0, montant - logement - revenus - revEnfants);
  const lignes = [[(majore ? 'Montant majoré' : 'Montant de base') + ' pour ' + (n ? 'vous et ' + n + (n > 1 ? ' enfants' : ' enfant') : 'une personne seule'), montant]];
  if (logement) lignes.push(['Forfait logement', -logement]);
  if (revenus) lignes.push(['Vos revenus', -revenus]);
  if (revEnfants) lignes.push([n > 1 ? 'Revenus de vos enfants' : 'Revenus de votre enfant', -revEnfants]);
  return { total, lignes };
}

/* ---------- 3. DÉMARCHES ----------------------------------------------------
   evaluer(reponses, aujourd'hui) => { demarches, ecartees, faits }
   Une réponse inconnue vaut null (ou 'nsp') : on garde la piste et on le dit. */
function evaluer(r, auj) {
  const C = CHIFFRES, liste = [], ecartees = [];
  const ajoute = d => liste.push(d);
  const ecarte = (titre, raison, source) => ecartees.push({ titre, raison, source });

  const deces = r.dateDeces ? lire(r.dateDeces) : null;
  const apresDeces = n => deces ? plusMois(deces, n) : null;
  const moisEcoules = deces ? (auj - deces) / 2629800000 : null;
  const marie = r.lien === 'epoux' || r.lien === 'ex';
  const seul = r.couple === 'seul' || r.couple === 'nsp' || r.couple == null;
  const age = r.age ?? null;
  const reg = r.regimes || [];
  const regNsp = !reg.length || reg.includes('nsp');
  const prive = regNsp || reg.includes('prive'), pub = reg.includes('public');
  const indep = reg.includes('independant'), agri = reg.includes('agricole');
  const rev = r.revenus || null, revenus = rev ? somme(rev) : null;
  const dejaReversion = !!(rev && rev.reversion > 0);
  const aides = r.aides || [], aAide = a => aides.includes(a);
  const locataire = r.logement === 'hlm' || r.logement === 'locataire';
  const enfants = (r.enfants || []).map(e => ({ ...e, date25: e.age === 24 ? (e.mois25 ? lire(e.mois25) : null) : null }));
  const aCharge = enfants.filter(e => e.age != null && e.age < C.rsa.age && (e.revenu || 0) <= C.rsa.plafondRevenuEnfant);
  // Forfait logement : appliqué si aide au logement, hébergement gratuit ou propriétaire. Si doute, on l'applique (calcul prudent).
  const forfait = !(locataire && !aAide('apl') && !aides.includes('nsp') && aides.length > 0);
  const agePieces = ['Pièce d’identité', 'Acte de décès', 'Livret de famille ou acte de mariage', 'RIB (relevé d’identité bancaire)'];
  const reversionEnLigne = { texte: 'Demander la réversion sur Info Retraite', url: SOURCES.reversions.url };
  const nomDefunt = r.lien === 'enfant' ? 'votre parent' : 'la personne décédée';

  /* --- Complément de la réversion publique : toujours en tête --- */
  if (pub && marie && seul && r.mariage !== 'non' && (revenus == null || revenus < C.aspa.seul)) {
    const manque = revenus == null ? null : C.aspa.seul - revenus;
    const ageOk = age != null && age >= C.aspa.age;
    ajoute({
      id: 'complement', lot: 'maintenant', titre: ageOk ? 'Demander le complément de votre réversion' : 'Faire vérifier le complément de votre réversion',
      montant: manque == null ? null : 'Jusqu’à ' + euros(Math.round(manque), 0) + ' par mois' + (ageOk ? '' : ', si vous remplissez la condition d’âge'),
      pourquoi: 'Vos ressources semblent faibles. Vous pourriez avoir droit à un complément, versé avec la pension de réversion. Il peut porter le total de vos ressources à ' + euros(C.aspa.seul) + ' par mois.',
      attention: (ageOk ? 'Il faut aussi vivre en France de façon stable.' :
        'La règle a changé avec la loi du 19 février 2026. Il faut maintenant remplir la condition d’âge de l’Aspa : ' + C.aspa.age + ' ans en général. ' + (age != null ? 'À ' + age + ' ans, un refus est donc probable. ' : '') + 'Des exceptions existent dès ' + C.aspa.ageExceptions + ' ans, par exemple en cas de handicap ou d’inaptitude au travail. Demandez une réponse écrite. N’attendez pas cette réponse pour demander le RSA.') + (r.autresMariages === 'oui' || r.autresMariages === 'nsp' ? ' Si la réversion est partagée avec un autre conjoint, le complément peut être réduit en proportion.' : ''),
      qui: 'Service des retraites de l’État (fonctionnaire de l’État, militaire) ou CNRACL (agent territorial ou hospitalier)',
      pieces: ['Dernier relevé de pension de réversion', 'Justificatifs de toutes vos ressources', 'Dernier avis d’impôt', 'Justificatif de domicile en France', 'Notification de handicap ou d’inaptitude, si vous en avez une'],
      limite: { texte: 'Pas de date limite trouvée. Écrivez dès maintenant.', rappel: iso(plusMois(auj, 0)) },
      lien: { texte: 'Lire la règle du Service des retraites de l’État', url: SOURCES.sre.url },
      calcul: manque == null ? null : [{ titre: 'Complément maximum', lignes: [['Niveau de l’Aspa pour une personne seule', C.aspa.seul], ['Vos ressources actuelles', -revenus]], total: manque }],
      sources: ['publicSP', 'l38', 'sre', 'aspaInapte'], lettre: 'complement'
    });
  }

  /* --- Réversion : fonction publique et armée --- */
  if (pub && marie) {
    if (!seul) ecarte('Réversion de la fonction publique ou de l’armée', 'Le droit est suspendu pendant un remariage, un PACS ou un concubinage. Vous pouvez la redemander si cette union prend fin.', 'sre');
    else if (!dejaReversion) ajoute({
      id: 'reversion_publique', lot: 'maintenant', titre: 'Demander la réversion de la fonction publique ou de l’armée',
      montant: C.reversionPublique.taux + ' % de la retraite de base du défunt',
      pourquoi: 'Vous avez été marié avec ' + nomDefunt + '. Vous pourriez avoir droit à la moitié de sa retraite, sans condition d’âge ni de ressources. Elle n’est jamais automatique.',
      attention: r.mariage === 'oui' ? null : 'Une seule de ces conditions suffit : ' + C.reversionPublique.mariageAns + ' ans de mariage, un enfant ensemble, un mariage célébré au moins 2 ans avant la retraite du défunt, ou un mariage antérieur à son invalidité.',
      qui: 'Tous les régimes à la fois sur info-retraite.fr. Si le défunt travaillait encore : son administration.',
      pieces: agePieces.concat('Titre de pension du défunt, si vous l’avez'),
      limite: { texte: 'Pas de date limite trouvée pour ce régime. Demandez sans attendre.' },
      lien: reversionEnLigne, sources: ['publicSP', 'sre'], lettre: 'reversion'
    });
  }

  /* --- Réversion de base : privé, indépendant, agricole --- */
  if (marie && (prive || indep || agri)) {
    const B = C.reversionBase, plafond = seul ? B.plafondSeul : B.plafondCouple;
    const annuel = rev ? 12 * (revenus - (rev.salaire || 0) * (1 - B.partSalairePriseEnCompte)) : null;
    const caisses = [prive || indep ? 'Assurance retraite (39 60)' : null, agri ? 'MSA (régime agricole)' : null].filter(Boolean).join(' et ');
    if (age != null && age < B.age) {
      const d = dateAge(age, r.moisNaissance, B.age, auj);
      ajoute({
        id: 'reversion_base', lot: 'anticiper', titre: 'Demander la réversion à vos ' + B.age + ' ans',
        montant: B.taux + ' % de la retraite de base du défunt, au maximum',
        pourquoi: 'La retraite de base du privé peut être versée en partie au conjoint survivant à partir de ' + B.age + ' ans. Elle n’est jamais automatique.',
        qui: caisses, pieces: agePieces.concat('Dernier avis d’impôt'),
        limite: { date: d && iso(d), texte: d ? 'À partir de ' + moisFr(d) : 'À vos ' + B.age + ' ans' },
        lien: reversionEnLigne, sources: agri ? ['base', 'msa'] : ['base']
      });
    } else if (annuel != null && seul && annuel >= plafond) {
      ecarte('Réversion de base du privé', 'Vos revenus annuels semblent dépasser le plafond de ' + euros(plafond) + '. Refaites le point si vos revenus baissent.', 'base');
    } else {
      const lim = apresDeces(B.delaiMois), tard = lim && lim < auj;
      ajoute({
        id: 'reversion_base', lot: 'maintenant',
        titre: dejaReversion ? 'Vérifier que la réversion de base est bien versée' : 'Demander la réversion de la retraite de base',
        montant: B.taux + ' % de la retraite de base du défunt, au maximum',
        pourquoi: 'Vous avez été marié avec ' + nomDefunt + '. Vous pourriez avoir droit à une partie de sa retraite de base. Elle n’est jamais automatique.' + (r.couple === 'remarie' ? ' Le remariage ne l’empêche pas.' : ''),
        attention: 'Vos ressources doivent rester sous ' + euros(plafond) + ' brut par an (' + (seul ? 'personne seule' : 'couple, revenus des deux réunis') + '). Au-delà, la pension est réduite.' + (regNsp ? ' Vous ne connaissez pas les régimes du défunt : la demande en ligne les recherche pour vous.' : ''),
        qui: caisses, pieces: agePieces.concat('Dernier avis d’impôt', 'Justificatifs de vos ressources des 3 derniers mois'),
        limite: lim ? { date: iso(lim), texte: tard ? 'Le délai d’un an est passé (' + dateFr(lim) + '). Demandez quand même : le paiement partirait de votre demande.' : 'Avant le ' + dateFr(lim) + ' pour être payé dès le mois qui suit le décès' } : { texte: 'Dans l’année du décès, pour être payé dès le mois qui le suit' },
        lien: reversionEnLigne,
        calcul: annuel == null || !seul ? null : [{ titre: 'Vos ressources face au plafond (par an)', lignes: [['Plafond', plafond], ['Vos revenus retenus sur 12 mois' + (rev.salaire ? ' (salaire compté à 70 %)' : ''), -annuel]], total: plafond - annuel, libelleTotal: 'Marge sous le plafond', annuel: true }],
        sources: agri ? ['base', 'msa'] : ['base'], lettre: 'reversion'
      });
    }
  }

  /* --- Complémentaire Agirc-Arrco --- */
  if (marie && prive) {
    const A = C.agirc;
    if (r.couple === 'remarie') ecarte('Réversion complémentaire Agirc-Arrco', 'Elle est perdue définitivement en cas de remariage. Un PACS ou un concubinage ne la fait pas perdre.', 'agirc');
    else if (age != null && age < A.age && aCharge.length < A.enfantsSansAge) {
      const d = dateAge(age, r.moisNaissance, A.age, auj);
      ajoute({ id: 'agirc', lot: 'anticiper', titre: 'Demander la réversion Agirc-Arrco à vos ' + A.age + ' ans', montant: A.taux + ' % de la retraite complémentaire du défunt',
        pourquoi: 'L’Agirc-Arrco est la retraite complémentaire des salariés du privé. Elle s’ajoute à la retraite de base.',
        attention: 'Vous pourriez l’obtenir avant ' + A.age + ' ans si vous êtes invalide, ou si vous aviez 2 enfants à charge au moment du décès. Attention : un remariage la fait perdre définitivement.',
        qui: 'Agirc-Arrco (0 970 660 660)', pieces: agePieces, limite: { date: d && iso(d), texte: d ? 'À partir de ' + moisFr(d) : 'À vos ' + A.age + ' ans' }, lien: reversionEnLigne, sources: ['agirc'] });
    } else {
      const lim = apresDeces(A.rappelMois), tard = lim && lim < auj;
      ajoute({ id: 'agirc', lot: 'maintenant', titre: 'Demander la réversion complémentaire Agirc-Arrco', montant: A.taux + ' % de la retraite complémentaire du défunt',
        pourquoi: 'L’Agirc-Arrco est la retraite complémentaire des salariés du privé. Vous pourriez avoir droit à une partie de cette retraite, sans plafond de ressources. Demandez-la même si la réversion de base est refusée.',
        attention: 'Un remariage la fait perdre définitivement. Un PACS ou un concubinage ne la fait pas perdre.',
        qui: 'Agirc-Arrco (0 970 660 660)', pieces: agePieces,
        limite: lim ? { date: iso(lim), texte: tard ? 'Plus d’un an s’est écoulé. Demandez vite : le rappel est limité à un an.' : 'Avant le ' + dateFr(lim) + ' : le rappel est limité à un an' } : { texte: 'Dans l’année du décès : le rappel est limité à un an' },
        lien: reversionEnLigne, sources: ['agirc'], lettre: 'reversion' });
    }
  }
  if (marie && (indep || agri || reg.includes('autre'))) ajoute({
    id: 'autres_regimes', lot: 'maintenant', titre: 'Demander la réversion des autres caisses du défunt', montant: null,
    pourquoi: 'Chaque caisse a ses propres règles d’âge, de ressources et de mariage. La demande en ligne les interroge toutes en une fois.' + (indep ? ' Pour un indépendant, la complémentaire peut verser ' + C.rci.taux + ' % des droits du défunt dès ' + C.rci.age + ' ans.' : ''),
    qui: 'Info Retraite, pour toutes les caisses', pieces: agePieces.concat('Relevé de carrière ou relevés de retraite du défunt, si vous les avez'),
    limite: apresDeces(12) && apresDeces(12) > auj ? { date: iso(apresDeces(12)), texte: 'Par prudence, avant le ' + dateFr(apresDeces(12)) } : { texte: 'Le plus tôt possible. Les délais varient selon la caisse.' },
    lien: reversionEnLigne, sources: indep ? ['reversions', 'rci'] : ['reversions'], lettre: 'reversion' });
  if (!marie) ecarte('Pension de réversion', 'Elle est réservée aux personnes qui ont été mariées avec le défunt. Le PACS et le concubinage n’y donnent pas droit.', 'base');

  /* --- RSA --- */
  const conjointPerdu = ['epoux', 'pacs', 'concubin'].includes(r.lien);
  const premier25 = aCharge.filter(e => e.age === 24).sort((a, b) => (a.date25 || Infinity) - (b.date25 || Infinity))[0];
  const rsaPossible = !aAide('rsa') && (age == null || age < C.aspa.age) && (age == null || age >= C.rsa.age || aCharge.length > 0);
  let rsaAvant = null, rsaApres = null;
  if (rsaPossible && seul) {
    if (revenus != null) {
      rsaAvant = calculRsa({ enfants: aCharge, revenus, forfait });
      if (premier25 && (age == null || age >= C.rsa.age)) rsaApres = calculRsa({ enfants: aCharge.filter(e => e !== premier25), revenus, forfait });
    }
    const quand25 = premier25 && (premier25.date25 ? 'en ' + moisFr(premier25.date25) : 'dans l’année');
    if (rsaAvant && rsaAvant.total <= 0) ecarte('RSA (revenu de solidarité active)', 'Vos revenus semblent dépasser le montant du RSA pour votre foyer. Refaites le point s’ils baissent.', 'rsa');
    else {
      const calc = rsaAvant && [{ titre: rsaApres ? 'Avant les 25 ans de votre enfant' : 'Estimation du RSA', lignes: rsaAvant.lignes, total: rsaAvant.total }];
      if (calc && rsaApres) calc.push({ titre: 'Après les 25 ans de votre enfant', lignes: rsaApres.lignes, total: rsaApres.total });
      ajoute({
        id: 'rsa', lot: 'maintenant', titre: 'Demander le RSA',
        montant: rsaAvant ? (rsaApres ? environ(rsaAvant.total) + ' par mois, puis ' + environ(rsaApres.total) + ' après les 25 ans de votre enfant' : environ(rsaAvant.total) + ' par mois') : 'Montant à estimer avec la Caf',
        pourquoi: 'Le RSA (revenu de solidarité active) complète les revenus faibles. Vous pourriez avoir droit à cette aide, même en touchant une réversion.',
        attention: (premier25 ? 'Votre enfant aura 25 ans ' + quand25 + '. Il ne comptera plus dans votre foyer et votre RSA baissera. Prévenez la Caf à ce moment-là. ' : '') + (enfants.length > 1 ? 'Les allocations familiales, qui comptent aussi, ne sont pas dans ce calcul. ' : '') + (locataire && !aAide('apl') && forfait ? 'Nous avons retiré le forfait logement par prudence : il s’applique si vous touchez une aide au logement. ' : '') + 'Le RSA demande aussi des heures d’activité ou de démarches chaque semaine, adaptées à votre situation.',
        qui: 'Caf, ou MSA pour le régime agricole',
        pieces: ['Pièce d’identité', 'RIB', 'Justificatifs de ressources des 3 derniers mois, pour tout le foyer', 'Livret de famille', 'Acte de décès', 'Dernière quittance de loyer ou justificatif de logement'],
        limite: { date: iso(finMois(auj)), texte: 'Avant le ' + dateFr(finMois(auj)) + ' : le RSA part du 1er jour du mois de la demande' },
        lien: { texte: 'Voir le RSA sur le site de la Caf', url: 'https://www.caf.fr/allocataires/aides-et-demarches/droits-et-prestations/vie-professionnelle/le-revenu-de-solidarite-active-rsa' },
        calcul: calc, sources: ['rsa', 'enfantCharge', 'rsaCaf'], lettre: 'rsa'
      });
    }
    /* RSA majoré : veuvage + au moins une personne de moins de 25 ans à charge */
    if (conjointPerdu && aCharge.length && (moisEcoules == null || moisEcoules <= C.rsa.majorationPeriodeMois)) {
      const maj = revenus != null ? calculRsa({ enfants: aCharge, revenus, forfait, majore: true }) : null;
      const lim = apresDeces(C.rsa.majorationDemandeMois);
      if (!maj || maj.total > 0) ajoute({
        id: 'rsa_majore', lot: 'maintenant', titre: 'Faire vérifier le RSA majoré',
        montant: maj ? environ(maj.total) + ' par mois à la place du RSA de base' : null,
        pourquoi: 'Le RSA peut être augmenté après un veuvage, si vous vivez seul avec une personne de moins de 25 ans à charge. Vous pourriez avoir droit à ce montant pendant ' + C.rsa.majorationDureeMois + ' mois au plus.',
        attention: (premier25 ? 'La majoration s’arrête quand votre enfant n’est plus à charge, donc au plus tard à ses 25 ans. ' : '') + 'Demandez clairement à la Caf d’étudier la « majoration pour isolement ». Ce montant ne s’ajoute pas au RSA : il le remplace.',
        qui: 'Caf, ou MSA pour le régime agricole', pieces: ['Les mêmes pièces que pour le RSA', 'Acte de décès', 'Justificatif de la situation de votre enfant (contrats, bulletins de salaire)'],
        limite: lim && lim > auj ? { date: iso(lim), texte: 'Avant le ' + dateFr(lim) + ' pour garder la durée complète (délai à confirmer avec la Caf)' } : { texte: 'Dès maintenant, avec la demande de RSA' },
        lien: { texte: 'Lire la fiche officielle « RSA parent isolé »', url: SOURCES.rsaMajore.url },
        calcul: maj && [{ titre: 'Estimation du RSA majoré', lignes: maj.lignes, total: maj.total }],
        sources: ['rsaMajore', 'rsaCaf', 'rsaSixMois'], lettre: 'rsa'
      });
    }
  } else if (rsaPossible) ajoute({
    id: 'rsa', lot: 'trois', titre: 'Simuler un RSA pour votre couple', montant: null,
    pourquoi: 'Le RSA complète les revenus faibles. Pour un couple, les revenus des deux personnes comptent. Le simulateur officiel vous donnera une estimation.',
    qui: 'Caf, ou MSA pour le régime agricole', pieces: ['Justificatifs de ressources des 3 derniers mois, pour vous deux'], limite: { texte: 'Quand vous voulez : le RSA part du mois de la demande' },
    lien: { texte: 'Simuler toutes les aides sur Mes droits sociaux', url: 'https://www.mesdroitssociaux.gouv.fr/accueil/' }, sources: ['rsa'] });

  /* --- Partage entre conjoints --- */
  if (marie && (r.autresMariages === 'oui' || r.autresMariages === 'nsp')) {
    const exVivant = r.lien === 'epoux' ? 'l’ex-époux ou l’ex-épouse' : 'l’autre conjoint';
    ajoute({
      id: 'partage', lot: 'maintenant', titre: 'Vérifier le partage de la réversion', montant: null,
      pourquoi: (r.autresMariages === 'nsp' ? 'Si le défunt a été marié plusieurs fois' : 'Le défunt a été marié plusieurs fois') + ', la réversion se partage entre les conjoints, selon la durée de chaque mariage. ' + (dejaReversion ? 'Vérifiez si vos ' + euros(rev.reversion, 0) + ' tiennent compte de ce partage. Une part prévue pour ' + exVivant + ' peut réduire la vôtre.' : 'Une part peut donc revenir à ' + exVivant + '.'),
      attention: pub ? 'Dans la fonction publique et l’armée, une personne remariée, pacsée ou en concubinage n’a pas droit à sa part. Demandez si c’est le cas et comment votre part a été calculée. Si l’autre conjoint décède plus tard, sa part ne vous revient pas.' : 'À l’Agirc-Arrco, un ex-conjoint remarié n’a plus de part. Dans la retraite de base du privé, il peut en garder une.',
      qui: pub ? 'Service des retraites de l’État ou CNRACL' : 'La caisse qui verse la réversion',
      pieces: ['Notification de votre pension de réversion', 'Livret de famille ou acte de mariage', 'Jugement de divorce ou acte de naissance du défunt avec les mentions en marge, si vous les avez'],
      limite: { texte: 'Pas de date limite trouvée. Demandez le détail du calcul par écrit.' },
      lien: { texte: 'Voir un exemple de partage officiel', url: SOURCES[pub ? 'sre' : 'base'].url }, sources: pub ? ['sre', 'publicSP'] : ['base', 'agirc'], lettre: 'partage'
    });
  }

  /* --- Allocation veuvage --- */
  if (r.lien === 'epoux' && seul && age != null && age < C.veuvage.ageMax && (prive || agri || indep) && (revenus == null || revenus <= C.veuvage.plafondMois) && (moisEcoules == null || moisEcoules <= C.veuvage.delaiMois)) {
    const un = apresDeces(C.veuvage.retroMois), deux = apresDeces(C.veuvage.delaiMois), d = un && (un > auj ? un : deux);
    ajoute({ id: 'veuvage', lot: 'maintenant', titre: 'Demander l’allocation veuvage', montant: 'Jusqu’à ' + euros(C.veuvage.montant) + ' par mois, pendant 2 ans au plus',
      pourquoi: 'Vous êtes trop jeune pour la réversion de base du privé. Vous pourriez avoir droit à cette allocation, prévue avant 55 ans.',
      attention: 'Le défunt doit avoir cotisé à l’assurance vieillesse au moins 3 mois dans l’année avant son décès. Vos ressources ne doivent pas dépasser ' + euros(C.veuvage.plafondMois) + ' par mois.',
      qui: 'Assurance retraite (39 60) ou MSA', pieces: agePieces.concat('Justificatifs de ressources des 3 derniers mois'),
      limite: d ? { date: iso(d), texte: un > auj ? 'Avant le ' + dateFr(un) + ' pour être payé depuis le mois du décès' : 'Avant le ' + dateFr(deux) + ', dernier délai' } : { texte: 'Dans les 12 mois, et au plus tard 2 ans après le décès' },
      lien: { texte: 'Lire la fiche et trouver le formulaire', url: SOURCES.veuvage.url }, sources: ['veuvage'] });
  }

  /* --- Capital décès --- */
  if (['epoux', 'pacs', 'enfant'].includes(r.lien) && (moisEcoules == null || moisEcoules <= C.capitalDeces.delaiMois)) {
    const K = C.capitalDeces, un = apresDeces(K.prioriteMois), deux = apresDeces(K.delaiMois), actif = r.situationDefunt === 'activite' || r.situationDefunt === 'chomage', doute = !r.situationDefunt || r.situationDefunt === 'nsp';
    if ((prive || agri || indep) && (actif || doute || indep)) ajoute({
      id: 'capital', lot: 'maintenant', titre: 'Demander le capital décès de la Sécurité sociale', montant: prive || agri ? euros(K.salarie, 0) + ' en une fois, pour un salarié' : 'Montant propre aux indépendants : voir ameli.fr',
      pourquoi: 'C’est une somme versée aux proches quand le défunt travaillait encore, touchait le chômage ou une pension d’invalidité. Vous pourriez avoir droit à cette somme.',
      attention: (doute ? 'Le défunt devait être dans l’une de ces situations dans les 3 mois avant son décès. ' : '') + (indep && r.situationDefunt === 'retraite' ? 'Pour un indépendant déjà retraité, un capital existe aussi, sous conditions. ' : '') + 'Le capital peut compter dans les ressources du RSA : signalez-le à la Caf. Demandez aussi à l’employeur s’il existe un contrat de prévoyance.',
      qui: 'CPAM (caisse d’assurance maladie, 36 46) ou MSA du défunt', pieces: ['Formulaire de demande de capital décès', 'Acte de décès', 'Livret de famille', '3 derniers bulletins de salaire du défunt', 'RIB'],
      limite: un ? (un >= auj ? { date: iso(un), texte: 'Avant le ' + dateFr(un) + ' si vous étiez à la charge du défunt. Sinon, avant le ' + dateFr(deux) } : { date: iso(deux), texte: 'Avant le ' + dateFr(deux) + '. Le délai de priorité d’un mois est passé.' }) : { texte: 'Dans le mois si vous étiez à sa charge, et au plus tard dans les 2 ans' },
      lien: { texte: 'Lire la fiche et trouver le formulaire', url: SOURCES.capital.url }, sources: indep ? ['capital', 'capitalIndep'] : ['capital'], lettre: 'capital' });
    if (pub && (r.situationDefunt === 'activite' || doute)) ajoute({
      id: 'capital_public', lot: 'maintenant', titre: 'Demander le capital décès à l’administration', montant: r.situationDefunt === 'activite' ? 'Souvent une année de salaire brut du défunt' : null,
      pourquoi: 'Si l’agent public travaillait encore, ses proches pourraient avoir droit à un capital décès. Il est partagé entre l’époux ou partenaire de PACS et les enfants de moins de 21 ans.',
      qui: 'L’administration qui employait le défunt', pieces: ['Acte de décès', 'Livret de famille ou convention de PACS', 'RIB'], limite: { texte: 'Pas de délai court indiqué. Contactez l’employeur dès maintenant.' },
      lien: { texte: 'Lire la fiche officielle', url: SOURCES.capitalPublic.url }, sources: ['capitalPublic'] });
    if (!actif && !doute && !indep) ecarte('Capital décès', 'Il concerne surtout les personnes qui travaillaient, touchaient le chômage ou une pension d’invalidité. Le défunt était à la retraite.', pub ? 'capitalPublic' : 'capital');
  }

  /* --- Orphelins --- */
  if (r.lien === 'enfant') {
    if (pub && (age == null || age < 21)) ajoute({ id: 'orphelin_public', lot: 'maintenant', titre: 'Demander la pension d’orphelin', montant: '10 % de la retraite du parent décédé',
      pourquoi: 'Avant 21 ans, vous pourriez avoir droit à une part de la retraite de votre parent fonctionnaire ou militaire.', qui: 'Service des retraites de l’État ou CNRACL', pieces: ['Pièce d’identité', 'Acte de décès', 'Livret de famille', 'RIB'], limite: { texte: 'Le plus tôt possible' }, lien: { texte: 'Lire la fiche officielle', url: SOURCES.orphelinPublic.url }, sources: ['orphelinPublic'] });
    if (prive && (age == null || age < 26)) ajoute({ id: 'orphelin_prive', lot: 'maintenant', titre: 'Vérifier la pension d’orphelin du privé', montant: '54 % de la retraite de base du parent décédé',
      pourquoi: 'Si vos deux parents sont décédés, vous pourriez avoir droit à cette pension avant 22 ans, ou avant 26 ans si vous gagnez peu.', qui: 'Assurance retraite (39 60)', pieces: ['Pièce d’identité', 'Actes de décès des deux parents', 'RIB', 'Bulletins de salaire'],
      limite: apresDeces(12) && apresDeces(12) > auj ? { date: iso(apresDeces(12)), texte: 'Avant le ' + dateFr(apresDeces(12)) + ' pour être payé dès le mois qui suit le décès' } : { texte: 'Dans l’année du décès du second parent' }, lien: { texte: 'Lire la fiche officielle', url: SOURCES.orphelinPrive.url }, sources: ['orphelinPrive'] });
    if (age != null && age >= 16 && age <= C.cej.ageMax) ajoute({ id: 'cej', lot: 'trois', titre: 'Se renseigner sur le contrat d’engagement jeune', montant: 'Jusqu’à ' + euros(C.cej.max) + ' par mois',
      pourquoi: 'Ce contrat accompagne les jeunes de 16 à 25 ans vers l’emploi. Vous pourriez avoir droit à une allocation si vous n’êtes ni étudiant ni en formation.', qui: 'Mission locale ou France Travail (39 49)', pieces: ['Pièce d’identité', 'Avis d’impôt de votre foyer', 'RIB'], limite: { texte: 'Avant vos 26 ans' }, lien: { texte: 'Lire la fiche officielle', url: SOURCES.cej.url }, sources: ['cej'] });
  }

  /* --- Logement --- */
  if (locataire) {
    const hlm = r.logement === 'hlm';
    const texte = r.lien === 'epoux' ? 'Le bail continue pour l’époux qui habite le logement, même s’il n’était qu’au nom du défunt. Prévenez le bailleur pour mettre les documents à votre nom.'
      : r.lien === 'pacs' ? 'Si le bail était à vos deux noms, il continue pour vous. Sinon, vous pourriez obtenir son transfert : il faut le demander au bailleur.'
      : r.lien === 'concubin' ? 'Si vous aviez signé le bail, il continue pour vous. Sinon, vous pourriez obtenir son transfert si votre vie commune était connue' + (hlm ? '.' : ' et durait depuis au moins un an.')
      : r.lien === 'enfant' ? 'Si vous viviez avec votre parent depuis au moins un an, vous pourriez obtenir le transfert du bail' + (hlm ? ', sous condition de ressources.' : '.')
      : null;
    if (texte) ajoute({ id: 'bail', lot: r.lien === 'epoux' ? 'trois' : 'maintenant', titre: r.lien === 'epoux' ? 'Mettre le bail à votre nom' : 'Demander le transfert du bail', montant: null, pourquoi: texte,
      attention: 'Si vous n’habitiez pas dans le logement du défunt, cette démarche ne vous concerne pas.',
      qui: hlm ? 'Votre bailleur social (organisme HLM)' : 'Votre propriétaire ou l’agence', pieces: ['Acte de décès', 'Livret de famille, convention de PACS ou preuves de vie commune', 'Copie du bail', 'Attestation d’assurance habitation à votre nom'],
      limite: { texte: 'Pas de délai chiffré trouvé. Écrivez rapidement, en recommandé.' }, lien: { texte: 'Lire la fiche officielle', url: SOURCES[hlm ? 'hlm' : 'logement'].url }, sources: hlm ? ['hlm', 'logement'] : ['logement'], lettre: 'bail' });
    ajoute(aAide('apl') ? { id: 'aide_logement', lot: 'maintenant', titre: 'Déclarer le décès à la Caf pour l’aide au logement', montant: null,
      pourquoi: 'Votre foyer et vos revenus ont changé. L’aide au logement doit être recalculée. Elle pourrait augmenter.' + (premier25 ? ' Signalez aussi les 25 ans et les revenus de votre enfant.' : ''),
      qui: 'Caf (32 30) ou MSA', pieces: ['Acte de décès', 'Justificatifs de vos ressources', 'Quittance de loyer'], limite: { date: iso(finMois(auj)), texte: 'Dès que possible, de préférence avant le ' + dateFr(finMois(auj)) }, lien: { texte: 'Lire la fiche officielle', url: SOURCES.apl.url }, sources: ['apl'], lettre: 'rsa' }
      : { id: 'aide_logement', lot: 'maintenant', titre: 'Demander une aide au logement', montant: 'À estimer avec le simulateur de la Caf',
      pourquoi: 'Vous êtes locataire. Avec un seul revenu, vous pourriez avoir droit à l’APL ou à une autre aide au loyer.', qui: 'Caf (32 30) ou MSA', pieces: ['Bail et quittance de loyer', 'RIB', 'Justificatifs de ressources', 'Acte de décès'],
      limite: { date: iso(finMois(auj)), texte: 'Avant le ' + dateFr(finMois(auj)) + ' : l’aide part du mois qui suit la demande' }, lien: { texte: 'Lire la fiche officielle', url: SOURCES.apl.url }, sources: ['apl'] });
  }
  if (r.logement === 'proprietaire' && r.lien !== 'ex' && r.lien !== 'nsp') {
    const lim = apresDeces(C.logementProprietaireMois), passe = lim && lim < auj;
    const texte = { epoux: 'L’époux survivant peut souvent rester à vie dans le logement du couple. Il faut dire que vous le voulez dans l’année du décès. Si d’autres personnes possèdent aussi le logement, le droit peut être limité à un an.', pacs: 'Le partenaire de PACS peut en principe rester un an dans le logement, sauf si un testament dit le contraire.', concubin: 'Sans mariage ni PACS, vous n’avez pas de droit automatique à rester. Voyez vite un notaire, surtout si le logement était au nom du défunt.', enfant: 'Le logement du parent entre dans la succession. Un notaire est nécessaire pour un bien immobilier.' }[r.lien];
    ajoute({ id: 'logement_proprio', lot: r.lien === 'concubin' ? 'maintenant' : 'trois', titre: 'Protéger votre droit au logement', montant: null, pourquoi: texte, attention: 'Ces règles concernent le logement où vous viviez, s’il appartenait au défunt ou au couple.', qui: 'Notaire chargé de la succession', pieces: ['Acte de décès', 'Livret de famille ou convention de PACS', 'Titre de propriété', 'Testament, s’il existe'],
      limite: lim && !passe ? { date: iso(lim), texte: 'Avant le ' + dateFr(lim) } : { texte: passe ? 'Le délai d’un an est passé. Voyez un notaire rapidement.' : 'Dans l’année du décès' }, lien: { texte: 'Lire la fiche officielle', url: SOURCES.logement.url }, sources: ['logement'] });
  }
  if (revenus == null || revenus < 1300) ajoute({ id: 'fsl', lot: 'trois', titre: 'Demander l’aide du FSL en cas de difficulté', montant: null,
    pourquoi: 'Le FSL (Fonds de solidarité pour le logement) peut aider à payer un loyer en retard, l’énergie ou l’eau. C’est un prêt ou une aide à ne pas rembourser. Chaque département fixe ses règles.', qui: 'Une assistante sociale : mairie, CCAS, département ou Caf',
    pieces: ['Factures ou loyers impayés', 'Justificatifs de ressources du foyer', 'Quittance de loyer ou titre de propriété', 'RIB'], limite: { texte: 'Dès le premier impayé, sans attendre' }, lien: { texte: 'Lire la fiche officielle', url: SOURCES.fsl.url }, sources: ['fsl'] });

  /* --- Santé --- */
  if (!aAide('c2s') && seul) {
    const n = aCharge.length, an = revenus == null ? null : 12 * (revenus + aCharge.reduce((s, e) => s + (e.revenu || 0), 0) + (forfait ? C.rsa.forfaitLogement[Math.min(n, 2)] : 0));
    const g = palier(C.c2s.gratuite, n, C.c2s.gratuitePlus), p = palier(C.c2s.payante, n, C.c2s.payantePlus);
    if (an == null || an <= p) ajoute({ id: 'c2s', lot: 'trois', titre: 'Demander la Complémentaire santé solidaire', montant: an == null ? null : an <= g ? 'Elle pourrait être gratuite' : 'Elle pourrait être accordée avec une petite participation',
      pourquoi: 'Elle remplace une mutuelle et paie ce que l’Assurance Maladie ne rembourse pas. Vous pourriez avoir droit à cette aide.', attention: 'Si vous obtenez le RSA, elle est normalement attribuée sans démarche. L’organisme regarde vos 12 derniers mois de revenus : ceux du passé peuvent être plus élevés.',
      qui: 'CPAM (36 46) ou MSA', pieces: ['Dernier avis d’impôt', 'Justificatifs de ressources des 12 derniers mois', 'Acte de décès', 'Justificatif de votre mutuelle actuelle'], limite: { texte: 'Quand vous voulez. Faites-le avant la fin de votre mutuelle actuelle.' },
      lien: { texte: 'Lire la fiche et faire la demande', url: SOURCES.c2s.url }, calcul: an == null ? null : [{ titre: 'Vos ressources face au plafond gratuit (par an)', lignes: [['Plafond gratuit pour ' + (n + 1) + (n ? ' personnes' : ' personne'), g], ['Ressources du foyer sur 12 mois' + (forfait ? ', forfait logement compris' : ''), -an]], total: g - an, libelleTotal: g >= an ? 'Marge sous le plafond' : 'Dépassement', annuel: true }], sources: ['c2s'] });
  }
  if (conjointPerdu && seul && enfants.some(e => e.age != null && e.age < C.asfAgeMax)) ajoute({ id: 'asf', lot: 'trois', titre: 'Demander l’allocation de soutien familial', montant: null,
    pourquoi: 'Cette allocation aide la personne qui élève seule un enfant. Vous pourriez avoir droit à l’ASF.', qui: 'Caf ou MSA', pieces: ['Livret de famille', 'Acte de décès', 'RIB'], limite: { date: iso(finMois(auj)), texte: 'Le plus tôt possible' }, lien: { texte: 'Lire la fiche « Un proche est décédé »', url: SOURCES.proche.url }, sources: ['proche'] });

  /* --- Impôts --- */
  if (r.lien === 'epoux' || r.lien === 'pacs') {
    const lim = apresDeces(C.impotsMois);
    ajoute({ id: 'impots', lot: 'trois', titre: 'Prévenir les impôts', montant: null, pourquoi: 'Votre taux de prélèvement doit être recalculé à votre seul nom. L’année suivante, il faudra faire deux déclarations : une pour le couple jusqu’au décès, une pour vous ensuite.', qui: 'Centre des finances publiques, ou impots.gouv.fr', pieces: ['Acte de décès', 'Dernier avis d’impôt'],
      limite: lim ? (lim >= auj ? { date: iso(lim), texte: 'Avant le ' + dateFr(lim) } : { texte: 'Le délai de 2 mois est passé. Faites-le dès que vous pouvez.' }) : { texte: 'Dans les 2 mois après le décès' }, lien: { texte: 'Voir la page des impôts', url: 'https://www.impots.gouv.fr/particulier/questions/je-dois-declarer-le-deces-dun-proche' }, sources: ['proche'] });
  }

  /* --- L'enfant qui a ou aura bientôt 25 ans --- */
  const jeune = premier25 || enfants.find(e => e.age === 25 && (e.revenu || 0) < C.rsa.seul[0]);
  if (jeune) {
    const d = jeune.date25, bientot = jeune.age === 25 || (d && d <= plusMois(auj, 3));
    const f = C.rsa.forfaitLogement[0], est = Math.max(0, C.rsa.seul[0] - f - (jeune.revenu || 0));
    ajoute({
      id: 'rsa_enfant', lot: bientot ? 'trois' : 'anticiper', titre: jeune.age === 25 ? 'Étudier le RSA de votre enfant' : 'Préparer le RSA de votre enfant pour ses 25 ans',
      montant: environ(est) + ' par mois, pour votre enfant',
      pourquoi: 'À 25 ans, votre enfant ne compte plus dans votre foyer pour le RSA. Il pourrait avoir droit au sien, avec son propre dossier.',
      attention: 'Comparez avant de choisir : le RSA et le contrat d’engagement jeune (CEJ) à son nom ne se cumulent pas. Le CEJ peut être demandé avant ses 25 ans, et jusqu’à la veille de ses 26 ans. Demandez à la Caf l’effet de cette allocation sur votre propre RSA.',
      comparaison: { titre: 'RSA ou contrat d’engagement jeune ?', colonnes: ['', 'RSA à 25 ans', 'Contrat d’engagement jeune'], lignes: [
        ['Montant', environ(est) + ' par mois', 'Jusqu’à ' + euros(C.cej.max) + ' par mois, ou ' + euros(C.cej.reduit) + ' selon l’impôt du foyer'],
        ['Durée', 'Tant que les conditions sont remplies', 'Durée limitée, fixée avec le conseiller'],
        ['Salaire d’intérim', 'Déduit dans cette estimation', 'Déduit en partie'],
        ['Engagement', '15 à 20 h d’activité par semaine', '15 à 20 h de programme par semaine'],
        ['Où demander', 'Caf ou MSA', 'Mission locale ou France Travail']] },
      qui: 'Caf pour le RSA. Mission locale ou France Travail (39 49) pour le contrat.', pieces: ['Pièce d’identité de l’enfant', 'RIB à son nom', 'Bulletins de salaire des 3 derniers mois', 'Attestation d’hébergement signée par vous'],
      limite: d ? { date: iso(d), texte: 'Dès ses 25 ans, en ' + moisFr(d) + '. Le RSA part du mois de la demande.' } : { texte: jeune.age === 25 ? 'Dès maintenant : le RSA part du mois de la demande' : 'Le mois de ses 25 ans' },
      lien: { texte: 'Simuler ses aides sur Mes droits sociaux', url: 'https://www.mesdroitssociaux.gouv.fr/accueil/' },
      calcul: [{ titre: 'RSA de votre enfant, hébergé chez vous', lignes: [['Montant de base pour une personne seule', C.rsa.seul[0]], ['Forfait logement (hébergé gratuitement)', -f]].concat(jeune.revenu ? [['Ses revenus moyens', -jeune.revenu]] : []), total: est }],
      sources: ['rsa', 'enfantCharge', 'cej', 'rsaCaf']
    });
  }

  /* --- Aspa --- */
  const plafAspa = seul ? C.aspa.seul : C.aspa.couple;
  if (!aAide('aspa') && age != null && age >= 60 && (revenus == null || revenus < plafAspa)) {
    const d = dateAge(age, r.moisNaissance, C.aspa.age, auj), ok = age >= C.aspa.age;
    ajoute({
      id: 'aspa', lot: ok ? 'maintenant' : 'anticiper', titre: ok ? 'Demander l’Aspa' : 'Demander l’Aspa à vos ' + C.aspa.age + ' ans',
      montant: 'Jusqu’à ' + euros(plafAspa) + ' par mois au total, ' + (seul ? 'pour une personne seule' : 'pour un couple'),
      pourquoi: 'L’Aspa (allocation de solidarité aux personnes âgées) est l’ancien minimum vieillesse. Elle complète vos ressources jusqu’à ce niveau. ' + (ok ? 'Vous pourriez avoir droit à cette aide.' : 'Vous pourriez avoir droit à cette aide à ' + C.aspa.age + ' ans si vos ressources restent faibles.'),
      attention: (pub && marie ? 'Le complément de réversion de la fonction publique vise le même niveau. L’un ou l’autre suffit : demandez à votre caisse. ' : '') + 'Après votre décès, l’Aspa peut être reprise en partie sur votre succession, seulement au-delà de ' + euros(C.aspa.successionMetropole) + ' en métropole. Certaines personnes peuvent la demander avant ' + C.aspa.age + ' ans (handicap, inaptitude, carrière longue).',
      qui: 'Votre caisse de retraite. Sans retraite : la mairie.', pieces: ['Pièce d’identité', 'Relevés de toutes vos retraites', 'Justificatifs de ressources des 3 derniers mois', 'Dernier avis d’impôt', 'RIB'],
      limite: ok ? { date: iso(finMois(auj)), texte: 'Avant le ' + dateFr(finMois(auj)) + ' : l’aide part du mois qui suit la demande' } : { date: d && iso(d), texte: (d ? 'En ' + moisFr(d) : 'À vos ' + C.aspa.age + ' ans, dans environ ' + (C.aspa.age - age) + ' an' + (C.aspa.age - age > 1 ? 's' : '')) + '. Préparez le dossier quelques mois avant.' },
      lien: { texte: 'Lire la fiche et trouver le formulaire', url: SOURCES.aspa.url },
      calcul: revenus == null || !seul ? null : [{ titre: 'Estimation avec vos ressources actuelles', lignes: [['Niveau de l’Aspa', plafAspa], ['Vos ressources actuelles', -revenus]], total: plafAspa - revenus }],
      sources: ['aspa', 'aspaInapte']
    });
  }
  /* --- Sa propre retraite --- */
  if (age != null && age >= 60 && age < 67 && !(rev && rev.retraite > 0)) {
    const naissance = r.moisNaissance ? (() => { const p = prochainAnniversaire(r.moisNaissance, auj); return new Date(p.getFullYear() - age - 1, p.getMonth(), 1); })() : null;
    const ligne = naissance && C.ageRetraite.filter(([d]) => lire(d) <= naissance).pop();
    const depart = ligne && plusMois(naissance, ligne[1]);
    const enMots = ligne && Math.floor(ligne[1] / 12) + ' ans' + (ligne[1] % 12 ? ' et ' + ligne[1] % 12 + ' mois' : '');
    ajoute({ id: 'retraite', lot: 'anticiper', titre: 'Faire le point sur votre propre retraite', montant: null,
      pourquoi: 'Si vous avez travaillé, même peu, vous pourriez avoir droit à votre propre retraite. Elle s’ajoute à la réversion' + (enMots ? '. D’après votre âge, le départ serait possible vers ' + enMots + '.' : '.'), attention: 'La Caf peut vous demander de faire valoir ce droit avant de poursuivre le RSA.',
      qui: 'Assurance retraite (39 60)', pieces: ['Relevé de carrière', 'Pièce d’identité', 'RIB'], limite: depart && depart > auj ? { date: iso(plusMois(depart, -6)), texte: 'Départ possible vers ' + moisFr(depart) + '. Faites la demande environ 6 mois avant.' } : { texte: 'Prenez rendez-vous dans les prochains mois' }, lien: { texte: 'Lire la fiche officielle', url: SOURCES.retraite.url }, sources: ['retraite'] });
  }
  if (aAide('rsa') && aCharge.length && seul && conjointPerdu && (moisEcoules == null || moisEcoules <= 18)) ajoute({ id: 'rsa_majore', lot: 'maintenant', titre: 'Faire vérifier le RSA majoré', montant: null, pourquoi: 'Vous touchez déjà le RSA. Après un veuvage, avec une personne de moins de 25 ans à charge, vous pourriez avoir droit à un montant plus élevé.', qui: 'Caf ou MSA', pieces: ['Acte de décès', 'Livret de famille'], limite: { date: iso(finMois(auj)), texte: 'Déclarez le décès dès maintenant' }, lien: { texte: 'Lire la fiche officielle', url: SOURCES.rsaMajore.url }, sources: ['rsaMajore', 'rsaCaf'], lettre: 'rsa' });

  const rang = { maintenant: 0, trois: 1, anticiper: 2 };
  const demarches = liste.map((d, i) => [d, i]).sort((a, b) => rang[a[0].lot] - rang[b[0].lot] || a[1] - b[1]).map(x => x[0]);
  return { demarches, ecartees, faits: { rsaAvant: rsaAvant && rsaAvant.total, rsaApres: rsaApres && rsaApres.total } };
}

/* Cas de test : dates calculées par rapport au jour d'ouverture. */
function exemple(auj) {
  const d25 = plusMois(new Date(auj.getFullYear(), auj.getMonth(), 1), 2);
  return {
    dateDeces: iso(plusMois(auj, -3)), lien: 'epoux', age: 62, moisNaissance: plusMois(auj, 5).getMonth() + 1, couple: 'seul',
    regimes: ['public'], situationDefunt: 'retraite', mariage: 'oui', autresMariages: 'oui',
    revenus: { salaire: 0, retraite: 0, reversion: 416, remplacement: 0, autres: 0 },
    enfants: [{ age: 24, revenu: 45, mois25: iso(d25).slice(0, 7) }], logement: 'hlm', aides: ['apl']
  };
}

const api = { CHIFFRES, SOURCES, evaluer, exemple, calculRsa, outils: { lire, iso, plusMois, finMois, euros, dateFr, moisFr } };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else racine.REGLES = api;
})(typeof self !== 'undefined' ? self : this);
