# Journal de trading

Journal de trading complet, local et gratuit, qui remplace TradeZella.
Un seul fichier `index.html` : aucun compte, aucune connexion, aucun serveur,
aucune donnée qui sort du navigateur.

**→ [Ouvrir le journal](https://vaelordesign.github.io/journal-trading/)**

## Ce qu'il fait

- **Import** du CSV des ordres exécutés, **Tradovate** (`orders-filled`) ou **TradingView**
  (`History`), avec regroupement des ordres en trades
  (position suivie symbole par symbole, prix moyen pondéré, sorties partielles,
  retournements de position, multiplicateurs des contrats à terme).
- **Deux comptes séparés**, prop firm et live (Interactive Brokers exporté par TradingView) : un bouton
  en haut change tout, du calendrier aux statistiques. Le journal quotidien est commun, et le compte
  live n'est jamais publié dans le profil public.
- **Une app immersive**, noire et dorée : un fond vivant (ciel étoilé, ou une image au choix avec le
  bouton **Ambiance** : nuages, océan, montagne, ville, ou une photo à toi), des graphiques qui se dessinent.
- **Tableau de bord** : le résultat en très grand, six chiffres (réussite, facteur de profit, moyenne
  par trade, meilleure et pire journée, R du mois), la courbe de capital, le mois en cases, et une
  douzaine de graphiques : profit par jour, gagnants et perdants, par jour de la semaine, par heure
  d'entrée, long contre short, reculs du capital, répartition des R, discipline jour après jour, profil.
  La carte **Ma journée** permet d'écrire le journal du jour sans quitter le tableau de bord.
- **Calendrier** mensuel, vert ou rouge, avec les journées hors limites de risque.
- **Détail d'un trade** : captures d'écran collées au Ctrl+V, stop et cible prévus,
  R planifié et R obtenu, étiquettes ICT, note d'exécution, notes libres.
- **R écrit à la main** sur chaque trade (+3, -1, 0, 1,5), depuis le détail du trade ou le journal du
  jour, et additionné partout : total et R moyen, courbe en R, R par mois, R du jour au calendrier.
- **Tes journées** : le premier trade et ce qui suit (arrêt ou non, ce que rapporte
  la suite), les règles d'arrêt rejouées sur l'historique, le rang du trade dans la journée, le trade
  qui suit un gain ou une perte, le sommet de la journée contre la clôture.
- **Statistiques** : étiquette, heure, jour de semaine, long ou short, durée, taille,
  symbole, note d'exécution, qualité du setup.
- **Discipline** : chaque jour, une note de 1 à 10, l'état avant la séance (sommeil, énergie,
  calme), des règles du jour à cocher par oui ou non, les erreurs commises et une leçon qui
  devient l'objectif du lendemain. L'écran Discipline compare les jours disciplinés aux autres,
  chiffre chaque erreur et chaque règle, confronte la note aux faits tirés des trades
  (perte max, nombre de trades, stop dépassé, reprise précipitée après une perte, heures),
  et montre la courbe de capital sans les jours indisciplinés.
- **Qualité du setup** de D à A++ sur chaque trade, notée depuis le journal du jour, et ce qu'aurait donné le compte avec
  les seuls A++, A+ et A.
- **Grille IFVG** : la note du setup sur 100, cochée critère par critère sous chaque trade
  (6 portes, Judas dans un HTF gap, CISD, SMT, sponsorship, AMD, stop hunt). Elle remplit la
  qualité du setup, et son écran chiffre ce que rapporte chaque note et chaque critère.
- **Journal quotidien** en trois temps, un onglet chacun. **Avant la séance** : ce que tu as fait
  (habitudes à cocher, heures de sommeil), ton état, ce que tu ressens écrit avec tes mots, et ton biais :
  une direction et **une seule boîte de texte**. **Pendant** : les conditions de marché, et pour chaque trade
  pourquoi tu l'as pris, le MMXM, tes pensées, ce que tu ressentais. **Après** : résumé, justesse du biais,
  ce que tu ressens, discipline. Les émotions s'écrivent à la main : celles que l'app reconnaît dans ton
  texte s'allument toutes seules et nourrissent les chiffres.
  Un anneau de progression, une série de jours écrits et l'onglet **Mes données**, qui chiffre ce que
  rapporte chaque émotion, chaque étape du MMXM, chaque condition de marché et chaque habitude.
- **Revue de la semaine** : la fin de semaine, tes trades de la semaine avec ce que tu avais écrit,
  tes erreurs, tes émotions, tes leçons, puis trois améliorations pour la semaine suivante. Elles
  s'affichent toute la semaine en haut du tableau de bord et du journal, et la revue d'après demande si tu les as tenues.
- **Carnet libre** avec gabarits, **comparaison de périodes**,
  **journal de backtest** séparé des trades réels.
- **Synchronisation entre appareils** (ordinateur et téléphone) par Supabase, protégée par la clé
  de publication : on l'active sur l'ordinateur, on scanne un code QR avec le téléphone.
- **Export / import JSON** complet, captures comprises.

## Où sont les données

Dans IndexedDB, c'est-à-dire dans le navigateur, sur l'appareil. Chaque adresse a sa propre
base. Quand la synchronisation est active, chaque modification part aussi dans la base
Supabase (table `journal_sync`, voir `supabase/sync.sql`), accessible seulement avec la clé
de publication, et les autres appareils la récupèrent. Sans synchronisation, rien n'est envoyé
nulle part : pour passer d'un appareil à l'autre, exporter puis importer.

## Vérifier le calcul

```bash
node verifier-moteur.cjs
```

392 vérifications. Le script ne contient pas de copie de la logique : il découpe le bloc
compris entre `DEBUT MOTEUR` et `FIN MOTEUR` dans `index.html` et le rejoue, donc il teste
bien le code livré. Le même test est accessible dans la page, onglet Réglages.

Le mode d'emploi, avec les étapes pour sortir le CSV de Tradovate ou de TradingView, est dans
[MODE-EMPLOI.md](MODE-EMPLOI.md).
