# Étape 20 : Paramètres et Préférences Utilisateur

Ce module permet aux utilisateurs de personnaliser leur expérience sur la plateforme HISWACA et de gérer les paramètres de configuration de leur compte.

## 1. Préférences de Notification
* **Canaux de communication** : Choix des canaux pour recevoir les alertes (Email, Push, In-App).
* **Types d'alertes** : Activer ou désactiver les notifications relatives aux mentions, annonces officielles, et mises à jour d'enquêtes.

## 2. Personnalisation de l'Interface
* **Langue** : Choix de la langue de l'interface (Français, Anglais, Portugais).
* **Densité d'affichage** : Option pour un affichage compact (idéal pour les grands volumes de données) ou confortable (espacement aéré).

## 3. Sécurité du Compte
* **Mot de passe** : Interface permettant d'initier un changement de mot de passe.
* **Double authentification** : Gestion des options d'authentification renforcée.

## 4. Intégration Technique
* Création du composant `/src/components/SettingsSection.tsx`.
* Mise à jour du modèle `UserProfile` dans `types/index.ts` pour inclure la propriété `preferences`.
* Ajout d'un point d'accès "Paramètres" (onglet et menu profil) dans `App.tsx`.
