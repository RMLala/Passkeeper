# Passkeep v2.1.0 — notes de version

## Synchronisation AppForge Cloud V2
- Raccordement du client Cloud au snapshot chiffré strict schema 2, appId passkeep.
- Déchiffrement des snapshots distants avec la DEK active sur les appareils déjà associés au même coffre.
- Fusion trois voies (base, local, Cloud) des modifications indépendantes; choix explicite pour les conflits de champ et les cas suppression/modification.
- Restauration d'un coffre Cloud distinct avec la clé de secours et un secret maître local.
- Propagation contrôlée de la rotation de la clé de secours entre appareils; invalidation de l'ancienne biométrie locale si la clé partagée change.
- Sauvegarde chiffrée préalable avant restauration distante ou fusion.
- Les snapshots Cloud v1 ne sont ni restaurés ni écrasés automatiquement par un coffre v2.

## Versionnage et Android
- Version applicative centralisée dans package.json : 2.1.0.
- Version Android versionName dérivée automatiquement de package.json.
- versionCode piloté par le numéro d'exécution GitHub Actions.
- CI configurée pour produire HTML standalone, tests, Android Debug API23/API29 et Release signé API29.

## Sécurité conservée
- Argon2id v1.3, 64 MiB, 3 passes, parallélisme 1.
- DEK aléatoire 256 bits et AES-256-GCM.
- Secret maître, sel KDF et enveloppe maître conservés localement.
- L'enveloppe de secours est chiffrée avant son envoi; la clé de secours en clair ne quitte pas l'appareil.

## Vérifications restantes
- CI complète sur le commit final.
- Test de synchronisation réelle sur deux appareils avec une même licence et un même coffre.
- Vérification du Worker Cloud déployé, des droits de licence et du contrôle de révision en production.
- Essais physiques biométrie Android et restauration via le fournisseur Google Drive.
