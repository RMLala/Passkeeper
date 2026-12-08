# Passkeep v1.2.1 → v2 — plan de migration utilisateur

## Préconditions
1. Vérifier que le coffre v1.2.1 s'ouvre.
2. Créer une sauvegarde locale v1 chiffrée et vérifier son intégrité.
3. Vérifier l'espace disponible pour conserver temporairement les deux versions.

## Parcours
1. Demander l'ancien PIN uniquement pour déchiffrer localement le coffre v1.
2. Demander une phrase secrète maître (14 caractères minimum, phrase longue recommandée).
3. Générer un sel Argon2id et une DEK aléatoire de 256 bits.
4. Chiffrer les fiches avec la DEK.
5. Envelopper la DEK localement avec la clé Argon2id.
6. Générer une clé de secours aléatoire de 256 bits et créer une seconde enveloppe locale.
7. Afficher la clé de secours une seule fois, permettre sa sauvegarde et vérifier qu'elle a été conservée.
8. Tester localement le déverrouillage par phrase maître et clé de secours.
9. Produire un snapshot Cloud v2 contenant uniquement le coffre chiffré.
10. Envoyer v2 vers une ressource distincte et vérifier la restauration sur un environnement de test.
11. Marquer v2 actif seulement après validation. Conserver la sauvegarde v1 jusqu'à confirmation utilisateur.

## Règles
- Pas de migration automatique silencieuse.
- Pas de suppression v1 avant validation de restauration v2.
- Aucun PIN, phrase maître, sel KDF local, enveloppe maître, clé de secours en clair ou DEK ne doit être envoyé au Worker. Le snapshot peut contenir uniquement l'enveloppe de secours chiffrée par la clé aléatoire 256 bits, jamais la clé elle-même.
- En cas d'échec, revenir à v1 sans écraser les données d'origine.
- Un coffre v2 n'est pas lisible par v1.

## Tests requis
Coffre v1 vide/petit/volumineux ; PIN incorrect ; corruption ; espace insuffisant ; interruption à chaque étape ; mauvais secret maître/clé de secours ; coupure réseau ; snapshots v1/v2 coexistants ; restauration sur second appareil ; inspection réseau de l'absence de secrets et enveloppes locales.