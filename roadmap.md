# Feuille de route BOUFF

## Finition progressive des écrans client — 27 décembre
- [x] Accueil : recherche, rubriques et cartes soignées ; photo conservée
- [x] Fiche produit : photo cadrée, prix mis en valeur, formules encadrées et sauces confortables
- [x] Panier : cartes d’articles, sous-total séparé et bouton de commande lisible
- [ ] Vérifier cette vague sur téléphone — nouvelle compilation et téléphone nécessaires

## Suivi automatique et profil — 27 décembre
- [x] Commandes appli/site : prête 25 min après l'acceptation, en route 5 min après, terminée 30 min plus tard ; test SQL réussi sans toucher aux vraies commandes
- [x] Suivi : boutons « J'ai reçu ma commande » et « Je n'ai pas reçu ma commande » (une seule fois) ; 8 tests réussis
- [x] Caisse : « i » clignotant pour les commandes signalées non reçues, détail au clic et « C'est vu » ; essai dans le navigateur réussi
- [x] Profil refait : carte avec initiales, raccourcis, lignes et titres plus soignés
- [ ] Essai sur téléphone du suivi et du profil — nouvelle compilation de l'appli nécessaire
- [ ] « i » de la Caisse sur le site en ligne — déploiement Vercel nécessaire
- [x] Suite des écrans : première passe sur l’accueil, la fiche produit et le panier
- [x] Écrans du Profil : Mon compte, Sécurité, Langue, Notifications, Favoris et Portefeuille au même style ; bouton retour commun
- [ ] Essai de tous les nouveaux écrans sur téléphone — attend une nouvelle compilation de l’appli

## Modernisation des écrans et avis Google — 27 décembre
- [x] Repères communs (arrondis, boutons de 52 px) appliqués au bouton principal partagé (fiche produit, connexion), au panier, à la commande et aux cartes produit
- [x] Écran de notation refait en français : commentaire facultatif, remerciement, bouton « Donner mon avis sur Google » proposé à tous, étoiles orange ; 2 tests du lien réussis
- [x] Lien de la fiche Google BOUFF enregistré ; transfert automatique de la note impossible (Google exige un avis déposé par le client)
- [x] Mêmes arrondis sur les boutons, champs et cartes de tous les écrans (accueil, menu, panier, commande, historique, profil, portefeuille, codes promo) ; boutons principaux à 52 px
- [x] Page de suivi refaite : phrase d'état + heure, avancement, consigne, étapes avec heure réelle, lieu de remise, bouton « Appeler BOUFF », relecture toutes les 30 s ; carte et chat livreur retirés ; 24 tests réussis
- [x] Première passe de finition de l’accueil, de la fiche produit et du panier
- [ ] Essai sur téléphone de chaque vague — nouvelle compilation nécessaire

## Navigation et commandes — 27 décembre
- [x] Barre flottante translucide, Découverte renommé Menu, thèmes et zones tactiles conservés
- [x] Terminer automatiquement sur place/à emporter deux heures après prête, sans attester la remise ni le paiement ; sorties de stock conservées
- [x] 16 tests client et tests SQL du délai, idempotence, montants et stock ; recommandation progressive Apple/Google
- [ ] Essai natif de la barre — nouvelle compilation et téléphone nécessaires

## E-mail de clôture — 27 décembre
- [x] Préparer l’envoi au propriétaire après validation, avec détail des tickets et total enregistré, session du caissier vérifiée et protection contre les doublons
- [x] Vérifier dix tests, la lecture sécurisée en base et un envoi réel : clôture du 26/12 (10 200 F), événement « sent » confirmé ; accès HTTP sans session refusé
- [ ] Activer sur le site Caisse Vercel : déploiement du site et clé LOVABLE_API_KEY dans les secrets Vercel nécessaires (pas dans la publication statique Lovable)

## Jus, bissap et eau — 26 décembre
- [x] Confirmer le départ : 10 bidons d’ananas, 6 de bissap, 12 eaux ; bidons de 1,5 L et 4 verres par bidon
- [x] Enregistrer une correction traçable du départ, sans achat ni dépense, et rattraper les ventes acceptées depuis le début
- [x] Vérifier les portions, les restes, l’absence de double déduction et l’exclusion des tickets annulés (tests SQL réussis)

