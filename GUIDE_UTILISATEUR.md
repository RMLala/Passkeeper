# Guide utilisateur Passkeep 2.1.0

## 1. Première ouverture et secret maître
- Créez un secret maître d'au moins 14 caractères. Un PIN court à 4 chiffres n'est plus accepté comme secret racine.
- Le coffre utilise une DEK aléatoire AES-256-GCM protégée localement par Argon2id.
- La clé de secours est affichée à la création et lors de son renouvellement. Enregistrez-la hors de l'appareil.
- Le secret maître et la clé de secours en clair ne sont jamais envoyés au service Cloud.

## 2. Migration d'un coffre v1
- Déverrouillez l'ancien coffre avec son ancien PIN ou mot de passe.
- Définissez un nouveau secret maître robuste.
- Passkeep télécharge une sauvegarde chiffrée v1 et demande de vérifier sa présence avant la migration.
- Les anciennes clés et données v1 sont conservées; elles ne sont pas supprimées automatiquement.
- Conservez la nouvelle clé de secours v2 et la sauvegarde v1 jusqu'à validation du nouveau coffre.

## 3. Créer et gérer les fiches
- Ajouter un accès : service/site, URL, identifiant, mot de passe, catégorie, notes et champs personnalisés.
- Copier identifiant et mot de passe via leurs commandes distinctes.
- Utiliser les favoris, la recherche, les filtres et les catégories personnalisées.
- Générateur intégré et indicateur de robustesse.
- Toute suppression est confirmée; une fiche supprimée n'est restaurable qu'à partir d'une sauvegarde.

## 4. Import et sauvegarde chiffrée
- Import Excel/CSV/TSV avec aperçu et rapport; les doublons exacts sont ignorés et les fiches existantes ne sont pas remplacées silencieusement.
- Exportez une sauvegarde .passkeep. Elle contient le coffre chiffré et les enveloppes de clés chiffrées, jamais les fiches en clair.
- Pour restaurer un fichier .passkeep, saisissez le secret maître associé à cette sauvegarde.
- Pour une restauration depuis AppForge Cloud sur un nouvel appareil, utilisez la clé de secours du coffre Cloud et définissez un secret maître local.
- Sur Android, le sélecteur système permet d'enregistrer le fichier dans Download/Backup ou de le partager vers Google Drive si le fournisseur est disponible.
- Gardez au moins une sauvegarde externe à l'appareil.

## 5. Déverrouillage biométrique Android
- La biométrie est disponible dans l'APK Android compatible.
- L'activation renouvelle la clé de secours puis la place dans le stockage sécurisé natif après authentification.
- Conservez également une copie externe de la clé de secours. La biométrie ne remplace pas cette sauvegarde.
- Le HTML autonome utilise le secret maître et ne fournit pas de biométrie native.

## 6. AppForge Cloud V2
- Le Cloud requiert une licence/essai actif et des droits Cloud autorisés par AppForge.
- Passkeep transmet un snapshot V2 strict : coffre chiffré AES-256-GCM et enveloppe de secours chiffrée. Le secret maître, le sel KDF local, l'enveloppe maître, la clé de secours en clair et la DEK ne sont pas transmis.
- Sur un appareil déjà associé au même coffre, Passkeep déchiffre les copies avec la DEK locale et applique les mises à jour.
- En cas de modifications concurrentes, Passkeep compare la dernière base connue, le coffre local et le Cloud. Les modifications indépendantes sont fusionnées; les conflits sur un même champ et les cas suppression/modification demandent un choix explicite.
- Sur un nouvel appareil, fournissez la clé de secours Cloud et choisissez un secret maître local. Une sauvegarde chiffrée du coffre local est conservée avant remplacement.
- Si la clé de secours est renouvelée sur un autre appareil, Passkeep demande la nouvelle clé lors de la synchronisation. L'ancienne biométrie locale est invalidée; réactivez-la après avoir conservé la nouvelle clé.
- Une ancienne copie Cloud v1 n'est jamais importée ou écrasée automatiquement par un coffre v2. Supprimez-la explicitement depuis les contrôles Cloud après avoir vérifié que la migration locale est terminée.
- Le mode local n'envoie aucune donnée. Le mode Cloud déclenche la synchronisation après contrôle de licence, droits Cloud et connexion Internet.
- Les modifications hors ligne restent locales et seront reprises au retour du réseau.

## 7. Droits par licence
- Essai : 7 jours, activation centralisée en ligne.
- Mensuelle et annuelle : droits selon l'entitlement réellement retourné par AppForge.
- Lifetime : sans expiration de licence, sans présumer un quota Cloud illimité.
- Après expiration, le coffre local reste consultable et sauvegardable; les écritures et imports suivent les droits de licence.

## 8. Sécurité et limites
- Chiffrement du coffre : AES-256-GCM.
- Dérivation du secret maître : Argon2id v1.3, 64 MiB, 3 passes, parallélisme 1.
- Verrouillage automatique après inactivité.
- La temporisation locale ralentit les tentatives via l'interface, mais ne remplace pas la sécurité cryptographique.
- Sur un déploiement web hébergé, ajouter les en-têtes HTTP anti-encadrement CSP frame-ancestors none et X-Frame-Options DENY; une balise meta seule ne suffit pas.
- Un appareil compromis alors que le coffre est déverrouillé peut lire les secrets en mémoire.

## 9. Dépannage
- Secret maître oublié : utilisez la clé de secours pour récupérer le coffre.
- Migration v1 : ne continuez pas avant d'avoir vérifié la sauvegarde chiffrée téléchargée.
- Fichier .passkeep : le secret maître associé à cette sauvegarde est requis.
- Restauration Cloud : la clé de secours du coffre distant est requise; définissez ensuite un secret maître sur cet appareil.
- Copie Cloud v1 détectée : ne la restaurez pas dans le coffre v2. Vérifiez la migration puis supprimez explicitement l'ancienne copie distante si elle n'est plus nécessaire.
- Conflit annulé : les versions locales et distantes restent conservées; relancez la synchronisation après avoir choisi une résolution.

## 10. Choix du mode de stockage
- Stockage local : aucune synchronisation automatique; le coffre reste chiffré sur l'appareil.
- Sauvegarde .passkeep : fichier chiffré, restaurable avec le secret maître associé.
- Google Drive / partage : partage système Android ou sélecteur de destination; aucun accès OAuth Google n'est demandé.
- AppForge Cloud : synchronisation du snapshot V2 chiffré avec droits de licence; fusion trois voies et restauration par clé de secours.
- Changer de mode ne supprime ni le coffre local ni la sauvegarde distante.
