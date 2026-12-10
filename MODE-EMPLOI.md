# Journal de trading — mode d'emploi

Deux façons de l'ouvrir, au choix :

- **En ligne** : <https://vaelordesign.github.io/journal-trading/> — pratique sur le téléphone,
  et tu peux l'ajouter à l'écran d'accueil.
- **En local** : double-clic sur **index.html**, ça s'ouvre dans Chrome.

Dans les deux cas : aucun compte, aucune connexion, aucun serveur qui garde quoi que ce soit.
Tes trades restent dans le navigateur de l'appareil : la page est servie par GitHub, les
données ne lui sont jamais envoyées.

**Une adresse = une base.** Sans synchronisation, le fichier local, la version en ligne et le
téléphone ne partagent rien. **Pour avoir ton journal sur ton téléphone, active la
synchronisation** (section 4 quater) : tout passe alors par ta base en ligne et chaque appareil
voit ce que font les autres.

---

## 1. Sortir le CSV de ton courtier

Aucun courtier ne donne d'API gratuite pour ses trades. Le fichier CSV est la seule voie,
et le journal lit **les deux formats que tu utilises** sans rien avoir à régler.

### Tradovate, c'est ce que tu utilises depuis le 23 septembre 2026

Dans la plateforme, exporte la grille des **ordres exécutés** (Orders, filtrée sur Filled) avec
l'icône de téléchargement de la grille. Tu connais le chemin mieux que moi, tu l'as fait huit
fois dans la journée du 24. Le fichier arrive dans **Téléchargements** et s'appelle
`tradovate-orders-filled-2026-09-24T17_45_01.900Z_db170.csv`.

Trois choses à savoir sur ces fichiers :

- **Ils sont cumulatifs.** Chaque export reprend toute la journée depuis le début. Mesuré :
  l'export de 17 h 23 contenait 28 ordres, celui de 17 h 45 en contenait 30, dont 28 déjà vus.
  Tu peux donc n'importer que le dernier de la journée, ou tous : les doublons sont écartés par
  identifiant d'ordre.
- **Prends toujours `orders-filled`**, pas `notifications-log`, ni `positions`, ni `account-info`.
- **Il n'y a pas de colonne commission.** Le journal met donc 0 $ de frais sur ces trades, et le
  profit affiché est **brut**. C'est la seule inexactitude connue du journal aujourd'hui. Dis-moi
  ce que Tradovate te prend par contrat aller-retour et je l'applique automatiquement à l'import.

Le journal reconnaît les symboles Tradovate au passage : `MNQZ6` devient MNQ, `MESZ6` devient MES,
avec le bon multiplicateur.

### TradingView, pour tes anciens fichiers

1. Ouvre ton graphique sur TradingView.
2. En bas de l'écran, ouvre le **panneau de trading** (celui avec Positions / Orders / Account).
   S'il est fermé, c'est l'onglet **Trading Panel** en bas à gauche.
3. Clique l'onglet **History** (aussi appelé **Order history** selon la version).
4. En haut à droite de ce tableau, il y a une **petite flèche de téléchargement**.
   Clique-la, puis **Export data**.
5. Le fichier arrive dans ton dossier **Téléchargements**, un `.csv`.

Ces fichiers-là, eux, portent la commission : c'est de là que viennent les 81 $ de frais que
le journal connaît. Les deux sources cohabitent sans problème dans le même journal.

### Interactive Brokers, ton compte live

Même chemin que ci-dessus : panneau de trading, ordres filtrés sur **Filled**, flèche de
téléchargement, **Export data**. Le fichier s'appelle `interactive-brokers-orders-filled-....csv`.
Le journal le reconnaît et range ses trades dans le **Compte live**.

Ce fichier ne contient pas les frais. Écris-les une seule fois dans **Réglages**, carte
**Compte live** : le montant par contrat et par côté, pris sur ton relevé.

## 1 bis. Prop firm et compte live

En haut de l'écran, deux boutons : **Prop firm** et **Compte live**. Le bouton choisi décide de ce
que montrent le tableau de bord, le calendrier, les trades et toutes les statistiques. L'argent des
deux comptes ne s'additionne jamais. Quand tu es sur le live, l'en-tête est souligné en jaune.

