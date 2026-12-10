/* ============================================================
   Test du moteur de calcul du journal de trading.

   Ce script n'a PAS sa propre copie de la logique : il decoupe le bloc
   compris entre "DEBUT MOTEUR" et "FIN MOTEUR" dans index.html et le
   rejoue tel quel. Si le test passe, c'est le code livre qui passe.

   Utilisation :  node verifier-moteur.cjs
   ============================================================ */
const fs = require('fs');
const path = require('path');

const cible = process.argv[2] || path.join(__dirname, 'index.html');
const source = fs.readFileSync(cible, 'utf8');

const MARQUE_DEBUT = '==================== DEBUT MOTEUR';
const MARQUE_FIN = '/* ==================== FIN MOTEUR';
const iDebut = source.indexOf(MARQUE_DEBUT);
const iFin = source.indexOf(MARQUE_FIN);
if (iDebut < 0 || iFin < 0) {
  console.error('Marqueurs DEBUT MOTEUR / FIN MOTEUR introuvables dans ' + cible);
  process.exit(1);
}
// le bloc commence apres la fin du commentaire d'en-tete du moteur
const code = source.slice(source.indexOf('*/', iDebut) + 2, iFin);

const M = new Function(code + `
  return { MULTIPLICATEURS_DEFAUT, racineSymbole, versNombre, versDate, parserCSV,
           lireFillsDepuisCSV, regrouperEnTrades, statsDeTrades, noteGlobale,
           rRealise, rPlanifie, risqueDollars, fmtArgent, multiplicateurDe,
           analyseDiscipline, tradesSuspectsVengeance, faitsDiscipline, niveauDiscipline,
           lirePlagesHoraires, dansPlagesHoraires, tradesApresPerteMax, analyseQualite,
           analyseJournees, resultatDe, trancheDuree, trancheTaille,
           rDuTrade, lireR, fmtR, bilanR, surEchelle, NOTE_ECHELLES, analyseBiais, sansTradesSupprimes, resultatTrade, journeeEstBE,
           compteDe, contratIB, avecFraisLive, tauxLe, convertirTrade,
           QUALITES, GRILLE_PORTES, GRILLE_BONUS, grilleRemplie, noteGrille, qualiteDeGrille, analyseGrille,
           EMOTIONS, MMXM_ETAPES, CONDITIONS, ROUTINE_AVANT, jourJournalise, completionJournal, serieJournal, analyseJournal,
           detecterEmotions, repartitions, lundiDe, revueSemaine, textesDuJour, faitsRisque };
`)();

let echecs = 0, reussites = 0;
function verifier(nom, obtenu, attendu, tolerance) {
  const tol = tolerance === undefined ? 0.005 : tolerance;
  let ok;
  if (typeof attendu === 'number') ok = Math.abs(obtenu - attendu) <= tol;
  else ok = JSON.stringify(obtenu) === JSON.stringify(attendu);
  if (ok) { reussites++; console.log('   OK   ' + nom + '  =  ' + obtenu); }
  else { echecs++; console.log('  ECHEC ' + nom + '  obtenu ' + obtenu + '  attendu ' + attendu); }
}
function titre(t) { console.log('\n' + t); console.log('-'.repeat(t.length)); }

/* ------------------------------------------------------------------
   1. LES DONNEES D'EXEMPLE DU CAHIER DES CHARGES
   Le CSV est volontairement dans l'ordre decroissant, comme celui que
   TradingView telecharge, et melange les deux symboles.
   ------------------------------------------------------------------ */
const CSV_EXEMPLE =
`Symbol,Side,Type,Quantity,Limit price,Stop price,Fill price,Commission,Placing time,Closing time,Order id,Status
CME_MINI:MES1!,Sell,Market,3,,,7694.50,2.25,2026-09-17 10:46:43,2026-09-17 10:46:43,1001,Filled
CME_MINI:MES1!,Buy,Limit,3,7697.25,,7697.25,2.25,2026-09-17 10:39:58,2026-09-17 10:39:58,1002,Filled
CME_MINI:MNQ1!,Sell,Limit,4,29507.50,,29507.50,3,2026-09-16 10:23:52,2026-09-16 10:23:52,1003,Filled
CME_MINI:MNQ1!,Buy,Limit,4,29459.25,,29458.75,3,2026-09-16 10:23:46,2026-09-16 10:23:46,1004,Filled
CME_MINI:MNQ1!,Buy,Limit,2,29480.00,,29480.00,1.50,2026-09-16 09:12:00,2026-09-16 09:12:00,1005,Cancelled
CME_MINI:MES1!,Sell,Stop,1,,7680.00,7680.00,0.75,2026-09-16 11:00:00,2026-09-16 11:00:00,1006,Rejected`;

titre('1. Lecture du CSV d\'exemple');
const lu = M.lireFillsDepuisCSV(CSV_EXEMPLE);
if (lu.erreur) { console.log('  ERREUR DE LECTURE : ' + lu.erreur); process.exit(1); }
verifier('fills retenus', lu.fills.length, 4);
verifier('lignes ecartees (Cancelled + Rejected)', lu.ignores.length, 2);
verifier('symbole normalise CME_MINI:MES1!', lu.fills[0].symbole, 'MES');

titre('2. Regroupement des fills en trades');
const g = M.regrouperEnTrades(lu.fills);
verifier('nombre de trades formes', g.trades.length, 2);
verifier('positions restees ouvertes', g.ouvertes.length, 0);

console.log('\n  Detail du calcul, trade par trade :');
g.trades.forEach((t, i) => {
  const pts = (t.sens === 'long' ? 1 : -1) * (t.prixSortie - t.prixEntree);
  console.log('\n  Trade ' + (i + 1) + '  ' + t.symbole + '  ' + t.sens.toUpperCase() + '  ' + t.qte + ' contrat(s)');
  console.log('    entree  ' + t.prixEntree + '   sortie  ' + t.prixSortie);
  console.log('    points  ' + pts.toFixed(2) + '  x  ' + t.qte + ' contrat(s)  x  ' +
              t.multiplicateur + ' $ le point  =  ' + M.fmtArgent(t.brut));
  console.log('    commissions  ' + M.fmtArgent(-t.commission));
  console.log('    PROFIT NET   ' + M.fmtArgent(t.net));
});

const tMES = g.trades.find(t => t.symbole === 'MES');
const tMNQ = g.trades.find(t => t.symbole === 'MNQ');
console.log('');
verifier('MES : sens', tMES.sens, 'long');
verifier('MES : prix entree', tMES.prixEntree, 7697.25);
verifier('MES : prix sortie', tMES.prixSortie, 7694.50);
verifier('MES : brut = -2,75 pt x 3 x 5 $', tMES.brut, -41.25);
verifier('MES : commissions 2,25 + 2,25', tMES.commission, 4.50);
verifier('MES : net', tMES.net, -45.75);
verifier('MNQ : brut = 48,75 pt x 4 x 2 $', tMNQ.brut, 390);
verifier('MNQ : net', tMNQ.net, 384);

const stats = M.statsDeTrades(g.trades);
console.log('');
verifier('TOTAL REALISE sur les 4 fills fournis', stats.net, 338.25);

console.log('\n  >>> Le cahier des charges annonce -101,75 $ pour "les 8 fills ci-dessus');
console.log('      plus les 4 autres du 16 septembre". Le bloc d\'exemple n\'en contient');
console.log('      que 4 : ils donnent +338,25 $ (verifie ci-dessus a la main, ligne par');
console.log('      ligne). Les fills manquants doivent donc peser -440,00 $.');
console.log('      Importe le vrai CSV : si le total affiche n\'est pas -101,75 $,');
console.log('      relance ce test avec le fichier pour trouver quel trade s\'ecarte.');

/* ------------------------------------------------------------------
   3. CAS QUI CASSENT LES MOTEURS MAL ECRITS
   ------------------------------------------------------------------ */
function fill(id, sym, sens, qte, prix, heure, comm) {
  return { id: String(id), symbole: M.racineSymbole(sym), symboleBrut: sym, sens: sens,
           qte: qte, prix: prix, commission: comm || 0, temps: new Date(heure).getTime(), statut: 'Filled' };
}

titre('3. Entree en plusieurs fois : prix moyen pondere');
// 2 @ 5000 puis 4 @ 5006  ->  moyenne (2x5000 + 4x5006)/6 = 5004
// sortie 6 @ 5010  ->  6 pt x 6 contrats x 5 $ = 180 $
let r = M.regrouperEnTrades([
  fill(1, 'MES', 'Buy', 2, 5000, '2026-09-10T09:30:00'),
  fill(2, 'MES', 'Buy', 4, 5006, '2026-09-10T09:31:00'),
  fill(3, 'MES', 'Sell', 6, 5010, '2026-09-10T09:40:00')
]);
verifier('un seul trade', r.trades.length, 1);
verifier('prix moyen d\'entree', r.trades[0].prixEntree, 5004);
verifier('quantite (pic de position)', r.trades[0].qte, 6);
verifier('profit', r.trades[0].net, 180);

titre('4. Sortie en plusieurs fois');
// entree 4 @ 100, sortie 2 @ 110 puis 2 @ 90 : +10 et -10 sur 2 contrats = 0
r = M.regrouperEnTrades([
  fill(1, 'MES', 'Buy', 4, 100, '2026-09-10T09:30:00'),
  fill(2, 'MES', 'Sell', 2, 110, '2026-09-10T09:35:00'),
  fill(3, 'MES', 'Sell', 2, 90, '2026-09-10T09:36:00')
]);
verifier('un seul trade', r.trades.length, 1);
verifier('prix de sortie moyen', r.trades[0].prixSortie, 100);
verifier('profit nul', r.trades[0].net, 0);
verifier('nombre de fills rattaches', r.trades[0].nbFills, 3);

titre('5. Vente a decouvert');
// short 3 @ 7700, rachat 3 @ 7690 : +10 pt x 3 x 5 $ = 150 $
r = M.regrouperEnTrades([
  fill(1, 'MES', 'Sell', 3, 7700, '2026-09-10T10:00:00', 2.25),
  fill(2, 'MES', 'Buy', 3, 7690, '2026-09-10T10:05:00', 2.25)
]);
verifier('sens detecte', r.trades[0].sens, 'short');
verifier('profit brut', r.trades[0].brut, 150);
verifier('profit net apres commissions', r.trades[0].net, 145.5);

