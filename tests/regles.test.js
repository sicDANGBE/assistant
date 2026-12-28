// Lancer : node --test tests/regles.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const { evaluer, exemple, SOURCES, CHIFFRES } = require('../js/regles.js');
const AUJ = new Date(2026, 11, 28);
const ev = r => evaluer(r, AUJ), ids = x => x.demarches.map(d => d.id), un = (x, id) => x.demarches.find(d => d.id === id);
const base = { dateDeces: '2026-11-10', lien: 'epoux', age: 60, couple: 'seul', regimes: ['prive'], situationDefunt: 'retraite', autresMariages: 'non', revenus: { salaire: 900 }, enfants: [], logement: 'locataire', aides: ['aucune'] };

test('cas de test : résultats attendus', () => {
  const x = ev(exemple(AUJ));
  assert.equal(x.demarches[0].id, 'complement');
  assert.match(x.demarches[0].attention, /65 ans/);
  assert.equal(x.faits.rsaAvant.toFixed(2), '360.13');
  assert.equal(x.faits.rsaApres.toFixed(2), '157.49');
  assert.equal(un(x, 'partage').lot, 'maintenant');
  assert.equal(un(x, 'rsa_majore').calcul[0].total.toFixed(2), '498.39');
  assert.equal(un(x, 'rsa_enfant').lot, 'trois');
  assert.equal(un(x, 'rsa_enfant').limite.date, '2027-02-01');
  assert.ok(un(x, 'rsa_enfant').comparaison);
  assert.match(un(x, 'aspa').titre, /65 ans/);
  assert.equal(un(x, 'aspa').limite.date, '2029-05-01');
});
test('sans mariage, pas de réversion', () => { for (const lien of ['pacs', 'concubin', 'enfant', 'nsp']) { const i = ids(ev({ ...base, lien })); assert.ok(!i.some(k => /reversion|agirc|complement|partage/.test(k)), lien); } });
test('remariage : base possible, Agirc-Arrco et public écartés', () => {
  const x = ev({ ...base, couple: 'remarie', regimes: ['prive', 'public'] });
  assert.ok(ids(x).includes('reversion_base')); assert.ok(!ids(x).includes('agirc')); assert.ok(!ids(x).includes('reversion_publique'));
  assert.equal(x.ecartees.length >= 2, true);
});
test('PACS du survivant : Agirc-Arrco conservée, public suspendu', () => { const i = ids(ev({ ...base, couple: 'pacs', regimes: ['prive', 'public'] })); assert.ok(i.includes('agirc')); assert.ok(!i.includes('reversion_publique')); });
test('plafond de la base : 25 001,60 €, salaire compté à 70 %', () => {
  assert.ok(ids(ev({ ...base, revenus: { salaire: 2900 } })).includes('reversion_base'));
  assert.ok(!ids(ev({ ...base, revenus: { retraite: 2100 } })).includes('reversion_base'));
});
test('moins de 55 ans : allocation veuvage et réversion à anticiper', () => { const x = ev({ ...base, age: 48, moisNaissance: 6, revenus: { salaire: 300 } }); assert.ok(ids(x).includes('veuvage')); assert.equal(un(x, 'reversion_base').limite.date, '2033-06-01'); });
test('délai de réversion : un an après le décès ; délai passé signalé', () => {
  assert.equal(un(ev(base), 'reversion_base').limite.date, '2027-11-10');
  assert.match(un(ev({ ...base, dateDeces: '2024-01-31' }), 'reversion_base').limite.texte, /passé/);
});
test('capital décès : seulement si le défunt n’était pas simplement retraité', () => { assert.ok(!ids(ev(base)).includes('capital')); assert.equal(un(ev({ ...base, dateDeces: '2026-12-10', situationDefunt: 'activite' }), 'capital').limite.date, '2027-01-10'); });
test('à 65 ans, complément sans réserve d’âge et Aspa maintenant', () => { const x = ev({ ...exemple(AUJ), age: 66, enfants: [] }); assert.equal(x.demarches[0].titre, 'Demander le complément de votre réversion'); assert.equal(un(x, 'aspa').lot, 'maintenant'); });
test('enfant de 25 ans : plus à charge', () => { const x = ev({ ...exemple(AUJ), enfants: [{ age: 25, revenu: 45 }] }); assert.equal(x.faits.rsaAvant.toFixed(2), '157.49'); assert.ok(!ids(x).includes('rsa_majore')); });
test('tout inconnu : pas de plantage, des pistes quand même', () => {
  const x = ev({ dateDeces: null, lien: 'epoux', age: null, couple: 'nsp', regimes: ['nsp'], situationDefunt: 'nsp', autresMariages: 'nsp', revenus: null, enfants: null, logement: 'nsp', aides: ['nsp'] });
  assert.ok(x.demarches.length > 5); assert.ok(!JSON.stringify(x).match(/NaN|undefined|Invalid/)); ev({});
});
test('balayage : chaque démarche est complète, sans texte cassé', () => {
  let n = 0;
  for (const lien of ['epoux', 'ex', 'pacs', 'concubin', 'enfant', 'nsp']) for (const age of [null, 19, 40, 58, 64, 70]) for (const couple of ['seul', 'remarie', 'pacs', 'nsp']) for (const regimes of [['prive'], ['public'], ['independant', 'agricole', 'autre'], ['nsp']]) for (const logement of ['hlm', 'locataire', 'proprietaire', 'heberge', 'nsp']) for (const revenus of [null, {}, { reversion: 416 }, { salaire: 3000 }]) for (const enfants of [null, [], [{ age: 24, revenu: 0 }, { age: 8, revenu: 0 }]]) for (const sit of ['activite', 'retraite', 'nsp']) {
    const x = ev({ ...base, lien, age, couple, regimes, logement, revenus, enfants, situationDefunt: sit, aides: ['nsp'] }); n++;
    assert.equal(new Set(ids(x)).size, x.demarches.length);
    for (const d of x.demarches) { assert.ok(d.titre && d.pourquoi && d.qui && d.pieces.length && d.limite.texte && d.lien.url.startsWith('https://') && d.sources.length, d.id); d.sources.forEach(s => assert.ok(SOURCES[s], s)); assert.ok(!/NaN|undefined|null|Invalid/.test(Object.entries(d).filter(([, v]) => typeof v === 'string').join() + d.limite.texte), d.id); }
  }
  assert.ok(n > 10000);
});
test('vocabulaire : jamais « vous avez droit à »', () => { for (const f of ['index.html', 'js/regles.js', 'js/app.js', 'js/lettres.js']) assert.ok(!/vous avez droit|vous aurez droit/i.test(fs.readFileSync(path.join(__dirname, '..', f), 'utf8')), f); });
test('aucun montant de règle dans l’interface', () => { const s = fs.readFileSync(path.join(__dirname, '../js/app.js'), 'utf8'); for (const m of ['651', '977', '1043', '25001', '4009', '566']) assert.ok(!s.includes(m), m); assert.ok(CHIFFRES.valableJusquau); });