## Accueil appli client — 24 décembre
- [x] Logo à gauche, quartier à droite et en-tête compact au défilement
- [x] Recherche immédiate avec tolérance aux fautes, reliée aux fiches produits
- [x] Dix tests réussis (recherche, menu, panier invité) ; compilation de syntaxe des fichiers modifiés réussie
- [ ] Compilation Expo et essai du quartier, des fiches et du défilement sur téléphone — environnement natif et téléphone nécessaires

## Menu — 24 décembre
- [x] Ajouter Panini au jambon 2 000 F avec badge Offre limitée (appli ; test de transmission réussi)
- [x] Corriger les pizzas normales à 5 000 F et retirer Mini des noms
- [x] Remplacer les visuels génériques par des photos de canettes Coca-Cola, Fanta, Sprite (trois fiches vérifiées dans le navigateur)
- [x] Vérifier les articles enregistrés et la transmission du badge (5 tests réussis, prix et sauces vérifiés)

## Vérification caisse et cuisine — 14 décembre 2026
- [x] Rejouer le parcours réel avec des accès temporaires : combo Classique + Coca-Cola 3 800 F, reçu 5 000 F, monnaie 1 200 F ; montant insuffisant bloqué
- [x] Confirmer l'arrivée automatique en cuisine, table et options, acceptation, préparation puis remise en caisse ; statut livré vérifié en base
- [x] Confirmer la session cuisine après rechargement et réouverture, l'accès anonyme protégé et la déconnexion ; affichage téléphone sans débordement
- [x] Tests automatisés : 50 réussis ; aucune erreur navigateur pendant le parcours
- [x] Retirer la vente technique et les accès temporaires sans toucher aux ventes réelles
- [ ] Vérifier sur la tablette de salle et l'imprimante ; confirmer le déploiement Vercel utilisé ce soir — accès matériel et hébergement externe nécessaires

## Demande actuelle — Caisse et cuisine web
- [x] Séparer strictement les formules des rubriques de caisse
- [x] Ajouter /cuisine avec les comptes cuisine existants, commandes actives et préparation
- [x] Tester les rubriques, accès protégés et transitions cuisine : 11 tests ; vente réelle de test 3 800 F → acceptée → prête → remise en caisse ; essai retiré
- [x] Vérifier la page sur tablette et téléphone ; préciser la mise en ligne nécessaire
- [ ] Mettre /cuisine en ligne sur le site Next Vercel — déploiement Vercel externe nécessaire, publication Lovable actuelle statique uniquement

## Demande actuelle — Cohérence du menu v30
- [x] Vérifier rubriques, plats, formules, boissons et archives en base : 27 produits actifs, aucun doublon ni mélange de restaurants ; combos +1 300 F et boissons vérifiés
- [x] Corriger la visibilité des archives et des anciennes formules dans les catalogues client et caisse
- [x] Tester les règles (10 tests), vérifier le catalogue mobile isolément et le panier réel : Classique + Coca 3 800 F, livraison 500 F ; aucune commande envoyée
- [x] Mini pizzas conservées commandables et payables à la demande de la direction
- [ ] Fournir ou autoriser les photos des 12 produits sans image — contenu de la direction attendu

## Demande actuelle — Google Play client et cuisine
- [x] Préparer des versions AAB dédiées à Google Play ; APK de staging conservés ; 8 tests réussis
- [x] Lancer les compilations Expo client (version 145) et cuisine (version 88)
- [ ] Récupérer et vérifier les deux AAB — compilations Expo en cours
- [ ] Compléter les fiches Google Play et les déclarations — aucun accès Play Console connecté ; compte personnel avec Production accessible selon l'utilisateur
- [ ] Essayer les deux versions, puis demander leur publication — envoi Play Console et validation Google requis

## Demande actuelle — Reçus caisse
- [x] Reçu de caisse (pas une facture normalisée) : imprimer après la vente, impression automatique au choix, réimpression depuis « Commandes du jour »
- [x] Téléphone du restaurant renseigné pour le reçu
- [ ] Acheter l'imprimante thermique 80 mm (USB/Bluetooth, compatible Android) et l'essayer sur la tablette — en attente de l'achat
- [x] Caisse : modifier une commande tant que la cuisine ne l'a pas acceptée (différence à encaisser/rendre)
- [x] Caisse : ajouter une nouvelle commande payée pour une table ; numéro de table facultatif (visible en cuisine)
- [x] Reçu groupé (une table ou plusieurs commandes) ; reçus imprimables par la gérante pour toute commande
- [x] Montant reçu et monnaie rendue gardés et réimprimés
- [ ] Mise en ligne du site (bouff-apps) et de l'admin (bouff-admin) sur Vercel pour avoir ces boutons
- [ ] Essai réel avec l'imprimante thermique

