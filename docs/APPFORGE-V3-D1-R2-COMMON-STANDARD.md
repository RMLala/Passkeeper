# AppForge — Standard commun officiel V3 D1 R2

Version 1.0.0 — Référence commune aux apps AppForge. Architecture Cloud optionnelle: Worker V3, D1 et R2 selon besoins et droits du produit.

## Priorités
Fonctionnement, fiabilité/intégrité des données, UX simple et responsive, sécurité, performance, maintenabilité, design. Conserver la dernière version validée et les fonctions approuvées. Distinguer tests vérifiés, non vérifiés et bloqués.

## Application / UX
- Architecture structurée: config, état, données, règles métier, services, UI, événements, stockage, import/export, Cloud, tests et init.
- HTML standalone quand adapté; frameworks/PWA/native seulement si requis. PWA non imposée.
- Toutes les fonctions visibles doivent agir; validations, états loading/success/error, confirmations et messages utiles.
- Responsive PC/tablette/mobile; fonctions essentielles sans hover; navigation/CTA/focus/retour Android vérifiés.
- Écrans compacts, lisibles, sans chevauchement ni bouton décoratif; icônes avec label accessible/tooltip.
- Guide utilisateur obligatoire pour apps commerciales; matrice licences, sauvegarde/restauration, offline, sécurité et dépannage.

## Licences / essais
- Activation centrale et démarrage d’essai en ligne; essai standard 72h après validation centrale, sauf configuration approuvée différente.
- Offline ne crée, prolonge ni renouvelle essai/licence. Preuve locale offline seulement si signature, produit, installation, expiration et droits sont vérifiés et valides.
- Matrice Trial 72h, Monthly, Annual, Lifetime, Non activée, Expirée: durée, droits, écritures, Cloud/quota et limites.
- Contrôles dans logique métier/handlers et Worker, pas uniquement par masquage UI.
- Politique commerciale par défaut après expiration: coffre local lecture seule; consultation, recherche, copie, sauvegarde/export local permis autant que possible; ajout, modification, import et écritures premium bloqués; Cloud suspendu. Suppression locale avec confirmation et règles de récupération. Toute exception doit être approuvée/documentée.
- Expirée/non activée ne doit pas rendre les données locales irrécupérables.

## Cloud V3 — confidentialité, sync et cycle de vie
- Entitlement, quota, ownership, limites et permissions vérifiés par Worker. Pas de droits Cloud supposés ou quotas inventés.
- Données sensibles chiffrées sur appareil avant upload; ne pas transmettre plaintext métier, PIN, mots de passe ou clés au Worker. Ne pas prétendre E2E sans preuve de cryptographie et gestion de clés.
- TLS; minimiser metadata/logs; documenter ce que serveur peut voir.
- Si Cloud backup/sync fait partie du produit: Sync now, statut/date/révision dernier sync, Restore Cloud, Pause/Resume, Delete Cloud confirmée.
- Restore: source clairement local/Cloud, validation, aperçu, Merge/Replace, récupération locale avant remplacement destructif; erreur préserve coffre.
- Delete Cloud supprime uniquement remote, conserve local, suspend sync ou explicite reprise pour empêcher ré-upload immédiat.
- Offline: local utilisable selon policy; Cloud suspendu; reprise avec réseau et entitlement vérifié. Retry limité, conflits signalés et résolus selon stratégie explicite.
- Quotas affichés selon valeurs serveur. Si Worker non déployé/Cloud indisponible, afficher l'état réel; pas de fausses actions.

