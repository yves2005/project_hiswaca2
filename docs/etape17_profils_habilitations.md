# Étape 17 : Système de Gestion des Profils Utilisateurs, Habilitations de Sécurité & Avatars Certifiés

Ce module fournit aux collaborateurs du projet HISWACA une interface dédiée pour gérer leur identité numérique, personnaliser leurs portraits, auditer leurs privilèges de sécurité (RBAC) et suivre leur traçabilité d'actions.

## Fonctionnalités Clés

### 1. Édition Intégrale du Profil Collaborateur
*   **Champs Opérationnels** : Mise à jour en temps réel du prénom, nom de famille, numéro de téléphone opérationnel et zone géographique d'affectation terrain (ex: Dakar, Sénégal).
*   **Rattachement par Pôle** : Permet de choisir ou mettre à jour son pôle opérationnel (Cabinet/Direction, Coordination Technique, Santé Publique, Cartographie/SIG, Informatique, ou Enquêteur de Terrain).

### 2. Éditeur d'Avatar Institutionnel & Générateur Vectoriel
*   **Portraits Réels de l'Équipe** : Sélection immédiate parmi 8 portraits photographiques de haute qualité représentant la diversité et le professionnalisme des cadres et enquêteurs de la région ouest-africaine.
*   **Générateur Vectoriel (Dicebear)** : Intégration interactive de l'API Dicebear pour générer dynamiquement des avatars vectoriels personnalisés selon 5 styles distincts (Personas, Adventurer, Initials, Bottts, Avataaars) à partir d'une graine de texte (seed).
*   **URL Personnalisée** : Option d'insérer une adresse d'image personnalisée pour les utilisateurs disposant d'un hébergement tiers.

### 3. Rédacteur de Biographie Professionnelle assisté par IA (Gemini-3.5-flash)
*   **Synthèse Formelle** : L'utilisateur saisit des notes brutes ou des faits marquants de son parcours (ex: diplômes, années d'expérience).
*   **Modélisation Institutionnelle** : L'IA formule instantanément une biographie professionnelle de 2 à 3 phrases, soignée, rédigée au style diplomatique adapté aux rapports et communiqués officiels de la Banque Mondiale.
*   **Résilience Locale (Fallback)** : Formulation automatique d'une biographie type valorisante en cas de mode hors ligne ou d'indisponibilité de l'API.

### 4. Audit de Sécurité & Habilitations (RBAC)
*   **Vérification de Conformité** : Présente une grille visuelle claire des accréditations accordées ou restreintes basées sur le rôle de l'utilisateur (Messagerie, Création de canaux, Dépôt de documents, Publication de communiqués d'urgence IA, Validation des fiches d'enquête, Journal d'audit global).
*   **Transparence RBAC** : Permet aux enquêteurs d'apprécier la structure sécurisée de la plateforme.

### 5. Badge d'Excellence de Certification Terrain
*   **Diplôme Virtuel** : Si l'utilisateur est certifié dans l'onglet de formation, un badge doré d'expert terrain s'affiche fièrement sur sa fiche de profil avec son score d'examen final.
*   **Incitations à l'Apprentissage** : Affiche un rappel invitant à valider le cycle de formation si la certification est toujours en cours.

### 6. Registre d'Émargement & Journal d'Audit Personnel (Traceability)
*   **Traçabilité Sécurisée** : Affiche la liste des 6 dernières actions menées par l'utilisateur lui-même (mises à jour de profil, connexions, etc.) à des fins d'auto-audit et de transparence, signée par une empreinte de sécurité SHA256-JWT.

## Intégration Technique

*   **Composant Réseau React** : `/src/components/ProfileSection.tsx`
*   **Import/Export de Navigation** : Intégration de l'onglet dans `/src/App.tsx` sous la clé de routage `profile`.
*   **Route d'API Express** : `/api/generate-bio` gérant la réécriture formelle des biographies professionnelles via Gemini.
*   **Modèle de Données** : Extension du modèle `UserProfile` dans `/src/types/index.ts` avec le champ optionnel `bio`.