## Demande actuelle — Stock & dépenses (refonte du 24/12)
- [x] Audit : système jamais utilisé (0 saisie), liste de produits dépassée, 8 onglets et 6 étapes par jour, dépenses sans date ni vue semaine/mois
- [x] Refonte : Résumé (jour/semaine/mois), Dépense et Achat datés, Stock (+ perte), Inventaire à la demande, Historique par période ; hygiène et produits d'entretien retirés
- [x] Liste de produits alignée sur le menu actuel (53 produits actifs) ; 13 tests des règles
- [ ] Essai de l'écran avec le compte de la gérante — administration non lançable ici, à faire après mise en ligne
- [ ] Mise en ligne de l'administration sur Vercel
- [ ] Direction : premier inventaire complet, prix d'achat et minimums
- [ ] Plus tard : recettes (stock automatique), marges, saisie par la cuisine

## Demande actuelle — FeexPay
- [x] Enregistrer de manière sécurisée la clé privée FeexPay et l’identifiant de la boutique
- [x] Brancher Mobile Money MTN/Moov/Celtiis et carte, Bénin uniquement, aux commandes client web et mobile
- [x] Vérifier confirmations, erreurs, doublons, expiration et paiements tardifs ; conserver les règles caisse (essais à blanc en base OK)
- [ ] Ajouter les 3 réglages paiement sur Vercel (bouff-apps) et l’adresse webhook dans FeexPay — en attente de l’utilisateur
- [ ] Paiement réel de 500 F (MoMo) puis carte, après mise en ligne — en attente de l’utilisateur
- [ ] Recompiler l’appli client pour le paiement en ligne

## Demande actuelle — coursiers externes et connexions
- [x] Activer le relais livraison automatique (prête +5 min, clôture +30 min), isoler les courses des livreurs internes et identifier les clôtures estimées
- [x] Auditer et corriger les actions finales cuisine sans nouveau bouton (3 tests réussis)
- [ ] Captures restantes : app client native (nécessite téléphone/simulateur), livreur (démarrage web indisponible) ; captures site, cuisine et administration obtenues
- [ ] Parcours livraison réel : aucune commande externe existante ; session de votre compte indisponible pour le test connecté
- [ ] Attendre le résultat Expo client et cuisine puis vérifier sur téléphone

## Fait
- [x] Audit du code (voir `AUDIT-BOUFF.md`)
- [x] Réintégration des images et icônes exclues du dépôt (le projet compile à nouveau après un `git clone`)
- [x] Aperçu du site client fonctionnel

## Étape 1 — Socle technique
- [x] Base de données BOUFF créée sur Lovable Cloud, structurée multi-restaurants (restaurants, zones, catégories, articles, formules, options, profils, rôles, livreurs, commandes)
- [x] Règles d'accès par rôle vérifiées côté base, fonctions de rôles hors de portée du navigateur
- [x] Carte BOUFF enregistrée (prix FCFA, formules Seul / + Frites / Combo, boissons, sauces)
- [x] Temps réel activé sur les commandes et la disponibilité des articles
- [ ] Prix Pop's Chicken, prix du Repas du Monde, frais réels par zone (en attente)
- [ ] Numéro WhatsApp Business + accès à la Cloud API Meta
- [ ] Créer les comptes Google Maps BOUFF (cartes)
- [x] Retirer les adresses de serveurs Enatega écrites en dur (app livreur)


## Étape 2 — Brancher les applications existantes sur la base BOUFF
Aucune nouvelle application ne sera créée. On réutilise les applications déjà présentes dans le dépôt (site web client, app mobile client, app cuisine, app livreur, back-office) et on remplace leur serveur Enatega par notre base BOUFF.
- [x] Couche d'accès commune (connexion à la base + appels de commande) partagée par les applications
- [x] Site web client : carte, formules, panier, emporter/livraison, validation, suivi
- [x] Compte client testé (inscription, connexion, mes commandes)
- [x] Habillage BOUFF : logo, pied de page, site en français par défaut, prix affichés « 1 500 FCFA »
- [x] Paiement Mobile Money pawaPay préparé (à activer avec les clés)
- [x] Notifications WhatsApp (wapiway) et e-mail (Resend) préparées (à activer avec les clés)
- [ ] Photos des plats et logo définitif
- [ ] Mise en ligne du site client sur un hébergement Node
- [x] App mobile client branchée (carte, panier, commande, suivi, chat, adresses) — à tester sur téléphone, branding à faire
- [x] App cuisine branchée : connexion e-mail, commandes en direct, accepter (temps de préparation), prête, remise (emporter), refus, fermeture d'urgence, français par défaut
- [x] App cuisine : onglet « Carte » pour les ruptures (plats et formules), règles testées
- [x] App livreur : disponibilité, courses libres, prise en charge, en route, remise (course test complète OK) — à tester sur téléphone
- [x] Back-office : restaurants, carte, comptes de l'équipe, livreurs, commissions, statistiques branchés — à tester en ligne
- [x] Retirer les adresses de serveurs Enatega écrites en dur (livreur, cuisine, client)

