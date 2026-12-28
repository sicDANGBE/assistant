/* Interface. Aucun montant ni règle ici : tout vient de regles.js. */
(function () {
'use strict';
const { CHIFFRES, SOURCES, evaluer, exemple, outils } = REGLES;
const { euros, dateFr, lire, iso } = outils;
const $ = s => document.querySelector(s), main = $('#contenu');
const auj = new Date(new Date().setHours(0, 0, 0, 0));
const h = t => String(t ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const MOIS = Array.from({ length: 12 }, (_, i) => new Date(2026, i, 1).toLocaleDateString('fr-FR', { month: 'long' }));
const CLE = 'apres-un-deces';
const NSP = 'Je ne sais pas';

/* --- Mémoire : seulement sur cet appareil --- */
const vide = () => ({ reponses: {}, faits: [], pieces: [], fini: false });
let perso = vide(), demo = null;
try { const v = JSON.parse(localStorage.getItem(CLE)); if (v && v.reponses) perso = Object.assign(vide(), v); } catch (e) { /* stockage indisponible : on continue sans */ }
const etat = () => demo || perso;
const garder = () => { if (!demo) try { localStorage.setItem(CLE, JSON.stringify(perso)); } catch (e) { /* idem */ } };
let courrier = {}; // champs des lettres : jamais enregistrés

/* --- Questions --- */
const marie = r => r.lien === 'epoux' || r.lien === 'ex';
const QUESTIONS = [
  { id: 'dateDeces', type: 'date', q: 'Quand votre proche est-il décédé ?', aide: 'La date sert à calculer vos délais.' },
  { id: 'lien', type: 'un', q: 'Quel est votre lien avec la personne décédée ?', o: [['epoux', 'Époux ou épouse', 'Vous étiez mariés au moment du décès'], ['ex', 'Ex-époux ou ex-épouse', 'Vous étiez divorcés'], ['pacs', 'Partenaire de PACS'], ['concubin', 'Concubin ou concubine', 'Vous viviez ensemble sans mariage ni PACS'], ['enfant', 'Son enfant'], ['nsp', NSP]] },
  { id: 'age', type: 'age', q: 'Quel âge avez-vous ?', aide: 'Certaines aides commencent à 55 ou 65 ans.' },
  { id: 'couple', type: 'un', q: 'Vivez-vous seul ou en couple aujourd’hui ?', aide: 'Vos enfants ne comptent pas dans cette question.', o: [['seul', 'Je vis sans conjoint'], ['concubinage', 'Je vis en couple, sans mariage ni PACS'], ['pacs', 'Je suis pacsé'], ['remarie', 'Je suis marié ou remarié', 'Avec une autre personne que le défunt'], ['nsp', NSP]] },
  { id: 'regimes', type: 'plusieurs', q: 'Où la personne décédée a-t-elle travaillé ?', aide: 'Vous pouvez cocher plusieurs réponses. Cela indique ses caisses de retraite.', o: [['prive', 'Dans le privé', 'Salarié d’une entreprise ou d’une association'], ['public', 'Fonction publique ou armée', 'Fonctionnaire, militaire, agent d’hôpital ou de mairie'], ['independant', 'À son compte', 'Artisan, commerçant, micro-entrepreneur'], ['agricole', 'Dans l’agriculture'], ['autre', 'Autre régime', 'Par exemple SNCF, professions libérales'], ['nsp', NSP]] },
  { id: 'situationDefunt', type: 'un', q: 'Au moment du décès, quelle était sa situation ?', si: r => r.lien !== 'ex' && r.lien !== 'concubin', o: [['retraite', 'À la retraite'], ['activite', 'Au travail', 'Ou en arrêt maladie'], ['chomage', 'Au chômage ou en invalidité', 'Avec une allocation ou une pension'], ['nsp', NSP]] },
  { id: 'mariage', type: 'un', q: 'Votre mariage a-t-il duré 4 ans, ou avez-vous eu un enfant ensemble ?', aide: 'Une seule des deux conditions suffit. Cette règle concerne la fonction publique et l’armée.', si: r => marie(r) && (r.regimes || []).includes('public'), o: [['oui', 'Oui, au moins une des deux'], ['non', 'Non, aucune des deux'], ['nsp', NSP]] },
  { id: 'autresMariages', type: 'un', q: 'La personne décédée a-t-elle été mariée avec quelqu’un d’autre ?', aide: 'Avant ou après vous. La pension peut alors être partagée.', si: marie, o: [['oui', 'Oui'], ['non', 'Non'], ['nsp', NSP]] },
  { id: 'revenus', type: 'revenus', q: 'Quels sont vos revenus chaque mois ?', aide: 'Indiquez une moyenne nette des 3 derniers mois. Laissez vide si vous ne touchez rien. Ne comptez pas l’aide au logement ni le RSA.' },
  { id: 'enfants', type: 'enfants', q: 'Combien d’enfants vivent chez vous ?', aide: 'Comptez aussi vos enfants adultes s’ils habitent avec vous.' },
  { id: 'logement', type: 'un', q: 'Quel est votre logement ?', o: [['hlm', 'Je loue un logement social (HLM)'], ['locataire', 'Je loue à un propriétaire privé'], ['proprietaire', 'Mon logement appartient à ma famille ou à moi', 'Par exemple au couple ou au défunt'], ['heberge', 'Je suis hébergé gratuitement'], ['nsp', NSP]] },
  { id: 'aides', type: 'plusieurs', q: 'Quelles aides recevez-vous déjà ?', aide: 'Vous pouvez cocher plusieurs réponses.', o: [['apl', 'Aide au logement', 'APL, ALS ou ALF'], ['rsa', 'RSA'], ['c2s', 'Complémentaire santé solidaire'], ['aspa', 'Aspa', 'Ancien minimum vieillesse'], ['aucune', 'Aucune de ces aides'], ['nsp', NSP]] }
];
const REVENUS = [['salaire', 'Salaire'], ['reversion', 'Pension de réversion', 'Si vous la touchez déjà'], ['retraite', 'Votre propre retraite'], ['remplacement', 'Chômage, arrêt maladie, invalidité'], ['autres', 'Autres revenus', 'Pension alimentaire, loyers reçus…']];
const visibles = () => QUESTIONS.filter(q => !q.si || q.si(perso.reponses));
/* Réponses utiles seulement : une question devenue inutile ne doit pas influencer le résultat. */
const utiles = r => Object.fromEntries(QUESTIONS.filter(q => !q.si || q.si(r)).filter(q => q.id in r).map(q => [q.id, r[q.id]]).concat([['moisNaissance', r.moisNaissance ?? null]]));

/* --- Affichage d'un écran --- */
function ecran(html, titre) {
  main.innerHTML = html;
  document.title = titre + ' | Après un décès';
  scrollTo(0, 0);
  const t = main.querySelector('h1'); if (t && ecran.pret) { t.tabIndex = -1; t.focus({ preventScroll: true }); } ecran.pret = true;
  $('#impression').innerHTML = '';
}
const aller = v => { if (location.hash === '#' + v) route(); else location.hash = v; };

function accueil() {
  const n = Object.keys(perso.reponses).length;
  ecran(`<div class="hero"><div class="page">
    <h1>Un proche est décédé. Voyons ce que vous pouvez demander.</h1>
    <svg class="fil" viewBox="0 0 360 150" role="img" aria-label="Un fil emmêlé se démêle et relie trois étapes : maintenant, 3 mois, plus tard.">
      <path class="trace" pathLength="1" fill="none" stroke="#f2c14e" stroke-width="5" stroke-linecap="round" d="M-6 58C24 8 92 20 78 66S14 104 22 62 96 10 104 58 50 112 40 76 82 26 112 48 90 100 66 84 58 40 88 42 128 88 154 74H372"/>
      <g fill="#3a2456" stroke="#f2c14e" stroke-width="5"><circle cx="170" cy="74" r="10"/><circle cx="246" cy="74" r="10"/><circle cx="322" cy="74" r="10"/></g>
      <g text-anchor="middle"><text x="166" y="112">Maintenant</text><text x="246" y="50">3 mois</text><text x="314" y="112">Plus tard</text></g></svg>
    <p>Répondez à quelques questions simples. Vous saurez quoi demander, à qui, dans quel ordre et avant quelle date.</p>
    ${n ? `<button type="button" class="principal" id="reprendre">${perso.fini ? 'Revoir mes démarches' : 'Reprendre où j’en étais'}</button><button type="button" class="second" id="commencer">Recommencer</button>` : '<button type="button" class="principal" id="commencer">Commencer</button>'}
    <button type="button" class="second" id="exemple" style="margin:0">Voir un exemple</button></div></div>
    <div class="page"><h2>Ce qu’il faut savoir</h2><ul class="promesses">
    <li><strong>Moins de 5 minutes</strong>12 questions au plus. Vous pouvez toujours répondre « Je ne sais pas ».</li>
    <li><strong>Vos réponses restent sur cet appareil</strong>Pas de compte, pas de cookie publicitaire, aucun envoi. Un bouton permet de tout effacer.</li>
    <li><strong>Nous ne demandons jamais</strong>votre numéro de sécurité sociale, ni un mot de passe, ni votre nom pour répondre aux questions.</li>
    <li><strong>Des estimations, pas des décisions</strong>Les montants sont ceux de 2026. Seuls les organismes décident.</li></ul></div>`, 'Accueil');
  $('#commencer').onclick = () => { demo = null; perso = vide(); garder(); aller('question-1'); };
  if (n) $('#reprendre').onclick = () => { demo = null; const i = visibles().findIndex(q => !(q.id in perso.reponses)); aller(perso.fini || i < 0 ? 'demarches' : 'question-' + (i + 1)); };
  $('#exemple').onclick = () => { demo = { reponses: exemple(auj), faits: [], pieces: [] }; aller('demarches'); };
}

/* --- Questionnaire --- */
const nombre = v => { const t = String(v ?? '').replace(/[\s€]/g, '').replace(',', '.'); return t === '' ? 0 : /^\d+(\.\d+)?$/.test(t) ? Number(t) : NaN; };
const optMois = (choisi, vide) => `<option value="">${vide}</option>` + MOIS.map((m, i) => `<option value="${i + 1}"${choisi === i + 1 ? ' selected' : ''}>${m}</option>`).join('');
const argent = (id, label, aide, v) => `<div class="champ"><label for="${id}">${label}${aide ? `<small>${aide}</small>` : ''}</label><div class="unite"><input id="${id}" inputmode="decimal" autocomplete="off" value="${v ? h(String(v).replace('.', ',')) : ''}"><span>€ par mois</span></div></div>`;

function question(num) {
  demo = null;
  const liste = visibles(), i = Math.min(Math.max(num, 1), liste.length) - 1, q = liste[i], r = perso.reponses, v = r[q.id];
  let corps = '', inconnu = false;
  if (q.type === 'un' || q.type === 'plusieurs') {
    const multi = q.type === 'plusieurs', sel = multi ? v || [] : [v];
    corps = q.o.map(([val, lab, aide]) => `<label class="choix"><input type="${multi ? 'checkbox' : 'radio'}" name="rep" value="${val}"${sel.includes(val) ? ' checked' : ''}><span>${lab}${aide ? `<small>${aide}</small>` : ''}</span></label>`).join('');
  } else {
    inconnu = true;
    if (q.type === 'date') corps = `<div class="champ"><label for="rep-date">Date du décès</label><input type="date" id="rep-date" min="1950-01-01" max="${iso(auj)}" value="${h(v || '')}"></div>`;
    if (q.type === 'age') corps = `<div class="champ"><label for="rep-age">Votre âge</label><div class="unite"><input id="rep-age" inputmode="numeric" autocomplete="off" maxlength="3" value="${v ?? ''}"><span>ans</span></div></div><div class="champ"><label for="rep-mois">Votre mois de naissance <small>Facultatif. Il sert à dater vos rappels.</small></label><select id="rep-mois">${optMois(r.moisNaissance, 'Ne pas préciser')}</select></div>`;
    if (q.type === 'revenus') corps = REVENUS.map(([k, l, a]) => argent('rev-' + k, l, a, v && v[k])).join('');
    if (q.type === 'enfants') corps = `<div class="champ"><label for="nb">Nombre d’enfants</label><select id="nb">${[...Array(9).keys()].map(n => `<option value="${n}"${v && v.length === n ? ' selected' : ''}>${n === 0 ? 'Aucun' : n}</option>`).join('')}</select></div><div id="enfants"></div>`;
  }
  ecran(`<div class="page"><div class="avance"><p id="pos">Question ${i + 1} sur ${liste.length}</p><div class="barre" role="progressbar" aria-labelledby="pos" aria-valuemin="0" aria-valuemax="${liste.length}" aria-valuenow="${i + 1}"><i style="width:${100 * (i + 1) / liste.length}%"></i></div></div>
    <form novalidate><p class="erreur" role="alert" id="erreur"></p><fieldset${q.aide ? ' aria-describedby="aide"' : ''}><legend><h1>${q.q}</h1></legend>${q.aide ? `<p class="aide" id="aide">${q.aide}</p>` : ''}${corps}</fieldset>
    <button class="principal">${i + 1 === liste.length ? 'Voir mes démarches' : 'Continuer'}</button>
    ${inconnu ? `<button type="button" class="second" id="nsp">${NSP}</button>` : ''}
    <button type="button" class="second" id="retour">Retour</button></form></div>`, 'Question ' + (i + 1));

  const suite = () => { garder(); const l = visibles(), k = l.indexOf(q); if (k + 1 < l.length) aller('question-' + (k + 2)); else { perso.fini = true; garder(); aller('demarches'); } };
  const erreur = (t, champ) => { const e = $('#erreur'); e.textContent = ''; e.textContent = t; const c = champ && $(champ); main.querySelectorAll('[aria-invalid]').forEach(x => x.removeAttribute('aria-invalid')); if (c) { c.setAttribute('aria-invalid', 'true'); c.setAttribute('aria-describedby', 'erreur'); c.focus(); } else e.scrollIntoView({ block: 'center' }); };
  $('#retour').onclick = () => aller(i ? 'question-' + i : 'accueil');
  if (inconnu) $('#nsp').onclick = () => { r[q.id] = null; if (q.type === 'age') r.moisNaissance = null; suite(); };
  if (q.type === 'plusieurs') main.querySelectorAll('[name=rep]').forEach(c => c.onchange = () => {
    const seuls = ['nsp', 'aucune']; if (!c.checked) return;
    main.querySelectorAll('[name=rep]').forEach(x => { if (x !== c && (seuls.includes(c.value) || seuls.includes(x.value))) x.checked = false; });
  });
  if (q.type === 'enfants') {
    const zone = $('#enfants');
    const lus = () => [...zone.children].map((_, k) => ({ age: $('#e-age' + k).value, revenu: $('#e-rev' + k).value, mois: $('#e-mois' + k).value }));
    const dessine = d => { zone.innerHTML = [...Array(Number($('#nb').value)).keys()].map(k => { const e = d[k] || {}; return `<div class="enfant" role="group" aria-labelledby="e-t${k}"><h2 id="e-t${k}">Enfant ${k + 1}</h2><div class="champ"><label for="e-age${k}">Son âge</label><div class="unite"><input id="e-age${k}" inputmode="numeric" autocomplete="off" maxlength="2" value="${h(e.age ?? '')}"><span>ans</span></div></div>
      <div class="champ" id="e-z${k}"${Number(e.age) === 24 ? '' : ' hidden'}><label for="e-mois${k}">Le mois de ses 25 ans <small>À 25 ans, le calcul du RSA change.</small></label><select id="e-mois${k}">${optMois(Number(e.mois) || null, NSP)}</select></div>${argent('e-rev' + k, 'Ses revenus', 'En moyenne. Laissez vide s’il n’en a pas.', e.revenu)}</div>`; }).join('');
      zone.querySelectorAll('[id^=e-age]').forEach((c, k) => c.oninput = () => { $('#e-z' + k).hidden = Number(c.value) !== 24; }); };
    dessine((v || []).map(e => ({ age: e.age, revenu: e.revenu, mois: e.mois25 ? Number(e.mois25.slice(5)) : null })));
    $('#nb').onchange = () => dessine(lus());
  }
  main.querySelector('form').onsubmit = ev => {
    ev.preventDefault();
    if (q.type === 'un') { const c = main.querySelector('[name=rep]:checked'); if (!c) return erreur('Choisissez une réponse. Vous pouvez choisir « Je ne sais pas ».'); r[q.id] = c.value; }
    if (q.type === 'plusieurs') { const c = [...main.querySelectorAll('[name=rep]:checked')].map(x => x.value); if (!c.length) return erreur('Cochez au moins une réponse. Vous pouvez choisir « Je ne sais pas ».'); r[q.id] = c; }
    if (q.type === 'date') { const d = $('#rep-date').value; if (!d) return erreur('Indiquez la date complète, ou choisissez « Je ne sais pas ».', '#rep-date'); if (lire(d) > auj) return erreur('Cette date est dans le futur. Vérifiez l’année.', '#rep-date'); if (d < '1950-01-01') return erreur('Vérifiez l’année.', '#rep-date'); r.dateDeces = d; }
    if (q.type === 'age') { const a = nombre($('#rep-age').value); if (!Number.isInteger(a) || a < 1 || a > 120) return erreur('Écrivez votre âge en chiffres, par exemple 62.', '#rep-age'); r.age = a; r.moisNaissance = Number($('#rep-mois').value) || null; }
    if (q.type === 'revenus') { const o = {}; for (const [k] of REVENUS) { o[k] = nombre($('#rev-' + k).value); if (isNaN(o[k])) return erreur('Écrivez seulement des chiffres, par exemple 416.', '#rev-' + k); } r.revenus = o; }
    if (q.type === 'enfants') {
      const out = [];
      for (let k = 0; k < Number($('#nb').value); k++) {
        const a = nombre($('#e-age' + k).value), rv = nombre($('#e-rev' + k).value), m = Number($('#e-mois' + k).value);
        if ($('#e-age' + k).value.trim() === '' || !Number.isInteger(a)) return erreur('Écrivez l’âge de l’enfant ' + (k + 1) + ' en chiffres.', '#e-age' + k);
        if (isNaN(rv)) return erreur('Écrivez les revenus en chiffres, par exemple 45.', '#e-rev' + k);
        const an = m && auj.getFullYear() + (m > auj.getMonth() + 1 ? 0 : 1);
        out.push({ age: a, revenu: rv, mois25: a === 24 && m ? an + '-' + String(m).padStart(2, '0') : null });
      }
      r.enfants = out;
    }
    suite();
  };
}

/* --- Résultats --- */
const LOTS = [['maintenant', 'À faire maintenant'], ['trois', 'Dans les 3 mois'], ['anticiper', 'À anticiper']];
const resultat = () => evaluer(utiles(etat().reponses), auj);
const onglets = a => `<nav class="onglets" aria-label="Vos documents">${[['demarches', 'Démarches'], ['pieces', 'Pièces'], ['lettres', 'Lettres']].map(([k, t]) => `<a href="#${k}"${k === a ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>`;
const bandeau = () => (demo ? `<div class="note"><p><strong>Ceci est un exemple.</strong> Une veuve de 62 ans, locataire en HLM, touche 416 € de réversion militaire. Son enfant de 24 ans vit avec elle et gagne environ 45 € par mois. Le défunt avait une ex-épouse.</p><p><a href="#accueil">Quitter l’exemple</a></p></div>` : '') +
  (iso(auj) > CHIFFRES.valableJusquau ? `<div class="note"><p><strong>Montants à vérifier.</strong> Nos chiffres sont ceux de 2026. Plusieurs montants changent au 1er janvier et au 1er avril.</p></div>` : '');
const sourceHtml = k => { const s = SOURCES[k]; return `<li><a href="${h(s.url)}">${h(s.titre)}</a>, ${h(s.org)}. Vérifié le ${dateFr(lire(s.verifie))}.${s.etat === 'partielle' ? ` <span class="partiel">En partie confirmé :</span> ${h(s.note)}` : ''}</li>`; };
const calculHtml = c => `<table class="calcul"><caption>${h(c.titre)}</caption><tbody>${c.lignes.map(([l, n]) => `<tr><th scope="row">${h(l)}</th><td>${n < 0 ? '− ' : ''}${euros(Math.abs(n))}</td></tr>`).join('')}<tr><th scope="row">${h(c.libelleTotal || 'Estimation par mois')}</th><td>${c.total < 0 ? '− ' : ''}${euros(Math.abs(c.total))}</td></tr></tbody></table>`;
const compareHtml = c => `<h4>${h(c.titre)}</h4><div class="compare">${[1, 2].map(k => `<div><strong>${h(c.colonnes[k])}</strong><dl>${c.lignes.map(l => `<dt>${h(l[0])}</dt><dd>${h(l[k])}</dd>`).join('')}</dl></div>`).join('')}</div>`;

function carte(d, ouvert) {
  const fait = etat().faits.includes(d.id);
  return `<li class="etape${fait ? ' fait' : ''}" data-id="${d.id}"><h3 id="t-${d.id}">${h(d.titre)}</h3>
    ${d.montant ? `<p class="montant">Estimation : ${h(d.montant)}</p>` : ''}
    <p class="quand"><strong>Quand :</strong> ${h(d.limite.texte)}<br><strong>À qui :</strong> ${h(d.qui)}</p>
    <details${ouvert ? ' open' : ''}><summary>Pourquoi et comment<span class="sr"> : ${h(d.titre)}</span></summary><div class="corps">
      <p>${h(d.pourquoi)}</p>${d.attention ? `<p class="attention"><strong>À savoir.</strong> ${h(d.attention)}</p>` : ''}
      ${d.comparaison ? compareHtml(d.comparaison) : ''}
      ${d.calcul ? `<h4>Le calcul</h4>${d.calcul.map(calculHtml).join('')}<p>C’est une estimation. L’organisme fera son propre calcul.</p>` : ''}
      <h4>Pièces à préparer</h4><ul>${d.pieces.map(p => `<li>${h(p)}</li>`).join('')}</ul>
      <p><a href="${h(d.lien.url)}"><strong>${h(d.lien.texte)}</strong></a></p>
      ${d.lettre ? `<p><a href="#lettre-${d.lettre}">Préparer une lettre type</a></p>` : ''}
      <h4>Sources officielles</h4><ul class="src">${d.sources.map(sourceHtml).join('')}</ul></div></details>
    <label class="case"><input type="checkbox" data-fait="${d.id}"${fait ? ' checked' : ''}><span>Fait<span class="sr"> : ${h(d.titre)}</span></span></label></li>`;
}

function demarches() {
  const { demarches: L, ecartees } = resultat();
  const urgentes = L.filter(d => d.lot === 'maintenant').length;
  ecran(onglets('demarches') + `<div class="page">${bandeau()}<h1>Vos démarches, dans l’ordre</h1>
    <p style="margin-top:.8rem">${urgentes ? `Commencez par la première. ${urgentes > 1 ? `${urgentes}&nbsp;démarches sont` : 'Une démarche est'} à faire maintenant.` : 'Rien d’urgent d’après vos réponses.'} <span id="compte"></span></p>
    <p>Les montants sont des estimations. Seuls les organismes décident.</p>
    ${LOTS.map(([k, t]) => { const l = L.filter(d => d.lot === k); return l.length ? `<section class="lot" aria-labelledby="l-${k}"><h2 id="l-${k}">${t}</h2><ol>${l.map(d => carte(d, d === L[0])).join('')}</ol></section>` : ''; }).join('')}
    ${ecartees.length ? `<section class="outils"><h2>Ce que nous n’avons pas proposé</h2>${ecartees.map(e => `<p><strong>${h(e.titre)}.</strong> ${h(e.raison)} <a href="${h(SOURCES[e.source].url)}">Voir la source<span class="sr"> : ${h(e.titre)}</span></a></p>`).join('')}</section>` : ''}
    <section class="outils"><h2>Garder vos démarches</h2>
      <button type="button" class="principal" id="ics">Ajouter les rappels à mon agenda</button>
      <button type="button" class="second" id="imprimer">Imprimer mes démarches</button>
      ${demo ? '' : '<button type="button" class="second" id="modifier">Modifier mes réponses</button>'}
      <p>Le fichier de rappels (.ics) s’ouvre avec l’agenda du téléphone, Google Agenda ou Outlook.</p></section>
    <section class="note"><h2>Vous n’êtes pas obligé de faire tout cela seul</h2><p style="margin-top:.6rem">France services et les assistantes sociales aident gratuitement. Venez avec votre liste imprimée et vos pièces.</p><p><a href="https://www.france-services.gouv.fr/">Trouver une maison France services</a></p></section></div>`, 'Vos démarches');
  const compte = () => { const n = L.filter(d => etat().faits.includes(d.id)).length; $('#compte').textContent = n ? `${n} sur ${L.length} ${n > 1 ? 'faites' : 'faite'}.` : ''; };
  compte();
  main.querySelectorAll('[data-fait]').forEach(c => c.onchange = () => { const e = etat(); e.faits = e.faits.filter(x => x !== c.dataset.fait).concat(c.checked ? c.dataset.fait : []); garder(); c.closest('li').classList.toggle('fait', c.checked); compte(); annoncer(c.checked ? 'Démarche marquée comme faite' : 'Démarche à faire'); });
  const mod = $('#modifier'); if (mod) mod.onclick = () => aller('question-1');
  $('#ics').onclick = () => { const t = ics(L.filter(d => !etat().faits.includes(d.id))); t ? enregistrer('rappels-demarches.ics', t, 'text/calendar') : annoncer('Aucune date à ajouter', true); };
  const page = () => { $('#impression').innerHTML = imprimable(L); };
  page();
  $('#imprimer').onclick = () => { page(); if (dansClaude) enregistrer('mes-demarches.html', '<!DOCTYPE html><html lang="fr"><meta charset="utf-8"><title>Mes démarches</title><body style="font:13pt/1.5 Verdana,sans-serif;max-width:720px;margin:24px auto;padding:0 16px">' + $('#impression').innerHTML + '</body></html>', 'text/html'); else window.print(); };
  if (dansClaude) $('#imprimer').textContent = 'Télécharger la version imprimable';
}
const imprimable = L => `<h1>Mes démarches après un décès</h1><p>Liste préparée le ${dateFr(auj)}. Les montants sont des estimations (chiffres de 2026). Seuls les organismes décident.</p>` +
  LOTS.map(([k, t]) => { const l = L.filter(d => d.lot === k); return l.length ? `<h2>${t}</h2>` + l.map(d => `<article><h3>${etat().faits.includes(d.id) ? '☑' : '☐'} ${h(d.titre)}</h3>${d.montant ? `<p><strong>Estimation :</strong> ${h(d.montant)}</p>` : ''}<p><strong>Quand :</strong> ${h(d.limite.texte)}</p><p><strong>À qui :</strong> ${h(d.qui)}</p><p>${h(d.pourquoi)}</p>${d.attention ? `<p><strong>À savoir :</strong> ${h(d.attention)}</p>` : ''}<p><strong>Pièces :</strong> ${d.pieces.map(h).join(' ; ')}</p><p><strong>Site :</strong> ${h(d.lien.url)}</p><p><strong>Règle vérifiée le</strong> ${dateFr(lire(SOURCES[d.sources[0]].verifie))} : ${d.sources.map(s => h(SOURCES[s].org + ', ' + SOURCES[s].titre)).join(' ; ')}</p></article>`).join('') : ''; }).join('');

/* --- Agenda --- */
function ics(L) {
  const ech = t => t.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n');
  const plie = l => { let out = '', o = 0; for (const c of l) { const n = new TextEncoder().encode(c).length; if (o + n > 73) { out += '\r\n '; o = 1; } out += c; o += n; } return out; };
  const d8 = s => s.replace(/-/g, ''), stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  const ev = L.map(d => ({ d, date: d.limite.date || d.limite.rappel })).filter(x => x.date && x.date >= iso(auj));
  if (!ev.length) return null;
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Apres un deces//Prototype//FR', 'CALSCALE:GREGORIAN'].concat(ev.flatMap(({ d, date }) => {
    const j = lire(date), fin = new Date(j.getFullYear(), j.getMonth(), j.getDate() + 1), marge = Math.round((j - auj) / 864e5);
    return ['BEGIN:VEVENT', `UID:${d.id}-${d8(date)}@apres-un-deces.local`, 'DTSTAMP:' + stamp, 'DTSTART;VALUE=DATE:' + d8(date), 'DTEND;VALUE=DATE:' + d8(iso(fin)), 'SUMMARY:' + ech(d.titre),
      'DESCRIPTION:' + ech(`${d.limite.texte}\nÀ qui : ${d.qui}\nPièces : ${d.pieces.join(', ')}\n${d.lien.url}`), 'TRANSP:TRANSPARENT'].concat(marge > 1 ? ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + ech(d.titre), `TRIGGER:-P${marge > 8 ? 7 : 1}D`, 'END:VALARM'] : [], 'END:VEVENT');
  }), 'END:VCALENDAR').map(plie).join('\r\n') + '\r\n';
}

/* --- Fichiers : navigateur normal, ou aperçu sur claude.ai --- */
const dansClaude = !!(window.claude && window.claude.use);
async function enregistrer(nom, texte, type) {
  const blob = new Blob([texte], { type: type + ';charset=utf-8' });
  if (dansClaude) { try { const d = await window.claude.use('downloads'); if (!d) throw 0; await d.save({ filename: nom, data: blob }); annoncer('Fichier prêt', true); } catch (e) { annoncer('Le fichier n’a pas été enregistré. Réessayez.', true); } return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nom; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  annoncer('Fichier enregistré', true);
}
function annoncer(t, visible) {
  $('#annonce').textContent = ''; setTimeout(() => { $('#annonce').textContent = t; }, 60);
  if (visible) { let n = $('#retour-visible'); const z = $('.outils:last-of-type') || main.querySelector('.page'); if (!n) { n = document.createElement('p'); n.id = 'retour-visible'; n.className = 'note'; n.setAttribute('aria-hidden', 'true'); const b = $('#ics') || $('#copier'); (b ? b.parentNode : z).insertBefore(n, b); } n.textContent = t; }
}

/* --- Pièces --- */
function pieces() {
  const m = new Map(); resultat().demarches.filter(d => d.lot !== 'anticiper').forEach(d => d.pieces.forEach(p => m.set(p, (m.get(p) || []).concat(d.titre))));
  const L = [...m].filter(([p]) => p !== 'Les mêmes pièces que pour le RSA').sort((a, b) => b[1].length - a[1].length);
  ecran(onglets('pieces') + `<div class="page">${bandeau()}<h1>Vos pièces à réunir</h1><p style="margin-top:.8rem">Préparez des copies et gardez les originaux. Demandez plusieurs copies de l’acte de décès à la mairie. Elles sont gratuites.</p>
    <ul class="pieces">${L.map(([p, d], i) => `<li><label><input type="checkbox" data-p="${i}"${etat().pieces.includes(p) ? ' checked' : ''}><span>${h(p)}<small>${d.length > 1 ? `Utile pour ${d.length} démarches` : `Pour : ${h(d[0])}`}</small></span></label></li>`).join('')}</ul></div>`, 'Vos pièces');
  main.querySelectorAll('[data-p]').forEach(c => c.onchange = () => { const e = etat(), p = L[c.dataset.p][0]; e.pieces = e.pieces.filter(x => x !== p).concat(c.checked ? p : []); garder(); });
}

/* --- Lettres --- */
const CHAMPS = [['nom', 'Votre prénom et votre nom'], ['adresse', 'Votre adresse complète'], ['defunt', 'Prénom et nom du défunt'], ['organisme', 'Nom et adresse de l’organisme'], ['adresse_logement', 'Adresse du logement loué']];
function lettres(id) {
  const utilesL = new Set(resultat().demarches.map(d => d.lettre).filter(Boolean));
  if (!LETTRES[id]) {
    const l = Object.entries(LETTRES), lien = ([k, x]) => `<a class="second" href="#lettre-${k}">${h(x.titre)}</a>`;
    const oui = l.filter(([k]) => utilesL.has(k)), non = l.filter(([k]) => !utilesL.has(k));
    return ecran(onglets('lettres') + `<div class="page">${bandeau()}<h1>Vos lettres types</h1><p style="margin-top:.8rem">Choisissez une lettre. Complétez-la, puis copiez-la ou imprimez-la.</p>${oui.map(lien).join('')}${non.length ? `<h2 style="margin:28px 0 12px">Autres modèles</h2>${non.map(lien).join('')}` : ''}</div>`, 'Vos lettres');
  }
  const x = LETTRES[id], brut = x.objet + x.corps, champs = CHAMPS.filter(([k]) => ['nom', 'adresse', 'organisme'].includes(k) || brut.includes('{' + k + '}'));
  ecran(onglets('lettres') + `<div class="page"><p><a href="#lettres">Toutes les lettres</a></p><h1>${h(x.titre)}</h1><p style="margin-top:.8rem">Ces informations ne sont pas enregistrées. Elles disparaissent quand vous fermez la page. N’écrivez pas ici votre numéro de sécurité sociale : ajoutez-le à la main si l’organisme le demande.</p>
    ${champs.map(([k, l]) => `<div class="champ"><label for="c-${k}">${l}</label>${/adresse|organisme/.test(k) ? `<textarea id="c-${k}" rows="2" autocomplete="off">${h(courrier[k] || '')}</textarea>` : `<input id="c-${k}" autocomplete="off" value="${h(courrier[k] || '')}">`}</div>`).join('')}
    <h2 style="margin-top:28px">Votre lettre</h2><div class="lettre" id="texte" tabindex="0" role="region" aria-label="Aperçu de la lettre"></div>
    <button type="button" class="principal" id="copier">Copier la lettre</button><button type="button" class="second" id="imp">${dansClaude ? 'Télécharger la lettre' : 'Imprimer la lettre'}</button></div>`, x.titre);
  const dd = etat().reponses.dateDeces, blanc = '....................';
  const texte = () => { const v = Object.assign({}, courrier, { date_deces: dd ? dateFr(lire(dd)) : '' }), f = t => t.replace(/\{(\w+)\}/g, (_, k) => (v[k] || '').trim() || blanc);
    return f(`{nom}\n{adresse}\n\nÀ : ${(v.organisme || '').trim() || x.a}\n\nLe ${dateFr(auj)}\n\nObjet : ${x.objet}\n\n${x.corps}`); };
  const maj = () => { $('#texte').textContent = texte(); }; maj();
  champs.forEach(([k]) => { $('#c-' + k).oninput = e => { courrier[k] = e.target.value; maj(); }; });
  $('#copier').onclick = async () => { try { await navigator.clipboard.writeText(texte()); annoncer('Lettre copiée', true); } catch (e) { const s = getSelection(); s.selectAllChildren($('#texte')); annoncer('Le texte est sélectionné. Copiez-le avec votre appareil.', true); } };
  $('#imp').onclick = () => { if (dansClaude) return enregistrer('lettre.txt', texte(), 'text/plain'); document.body.classList.add('imprime-lettre'); window.print(); document.body.classList.remove('imprime-lettre'); };
}

/* --- Règles et sources --- */
function regles() {
  const L = Object.keys(SOURCES), p = L.filter(k => SOURCES[k].etat === 'partielle'), c = L.filter(k => SOURCES[k].etat !== 'partielle');
  const li = k => `<li><a href="${h(SOURCES[k].url)}">${h(SOURCES[k].titre)}</a><br>${h(SOURCES[k].org)}. Mise à jour de l’organisme : ${h(SOURCES[k].maj)}. Vérifié par nous le ${dateFr(lire(SOURCES[k].verifie))}.${SOURCES[k].note ? `<br><strong>${h(SOURCES[k].note)}</strong>` : ''}</li>`;
  ecran(`<div class="page"><h1>Règles et sources</h1><p style="margin-top:.8rem">Nous avons relu chaque règle sur un site officiel le ${dateFr(lire(CHIFFRES.verifieLe))}. Les montants sont ceux de 2026.</p><h2>En partie confirmées</h2><p>Faites préciser ces points par l’organisme.</p><ul class="src">${p.map(li).join('')}</ul><h2>Confirmées</h2><ul class="src" style="margin-top:12px">${c.map(li).join('')}</ul><a class="second" href="#${demo || perso.fini ? 'demarches' : 'accueil'}">Retour</a></div>`, 'Règles et sources');
}

/* --- Navigation --- */
function route() {
  const v = location.hash.slice(1), pret = demo || perso.fini;
  if (/^question-\d+$/.test(v)) return question(Number(v.slice(9)));
  if (v === 'regles') return regles();
  if (pret && v === 'demarches') return demarches();
  if (pret && v === 'pieces') return pieces();
  if (pret && v === 'lettres') return lettres();
  if (pret && v.startsWith('lettre-')) return lettres(v.slice(7));
  demo = null; accueil();
}
addEventListener('hashchange', route);
$('#evitement').onclick = e => { e.preventDefault(); main.focus(); };
const dlg = $('#dialogue');
$('#effacer').onclick = () => dlg.showModal();
$('#dlg-non').onclick = () => dlg.close();
$('#dlg-oui').onclick = () => { perso = vide(); demo = null; courrier = {}; try { localStorage.removeItem(CLE); } catch (e) { /* rien à effacer */ } dlg.close(); aller('accueil'); annoncer('Tout est effacé'); };
route();
})();
