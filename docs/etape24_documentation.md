# Étape 24 : Documentation et Manuel d'Utilisation

La documentation est essentielle pour assurer l'adoption de la plateforme HISWACA par l'ensemble des équipes sur le terrain et au niveau central, ainsi que pour faciliter la maintenance technique future.

## 1. Documentation Utilisateur (User Manual)
*   **Guides par rôle** : Des manuels spécifiques sont créés pour chaque type d'utilisateur (Admin, Coordinateur, Superviseur, Enquêteur).
*   **Tutoriels interactifs** : Intégration de guides étape par étape (walkthroughs) directement dans l'interface de l'application pour aider lors de la première connexion.
*   **FAQ et Base de Connaissance** : Une section d'aide centralisant les questions fréquentes (comment réinitialiser son mot de passe, comment soumettre un rapport d'enquête en mode hors-ligne, etc.).

## 2. Documentation Technique (Pour les Développeurs)
*   **Architecture du projet** : Explication de la structure des dossiers (React, Vite, services Firebase).
*   **Modèles de données (Schémas)** : Documentation détaillée des collections Firestore (`users`, `announcements`, `documents`, `surveys`, etc.) et de leurs relations.
*   **Règles de sécurité** : Explication de la logique derrière le fichier `firestore.rules` et la matrice des rôles (RBAC).
*   **Variables d'environnement** : Liste et description des clés nécessaires au déploiement (ex: configuration Firebase).

## 3. Documentation des Processus Opérationnels
*   **Gestion des incidents** : Procédure à suivre en cas d'indisponibilité de la plateforme ou de corruption de données.
*   **Mise à jour et Déploiement** : Protocole pour déployer de nouvelles versions de l'application (CI/CD) sans interrompre le service.

## 4. Accessibilité de la Documentation
*   La documentation technique est maintenue dans le dépôt de code source (fichiers Markdown comme celui-ci).
*   La documentation utilisateur est accessible directement via l'onglet "Base Documentaire" de la plateforme HISWACA, dans une catégorie dédiée "Aide & Tutoriels".