## D1 — Database & migrations
- D1 contient structures métier/administratives définies par architecture V3; accès via Worker/API, jamais directement client.
- Schéma versionné par migrations ordonnées; migration déjà appliquée ne se modifie pas: migration corrective nouvelle.
- Migrations documentées, préconditions, contraintes/index, transactions si supportées, plan de récupération; destructive = sauvegarde/revue.
- Compatibilité app/Worker/schema et clients offline documentée; transition progressive/backward compatibility quand nécessaire.
- Tests: base vierge, upgrade depuis version précédente, migration cumulée, données existantes, contraintes/index, invalides et récupération après erreur.
- Requêtes paramétrées, validation, ownership, authz; admin: moindre privilège, audit, pagination, confirmation destructive.
- Entitlements, quotas, status requests: cohérence Worker/D1, tests limites, expiration, concurrence, doublons et replay selon architecture.

## R2 — object storage
- R2 pour fichiers/snapshots; D1 metadata/ownership/status nécessaires.
- Accès via Worker; valider taille, type, format, ownership, entitlement et quota.
- IDs/noms contrôlés côté serveur; prévenir path traversal, collisions et accès inter-client.
- Lifecycle/retention documenté; aucune suppression auto non documentée.
- Upload/download/delete, invalides, quota, unauthorized, retry, duplicates et cohérence D1↔R2 testés.
- Objets sensibles chiffrés côté client si requis; delete remote n’efface pas local/D1 sans politique explicite.

## Sécurité
Validation inputs, normalisation, prévention XSS/HTML injection; import fichiers whitelist, taille, schéma, anomalies, doublons; CSV export protégé contre formules dangereuses. Secrets, tokens, clés privées/signature et credentials jamais frontend, source, logs, manifests ou livraison. PIN local seul n’est pas auth backend. Permissions minimales, logs sans données sensibles, confirmations actions destructives.

## Données et calculs
KPI/graphes/totaux issus des sources; règles de calcul centralisées. Vérifier sums, moyennes, ratios, zero division, nulls, dates, devises, arrondis. Ne pas mélanger réel et fictif silencieusement. Import avec preview, validation, rapport; ne jamais écraser silencieusement. Backup local, recovery, export de secours et contrôle intégrité.

## Performance / évolution
Optimiser rendu, mémoire, recherche, filtres, tables et calculs. Pagination/cache/index/agrégation selon volume. Prévoir API, SQL, auth, rôles, multi-user et sync sans architecture inutilement bloquante. Offline-first si pertinent.

## Gate QA obligatoire
- [ ] Source tests/lint/static
- [ ] Navigation, CTA, responsive, overflow/overlap
- [ ] KPI/calculs, filtres, recherche, tableaux
- [ ] Import/export/backup/restore
- [ ] Trial/active/expired/unactivated/offline/revalidation
- [ ] Cloud rights, crypto, sync, restore, pause/resume, delete, retry/conflict/quota
- [ ] D1 fresh/upgrades/recovery
- [ ] R2 upload/download/delete/permission/quota
- [ ] CI green sur commit; artefacts téléchargés et contrôlés
- [ ] Debug/Release API levels demandés; signatures Release vérifiées
- [ ] Intégrité APK/ZIP, SHA-256 si outil
- [ ] Tests appareils réels indiqués explicitement
- [ ] Aucun secret
- [ ] Guide, QA, manifest/checksum
- [ ] Dropbox relist après upload

## Livraison
Dropbox séparé SOURCE, DEBUG, RELEASE, QA; source ZIP, HTML standalone si pertinent, APK individuels nommés app/version/API/type, Release signées, QA/manifest/checksums. Package combiné facultatif, jamais seul. CI et artifacts vérifiés avant livraison. Ne pas supprimer/écraser version précédente sans autorisation. Branch dédiée/PR/CI; merge selon workflow autorisé. Upload Dropbox confirmé puis listing vérifié.

## Documentation
Guide: onboarding, workflow, matrice droits, expiration/offline, backup/restore, sécurité, dépannage. À propos/support: version, licence, expiration, Cloud status/last sync/backup, FAQ/diagnostic, legal/privacy/terms selon app. Documenter routes/API, entitlements, quotas, migration, Cloud crypto/visibility, release process et limitations. Conserver standards dans AppForge Infrastructure / Documentation & audits.