titre('6. Retournement de position dans le meme fill');
// long 2 @ 100, puis vente de 5 : ferme le long (+2x5x5=50) et ouvre un short de 3
r = M.regrouperEnTrades([
  fill(1, 'MES', 'Buy', 2, 100, '2026-09-10T10:00:00', 1.50),
  fill(2, 'MES', 'Sell', 5, 105, '2026-09-10T10:05:00', 3.75),
  fill(3, 'MES', 'Buy', 3, 101, '2026-09-10T10:20:00', 2.25)
]);
verifier('deux trades separes', r.trades.length, 2);
verifier('trade 1 long : brut 5 pt x 2 x 5 $', r.trades[0].brut, 50);
verifier('trade 1 : commission au prorata (1,50 + 3,75 x 2/5)', r.trades[0].commission, 3.00);
verifier('trade 2 sens', r.trades[1].sens, 'short');
verifier('trade 2 : brut 4 pt x 3 x 5 $', r.trades[1].brut, 60);
verifier('trade 2 : commission au prorata (3,75 x 3/5 + 2,25)', r.trades[1].commission, 4.50);
verifier('aucune position ouverte a la fin', r.ouvertes.length, 0);

titre('7. Position encore ouverte a la fin du fichier');
r = M.regrouperEnTrades([
  fill(1, 'MNQ', 'Buy', 4, 29000, '2026-09-10T10:00:00', 3),
  fill(2, 'MNQ', 'Sell', 1, 29050, '2026-09-10T10:10:00', 0.75)
]);
verifier('aucun trade ferme', r.trades.length, 0);
verifier('une position ouverte', r.ouvertes.length, 1);
verifier('quantite restante', r.ouvertes[0].qte, 3);

titre('8. Symboles');
verifier('CME_MINI:MES1!', M.racineSymbole('CME_MINI:MES1!'), 'MES');
verifier('CME_MINI:MNQ1!', M.racineSymbole('CME_MINI:MNQ1!'), 'MNQ');
verifier('MESZ2025 (code de mois)', M.racineSymbole('MESZ2025'), 'MES');
verifier('NASDAQ:AMZN reste entier', M.racineSymbole('NASDAQ:AMZN'), 'AMZN');
verifier('multiplicateur MES', M.multiplicateurDe('MES'), 5);
verifier('multiplicateur MNQ', M.multiplicateurDe('MNQ'), 2);
verifier('multiplicateur d\'une action', M.multiplicateurDe('AAPL'), 1);

titre('9. Une action : 1 $ par point');
r = M.regrouperEnTrades([
  fill(1, 'NASDAQ:AAPL', 'Buy', 100, 180.50, '2026-09-10T10:00:00', 1),
  fill(2, 'NASDAQ:AAPL', 'Sell', 100, 182.00, '2026-09-10T15:00:00', 1)
]);
verifier('profit = 1,50 $ x 100 actions - 2 $', r.trades[0].net, 148);

titre('10. Nombres et dates tordus');
verifier('"1 234,56"', M.versNombre('1 234,56'), 1234.56);
verifier('"$7,697.25"', M.versNombre('$7,697.25'), 7697.25);
verifier('"(41.25)" = negatif', M.versNombre('(41.25)'), -41.25);
verifier('"2.25 USD"', M.versNombre('2.25 USD'), 2.25);
verifier('vide', M.versNombre(''), 0);
verifier('date TradingView lue en heure locale',
  M.versDate('2026-09-17 10:46:43').getHours(), 10);

titre('11. Statistiques');
const tradesTest = [
  { cle: 'a', net: 100, brut: 102, commission: 2, qte: 1, duree: 600, fermeture: new Date('2026-09-01T10:00:00').getTime(), prixEntree: 100, stopPrevu: 98, multiplicateur: 5 },
  { cle: 'b', net: -50, brut: -48, commission: 2, qte: 1, duree: 300, fermeture: new Date('2026-09-02T10:00:00').getTime() },
  { cle: 'c', net: 200, brut: 202, commission: 2, qte: 1, duree: 900, fermeture: new Date('2026-09-02T14:00:00').getTime() },
  { cle: 'd', net: -25, brut: -23, commission: 2, qte: 1, duree: 120, fermeture: new Date('2026-09-03T10:00:00').getTime() }
];
const st = M.statsDeTrades(tradesTest);
verifier('profit net total', st.net, 225);
verifier('taux de reussite', st.tauxReussite, 0.5);
verifier('facteur de profit (300 / 75)', st.facteurProfit, 4);
verifier('profit moyen par trade', st.moyenne, 56.25);
verifier('nombre de journees', st.nbJours, 3);
verifier('profit du 2 septembre', st.jours['2026-09-02'].net, 150);
verifier('recul maximal (drawdown)', st.ddMax, 50);
verifier('R obtenu du trade a (risque 2 pt x 1 x 5 $ = 10 $)', M.rRealise(tradesTest[0]), 10);

titre('12. Discipline : vengeance detectee sur les heures');
const h = s => new Date('2026-09-10T' + s).getTime();
const tv = (cle, ouv, ferm, net, qte) => ({ cle, ouverture: h(ouv), fermeture: h(ferm), net, brut: net, qte, commission: 0 });
const perte1 = tv('p1', '09:50:00', '10:00:00', -100, 2);
const repriseRapide = tv('r1', '10:03:00', '10:10:00', -80, 2);   // 3 min apres une perte, meme taille
const repriseLente = tv('r2', '10:30:00', '10:40:00', 50, 3);      // 20 min apres : pas suspect
const plusPetit = tv('r3', '10:42:00', '10:45:00', 20, 1);         // apres un gain : pas suspect
let susp = M.tradesSuspectsVengeance([perte1, repriseRapide, repriseLente, plusPetit]);
verifier('une seule reprise suspecte', susp.length, 1);
verifier('c\'est bien le trade de 10:03', susp[0].trade.cle, 'r1');
verifier('3 minutes apres la perte', susp[0].minutes, 3);
const perte2 = tv('p2', '11:00:00', '11:05:00', -50, 3);
const reduite = tv('r4', '11:06:00', '11:09:00', 10, 1);            // taille reduite : pas suspect
verifier('taille reduite apres une perte : pas suspect',
  M.tradesSuspectsVengeance([perte2, reduite]).length, 0);

titre('13. Discipline : les faits du jour');
const rgD = { perteJourMax: 150, tradesJourMax: 3, compte: 25000, risqueMaxPct: 1 };
const jourD = { net: -130, nb: 4, trades: [perte1, repriseRapide, repriseLente, plusPetit] };
const faits = M.faitsDiscipline(jourD, rgD);
const fait = cle => faits.filter(f => f.cle === cle)[0];
verifier('perte max respectee (-130 contre -150)', fait('perte').ok, true);
verifier('4 trades pour 3 permis : faute', fait('nombre').ok, false);
verifier('reprise precipitee : faute', fait('vengeance').ok, false);
verifier('sans stop renseigne, pas de ligne stop', fait('stop'), undefined);

titre('14. Discipline : haute contre basse');
const J = (date, note, net, extra) => Object.assign({ date, discipline: note }, extra || {});
const pj = (net, nb) => ({ net, nb, trades: Array.from({ length: nb }, (_, i) => ({
  cle: 'x' + Math.random(), net: net / nb, brut: net / nb, commission: 0, qte: 1,
  ouverture: h('10:00:00') + i * 3600000, fermeture: h('10:30:00') + i * 3600000 })) });
const joursD = [
  J('2026-09-01', 9, 0, { erreurs: [], criteres: { a: true } }),
  J('2026-09-02', 8, 0, { erreurs: [], criteres: { a: true } }),
  J('2026-09-03', 3, 0, { erreurs: ['FOMO'], criteres: { a: false } }),
  J('2026-09-04', 2, 0, { erreurs: ['FOMO', 'Vengeance'], criteres: { a: false } }),
  J('2026-09-05', 6, 0, { erreurs: [], criteres: { a: true } }),
  J('2026-09-06', 10, 0),                                   // notee mais pas tradee
  { date: '2026-09-07', biais: 'rien' }                     // pas notee
];
const parJourD = {
  '2026-09-01': pj(200, 2), '2026-09-02': pj(100, 1), '2026-09-03': pj(-150, 3),
  '2026-09-04': pj(-250, 5), '2026-09-05': pj(50, 1), '2026-09-07': pj(30, 1)
};
const an = M.analyseDiscipline(joursD, parJourD, { reglages: {}, criteres: [{ id: 'a', text: 'Plan suivi' }] });
const niv = cle => an.niveaux.filter(n => n.cle === cle)[0];
verifier('6 journees notees', an.nbNotees, 6);
verifier('5 journees notees ET tradees', an.nbNoteesTradees, 5);
verifier('discipline moyenne (9+8+3+2+6+10)/6', an.moyenne, 38 / 6);
verifier('haute : 2 journees', niv('haute').nbJours, 2);
verifier('haute : +150 $ par jour', niv('haute').moyenneJour, 150);
verifier('basse : -200 $ par jour', niv('basse').moyenneJour, -200);
verifier('basse : 4 trades par jour', niv('basse').tradesParJour, 4);
verifier('moyenne : +50 $', niv('moyenne').moyenneJour, 50);
verifier('pente positive (un point de discipline rapporte)', an.pente > 0, true);
verifier('correlation forte', an.correlation > 0.9, true);
verifier('serie actuelle a 8+ (le 10 du 6 sept.)', an.serieActuelle, 1);
verifier('meilleure serie a 8+', an.meilleureSerie, 2);
const fomo = an.erreurs.filter(e => e.nom === 'FOMO')[0];
verifier('FOMO : 2 journees', fomo.nbJours, 2);
verifier('FOMO : -200 $ par jour avec', fomo.moyenneAvec, -200);
verifier('FOMO : ecart contre les jours sans (-200 - 116,67)', fomo.ecart, -200 - 350 / 3);
verifier('regle "Plan suivi" : respectee 3 fois', an.criteres[0].nbOui, 3);
verifier('regle "Plan suivi" : ecart par jour', an.criteres[0].ecart, 350 / 3 + 200);
verifier('journee tradee sans note a remplir', JSON.stringify(an.sansNote), JSON.stringify(['2026-09-07']));
verifier('et si : total sans les jours bas', an.whatIf.sansBasse, -20 + 400);
verifier('niveau de 7 = moyenne', M.niveauDiscipline(7).cle, 'moyenne');
verifier('niveau de 8 = haute', M.niveauDiscipline(8).cle, 'haute');
verifier('courbe reelle a la fin = total', an.courbes[an.courbes.length - 1].reelle, -20);
verifier('courbe sans les jours bas a la fin', an.courbes[an.courbes.length - 1].sansBasse, 380);

titre('15. Discipline : heures permises et perte max');
const pl = M.lirePlagesHoraires('08:30-11:00, 13h30-15h');
verifier('deux plages lues', pl.length, 2);
verifier('8:30 = 510 minutes', pl[0].debut, 510);
verifier('15h = 900 minutes', pl[1].fin, 900);
verifier('"9-11" sans les minutes', M.lirePlagesHoraires('9-11')[0].fin, 660);
verifier('texte illisible ignore', M.lirePlagesHoraires('le matin').length, 0);
verifier('10:03 est dans les heures', M.dansPlagesHoraires(h('10:03:00'), pl), true);
verifier('12:00 est hors des heures', M.dansPlagesHoraires(h('12:00:00'), pl), false);
verifier('11:00 pile est deja dehors', M.dansPlagesHoraires(h('11:00:00'), pl), false);
// perte1 (-100) puis repriseRapide (-80) : -180 a 10:10, sous la limite de 150
verifier('trades ouverts apres la perte max', M.tradesApresPerteMax([perte1, repriseRapide, repriseLente, plusPetit], 150)
  .map(t => t.cle).join(','), 'r2,r3');
