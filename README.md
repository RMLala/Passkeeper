# Passkeep 2.0.0

Gestionnaire de mots de passe local chiffré, livré en HTML standalone et APK Android.

## Sécurité v2
- Secret maître d'au moins 14 caractères; le PIN court n'est plus utilisé comme secret racine pour les nouveaux coffres.
- Argon2id v1.3 (64 MiB, 3 passes, parallélisme 1) pour dériver la clé de protection.
- DEK aléatoire AES-256-GCM, enveloppes maître et secours séparées.
- Récupération par clé de secours, rotation du secret maître et rotation de la clé de secours.
- Migration v1 avec téléchargement préalable d'une sauvegarde chiffrée; les données v1 ne sont pas supprimées automatiquement.
- Export local chiffré .passkeep; import/restore sur un nouvel appareil avec la clé de secours.
- Android biométrique avec clé de secours stockée dans le stockage sécurisé natif.

## Fonctions conservées
- Gestion des fiches, favoris, catégories, recherche, filtres, générateur, statistiques détaillées.
- Import Excel/CSV/TSV avec validation, rapport et déduplication.
- Sauvegarde Android via sélecteur système Download/Backup, copie presse-papiers temporisée.
- Licence AppForge V3, mode lecture seule à expiration, thèmes et guide utilisateur.

## Limitation Cloud v2 à lever avant synchronisation
Le Worker central doit être mis à jour et déployé pour accepter le schéma v2. La branche de l'application prépare le snapshot v2, mais la synchronisation Cloud v2 reste volontairement désactivée tant que cette étape serveur n'est pas validée. Ne pas utiliser le snapshot v1 avec un coffre v2.

## Documentation
- [Standard commun AppForge V3 D1 R2](docs/APPFORGE-V3-D1-R2-COMMON-STANDARD.md)
- [Annexe droits de licence](docs/APPFORGE-V3-R2-COMMON-LICENSE-RULES.md)
- [Guide utilisateur](GUIDE_UTILISATEUR.md)

## CI / Android
La validation GitHub Actions doit réussir pour les tests, HTML standalone, APK Debug et APK Release signés API23/API29 avant toute distribution.