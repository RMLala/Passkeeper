# Passkeep v2 — Architecture de sécurité (fondation)

Statut : moteur cryptographique V2 et raccordement à l'interface/au client Cloud présents sur la branche v2.1.0. Les tests réels multi-appareils et la validation du déploiement de production restent distincts.

## Audit du coffre v1.2.1 — constat critique confirmé dans le code
- Dans Passkeep.html, `derive(p,s)` dérive la clé AES-GCM avec PBKDF2-HMAC-SHA-256 et 600 000 itérations. `validPin(p)` accepte exactement 4 chiffres pour les nouveaux coffres. L'espace de recherche du secret est donc limité à 10 000 combinaisons.
- `encryptedSnapshot()` renvoie `salt`, `store`, `recovery`, `wrap` et `authScheme`; `cloudLocalSnapshot()` transmet cet objet au SDK sous `schema:1`.
- `backupPayload()` exporte les mêmes enveloppes locales dans le fichier de sauvegarde .gdm.
- Le Worker central `cloudSnapshot()` contrôle la licence, la taille, la révision et le quota, mais accepte un objet JSON générique et le sérialise dans D1 sans validation du schéma Passkeep.
- Conséquence : une personne qui obtient le snapshot Cloud ou le fichier .gdm peut tester hors ligne les PIN candidats contre l'authentification AES-GCM. Les 600 000 itérations ralentissent chaque essai mais ne compensent pas l'entropie de 4 chiffres. La présence de `wrap`, chiffré avec la clé dérivée du PIN, fournit également une enveloppe de validation.
- Cette vulnérabilité existe déjà dans les sauvegardes v1 et les snapshots Cloud v1. Le correctif d'interface (temporisation) ne la supprime pas. La seule correction durable est la migration vers une DEK aléatoire dont aucune enveloppe dépendante du secret maître n'est publiée dans le Cloud.

## Modèle de menace
Actifs : coffre, mots de passe, futurs TOTP, DEK, clé de secours et jetons Cloud.
Adversaires : voleur d'appareil verrouillé, attaquant obtenant un snapshot Cloud, XSS, compte Cloud compromis, appareil rooté et utilisateur partageant un export.
Objectifs : confidentialité au repos et dans le Cloud, intégrité AES-GCM, récupération contrôlée et absence de secret maître ou d'enveloppe locale côté serveur.
Limites : un appareil compromis alors que le coffre est déverrouillé peut lire les secrets en mémoire ; le navigateur ne garantit pas l'effacement mémoire.

## Hiérarchie de clés v2
- DEK : 32 octets aléatoires CSPRNG ; chiffre le coffre avec AES-256-GCM.
- Clé d'enveloppe maître : Argon2id à partir d'une phrase secrète et d'un sel local ; enveloppe la DEK localement uniquement.
- Clé de secours : 32 octets aléatoires ; enveloppe la même DEK séparément. La clé reste hors ligne; seule l'enveloppe de secours chiffrée AES-GCM est transmise au Worker.
- Déverrouillage biométrique Android : la clé de secours est conservée via le stockage sécurisé natif et utilisée après authentification biométrique ou système. Le niveau de protection matériel dépend de l'implémentation Android et de l'appareil.

Le PIN applicatif ne doit jamais être le secret principal ni déverrouiller un coffre sur un nouvel appareil.

## Argon2id
Politique initiale : Argon2id v19, mémoire 65 536 KiB, 3 itérations, parallélisme 1, sortie 32 octets, sel aléatoire d'au moins 16 octets. Les paramètres sont stockés avec le profil local du coffre et calibrés sur les appareils Android modestes.

Le module v2 définit l'interface du fournisseur Argon2id, mais refuse de dériver une clé si le fournisseur WASM n'est pas configuré. Aucun fallback PBKDF2 silencieux n'est autorisé. La bibliothèque et sa version doivent être vérifiées, verrouillées dans le lockfile et testées avant activation de la migration.

## Snapshot Cloud v2
Le snapshot contient le schéma, l'identifiant de l'application, l'algorithme/version, l'IV, le ciphertext du coffre et une enveloppe de secours chiffrée AES-GCM. Cette enveloppe contient la DEK protégée par une clé de secours aléatoire de 256 bits qui n'est jamais transmise au Worker; l'enveloppe chiffrée, elle, est transmise au Worker. Le snapshot exclut le sel KDF local, la phrase secrète, le PIN, l'enveloppe maître, la clé de secours en clair et la DEK. Cette enveloppe de secours permet à un utilisateur qui possède sa clé de secours de restaurer le coffre depuis un nouvel appareil sans donner au serveur de moyen de tester des mots de passe maîtres hors ligne. Les métadonnées d'installation, révision, taille et dates sont séparées et minimisées côté Worker.

