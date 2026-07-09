# Étape 11 : Cartographie Interactive des Enquêtes, Indicateurs Régionaux et Exportation de Rapports de Synthèse (HISWACA Portal)

Ce document présente les spécifications et fonctionnalités clés introduites lors de la **11ème Étape** de développement de la plateforme HISWACA : l'intégration d'une **Cartographie Interactive Régionale** couplée à un **Générateur et Exportateur de Rapports de Synthèse Institutionnels**.

---

## 1. Cartographie Interactive des Zones de Collecte (Sénégal)

Pour simplifier le pilotage par les coordinateurs nationaux, nous avons développé une cartographie interactive vectorielle représentant les **quatre grands pôles de mission HISWACA** au Sénégal :
- **Zone Nord** : Saint-Louis, Podor, Matam, etc. (Marquée en Bleu Marine)
- **Zone Ouest** : Dakar, Thiès, Diourbel, Kaolack, etc. (Marquée en Orange)
- **Zone Est** : Tambacounda, Kédougou, etc. (Marquée en Vert Émeraude)
- **Zone Sud** : Ziguinchor, Kolda, Sédhiou, Casamance, etc. (Marquée en Bleu Cyan)

### Spécifications Techniques :
- **Rendu Vectoriel Pur (SVG)** : Intégration directe d'un canevas SVG réactif et stylisé, garantissant des temps de chargement instantanés et une netteté absolue sur tous les écrans (retina/mobile).
- **Interactivité Bidirectionnelle** :
  - **Survol (Hover)** : Le survol d'un pôle géographique colore délicatement la région et déclenche un **Widget d'Information contextuel** affichant le nombre de districts actifs, le taux de couverture régional et le volume d'enquêtes.
  - **Clic de Filtrage** : Le clic sur un pôle géographique applique automatiquement un filtre croisé sur l'ensemble de l'application (KPIs, barres régionales, registre détaillé). Un bouton rétractable permet de réinitialiser le filtre en un clic.
- **Accessoires Esthétiques** : Ajout d'une rose des vents (boussole) et de légendes géopolitiques soignées pour respecter les standards professionnels des instituts de statistiques.

---

## 2. Générateur de Rapports de Synthèse Officiels (Banque Mondiale)

Un outil d'aide à la décision de niveau décisionnel a été conçu pour permettre l'édition instantanée de mémorandums officiels :
- **Aperçu en Temps Réel** : Un volet de prévisualisation interactif reproduit fidèlement la mise en page papier du mémorandum (en-têtes officiels, références uniques, tableaux consolidés, blocs de signature).
- **Générateur d'Impression Intelligent (Print Mode)** : 
  - L'activation du bouton d'impression ouvre une fenêtre d'édition formatée pour l'imprimante ou l'exportation en **PDF**.
  - Le style d'impression supprime automatiquement la navigation et les contrôles web pour n'exporter qu'un document académique propre et parfaitement ordonné, prêt pour signature et envoi physique aux bailleurs.
  - Comprend des conclusions de supervision générées dynamiquement selon le taux de couverture globale de la campagne de collecte.

---

## 3. Export de Données Brutes (CSV)

Pour l'interopérabilité avec les logiciels de statistiques couramment utilisés par les chercheurs (Excel, SPSS, Stata, R) :
- Un moteur d'exportation compile l'état actuel de la base de données (filtrée ou brute) en un fichier au format **CSV** normalisé avec en-têtes explicites.
- Utilise un encodage UTF-8 avec un caractère spécial d'identification de l'encodage (BOM) pour éviter tout problème de caractères spéciaux (accents français, etc.) lors de l'ouverture automatique sous Microsoft Excel.

---

## 4. Architecture Modulaire à Onglets (Sub-Tabs)

Pour préserver l'ergonomie et la clarté visuelle de l'écran principal, nous avons structuré la section en trois onglets distincts et intuitifs :
1. **Cartographie & KPIs** : Offre la vue d'ensemble macro, la carte interactive du Sénégal et l'état d'avancement par pôle de mission.
2. **Registre & Saisie** : Conserve le registre général interactif (table avec recherche, filtres croisés, actions de validation des statuts) ainsi que le formulaire de soumission des fiches d'enquêtes pour les agents de terrain.
3. **Rapports & Exports** : Regroupe les outils de génération de fichiers et de rapports d'impression.

---

## Conclusion
L'Étape 11 élève la plateforme collaborative HISWACA au rang d'outil de reporting de premier plan, combinant la puissance de la géolocalisation statistique vectorielle et la rigueur de la gouvernance par documents certifiés.
