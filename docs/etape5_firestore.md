# Étape 5 : Conception Firestore - Plateforme HISWACA

Ce document détaille l'architecture de la base de données **Cloud Firestore** conçue pour la plateforme de communication et de collaboration HISWACA. Il décrit la structure logique des collections, les indices requis, les règles de sécurité, ainsi que le moteur hybride d'adaptation locale (mode simulé).

---

## 1. Structure Logique & Schéma NoSQL des Collections

L'application utilise un modèle NoSQL orienté documents à plat pour maximiser les performances de lecture et simplifier les requêtes complexes de filtrage.

### A. Collection `users` (Profils Utilisateurs)
- **ID de Document** : `uid` (fourni par Firebase Authentication)
- **Champs** :
  - `uid` : `string` (Identifiant unique)
  - `email` : `string` (Email institutionnel)
  - `firstName` : `string` (Prénom)
  - `lastName` : `string` (Nom de famille)
  - `role` : `string` (`admin` | `coordinator` | `supervisor` | `field_investigator`)
  - `teamId` : `string` (Identifiant de l'équipe/zone)
  - `phone` : `string` (Numéro de téléphone)
  - `location` : `string` (Localisation géographique de base)
  - `status` : `string` (`online` | `offline` | `busy`)
  - `avatarUrl` : `string` (Lien d'image de profil)
  - `createdAt` : `string` (Date ISO)
  - `lastActive` : `string` (Date ISO de dernière activité)

### B. Collection `channels` (Canaux de communication)
- **ID de Document** : `id` (ex: `general`, `terrain`)
- **Champs** :
  - `id` : `string`
  - `name` : `string` (Nom lisible par l'utilisateur)
  - `description` : `string` (Description fonctionnelle)
  - `isPrivate` : `boolean` (Si restreint à des rôles spécifiques)
  - `allowedRoles` : `array of strings` (Rôles autorisés si privé)
  - `createdBy` : `string` (UID du créateur)
  - `createdAt` : `string` (Date ISO)

### C. Collection `messages` (Messagerie Temps Réel)
- **ID de Document** : Généré automatiquement par Firestore (ou UID unique)
- **Champs** :
  - `id` : `string`
  - `channelId` : `string` (ID du canal de destination ou identifiant de conversation privée)
  - `senderId` : `string` (UID de l'expéditeur)
  - `senderName` : `string` (Prénom + Nom de l'expéditeur pour dénormalisation de performance)
  - `senderAvatar` : `string` (Avatar de l'expéditeur dénormalisé)
  - `content` : `string` (Contenu texte)
  - `attachments` : `array of objects` (Fichiers joints)
    - `name` : `string`
    - `url` : `string`
    - `type` : `string` (pdf, docx, etc.)
    - `size` : `number`
  - `reactions` : `array of objects`
    - `emoji` : `string`
    - `userIds` : `array of strings` (UIDs des utilisateurs ayant réagi)
  - `parentId` : `string` ou `null` (Pour la gestion des fils de discussion / threads)
  - `isPinned` : `boolean`
  - `createdAt` : `string` (Date ISO de création)

### D. Collection `announcements` (Annonces Institutionnelles)
- **ID de Document** : Généré automatiquement
- **Champs** :
  - `id` : `string`
  - `title` : `string`
  - `content` : `string`
  - `authorId` : `string`
  - `authorName` : `string`
  - `authorAvatar` : `string`
  - `attachments` : `array of objects` (Fichiers d'annonces)
  - `isPinned` : `boolean`
  - `expiresAt` : `string` ou `null`
  - `createdAt` : `string` (Date ISO)

### E. Collection `documents` (Base Documentaire Partagée)
- **ID de Document** : Généré automatiquement
- **Champs** :
  - `id` : `string`
  - `name` : `string`
  - `category` : `string` (Logistique, Terrain, Formation, Rapports)
  - `fileUrl` : `string` (Lien d'accès de téléchargement sécurisé)
  - `fileSize` : `number` (Taille en octets)
  - `fileType` : `string` (Extension / MIME-type)
  - `authorId` : `string`
  - `authorName` : `string`
  - `teamId` : `string`
  - `createdAt` : `string` (Date ISO)
  - `commentsCount` : `number`
  - `description` : `string` (Optionnel)

### F. Collection `events` (Calendrier des Activités)
- **ID de Document** : Généré automatiquement
- **Champs** :
  - `id` : `string`
  - `title` : `string`
  - `description` : `string`
  - `startDate` : `string` (Date ISO de début)
  - `endDate` : `string` (Date ISO de fin)
  - `location` : `string`
  - `participants` : `array of strings` (Emails ou Noms)
  - `createdBy` : `string`
  - `createdAt` : `string`

### G. Collection `activity_logs` (Journal d'Audit - Sécurité)
- **ID de Document** : Généré automatiquement
- **Champs** :
  - `id` : `string`
  - `userId` : `string`
  - `userName` : `string`
  - `userRole` : `string`
  - `action` : `string` (Type d'action: TELEVERSEMENT, CONNEXION, MODIFICATION, etc.)
  - `details` : `string` (Description de l'action)
  - `createdAt` : `string` (Date ISO)

---

## 2. Indices Firestore Requis (Composites)

Pour assurer une haute performance sur les requêtes imbriquées ou triées, les indices composites suivants doivent être créés sur le projet Cloud Firestore de production :

1. **Collection `messages`** :
   - Index requis : `channelId` (Ascendant) + `createdAt` (Ascendant)
   - Utilité : Permet l'affichage chronologique en temps réel des messages filtrés par canal de discussion.
2. **Collection `activity_logs`** :
   - Index requis : `userId` (Ascendant) + `createdAt` (Descendant)
   - Utilité : Permet le traçage des actions d'un utilisateur spécifique trié du plus récent au plus ancien.

---

## 3. Moteur d'Adaptation Hybride (LocalStorage Fallback)

Pour garantir une expérience utilisateur irréprochable et un test fonctionnel instantané dès l'ouverture de l'application, nous avons développé une abstraction dans `/src/services/db.ts`.

- **Comportement avec Configuration Firebase Active** :
  - Utilise les SDK officiels de Firebase Firestore (`getDocs`, `onSnapshot`, `setDoc`, `updateDoc`).
  - Active la synchronisation en temps réel des conversations.
- **Comportement sans Configuration (Mock Fallback)** :
  - Charge des données par défaut structurées et professionnelles dans le `localStorage` du navigateur.
  - Offre un comportement de modification persistant durant la session (l'ajout de messages, l'envoi de documents, les réactions emoji et la création d'événements fonctionnent en mémoire locale).
  - Évite tout plantage ou écran blanc lié à l'absence de variables d'environnement.

---

## Conclusion de l'Étape 5
La structure de données NoSQL de la plateforme HISWACA est finalisée, documentée et implémentée à travers la couche de service `/src/services/db.ts`.

*Prêt pour l'Étape 6 : Mise en place de l'Authentification Sécurisée (Authentification et profil utilisateur).*
