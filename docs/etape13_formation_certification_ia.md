# Étape 13 : Module de Formation et de Certification de Terrain par l'IA (HISWACA Expert)

Ce module fournit aux agents enquêteurs de terrain un environnement d'apprentissage interactif complet et un examen d'aptitude de terrain corrigé par l'IA pour obtenir une accréditation officielle.

## Fonctionnalités Clés

### 1. Bibliothèque Interactive de Cours & de Guides
*   **Fiches Méthodologiques Interactives** : Accès à 4 fiches de cours clés calquées sur les standards d'enquête de la Banque Mondiale :
    *   *Échantillonnage Systématique & Cartographie* (Pas de tirage, origine aléatoire, protocole strict de remplacement).
    *   *Consentement Libre & Éclairé* (Instauration de confiance, secret statistique, cryptage des données).
    *   *Gestion des Obstacles & Refus* (Dialogue constructif, médiation avec les leaders communautaires, sécurité terrain).
    *   *Intégrité des Données & Saisie sur Tablette* (Zéro falsification, contrôles logiques de cohérence, synchronisation hors-ligne).
*   **Indicateurs d'Alerte et d'Astuces** : Cartes visuelles de mise en garde et bonnes pratiques de terrain intégrées.

### 2. Examen d'Aptitude de Terrain & Posture Professionnelle
*   **Mises en Situation Réelles** : Évaluation sur 4 cas pratiques de terrain complexes rédigés par l'enquêteur.
*   **Correction par l'IA (Gemini-3.5-flash)** :
    *   L'IA évalue chaque réponse sur une échelle stricte de 0 à 25 points en fonction de la rigueur éthique, déontologique et méthodologique.
    *   Fournit un retour pédagogique personnalisé et constructif pour chaque réponse afin d'aider l'agent à s'améliorer.
    *   Calcule un score global sur 100. Une note minimale de **80/100** est requise pour obtenir l'accréditation.
*   **Algorithme de Résilience Locale (Fallback)** : En cas d'absence ou de défaillance de la clé d'API Gemini, un système heuristique et lexical de secours prend le relais pour évaluer textuellement les réponses en fonction de mots-clés de conformité méthodologique.

### 3. Diplôme Officiel & Badge d'Accréditation
*   **Badge d'Accréditation Actif** : Dès la validation de l'examen, le statut de l'utilisateur est mis à jour dans son profil Firestore avec l'insigne doré `Certifié` visible sur son en-tête et dans le panneau d'administration des membres.
*   **Diplôme Imprimable de la Banque Mondiale** : Un certificat officiel magnifiquement stylisé (bordures double fil dorées, filigrane de sceau officiel, signatures de la directrice de mission et du système d'IA) est disponible au téléchargement ou à l'impression (`@media print` optimisé).

## Intégration Technique

*   **Composant React** : `/src/components/TrainingSection.tsx`
*   **Route d'API Express** : `/api/evaluate-quiz` (évaluations structurées Gemini ou heuristique de secours en français).
*   **Persistance de Profil** : Sauvegarde immédiate du score et du statut certifié via `updateProfile` dans le React Context de l'utilisateur, synchronisé avec Firestore / Stockage Local.
