# Guide utilisateur Passkeep 2.0.0

## 1. Première ouverture et secret maître
- À la première ouverture, créez un secret maître d'au moins 14 caractères. Un PIN court à 4 chiffres n'est plus accepté comme secret racine.
- Confirmez le secret maître. Le coffre utilise une clé de chiffrement aléatoire AES-256-GCM, protégée par une dérivation Argon2id.
- La clé de secours est affichée à la création et lors de son renouvellement. Téléchargez-la et conservez-la hors de l'appareil, dans un emplacement sûr.
- Le secret maître et la clé de secours ne sont jamais envoyés en clair au service Cloud.

## 2. Migration d'un coffre v1
- Déverrouillez l'ancien coffre avec son ancien PIN ou mot de passe.
- Définissez un nouveau secret maître robuste.
- Passkeep déclenche le téléchargement d'une sauvegarde chiffrée v1 et demande de vérifier sa présence avant la migration.
- La migration conserve les anciennes clés et données v1; elles ne sont pas supprimées automatiquement.
- Après migration, conservez la nouvelle clé de secours v2. Ne supprimez pas la sauvegarde v1 tant que la nouvelle installation n'a pas été vérifiée.

## 3. Créer et gérer les fiches
- Ajouter un accès : nom du service/site, URL, identifiant, mot de passe, catégorie, notes et champs personnalisés.
- Copier identifiant et mot de passe via leurs commandes distinctes; le presse-papiers peut être effacé automatiquement.
- Utiliser favoris, recherche et filtres pour retrouver les fiches.
- Générateur intégré pour créer des mots de passe et indicateur de robustesse.
- Suppression avec confirmation. Une suppression n'est restaurable que depuis une sauvegarde.

## 4. Import et sauvegarde chiffrée
- Import Excel/CSV/TSV avec aperçu et rapport; les doublons exacts sont ignorés et les fiches déjà présentes ne sont pas remplacées.
- Exporter une sauvegarde chiffrée .passkeep. Le fichier contient uniquement le coffre chiffré et les enveloppes de clés chiffrées; il ne contient pas les fiches en clair.
- Pour restaurer une sauvegarde v2, fournissez la clé de secours du fichier et définissez un nouveau secret maître sur l'appareil cible.
- Sur Android, « Enregistrer dans Download/Backup » ouvre le sélecteur de destination système; vérifiez la confirmation de sauvegarde.
- Garder au moins une sauvegarde externe à l'appareil.

## 5. Déverrouillage biométrique Android
- La biométrie est disponible uniquement dans l'APK Android compatible.
- L'activation crée une nouvelle clé de secours et la place dans le stockage sécurisé Android après authentification biométrique.
- Conservez également une copie externe de la clé affichée. La biométrie ne remplace pas la clé de secours.
- Le HTML autonome utilise le secret maître et ne fournit pas de biométrie native.

## 6. AppForge Cloud
- Le Cloud requiert une preuve de licence/essai active et des droits Cloud associés.
- Le format v1 reste distinct du nouveau snapshot v2.
- Synchronisation Cloud v2 désactivée dans cette livraison de code : le Worker central doit d'abord accepter le schéma v2 et être déployé. Passkeep ne transmet pas le coffre v2 au point de terminaison v1 et affiche explicitement cette limitation.
- La restauration multi-appareils Cloud v2 doit être validée après déploiement du Worker; la sauvegarde locale chiffrée .passkeep permet déjà le transfert manuel via clé de secours.

## 7. Droits par licence
- Essai : 7 jourseures, activation centralisée en ligne.
- Mensuelle et annuelle : droits selon l'entitlement réellement retourné par AppForge.
- Lifetime : sans expiration de licence, sans présumer un quota Cloud illimité.
- Après expiration, le coffre local doit rester consultable et sauvegardable; les écritures et imports suivent les droits de licence.

## 8. Sécurité et limites
- Chiffrement du coffre : AES-256-GCM.
- Dérivation du secret maître : Argon2id v1.3, 64 MiB, 3 passes, parallélisme 1.
- Le verrouillage automatique est activé après inactivité.
- La temporisation locale des tentatives ralentit les essais dans l'interface, mais n'est pas une protection contre une attaque hors ligne sur un ancien coffre v1.
- Les métadonnées locales nécessaires au déverrouillage ne sont pas transmises au Worker dans le snapshot v2.
- Sur un déploiement web hébergé, ajouter les en-têtes HTTP anti-encadrement CSP frame-ancestors 'none' et X-Frame-Options: DENY; une balise meta seule ne suffit pas.

## 9. Dépannage
- Secret maître oublié : utilisez la clé de secours.
- Migration v1 : ne continuez pas avant d'avoir vérifié la sauvegarde chiffrée téléchargée.
- Restauration : vérifiez la provenance du fichier et la clé de secours avant de remplacer un coffre.
- Cloud v2 : si l'application indique que le Worker n'est pas encore déployé, conservez la sauvegarde locale; aucune synchronisation v1 ne sera tentée avec le coffre v2.

## Choix du mode de stockage (Passkeep v2)
- **Stockage local** : aucune synchronisation automatique. Le coffre reste chiffré sur l'appareil.
- **Sauvegarde chiffrée** : export .passkeep protégé par le chiffrement v2; la restauration demande le secret maître.
- **Google Drive / partage** : sur Android, utilisez le partage système ou le sélecteur Enregistrer pour choisir Google Drive si son fournisseur est disponible. Passkeep ne demande pas d'identifiants Google et n'accède pas directement au compte Drive.
- **Synchronisation AppForge Cloud** : choix mémorisé, mais indisponible tant que le Worker Cloud v2 n'est pas déployé et validé. Tant que cette dépendance n'est pas satisfaite, aucune donnée v2 n'est envoyée.
- Changer de mode ne supprime ni le coffre local ni une sauvegarde distante.
