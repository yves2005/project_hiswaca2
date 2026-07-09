# Étape 19 : Recherche Globale et Omnisearch

Cette étape introduit un module de "Recherche Globale" (Omnisearch), permettant aux utilisateurs de trouver instantanément n'importe quelle information à travers l'ensemble des modules de la plateforme, sans avoir à naviguer manuellement d'un onglet à l'autre.

## 1. Barre de Recherche Unifiée (Command Palette)

Nous avons mis en place une interface de recherche rapide (Omnisearch) accessible depuis n'importe où dans l'application (via un bouton dans l'en-tête ou le raccourci `Ctrl+K` / `Cmd+K`).

Ce composant interroge simultanément plusieurs sources de données en temps réel :
- **Annonces officielles** (titres, contenu, auteurs)
- **Base documentaire** (nom des fichiers, descriptions)
- **Membres du projet** (nom, email, rôle, zone)
- **Suivi des enquêtes** (districts, agents, statuts)

## 2. Logique de Filtrage Multi-Critères

Chaque onglet principal de la plateforme disposait déjà d'une recherche isolée. Ce nouveau module va plus loin :
- **Indexation croisée** : Les résultats sont regroupés par module (Catégorisation visuelle).
- **Redirection directe** : En cliquant sur un résultat de recherche, l'utilisateur est immédiatement redirigé vers l'onglet concerné, et idéalement vers l'élément sélectionné.
- **Support des rôles (RBAC)** : La recherche globale respecte les habilitations. Par exemple, un enquêteur ne verra pas de résultats de recherche de la base "Membres" si celle-ci est restreinte aux admins.

## 3. Composants Techniques

- `/src/components/GlobalSearch.tsx` : Le composant d'interface (Modale) gérant la saisie, l'affichage des suggestions triées par catégories, et la sélection.
- Modification dans `/src/App.tsx` pour inclure le lanceur de recherche dans la barre de navigation principale de l'application.

## 4. Avantages pour l'Utilisateur
* Gain de temps considérable pour les coordinateurs gérant un grand volume de données.
* Une interface plus moderne, "app-like".
* Mise en évidence de liens transversaux entre les documents et les annonces.