Un snapshot chiffré sous une DEK aléatoire, accompagné seulement d'une enveloppe chiffrée sous une clé de secours aléatoire de 256 bits, ne permet pas de tester hors ligne des mots de passe maîtres. L'enveloppe maître dépendante du mot de passe et le sel KDF restent strictement locaux.

## Export
Le format .passkeep contient l'état local v2 chiffré, l'enveloppe maître locale et l'enveloppe de secours chiffrée. La restauration locale utilise le secret maître associé à ce fichier; la restauration Cloud sur un nouvel appareil utilise la clé de secours puis un nouveau secret maître local. Les exports CSV/XLSX en clair restent désactivés dans l'interface.

## Migration
La migration v1→v2 doit ouvrir l'ancien coffre avec PBKDF2, générer DEK et clé de secours, rechiffrer les fiches, créer les enveloppes locales, vérifier le déchiffrement par phrase maître et clé de secours, produire le snapshot v2, vérifier sa restauration, puis seulement marquer v2 actif. Conserver un backup v1 chiffré jusqu'à validation explicite. Ne jamais écraser la seule copie v1.

## Contrôles additionnels appliqués sur la branche de travail
- Le délai de déverrouillage augmente exponentiellement après des échecs (1 s, 2 s, 4 s… plafonné à 5 min) et est réinitialisé après succès.
- Cette temporisation est stockée dans localStorage : elle ralentit les tentatives via l'interface, mais un attaquant contrôlant les fichiers du navigateur peut la supprimer. Elle ne protège PAS le PIN v1 contre une attaque hors ligne.
- L'export Excel/CSV en clair est suspendu dans l'interface. Les sauvegardes .gdm historiques restent associées au schéma v1; le format .passkeep actuel contient l'état chiffré v2 et se restaure avec le secret maître associé.
- Le délai d'effacement du presse-papiers est réglable (0, 15, 30, 60 ou 120 secondes). Android compare le contenu actuel au texte copié avant de l'effacer. Dans le navigateur, l'effacement ne se fait que si readText() est autorisé et que le contenu correspond encore ; sinon l'utilisateur reçoit une consigne manuelle.
- Les secrets déjà copiés peuvent rester visibles dans l'historique du clavier Android ou dans des services de presse-papiers tiers. Le comportement dépend aussi de la version d'Android.

## État d'implémentation
- Fondations AES-GCM, DEK aléatoire, enveloppes séparées, format Cloud v2 et tests : présents dans cette branche.
- Temporisation d'interface, suspension de l'export en clair et effacement conditionnel du presse-papiers : ajoutés à la branche, validation CI en cours après ces changements.
- Fournisseur Argon2id WASM : libsodium-wrappers-sumo 0.8.4 est épinglé dans package.json et package-lock. Le module appelle l'API documentée `crypto_pwhash` avec Argon2id v1.3, 64 MiB, 3 passes, 1 lane, sortie 32 octets. Les paramètres sont bornés (64–256 MiB, 3–10 passes, parallélisme 1) pour empêcher les valeurs locales hostiles de provoquer une allocation mémoire illimitée. Tests déterministes et flux d'enveloppe maître exécutés dans la CI.
- Le choix libsodium est fondé sur son API Argon2id v1.3 documentée. Le wrapper `-sumo` expose un ensemble plus large de fonctions que le wrapper standard; Passkeep n'utilise que `crypto_pwhash`. Cela ne remplace pas un audit indépendant de la version WASM épinglée ni un test de performance sur les téléphones Android modestes.
- CSP hash-based générée au build pour les scripts inline des versions HTML autonome et APK. `script-src` n'autorise pas `unsafe-inline`; les styles inline restent permis à cause de la structure HTML actuelle. La directive `frame-ancestors` ne peut pas être imposée par une balise meta CSP : elle devra être configurée comme en-tête HTTP sur toute version hébergée. Le fichier local standalone ne peut pas définir cet en-tête.
- Le chargement Excel est différé dans l'APK et la bibliothèque est intégrée/vendored dans le HTML standalone; le chargement CDN runtime a été supprimé.
- Migration locale v1→v2, intégration du moteur v2 à l'interface, export .passkeep, sauvegarde Android et raccordement du client Cloud au snapshot v2 : intégrés sur la branche v2.1.0.
- Le client V2 déchiffre les snapshots distants avec la DEK locale, effectue une fusion trois voies et permet une restauration sur nouvel appareil avec la clé de secours.
- Le Worker du dépôt AppForge contient la validation stricte du snapshot v2; son déploiement de production doit être vérifié séparément. Les essais réels sur deux appareils, biométrie physique et cycle Drive restent à effectuer.
- Le coffre v1.2.1 reste vulnérable à l'attaque hors ligne sur le secret PIN de faible entropie ; la temporisation ne corrige pas ce défaut cryptographique.