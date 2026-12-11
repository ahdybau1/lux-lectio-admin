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
| Intentions, Abonnés | À brancher sur la base de données (Supabase) |
| Réglages | Connexion à l'API, textes chargés |

Une correction **validée** est servie par l'API à la place du texte AELF ; un **brouillon** ne change rien. Chaque action est inscrite dans le journal de l'API (`corrections/journal.jsonl`).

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
# Ouvrir .env.local : mettre la même LUXLECTIO_ADMIN_KEY, et choisir ADMIN_PASSWORD
npm run build
npm start
```

Ouvrir <http://localhost:3001/>.

## Sécurité

- La clé d'administration reste sur le serveur de la console ; le navigateur ne la voit jamais.
- Sans `LUXLECTIO_ADMIN_KEY`, l'API refuse toute route `/v1/admin`, même en local.
- Connexion par mot de passe (`ADMIN_PASSWORD`) en attendant les comptes Supabase avec rôle administrateur.
- Pages exclues des moteurs de recherche, intégration dans une autre page interdite.
