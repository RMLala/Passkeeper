# Passkeep

Gestionnaire de mots de passe local chiffré (AES-GCM), standalone HTML et Android.

## Version 1.1.8
- Guide utilisateur intégré dans l'application, accessible depuis le bouton **Guide** et le menu latéral.
- Tableau des droits selon type de licence.
- Politique après expiration : coffre en lecture seule, consultation et copie permises; création, modification et import bloqués.
- Contrôle de droit avant ouverture du formulaire d'ajout/modification, avant enregistrement et avant import.
- Essai 72 h : démarrage et vérification centralisés en ligne AppForge.
- Les sauvegardes/export local sont conservés comme option de protection des données; suppression reste avec confirmation.
- Cloud soumis à entitlement/quota de licence; aucun quota exact n'est promis dans l'application sans confirmation du Worker.

## Documentation
- [Guide utilisateur détaillé](GUIDE_UTILISATEUR.md)
- Guide intégré à l'application (navigation Guide)

## CI / Android
Les builds Android Debug et Release sont produits par GitHub Actions, pour les variantes API23 et API29. La validation CI est requise avant de considérer une livraison prête.
