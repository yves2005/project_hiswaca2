# Étape 22 : Sécurité et Conformité

La sécurité est un pilier fondamental de la plateforme HISWACA, en particulier compte tenu de la nature sensible des données collectées lors des enquêtes sur le terrain et des communications internes.

## 1. Authentification et Gestion des Identités
* **Firebase Authentication** : Utilisé comme fournisseur d'identité principal, garantissant des processus de connexion sécurisés (gestion des mots de passe hachés, protection contre les attaques par force brute).
* **Gestion de session sécurisée** : Les jetons de session (JWT) ont une durée de vie limitée et sont renouvelés de manière sécurisée en arrière-plan.
* **Déconnexion automatique (Timeouts)** : Les sessions inactives peuvent être configurées pour expirer automatiquement afin d'éviter les accès non autorisés sur des appareils partagés.

## 2. Contrôle d'Accès Basé sur les Rôles (RBAC)
L'architecture Zero-Trust est implémentée au niveau applicatif et de la base de données :
*   **Séparation stricte des privilèges** : Les `UserRole` (`admin`, `coordinator`, `supervisor`, `field_investigator`) déterminent les vues et les actions possibles dans l'interface React.
*   **Vérification backend** : Le frontend adapte l'UI, mais la véritable sécurité est assurée par les **Règles de sécurité Firestore**. Même si un utilisateur malveillant modifie le code client, la base de données rejettera toute requête non autorisée par son rôle.

## 3. Protection des Données (Chiffrement)
*   **En transit** : Toutes les communications entre le client (navigateur) et les serveurs (Firebase/Cloud Run) sont chiffrées de bout en bout via TLS 1.3 (HTTPS et WSS pour les WebSockets en temps réel).
*   **Au repos** : Les données stockées dans Firestore (Profils, Messages, Documents, Enquêtes) sont chiffrées au repos selon les standards de Google Cloud (AES-256).

## 4. Sécurité Frontend (Prévention XSS et CSRF)
*   **Protection XSS (Cross-Site Scripting)** : Le framework React échappe automatiquement les variables lors du rendu (DOM), empêchant l'injection de scripts malveillants dans le Chat ou les Annonces.
*   **Santé des dépendances** : Les vulnérabilités des bibliothèques externes sont régulièrement vérifiées via les outils d'analyse (ex: `npm audit`).

## 5. Audit et Traçabilité Complète
*   (Voir Étape 18) Toute action de modification (CRUD) sur la plateforme génère une entrée immuable dans l'`ActivityLog`, permettant aux administrateurs de retracer l'origine de toute modification ou suppression suspecte.

## 6. Conformité RGPD et Confidentialité
*   Droit à l'oubli et portabilité : L'architecture de la base de données permet une suppression propre (ou anonymisation) du profil d'un utilisateur et de ses données personnelles tout en maintenant l'intégrité des statistiques globales.
*   Minimisation des données : Seules les données strictement nécessaires au fonctionnement du projet HISWACA sont requises lors de la création d'un compte.
