# Étape 18 : Console d'Administration Globale & Sécurité

Ce module consolide la gouvernance de la plateforme HISWACA à travers une console d'administration sécurisée. Il offre aux administrateurs système les outils de gestion du cycle de vie des utilisateurs, le contrôle des habilitations, et l'audit de sécurité des actions menées sur la plateforme.

## Fonctionnalités Clés

### 1. Gestion des Utilisateurs (Membres)
*   **Provisioning & Onboarding** : Interface permettant de créer de nouveaux comptes pour les enquêteurs, superviseurs et coordinateurs.
*   **Contrôle d'Accès Basé sur les Rôles (RBAC)** :
    *   **Administrateur** : Accès total à la plateforme, aux journaux d'audit et à la gestion des utilisateurs.
    *   **Coordinateur** : Gestion des événements, annonces institutionnelles et canaux de discussion.
    *   **Superviseur** : Validation des fiches d'enquêtes terrain et gestion des documents partagés.
    *   **Enquêteur Terrain** : Saisie des données, consultation des annonces et suivi de formation.
*   **Édition et Révocation** : Mise à jour des informations de contact (téléphone, localisation géographique) et possibilité de révoquer l'accès ou supprimer des comptes (Offboarding).

### 2. Journal d'Audit & Traçabilité (Activity Logs)
*   **Registre Immuable** : Capture automatique de toutes les actions sensibles effectuées par les utilisateurs (connexions, modifications de profil, ajout de documents, validation d'enquêtes, création d'annonces).
*   **Filtrage Avancé** : Recherche instantanée par nom d'utilisateur, type d'action ou mots-clés dans les détails de l'action.
*   **Transparence & Sécurité** : Les logs ne peuvent pas être supprimés ou modifiés par des rôles inférieurs à "admin", garantissant une traçabilité d'entreprise fiable.

### 3. Architecture Sécurisée & Firestore Rules
*   **Règles Dynamiques (Firestore Rules)** : Application stricte du contrôle d'accès directement à la base de données.
    *   Un utilisateur ne peut modifier que son propre profil (sauf administrateur).
    *   Seuls les coordinateurs et administrateurs peuvent publier des annonces officielles.
    *   Le registre d'audit est protégé en lecture seule pour les utilisateurs, et géré par les règles d'administration.

## Intégration Technique

*   **Composants Interfaces** :
    *   `/src/components/MembersSection.tsx` : Console de gestion des effectifs.
    *   `/src/components/AuditSection.tsx` : Console du journal de traçabilité.
*   **Sécurité Firebase** : Déploiement du fichier `firestore.rules` qui certifie les permissions par collection.
*   **Service Local & Cloud** : `/src/services/db.ts` inclut des méthodes `getAllUsers()`, `deleteUserProfile()`, et `getLogs()` qui synchronisent les données selon les règles établies.