verifier('limite jamais touchee : aucun', M.tradesApresPerteMax([perte1, repriseLente], 150).length, 0);
const faits2 = M.faitsDiscipline(jourD, Object.assign({ heuresPermises: '10:00-10:35' }, rgD));
verifier('fait "continue apres la perte max" present', faits2.some(f => f.cle === 'continue' && !f.ok), true);
verifier('2 trades hors des heures 10:00-10:35', faits2.filter(f => f.cle === 'heures')[0].texte.indexOf('2 trade') === 0, true);

titre('16. Qualite du setup et objectif de la veille');
const tq = (q, net) => ({ cle: 'q' + Math.random(), qualite: q, net, brut: net, commission: 0, qte: 1, fermeture: h('10:00:00') });
const aq = M.analyseQualite([tq('A+', 300), tq('A', 100), tq('B', -150), tq('C', -200), tq('C', 50), tq(undefined, 999)]);
verifier('5 trades notes (le 6e ne l\'est pas)', aq.nbNotes, 5);
verifier('tous les trades notes : +100', aq.netNotes, 100);
verifier('seulement A+ et A : +400', aq.netBons, 400);
verifier('les C : 2 trades', aq.groupes.filter(g => g.qualite === 'C')[0].nb, 2);
const aqD = M.analyseQualite([tq('A+', 300), tq('D', -400), tq('D', -100)]);
verifier('la note D est comptee', aqD.nbNotes, 3);
verifier('les D : 2 trades, -500', aqD.groupes.filter(g => g.qualite === 'D')[0].net, -500);
verifier('sans les D, seulement A+ et A : +300', aqD.netBons, 300);
const aqPP = M.analyseQualite([tq('A++', 500), tq('A+', 300), tq('C', -200)]);
verifier('A++ est une qualite, du meilleur au pire', M.QUALITES.join(' '), 'A++ A+ A B C D');
verifier('A++ compte parmi les bons setups : +800', aqPP.netBons, 800);
verifier('les A++ : 1 trade', aqPP.groupes.filter(g => g.qualite === 'A++')[0].nb, 1);
const anObj = M.analyseDiscipline([
  { date: '2026-09-01', objectifTenu: true }, { date: '2026-09-02', objectifTenu: true },
  { date: '2026-09-03', objectifTenu: false }
], { '2026-09-01': pj(100, 1), '2026-09-02': pj(50, 1), '2026-09-03': pj(-90, 2) }, {});
verifier('objectif tenu 2 fois', anObj.objectifs.tenus, 2);
verifier('profit moyen quand tenu', anObj.objectifs.moyenneTenu, 75);
verifier('profit moyen quand pas tenu', anObj.objectifs.moyennePasTenu, -90);

titre('17. Tes journees : premier trade, regles d\'arret, rang, apres une perte, sommet');
// 5 journees, seuil BE de 10 $, perte max du jour 300 $. Tout est calcule a la main ci-dessous.
const dj = (jour, ouv, ferm, net, cle) => ({ cle, net, brut: net, commission: 0, qte: 1,
  ouverture: new Date('2026-09-' + jour + 'T' + ouv).getTime(), fermeture: new Date('2026-09-' + jour + 'T' + ferm).getTime() });
const tj = [
  // 14 sept. : gain, perte, perte, gain = +120 (sommet +200)
  dj(14, '09:30:00', '09:40:00', 200, 'a1'), dj(14, '09:50:00', '10:00:00', -50, 'a2'),
  dj(14, '10:05:00', '10:10:00', -60, 'a3'), dj(14, '10:11:00', '10:20:00', 30, 'a4'),
  // 15 sept. : perte, perte, gain, gain = +100 (creux -350, finit vert)
  dj(15, '09:30:00', '09:35:00', -100, 'b1'), dj(15, '09:40:00', '09:50:00', -250, 'b2'),
  dj(15, '09:55:00', '10:00:00', 50, 'b3'), dj(15, '10:05:00', '10:10:00', 400, 'b4'),
  // 16 sept. : BE (+5) puis gain = +45
  dj(16, '09:30:00', '09:31:00', 5, 'c1'), dj(16, '09:40:00', '09:45:00', 40, 'c2'),
  // 17 sept. : un seul trade gagnant = +150
  dj(17, '09:30:00', '09:40:00', 150, 'd1'),
  // 18 sept. : gain puis perte = -80 (verte a +100, finie rouge), donnes dans le desordre expres
  dj(18, '09:45:00', '09:50:00', -180, 'e2'), dj(18, '09:30:00', '09:40:00', 100, 'e1')
];
const aj = M.analyseJournees(tj, { seuilBE: 10, perteJourMax: 300 });
verifier('BE : +10 pile reste BE', M.resultatDe(10, 10), 'be');
verifier('BE : +10,01 est gagnant', M.resultatDe(10.01, 10), 'g');
verifier('BE : -10 pile reste BE', M.resultatDe(-10, 10), 'be');
verifier('seuil 0 : seul 0,00 est BE', M.resultatDe(0.5, 0) + M.resultatDe(0, 0), 'gbe');
verifier('5 journees, 13 trades', aj.nbJours + '/' + aj.nbTrades, '5/13');
verifier('journee moyenne (120+100+45+150-80)/5', aj.moyenneJour, 67);
verifier('4 vertes, 1 rouge', aj.joursVerts + '/' + aj.joursRouges, '4/1');
verifier('verte moyenne 415/4', aj.moyenneJourVert, 103.75);
verifier('record de vertes de suite', aj.serieVerteMax, 4);
verifier('serie en cours : 1 rouge', aj.serieActuelle.sens + aj.serieActuelle.nb, 'rouge1');
const pg = aj.premier.g, pp = aj.premier.p, pb = aj.premier.be;
verifier('premier gagnant : 3 journees', pg.nbJours, 3);
verifier('premier gagnant : premier trade moyen (200+150+100)/3', pg.moyennePremier, 150);
verifier('premier gagnant : arrete 1 fois (le 17)', pg.nbArret, 1);
verifier('premier gagnant : la suite coute (-80-180)/2', pg.moyenneSuite, -130);
verifier('premier gagnant : 2 trades pris ensuite en moyenne', pg.tradesApres, 2);
verifier('premier gagnant : journee moyenne (120+150-80)/3', pg.moyenneJour, 190 / 3);
verifier('premier gagnant : 2 journees finies vertes', pg.joursVerts, 2);
verifier('premier perdant : la suite refait +200', pp.moyenneSuite, 200);
verifier('premier perdant : journee a +100', pp.moyenneJour, 100);
verifier('premier BE (+5 sous le seuil de 10) : suite +40', pb.moyenneSuite, 40);
const rgl = cle => aj.regles.filter(r => r.cle === cle)[0];
verifier('regle reel = total', rgl('reel').total, 335);
verifier('1 trade max : 200-100+5+150+100', rgl('max1').total, 355);
verifier('2 trades max', rgl('max2').total, -85);
verifier('3 trades max', rgl('max3').total, -95);
verifier('arret au premier gagnant (le 15 s\'arrete a b3)', rgl('gain1').total, 195);
verifier('arret des que la journee est verte (le 15 va jusqu\'a b4)', rgl('vert').total, 595);
verifier('arret a la premiere perte', rgl('perte1').total, 165);
verifier('arret a la deuxieme perte', rgl('perte2').total, -145);
verifier('arret a la perte max de 300 (le 15 s\'arrete a -350)', rgl('perteMax').total, -115);
verifier('ecart de la regle "verte" avec le reel', rgl('vert').ecart, 260);
verifier('trades pris avec 1 trade max', rgl('max1').nbTrades, 5);
verifier('pire journee avec arret a la perte max', rgl('perteMax').pireJour, -350);
verifier('sans perte max dans les reglages, la regle disparait',
  M.analyseJournees(tj, { seuilBE: 10 }).regles.some(r => r.cle === 'perteMax'), false);
verifier('plafonds de 1 a 4 trades', aj.plafonds.map(p => p.total).join(','), '355,-85,-95,335');
verifier('meilleur plafond : 1 trade', aj.meilleurPlafond.max, 1);
verifier('rangs presents : 1er a 4e', aj.rangs.length, 4);
verifier('1er trade : moyenne 355/5', aj.rangs[0].moyenne, 71);
verifier('2e trade : total -440', aj.rangs[1].net, -440);
verifier('4e trade : total 430', aj.rangs[3].net, 430);
const ap = cle => aj.apres.filter(x => x.cle === cle)[0];
verifier('apres un gain : 3 trades, total 170', ap('g').nb + '/' + ap('g').net, '3/170');
verifier('apres un gain : delai moyen (10+5+5)/3 min', ap('g').delaiMoyen, 20 / 3);
verifier('apres une perte : 4 trades, moyenne -57,50', ap('p').moyenne, -57.5);
verifier('apres une perte : delai moyen (5+1+5+5)/4 min', ap('p').delaiMoyen, 4);
verifier('apres un BE : 1 trade de +40', ap('be').net, 40);
verifier('apres 2 pertes de suite : a4 et b3, +80', ap('p2').nb + '/' + ap('p2').net, '2/80');
verifier('journees a 4 ou 5 trades : 2, +110 par jour', aj.parNombre.filter(p => p.nom === '4 ou 5 trades')[0].moyenneJour, 110);
verifier('aucune journee a 3 trades : ligne absente', aj.parNombre.some(p => p.nom === '3 trades'), false);
verifier('sommet moyen (200+100+45+150+100)/5', aj.sommet.moyenneHaut, 119);
verifier('rendu moyen (80+0+0+0+180)/5', aj.sommet.moyenneRendu, 52);
verifier('part du sommet rendue 260/595', aj.sommet.partRendue, 260 / 595, 0.0001);
verifier('verte finie rouge : le 18', aj.vertesFiniesRouges.map(x => x.cle).join(','), '2026-09-18');
verifier('rouge finie verte : le 15', aj.rougesFiniesVertes.map(x => x.cle).join(','), '2026-09-15');
// un trade ouvert pendant que le precedent tournait n'est pas "apres" lui
const chev = M.analyseJournees([dj(19, '10:00:00', '10:30:00', -100, 'x1'), dj(19, '10:10:00', '10:20:00', 50, 'x2')], {});
verifier('trades qui se chevauchent : pas comptes dans "apres une perte"', chev.apres.reduce((a, x) => a + x.nb, 0), 0);
verifier('seuil BE par defaut : 10', chev.seuilBE, 10);
verifier('aucun trade : rien ne casse', M.analyseJournees([], {}).nbJours, 0);
verifier('tranche de duree 59 s', M.trancheDuree(59), 'Moins de 1 min');
verifier('tranche de duree 1 h pile', M.trancheDuree(3600), '1 h et plus');
verifier('tranche de taille 4 contrats', M.trancheTaille(4), '4 à 5 contrats');
verifier('tranche de taille 20 contrats', M.trancheTaille(20), '11 contrats et plus');

