# Étape 10 : Module de Suivi des Enquêtes Terrain et Visualisations des Statistiques (Dashboard HISWACA)

Ce document détaille la mise en place de la **10ème Étape** majeure de la plateforme HISWACA : l'intégration d'un **Tableau de Bord interactif et statistique** dédié au suivi en temps réel de la collecte des données terrain auprès des ménages ouest-africains.

---

## 1. Justification Métier & Alignement (HISWACA)

Le projet **HISWACA** (Harmonizing and Improving Statistics in West and Central Africa) a pour cœur d'activité l'amélioration, l'harmonisation et la modernisation de la collecte de statistiques démographiques et économiques. 

Le nouveau module **Suivi des Enquêtes** offre aux acteurs clés de la plateforme un outil d'aide à la décision indispensable :
- **Enquêteurs Terrain** : Peuvent soumettre instantanément leurs états d'avancement périodiques par district.
- **Superviseurs & Coordinateurs** : Disposent d'un tableau d'évaluation visuel de la couverture par zone géographique.
- **Direction (Admin)** : Observe les KPIs globaux, analyse les taux de refus ou de non-réponse et valide ou rejette les rapports d'enquêtes pour consolidation.

---

## 2. Structure Technique du Composant (`SurveysSection.tsx`)

Le module s'appuie sur une interface utilisateur moderne et hautement optimisée, tirant pleinement parti de la grille réactive de **Bootstrap 5** et de la bibliothèque d'icônes **FontAwesome 6**.

### Fonctionnalités Clés :
1. **Cartes d'Indicateurs de Performance (KPIs)** :
   - **Ménages Ciblés Globaux** : Somme cumulative des objectifs d'échantillonnage de chaque district.
   - **Ménages Enquêtés** : Nombre de questionnaires dument complétés et envoyés.
   - **Taux d'Avancement Global** : Jauge de progression sous forme de barre dynamique.
   - **Taux de Refus Terrain** : Calcul en temps réel du ratio de refus / ménages contactés pour évaluer la réactivité ou les résistances locales.

2. **Visualisation Géographique par Zone** :
   - Graphiques d'avancement horizontaux dessinés en pur CSS/HTML réactif pour représenter la progression relative par région (Zone Nord, Zone Sud, Zone Est, Zone Ouest).
   - Utilisation de codes couleur harmonisés pour identifier immédiatement les disparités régionales de couverture.

3. **Formulaire d'Enregistrement Rapide** :
   - Formulaire rétractable permettant aux agents d'entrer le district, la zone, la cible de ménages, le nombre d'enquêtes réussies et de refus constatés.
   - Comprend un champ de commentaires libres permettant de remonter les difficultés logistiques, météorologiques ou sécuritaires rencontrées sur le terrain.

4. **Filtres Avancés & Moteur de Recherche** :
   - Barre de recherche textuelle instantanée par nom de district ou d'agent enquêteur.
   - Filtres combinatoires croisés par **Zone Géographique** et par **Statut de Validation**.

---

## 3. Workflow de Validation & Traçabilité (RBAC & Audit)

Afin de garantir la qualité industrielle des données collectées, un cycle de validation strict basé sur les rôles (RBAC) a été implémenté :

- **Soumission par défaut** : Lorsqu'un enquêteur ou un superviseur soumet un rapport, celui-ci est placé sous le statut **En attente (Pending)**.
- **Habilitations de Validation** : Seuls les rôles d'encadrement (`admin`, `coordinator`, `supervisor`) voient apparaître les boutons d'actions contextuels. Ils peuvent en un clic :
  - **Valider (Approved)** : Le rapport est considéré comme fiable et intégré aux statistiques consolidées.
  - **Rejeter (Rejected)** : Le rapport présente des anomalies et doit être corrigé par l'enquêteur.
  - **Remettre en attente** : Permet de réévaluer le rapport si nécessaire.
- **Traçabilité totale (Journal d'Audit)** : Chaque soumission ou changement de statut déclenche une journalisation automatique dans le **Journal d'Audit** de l'administrateur, indiquant l'identité de l'opérateur, l'action précise (`SOUMISSION_ENQUETE` ou `VALIDE_ENQUETE`) et les détails géographiques.

---

## 4. Persistance Hybride (Cloud Firestore & LocalStorage)

Fidèle à la charte d'ingénierie de la plateforme, le module d'enquêtes intègre un adaptateur de stockage transparent :
- En présence d'une connexion Firebase Firestore active, les fiches d'enquêtes sont lues et écrites sur la base de données cloud globale en temps réel.
- En mode résilient de démo locale (LocalStorage Fallback), les fiches d'enquêtes sont enregistrées dans le stockage persistant du navigateur de l'utilisateur, permettant de tester le cycle de vie complet de l'application hors-ligne.

---

## Conclusion
L'Étape 10 dote la plateforme HISWACA d'un puissant moteur de supervision statistique de terrain, renforçant son adéquation avec les exigences réelles de gouvernance et de transparence de la Banque Mondiale.

*La plateforme est désormais pleinement outillée pour la coordination, la communication interne et la consolidation statistique de haut niveau.*
