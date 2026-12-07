# Passkeep v2 — Architecture de sécurité (fondation)

Statut : fondation isolée. Cette spécification ne signifie pas que l'interface v1.2.1 utilise déjà le moteur v2.

## Modèle de menace
Actifs : coffre, mots de passe, futurs TOTP, DEK, clé de secours et jetons Cloud.
Adversaires : voleur d'appareil verrouillé, attaquant obtenant un snapshot Cloud, XSS, compte Cloud compromis, appareil rooté et utilisateur partageant un export.
Objectifs : confidentialité au repos et dans le Cloud, intégrité AES-GCM, récupération contrôlée et absence de secret maître ou d'enveloppe locale côté serveur.
Limites : un appareil compromis alors que le coffre est déverrouillé peut lire les secrets en mémoire ; le navigateur ne garantit pas l'effacement mémoire.

## Hiérarchie de clés v2
- DEK : 32 octets aléatoires CSPRNG ; chiffre le coffre avec AES-256-GCM.
- Clé d'enveloppe maître : Argon2id à partir d'une phrase secrète et d'un sel local ; enveloppe la DEK localement uniquement.
- Clé de secours : 32 octets aléatoires ; enveloppe la même DEK séparément, conservée hors ligne. Ni la clé ni son enveloppe ne sont envoyées au Worker.
- Clé de déverrouillage appareil : clé non exportable Android Keystore, protégée par biométrie/PIN système ; elle protège une enveloppe propre à l'installation.

Le PIN applicatif ne doit jamais être le secret principal ni déverrouiller un coffre sur un nouvel appareil.

## Argon2id
Politique initiale : Argon2id v19, mémoire 65 536 KiB, 3 itérations, parallélisme 1, sortie 32 octets, sel aléatoire d'au moins 16 octets. Les paramètres sont stockés avec le profil local du coffre et calibrés sur les appareils Android modestes.

Le module v2 définit l'interface du fournisseur Argon2id, mais refuse de dériver une clé si le fournisseur WASM n'est pas configuré. Aucun fallback PBKDF2 silencieux n'est autorisé. La bibliothèque et sa version doivent être vérifiées, verrouillées dans le lockfile et testées avant activation de la migration.

## Snapshot Cloud v2
Le snapshot contient uniquement le schéma, l'identifiant de l'application, l'algorithme/version, l'IV et le ciphertext. Il exclut le sel KDF local, la phrase secrète, le PIN, l'enveloppe maître, la clé de secours, son enveloppe et la DEK. Les métadonnées d'installation, révision, taille et dates sont séparées et minimisées côté Worker.

Un snapshot chiffré sous une DEK aléatoire ne permet pas de tester hors ligne des mots de passe maîtres si aucune enveloppe dépendante de ce mot de passe n'est publiée.

## Export
Le format .passkeep doit utiliser un mot de passe d'export distinct, Argon2id et AES-256-GCM. Les exports CSV/XLSX en clair sont désactivés par défaut ou soumis à réauthentification et avertissement explicite.

## Migration
La migration v1→v2 doit ouvrir l'ancien coffre avec PBKDF2, générer DEK et clé de secours, rechiffrer les fiches, créer les enveloppes locales, vérifier le déchiffrement par phrase maître et clé de secours, produire le snapshot v2, vérifier sa restauration, puis seulement marquer v2 actif. Conserver un backup v1 chiffré jusqu'à validation explicite. Ne jamais écraser la seule copie v1.

## État d'implémentation
- Fondations AES-GCM, DEK aléatoire, enveloppes séparées, format Cloud v2 et tests : présents dans cette branche.
- Fournisseur Argon2id WASM concret, migration v1→v2, intégration UI, Android Keystore, CSP et Worker : non intégrés à ce stade.
- Le SDK de production continue d'utiliser le snapshot v1 jusqu'à la migration complète.