titre('18. Le R ecrit a la main');
verifier('lire "3"', M.lireR('3'), 3);
verifier('lire "+3"', M.lireR('+3'), 3);
verifier('lire "-1"', M.lireR('-1'), -1);
verifier('lire "1,5" (virgule)', M.lireR('1,5'), 1.5);
verifier('lire "2.5R"', M.lireR('2.5R'), 2.5);
verifier('lire " -0,5 r " (espaces, petit r)', M.lireR(' -0,5 r '), -0.5);
verifier('lire le moins typographique "−1"', M.lireR('−1'), -1);
verifier('lire "0"', M.lireR('0'), 0);
verifier('lire "-0" donne 0', Object.is(M.lireR('-0'), 0), true);
verifier('case vide = pas de R', M.lireR(''), null);
verifier('"1:3" refuse (on veut le resultat)', isNaN(M.lireR('1:3')), true);
verifier('"abc" refuse', isNaN(M.lireR('abc')), true);
verifier('afficher +3 R', M.fmtR(3), '+3 R');
verifier('afficher 2,5 sans zero inutile', M.fmtR(2.5), '+2,5 R');
verifier('afficher -1 R', M.fmtR(-1), '-1 R');
verifier('afficher 0 R sans signe', M.fmtR(0), '0 R');
verifier('afficher 1,25 R', M.fmtR(1.25), '+1,25 R');
// le R ecrit a la main passe avant celui calcule depuis le stop
const avecStop = { net: 100, brut: 100, prixEntree: 100, stopPrevu: 99, qte: 1, multiplicateur: 50 };   // risque 50 $ -> 2 R
verifier('sans R a la main : R calcule depuis le stop', M.rDuTrade(avecStop), 2);
verifier('avec R a la main : il passe devant', M.rDuTrade(Object.assign({ rManuel: 3 }, avecStop)), 3);
verifier('R a la main de 0 (BE) compte bien', M.rDuTrade({ net: 5, rManuel: 0 }), 0);
verifier('rManuel null : retombe sur le calcul', M.rDuTrade(Object.assign({}, avecStop, { rManuel: null })), 2);
verifier('ni stop ni R : pas de R', M.rDuTrade({ net: 40 }), null);
const tr = (j, h, r, net, cle) => ({ cle, net, brut: net, commission: 0, qte: 1, rManuel: r,
  ouverture: new Date('2026-' + j + 'T' + h).getTime(), fermeture: new Date('2026-' + j + 'T' + h).getTime() + 60000 });
const tR = [
  tr('09-29', '10:00:00', 3, 300, 'r1'), tr('09-29', '11:00:00', -1, -100, 'r2'),
  tr('09-30', '10:00:00', 0, 4, 'r3'), tr('09-30', '10:30:00', -1, -100, 'r4'),
  tr('10-01', '10:00:00', 2.5, 250, 'r5'), tr('10-01', '11:00:00', null, 80, 'r6')   // r6 sans R
];
const bR = M.bilanR(tR);
verifier('5 trades avec un R sur 6', bR.nb + '/' + bR.nbTrades, '5/6');
verifier('total en R : 3 - 1 + 0 - 1 + 2,5', bR.total, 3.5);
verifier('R moyen : 3,5 / 5', bR.moyenne, 0.7);
verifier('gagnant moyen (3 + 2,5) / 2', bR.moyenneG, 2.75);
verifier('perdant moyen -1', bR.moyenneP, -1);
verifier('2 gagnants, 2 perdants, 1 BE', bR.nbG + '/' + bR.nbP + '/' + bR.nbBE, '2/2/1');
verifier('taux de reussite en R : 2 sur 4 (le BE ne compte pas)', bR.tauxReussite, 0.5);
verifier('recul max en R : de +3 a +1', bR.ddMax, 2);
verifier('meilleur trade : r1 a +3', bR.meilleur.cle + bR.meilleur.r, 'r13');
verifier('pire trade : -1', bR.pire.r, -1);
verifier('par mois : septembre +1, octobre +2,5', bR.parMois.map(m => m.mois + '=' + m.total).join(' '), '2026-09=1 2026-10=2.5');
verifier('par jour : le 30 sept. fait -1', bR.parJour['2026-09-30'].total, -1);
verifier('courbe : finit a +3,5', bR.courbe[bR.courbe.length - 1].cumul, 3.5);
verifier('aucun R : total 0, moyenne vide', M.bilanR([{ net: 10, fermeture: 1 }]).moyenne, null);
const sR = M.statsDeTrades(tR);
verifier('les stats generales comptent le R a la main : R moyen 0,7', sR.moyenneR, 0.7);
verifier('et 5 trades avec un R', sR.nbAvecR, 5);

titre('19. Note globale : ta strategie et ta discipline');
verifier('echelle : esperance 0,2 = 55', M.surEchelle(0.2, M.NOTE_ECHELLES.esperance), 55);
verifier('echelle : esperance 0,1 = 35 (entre 15 et 55)', M.surEchelle(0.1, M.NOTE_ECHELLES.esperance), 35);
verifier('echelle : facteur 1,4 = 60 (entre 50 et 70)', M.surEchelle(1.4, M.NOTE_ECHELLES.facteur), 60);
verifier('echelle : sous le bas = 0', M.surEchelle(-1, M.NOTE_ECHELLES.esperance), 0);
verifier('echelle : au-dessus du haut = 100', M.surEchelle(5, M.NOTE_ECHELLES.facteur), 100);
const jn = (jour, h, net, r) => ({ cle: 'n' + jour + h, net, brut: net, commission: 0, qte: 1, rManuel: r,
  ouverture: new Date('2026-10-' + String(jour).padStart(2, '0') + 'T' + h).getTime(),
  fermeture: new Date('2026-10-' + String(jour).padStart(2, '0') + 'T' + h).getTime() + 60000 });
// 10 journees dans les limites (+200 puis -100), puis une journee hors limites (6 pertes de 100)
const tN = [];
for (let j = 1; j <= 10; j++) { tN.push(jn(j, '10:00:00', 200)); tN.push(jn(j, '11:00:00', -100)); }
for (let k = 0; k < 6; k++) tN.push(jn(11, '1' + k + ':30:00', -100));
const limN = { perteJourMax: 500, tradesJourMax: 4 };
const nN = M.noteGlobale(tN, M.statsDeTrades(tN), limN);
const sousDe = (bloc, nom) => bloc.sous.filter(x => x.nom === nom)[0].note;
verifier('strategie : la journee hors limites est mise de cote', nN.strategie.joursExclus.join(','), '2026-10-11');
verifier('strategie : 6 trades mis de cote pour -600', nN.strategie.nbExclus + '/' + nN.strategie.netExclus, '6/-600');
verifier('strategie : mesuree sur 20 trades en dollars', nN.strategie.nbTrades + (nN.strategie.enR ? 'R' : '$'), '20$');
verifier('strategie : facteur de profit 2,0 = 90', sousDe(nN.strategie, 'Facteur de profit'), 90);
verifier('strategie : esperance 50 / 100 = 0,5 = 90', sousDe(nN.strategie, 'Espérance par trade'), 90);
verifier('strategie : marge 50 % contre 33,3 % = 93,33', sousDe(nN.strategie, 'Marge de réussite'), 93.333, 0.01);
verifier('strategie : 91 (20 trades, aucune retenue)', nN.strategie.total, 91);
verifier('discipline : 10 journees sur 11 dans les limites', sousDe(nN.discipline, 'Journées dans tes limites'), 1000 / 11, 0.01);
verifier('discipline : recul 400 / 700 = 0,571 -> 22,86', sousDe(nN.discipline, 'Recul contre gains'), 0.4 / 0.7 * 40, 0.01);
verifier('discipline : regularite calculee', sousDe(nN.discipline, 'Régularité') > 30 && sousDe(nN.discipline, 'Régularité') < 32, true);
verifier('note globale = moyenne des deux', nN.total, Math.round((91.111 + nN.discipline.sous.reduce((a, x) => a + x.note, 0) / 3) / 2));
// sans limites dans les reglages : la mauvaise journee reste dans la strategie
const nSans = M.noteGlobale(tN, M.statsDeTrades(tN), {});
verifier('sans limites : rien de mis de cote', nSans.strategie.joursExclus.length, 0);
verifier('sans limites : facteur 2000 / 1600 = 1,25 -> 44,17', sousDe(nSans.strategie, 'Facteur de profit'), 15 + 35 * 0.25 / 0.3, 0.01);
verifier('sans limites : "journees dans tes limites" non calculable', sousDe(nSans.discipline, 'Journées dans tes limites'), null);
// 8 trades seulement : la note de strategie est ramenee vers 50
const tPeu = [];
for (let j = 1; j <= 4; j++) { tPeu.push(jn(j, '10:00:00', 300)); tPeu.push(jn(j, '11:00:00', -100)); }
const nPeu = M.noteGlobale(tPeu, M.statsDeTrades(tPeu), limN);
verifier('8 trades : note brute 100', nPeu.strategie.brute, 100);
verifier('8 trades : ramenee a 50 + 50 x 8/20 = 70', nPeu.strategie.total, 70);
// 10 trades avec un R : la strategie passe en R
const tR10 = [];
for (let j = 1; j <= 5; j++) { tR10.push(jn(j, '10:00:00', 150, 2)); tR10.push(jn(j, '11:00:00', -80, -1)); }
const nR = M.noteGlobale(tR10, M.statsDeTrades(tR10), limN);
verifier('10 trades avec un R : mesuree en R', nR.strategie.enR, true);
verifier('en R : esperance 0,5 R = 90', sousDe(nR.strategie, 'Espérance par trade'), 90);
verifier('en R : facteur 10 R / 5 R = 2 -> 90', sousDe(nR.strategie, 'Facteur de profit'), 90);
verifier('en R : 10 trades, note 50 + 41,11 x 0,5 = 71', nR.strategie.total, 71);
const nR9 = M.noteGlobale(tR10.slice(1), M.statsDeTrades(tR10.slice(1)), limN);
verifier('9 trades avec un R seulement : reste en dollars', nR9.strategie.enR, false);
// aucune perte
const tGain = [jn(1, '10:00:00', 100), jn(2, '10:00:00', 50), jn(3, '10:00:00', 80)];
const nGain = M.noteGlobale(tGain, M.statsDeTrades(tGain), limN);
verifier('aucune perte : facteur de profit 100', sousDe(nGain.strategie, 'Facteur de profit'), 100);
verifier('aucune perte : esperance non calculable', sousDe(nGain.strategie, 'Espérance par trade'), null);
verifier('aucun trade : pas de note', M.noteGlobale([], M.statsDeTrades([]), limN).total, null);

