# Lux Lectio — console d'administration

Copyright (c) 2026 Ahoufack Dylanne Baudouin. Tous droits réservés. Dépôt privé.

Console Next.js qui pilote l'API Lux Lectio (`lux-lectio-api`) : corriger les textes, résoudre les conflits AELF, vérifier le calendrier de chaque zone, suivre les saints à compléter.

## Écrans

| Écran | Ce qu'il fait |
| --- | --- |
| Tableau de bord | Textes chargés, corrections, conflits, saints sans biographie, état du service, dernières actions |
| Textes | Tous les textes par zone et par office ; édition champ par champ avec aperçu ; brouillon ou validation ; retour au texte AELF |
| Conflits AELF | Versions différentes d'un même texte : comparaison ligne par ligne, « garder la version A / B », « créer une variante » |
| Calendrier | Année liturgique de chaque zone ; pour un jour : célébration, mémoires possibles, clé de chaque texte, lien vers l'édition |
| Saints | Saints sans biographie, sans image ou sans fête ; fiche de chaque saint |
| Intentions | Intentions déposées dans l'appli : publier, refuser (avec motif), masquer, remettre à relire |
| Abonnés | Comptes, utilisateurs actifs, soutiens et paiements |
| Magistère | Documents des papes, des 21 conciles et de la Doctrine de la Foi : corriger titre, genre, date, texte ; retirer ; ajouter un document |
| Saints, Papes, Prières, Citations | Créer, modifier, supprimer, rétablir ; biographies écrites par vous |
| Annonces | Messages de l'accueil de l'appli, par période et par zone |
| Comptes | Comptes de l'appli : profil, rôle administrateur, suppression |
| Soutiens | Soutiens et paiements, saisie d'un soutien reçu hors application |
| Journal | Toutes les actions faites dans la console |
| Clés d'API | Clés des applications (créées, révoquées, suivi des appels) |
| Recherche | Dans toute la console |
| Réglages | Connexion à l'API, textes chargés |

Une correction **validée** est servie par l'API à la place du texte AELF ; un **brouillon** ne change rien. Chaque action est inscrite dans le journal de l'API (`corrections/journal.jsonl`).

## Administrateurs et droits

- **Administrateur suprême** (le propriétaire, ahdybau@gmail.com) : accès à tout. Lui seul crée les administrateurs, choisit leurs modules, les retire, leur donne un nouveau mot de passe. Son compte ne peut être ni supprimé ni rétrogradé : la base de données le refuse, quel que soit l'appelant.
- **Autres administrateurs** : ne voient dans le menu et n'ouvrent que les modules accordés (textes, conflits, calendrier, saints, papes, magistère, prières, citations, intentions, annonces, comptes, soutiens, journal, clés, réglages). Une page interdite renvoie vers « Accès refusé ». La base applique les mêmes droits (règles par module).
- **Mon compte** (tout administrateur) : nom, e-mail et mot de passe ; le mot de passe actuel est exigé.
- **Comptes** : création d'un compte utilisateur, nouveau mot de passe provisoire, suppression (un administrateur ne se supprime que depuis la page Administrateurs).

## Navigation et confort

- Barre latérale par modules : chaque module s'ouvre sur ses pages (filtres, ajout). Sur téléphone, elle devient un tiroir (bouton menu).
- En haut : recherche (raccourci **Ctrl K**), jour liturgique du jour, menu du compte (Mon compte, déconnexion).
- Confirmations dans une boîte dédiée ; résultats des actions affichés en bas à droite (les mots de passe provisoires restent affichés jusqu'à fermeture, avec un bouton pour copier).
- Exports CSV (ouvrables dans Excel) : journal et comptes.

## Bible, écrits, histoire des conciles

- **Bible** : chaque chapitre se corrige verset par verset (une ligne par verset, « numéro texte »). « Rétablir le texte AELF » annule la correction.
- **Écrits des saints et des papes** : dans Magistère, groupes « Écrits des saints » et « Écrits des papes » ; correction, ajout et retrait d'une œuvre.
- **Histoire des conciles** : en haut de la page de chaque concile ; votre texte remplace celui de Wikipédia, qui peut être rétabli.
- **Images** : bouton « Envoyer une image » dans les fiches des saints et des papes (Supabase Storage, JPEG, PNG ou WebP, 5 Mo au plus).

## Lancer (deux terminaux)

Terminal 1 — l'API, avec la clé d'administration :

```bash
cd /c/Users/ahdybau/lux-lectio-api
LUXLECTIO_ADMIN_KEY="une-longue-cle-secrete" npm run lancer
```

Terminal 2 — la console :

```bash
cd /c/Users/ahdybau/lux-lectio-admin
npm install
cp .env.example .env.local
# Ouvrir .env.local : mettre la même LUXLECTIO_ADMIN_KEY que pour l'API
npm run build
npm start
```

Ouvrir <http://localhost:3001/>.

## Base de données (Supabase)

Projet « Lux Lectio » (région Paris). Le schéma est dans `supabase/migrations` :

| Table | Rôle |
| --- | --- |
| `profils` | Profil de chaque compte (nom, dates de naissance, baptême, mariage, saint patron, zone, langue, préférences), créé à l'inscription |
| `administrateurs` | Comptes qui ont accès à la console |
| `intentions`, `prieres_intention` | Intentions de prière (relues avant publication) et « je prie pour » |
| `soutiens`, `paiements` | Soutiens (100 FCFA/mois, 1 000 FCFA/an, 1 € ou 1 $) et paiements reçus |
| `activite` | Un passage par jour et par compte, pour les statistiques |
| `journal_admin` | Actions faites dans la console |

Créer son compte administrateur : Supabase → Authentication → Users → Add user (e-mail, mot de passe, « Auto Confirm User »), puis l'inscrire dans `administrateurs` (SQL Editor) :

```sql
insert into public.administrateurs (user_id) select id from auth.users where email = 'ton-email@exemple.com';
```

## Sécurité

- La clé d'administration reste sur le serveur de la console ; le navigateur ne la voit jamais.
- Sans `LUXLECTIO_ADMIN_KEY`, l'API refuse toute route `/v1/admin`, même en local.
- Connexion par compte Supabase (e-mail et mot de passe). Seuls les comptes inscrits dans la table `administrateurs` entrent ; les autres sont déconnectés aussitôt.
- Base Supabase « Lux Lectio » : sécurité par ligne sur toutes les tables (voir `supabase/migrations`). Un utilisateur ne voit que ses données ; une intention n'est visible de tous qu'une fois publiée ; les soutiens et paiements ne s'écrivent qu'avec la clé de service du futur service de paiement.
- Pages exclues des moteurs de recherche, intégration dans une autre page interdite.