- Le **Journal quotidien** est commun aux deux : tes trades live y portent une pastille « live » et
  chaque compte a son propre résultat du jour.
- Le compte live a ses propres limites de risque, dans **Réglages**.
- Le compte live est en **dollars canadiens** : chaque trade est converti au taux de la Banque du
  Canada de son jour. Les prop firms restent en dollars US. Les frais s'écrivent en dollars US,
  comme sur ton relevé.
- Un trade rangé dans le mauvais compte se déplace depuis sa fenêtre, ligne **Compte**.
- Ton **profil public** ne contient que tes prop firms, jamais le compte live.

## 2. L'importer

1. Dans le journal, onglet **Import**.
2. Glisse le fichier CSV dans le cadre en pointillé (ou clique pour le choisir).
3. Un résumé s'affiche : combien de fills lus, combien de trades vont se former,
   combien de lignes sont ignorées. **Rien n'est enregistré avant que tu cliques
   « Valider l'import ».**
4. Tu peux réimporter le même fichier dix fois : les doublons sont écartés par
   identifiant d'ordre.

Ce que le journal fait avec le CSV : le fichier contient des **ordres** (des fills),
pas des trades. Le journal suit ta position symbole par symbole, calcule le prix moyen
d'entrée, et enregistre un trade chaque fois que ta quantité revient à zéro.
Une entrée en 3 fois et une sortie en 2 fois font **un seul** trade.

Les lignes **Cancelled** et **Rejected** sont ignorées, c'est normal.

Si une position reste ouverte à la fin du fichier, elle apparaît à part, en bas du
tableau de bord : elle n'entre pas dans les statistiques, le profit n'est pas réalisé.

## 3. Les multiplicateurs, à vérifier une fois

Le profit d'un future n'est pas (sortie − entrée) × quantité. Il faut le multiplicateur.
Il est déjà réglé pour MES (5 $ le point), MNQ (2 $), ES, NQ, MGC, MCL et quelques autres.
Onglet **Réglages** si tu trades autre chose : tu ajoutes ton symbole et son multiplicateur,
et **tous les trades sont recalculés immédiatement** (tes notes et captures sont conservées).

Tout symbole inconnu est traité à 1 $ le point, ce qui est juste pour les actions.

## 4. Ce que tu remplis à la main

Clic sur une ligne dans **Trades** pour ouvrir le détail. C'est là que le journal sert
vraiment à quelque chose :

- **Les photos du trade.** Trois façons, elles marchent toutes :
  - le bouton bleu **📷 Photos** en haut de la fenêtre, toujours visible. Sur le téléphone il
    propose l'appareil photo ou la galerie, sur l'ordinateur il ouvre l'explorateur de fichiers.
    Tu peux en sélectionner plusieurs d'un coup ;
  - **Ctrl+V** pour coller une capture d'écran directement depuis le presse-papiers ;
  - glisser l'image dans le cadre en bas de la fenêtre.

  Autant de photos que tu veux, avant et après. Clic sur une vignette pour la voir en grand,
  la petite croix l'efface. Les photos sont enregistrées tout de suite, sans attendre
  le bouton Enregistrer.

  Une photo prise au téléphone pèse plusieurs mégaoctets : elle est automatiquement
  redessinée à 2200 pixels de large, ce qui la rend dix fois plus légère sans qu'un
  graphique devienne illisible. Une capture d'écran normale n'est pas touchée du tout.
  Le poids total des photos, et celui que fera ta sauvegarde, sont affichés dans Réglages.

  Si une photo vient d'un iPhone en format **HEIC**, le navigateur ne sait pas l'afficher :
  le journal la refuse avec un message au lieu de la garder sans pouvoir la montrer.
  Dans les réglages de l'iPhone, Appareil photo → Formats → « Le plus compatible » règle ça
  une fois pour toutes.