titre('20. Le biais du matin contre la realite');
const pjB = net => ({ net, nb: 1, trades: [] });
const ab = M.analyseBiais([
  { date: '2026-10-01', biaisSens: 'haussier', biaisJuste: 'juste' },
  { date: '2026-10-02', biaisSens: 'haussier', biaisJuste: 'juste' },
  { date: '2026-10-05', biaisSens: 'baissier', biaisJuste: 'faux' },
  { date: '2026-10-06', biaisSens: 'neutre', biaisJuste: 'partiel' },
  { date: '2026-10-07', biaisSens: 'baissier', biaisJuste: 'juste' },     // notee mais pas tradee
  { date: '2026-10-08', biaisSens: 'haussier' },                          // biais choisi, justesse pas notee
  { date: '2026-10-09', biais: 'ancien texte' }                           // vieille journee
], { '2026-10-01': pjB(300), '2026-10-02': pjB(100), '2026-10-05': pjB(-400), '2026-10-06': pjB(-50), '2026-10-08': pjB(80) });
verifier('5 journees ou la justesse est notee', ab.nbNotes, 5);
verifier('juste 3 fois (meme la journee pas tradee)', ab.juste, 3);
verifier('taux de biais juste 3 / 5', ab.taux, 0.6);
const parJ = cle => ab.parJustesse.filter(x => x.cle === cle)[0];
const parS = cle => ab.parSens.filter(x => x.cle === cle)[0];
verifier('biais juste : 2 journees tradees, +200 par jour', parJ('juste').nbJours + '/' + parJ('juste').moyenneJour, '2/200');
verifier('biais faux : -400', parJ('faux').moyenneJour, -400);
verifier('en partie : -50', parJ('partiel').total, -50);
verifier('biais haussier : 3 journees tradees (le 8 compte)', parS('haussier').nbJours, 3);
verifier('biais haussier : total +480', parS('haussier').total, 480);
verifier('biais haussier : 3 journees vertes', parS('haussier').joursVerts, 3);
verifier('pas de biais : 1 journee a -50', parS('neutre').total, -50);
verifier('rien de note : pas de taux', M.analyseBiais([{ date: '2026-10-01' }], {}).taux, null);

titre('21. Trade incomplet (sortie absente de l\'export) et trades supprimes');
const fi = (id, sens, qte, prix, quand) => ({ id, symbole: 'MNQ', symboleBrut: 'MNQZ6', sens, qte, prix, commission: 0, temps: new Date(quand).getTime() });
// le 16 : 2 contrats achetes, la sortie manque dans l'export. Le 19 au soir : un vrai trade.
const orph = [fi('a1', 'Buy', 2, 100, '2026-10-16T10:53:00'), fi('b1', 'Buy', 5, 110, '2026-10-19T19:00:00'), fi('b2', 'Sell', 5, 120, '2026-10-19T19:30:00')];
const gi = M.regrouperEnTrades(orph, null, {});
verifier('la position orpheline du 16 est mise de cote', gi.incomplets.length, 1);
verifier('incomplet : long 2 entre a 100', gi.incomplets[0].sens + gi.incomplets[0].qte + '@' + gi.incomplets[0].prixEntree, 'long2@100');
verifier('le trade du 19 est juste : long 5, +100 $', gi.trades.map(t => t.sens + t.qte + ' ' + t.net).join(','), 'long5 100');
verifier('plus aucune position ouverte', gi.ouvertes.length, 0);
const g0 = M.regrouperEnTrades(orph, null, { heuresSansOrdre: 0 });
verifier('regle desactivee (0) : l\'orpheline fausse le 19, aucun trade ferme', g0.trades.length, 0);
verifier('regle desactivee : il reste une position ouverte', g0.ouvertes.length, 1);
const court = [fi('c1', 'Buy', 2, 100, '2026-10-16T10:00:00'), fi('c2', 'Sell', 2, 103, '2026-10-16T14:00:00')];
verifier('4 h sans ordre (sous 6 h) : trade normal', M.regrouperEnTrades(court, null, {}).trades.map(t => t.net).join(','), '12');
verifier('reglage a 3 h : le meme trade devient incomplet', M.regrouperEnTrades(court, null, { heuresSansOrdre: 3 }).incomplets.length, 1);
const partiel = [fi('d1', 'Buy', 3, 100, '2026-10-16T10:00:00'), fi('d2', 'Sell', 1, 105, '2026-10-16T10:30:00'), fi('d3', 'Sell', 2, 90, '2026-10-19T19:00:00')];
const gp = M.regrouperEnTrades(partiel, null, {});
verifier('sortie partielle puis rien : incomplet avec le profit deja realise', gp.incomplets[0].qte + ' ' + gp.incomplets[0].brutRealise, '2 10');
verifier('l\'ordre du 19 ne ferme pas l\'orpheline : il ouvre sa propre position', gp.ouvertes.map(o => o.sens + o.qte).join(','), 'short2');
const tS = [{ cle: 'MNQ#1', net: -298 }, { cle: 'MNQ#2', net: 90 }, { cle: 'man-x', net: 5 }];
verifier('trade supprime : retire de la liste', M.sansTradesSupprimes(tS, { 'MNQ#1': { quand: 1 } }).map(t => t.cle).join(','), 'MNQ#2,man-x');
verifier('aucun trade supprime : liste intacte', M.sansTradesSupprimes(tS, undefined).length, 3);

titre('22. Un trade marque 0 R est BE (taux de reussite)');
const tb = (cle, net, r, h) => ({ cle, net, brut: net, commission: 0, qte: 1, rManuel: r,
  ouverture: new Date('2026-10-28T' + h).getTime(), fermeture: new Date('2026-10-28T' + h).getTime() + 60000 });
const tB = [
  tb('a', 4, 0, '09:40:00'),        // +4 $ mais 0 R : BE
  tb('b', 300, 3, '10:00:00'),      // gagnant
  tb('c', -100, -1, '10:20:00'),    // perdant
  tb('d', 50, undefined, '10:40:00'), // pas de R : les dollars decident, gagnant
  tb('e', -6, 0, '11:00:00')        // -6 $ (commission) mais 0 R : BE
];
verifier('0 R a +4 $ : BE', M.resultatTrade(tB[0], 0), 'be');
verifier('0 R a -6 $ : BE', M.resultatTrade(tB[4], 0), 'be');
verifier('sans R : les dollars decident', M.resultatTrade(tB[3], 0), 'g');
verifier('R negatif : perdant', M.resultatTrade(tB[2], 0), 'p');
verifier('R -1 ecrit sur un trade a +51 $ : reste gagnant (les dollars decident)', M.resultatTrade({ net: 51, rManuel: -1 }, 0), 'g');
const sB = M.statsDeTrades(tB);
verifier('2 gagnants, 1 perdant, 2 BE', sB.nbG + '/' + sB.nbP + '/' + sB.nbN, '2/1/2');
verifier('taux de reussite 2 sur 3 (les BE ne comptent pas)', sB.tauxReussite, 2 / 3);
verifier('gain moyen sur les seuls gagnants (300 + 50) / 2', sB.moyenneGain, 175);
verifier('perte moyenne sur les seuls perdants', sB.moyennePerte, 100);
verifier('facteur de profit toujours en dollars (354 / 106)', sB.facteurProfit, 354 / 106);
verifier('profit total intact', sB.net, 248);
// Tes journees : un premier trade a +40 $ (au-dessus du seuil de 10 $) mais marque 0 R est BE
const ajB = M.analyseJournees([tb('p1', 40, 0, '09:35:00'), tb('p2', 120, 1.2, '10:10:00')], { seuilBE: 10 });
verifier('Tes journees : premier trade a 0 R classe BE', ajB.premier.be.nbJours + '/' + ajB.premier.g.nbJours, '1/0');

titre('23. Journee BE (jaune au calendrier)');
const jb = (net, trades) => ({ net, trades });
verifier('journee a +8 $ (dans le seuil de 10 $) : BE', M.journeeEstBE(jb(8, [{ net: 300 }, { net: -292 }]), 10), true);
verifier('journee a +37,50 $ dont le seul trade est marque 0 R : BE', M.journeeEstBE(jb(37.5, [{ net: 37.5, rManuel: 0 }]), 10), true);
verifier('journee a +150 $ : pas BE', M.journeeEstBE(jb(150, [{ net: 150 }]), 10), false);
verifier('un trade a 0 R et un gagnant : pas BE', M.journeeEstBE(jb(204, [{ net: 4, rManuel: 0 }, { net: 200, rManuel: 2 }]), 10), false);
verifier('journee a -10 $ pile : BE', M.journeeEstBE(jb(-10, [{ net: -10 }]), 10), true);
verifier('+1 R puis -1 R : 0 R au total, BE meme a +40 $', M.journeeEstBE(jb(40, [{ net: 240, rManuel: 1 }, { net: -200, rManuel: -1 }]), 10), true);
verifier('+1 R et un trade sans R : pas BE', M.journeeEstBE(jb(40, [{ net: 240, rManuel: 1 }, { net: -200 }]), 10), false);
verifier('pas de trade : pas une journee BE (c\'est un jour sans trade)', M.journeeEstBE(jb(0, []), 10), false);

titre('24. Grille IFVG : la note du setup sur 100');
const portes = { htf: true, po3: true, dol: true, lrl: true, stop: true, ifvg: true };
const gr = (extra, judas) => ({ c: Object.assign({}, portes, extra || {}), judas: judas || 'non' });
const totalPts = M.GRILLE_PORTES.concat(M.GRILLE_BONUS).reduce((a, x) => a + x.pts, 0) + 16;
verifier('le total des points fait 100', totalPts, 100);
verifier('grille vide : pas de note', M.noteGrille({ c: {}, judas: 'non' }), null);
verifier('grille absente : pas remplie', M.grilleRemplie(undefined), false);
verifier('les 6 portes seules : 48, C', M.noteGrille(gr()).score + ' ' + M.noteGrille(gr()).note, '48 C');
verifier('portes + Judas dans un HTF gap : 64, B', M.noteGrille(gr({}, 'in')).score + ' ' + M.noteGrille(gr({}, 'in')).note, '64 B');
verifier('portes + Judas + CISD : 72, A', M.noteGrille(gr({ cisd: true }, 'in')).note, 'A');
verifier('portes + Judas + 3 confirmations : 88, A+', M.noteGrille(gr({ cisd: true, smt: true, sponso: true }, 'in')).score + ' ' +
  M.noteGrille(gr({ cisd: true, smt: true, sponso: true }, 'in')).note, '88 A+');
