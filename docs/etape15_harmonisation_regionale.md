# Étape 15 : Système d'Harmonisation Régionale & Comparaison des Indicateurs Inter-États (HISWACA Harmonizer)

Ce module permet aux coordinateurs régionaux et nationaux de la Banque Mondiale de comparer, d'analyser et d'harmoniser les méthodologies de calcul des indicateurs statistiques clés entre les différents pays membres du projet HISWACA en Afrique de l'Ouest et Centrale (Sénégal, Mali, Niger, Guinée, Tchad, Bénin, Togo, etc.).

## Fonctionnalités Clés

### 1. Tableau Comparatif Inter-États (KPI Baseline)
*   **Sélection Multinationale** : Choix interactif de deux pays membres et d'un indicateur clé (Indice des Prix à la Consommation Harmonisé - IHPC, Seuil de Pauvreté Monétaire, Enquête de Consommation des Ménages, Taux d'Activité de l'Emploi).
*   **Visualisation des Méthodologies Actuelles** : Affichage d'une grille comparative détaillée des fiches méthodologiques, des périodes de base, des tailles d'échantillons types et du statut de conformité aux standards internationaux de la Banque Mondiale (GDDS/SDDS).
*   **Indicateur d'Écart de Convergence** : Jauge visuelle estimant le niveau d'écart méthodologique de 0% (totalement harmonisé) à 100% (fortement divergent).

### 2. Rapport d'Harmonisation Généré par l'IA (Gemini-3.5-flash)
*   **Analyse Methodologique Intelligente** :
    *   L'IA (Gemini) effectue une analyse comparative en profondeur des méthodologies de calcul du pays A et du pays B pour l'indicateur sélectionné.
    *   Identifie les biais de comparabilité majeurs (ex: différences de paniers de biens, déflateurs géographiques, méthodes de pondération).
    *   Fournit des recommandations de convergence technique pas-à-pas conformes aux directives de la Banque Mondiale pour assurer la comparabilité transfrontalière.
*   **Algorithme de Résilience Locale (Fallback)** : En cas d'indisponibilité ou d'absence de la clé d'API Gemini, un moteur de règles heuristique local en français génère une note d'orientation méthodologique solide et structurée contenant des données réalistes spécifiques aux couples de pays et aux indicateurs.

### 3. Répertoire des Recommandations et Exportation de Note d'Orientation
*   **Archivage des Recommandations** : Sauvegarde locale ou Firestore des rapports d'harmonisation générés par l'IA.
*   **Note d'Orientation Officielle Imprimable** : Génération d'une Note d'Orientation d'Harmonisation d'Afrique de l'Ouest signée numériquement et formatée spécifiquement pour être présentée au Comité de Pilotage Régional de l'HISWACA.

## Intégration Technique

*   **Composant React** : `/src/components/HarmonizationSection.tsx`
*   **Route d'API Express** : `/api/harmonize-indicators` (analyse comparative structurée avec Gemini-3.5-flash ou fallback méthodologique).
*   **Extension de l'App** : Ajout de l'onglet `"harmonization"` dans le tableau de bord principal de l'application `/src/App.tsx`.
