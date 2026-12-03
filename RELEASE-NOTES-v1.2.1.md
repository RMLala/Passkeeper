# Passkeep v1.2.1

## Nouveautés
- Synchronisation Cloud avec fusion intelligente à trois voies des modifications indépendantes.
- Résolution explicite des conflits portant sur le même champ.
- Gestion des cas suppression contre modification avec choix explicite.
- Conservation d'une sauvegarde locale préalable à la fusion.

## Vérifications de livraison
- Tests automatisés et génération HTML autonome via GitHub Actions.
- Builds Android Debug API 23 et API 29.
- Builds Release signés API 23 et API 29 soumis à disponibilité des secrets de signature Android.
- Vérification des signatures APK par apksigner dans la CI.

## Réserves connues
- La fusion exige que le PIN puisse déchiffrer les snapshots de base et distant.
- Les choix de conflit utilisent encore des dialogues système.
- Les essais physiques sur deux appareils et le cycle réel de restauration Google Drive restent à effectuer.
- Le PIN à quatre chiffres demeure un point de sécurité à renforcer.
