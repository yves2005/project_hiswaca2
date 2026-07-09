# Étape 16 : Système d'Annonces Officielles Multilingues avec IA & Notifications d'Urgence (HISWACA Alerts & Broadcaster)

Ce module fournit aux directions nationales et aux coordinateurs régionaux du projet HISWACA un outil de communication ultra-sécurisé, structuré et propulsé par l'IA pour diffuser des informations, des notes méthodologiques, des avis techniques et des alertes de sécurité terrain urgentes.

## Fonctionnalités Clés

### 1. Assistance de Rédaction et Traduction IA (Gemini-3.5-flash)
*   **Adaptation Multilingue Directe** : L'IA (Gemini) traduit instantanément les brouillons d'annonces en trois langues de travail majeures de la région : Français 🇫🇷, Anglais 🇺🇸, et Portugais 🇵🇹.
*   **Amélioration du Style Institutionnel** : Réécriture automatique pour adopter un ton formel, clair et solennel, conforme aux exigences de la Banque Mondiale pour les communications de crise ou de coordination de terrain.
*   **Résilience Locale (Fallback)** : Système de secours pré-configuré produisant des traductions et formats de secours élégants en cas de problème de réseau ou d'indisponibilité de l'API.

### 2. Catégorisation & Hiérarchisation des Priorités
*   **Alerte Sécurité Terrain 🚨** : Signalements géolocalisés ou sectoriels critiques. Visuels d'alerte rouges d'urgence avec animation de pulsation visuelle.
*   **Note Méthodologique 📘** : Instructions de collecte, rappels COICOP, ou modification du panier de référence.
*   **Avis Technique / Mobile 🛠️** : Mises à jour de l'application de collecte, synchronisation hors ligne, ou maintenance de l'infrastructure.
*   **Communiqué Général 📢** : Informations courantes et administratives régionales.

### 3. Registre d'Émargement Digital Régional (Lecture Certifiée)
*   **Acquittement Obligatoire** : Chaque destinataire (enquêteur, superviseur, coordinateur) doit valider la réception et la bonne compréhension du message d'un clic sur "Acquitter la lecture".
*   **Suivi de Conformité de Sécurité** : Les coordinateurs disposent d'un bouton "Suivi d'émargement" affichant la liste complète des identifiants des membres ayant validé la lecture de l'annonce, garantissant que les consignes d'urgence ont bien été reçues sur le terrain.

### 4. Filtrage Avancé de Communication
*   Recherche textuelle intelligente.
*   Filtre thématique par type de communiqué.
*   Filtre linguistique.
*   Option "Afficher uniquement les non-lus" pour vider la file d'attente d'émargement de l'enquêteur.

## Intégration Technique

*   **Composant React** : `/src/components/AnnouncementsSection.tsx`
*   **Route d'API Express** : `/api/translate-announcement` (traduction et restructuration du ton institutionnel avec Gemini-3.5-flash ou fallback d'urgence).
*   **Registre de Données** : Extension de l'interface `Announcement` dans `/src/types/index.ts` avec les champs `category`, `language`, et `acknowledgedBy`.
