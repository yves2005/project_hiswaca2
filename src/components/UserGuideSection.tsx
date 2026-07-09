import React, { useState, useMemo } from "react";
import { toast } from "sonner";
import { jsPDF } from "jspdf";
import { motion, AnimatePresence } from "motion/react";

interface FeatureDetail {
  id: string;
  title: string;
  icon: string;
  badge: string;
  badgeColor: string;
  shortDesc: string;
  longDesc: string;
  steps: string[];
  tips: string[];
  roleRequired: "Tous" | "Admin uniquement" | "Éditeur / Tous";
}

export default function UserGuideSection() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedModule, setSelectedModule] = useState<string>("all");
  const [activeAccordion, setActiveAccordion] = useState<string | null>("chat");
  const [faqSearch, setFaqSearch] = useState("");
  const [showPrintView, setShowPrintView] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  // FAQ interactive state
  const [simulatedQuestion, setSimulatedQuestion] = useState("");
  const [simulatedAnswer, setSimulatedAnswer] = useState<React.ReactNode | null>(null);

  // List of all features added since inception
  const features: FeatureDetail[] = [
    {
      id: "dashboard",
      title: "Tableau de Bord Intégré",
      icon: "fa-gauge-high text-primary",
      badge: "Vue d'ensemble",
      badgeColor: "bg-indigo text-white",
      shortDesc: "Indicateurs clés, graphiques de participation et alertes météo en temps réel.",
      longDesc: "Le Tableau de Bord offre une vue d'ensemble macroscopique sur l'état du système HISWACA. Il aggrège les données des différentes sections pour fournir des indicateurs de performance, des graphiques interactifs de participation et les conditions opérationnelles (météo).",
      steps: [
        "Consultez les cartes d'indicateurs (KPIs) en haut de page pour un résumé chiffré des enquêtes, documents et annonces.",
        "Survolez les graphiques de performance (Taux de participation par département et Activités récentes) pour afficher des infobulles détaillées.",
        "Lisez rapidement les dernières annonces de la coordination pour rester informé des urgences.",
        "Consultez le widget Météo (en bas) pour anticiper les conditions de déploiement sur le terrain."
      ],
      tips: [
        "Les graphiques sont générés en temps réel en fonction des données saisies dans les autres modules.",
        "Survolez les icônes de la barre de navigation latérale pour découvrir leur fonction via des infobulles."
      ],
      roleRequired: "Tous"
    },
    {
      id: "chat",
      title: "Messagerie Instantanée (Chat)",
      icon: "fa-comments text-primary",
      badge: "Collaboration",
      badgeColor: "bg-primary text-white",
      shortDesc: "Échanges en temps réel avec indicateurs de présence et acquittements de lecture.",
      longDesc: "Le module de Messagerie centralise la communication entre les différents agents régionaux du projet HISWACA. Il simule des canaux synchrones et asynchrones pour une fluidité absolue.",
      steps: [
        "Accédez à l'onglet 'Messagerie' depuis la barre latérale gauche.",
        "Consultez les indicateurs de statut pour savoir si vos collaborateurs sont En ligne, Absent ou Occupé.",
        "Saisissez votre message dans le champ texte au bas du panneau.",
        "Ajoutez des émojis pour enrichir vos échanges.",
        "Envoyez votre message en appuyant sur 'Entrée' ou en cliquant sur l'icône d'envoi.",
        "Observez les indicateurs d'acquittement : une coche grise pour envoyé, double coches bleues pour lu par le destinataire.",
        "Les compteurs de messages non-lus sur la barre latérale s'effacent automatiquement dès ouverture de la conversation."
      ],
      tips: [
        "Votre statut actuel de présence peut être changé en un clic depuis le widget utilisateur situé en haut à droite (Header).",
        "Les notifications push in-app vous alertent immédiatement lorsqu'un nouveau message vous est adressé."
      ],
      roleRequired: "Tous"
    },
    {
      id: "announcements",
      title: "Annonces Officielles",
      icon: "fa-bullhorn text-warning",
      badge: "Information",
      badgeColor: "bg-warning text-dark",
      shortDesc: "Canal de diffusion institutionnel pour les notes de service, urgences et circulaires.",
      longDesc: "Les Annonces Officielles permettent à la direction du projet d'émettre des notes formelles consultables instantanément par l'ensemble des acteurs. Chaque annonce intègre une section d'échanges (commentaires) synchronisée en temps réel.",
      steps: [
        "Sélectionnez 'Annonces Officielles' dans la navigation.",
        "Visualisez les annonces triées par ordre chronologique avec étiquettes de criticité (Urgent, Technique, Info, Régional).",
        "Pour réagir ou demander une précision, utilisez la zone de commentaire située sous chaque annonce.",
        "Appliquez un filtre par catégorie pour retrouver rapidement une information spécifique.",
        "Pour les administrateurs : utilisez le formulaire de création en haut de page pour publier une nouvelle annonce avec titre, contenu textuel et choix de priorité."
      ],
      tips: [
        "Les annonces marquées 'Urgent' déclenchent un bandeau d'alerte spécifique pour tous les utilisateurs connectés.",
        "Vous pouvez masquer les commentaires pour épurer l'interface."
      ],
      roleRequired: "Éditeur / Tous"
    },
    {
      id: "documents",
      title: "Base Documentaire & Fichiers",
      icon: "fa-folder-open text-info",
      badge: "Ressources",
      badgeColor: "bg-info text-white",
      shortDesc: "Partage sécurisé, aperçu PDF, classement par tags et recherche instantanée des ressources.",
      longDesc: "La Base Documentaire est le coffre-fort numérique du projet. Elle héberge les documents de standardisation, les rapports d'audits et les fiches de certification avec des outils de visualisation intégrés.",
      steps: [
        "Cliquez sur 'Base Documentaire' pour afficher la bibliothèque de ressources.",
        "Utilisez le moteur de recherche interne pour filtrer par nom de fichier ou par tag thématique.",
        "Aperçu rapide : Cliquez sur l'icône 'œil' pour visualiser un document PDF directement dans le navigateur sans le télécharger.",
        "Partage : Utilisez l'icône de 'lien' pour copier l'URL directe d'un document dans votre presse-papier.",
        "Téléchargez instantanément n'importe quel fichier en cliquant sur le bouton 'Ouvrir' ou l'icône de téléchargement.",
        "Navigation clavier : Une fois l'aperçu ouvert, utilisez la touche 'Esc' (Échap) de votre clavier pour fermer instantanément la visionneuse.",
        "Gestion des rôles : Le téléversement est une fonctionnalité réservée aux Administrateurs et Coordinateurs. Le bouton 'Ajouter' n'est pas visible pour les autres rôles.",
        "Système de Versioning : Les administrateurs peuvent mettre à jour un document existant via l'historique des versions (icône horloge). Cela permet de conserver les anciennes versions tout en diffusant la plus récente.",
        "Commentaires Collaboratifs : Cliquez sur l'icône de bulle de texte pour ouvrir le panneau latéral de discussion. Échangez en temps réel avec vos collègues sur le contenu du document.",
        "Pour téléverser un document (Coordinateurs/Admins) : cliquez sur 'Ajouter un document', sélectionnez le fichier et définissez sa catégorie (Formation, Terrain, Logistique, Rapports ou Document de travail).",
        "Suppression (Admins uniquement) : Les administrateurs peuvent supprimer définitivement un fichier via le menu contextuel ou l'icône de corbeille."
      ],
      tips: [
        "La plateforme prend en charge les fichiers PDF, Word, Excel, PowerPoint et les archives ZIP.",
        "L'aperçu PDF est disponible pour tous les documents au format .pdf.",
        "Raccourci : La touche Échap (Escape) permet de quitter n'importe quelle boîte de dialogue, y compris l'aperçu de document.",
        "La suppression de documents est une action irréversible réservée exclusivement aux administrateurs système."
      ],
      roleRequired: "Tous"
    },
    {
      id: "calendar",
      title: "Calendrier Collaboratif",
      icon: "fa-calendar-day text-success",
      badge: "Organisation",
      badgeColor: "bg-success text-white",
      shortDesc: "Planification des réunions, des audits de conformité et des sessions de certification.",
      longDesc: "Le Calendrier offre une vue d'ensemble sur le planning opérationnel régional. Il permet la planification et la gestion de la visibilité des événements pour une meilleure confidentialité.",
      steps: [
        "Rendez-vous sur l'onglet 'Calendrier'.",
        "Naviguez entre les différentes vues ou cliquez sur '+ Nouvel événement' pour créer une activité.",
        "Remplissez le formulaire : Titre, Catégorie, Durée, Date, Heure, Lieu et Description.",
        "Ajoutez des participants ciblés via l'annuaire interne ou par saisie d'adresses emails.",
        "Visibilité restreinte : Un événement n'est visible que par son créateur, les administrateurs et les participants spécifiquement invités.",
        "Validez pour l'enregistrer. L'événement apparaît instantanément chez les membres invités."
      ],
      tips: [
        "Utilisez les étiquettes de catégorie pour filtrer visuellement les événements (ex: Briefing, Formation).",
        "Les fuseaux horaires d'Afrique de l'Ouest (GMT) sont pris en compte par défaut pour la synchronisation."
      ],
      roleRequired: "Tous"
    },
    {
      id: "surveys",
      title: "Suivi des Enquêtes & Votes",
      icon: "fa-square-poll-vertical text-indigo",
      badge: "Démocratie",
      badgeColor: "bg-indigo-600 text-white",
      shortDesc: "Consultations populaires, enquêtes de terrain et graphiques de vote dynamiques.",
      longDesc: "Le module d'Enquêtes permet de soumettre des choix stratégiques au vote de la communauté. Il garantit la transparence en affichant des visualisations interactives des résultats.",
      steps: [
        "Ouvrez 'Suivi des Enquêtes'.",
        "Sélectionnez une enquête en cours pour lire son énoncé et ses objectifs.",
        "Cochez l'option de votre choix parmi les propositions de réponse disponibles.",
        "Cliquez sur le bouton 'Soumettre mon vote'.",
        "Observez la mise à jour instantanée du graphique interactif (barres de progression d'opinions).",
        "Pour les administrateurs : utilisez le panneau de configuration pour lancer une nouvelle enquête, définir la date de clôture et configurer les options multiples."
      ],
      tips: [
        "Chaque utilisateur ne dispose que d'un seul vote par enquête pour préserver l'intégrité de la consultation.",
        "Les résultats complets peuvent être exportés au format image ou CSV par les responsables de projet."
      ],
      roleRequired: "Tous"
    },
    {
      id: "training",
      title: "Formation & Certification",
      icon: "fa-graduation-cap text-danger",
      badge: "Compétences",
      badgeColor: "bg-danger text-white",
      shortDesc: "Parcours de e-learning, modules théoriques, évaluations et délivrance de certificats officiels.",
      longDesc: "Ce module propose des cours guidés sur l'harmonisation des processus du projet HISWACA. Les utilisateurs valident leurs connaissances par des tests à choix multiples et obtiennent un certificat imprimable.",
      steps: [
        "Cliquez sur 'Formation & Certification' dans l'espace de travail.",
        "Sélectionnez un parcours disponible dans le catalogue (ex. 'Standardisation Financière' ou 'Gestion Éco-Responsable').",
        "Étudiez le contenu du cours structuré en chapitres progressifs.",
        "Une fois prêt, lancez le quiz d'évaluation associé.",
        "Répondez aux questions à choix multiples, puis cliquez sur 'Soumettre l'évaluation'.",
        "Consultez votre score instantané ainsi que les corrections détaillées.",
        "Si votre score atteint ou dépasse le seuil requis (70%), débloquez votre Certificat.",
        "Affichez le document de certification (généré avec tampon officiel, signature numérique et identifiant unique) puis cliquez sur 'Imprimer/Télécharger'."
      ],
      tips: [
        "En cas d'échec au test, vous disposez d'un nombre illimité de tentatives pour vous réévaluer après relecture du cours.",
        "Les certificats obtenus restent archivés de façon permanente sur votre profil utilisateur."
      ],
      roleRequired: "Tous"
    },
    {
      id: "harmonization",
      title: "Harmonisation Régionale",
      icon: "fa-circle-nodes text-dark",
      badge: "Standards",
      badgeColor: "bg-dark text-white",
      shortDesc: "Indicateurs de conformité par pays membres, fiches méthodologiques et cartes d'avancement.",
      longDesc: "L'Harmonisation Régionale assure que tous les pays membres (Mauritanie, Sénégal, Gambie, Guinée, etc.) progressent au même rythme de conformité vis-à-vis des objectifs HISWACA.",
      steps: [
        "Rendez-vous sur la page 'Harmonisation Régionale'.",
        "Explorez la carte interactive ou la grille comparative des pays d'Afrique de l'Ouest.",
        "Sélectionnez un pays spécifique pour visualiser sa fiche de score de conformité globale (%).",
        "Parcourez la checklist d'harmonisation structurée par axes de travail : Administratif, Technique, Budgétaire et Sécurité.",
        "Pour les pays coordinateurs : mettez à jour l'état de chaque jalon (Non démarré, En cours, Validé) pour soumettre des pièces justificatives."
      ],
      tips: [
        "Une moyenne pondérée calcule automatiquement la conformité globale du projet HISWACA à l'échelle de l'Afrique de l'Ouest.",
        "Les jalons validés sont tracés dans le Journal d'Audit de la plateforme."
      ],
      roleRequired: "Tous"
    },
    {
      id: "profile",
      title: "Mon Profil & Identité",
      icon: "fa-id-card-clip text-primary",
      badge: "Utilisateur",
      badgeColor: "bg-slate-700 text-white",
      shortDesc: "Gestion des données, biographie, statut professionnel et préférences de notification.",
      longDesc: "Le Profil centralise l'identité numérique de chaque collaborateur au sein de l'écosystème HISWACA, y compris ses préférences de système, ses indicateurs de sécurité et son journal d'activité individuel.",
      steps: [
        "Sélectionnez 'Mon Profil' dans le menu latéral.",
        "Visualisez ou modifiez votre avatar, votre adresse email, votre numéro de téléphone et votre pôle de compétences.",
        "Mettez à jour votre biographie manuellement ou générez-en une avec l'assistant IA basé sur vos notes.",
        "Dans la section 'Préférences de Notification', activez ou désactivez finement vos alertes : par Email, par Push (Mobile) ou dans le Navigateur.",
        "Consultez en temps réel l'historique de vos activités sur la plateforme dans l'onglet Journal d'Activité Personnel."
      ],
      tips: [
        "Ajustez vos préférences de notifications en fonction de votre présence sur le terrain pour éviter la surcharge d'informations.",
        "L'assistant IA de biographie formate vos notes techniques en un profil professionnel adapté aux standards du projet."
      ],
      roleRequired: "Tous"
    },
    {
      id: "security_2fa",
      title: "Sécurité & Authentification Forte (2FA)",
      icon: "fa-shield-halved text-success",
      badge: "Sécurité",
      badgeColor: "bg-emerald-600 text-white",
      shortDesc: "Double facteur TOTP via QR Code, codes de secours uniques et modification de mot de passe.",
      longDesc: "Pour assurer la confidentialité absolue des données gouvernementales et régionales du projet, la plateforme HISWACA implémente un module de double authentification (2FA) conforme aux standards de sécurité bancaire.",
      steps: [
        "Ouvrez l'onglet 'Paramètres' de l'application.",
        "Dans la section 'Sécurité du Compte', repérez l'option 'Authentification à deux facteurs (2FA)'.",
        "Cliquez sur 'Configurer'. Une fenêtre modale d'explication s'ouvre.",
        "Scannez le QR Code affiché à l'écran à l'aide de votre application d'authentification mobile (Google Authenticator, Microsoft Authenticator, Duo ou Bitwarden).",
        "Si le scan est impossible, copiez la clé secrète textuelle fournie et collez-la manuellement dans votre application.",
        "Saisissez le code à 6 chiffres temporaire généré par votre application mobile pour valider la synchronisation.",
        "Enregistrez impérativement les 4 codes de secours uniques affichés à l'écran : ils vous permettront d'accéder à votre espace si vous perdez votre téléphone portable."
      ],
      tips: [
        "Vous pouvez à tout moment désactiver le double facteur depuis le même panneau si vous changez d'appareil mobile.",
        "L'utilisation d'un mot de passe fort combiné au 2FA bloque 99,9% des tentatives d'intrusion frauduleuses."
      ],
      roleRequired: "Tous"
    },
    {
      id: "search_globale",
      title: "Recherche Globale (Ctrl+K)",
      icon: "fa-magnifying-glass text-secondary",
      badge: "Productivité",
      badgeColor: "bg-slate-500 text-white",
      shortDesc: "Moteur d'indexation global pour retrouver messages, documents et événements instantanément.",
      longDesc: "Pour faire face au grand volume de données du projet, le raccourci universel Ctrl+K (ou Cmd+K sur macOS) ouvre une console de recherche unifiée cherchant à travers tous les modules de l'application.",
      steps: [
        "Pressez simultanément les touches 'Ctrl' et 'K' sur votre clavier (ou cliquez sur l'icône de loupe en haut de page).",
        "Saisissez au moins 2 caractères dans le champ de saisie.",
        "Les résultats s'affichent instantanément, classés par type : Messages, Annonces, Documents, Calendrier.",
        "Cliquez sur un résultat de recherche.",
        "L'application vous redirige automatiquement vers le bon onglet et met en surbrillance l'élément cible."
      ],
      tips: [
        "La recherche est insensible à la casse et tolère les fautes d'orthographe mineures grâce à un algorithme d'indexation fuzzy local.",
        "La console se ferme automatiquement dès que vous cliquez en dehors ou pressez la touche 'Échap'."
      ],
      roleRequired: "Tous"
    },
    {
      id: "keyboard_shortcuts",
      title: "Raccourcis Clavier & Aide Contextuelle",
      icon: "fa-keyboard text-primary",
      badge: "Accessibilité",
      badgeColor: "bg-blue-600 text-white",
      shortDesc: "Navigation instantanée par raccourcis clavier et panneau d'aide contextuelle avec la touche Maj (Shift).",
      longDesc: "Pour optimiser votre flux de travail régional, la plateforme intègre un système complet de raccourcis clavier globaux et un panneau d'aide d'accès rapide.",
      steps: [
        "Maintenez la touche 'Maj' (ou 'Shift') enfoncée de n'importe où dans l'application pour afficher instantanément la boîte d'aide.",
        "Relâchez la touche 'Maj' pour fermer automatiquement le panneau d'aide d'accès rapide.",
        "Utilisez les combinaisons de touches avec 'Ctrl' (ou 'Alt'/'Cmd') : Ctrl+M pour la Messagerie, Ctrl+D pour les Documents, Ctrl+C pour le Calendrier, etc.",
        "Observez le message de confirmation vert s'affichant en bas de l'écran lors d'une navigation rapide réussie."
      ],
      tips: [
        "Ces raccourcis sont temporairement désactivés lorsque vous saisissez du texte dans un champ de formulaire ou de chat afin d'éviter tout conflit de frappe.",
        "Si la touche 'Ctrl' entre en conflit avec votre navigateur, vous pouvez utiliser la touche 'Alt' en complément pour la navigation.",
        "Survolez les icônes de la barre de navigation latérale pour afficher des infobulles détaillant la fonction de chaque section."
      ],
      roleRequired: "Tous"
    },
    {
      id: "admin_members",
      title: "Gestion des Membres (Admin)",
      icon: "fa-users-gear text-emerald-600",
      badge: "Administration",
      badgeColor: "bg-teal-600 text-white",
      shortDesc: "Supervision des comptes utilisateurs, modification des rôles et approbations de sécurité.",
      longDesc: "Ce module réservé aux administrateurs permet de gérer l'accès à la plateforme, d'accorder des droits d'édition ou de suspendre des accès temporairement.",
      steps: [
        "Sélectionnez 'Gestion des Membres' (onglet marqué en vert, visible uniquement par les administrateurs).",
        "Visualisez l'annuaire complet des utilisateurs inscrits.",
        "Utilisez le menu déroulant de rôle pour élever un compte au statut d'Éditeur ou d'Administrateur.",
        "Activez ou désactivez le statut d'un compte (Bannir / Suspendre) pour révoquer instantanément sa session active.",
        "Filtrez les comptes par pays ou par rôle pour effectuer des audits réguliers."
      ],
      tips: [
        "Chaque changement de rôle ou bannissement utilisateur est immédiatement consigné dans le Journal d'Audit de l'application à des fins de sécurité nationale et régionale."
      ],
      roleRequired: "Admin uniquement"
    },
    {
      id: "admin_audit",
      title: "Journal d'Audit de Sécurité (Admin)",
      icon: "fa-user-shield text-danger",
      badge: "Sécurité",
      badgeColor: "bg-red-700 text-white",
      shortDesc: "Historique complet, immuable et détaillé de toutes les actions sensibles effectuées sur le système.",
      longDesc: "Le Journal d'Audit assure la traçabilité complète de l'application. Chaque téléversement, changement de mot de passe, authentification 2FA ou modification de rôle y est enregistré de façon immuable.",
      steps: [
        "Accédez à l'onglet 'Journal d'Audit' (signalé en rouge dans le menu d'administration).",
        "Consultez les lignes de logs classées de la plus récente à la plus ancienne.",
        "Chaque log détaille : la date et l'heure précise (horodatage), l'auteur de l'action, son rôle, le type d'événement (ex : 'LOGIN', 'UPDATE_SETTINGS', 'ENABLE_2FA') et la description détaillée de la modification.",
        "Filtrez par mot-clé pour extraire des actions spécifiques commises par un utilisateur."
      ],
      tips: [
        "Ce journal est immuable et ne peut pas être modifié, même par un super-administrateur, afin de garantir une intégrité d'audit infalsifiable."
      ],
      roleRequired: "Admin uniquement"
    },
    {
      id: "document_comments",
      title: "Commentaires sur Documents",
      icon: "fa-comment-dots text-primary",
      badge: "Nouveau",
      badgeColor: "bg-primary text-white",
      shortDesc: "Échanges collaboratifs directement liés aux ressources de la base documentaire.",
      longDesc: "Le module de commentaires permet aux utilisateurs de discuter, de poser des questions ou d'apporter des précisions sur chaque document partagé. Cela favorise une intelligence collective autour des ressources du projet.",
      steps: [
        "Ouvrez la 'Base Documentaire'.",
        "Cliquez sur l'icône de bulle de texte (Commentaires) sur la carte d'un document.",
        "Consultez l'historique des échanges déjà présents sur ce document.",
        "Saisissez votre message dans le champ 'Votre message...' au bas du panneau latéral.",
        "Cliquez sur l'icône d'avion en papier ou appuyez sur 'Entrée' pour publier.",
        "Observez le compteur de commentaires s'incrémenter sur la vue principale de la bibliothèque."
      ],
      tips: [
        "Les commentaires sont enregistrés en temps réel et visibles par tous les membres ayant accès au document.",
        "Utilisez les commentaires pour signaler une erreur dans un document ou demander une mise à jour."
      ],
      roleRequired: "Tous"
    }
  ];

  const faqItems = [
    {
      q: "Comment activer l'authentification à deux facteurs (2FA) ?",
      category: "Sécurité",
      a: "Pour activer le 2FA, rendez-vous dans l'onglet 'Paramètres'. Dans la section 'Sécurité du Compte', cliquez sur le bouton bleu 'Configurer'. Suivez les trois étapes simples : lisez l'introduction, scannez le QR code affiché à l'aide de votre application d'authentification mobile (comme Google Authenticator ou Microsoft Authenticator), entrez le code de sécurité temporaire à 6 chiffres produit par votre smartphone, puis enregistrez précieusement les codes de secours à usage unique."
    },
    {
      q: "Je ne trouve pas l'onglet d'administration. Pourquoi ?",
      category: "Rôles",
      a: "Les onglets 'Gestion des Membres' et 'Journal d'Audit' sont réservés exclusivement aux comptes disposant du rôle d'administrateur. Si vous êtes un utilisateur standard, ces onglets ne s'affichent pas dans votre barre latérale de gauche afin de protéger la confidentialité et l'intégrité de la plateforme."
    },
    {
      q: "Comment fonctionne le déblocage des Certificats de formation ?",
      category: "Formations",
      a: "Pour obtenir votre certificat officiel du projet HISWACA, vous devez vous rendre dans la section 'Formation & Certification'. Choisissez un parcours d'apprentissage, lisez attentivement les cours rédigés par nos experts, puis lancez le quiz final. Vous devez obtenir une note d'au moins 70% (par exemple, 7 bonnes réponses sur 10). Une fois ce score atteint, un bouton doré 'Débloquer mon Certificat' apparaîtra à l'écran, vous permettant de générer et d'imprimer votre attestation avec code d'authentification unique."
    },
    {
      q: "Comment utiliser le raccourci de Recherche Globale ?",
      category: "Productivité",
      a: "Il vous suffit de presser simultanément les touches Ctrl + K de votre clavier (Cmd + K sur Apple Mac) depuis n'importe quel endroit de l'application. Une boîte de recherche dynamique apparaîtra au premier plan. Entrez le sujet de votre recherche (ex: 'Rapport', 'Réunion') pour voir apparaître tous les messages, événements, annonces et documents correspondants. Cliquez sur un élément pour y être immédiatement redirigé."
    },
    {
      q: "Puis-je commenter les annonces officielles ?",
      category: "Annonces",
      a: "Oui, tout à fait ! Chaque annonce publiée par la coordination intègre une zone d'échanges collaborative sous le message d'origine. Vous pouvez y poser des questions ou y apporter des éclaircissements complémentaires. Ces commentaires sont mis à jour instantanément pour l'ensemble des collaborateurs connectés."
    },
    {
      q: "Quelles sont les limites de taille pour le téléversement de documents ?",
      category: "Documents",
      a: "La base documentaire accepte le dépôt de rapports et fichiers utiles au format PDF, Word, Excel, PowerPoint, JPEG, PNG et archives ZIP. La limite de poids par fichier individuel est de 50 Mo afin de préserver les performances de synchronisation et la bande passante."
    },
    {
      q: "Comment utiliser l'aperçu PDF et quels sont les raccourcis ?",
      category: "Documents",
      a: "Pour prévisualiser un PDF, cliquez sur l'icône 'Aperçu' (l'œil) située sur la carte du document. La visionneuse intégrée s'ouvrira en plein écran. Vous pouvez fermer cet aperçu à tout moment en cliquant sur le bouton 'Fermer' ou en utilisant le raccourci clavier touche 'Échap' (Escape)."
    },
    {
      q: "Qui peut supprimer un document de la base documentaire ?",
      category: "Documents",
      a: "Par mesure de sécurité et pour garantir l'intégrité des archives institutionnelles du projet, seule la Direction (Administrateurs) est habilitée à supprimer définitivement un document. Si un fichier est obsolète ou erroné, veuillez contacter un administrateur pour demander son retrait."
    },
    {
      q: "Existe-t-il des raccourcis clavier pour naviguer plus vite ?",
      category: "Productivité",
      a: "Oui ! Utilisez Ctrl + D pour l'onglet Documents, Ctrl + C pour le Calendrier, Ctrl + M pour la Messagerie, et bien d'autres. Pour afficher l'ensemble des raccourcis disponibles à tout moment, maintenez simplement enfoncée la touche 'Maj' (Shift) de votre clavier."
    },
    {
      q: "Comment fonctionnent les commentaires sur les documents ?",
      category: "Documents",
      a: "Chaque document dispose d'un espace de discussion dédié. Cliquez sur l'icône de commentaire (bulle) pour ouvrir le panneau latéral. Vous pouvez y lire les interventions de vos collègues et ajouter les vôtres. Un compteur sur la carte du document vous indique le nombre de messages postés."
    }
  ];

  // Filtering features based on search or module filter
  const filteredFeatures = useMemo(() => {
    return features.filter((item) => {
      const matchesSearch =
        item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.shortDesc.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.longDesc.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.badge.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesModule = selectedModule === "all" || item.id === selectedModule;

      return matchesSearch && matchesModule;
    });
  }, [searchQuery, selectedModule]);

  // Filter FAQ items
  const filteredFaq = useMemo(() => {
    return faqItems.filter((item) => {
      return (
        item.q.toLowerCase().includes(faqSearch.toLowerCase()) ||
        item.a.toLowerCase().includes(faqSearch.toLowerCase()) ||
        item.category.toLowerCase().includes(faqSearch.toLowerCase())
      );
    });
  }, [faqSearch]);

  const handleSimulateQuestionClick = (q: string, a: string) => {
    setSimulatedQuestion(q);
    setSimulatedAnswer(
      <div className="animate-fade-in p-3 bg-white border border-primary border-opacity-15 rounded-3 shadow-sm text-dark mt-2">
        <div className="d-flex align-items-center gap-2 mb-2">
          <div className="bg-primary bg-opacity-10 text-primary rounded-circle d-flex align-items-center justify-content-center" style={{ width: 28, height: 28 }}>
            <i className="fa-solid fa-robot text-xs"></i>
          </div>
          <strong className="text-primary small">Assistant Virtuel HISWACA</strong>
        </div>
        <p className="small mb-0 text-secondary" style={{ lineHeight: "1.6" }}>
          {a}
        </p>
      </div>
    );
  };

  const handleDownloadPDF = () => {
    toast.info("Génération du manuel PDF en cours, veuillez patienter...");
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const pageHeight = 297;
    const pageWidth = 210;
    const margin = 20;
    const contentWidth = pageWidth - (margin * 2); // 170
    let y = 25;

    // Helper to draw header
    const drawHeader = (pageNum: number) => {
      if (pageNum > 1) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139); // Slate 500
        doc.text("PORTAIL HISWACA - MANUEL D'UTILISATION OFFICIEL", margin, 12);
        doc.setDrawColor(226, 232, 240); // Slate 200
        doc.setLineWidth(0.2);
        doc.line(margin, 14, pageWidth - margin, 14);
      }
    };

    const checkSpace = (needed: number) => {
      if (y + needed > 270) {
        doc.addPage();
        y = 25;
        drawHeader(doc.getNumberOfPages());
      }
    };

    const printWrapped = (text: string, fontSize: number, fontStyle: string, textColor: [number, number, number], lineSpacing = 5, align: "left" | "center" | "right" = "left") => {
      doc.setFont("helvetica", fontStyle);
      doc.setFontSize(fontSize);
      doc.setTextColor(textColor[0], textColor[1], textColor[2]);
      
      const lines = doc.splitTextToSize(text, contentWidth);
      lines.forEach((line: string) => {
        checkSpace(lineSpacing);
        if (align === "center") {
          doc.text(line, pageWidth / 2, y, { align: "center" });
        } else if (align === "right") {
          doc.text(line, pageWidth - margin, y, { align: "right" });
        } else {
          doc.text(line, margin, y);
        }
        y += lineSpacing;
      });
    };

    // 1. HEADER / COVER DESIGN
    printWrapped("PROJET D'HARMONISATION RÉGIONALE HISWACA", 10, "bold", [3, 105, 161], 6, "center"); // Sky-700
    y += 4;
    printWrapped("MANUEL D'UTILISATION OFFICIEL", 22, "bold", [15, 23, 42], 10, "center"); // Slate-900
    printWrapped("Portail de Gestion & Collaboration Harmonisée", 12, "bold", [71, 85, 105], 6, "center"); // Slate-600
    y += 4;

    // Metadata block
    doc.setDrawColor(203, 213, 225); // Slate 300
    doc.setFillColor(248, 250, 252); // Slate 50
    doc.rect(margin, y, contentWidth, 16, "F");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text("Version: 1.3.0-stable", margin + 5, y + 6);
    doc.text("Date: Juillet 2026", margin + 5, y + 11);
    doc.text("Statut: Accès Réservé", margin + 70, y + 6);
    doc.text("Généré le: " + new Date().toLocaleDateString('fr-FR'), margin + 70, y + 11);
    doc.text("Coordinateur: Régional HISWACA", margin + 120, y + 6);
    y += 24;

    // Section 1 : Présentation de la Plateforme
    printWrapped("1. PRÉSENTATION DE LA PLATEFORME", 13, "bold", [15, 23, 42], 7);
    y += 2;
    doc.setDrawColor(15, 23, 42); // Primary accent
    doc.setLineWidth(0.5);
    doc.line(margin, y - 4, margin + 40, y - 4);

    const introText = "Le portail numérique HISWACA est l'outil souverain centralisant la gestion, la communication et l'harmonisation pour l'ensemble des pays d'Afrique de l'Ouest engagés dans le projet. Grâce à une architecture robuste, il sécurise l'échange d'informations sensibles (double authentification 2FA obligatoire, journal d'audit de sécurité inviolable) tout en proposant des parcours de formation certifiants et des consultations populaires démocratiques.";
    printWrapped(introText, 9.5, "normal", [51, 65, 85], 5.5);
    y += 6;

    // Section 2 : Guide Opérationnel
    printWrapped("2. GUIDE OPÉRATIONNEL DES FONCTIONNALITÉS", 13, "bold", [15, 23, 42], 7);
    y += 2;
    doc.line(margin, y - 4, margin + 85, y - 4);

    features.forEach((item, index) => {
      y += 4;
      // Feature title block
      printWrapped(`${index + 1}. ${item.title}`, 11, "bold", [15, 23, 42], 6);
      
      // Feature meta
      printWrapped(`Catégorie : ${item.badge}  |  Accès Requis : ${item.roleRequired}`, 8.5, "italic", [3, 105, 161], 5);
      
      // Long desc
      printWrapped(item.longDesc, 9, "normal", [71, 85, 105], 4.5);
      y += 2;

      // Steps
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      checkSpace(5);
      doc.text("Procédure Opérationnelle :", margin, y);
      y += 5.5;

      item.steps.forEach((step, sIdx) => {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.5);
        doc.setTextColor(51, 65, 85);
        
        const prefix = `  ${sIdx + 1}.  `;
        const stepLines = doc.splitTextToSize(step, contentWidth - 10);
        stepLines.forEach((line: string, lineIdx: number) => {
          checkSpace(4.5);
          if (lineIdx === 0) {
            doc.text(prefix + line, margin, y);
          } else {
            doc.text("         " + line, margin, y);
          }
          y += 4.5;
        });
      });
      y += 2;

      // Tips
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      checkSpace(5);
      doc.text("Conseils d'expert :", margin, y);
      y += 5;

      item.tips.forEach((tip) => {
        doc.setFont("helvetica", "italic");
        doc.setFontSize(8.5);
        doc.setTextColor(100, 116, 139);
        
        const tipLines = doc.splitTextToSize(tip, contentWidth - 10);
        tipLines.forEach((line: string, lineIdx: number) => {
          checkSpace(4.5);
          if (lineIdx === 0) {
            doc.text("  •  " + line, margin, y);
          } else {
            doc.text("      " + line, margin, y);
          }
          y += 4.5;
        });
      });

      y += 4;
    });

    y += 6;

    // Section 3 : FAQ
    printWrapped("3. FOIRE AUX QUESTIONS (FAQ)", 13, "bold", [15, 23, 42], 7);
    y += 2;
    doc.line(margin, y - 4, margin + 60, y - 4);
    y += 4;

    faqItems.forEach((item) => {
      printWrapped(`Question : ${item.q}`, 9.5, "bold", [15, 23, 42], 5);
      printWrapped(`Réponse : ${item.a}`, 9, "normal", [71, 85, 105], 4.5);
      y += 4;
    });

    // Compute footers with total page numbers
    const totalPages = doc.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      
      // Footer text
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(148, 163, 184); // Slate 400
      doc.setDrawColor(226, 232, 240); // Slate 200
      doc.setLineWidth(0.2);
      doc.line(margin, 282, pageWidth - margin, 282);
      
      doc.text(`Manuel d'Utilisation Officiel HISWACA 2026`, margin, 286);
      doc.text(`Page ${i} sur ${totalPages}`, pageWidth - margin, 286, { align: "right" });
    }

    doc.save("manuel_utilisation_hiswaca_2026.pdf");
    toast.success("Téléchargement lancé ! Le manuel officiel au format PDF a été généré avec succès.");
  };

  const handlePrint = () => {
    toast.info("Si la fenêtre d'impression n'apparaît pas, assurez-vous d'avoir autorisé les fenêtres pop-up ou utilisez le bouton 'Télécharger le manuel'.");
    window.print();
  };

  if (showPrintView) {
    return (
      <div className="p-5 bg-white text-dark min-vh-100" style={{ fontFamily: '"Inter", serif' }}>
        <style dangerouslySetInnerHTML={{ __html: `
          @media print {
            body {
              background-color: #ffffff !important;
              color: #000000 !important;
            }
            .d-print-none {
              display: none !important;
            }
            .page-break-inside-avoid {
              page-break-inside: avoid !important;
              break-inside: avoid !important;
            }
            @page {
              size: A4;
              margin: 15mm;
            }
          }
        `}} />
        <div className="d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-3 border-bottom pb-4 mb-4 d-print-none">
          <div>
            <h3 className="font-weight-bold">Mode Aperçu Impression</h3>
            <p className="text-muted small mb-0">Ce document est optimisé pour être imprimé ou sauvegardé au format PDF.</p>
          </div>
          <div className="d-flex flex-column flex-sm-row gap-2 w-100 w-sm-auto">
            <button className="btn btn-outline-dark rounded-pill btn-sm font-weight-bold px-3 w-100 w-sm-auto" onClick={() => setShowPrintView(false)}>
              <i className="fa-solid fa-arrow-left me-2"></i> Retour
            </button>
            <button className="btn btn-outline-primary rounded-pill btn-sm font-weight-bold px-3 w-100 w-sm-auto" onClick={handleDownloadPDF}>
              <i className="fa-solid fa-download me-2"></i> Télécharger le fichier PDF (.pdf)
            </button>
            <button className="btn btn-primary rounded-pill btn-sm font-weight-bold px-4 shadow w-100 w-sm-auto" onClick={handlePrint}>
              <i className="fa-solid fa-print me-2"></i> Imprimer le manuel complet
            </button>
          </div>
        </div>

        {/* PRINT CONTENT HEADER */}
        <div className="text-center mb-5">
          <img
            src="https://financesao.com/wp-content/uploads/2026/02/HISWACA-e1770819554832.jpg"
            alt="Logo HISWACA"
            className="mb-3"
            style={{ height: "80px", width: "auto" }}
          />
          <h1 className="font-weight-extrabold text-uppercase text-dark tracking-tight" style={{ fontSize: "28px" }}>
            Manuel d'Utilisation Officiel
          </h1>
          <h2 className="text-muted h5 font-weight-semibold">Plateforme Intégrée de Gestion HISWACA</h2>
          <div className="my-4 border-top border-bottom py-2 max-w-md mx-auto small text-secondary">
            <span>Version de l'application : 1.3.0-stable</span>
            <span className="mx-3">|</span>
            <span>Date de publication : Juillet 2026</span>
          </div>
          <p className="text-secondary max-w-2xl mx-auto small" style={{ fontStyle: "italic" }}>
            Ce document regroupe toutes les fonctionnalités, les guides opérationnels pas à pas, les procédures de sécurité par authentification forte, et les instructions de conformité mis en place sur le portail collaboratif HISWACA.
          </p>
        </div>

        {/* SECTION 1 : INTRODUCTION */}
        <div className="mb-5">
          <h3 className="font-weight-bold border-bottom pb-2 text-primary mb-3">1. Présentation de la Plateforme</h3>
          <p className="text-secondary" style={{ fontSize: "14px", lineHeight: "1.6" }}>
            La plateforme web HISWACA est un portail institutionnel conçu pour fluidifier la collaboration, standardiser les procédures réglementaires et suivre en temps réel la conformité des pays d'Afrique de l'Ouest engagés dans le projet. Grâce à des modules hautement intégrés (messagerie synchronisée, base documentaire partagée, outil d'enquêtes démocratique, académie de e-learning et journal d'audit de sécurité), la plateforme offre un environnement souverain résilient fonctionnant aussi bien en cloud connecté qu'en stockage local autonome.
          </p>
        </div>

        {/* SECTION 2 : MODULES PAS À PAS */}
        <div className="mb-5">
          <h3 className="font-weight-bold border-bottom pb-2 text-primary mb-3">2. Guide Détaillé des Fonctionnalités</h3>
          <div className="d-flex flex-column gap-4">
            {features.map((item, index) => (
              <div key={item.id} className="p-3 border rounded-3 page-break-inside-avoid">
                <h5 className="font-weight-bold d-flex align-items-center gap-2 mb-2 text-dark">
                  <span className="badge bg-secondary text-white" style={{ fontSize: "11px" }}>{index + 1}</span>
                  {item.title}
                </h5>
                <div className="mb-2">
                  <span className="badge bg-light text-dark border me-2 small">{item.badge}</span>
                  <span className="small text-muted"><strong>Droits d'accès :</strong> {item.roleRequired}</span>
                </div>
                <p className="text-secondary small mb-3">{item.longDesc}</p>
                <h6 className="font-weight-semibold text-xs text-uppercase tracking-wider mb-2 text-dark">Procédure Opérationnelle :</h6>
                <div className="d-flex flex-column gap-2.5 mb-3">
                  {item.steps.map((step, sIdx) => (
                    <div key={sIdx} className="d-flex gap-2.5 align-items-start small">
                      <span
                        className="badge bg-primary text-white rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                        style={{ width: "20px", height: "20px", fontSize: "10px", fontWeight: "700", marginTop: "1px" }}
                      >
                        {sIdx + 1}
                      </span>
                      <span className="text-secondary">{step}</span>
                    </div>
                  ))}
                </div>
                <h6 className="font-weight-semibold text-xs text-uppercase tracking-wider mb-1 text-dark">Conseils d'expert :</h6>
                <ul className="small text-muted pl-3">
                  {item.tips.map((tip, tIdx) => (
                    <li key={tIdx} className="mb-1" style={{ fontStyle: "italic" }}>{tip}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* SECTION 3 : FAQ IMPRIMÉE */}
        <div className="mb-5">
          <h3 className="font-weight-bold border-bottom pb-2 text-primary mb-3">3. Foire Aux Questions (FAQ)</h3>
          <div className="row g-3 g-md-4">
            {faqItems.map((item, index) => (
              <div key={index} className="col-12 col-md-6">
                <div className="p-3 border rounded-3 bg-light h-100">
                  <strong className="text-dark d-block mb-1" style={{ fontSize: "14px" }}>Q : {item.q}</strong>
                  <span className="badge bg-white text-secondary border small mb-2">{item.category}</span>
                  <p className="text-secondary small mb-0" style={{ lineHeight: "1.5" }}>{item.a}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* FOOTER PRINT */}
        <div className="text-center border-top pt-4 text-muted small mt-5">
          <p>Document officiel - Usage interne confidentiel - Projet HISWACA 2026</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-100 d-flex flex-column" style={{ overflowY: "auto" }}>
      {/* HEADER SECTION */}
      <div className="p-3 p-md-4 border-bottom bg-white sticky-top z-1">
        <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3">
          <div>
            <h4 className="mb-1 font-weight-bold text-dark d-flex align-items-center gap-2">
              <i className="fa-solid fa-book-open text-primary"></i> Guide de l'Utilisateur
            </h4>
            <p className="text-secondary small mb-0">
              Manuel complet interactif référençant l'intégralité des fonctionnalités de la plateforme HISWACA.
            </p>
          </div>
          <div className="d-flex flex-column flex-sm-row gap-2 w-100 w-sm-auto">
            <button
              className="btn btn-outline-secondary btn-sm rounded-pill font-weight-bold px-3 shadow-sm d-flex align-items-center justify-content-center gap-1.5 w-100 w-sm-auto"
              onClick={() => {
                setShowPrintView(true);
                toast.info("Génération du document optimisé pour l'impression...");
              }}
            >
              <i className="fa-solid fa-print text-primary"></i>
              <span>Mode Impression</span>
            </button>
            <button
              className="btn btn-primary btn-sm rounded-pill font-weight-bold px-3 shadow-sm d-flex align-items-center justify-content-center gap-1.5 animate-pulse w-100 w-sm-auto"
              onClick={handleDownloadPDF}
            >
              <i className="fa-solid fa-file-pdf"></i>
              <span>Télécharger Manuel PDF</span>
            </button>
          </div>
        </div>
      </div>

      <div className="p-2 p-md-4 flex-grow-1 bg-light">
        <div className="row g-3 g-md-4 max-w-7xl mx-auto">
          <style dangerouslySetInnerHTML={{ __html: `
        .guide-content img {
          max-width: 100% !important;
          height: auto !important;
          border-radius: 8px;
        }
        .guide-content {
          overflow-wrap: break-word;
          word-wrap: break-word;
          word-break: break-word;
        }
      `}} />
          {/* SEARCH & FILTERS BOX */}
          <div className="col-12">
            <div className="card border-0 shadow-sm rounded-4 overflow-hidden bg-white">
              <div className="card-body p-3 p-md-4">
                <div className="d-flex align-items-center mb-3 mb-md-4">
                  <div className="bg-info bg-opacity-10 text-info rounded-3 d-flex align-items-center justify-content-center" style={{ width: "38px", height: "38px" }}>
                    <i className="fa-solid fa-compass"></i>
                  </div>
                  <h5 className="mb-0 ms-3 font-weight-bold text-dark">Navigation & Recherche</h5>
                </div>
                
                {/* Desktop View */}
                <div className="d-none d-md-flex input-group input-group-lg border rounded-4 overflow-hidden bg-white shadow-sm border-light">
                  <span className="input-group-text bg-white border-0 ps-3 text-secondary opacity-50">
                    <i className="fa-solid fa-magnifying-glass"></i>
                  </span>
                  <input
                    type="text"
                    className="form-control border-0 py-3 shadow-none text-dark"
                    style={{ fontSize: "15px" }}
                    placeholder="Rechercher une fonctionnalité (ex: '2FA', 'Quiz', 'Audit')..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  <div className="vr my-2 opacity-10" style={{ width: "1px", backgroundColor: "#e2e8f0" }}></div>
                  <select
                    className="form-select border-0 py-3 shadow-none text-dark font-weight-bold"
                    style={{ maxWidth: "300px", cursor: "pointer", fontSize: "14px", backgroundPosition: "right 1rem center" }}
                    value={selectedModule}
                    onChange={(e) => setSelectedModule(e.target.value)}
                  >
                    <option value="all">Tous les modules applicatifs</option>
                    {features.map((m) => (
                      <option key={m.id} value={m.id}>{m.title}</option>
                    ))}
                  </select>
                </div>

                {/* Mobile View: Accordion Navigation */}
                <div className="d-md-none d-flex flex-column gap-3">
                  <div className="input-group border rounded-3 overflow-hidden bg-white shadow-sm">
                    <span className="input-group-text bg-white border-0 ps-3 text-secondary opacity-50">
                      <i className="fa-solid fa-magnifying-glass"></i>
                    </span>
                    <input
                      type="text"
                      className="form-control border-0 py-2 shadow-none text-dark"
                      style={{ fontSize: "14px" }}
                      placeholder="Rechercher..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                  
                  <div className="border rounded-3 overflow-hidden shadow-sm">
                    <button 
                      className="d-flex justify-content-between align-items-center w-100 border-0 bg-light p-3 text-dark font-weight-semibold text-start"
                      onClick={() => setIsMobileNavOpen(!isMobileNavOpen)}
                    >
                      <span className="d-flex align-items-center gap-2">
                        <i className="fa-solid fa-bars text-primary"></i> 
                        {selectedModule === 'all' ? 'Tous les modules' : features.find(f => f.id === selectedModule)?.title || 'Sélectionner un module'}
                      </span>
                      <i className={`fa-solid fa-chevron-down transition-transform ${isMobileNavOpen ? "rotate-180 text-primary" : "text-secondary"}`}></i>
                    </button>
                    
                    <AnimatePresence>
                      {isMobileNavOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          style={{ overflow: "hidden" }}
                        >
                          <div className="list-group list-group-flush border-top" style={{ maxHeight: "250px", overflowY: "auto" }}>
                            <button 
                              className={`list-group-item list-group-item-action border-0 py-2.5 ${selectedModule === 'all' ? 'bg-primary bg-opacity-10 text-primary font-weight-bold' : 'text-secondary'}`} 
                              onClick={() => { setSelectedModule('all'); setIsMobileNavOpen(false); }}
                            >
                              Tous les modules
                            </button>
                            {features.map(m => (
                              <button 
                                key={m.id} 
                                className={`list-group-item list-group-item-action border-0 py-2.5 ${selectedModule === m.id ? 'bg-primary bg-opacity-10 text-primary font-weight-bold' : 'text-secondary'}`} 
                                onClick={() => { setSelectedModule(m.id); setIsMobileNavOpen(false); setActiveAccordion(m.id); }}
                              >
                                {m.title}
                              </button>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

              </div>
            </div>
          </div>

          {/* MAIN DOCUMENTATION ACCORDION & MODULE CARDS */}
          <div className="col-12 col-lg-8">
            <div className="card border-0 shadow-sm rounded-4">
              <div className="card-body p-3 p-md-4">
                <div className="d-flex flex-column flex-sm-row align-items-start align-items-sm-center justify-content-between gap-2 mb-4 pb-2 border-bottom">
                  <h5 className="font-weight-bold text-dark mb-0 d-flex align-items-center gap-2">
                    <i className="fa-solid fa-list-check text-primary"></i> Fonctionnalités de la Plateforme ({filteredFeatures.length})
                  </h5>
                  {searchQuery && (
                    <button className="btn btn-link btn-xs text-primary text-decoration-none p-0" onClick={() => setSearchQuery("")}>
                      Réinitialiser la recherche
                    </button>
                  )}
                </div>

                {filteredFeatures.length === 0 ? (
                  <div className="text-center py-5 text-muted">
                    <i className="fa-solid fa-folder-open fa-3x mb-3 text-secondary bg-opacity-10 p-3 bg-light rounded-circle"></i>
                    <p className="font-weight-semibold mb-1">Aucune fiche de fonctionnalité trouvée</p>
                    <p className="small mb-0 text-secondary">Ajustez votre recherche ou choisissez un autre filtre.</p>
                  </div>
                ) : (
                  <div className="accordion d-flex flex-column gap-3" id="guideAccordion">
                    {filteredFeatures.map((item) => {
                      const isExpanded = activeAccordion === item.id;
                      return (
                        <div
                          key={item.id}
                          className={`accordion-item border rounded-3 overflow-hidden shadow-sm transition-all ${isExpanded ? "border-primary border-opacity-30" : "border-light bg-light bg-opacity-50"}`}
                        >
                          <h2 className="accordion-header mb-0">
                            <button
                              className="d-flex align-items-center justify-content-between p-3 border-0 bg-transparent text-dark font-weight-bold shadow-none w-100"
                              type="button"
                              onClick={() => setActiveAccordion(isExpanded ? null : item.id)}
                            >
                              <div className="d-flex align-items-center gap-2.5 text-start">
                                <div className="bg-light p-2 rounded-3 d-flex align-items-center justify-content-center" style={{ width: 34, height: 34 }}>
                                  <i className={`fa-solid ${item.icon}`} style={{ fontSize: "16px" }}></i>
                                </div>
                                <div className="text-start">
                                  <span className="d-block text-sm" style={{ fontWeight: "700" }}>{item.title}</span>
                                  <div className="d-flex flex-wrap gap-1 mt-1">
                                    <span className="badge bg-light text-secondary border" style={{ fontSize: "10px" }}>{item.badge}</span>
                                    <span className="badge bg-secondary-subtle text-muted border border-opacity-10" style={{ fontSize: "10px" }}>Rôle: {item.roleRequired}</span>
                                  </div>
                                </div>
                              </div>
                              <i className={`fa-solid fa-chevron-down ms-3 transition-transform ${isExpanded ? "rotate-180 text-primary" : "text-secondary opacity-30"}`} style={{ fontSize: "9px" }}></i>
                            </button>
                          </h2>

                          <AnimatePresence initial={false}>
                            {isExpanded && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.25, ease: "easeInOut" }}
                                style={{ overflow: "hidden" }}
                              >
                                <div className="accordion-body p-3 p-md-4 border-top bg-white guide-content">
                                  <p className="text-secondary small mb-4" style={{ lineHeight: "1.6" }}>
                                    {item.longDesc}
                                  </p>

                                  <div className="bg-light p-3 rounded-3 mb-4">
                                    <h6 className="font-weight-bold text-xs text-uppercase tracking-wider text-dark mb-3">
                                      <i className="fa-solid fa-circle-play text-primary me-2"></i> Guide pas à pas (Procédure)
                                    </h6>
                                    <div className="d-flex flex-column gap-2.5">
                                      {item.steps.map((step, sIndex) => (
                                        <div key={sIndex} className="d-flex gap-3 align-items-start small">
                                          <span
                                            className="badge bg-primary text-white rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                                            style={{ width: "20px", height: "20px", fontSize: "10px", fontWeight: "700" }}
                                          >
                                            {sIndex + 1}
                                          </span>
                                          <span className="text-secondary" style={{ marginTop: "1px" }}>{step}</span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>

                                  <div>
                                    <h6 className="font-weight-bold text-xs text-uppercase tracking-wider text-dark mb-2">
                                      <i className="fa-regular fa-lightbulb text-warning me-2"></i> Conseils de productivité
                                    </h6>
                                    <ul className="mb-0 pl-3.5 text-xs text-muted d-flex flex-column gap-1.5">
                                      {item.tips.map((tip, tIndex) => (
                                        <li key={tIndex} style={{ fontStyle: "italic" }}>{tip}</li>
                                      ))}
                                    </ul>
                                  </div>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* FAQ SIDEBAR & INTERACTIVE ASSISTANT */}
          <div className="col-12 col-lg-4 d-flex flex-column gap-4">
            {/* ROLE PERMISSION MATRIX */}
            <div className="card border-0 shadow-sm rounded-4 overflow-hidden">
              <div className="card-header bg-dark text-white p-3 font-weight-bold text-sm d-flex align-items-center gap-2">
                <i className="fa-solid fa-user-lock"></i> Matrice des Droits Système (RBAC)
              </div>
              <div className="card-body p-3">
                <p className="text-secondary text-xxs mb-3">
                  Certaines actions requièrent des niveaux de sécurité spécifiques pour garantir la souveraineté des données.
                </p>
                <div className="table-responsive">
                  <table className="table table-bordered table-sm mb-0 align-middle" style={{ fontSize: "11px" }}>
                    <thead className="table-light text-center">
                      <tr>
                        <th>Fonctionnalité</th>
                        <th>User</th>
                        <th>Admin</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="font-weight-medium">Messagerie</td>
                        <td className="text-center text-success"><i className="fa-solid fa-check"></i></td>
                        <td className="text-center text-success"><i className="fa-solid fa-check"></i></td>
                      </tr>
                      <tr>
                        <td className="font-weight-medium">Ajout de documents</td>
                        <td className="text-center text-success"><i className="fa-solid fa-check"></i></td>
                        <td className="text-center text-success"><i className="fa-solid fa-check"></i></td>
                      </tr>
                      <tr>
                        <td className="font-weight-medium">Quiz & Certificats</td>
                        <td className="text-center text-success"><i className="fa-solid fa-check"></i></td>
                        <td className="text-center text-success"><i className="fa-solid fa-check"></i></td>
                      </tr>
                      <tr>
                        <td className="font-weight-medium">Changement rôles</td>
                        <td className="text-center text-danger"><i className="fa-solid fa-xmark"></i></td>
                        <td className="text-center text-success"><i className="fa-solid fa-check"></i></td>
                      </tr>
                      <tr>
                        <td className="font-weight-medium">Journal d'Audit</td>
                        <td className="text-center text-danger"><i className="fa-solid fa-xmark"></i></td>
                        <td className="text-center text-success"><i className="fa-solid fa-check"></i></td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* INTERACTIVE FAQ ASSISTANT */}
            <div className="card border-0 shadow-sm rounded-4">
              <div className="card-body p-3 p-md-4">
                <h5 className="font-weight-bold text-dark mb-2 d-flex align-items-center gap-2">
                  <i className="fa-solid fa-robot text-primary"></i> Guide Virtuel Interactif
                </h5>
                <p className="text-secondary small mb-3">
                  Cliquez sur une question courante pour recevoir une explication synthétisée instantanément.
                </p>

                <div className="d-flex flex-column gap-2 mb-3">
                  {faqItems.slice(0, 4).map((f, idx) => (
                    <button
                      key={idx}
                      className="btn btn-outline-light text-dark text-start p-2.5 rounded-3 border text-xs font-weight-semibold hover:bg-light transition-all d-flex align-items-center justify-content-between gap-2"
                      onClick={() => handleSimulateQuestionClick(f.q, f.a)}
                    >
                      <span className="text-start">{f.q}</span>
                      <i className="fa-solid fa-chevron-right text-muted flex-shrink-0" style={{ fontSize: "9px", opacity: 0.4 }}></i>
                    </button>
                  ))}
                </div>

                {simulatedAnswer && (
                  <div className="pt-2 border-top">
                    <div className="text-xxs font-weight-bold text-muted text-uppercase mb-1">Votre question :</div>
                    <p className="small text-dark font-weight-semibold mb-2 italic">"{simulatedQuestion}"</p>
                    {simulatedAnswer}
                  </div>
                )}
              </div>
            </div>

            {/* COMPLETE FAQ EXPANDED */}
            <div className="card border-0 shadow-sm rounded-4">
              <div className="card-body p-3 p-md-4">
                <h5 className="font-weight-bold text-dark mb-3 d-flex align-items-center gap-2">
                  <i className="fa-regular fa-comments text-success"></i> FAQ Complète
                </h5>
                <input
                  type="text"
                  className="form-control form-control-sm bg-light border-0 mb-3"
                  placeholder="Rechercher dans la FAQ..."
                  value={faqSearch}
                  onChange={(e) => setFaqSearch(e.target.value)}
                />

                <div className="d-flex flex-column gap-3 max-h-96" style={{ overflowY: "auto" }}>
                  {filteredFaq.length === 0 ? (
                    <small className="text-muted">Aucune réponse trouvée.</small>
                  ) : (
                    filteredFaq.map((item, idx) => (
                      <div key={idx} className="pb-2.5 border-bottom last-border-0">
                        <strong className="text-dark d-block text-xs mb-1">{item.q}</strong>
                        <span className="badge bg-light text-secondary border text-xxs mb-1.5">{item.category}</span>
                        <p className="text-muted mb-0" style={{ fontSize: "11px", lineHeight: "1.4" }}>{item.a}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
