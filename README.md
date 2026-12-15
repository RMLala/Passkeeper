# Passkeep 2.1.0

Gestionnaire de mots de passe chiffré, disponible en HTML standalone et en application Android.

## Sécurité du coffre V2
- Secret maître robuste de 14 caractères minimum.
- Argon2id v1.3 (64 MiB, 3 passes, parallélisme 1).
- DEK aléatoire de 256 bits et chiffrement AES-256-GCM.
- Enveloppes maître et secours séparées; l'enveloppe maître et le sel KDF restent locaux.
- Clé de secours utilisable pour récupérer un coffre sur un nouvel appareil.
- Migration v1 avec sauvegarde chiffrée préalable; les données v1 ne sont pas supprimées automatiquement.
- Sauvegarde locale .passkeep chiffrée; restauration avec le secret maître associé au fichier.
- Biométrie Android via stockage sécurisé natif; elle reste liée à l'appareil.

## Fonctionnalités
- Gestion des accès, favoris, catégories personnalisées, recherche, filtres, générateur et statistiques.
- Import Excel/CSV/TSV avec validation et rapport.
- Export/import chiffré .passkeep.
- Sauvegarde Android via sélecteur système et partage vers Google Drive si son fournisseur est disponible; aucune intégration OAuth Google.
- Licence AppForge V3, contrôle des droits Cloud et mode local.

## AppForge Cloud V2
- Le client Passkeep utilise le snapshot strict schema 2, appId passkeep.
- Le snapshot envoyé contient uniquement le coffre chiffré AES-256-GCM et l'enveloppe de secours chiffrée. Il exclut le secret maître, le sel KDF local, l'enveloppe maître, la clé de secours en clair et la DEK.
- Les appareils d'un même coffre peuvent déchiffrer les snapshots avec la même DEK. La fusion trois voies compare la base, le coffre local et la copie distante, puis résout explicitement les conflits de champs.
- Un nouvel appareil peut restaurer le coffre avec la clé de secours et définir son secret maître local.
- Une copie distante v1 n'est jamais restaurée ou écrasée automatiquement par le client v2. Elle doit être supprimée explicitement après vérification.
- La synchronisation nécessite une licence/essai actif, des droits Cloud et un Worker déployé qui accepte le schéma v2. Le client s'aligne sur le contrat de snapshot V2 strict du Worker AppForge. La validation de bout en bout de la synchronisation sur deux appareils reste un essai distinct de la CI.

## Versionnage et Android
La version applicative est centralisée dans package.json; le script Android reprend automatiquement cette version comme versionName. Le versionCode est fourni par le numéro d'exécution GitHub Actions.
- CI : tests automatisés et génération HTML standalone.
- Android : Debug API23/API29 pour contrôle de compatibilité; Release signé API29 pour livraison.
- La signature APK est vérifiée avec apksigner dans la CI.

## Documentation
- Guide utilisateur
- Plan de migration
- Architecture de sécurité
- Standard AppForge V3 D1/R2
- Droits de licence AppForge