const sansHunt = gr({ cisd: true, smt: true, sponso: true, amd: true }, 'in');
verifier('tout sauf le stop hunt : 96, A++', M.noteGrille(sansHunt).score + ' ' + M.noteGrille(sansHunt).note, '96 A++');
verifier('tout coche : 100, A++', M.noteGrille(gr({ cisd: true, smt: true, sponso: true, amd: true, hunt: true }, 'in')).score, 100);
verifier('les 4 confirmations sans Judas : 80, A', M.noteGrille(gr({ cisd: true, smt: true, sponso: true, amd: true })).note, 'A');
verifier('2 confirmations sans Judas + stop hunt : 68, B', M.noteGrille(gr({ cisd: true, smt: true, hunt: true })).note, 'B');
const sansStop = { c: { htf: true, po3: true, dol: true, lrl: true, ifvg: true, cisd: true, smt: true, sponso: true, amd: true }, judas: 'in' };
verifier('une porte manque : pas de trade malgre 88 points', M.noteGrille(sansStop).note + ' ' + M.noteGrille(sansStop).score, 'X 88');
verifier('la porte qui manque est nommee', M.noteGrille(sansStop).manque.join(','), 'Stop HRL');
verifier('Judas hors HTF gap : pas de trade', M.noteGrille(gr({ cisd: true }, 'out')).note, 'X');
verifier('pas de trade donne la qualite D', M.qualiteDeGrille(gr({}, 'out')), 'D');
verifier('A++ donne la qualite A++', M.qualiteDeGrille(sansHunt), 'A++');
verifier('le Judas hors gap seul suffit a remplir la grille', M.grilleRemplie({ c: {}, judas: 'out' }), true);
const tg = (g, net, r) => ({ cle: 'g' + Math.random(), grille: g, net, brut: net, commission: 0, qte: 1, rManuel: r, fermeture: h('10:00:00') });
const ag = M.analyseGrille([
  tg(gr({ cisd: true, smt: true, sponso: true }, 'in'), 300, 3),   // A+
  tg(gr({ smt: true, amd: true }, 'in'), 200, 2),                   // A (80)
  tg(gr(), -100, -1),                                                // C
  tg(sansStop, -100, -1),                                            // pas de trade
  { cle: 'sans', net: 999, brut: 999, commission: 0, qte: 1, rManuel: 5, fermeture: h('10:00:00') }   // pas de grille : ignore
]);
verifier('4 trades avec la grille (le 5e n\'en a pas)', ag.nb, 4);
verifier('les A+ : 1 trade, +3 R', ag.parNote.filter(g => g.note === 'A+')[0].moyenneR, 3);
verifier('pas de trade pris quand meme : -1 R', ag.parNote.filter(g => g.note === 'X')[0].moyenneR, -1);
const smt = ag.criteres.filter(c => c.k === 'smt')[0];
verifier('SMT : 3 trades avec (A+, A et le pas de trade), 1 sans', smt.nbOui + '/' + smt.nbNon, '3/1');
verifier('SMT : +1,33 R avec, -1 R sans, ecart +2,33 R', smt.ecartR, 4 / 3 + 1);
const stopC = ag.criteres.filter(c => c.k === 'stop')[0];
verifier('Stop HRL : 3 avec (+1,33 R), 1 sans (-1 R)', stopC.nbOui + '/' + stopC.nbNon, '3/1');
verifier('score moyen : (88 + 80 + 48 + 88) / 4 = 76', ag.scoreMoyen, 76);

titre('25. Compte live : export Interactive Brokers de TradingView');
// memes colonnes et meme ecriture des contrats que le vrai fichier, chiffres inventes
const CSV_IB =
`Symbol,Side,Type,Quantity,Avg fill price,Limit price,Stop price,Take profit,Stop loss,Last update time,Instruction,Duration,Order ID
Dec18'26(5),Sell,Stop Loss,1,7010,,7010,,,2026-12-01 10:28:11,,Good Till Cancel,501
Dec18'26(5),Buy,Limit,1,7000,7000,,,,2026-12-01 10:19:08,,Day,500
Dec18'26(2),Buy,Market,2,26990,,,,,2026-12-01 10:06:10,,Day,499
Dec18'26(2),Sell,Stop,2,27000.5,,27001,,,2026-12-01 10:00:08,,Day,498`;
const ib = M.lireFillsDepuisCSV(CSV_IB, M.MULTIPLICATEURS_DEFAUT, 'interactive-brokers-orders-filled-2026.csv');
verifier('4 fills lus, aucune ligne ignoree', ib.fills.length + '/' + ib.ignores.length, '4/0');
verifier('contrats (5) a 7000 = MES, (2) a 27000 = MNQ', ib.fills.map(f => f.symbole).join(' '), 'MES MES MNQ MNQ');
verifier('tous dans le compte live', ib.fills.every(f => f.compte === 'live'), true);
verifier('heure lue dans Last update time', new Date(ib.fills[3].temps).getHours(), 10);
verifier('identifiant a part de ceux de Tradovate', ib.fills[0].id, 'ib-501');
const gib = M.regrouperEnTrades(ib.fills, M.MULTIPLICATEURS_DEFAUT);
verifier('2 trades, aucune position ouverte', gib.trades.length + '/' + gib.ouvertes.length, '2/0');
verifier('MNQ short : 10,5 points x 2 contrats x 2 $ = +42 $', gib.trades[0].net, 42);
verifier('MES long : 10 points x 5 $ = +50 $', gib.trades[1].net, 50);
verifier('le trade porte son compte', gib.trades.map(t => t.compte).join(' '), 'live live');
verifier('(5) a 2500 = M2K, (5) a 48000 = YM, (50) a 7000 = ES, (0.5) = MYM',
  [["Dec18'26(5)", 2500], ["Dec18'26(5)", 48000], ["Dec18'26(50)", 7000], ["Dec18'26(0.5)", 48000]]
    .map(x => M.contratIB(x[0], x[1]).symbole).join(' '), 'M2K YM ES MYM');
verifier('un symbole normal jamais pris pour un contrat IB', M.contratIB('CME_MINI:MES1!', 7000), null);
const inconnu = M.contratIB("Dec18'26(25)", 100);
verifier('contrat inconnu : le multiplicateur du fichier reste juste', inconnu.mult, 25);
// les frais
const avecFrais = M.regrouperEnTrades(M.avecFraisLive(ib.fills, 0.5), M.MULTIPLICATEURS_DEFAUT);
verifier('frais 0,50 $ par contrat et par cote : MES -1 $, MNQ -2 $', avecFrais.trades.map(t => t.commission).join(' '), '2 1');
verifier('les fills de prop firm ne paient pas les frais du live', M.avecFraisLive([{ qte: 2, commission: 0 }], 0.5)[0].commission, 0);
// meme symbole, deux comptes, en meme temps : les positions ne se melangent pas
const fp = (id, sens, prix, heure, compte) => ({ id, symbole: 'MES', symboleBrut: 'MES', sens, qte: 1, prix, commission: 0, temps: h(heure), compte });
const deux = M.regrouperEnTrades([
  fp('p1', 'Buy', 7000, '10:00:00'), fp('l1', 'Sell', 7004, '10:01:00', 'live'),
  fp('p2', 'Sell', 7010, '10:05:00'), fp('l2', 'Buy', 7001, '10:06:00', 'live')
], M.MULTIPLICATEURS_DEFAUT);
verifier('meme symbole sur les deux comptes : 2 trades distincts', deux.trades.map(t => t.compte + ' ' + t.sens + ' ' + t.net).join(', '), 'prop long 50, live short 15');
verifier('un ancien trade sans compte est un trade de prop firm', M.compteDe({ cle: 'x' }), 'prop');

titre('26. Compte live en dollars canadiens');
const TX = { '2026-12-02': 1.42, '2026-12-03': 1.40, '2026-12-04': 1.45 };
verifier('taux du jour', M.tauxLe(TX, '2026-12-03'), 1.40);
verifier('fin de semaine : dernier taux publie', M.tauxLe(TX, '2026-12-06'), 1.45);
verifier('avant le premier taux connu : le premier', M.tauxLe(TX, '2026-11-01'), 1.42);
verifier('aucun taux : null, on reste en dollars US', M.tauxLe({}, '2026-12-03'), null);
const tc = { net: 100, brut: 104, commission: 4, multiplicateur: 5, qte: 1, prixEntree: 7000, stopPrevu: 6990 };
const rAvant = M.rRealise(tc);
M.convertirTrade(tc, 1.40);
verifier('100 $ US a 1,40 = 140 $ CA', tc.net, 140);
verifier('le R calcule avec le stop ne bouge pas', M.rRealise(tc), rAvant);
M.convertirTrade(tc, 1.40);
verifier('convertir deux fois ne convertit qu une fois', tc.net, 140);
M.convertirTrade(tc, 1.50);
verifier('un nouveau taux repart des dollars US', tc.net, 150);
M.convertirTrade(tc, null);
verifier('retour aux dollars US exacts, sans trace', JSON.stringify([tc.net, tc.brut, tc.commission, tc.multiplicateur, tc.usd, tc.taux]), '[100,104,4,5,null,null]');

titre('27. Trade tenu plus de 6 h puis sorti par son Stop Loss');
const nuit = M.lireFillsDepuisCSV(
`Symbol,Side,Type,Qty,Remaining Qty,Filled Qty,Limit Price,Stop Price,Take Profit,Stop Loss,Avg Fill Price,Status,Update Time,Order ID,Expiry,Expiry Time
MNQZ6,Sell,Stop Loss,2,,,,26696.25,,,,Cancelled,2026-12-09 09:34:32,900,Day,
MNQZ6,Buy,Limit,2,0,2,26695.25,,,,26695.25,Filled,2026-12-09 09:33:28,895,Day,
MNQZ6,Sell,Take Profit,2,0,2,26765,,,,26765,Filled,2026-12-09 09:34:32,898,Day,
MNQZ6,Sell,Limit,1,0,1,26507.5,,,,26507.5,Filled,2026-12-09 02:28:58,858,Day,
MNQZ6,Buy,Take Profit,1,,,26097.75,,,,,Cancelled,2026-12-09 08:44:30,861,Day,
MNQZ6,Buy,Stop Loss,1,0,1,,26646.25,,,26646.25,Filled,2026-12-09 08:44:30,863,Day,`, M.MULTIPLICATEURS_DEFAUT);
const gn = M.regrouperEnTrades(nuit.fills, M.MULTIPLICATEURS_DEFAUT);
verifier('short de 02:28 stoppe a 08:44 + long de 09:33 : 2 trades', gn.trades.map(t => t.sens + ' ' + t.qte + ' ' + t.net).join(', '), 'short 1 -277.5, long 2 279');
verifier('rien de mis de cote, rien d ouvert', gn.incomplets.length + ' ' + gn.ouvertes.length, '0 0');
const fb = (id, sens, type, qte, jour, heure) => ({ id, symbole: 'MNQ', symboleBrut: 'MNQZ6', sens, type, qte, prix: 100, commission: 0, temps: new Date(jour + 'T' + heure).getTime() });
verifier('une entree Limit deux jours apres reste un nouveau trade', M.regrouperEnTrades([
  fb('a', 'Buy', 'Limit', 2, '2026-10-16', '10:00:00'), fb('b', 'Sell', 'Limit', 2, '2026-10-18', '10:00:00')
], M.MULTIPLICATEURS_DEFAUT).incomplets.length, 1);
const meme = M.regrouperEnTrades([
  { id: 'ib-99', symbole: 'MES', symboleBrut: 'MES', sens: 'Buy', type: 'Stop Loss', qte: 1, prix: 7247, commission: 0, temps: 1000, compte: 'live' },
  { id: 'ib-100', symbole: 'MES', symboleBrut: 'MES', sens: 'Sell', type: 'Limit', qte: 1, prix: 7248, commission: 0, temps: 1000, compte: 'live' }
], M.MULTIPLICATEURS_DEFAUT);
verifier('entree et Stop Loss a la meme seconde : l entree d abord', meme.trades.map(t => t.compte + ' ' + t.sens + ' ' + t.net).join(), 'live short 5');
verifier('un Stop Loss plus gros que la position n est pas sa sortie', M.regrouperEnTrades([
  fb('a', 'Buy', 'Limit', 1, '2026-10-16', '10:00:00'), fb('b', 'Sell', 'Stop Loss', 2, '2026-10-18', '10:00:00')
], M.MULTIPLICATEURS_DEFAUT).incomplets.length, 1);

