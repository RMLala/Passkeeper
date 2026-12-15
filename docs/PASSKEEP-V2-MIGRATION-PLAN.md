# Passkeep v2 — plan de migration et restauration Cloud

## Préconditions
1. Vérifier que le coffre v1 s'ouvre.
2. Télécharger une sauvegarde locale v1 chiffrée et vérifier sa présence.
3. Vérifier l'espace disponible pour conserver temporairement les deux versions.
4. Vérifier que le client et le Worker utilisent le schéma Passkeep Cloud v2.

## Migration locale v1 → v2
1. Déverrouiller l'ancien coffre avec l'ancien PIN ou mot de passe.
2. Demander un secret maître d'au moins 14 caractères.
3. Générer un sel Argon2id et une DEK aléatoire de 256 bits.
4. Chiffrer les fiches avec la DEK.
5. Envelopper la DEK localement avec la clé Argon2id.
6. Générer une clé de secours aléatoire de 256 bits et créer une enveloppe de secours AES-GCM distincte.
7. Afficher la clé de secours une seule fois et permettre son enregistrement.
8. Vérifier localement le déverrouillage par secret maître et par clé de secours.
9. Produire un snapshot Cloud v2 strict.
10. Ne marquer le coffre v2 actif qu'après validation des écritures atomiques; conserver les données v1 et la sauvegarde jusqu'à confirmation.

## Format Cloud v2
Le snapshot transmis au Worker contient exactement :
- schema: 2
- appId: passkeep
- crypto: cipher AES-256-GCM, version 2
- vault: version 2, cipher AES-256-GCM, IV et ciphertext
- recoveryEnvelope: version 2, cipher AES-256-GCM, purpose recovery, IV et ciphertext

Il exclut le sel KDF local, l'enveloppe maître, le secret maître, la clé de secours en clair, la DEK et les métadonnées locales de déverrouillage. Le Worker doit refuser les champs supplémentaires ou un format non conforme. Seule l'enveloppe de secours chiffrée est envoyée; la clé de secours en clair reste sur l'appareil.

## Synchronisation et fusion multi-appareils
- Les appareils d'un même coffre doivent utiliser la même DEK; un nouvel appareil récupère cette DEK à l'aide de la clé de secours.
- La synchronisation normale déchiffre le snapshot distant avec la DEK active locale. La clé de secours n'est pas demandée pour chaque synchronisation.
- En cas de conflit, comparer le snapshot de base mémorisé, les fiches locales et les fiches distantes.
- Fusionner automatiquement les modifications indépendantes; demander un choix explicite pour les modifications concurrentes d'un même champ et les cas suppression contre modification.
- Enregistrer une sauvegarde chiffrée locale avant une fusion ou un remplacement.
- Si le snapshot distant appartient à un coffre distinct, la restauration requiert sa clé de secours et un secret maître local.

## Compatibilité v1/v2
- Un snapshot v1 ne doit jamais être restauré dans un coffre v2.
- Une copie v1 détectée est laissée intacte; l'application n'envoie pas automatiquement le coffre v2 pour l'écraser.
- Après vérification de la migration locale, l'utilisateur peut supprimer explicitement l'ancienne copie v1 depuis les commandes Cloud.
- En cas d'échec ou d'annulation, ne pas écraser les données d'origine.

## Tests requis
- Création, déverrouillage, verrouillage, récupération et rotation des clés.
- Snapshot v2 conforme et refus des champs interdits.
- Déchiffrement distant avec la même DEK; refus d'une DEK différente sans clé de secours.
- Restauration sur appareil vierge avec clé de secours et nouveau secret maître.
- Fusion trois voies : modifications indépendantes, conflit de champ, ajout concurrent, suppression/modification et annulation.
- Coupure réseau, licence révoquée/expirée, droits Cloud désactivés, conflit de révision, sauvegarde distante absente et quota dépassé.
- Essais réels sur deux appareils avant de déclarer la synchronisation de production validée.
