# Étape 12 : Audit Statistique Intelligent & Contrôle Qualité des Données par l'IA (Gemini)

Cette étape décrit l'implémentation de la fonctionnalité d'audit de qualité des données et de cohérence statistique assistée par intelligence artificielle (**Gemini-3.5-Flash**), structurée spécifiquement selon les exigences méthodologiques de la Banque Mondiale pour le projet **HISWACA**.

---

## 1. Objectifs Opérationnels
Dans le cadre de grandes campagnes de collecte démographique, la détection précoce d'anomalies de saisie, de sur-échantillonnage excessif ou d'incidents logistiques est cruciale. L'Assistant d'Audit Qualité IA permet aux coordinateurs nationaux :
* **D'évaluer la confiance globale** des données recueillies via un score de qualité unifié (sur 100).
* **De cartographier les risques** par niveau méthodologique (Faible, Modéré, Élevé).
* **D'identifier instantanément les anomalies** locales (taux de refus aberrants, inactivité complète de districts, fiches signalant des pannes, etc.).
* **De formuler des directives logistiques claires** (dotations de carburant, recyclage méthodologique des agents).

---

## 2. Architecture Technique & Flux de Données

Le système repose sur un flux complet "Full-Stack" préservant l'intégrité de la clé d'API server-side :

```
[ FRONTEND ] --(POST surveys data)--> [ BACKEND (server.ts) ]
                                                |
                      +-------------------------+-------------------------+
                      | (Si GEMINI_API_KEY présente)                      | (Si clé absente)
                      v                                                   v
           [ Gemini-3.5-Flash API ]                              [ Moteur Fallback IA ]
      (Schema-guided JSON generation)                     (Calculs statistiques dynamiques)
                      |                                                   |
                      +-------------------------+-------------------------+
                                                |
                                                v
[ FRONTEND ] <-------(JSON Audit response)------+
     |
     +--> Rendu du Score de Confiance (Gauge SVG circulaire)
     +--> Rendu de la Synthèse Managériale (Avis technique)
     +--> Affichage des Alertes & Anomalies locales
     +--> Diagnostics spécifiques par Zone de collecte (Pôles)
     +--> Directives opérationnelles d'urgence (Cartes d'action)
```

---

## 3. Spécifications de l'API Backend (`/api/analyze-surveys`)

L'endpoint prend en entrée un tableau de fiches d'enquêtes brutes de terrain et exige un format de retour structuré JSON strict via la bibliothèque `@google/genai` :

### Spécification du Schéma JSON de Retour
```ts
{
  qualityScore: number,       // Score de confiance globale de 0 à 100
  riskRating: string,         // Niveau de risque global : "Faible", "Modéré" ou "Élevé"
  summary: string,            // Synthèse d'analyse managériale de 3-4 phrases
  anomalies: string[],        // Liste des anomalies ou incohérences numériques/logistiques
  zoneDiagnostics: {          // Diagnostics spécifiques par pôle territorial
    zone: string,             // "Nord", "Sud", "Est" ou "Ouest"
    diagnostic: string,       // Texte de diagnostic succinct
    status: string            // Statut opérationnel : "Optimal", "En progression" ou "Critique"
  }[],
  recommendations: string[]   // Directives d'intervention opérationnelle et d'ajustements logistiques
}
```

### Mécanisme de Fallback Intelligent Hors-Ligne
En l'absence de clé d'API configurée, le serveur exécute un moteur de calcul statistique dynamique :
1. **Évaluation du taux de refus terrain** : si supérieur à 10%, il émet une alerte de biais méthodologique.
2. **Calcul de sur-échantillonnage par district** : si le réalisé dépasse 115% de la cible initiale, une anomalie de sur-échantillonnage est enregistrée.
3. **Analyse logistique textuelle** : recherche par mots-clés dans les notes d'enquêteurs (mots comme "panne", "pluie", "réseau") pour lever des alertes géographiques précises.
4. **Calcul dynamique du score de qualité** et du niveau de risque proportionnellement aux anomalies réelles du jeu de données.

---

## 4. Composants de l'Interface Utilisateur (Frontend)

L'onglet **Diagnostic Qualité IA** a été ajouté en tant que quatrième sous-vue interactive du module d'enquêtes :

### A. Indicateur de Qualité & Gauge Circulaire
* Un composant visuel de gauge circulaire SVG calculé dynamiquement affiche le score d'audit global (0-100).
* Couleur réactive : Vert (Excellent >= 85), Orange (Acceptable >= 65), Rouge (Insuffisant/Critique < 65).
* Badge de niveau de risque méthodologique global.

### B. Mémorandum d'Audit Écrit
* Un bloc d'évaluation managériale rédigé sous forme de citation technique de supervision émise par l'assistant IA.

### C. Centre d'Alertes & Anomalies
* Bloc d'alertes à fond rouge doux listant de manière unifiée toutes les incohérences quantitatives et alertes logistiques extraites par l'IA.

### D. Cartographie des Diagnostics Régionaux (Pôles)
* Grille responsive de 4 cartes (une pour chaque pôle territorial : Nord, Ouest, Est, Sud).
* Chaque carte possède un indicateur de statut opérationnel réactif ("Optimal", "En progression", "Critique") avec une puce colorée pulsante pour attirer l'attention des superviseurs.

### E. Directives Opérationnelles
* Présentation sous forme de cartes d'action ordonnées (01 à 04) contenant les ajustements recommandés par l'IA (sensibilisation communautaire, allocation de véhicules tout-terrain, etc.).
