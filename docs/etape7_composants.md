# Étape 7 : Création des Composants UI Interactifs - Plateforme HISWACA

Ce document détaille l'architecture et les fonctionnalités des composants interactifs de l'interface utilisateur (UI) de la plateforme HISWACA, intégrant la messagerie en temps réel, les annonces officielles, la base documentaire institutionnelle, et le calendrier d'activités opérationnelles.

---

## 1. Messagerie Temps Réel (`ChatSection.tsx`)

Le module de messagerie permet aux enquêteurs de terrain, superviseurs, coordinateurs et administrateurs d'échanger des informations critiques instantanément.

### Fonctionnalités Clés :
- **Multi-Canaux (Salons publics et privés)** : Navigation fluide entre des salons de discussion spécifiques (ex: `#general`, `#terrain`, `#logistique`). Les salons privés sont restreints aux rôles d'administration et de coordination.
- **Fils de Discussion (Threading)** : Possibilité de répondre directement à un message précis pour créer une discussion imbriquée structurée et éviter l'encombrement du canal principal.
- **Réactions Emoji Dynamiques** : Système d'évaluation rapide et d'approbation à l'aide d'émojis cumulatifs (`👍`, `❤️`, `👋`, `💪`, `🚀`) persistés en base de données.
- **Recherche Temp Réel** : Filtrage instantané des messages par contenu ou par nom d'expéditeur via une barre de recherche intégrée.
- **Pièces Jointes & Fichiers** : Prise en charge de l'envoi de documents joints directement au sein des canaux avec indicateurs de taille et boutons de téléchargement.

---

## 2. Annonces Institutionnelles Officielles (`AnnouncementsSection.tsx`)

Ce composant sert de canal de communication descendant pour diffuser les notes administratives majeures et les consignes urgentes.

### Fonctionnalités Clés :
- **Épinglage de Priorité (Marquage "IMPORTANT")** : Les annonces critiques apparaissent en tête de flux avec une bordure de mise en évidence orange et un badge d'alerte spécifique.
- **Restricted Publishing (RBAC)** : Seuls les rôles `admin` (Direction) et `coordinator` (Coordination de pôle) ont accès au bouton de publication et au formulaire d'envoi.
- **Intégration d'Audit** : Chaque publication d'annonce génère automatiquement une entrée détaillée dans le journal d'audit de sécurité de la plateforme.

---

## 3. Base Documentaire Partagée (`DocumentsSection.tsx`)

La base documentaire fait office de bibliothèque technique centrale regroupant tous les guides, protocoles d'enquêtes et formulaires requis pour les missions HISWACA.

### Fonctionnalités Clés :
- **Filtrage Thématique (Pills Filters)** : Sélection de catégories de documents en un clic : *Formation*, *Terrain*, *Logistique*, ou *Rapports*.
- **Détection Visuelle des Types de Fichiers** : Attribution automatique d'icônes spécifiques à chaque extension de fichier (icône rouge pour le PDF, bleue pour Word, verte pour Excel, jaune pour les archives ZIP, etc.).
- **Téléversement Sécurisé** : Formulaire d'ajout réservé aux coordinateurs et administrateurs pour intégrer de nouvelles ressources à destination des enquêteurs.

---

## 4. Calendrier Commun d'Activités (`CalendarSection.tsx`)

L'agenda partagé permet de planifier rigoureusement les réunions méthodologiques, les briefings quotidiens et les missions de terrain.

### Fonctionnalités Clés :
- **Planification Avancée** : Saisie du titre, de la date, de l'heure, du lieu (ou lien de visioconférence) et d'un descriptif de l'ordre du jour.
- **Gestion des Participants** : Affichage d'un groupe d'avatars légendés représentant les agents affectés à chaque activité.
- **Droits d'Écriture Restreints** : La planification est autorisée pour les profils `supervisor`, `coordinator` et `admin`, garantissant la cohérence opérationnelle.

---

## Conclusion de l'Étape 7
Les composants interactifs et collaboratifs sont entièrement développés, stylisés avec Tailwind CSS et raccordés au moteur de persistence hybride. L'expérience de travail collaborative est fluide, intuitive et parfaitement sécurisée.

*Prêt pour l'Étape 8 : Journal d'Audit de Sécurité, Supervision des Membres et Consolidation de la Production.*