- [x] Caisse comptoir sur le site (/caisse) : code par caissière, sur place / à emporter, espèces ou MoMo, envoi en cuisine ; caissières gérées dans l'admin
- [ ] Acheter la tablette du comptoir et créer les codes des caissières

## Déjà disponible côté base (rien à refaire)
- [x] Prise de commande avec total, frais de zone et commission recalculés côté base
- [x] Suivi de commande sans compte (numéro + téléphone)
- [x] Statuts cuisine et livreur, prise de course sans doublon, ruptures de stock
- [x] Statistiques (ventes, commandes, panier moyen, commissions, meilleurs articles)
- [x] Comptes de l'équipe (cuisine, livreurs) créés par l'admin

## À faire plus tard
- [ ] Notifications WhatsApp (Cloud API Meta) au restaurant et au client
- [ ] Notifications SMS
- [ ] Notifications e-mail
- [ ] (Pour l'instant : messages toast dans l'application)

## Ancienne vitrine Enatega (référence)
- [x] Ambiance sombre + orange néon, nom et slogan dans le titre du site
- [ ] Logo BOUFF (couronne dans le « O »), textes d'accueil et typographie au pinceau
- [ ] Identité (reste) : slogan « Bonne bouffe. Bon prix. Bon mood. », ambiance sombre + orange néon
- [x] Menu réel : smash burgers, shawarma/kebab, Pop's Chicken, loaded fries, boissons
- [x] Prix en FCFA, options sur place / à emporter / livraison
- [x] Panier et passage de commande

## Nettoyage Enatega
- [x] Sessions protégées : cookies sécurisés (site), coffre chiffré du téléphone (apps client, cuisine, livreur)
- [x] Contrôle des rôles validé côté serveur
- [ ] Suppression des fichiers générés commités, des traces de débogage, alignement des versions

## Fonctions à compléter (28/09)
- [x] Pourboire livreur
- [x] Commande programmée
- [x] Avis et notes
- [x] Admin : pages Paramètres et Langue
- [x] Admin : bouton Créditer un client (portefeuille, livraisons, points)
- [x] Admin : vrais compteurs annulées / en retard / notes
- [ ] URGENT avant prod : numéro WhatsApp BOUFF

## Corrections du 14/10
- [x] Terminer les trois anciennes commandes caisse signalées ; ajouter la remise au client pour les commandes payées et prêtes
- [x] Caisse : ventes rattachées uniquement au numéro saisi
- [x] Livreur : plus de déconnexion si le téléphone est lent
- [x] App client : recherche d'adresse OpenStreetMap (sans Google)
- [ ] Tester ces corrections sur vrai téléphone (nouvelle compilation nécessaire)

## Clôture et tickets — 17 décembre 2026
- [x] Détail paginé : tickets, heure, table, produits, options, montant, statut et motif de refus.
- [x] Report entre clôtures, sélection commune et confirmation des ventes vérifiées ; tests temporaires annulés.
- [x] Récapitulatif enregistré imprimable ; essai navigateur sur téléphone, tablette et ordinateur.
- [x] Trois tickets Cuisine + Client + Caisse vérifiés sur reçu enregistré, à la suite sans saut forcé.
- [ ] Vérifier sur l’imprimante physique et déployer le site sur Vercel — matériel et hébergement externes.

## Finition des écrans de l’appli — 27 décembre 2026 (suite)
- [x] Formulaires (nom, téléphone, mot de passe), codes promo, parrainage, détail d’une ancienne commande, validation de commande : mêmes champs, cartes, pastilles et boutons.
- [ ] Essai sur téléphone après la nouvelle compilation.
