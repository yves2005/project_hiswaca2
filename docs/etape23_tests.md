# Étape 23 : Stratégie de Tests et Assurance Qualité

L'assurance qualité est indispensable pour garantir la fiabilité de la plateforme HISWACA avant et pendant son déploiement sur le terrain.

## 1. Tests Unitaires (Logique Métier)
*   **Objectif** : Valider le bon fonctionnement de fonctions isolées et de composants React purs.
*   **Cibles principales** : 
    *   Fonctions de formatage de dates, de calculs statistiques (ex: taux de couverture d'une enquête).
    *   Règles de validation des formulaires.
    *   Composants UI réutilisables (boutons, badges de statut, etc.).

## 2. Tests d'Intégration
*   **Objectif** : Vérifier que les différents modules (composants, hooks, services) communiquent correctement entre eux.
*   **Exemples d'utilisation** :
    *   Tester le workflow de création d'une annonce : Saisie dans le composant -> Appel au service Firebase (`dbService`) -> Mise à jour du cache/état global.
    *   S'assurer de la bonne application des règles RBAC dans le frontend selon l'utilisateur connecté (`AuthContext`).

## 3. Tests End-to-End (E2E)
*   **Objectif** : Simuler le parcours complet d'un utilisateur réel sur l'application web.
*   **Scénarios critiques** :
    *   Connexion réussie d'un coordinateur, accès à la vue Audit.
    *   Création et validation d'un rapport d'enquête par un enquêteur terrain.
    *   Détection des erreurs de navigation, de chargement asynchrone, et de responsivité sur mobile.

## 4. Tests des Règles de Sécurité Firestore
*   Les règles d'accès à la base de données (`firestore.rules`) sont testées en isolation avec l'émulateur Firebase.
*   Cela permet de garantir qu'un `field_investigator` ne peut absolument pas supprimer une annonce globale, même s'il contournait l'interface React.

## 5. Environnements et Déploiement Continu
*   Une approche CI/CD (Intégration Continue / Déploiement Continu) permet d'exécuter automatiquement les tests à chaque modification du code.
*   Environnements séparés : Développement, Staging (pour les tests de validation manuelle) et Production.
