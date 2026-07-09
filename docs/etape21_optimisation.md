# Étape 21 : Optimisation et Performances (Code Splitting & Lazy Loading)

Cette étape vise à optimiser les performances de la plateforme HISWACA pour garantir une navigation fluide et un temps de chargement initial réduit, particulièrement important pour les utilisateurs (enquêteurs) sur le terrain ayant parfois des connexions limitées.

## 1. Chargement Différé (Lazy Loading) et Code Splitting
L'application contient de multiples sections complexes (Chat, Documents, Calendrier, Enquêtes, etc.). Au lieu de toutes les charger au démarrage, nous avons mis en place le **Lazy Loading** (`React.lazy`).
*   **Composants concernés** : `ChatSection`, `AnnouncementsSection`, `DocumentsSection`, `CalendarSection`, `AuditSection`, `MembersSection`, `SurveysSection`, `TrainingSection`, `HarmonizationSection`, `ProfileSection`, `SettingsSection`.
*   **Mécanisme** : Le code de chaque section n'est téléchargé par le navigateur que lorsque l'utilisateur clique sur l'onglet correspondant.
*   **Suspense** : Un composant visuel d'attente (Loader) s'affiche très brièvement pendant le chargement du module demandé (`React.Suspense`).

## 2. Optimisations des Rendu (Memoization)
*   **Utilisation de React.memo et useMemo** : (À appliquer dans les sous-composants les plus gourmands en rendu si nécessaire, comme les listes de messages ou les tableaux d'utilisateurs).

## 3. Avantages Concrets
*   **Bundle Initial Réduit** : Le fichier principal (main chunk) est beaucoup plus léger.
*   **Vitesse d'initialisation** : Le premier affichage (`LoginScreen` et `Dashboard`) est quasi-instantané.
*   **Bande passante** : Économie de données pour les utilisateurs mobiles, car ils ne téléchargent pas le code des modules qu'ils n'utilisent pas.

## 4. Implémentation Technique
*   Modification de `/src/App.tsx` pour utiliser `import { lazy, Suspense } from "react"`.
*   Remplacement des imports statiques par des appels dynamiques `const ChatSection = lazy(() => import("./components/ChatSection"));`.
*   Encapsulation de la zone de contenu (Tab contents wrapper) dans un composant `<Suspense fallback={<SectionLoader />}>`.
