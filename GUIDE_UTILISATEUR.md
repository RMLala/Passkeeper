# Guide utilisateur Passkeep v1.1.8

## 1. Activation et première ouverture
- La période d'essai de 72 heures est démarrée/vérifiée auprès du service AppForge central. Une connexion Internet est nécessaire pour l'obtenir.
- Une licence valide peut être activée par code.
- Une installation non activée ne peut pas ajouter, modifier ou importer de fiches tant qu'elle n'a pas validé l'essai/licence en ligne.
- Le coffre local existant reste consultable; l'application ne doit pas rendre les données inaccessibles pour des raisons commerciales.

## 2. Créer et gérer les fiches
- Ajouter un accès : nom du service/site, URL, identifiant, mot de passe, catégorie, notes et champs personnalisés.
- Copier identifiant et mot de passe via leurs commandes distinctes.
- Utiliser favoris, recherche et filtres pour retrouver les fiches.
- Générateur intégré pour créer des mots de passe et indicateur de robustesse.
- Suppression avec confirmation. Une suppression n'est restaurable que depuis une sauvegarde.

## 3. Import et export
- Import Excel/CSV/TSV avec aperçu et rapport; les doublons exacts sont ignorés et les fiches déjà présentes ne sont pas remplacées.
- Export local selon les fonctions disponibles.
- En mode lecture seule après expiration, les imports et écritures sont désactivés; export/sauvegarde local reste autorisé.

## 4. Sauvegarde locale et Google Drive
- Créer périodiquement une sauvegarde chiffrée.
- Pour restaurer, choisir le fichier, vérifier l'aperçu puis choisir fusion/remplacement selon les options.
- Sur Android, le sélecteur de fichiers peut permettre d'accéder à Google Drive si l'application Drive et son fournisseur de fichiers sont disponibles.
- Garder au moins une sauvegarde externe à l'appareil.

## 5. AppForge Cloud
- Cloud requiert une preuve de licence/essai active et des droits Cloud associés.
- Actions disponibles selon entitlement: lire le statut (présence, révision, date de mise à jour, taille), synchroniser, restaurer, suspendre/reprendre et supprimer le snapshot distant.
- La sauvegarde Cloud est chiffrée; les quotas sont déterminés par le service AppForge. Les limites ne sont pas automatiquement identiques pour tous les types de licence.
- La suppression Cloud supprime la copie distante, pas le coffre local; la synchronisation doit rester suspendue/état cohérent après suppression pour éviter une recréation involontaire.

## 6. PIN et sécurité
- PIN local, verrouillage automatique et biométrie Android lorsqu'elle est disponible/configurée.
- Chiffrement AES-GCM.
- Conserver la clé de secours générée à sa création dans un emplacement sûr. Ne pas la transmettre.
- Ne pas réutiliser le PIN Passkeep ailleurs.

## 7. Droits par licence

| Type de licence | Durée | Création, modification, import | Lecture, recherche, copie | Sauvegarde/export local | AppForge Cloud |
|---|---|---|---|---|
| Essai | 72 h, activation centralisée en ligne | Autorisé | Autorisé | Autorisé | Selon droits/quota d'essai |
| Mensuelle | Cycle mensuel payé | Autorisé | Autorisé | Selon rights/quota du produit |
| Annuelle | 12 mois | Autorisé | Autorisé | Selon rights/quota du produit |
| Lifetime | Sans expiration de licence | Autorisé | Autorisé | Selon politique et quota associés; ne pas présumer illimité |
| Essai/licence expiré(e) | Après expiration | Bloqué; mode lecture seule | Autorisé | Autorisé | Suspendu |
| Installation non activée | Avant activation en ligne | Bloqué | Coffre local existant consultable | Autorisé | Non autorisé |

## 8. Mode lecture seule après expiration
Le client garde accès à ses données: ouvrir le coffre, consulter, rechercher, copier et sauvegarder/exporter localement restent autorisés. La création, la modification et l'import sont bloqués. La suppression reste possible avec confirmation. L'application affiche une invitation à activer/renouveler une licence, sans prise en otage des données.

## 9. Dépannage
- Essai non activé: vérifier connexion Internet et relancer le contrôle depuis Licence.
- Cloud inaccessible: vérifier l'état de licence et l'entitlement, puis lire le statut Cloud.
- Restauration: vérifier fichier et aperçu avant toute opération de remplacement.
- Copie Android: vérifier confirmation et coller dans l'application cible.
