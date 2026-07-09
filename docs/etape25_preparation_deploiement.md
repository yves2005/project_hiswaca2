# Étape 25 : Préparation au Déploiement

La préparation au déploiement est l'ultime phase avant la mise en production de la plateforme HISWACA. Elle garantit que l'application est performante, sécurisée et prête à accueillir les utilisateurs réels (enquêteurs, superviseurs, etc.).

## 1. Gestion des Environnements et Configuration
*   **Séparation stricte** : Maintien d'environnements distincts pour le Développement (Dev), la Pré-production (Staging) et la Production (Prod).
*   **Variables d'environnement** : Configuration rigoureuse des clés API et des paramètres de connexion (ex. configuration Firebase) spécifiques à l'environnement de production. Aucune clé de développement ne doit fuiter en production.
*   **Mode Production** : S'assurer que le framework React/Vite est bien compilé avec la variable `NODE_ENV=production` pour activer la minification du code et désactiver les avertissements de développement.

## 2. Optimisation du Build
*   **Minification et Tree Shaking** : Le code source est compressé et le code mort (non utilisé) est éliminé lors du build (`npm run build`).
*   **Analyse des dépendances** : Vérification de la taille du *bundle* final pour s'assurer d'un temps de chargement optimal, essentiel pour les utilisateurs sur le terrain avec une faible bande passante.

## 3. Configuration et Sécurisation de la Base de Données (Firebase)
*   **Règles de sécurité finales** : Déploiement et verrouillage strict de `firestore.rules` pour bloquer tout accès non authentifié ou hors des rôles définis.
*   **Indexation Firestore** : Création des index composites nécessaires pour optimiser et autoriser les requêtes complexes de filtrage et de tri (indispensable pour les modules d'enquêtes et d'audit).
*   **Sauvegardes (Backups)** : Activation des sauvegardes automatiques de la base de données Firestore pour prévenir toute perte de données critique.

## 4. Monitoring et Télémétrie
*   **Suivi des erreurs** : Mise en place d'outils de tracking pour capturer les erreurs JavaScript non gérées chez les utilisateurs finaux.
*   **Analyse de performance** : Surveillance des temps de réponse de la base de données et des temps de chargement des pages.

## 5. Tests d'Acceptation Utilisateur (UAT - User Acceptance Testing)
*   Lancement d'une phase pilote sur l'environnement de Staging avec un groupe restreint d'utilisateurs clés (superviseurs et coordinateurs).
*   Recueil des derniers retours terrain et validation finale des workflows critiques (soumission d'une enquête, accès hors-ligne, synchronisation).

## 6. Checklist de Déploiement ("Go-Live")
*   Validation de tous les tests E2E.
*   Vérification des certificats SSL/TLS pour les domaines personnalisés.
*   Communication officielle du lancement (et des identifiants d'accès) aux équipes opérationnelles.