titre('28. Journal enrichi : progression de la journee, serie, analyse');
{
verifier('une journee vide n est pas journalisee', M.jourJournalise({ date: '2026-12-09', bilan: '  ', avant: [], conditions: {} }), false);
verifier('une emotion cochee suffit', M.jourJournalise({ date: '2026-12-09', emoAvant: ['calme'] }), true);
verifier('une condition de marche suffit', M.jourJournalise({ date: '2026-12-09', conditions: { tendance: 'range' } }), true);
const cVide = M.completionJournal({}, []);
verifier('journee vide sans trade : 0 % et 13 etapes', cVide.pct + ' ' + cVide.total, '0 13');
verifier('la premiere etape a faire est la routine', cVide.prochaine.cle, 'routine');
const tj = (o) => Object.assign({ cle: 'x', net: 10, fermeture: new Date('2026-12-09T10:00:00').getTime() }, o);
const cTr = M.completionJournal({ biaisSens: 'haussier' }, [tj({ pourquoi: 'CISD', emotions: ['calme'], mmxm: 'mmbm', pensees: 'ok' }), tj({ pourquoi: '' })]);
verifier('avec des trades et un biais : 17 etapes', cTr.total, 17);
verifier('un trade sans pourquoi : l etape n est pas faite', cTr.etapes.filter(e => e.cle === 'pourquoi')[0].fait, false);
const jPlein = { biaisSens: 'baissier', biaisJuste: 'juste', bilan: 'ok', lecon: 'attendre', discipline: 8, avant: ['sport'],
  etat: { sommeil: 4, energie: 4, calme: 3 }, emoAvant: ['calme'], emoApres: ['calme'], biais: 'a', niveaux: 'b', taille: '2 MNQ', risqueTenu: 'juste',
  conditions: { tendance: 'range', profil: 'chop', volatilite: 'faible' } };
const cPlein = M.completionJournal(jPlein, [tj({ pourquoi: 'CISD', emotions: ['calme'], mmxm: 'mmbm', pensees: 'ok' })]);
verifier('tout rempli : 100 %, plus rien a faire', cPlein.pct + ' ' + (cPlein.prochaine === null), '100 true');
verifier('chaque phase est complete', ['avant', 'pendant', 'apres'].map(p => cPlein.phases[p].fait + '/' + cPlein.phases[p].total).join(' '), '6/6 5/5 6/6');
// serie : le lundi 7, mardi 8 et mercredi 9 decembre 2026 sont ecrits, le vendredi 4 aussi
const js = ['2026-12-03', '2026-12-04', '2026-12-07', '2026-12-08', '2026-12-09'].map(d => ({ date: d, bilan: 'x' }));
verifier('jeudi 10 pas encore ecrit : la serie d hier tient (5, fin de semaine sautee)', M.serieJournal(js, '2026-12-10').serie, 5);
verifier('jeudi 10 ecrit : 6', M.serieJournal(js.concat([{ date: '2026-12-10', bilan: 'x' }]), '2026-12-10').serie, 6);
verifier('un jour de bourse saute casse la serie', M.serieJournal(js, '2026-12-11').serie, 0);
verifier('le record reste', M.serieJournal(js, '2026-12-15').record, 5);
verifier('samedi 12 : on regarde vendredi 11, pas ecrit', M.serieJournal(js, '2026-12-12').serie, 0);
// analyse
const ta = (cle, net, jour, o) => Object.assign({ cle, net, brut: net, commission: 0, symbole: 'MNQ', sens: 'long', qte: 1,
  ouverture: new Date(jour + 'T10:00:00').getTime(), fermeture: new Date(jour + 'T10:05:00').getTime() }, o);
const tradesA = [
  ta('a', 100, '2026-12-07', { emotions: ['calme'], mmxm: 'mmbm', mmxmEtape: 'smr', rManuel: 2 }),
  ta('b', -50, '2026-12-07', { emotions: ['fomo', 'impatient'], mmxm: 'mmbm', mmxmEtape: 'cible', rManuel: -1 }),
  ta('c', -80, '2026-12-08', { emotions: ['fomo'], mmxm: 'mmsm' }),
  ta('d', 40, '2026-12-09', {})
];
const joursA = [
  { date: '2026-12-07', avant: ['sport', 'plan'], emoAvant: ['calme'], conditions: { tendance: 'haussiere' }, discipline: 8 },
  { date: '2026-12-08', avant: ['plan'], emoAvant: ['stress'], conditions: { tendance: 'range' }, discipline: 4 },
  { date: '2026-12-09', conditions: { tendance: 'haussiere' } }
];
const anJ = M.analyseJournal(tradesA, joursA);
const ligne = (l, cle) => l.filter(x => x.cle === cle)[0];
verifier('FOMO : 2 trades, -130 $, 0 % de reussite', ligne(anJ.emotions, 'fomo').nb + ' ' + ligne(anJ.emotions, 'fomo').net + ' ' + ligne(anJ.emotions, 'fomo').taux, '2 -130 0');
verifier('Calme : 1 trade, +100 $, +2 R', ligne(anJ.emotions, 'calme').net + ' ' + ligne(anJ.emotions, 'calme').r, '100 2');
verifier('MMBM : 2 trades, +50 $', ligne(anJ.mmxm, 'mmbm').nb + ' ' + ligne(anJ.mmxm, 'mmbm').net, '2 50');
verifier('entree au SMR : +100 $', ligne(anJ.mmxmEtapes, 'smr').net, 100);
verifier('trades annotes : 3 sur 4', anJ.nbTradesNotes + ' ' + anJ.nbTrades, '3 4');
const tend = ligne(anJ.conditions, 'tendance').lignes;
verifier('journees haussieres : 2 jours, +45 $ de moyenne', ligne(tend, 'haussiere').nbJours + ' ' + ligne(tend, 'haussiere').moyenneJour, '2 45');
verifier('journees en range : 1 jour, -80 $', ligne(tend, 'range').moyenneJour, -80);
const sport = ligne(anJ.routine, 'sport');
verifier('sport : +50 $ avec, -80 $ sans (le jour sans routine cochee ne compte pas)', sport.avec.moyenneJour + ' ' + sport.sans.moyenneJour + ' ' + sport.sans.nbJours, '50 -80 1');
verifier('stresse avant la seance : -80 $ ce jour-la, discipline 4', ligne(anJ.emoAvant, 'stress').moyenneJour + ' ' + ligne(anJ.emoAvant, 'stress').discipline, '-80 4');
}

