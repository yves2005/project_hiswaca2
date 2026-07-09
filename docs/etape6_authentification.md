# Étape 6 : Authentification et Profils Utilisateurs - Plateforme HISWACA

Ce document décrit le fonctionnement du module d'**Authentification Sécurisée** et de gestion des rôles institutionnels (RBAC - Role-Based Access Control) pour la plateforme HISWACA.

---

## 1. Modèle RBAC (Contrôle d'Accès Basé sur les Rôles)

La plateforme gère quatre profils d'utilisateurs distincts avec des privilèges croissants :

1. `field_investigator` (Enquêteur de terrain) :
   - Accède aux salons de messagerie publique (`Général`, `Terrain`, `Logistique`, etc.).
   - Consulte le calendrier des activités et la base documentaire.
   - Modifie son statut de disponibilité (`online`, `offline`, `busy`).
2. `supervisor` (Superviseur de zone) :
   - Tous les droits de l'enquêteur.
   - Capacité à planifier des activités dans l'agenda commun (réunions hebdomadaires, briefings).
3. `coordinator` (Coordinateur de pôle) :
   - Tous les droits du superviseur.
   - Capacité à publier des **Annonces Officielles** épinglées à destination de tous les acteurs.
   - Téléverse de nouvelles ressources pédagogiques dans la base documentaire.
4. `admin` (Administrateur système / Direction) :
   - Pleins pouvoirs d'administration.
   - Visualisation du **Journal d'Audit** (traçabilité complète des actions : connexions, téléversements, modifications).
   - Capacité à créer des canaux de discussion.

---

## 2. Abstraction Hybride du Context d'Authentification

L'implémentation repose sur le composant `/src/contexts/AuthContext.tsx` qui enveloppe l'application et fournit un état unifié via le hook `useAuth()`.

- **En Mode Connecté (Firebase Cloud)** :
  - `signInWithEmailAndPassword` pour l'authentification sécurisée des utilisateurs par token JWT.
  - Déclenchement automatique de la mise à jour du profil d'utilisateur Firestore lors de la première connexion.
  - Sauvegarde et suivi de l'état "En ligne/Hors ligne/Occupé" lié au statut de session.
- **En Mode Démo/Simulé (LocalStorage Fallback)** :
  - Permet d'utiliser l'ensemble des fonctionnalités de l'application sans configuration Firebase.
  - Authentification possible avec n'importe lequel des 4 profils pré-configurés (ex: `admin@hiswaca.org` ou `coordinateur@hiswaca.org`).
  - Persistance de la session locale dans le stockage du navigateur.

---

## 3. Identifiants de Test (Démonstration Locale)

Pour valider l'expérience utilisateur et les restrictions de rôles (RBAC), les comptes de test suivants sont pré-chargés en mode simulé :

| Rôle | Adresse Courriel (Test) | Mot de passe | Nom & Prénom |
| :--- | :--- | :--- | :--- |
| **Administrateur** | `admin@hiswaca.org` | `password` | Jean Dupont |
| **Coordinateur** | `coordinateur@hiswaca.org` | `password` | Marie Kone |
| **Superviseur** | `superviseur@hiswaca.org` | `password` | Alassane Diallo |
| **Enquêteur** | `enqueteur@hiswaca.org` | `password` | Amadou Sow |

---

## Conclusion de l'Étape 6
Le système d'authentification robuste et tolérant aux pannes est pleinement opérationnel. La logique de rôles RBAC est sécurisée et prête à être consommée par les composants de l'interface utilisateur.

*Prêt pour l'Étape 7 : Création des composants UI interactifs (Messagerie temps réel, Annonces, Base Documentaire).*