- **Ton résultat en R, à la main** : +3 si ta cible d'un 1:3 est touchée, -1 si stop, 0 si BE,
  1,5 si tu sors avant. La virgule ou le point marchent, « 2R » aussi. Les boutons **-1** et **0**
  le remplissent d'un clic. Le plus rapide : dans le **Journal quotidien**, onglet
  Pendant, chaque trade a sa case R à côté de ses boutons D à A+, et elle s'enregistre toute seule.
  Le journal additionne ensuite tes R partout : carte **Tes résultats en R** du Tableau de bord
  (total, R moyen, gagnant moyen contre perdant moyen, courbe et total par mois), colonne R des
  Trades, R du jour dans le Calendrier et le Journal quotidien, colonne R moyen des
  Statistiques, et Comparaison. « 1:3 » est refusé : on écrit ce que le trade a donné.
  **Un trade marqué 0 R est un BE** : il ne compte ni comme gagnant ni comme perdant dans ton
  taux de réussite, même s'il a fini à +4 $ ou -6 $. Pour les autres trades, ce sont les dollars
  qui disent gagnant ou perdant. Dans Trades, le filtre « BE (0 R) » les montre tous.
  Le **total R du mois** est en haut du Tableau de bord (avec celui du mois d'avant), dans
  l'en-tête du Calendrier et dans « Mois en chiffres » (avec le R de chaque semaine), à côté du
  résultat du jour dans le Journal quotidien, et dans le calendrier de ton profil public.
- **Stop prévu** et **cible prévue** : c'est ce qui permet de calculer ton risque en dollars,
  ton R planifié et ton R obtenu. Si tu as écrit ton R à la main, c'est lui qui compte.
- **Étiquettes** : les étiquettes ICT sont préréglées, tu ajoutes les tiennes.
- **Note d'exécution de 1 à 5** : c'est une note sur *ta discipline*, pas sur le résultat
  en argent. Un trade gagnant peut mériter 1 étoile.
- **Supprimer un trade**, trois façons :
  - dans la fenêtre du trade, le bouton **🗑 Supprimer** en haut, à côté de 📷 Photos ;
  - dans **Trades**, le bouton **🗑 Supprimer des trades** : tu touches les lignes à enlever (elles
    se cochent au lieu de s'ouvrir), puis **Supprimer la sélection**, une seule confirmation ;
  - dans le **Journal quotidien**, onglet Pendant, la petite 🗑 au bout de chaque trade.
  Un trade venu d'un import disparaît des statistiques, du calendrier et du journal du jour, et ne
  revient pas si tu réimportes le même fichier ; ses ordres restent, donc les trades voisins ne
  bougent pas. Pour le remettre : **Réglages**, carte **Trades supprimés**, bouton **Remettre**.
  Un trade manuel, lui, est effacé pour de bon. Avec la synchronisation, la suppression vaut aussi
  sur ton téléphone.

**Trade incomplet.** Si tu exportes de Tradovate *avant* d'être sorti d'un trade, l'export n'a
que l'entrée. Avant, cette position restait « ouverte » et se mélangeait à tes trades des jours
suivants (le 19 octobre, 3 contrats du 16 ont faussé tous les trades du 18 et du 19). Maintenant,
une position sans aucun ordre pendant plus de 6 heures est **mise de côté** : une alerte jaune
en haut du tableau de bord la signale, elle ne compte nulle part, et tes trades suivants restent
justes. Exception : un Stop Loss ou un Take Profit qui ferme la position compte toujours comme sa
sortie, même après plus de 6 heures (trade tenu la nuit). Pour la compléter, exporte de nouveau cette journée dans Tradovate (Orders, Filled, à la
bonne date) et importe le fichier : elle redevient un trade normal. Le délai se change dans
**Réglages**, carte Compte et risque (0 = jamais, si tu gardes des positions d'un jour à l'autre).

## 4 bis. Les photos de la journée

Les photos qui ne sont pas liées à un trade précis vont dans l'onglet **Journal quotidien**,
carte **Photos de la journée**, sous la préparation du matin et le résumé de la journée. C'est l'endroit pour le graphique
du matin, tes niveaux tracés, une photo de ton plan sur papier.

Mêmes trois façons de les mettre : le bouton **📷 Ajouter des photos**, **Ctrl+V** n'importe où
sur la page (même pendant que tu écris ton résumé, le texte n'est pas touché), ou glisser
l'image dans le cadre.

Elles suivent la date affichée en haut de la page : change de jour, tu changes de pile de
photos. On les retrouve aussi en cliquant un jour dans le **Calendrier**, et la liste
« Journées déjà écrites » affiche 📷 avec leur nombre.

Les photos d'un trade précis restent dans le détail du trade. Les deux sont sauvegardées
ensemble dans le fichier JSON.

## 4 bis-bis. Deux adresses : ton profil et ton journal

Depuis le 23 septembre, l'adresse du site est coupée en deux :

| Adresse | Ce que c'est |
|---|---|
| <https://vaelordesign.github.io/journal-trading/> | **Ton profil public.** Tes résultats en lecture seule, à jour. C'est l'adresse que tu donnes aux autres. |
| <https://vaelordesign.github.io/journal-trading/#bord> | **Ton journal de travail.** L'application complète. C'est celle-là qu'il faut mettre en favori et sur l'écran d'accueil du téléphone. |

Le profil se règle dans **Réglages → Profil public** : le titre, la période publiée, et ce que
les gens ont le droit de voir (mêmes cases que le partage). Coche **« Publier tout seul après
chaque import »** et ton profil suivra tes trades sans que tu y penses. Sinon, bouton
**Publier maintenant**.

Tant que tu n'as rien publié, l'adresse de base ouvre ton journal comme avant.

La **clé de publication** est ce qui empêche quelqu'un d'autre d'écraser ton profil. Elle est
fabriquée toute seule la première fois, elle vit dans ton navigateur et dans ta sauvegarde JSON.
Elle ne part jamais en clair : le serveur n'en garde qu'une empreinte.

Où vivent ces données : sur ton projet Supabase `vaelor-sites`, table `journal_profils`, une
seule ligne. Seul ce que tu as coché y monte. **Tes photos, elles, ne quittent jamais ton
appareil.** Une tâche quotidienne dans le dépôt empêche le projet gratuit de s'endormir.

## 4 ter. Montrer tes résultats à quelqu'un

Si tu envoies simplement l'adresse du journal à quelqu'un, il verra un journal **vide** :
tes données sont dans ton navigateur, pas sur le serveur.

Pour lui montrer tes résultats, bouton **🔗 Partager** en haut à droite. Tu choisis la période
et ce que la personne a le droit de voir, puis tu copies le lien.

Ce que le lien contient par défaut : tes chiffres, ta courbe de capital, ton profit par jour,
tes étiquettes et la liste des trades. Ce qu'il **ne contient pas** sauf si tu coches la case :
ce que tu as écrit dans chaque trade, et ton journal quotidien. Tes photos ne partent jamais.

Tu peux aussi cocher **« Cacher les montants en dollars »** : tout est alors converti en
pourcentage de ton compte, et la taille de ton compte n'est pas dans le lien.

Comment ça marche, et ses deux limites :

- Le lien **transporte lui-même** les données, compressées, dans la partie après le `#`.
  Cette partie n'est jamais envoyée au serveur, rien n'est publié sur GitHub, et la personne
  qui ouvre le lien ne touche ni ne voit son propre journal.
- **Qui a le lien a les données.** Il n'y a pas de mot de passe. Envoie-le à qui tu veux,
  mais traite-le comme une capture d'écran de ton compte.
- C'est une **photo figée**. Le rapport ne bougera plus, même quand tu traderas demain.
  Pour montrer la suite, tu regénères un lien.

## 4 quater. Ton journal sur ton téléphone (synchronisation)

1. **Sur l'ordinateur**, dans ton journal en ligne (adresse qui finit par **#bord**) : onglet
   **Réglages**, carte **Ton journal sur ton téléphone**, bouton **Activer la synchronisation sur
   cet appareil**. Tout part dans ta base en ligne : fills, trades et leurs annotations (R, setup,
   notes, étiquettes), journal quotidien et discipline, carnet, playbooks, réglages et photos.
2. Un **code QR** s'affiche. Sur le téléphone, ouvre l'appareil photo, vise le code, touche le
   lien. Confirme : ton journal arrive (quelques secondes, un peu plus avec beaucoup de photos).
   Pas de code sous la main ? **Copier le lien** et envoie-le-toi.
3. Sur le téléphone, ajoute la page à l'écran d'accueil : iPhone, bouton Partager puis « Sur
   l'écran d'accueil » ; Android, menu ⋮ puis « Ajouter à l'écran d'accueil ».

Ensuite, rien à faire : ce que tu modifies d'un côté apparaît de l'autre en quelques secondes.
La synchro se fait à l'ouverture, quand tu reviens sur l'onglet, toutes les 90 secondes et juste
après chaque modification. La pastille ☁ en haut à droite dit où elle en est : **à jour**,
**en attente** (pas de réseau, ça part dès qu'il revient) ou **erreur**. Un clic dessus ouvre la carte.

À savoir :
- **Le code et le lien contiennent ta clé** de publication : ils ouvrent ton journal à
  n'importe qui. Ne les envoie qu'à toi-même.
- Si les deux appareils modifient **la même chose** sans s'être synchronisés, la modification la
  plus récente gagne.
- **Tout effacer** dans Réglages efface aussi en ligne et sur tes autres appareils.
- Si tu changes ta clé de publication, il faut relier tes appareils de nouveau.
- La base gratuite fait 500 Mo, partagée avec les sites clients. La carte affiche la place prise
  par ton journal ; les photos sont déjà allégées avant l'envoi.
- La synchro ne remplace pas la sauvegarde JSON : garde l'habitude d'exporter de temps en temps.
- Côté serveur : table `journal_sync`, fonctions et protections dans `supabase/sync.sql`.

## 5. La sauvegarde — à lire

Les données vivent dans le navigateur (IndexedDB), pas dans un fichier que tu peux copier.
Concrètement :

- **Exporte régulièrement** avec le bouton **Exporter** en haut à droite. Ça télécharge un
  seul fichier JSON qui contient tout, captures d'écran comprises. C'est ta seule sauvegarde.
  Mets-la ailleurs que sur ce disque.
- Si tu vides les **cookies et données de site** de Chrome, le journal est effacé.
- N'utilise pas la **navigation privée** : rien ne s'enregistre.
- Dans Chrome, les données sont attachées aux fichiers locaux en général : tu peux déplacer
  ou renommer `index.html`, tu retrouves ton journal.
- **Testé dans Chrome et dans Edge**, les deux fonctionnent en double-clic. Je n'ai pas pu
  tester Firefox (pas installé sur cette machine) et certains navigateurs refusent
  IndexedDB aux fichiers locaux : reste sur Chrome. Si un jour l'app affiche
  « IndexedDB est inaccessible », c'est ça, et il faut alors passer par un serveur local.

Le bouton **Importer** relit un fichier JSON exporté. Il **remplace** tout ce qui est
dans le journal, après confirmation.

## 6. Les autres écrans

- **Tableau de bord** : ton résultat en très grand, six chiffres dessous (réussite, facteur de
  profit, moyenne par trade, meilleure et pire journée, R du mois), la courbe de capital, le mois en
  cases (clic sur un jour pour l'ouvrir), puis les graphiques : profit par jour, gagnants et perdants,
  par jour de la semaine, par heure d'entrée, long contre short, reculs du capital, répartition de tes R,
  ta discipline jour après jour et ton profil sur cinq axes. Plus bas : **Ton mois en R**, les chiffres
  clés, tes résultats en R et les alertes de risque.
  La carte **Ma journée** sert à écrire sans quitter le tableau de bord : Avant (ton biais et ce que
  tu ressens), Pendant (ce que le marché fait, tes pensées), Après (résumé, ce que tu ressens, la leçon).
  C'est le même journal que l'écran Journal quotidien : ce que tu écris ici se retrouve là-bas.
  Le bouton **Ambiance**, en haut, change le fond de toute l'app : ciel étoilé, nuages, océan, montagne,
  ville, ou une photo à toi. Le choix reste sur l'appareil.
  **Ton mois en R** : le total de tes R du mois en cours, ce que ça représente en % de ton compte
  (avec ton risque par trade de Réglages), semaine par semaine, et le mois d'avant pour comparer.
  Elle remplace la note sur 100, retirée le 22 octobre 2026 : elle notait chaque trade un par un
  et ne disait rien d'un mois à +6 R.
  La plage de dates s'applique partout et vaut **tout l'historique** par défaut.
- **Calendrier** : une case par jour, verte ou rouge. **Jaune** pour une journée BE (entre
  -10 $ et +10 $, le seuil BE de Tes journées, ou 0 R au total, ou que des trades à 0 R) et, en
  jaune plus pâle, pour un jour de semaine sans trade depuis ton premier trade (« pas de trade »).
  Les fins de semaine et les jours à venir restent neutres. La légende est sous le calendrier, et
  « Mois en chiffres » compte les journées vertes, rouges et BE. Le liseré rouge et le ⚠ veulent dire
  qu'une de tes limites de risque a été dépassée ce jour-là. Clic sur un jour pour le détail.
- **Statistiques** : par étiquette, par heure d'entrée, par jour de la semaine, par symbole,
  par note d'exécution, par qualité du setup, la répartition des profits, et en bas long contre
  short, par durée du trade, par taille de position. C'est là que tu vois ce que « Plan violé »
  te coûte.
- **Tes journées** (juste à côté de Statistiques dans le menu) : comment se déroule une journée.
  Ton **premier trade** (gagnant, BE ou perdant) et ce que tu fais ensuite : combien de fois tu
  t'arrêtes là, ce que la suite te rapporte ou te coûte. Tes **règles d'arrêt rejouées** sur ton
  historique (1, 2 ou 3 trades max, arrêt au premier gain, à la première perte, à ta perte
  max...) avec la meilleure en évidence. Ton 1er, 2e, 3e trade de la journée. Ce que tu fais
  **après un gain, après une perte**, et à quelle vitesse tu reprends. Le nombre de trades par
  jour. Et ton **sommet de la journée** contre ta clôture : ce que tu rends en continuant.
  Un trade compte comme BE s'il finit entre -10 $ et +10 $ ; le seuil se change en haut de
  l'écran et reste enregistré.
- **Playbooks** et **Respect des règles** ne sont plus dans le menu (retirés le 10 décembre 2026, tu
  ne t'en servais pas). Rien n'est effacé : si tu avais des stratégies, elles sont toujours dans tes
  données et dans tes exports.
- **Revue de la semaine** : à faire la fin de semaine (un rappel s'affiche en haut du tableau de
  bord à partir du vendredi 16 h). L'écran montre la semaine choisie : résultat, R, réussite,
  discipline moyenne, jours écrits ; chaque jour (clic pour rouvrir son journal) ; **tous tes trades de
  la semaine** avec le pourquoi, les pensées et les émotions que tu avais écrits (clic pour ouvrir le
  trade et ses photos) ; tes erreurs cochées, les émotions qui t'ont coûté le plus, la justesse de ton
  biais, et tes leçons de chaque soir. En bas tu écris ce qui a bien marché, ce qui t'a coûté, et
  **trois améliorations pour la semaine prochaine**. Elles s'affichent toute la semaine suivante en haut
  du tableau de bord et du journal, et la revue d'après te demande pour chacune : tenu, en partie, pas
  tenu. Tout s'enregistre tout seul et se range aussi dans le Carnet, dossier Revues de semaine.
- **Mon risque** : avant la séance, la carte « Mon risque du jour » prend tes contrats, ton risque par
  trade, le niveau où tu arrêtes la journée et ton nombre de trades maximum. Après la séance, la carte
  « Ma gestion du risque » remet ton plan du matin à côté de ce que tes trades disent (nombre de trades,
  contrats au plus, plus grosse perte, pertes d'affilée, résultat du jour), te demande si tu as respecté
  ton risque (Oui / En partie / Non) et te laisse écrire comment tu l'as géré. Les mêmes cases sont dans
  « Ma journée » sur le tableau de bord. L'onglet Mes données compare ensuite tes journées selon que tu
  as respecté ton risque ou non, et la revue de la semaine en fait le compte.
- **Archives** : tout ce que tu as écrit, jour par jour, du plus récent au plus ancien, en lecture
  seule. Chaque journée montre ses choix cochés, tous ses textes (les anciennes cases comprises, avec
  leur titre) et ce que tu as écrit sur chaque trade. Un champ de recherche retrouve un mot dans tout
  l'historique, et **Télécharger en fichier texte** en fait une copie lisible sans l'app. Rien ne peut
  y être modifié ni effacé. Attention : le site en ligne et le fichier index.html ouvert en double-clic
  ont chacun leurs propres données (sauf si la synchronisation est active).
- **Journal quotidien** : la journée se remplit en trois temps, un onglet chacun. Le bandeau du
  haut montre la part de la journée déjà remplie (l'anneau), ta **série** de jours de bourse écrits
  d'affilée, le résultat du jour et tes 10 derniers jours. Le bouton **Prochaine étape** t'amène
  droit sur ce qu'il reste à remplir. Rien n'est obligatoire : une case vide ne compte nulle part.
  - **Avant la séance** : ce que tu as fait avant (habitudes à cocher d'un tap, heures de sommeil),
    ton état de 1 à 5 (sommeil, énergie, calme), ce que tu ressens **écrit avec tes mots**, puis ton
    biais du jour : Haussier, Baissier ou Neutre, et **une seule boîte** pour tout écrire (pourquoi ce
    biais, la liquidité visée, tes niveaux, ce qui l'annule, ton plan). Le **MMXM** anticipé reste en
    dessous, facultatif.
  - **Pendant** : les **conditions de marché** (direction, type de journée, volatilité, annonces,
    lisibilité du prix), puis une carte par trade : qualité du setup, R, grille IFVG, **MMXM** et
    étape d'entrée, **pourquoi j'ai pris ce trade**, **mes pensées pendant le trade**, **ce que je
    ressentais**. Dessous, tes pensées pendant la séance (utile les jours sans trade) et tes photos.
    Les mêmes champs sont dans le détail de chaque trade.
  - **Après la séance** : ton biais du matin était juste, juste en partie ou faux, le résumé de ta
    séance, ce que tu ressens maintenant, puis la carte **Ma discipline du jour** (voir plus bas).
  - **Mes données** : ce que rapporte chaque émotion, chaque modèle et chaque étape du MMXM, chaque
    condition de marché et chaque habitude d'avant-séance (journées avec contre journées sans).
    Il faut au moins 3 trades sur une ligne pour qu'un constat s'affiche, et une vingtaine de
    trades annotés pour que les chiffres commencent à vouloir dire quelque chose.
  **Les émotions s'écrivent à la main.** Tu écris « stressé par l'examen mais confiant » et les
  émotions reconnues (stress, confiance) s'allument toutes seules sous la boîte ; « pas stressé » ne
  compte pas. Tu peux toujours en toucher une pour l'ajouter ou l'enlever. Ce sont elles qui
  nourrissent l'onglet Mes données.
  Tes anciennes journées ne perdent rien : les anciennes cases du matin (nuit, liquidité, niveaux,
  annonces, scénarios, plan de risque) ne sont jamais réécrites. Elles s'affichent telles quelles sous
  la boîte « Mon biais » du jour concerné (« Mes anciennes notes de ce jour ») et dans l'écran
  **Archives**. L'ancien bilan du soir est dans le résumé. L'écran **Tes journées** compte combien de
  fois ton biais est juste et ce que tu gagnes les jours où il est faux.
  Tout s'y enregistre tout seul, le texte aussi : changer de date ne perd plus rien.
- **Discipline** : l'analyse de tes notes de discipline (voir la section 6 bis).
- **Carnet** : les notes qui ne sont pas rattachées à un trade (revue de semaine,
  préparation du lendemain, autopsie d'une erreur), avec des gabarits en un clic.
  Ctrl+V colle aussi les images.
- **Comparaison** : deux périodes côte à côte, pour savoir si tu progresses.
- **Backtest** : bouton **+ Trade manuel** dans Trades, type « Backtest ». Ces trades sont
  **exclus** des statistiques réelles, sauf si tu coches « Inclure le backtest » en haut.
  Fais le rejeu de barres dans TradingView (Bar Replay, gratuit) et note les résultats ici.

## 6 bis. La discipline

**Chaque matin**, avant d'ouvrir un trade, dans le Journal quotidien, onglet Avant la séance :
1. Note ton état de 1 à 5 : sommeil, énergie, calme.
2. Si tu as écrit une leçon la veille, elle s'affiche comme **objectif du jour**.
3. Écris ton biais (les consignes grises te guident : biais, liquidité visée, niveaux,
   killzone, perte max, scénarios).

**Chaque soir** :
1. Réponds Oui ou Non à chacune de tes **règles du jour**. À moitié respectée = Non.
2. Coche les **erreurs** commises, ou « Aucune erreur aujourd'hui ».
3. Dis si tu as tenu l'objectif du jour.
4. Donne-toi ta **note de discipline de 1 à 10**. Sous la note, l'app te montre ce que
   disent les chiffres (perte max, nombre de trades, stop dépassé, reprise en moins de
   5 minutes après une perte avec la même taille, trades hors de tes heures). Si tu te mets
   8 ou plus alors qu'un de ces points est rouge, elle te le signale : une note honnête
   vaut plus qu'une belle note.
5. Écris **la leçon du jour** : une seule chose que tu changes demain.

L'écran **Discipline** compare ensuite les jours notés 8 à 10 (élevée), 5 à 7 (moyenne) et
1 à 4 (basse) : profit moyen par jour, journées vertes, trades par jour, perte moyenne, pire
journée. Il chiffre aussi ce que te coûte chaque erreur, ce que te rapporte chaque règle,
l'effet de ton sommeil et de ton calme, et ta « fuite de discipline » : la courbe de capital
avec et sans tes jours indisciplinés. En bas, les journées tradées que tu n'as pas encore
notées : un clic pour les noter.

Les listes de règles et d'erreurs se modifient dans **Réglages**, carte Discipline. Tes heures
de trading (par exemple `08:30-11:00, 13:30-16:00`) se règlent dans la carte Compte et risque.

**Qualité du setup** : dans la carte Discipline du jour, chaque trade de la journée a ses
boutons D, C, B, A, A+, A++ (ils sont aussi dans le détail du trade). Note selon ce que tu voyais
*avant* d'entrer. Statistiques et Discipline te montrent alors ce qu'aurait donné ton compte
avec tes seuls A++, A+ et A.

## 6 ter. La grille IFVG

Sous chaque trade de la carte Discipline du jour, le bouton **Grille IFVG** ouvre ta grille
(elle est aussi dans le détail du trade). Tu coches ce que tu voyais avant d'entrer et la note
monte sur 100 :

- les **6 portes**, obligatoires, 8 points chacune : biais HTF, PO3, DOL, LRL en target,
  stop derrière un protected low (HRL), IFVG valide ;
- le **Judas swing** : dans un HTF gap, 16 points ; hors d'un HTF gap, pas de trade ;
- les **confirmations**, 8 points chacune : CISD, SMT, IFVG sponsorisé, AMD ; le stop hunt vaut 4.

A++ de 96 à 100, A+ de 85 à 95, A de 70 à 84, B de 60 à 69, C de 48 à 59. S'il manque une seule
porte, ou si le Judas est hors d'un HTF gap, c'est **pas de trade** quel que soit le score. La note
remplit la qualité du setup toute seule (pas de trade = D) ; tu peux encore la changer à la main.

L'écran **Grille IFVG** montre ce que rapporte chaque note et chaque critère, avec ou sans,
en R et en dollars, sur la plage choisie en haut. Il contient aussi le schéma du scénario A++
et la définition de chaque critère.

## 7. Vérifier que le calcul est juste

Le calcul est couvert par 414 vérifications automatiques. Si tu as Node installé, dans ce
dossier :

```bash
node verifier-moteur.cjs
```

Le script ne contient pas sa propre copie de la logique : il découpe le moteur de calcul
directement dans `index.html` et le rejoue. Si le test passe, c'est bien le code de
l'application qui passe. Il affiche aussi le détail du calcul trade par trade.

Sans Node : onglet **Réglages**, en bas, bouton **Lancer le test**. Même chose dans la page.

## 8. Ce que ce journal ne fait pas

Volontairement, parce que c'est payant ou impossible :

- Pas de moteur de backtest avec données historiques intégrées. Les barres historiques
  coûtent cher. TradingView fait déjà le rejeu de barres, gratuitement.
- Pas de rejeu tick par tick avec carnet d'ordres niveau 2. Ces données sont payantes.
- Pas de synchronisation automatique avec un courtier. Chaque courtier demande un contrat.
- Pas de mode mentor à plusieurs utilisateurs.