titre('29. Emotions ecrites a la main, repartitions du tableau de bord, revue de la semaine');
{
const emo = (t) => M.detecterEmotions(t).slice().sort().join(' ');
verifier('texte vide : aucune emotion', M.detecterEmotions('').length, 0);
verifier('« stressé mais confiant, pas fatigué » : la negation est respectee', emo('Un peu stressé par l\'examen mais confiant, pas fatigué.'), 'confiant stress');
verifier('« pas stressé du tout, très calme »', emo('pas stressé du tout, très calme'), 'calme');
verifier('« sans stress » ne compte pas', emo('une séance sans stress'), '');
verifier('« peur de rater » est du FOMO, pas de la peur', emo('Grosse peur de rater le mouvement'), 'fomo');
verifier('« trop confiant » est de l euphorie, pas de la confiance', emo('trop confiant après deux gains'), 'euphorie');
verifier('accords et expressions : frustrée, fatigués, me refaire', emo('J\'ai voulu me refaire, frustrée et fatigués'), 'fatigue frustre revanche');
verifier('un mot contenu dans un autre ne compte pas (« calmement »)', emo('le prix monte calmement'), '');
const etape = (c, cle) => c.etapes.filter(e => e.cle === cle)[0].fait;
verifier('ce que je ressens, ecrit sans puce : l etape est faite', etape(M.completionJournal({ emoAvantTexte: 'ça va bien' }, []), 'emoAvant'), true);
verifier('le biais ecrit dans la boite unique : l etape texte est faite, pas la direction',
  etape(M.completionJournal({ biais: 'haut de la veille' }, []), 'plan') + ' ' + etape(M.completionJournal({ biais: 'haut de la veille' }, []), 'biais'), 'true false');
const tj = (o) => Object.assign({ cle: 'x', net: 10, fermeture: new Date('2026-12-09T10:00:00').getTime() }, o);
verifier('emotions d un trade ecrites a la main : l etape est faite', etape(M.completionJournal({}, [tj({ emotionsTexte: 'nerveux' })]), 'emotions'), true);

const ta = (cle, net, jour, o) => Object.assign({ cle, net, brut: net, commission: 0, symbole: 'MNQ', sens: 'long', qte: 1,
  ouverture: new Date(jour + 'T10:00:00').getTime(), fermeture: new Date(jour + 'T10:05:00').getTime() }, o);
const tr = [
  ta('z', 500, '2026-12-04', {}),
  ta('a', 100, '2026-12-07', { emotions: ['calme'], rManuel: 2 }),
  ta('b', -50, '2026-12-07', { emotions: ['fomo', 'impatient'], rManuel: -1, sens: 'short', ouverture: new Date('2026-12-07T11:20:00').getTime(), fermeture: new Date('2026-12-07T11:30:00').getTime() }),
  ta('c', -80, '2026-12-08', { emotions: ['fomo'] }),
  ta('d', 40, '2026-12-09', {})
];
const sem = tr.slice(1);
const rp = M.repartitions(sem);
verifier('par jour : cinq jours de bourse, lundi +50 $ sur 2 trades', rp.jours.length + ' ' + rp.jours[0].nom + ' ' + rp.jours[0].net + ' ' + rp.jours[0].nb, '5 Lun 50 2');
verifier('lundi : 1 gagnant sur 2', rp.jours[0].taux, 0.5);
verifier('un jour sans trade n a pas de taux', rp.jours[4].taux, null);
verifier('par heure d entree : 10 h (3 trades, +60 $) et 11 h (1 trade, -50 $)', rp.heures.map(h => h.heure + ':' + h.nb + ':' + h.net).join(' '), '10:3:60 11:1:-50');
verifier('long : 3 trades, +60 $ ; short : 1 trade, -50 $', rp.sens.long.nb + ' ' + rp.sens.long.net + ' ' + rp.sens.short.nb + ' ' + rp.sens.short.net, '3 60 1 -50');
verifier('reculs sous le sommet, trade apres trade', rp.reculs.map(x => x.recul).join(' '), '0 -50 -130 -90');

verifier('le lundi d un jeudi', M.lundiDe('2026-12-10'), '2026-12-07');
verifier('le lundi d un dimanche est celui d avant', M.lundiDe('2026-12-13'), '2026-12-07');
verifier('le lundi d un lundi est lui-meme', M.lundiDe('2026-12-07'), '2026-12-07');
const joursR = [
  { date: '2026-12-04', lecon: 'semaine d avant', discipline: 2 },
  { date: '2026-12-07', conditions: { tendance: 'haussiere' }, discipline: 8, erreurs: ['Entré trop tôt'], biaisSens: 'haussier', biaisJuste: 'juste' },
  { date: '2026-12-08', emoAvant: ['stress'], discipline: 4, erreurs: ['Entré trop tôt', 'Stop déplacé'], biaisSens: 'haussier', biaisJuste: 'faux', lecon: ' Attendre la clôture ' },
  { date: '2026-12-09', bilan: 'ok' }
];
const rv = M.revueSemaine(tr, joursR, '2026-12-07');
verifier('la semaine du 7 : 4 trades, +10 $, le trade du vendredi 4 n y est pas', rv.trades.length + ' ' + rv.stats.net, '4 10');
verifier('du lundi au vendredi : 5 lignes', rv.jours.length + ' ' + rv.vendredi, '5 2026-12-11');
verifier('lundi : +50 $, 2 trades, +1 R, discipline 8', rv.jours[0].net + ' ' + rv.jours[0].nb + ' ' + rv.jours[0].r + ' ' + rv.jours[0].discipline, '50 2 1 8');
verifier('3 jours ecrits, 3 jours trades', rv.nbJoursEcrits + ' ' + rv.nbJoursTrades, '3 3');
verifier('discipline moyenne de la semaine : 6 (la note du 4 ne compte pas)', rv.discipline, 6);
verifier('total en R de la semaine : +1 R sur 2 trades', rv.r.total + ' ' + rv.r.nb, '1 2');
verifier('l erreur la plus frequente d abord', rv.erreurs[0].nom + ' ' + rv.erreurs[0].nb + ' ' + rv.erreurs.length, 'Entré trop tôt 2 2');
verifier('l emotion qui coute le plus d abord : FOMO, 2 trades, -130 $', rv.emotions[0].cle + ' ' + rv.emotions[0].nb + ' ' + rv.emotions[0].net, 'fomo 2 -130');
verifier('biais : 1 juste, 1 faux', rv.biais.juste + ' ' + rv.biais.faux + ' ' + rv.biais.partiel, '1 1 0');
verifier('les lecons de la semaine seulement', rv.lecons.length + ' ' + rv.lecons[0].cle + ' ' + rv.lecons[0].texte, '1 2026-12-08 Attendre la clôture');
verifier('meilleur et pire trade', rv.meilleur.cle + ' ' + rv.pire.cle, 'a c');
verifier('un trade le samedi ajoute sa ligne', M.revueSemaine(tr.concat([ta('s', 5, '2026-12-12', {})]), joursR, '2026-12-07').jours.length, 6);
const rvVide = M.revueSemaine(tr, joursR, '2026-12-14');
verifier('semaine sans rien : 0 trade, 5 lignes vides, pas de note', rvVide.trades.length + ' ' + rvVide.jours.length + ' ' + rvVide.discipline + ' ' + rvVide.pire, '0 5 null null');
}

titre('30. Archives : aucun texte d une journee n est cache');
{
const vieux = { date: '2026-11-12', maj: 1, biaisSens: 'haussier', biaisJuste: 'juste', biais: ' Structure H4 haussière. ', nuit: 'Londres a balayé le creux d\'Asie.',
  liquidite: 'Haut de la veille.', niveaux: 'FVG 1h', annonces: 'CPI 8 h 30', invalidation: 'Clôture sous 21380', scenarioA: 'Long sur FVG', scenarioB: 'Je ne trade pas',
  taille: '2 MNQ', risqueTrade: '100 $', stopJour: '-400 $', heures: '9 h 30 à 11 h', bilan: 'Bien.', lecon: 'Attendre', discipline: 7,
  erreurs: ['Entré trop tôt'], etat: { sommeil: 4 }, champInconnu: 'une vieille note', vide: '   ' };
const tx = M.textesDuJour(vieux);
const chaines = Object.keys(vieux).filter(k => typeof vieux[k] === 'string' && vieux[k].trim() !== '' && ['date', 'biaisSens', 'biaisJuste'].indexOf(k) < 0);
verifier('chaque texte de la journee ressort, les 11 anciennes cases comprises', tx.length + ' ' + chaines.length, '15 15');
verifier('aucun texte manquant', chaines.filter(k => !tx.some(x => x.cle === k && x.texte === vieux[k].trim())).join(' '), '');
verifier('les anciennes cases gardent leur titre', tx.filter(x => x.cle === 'scenarioB')[0].titre + ' / ' + tx.filter(x => x.cle === 'stopJour')[0].titre, 'Scénario B : si je me trompe / J\'arrête la journée à');
verifier('un champ inconnu sort sous Autres notes, pas cache', tx.filter(x => x.phase === 'autre').map(x => x.cle + '=' + x.texte).join(' '), 'champInconnu=une vieille note');
verifier('rangement par moment de la journee', ['avant', 'pendant', 'apres'].map(p => tx.filter(x => x.phase === p).length).join(' '), '12 0 2');
verifier('une case vide ou faite d espaces ne sort pas', tx.some(x => x.cle === 'vide'), false);
verifier('journee absente : liste vide', M.textesDuJour(null).length, 0);
}

titre('31. Le risque du jour : plan, gestion, faits');
{
const h = (j, hh) => new Date('2026-12-' + j + 'T' + hh + ':00').getTime();
const t = (j, hh, net, qte) => ({ cle: j + hh, net: net, qte: qte, symbole: 'MNQ', sens: 'long', ouverture: h(j, hh) - 60000, fermeture: h(j, hh) });
const f = M.faitsRisque([t('07', '10:30', -80, 2), t('07', '09:45', 150, 1), t('07', '10:50', -120, 4), t('07', '11:10', 40, 2)]);
verifier('faits : 4 trades, 4 contrats au plus, pire perte -120, journee -10', [f.nb, f.contratsMax, f.pirePerte, f.net].join(' '), '4 4 -120 -10');
verifier('2 pertes d affilee (dans l ordre des heures)', f.pertesDaffilee, 2);
const f0 = M.faitsRisque([]);
verifier('aucun trade : tout a zero, pas de perte', [f0.nb, f0.contratsMax, f0.pirePerte, f0.net].join(' '), '0 0  0');
verifier('que des gagnants : pas de pire perte', M.faitsRisque([t('07', '10:00', 50, 1)]).pirePerte, null);
verifier('le plan de risque est une etape du matin', M.completionJournal({ taille: '2 MNQ' }, []).etapes.filter(e => e.cle === 'risque')[0].fait, true);
verifier('un plan vide ne compte pas', M.completionJournal({ taille: '  ' }, []).etapes.filter(e => e.cle === 'risque')[0].fait, false);
verifier('la gestion du risque : le choix suffit', M.completionJournal({ risqueTenu: 'faux' }, []).etapes.filter(e => e.cle === 'risqueGestion')[0].fait, true);
verifier('la gestion du risque : le texte suffit', M.completionJournal({ risqueTexte: 'stop deplace' }, []).etapes.filter(e => e.cle === 'risqueGestion')[0].fait, true);
verifier('une journee avec seulement le risque est journalisee', M.jourJournalise({ date: '2026-12-07', risqueTenu: 'juste' }) + ' ' + M.jourJournalise({ date: '2026-12-07', risqueTrade: '100 $' }), 'true true');
const trades = [t('07', '10:00', 200, 2), t('08', '10:00', -300, 4), t('08', '11:00', -100, 4), t('09', '10:00', 100, 2), t('10', '10:00', -50, 2)];
const jours = [{ date: '2026-12-07', risqueTenu: 'juste' }, { date: '2026-12-08', risqueTenu: 'faux' }, { date: '2026-12-09', risqueTenu: 'juste' },
  { date: '2026-12-10', risqueTenu: 'partiel' }, { date: '2026-12-11', bilan: 'x' }];
const an = M.analyseJournal(trades, jours).risque;
verifier('risque respecte : 2 jours, +150 par jour, 2 verts', [an[0].nbJours, an[0].moyenneJour, an[0].joursVerts].join(' '), '2 150 2');
verifier('risque pas respecte : 1 jour a -400', [an[2].nbJours, an[2].moyenneJour, an[2].joursVerts].join(' '), '1 -400 0');
verifier('en partie : 1 jour a -50', an[1].nbJours + ' ' + an[1].moyenneJour, '1 -50');
const rv = M.revueSemaine(trades, jours, '2026-12-07');
verifier('revue : risque respecte 2 fois, en partie 1, pas respecte 1', [rv.risque.juste, rv.risque.partiel, rv.risque.faux].join(' '), '2 1 1');
verifier('revue : le risque de chaque jour', rv.jours.map(l => l.risqueTenu || '-').join(' '), 'juste faux juste partiel -');
const tx = M.textesDuJour({ date: '2026-12-08', risqueTenu: 'faux', risqueTexte: ' Stop déplacé deux fois. ', tradesMax: '3' });
verifier('archives : la gestion du risque et les trades maximum sortent avec leur titre, le choix ne sort pas en texte',
  tx.map(x => x.phase + ':' + x.titre + '=' + x.texte).join(' | '), 'avant:Trades maximum=3 | apres:Comment j\'ai géré mon risque=Stop déplacé deux fois.');
}

console.log('\n' + '='.repeat(58));
console.log(reussites + ' verifications reussies, ' + echecs + ' echec(s).');
console.log('='.repeat(58));
process.exit(echecs ? 1 : 0);
