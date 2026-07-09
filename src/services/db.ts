/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  addDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  Timestamp,
  limit,
  arrayUnion,
  increment,
} from "firebase/firestore";
import { db, hasFirebaseConfig, auth } from "./firebase";

export enum OperationType {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  GET = "get",
  WRITE = "write",
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): void {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid || null,
      email: auth?.currentUser?.email || null,
      emailVerified: auth?.currentUser?.emailVerified || null,
      isAnonymous: auth?.currentUser?.isAnonymous || null,
      tenantId: auth?.currentUser?.tenantId || null,
      providerInfo:
        auth?.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  const stringifiedError = JSON.stringify(errInfo);
  console.warn("Firestore Error: ", stringifiedError);
}

// Helper to check if Firestore is ready and has an authenticated user context
export function isFirestoreReady(): boolean {
  return !!(hasFirebaseConfig && db && auth?.currentUser);
}
import {
  UserProfile,
  Channel,
  Message,
  Announcement,
  DocumentMeta,
  DocumentVersion,
  CalendarEvent,
  ActivityLog,
  UserRole,
  SurveyRecord,
  DocumentComment,
  TypingStatus,
} from "../types";

// ==========================================
// SEED & MOCK STATE ENGINE (Offline Mode Fallback)
// ==========================================

// Initial sample users
const MOCK_USERS: UserProfile[] = [
  {
    uid: "admin-1",
    email: "admin@hiswaca.org",
    firstName: "Jean",
    lastName: "Dupont",
    role: "admin",
    teamId: "direction",
    phone: "+237 677 88 99 00",
    location: "Yaoundé, Cameroun",
    status: "online",
    avatarUrl:
      "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150",
    createdAt: new Date().toISOString(),
    lastActive: new Date().toISOString(),
  },
  {
    uid: "coord-1",
    email: "coordinateur@hiswaca.org",
    firstName: "Marie",
    lastName: "Kone",
    role: "coordinator",
    teamId: "sante-publique",
    phone: "+225 07 45 89 12",
    location: "Abidjan, Côte d'Ivoire",
    status: "online",
    avatarUrl:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150",
    createdAt: new Date().toISOString(),
    lastActive: new Date().toISOString(),
  },
  {
    uid: "super-1",
    email: "superviseur@hiswaca.org",
    firstName: "Alassane",
    lastName: "Diallo",
    role: "supervisor",
    teamId: "terrain-nord",
    phone: "+221 77 412 45 56",
    location: "Saint-Louis, Sénégal",
    status: "busy",
    avatarUrl:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150",
    createdAt: new Date().toISOString(),
    lastActive: new Date().toISOString(),
  },
  {
    uid: "invest-1",
    email: "enqueteur@hiswaca.org",
    firstName: "Amadou",
    lastName: "Sow",
    role: "field_investigator",
    teamId: "terrain-nord",
    phone: "+221 77 985 14 25",
    location: "Dakar, Sénégal",
    status: "online",
    avatarUrl:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150",
    createdAt: new Date().toISOString(),
    lastActive: new Date().toISOString(),
  },
];

// Default official channels
const MOCK_CHANNELS: Channel[] = [
  {
    id: "general",
    name: "Général",
    description: "Annonces générales et discussions globales de l'équipe",
    isPrivate: false,
    allowedRoles: [],
    createdBy: "admin-1",
    createdAt: new Date().toISOString(),
  },
  {
    id: "assistant-ia",
    name: "Assistant IA",
    description:
      "Posez vos questions méthodologiques et opérationnelles à l'intelligence artificielle du projet HISWACA",
    isPrivate: false,
    allowedRoles: [],
    createdBy: "admin-1",
    createdAt: new Date().toISOString(),
  },
  {
    id: "logistique",
    name: "Logistique",
    description:
      "Coordination des moyens de transport, matériels et approvisionnements",
    isPrivate: false,
    allowedRoles: [],
    createdBy: "admin-1",
    createdAt: new Date().toISOString(),
  },
  {
    id: "terrain",
    name: "Terrain",
    description:
      "Suivi direct de la collecte des données et réalités opérationnelles",
    isPrivate: false,
    allowedRoles: [],
    createdBy: "admin-1",
    createdAt: new Date().toISOString(),
  },
  {
    id: "formation",
    name: "Formation",
    description: "Supports pédagogiques, guides et sessions de formation",
    isPrivate: false,
    allowedRoles: [],
    createdBy: "admin-1",
    createdAt: new Date().toISOString(),
  },
  {
    id: "statistiques",
    name: "Statistiques",
    description: "Analyse des données collectées et indicateurs clés",
    isPrivate: false,
    allowedRoles: [],
    createdBy: "admin-1",
    createdAt: new Date().toISOString(),
  },
  {
    id: "rapports",
    name: "Rapports",
    description: "Soumissions et synthèses des rapports périodiques",
    isPrivate: false,
    allowedRoles: [],
    createdBy: "admin-1",
    createdAt: new Date().toISOString(),
  },
  {
    id: "urgence",
    name: "Urgence",
    description:
      "Signalement des blocages critiques nécessitant une assistance immédiate",
    isPrivate: false,
    allowedRoles: [],
    createdBy: "admin-1",
    createdAt: new Date().toISOString(),
  },
];

// Initial mock messages
const MOCK_MESSAGES: Message[] = [
  {
    id: "msg-ai-welcome",
    channelId: "assistant-ia",
    senderId: "assistant-ia-uid",
    senderName: "Assistant HISWACA IA",
    senderAvatar:
      "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150",
    content:
      "Bonjour ! Je suis l'Assistant d'Intelligence Artificielle de la plateforme HISWACA. Je suis ici pour vous accompagner et répondre à toutes vos questions concernant les protocoles d'enquête, la méthodologie de ciblage, le plan logistique 2026, ou encore le fonctionnement général de cette plateforme collaborative. Posez-moi vos questions !",
    attachments: [],
    reactions: [
      { emoji: "🤖", userIds: ["admin-1", "coord-1"] },
      { emoji: "❤️", userIds: ["invest-1"] },
    ],
    parentId: null,
    isPinned: true,
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
  },
  {
    id: "msg-1",
    channelId: "general",
    senderId: "admin-1",
    senderName: "Jean Dupont",
    senderAvatar:
      "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150",
    content:
      "Bienvenue à tous sur la nouvelle plateforme de communication interne HISWACA ! Cet espace est le vôtre pour échanger, partager vos documents et planifier vos missions de terrain.",
    attachments: [],
    reactions: [
      { emoji: "👋", userIds: ["coord-1", "super-1", "invest-1"] },
      { emoji: "🚀", userIds: ["coord-1"] },
    ],
    parentId: null,
    isPinned: true,
    createdAt: new Date(Date.now() - 3600000 * 24).toISOString(), // 1 day ago
  },
  {
    id: "msg-2",
    channelId: "general",
    senderId: "coord-1",
    senderName: "Marie Kone",
    senderAvatar:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150",
    content:
      "Merci Jean ! C'est une excellente initiative pour fluidifier les interactions entre nos différents pôles régionaux.",
    attachments: [],
    reactions: [{ emoji: "👍", userIds: ["admin-1", "invest-1"] }],
    parentId: null,
    isPinned: false,
    createdAt: new Date(Date.now() - 3600000 * 20).toISOString(),
  },
  {
    id: "msg-3",
    channelId: "terrain",
    senderId: "super-1",
    senderName: "Alassane Diallo",
    senderAvatar:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150",
    content:
      "Bonjour l'équipe ! Nous entamons aujourd'hui la phase de collecte dans la zone nord de Saint-Louis. Les terminaux mobiles ont bien été synchronisés avec le serveur central.",
    attachments: [],
    reactions: [{ emoji: "💪", userIds: ["invest-1", "coord-1"] }],
    parentId: null,
    isPinned: false,
    createdAt: new Date(Date.now() - 3600000 * 5).toISOString(), // 5 hours ago
  },
  {
    id: "msg-4",
    channelId: "terrain",
    senderId: "invest-1",
    senderName: "Amadou Sow",
    senderAvatar:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150",
    content:
      "Nous sommes actuellement en route vers le premier district. Tout est opérationnel de notre côté.",
    attachments: [],
    reactions: [{ emoji: "👌", userIds: ["super-1"] }],
    parentId: "msg-3", // Reply to msg-3
    isPinned: false,
    createdAt: new Date(Date.now() - 3600000 * 4).toISOString(), // 4 hours ago
  },
  {
    id: "msg-5",
    channelId: "logistique",
    senderId: "coord-1",
    senderName: "Marie Kone",
    senderAvatar:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150",
    content:
      "Voici le guide de déploiement et de dotation en carburant pour les véhicules de liaison.",
    attachments: [
      {
        name: "Plan_Logistique_HISWACA_2026.pdf",
        url: "#",
        type: "pdf",
        size: 1542000, // 1.5 MB
      },
    ],
    reactions: [{ emoji: "🙏", userIds: ["super-1"] }],
    parentId: null,
    isPinned: false,
    createdAt: new Date(Date.now() - 3600000 * 12).toISOString(),
  },
];

// Initial mock announcements
const MOCK_ANNOUNCEMENTS: Announcement[] = [
  {
    id: "ann-1",
    title: "Lancement officiel de la Campagne d'Enquêtes Terrain 2026",
    content:
      "Nous avons le plaisir de vous annoncer le coup d'envoi de la grande campagne annuelle de collecte de données HISWACA. Les équipes de terrain sont mobilisées sur l'ensemble des pays d'intervention. Nous rappelons à tous l'obligation de respecter strictement les protocoles sanitaires et méthodologiques détaillés dans vos guides d'enquêtes.",
    authorId: "admin-1",
    authorName: "Jean Dupont (Direction)",
    authorAvatar:
      "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150",
    attachments: [],
    isPinned: true,
    expiresAt: null,
    createdAt: new Date(Date.now() - 3600000 * 48).toISOString(), // 2 days ago
    category: "general",
    language: "fr",
    acknowledgedBy: ["admin-1", "coord-1"],
  },
  {
    id: "ann-2",
    title: "Réunion d'évaluation à mi-parcours",
    content:
      "Une visioconférence d'évaluation globale se tiendra vendredi prochain à 10h00 UTC. La présence de tous les coordinateurs régionaux et superviseurs est obligatoire. Un point d'avancement détaillé par pays sera présenté.",
    authorId: "coord-1",
    authorName: "Marie Kone (Coordination)",
    authorAvatar:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150",
    attachments: [],
    isPinned: false,
    expiresAt: new Date(Date.now() + 3600000 * 120).toISOString(),
    createdAt: new Date(Date.now() - 3600000 * 6).toISOString(), // 6 hours ago
    category: "methodology",
    language: "fr",
    acknowledgedBy: ["coord-1"],
  },
];

// Initial mock documents
const MOCK_DOCUMENTS: DocumentMeta[] = [
  {
    id: "doc-1",
    name: "Guide_Methodologique_Collecte_V3.pdf",
    category: "Formation",
    fileUrl: "#",
    fileSize: 4200000, // 4.2 MB
    fileType: "pdf",
    authorId: "admin-1",
    authorName: "Jean Dupont",
    teamId: "direction",
    createdAt: new Date(Date.now() - 3600000 * 72).toISOString(),
    commentsCount: 2,
    description:
      "Guide méthodologique complet pour la conduite des enquêtes auprès des ménages.",
  },
  {
    id: "doc-2",
    name: "Formulaire_Fiche_Incident_Terrain.docx",
    category: "Terrain",
    fileUrl: "#",
    fileSize: 450000, // 450 KB
    fileType: "docx",
    authorId: "coord-1",
    authorName: "Marie Kone",
    teamId: "sante-publique",
    createdAt: new Date(Date.now() - 3600000 * 24).toISOString(),
    commentsCount: 0,
    description:
      "Formulaire officiel à remplir en cas d'incident logistique ou de sécurité sur le terrain.",
  },
  {
    id: "doc-3",
    name: "Donnees_Echantillonnage_Global.xlsx",
    category: "Rapports",
    fileUrl: "#",
    fileSize: 12500000, // 12.5 MB
    fileType: "xlsx",
    authorId: "admin-1",
    authorName: "Jean Dupont",
    teamId: "direction",
    createdAt: new Date(Date.now() - 3600000 * 96).toISOString(),
    commentsCount: 5,
    description:
      "Matrice d'échantillonnage et ciblage géographique pour la campagne HISWACA 2026.",
  },
];

// Initial mock calendar events
const MOCK_EVENTS: CalendarEvent[] = [
  {
    id: "evt-1",
    title: "Briefing hebdomadaire de terrain",
    description:
      "Point de situation rapide avec tous les superviseurs et enquêteurs de la zone nord.",
    startDate: new Date(Date.now() + 3600000 * 2).toISOString(), // Starts in 2 hours
    endDate: new Date(Date.now() + 3600000 * 3).toISOString(),
    location: "Salle de réunion virtuelle 1",
    participants: ["superviseur@hiswaca.org", "enqueteur@hiswaca.org"],
    createdBy: "super-1",
    createdAt: new Date().toISOString(),
  },
  {
    id: "evt-2",
    title: "Formation : Recyclage sur les terminaux de collecte",
    description:
      "Session technique pratique d'utilisation de l'outil numérique de saisie.",
    startDate: new Date(Date.now() + 3600000 * 24).toISOString(), // Tomorrow
    endDate: new Date(Date.now() + 3600000 * 27).toISOString(),
    location: "Bureau National HISWACA - Dakar",
    participants: ["enqueteur@hiswaca.org", "coordinateur@hiswaca.org"],
    createdBy: "coord-1",
    createdAt: new Date().toISOString(),
  },
];

// Initial mock activity logs
const MOCK_LOGS: ActivityLog[] = [
  {
    id: "log-1",
    userId: "admin-1",
    userName: "Jean Dupont",
    userRole: "admin",
    action: "CONNEXION",
    details: "Connexion sécurisée réussie à la plateforme HISWACA.",
    createdAt: new Date(Date.now() - 3600000 * 3).toISOString(),
  },
  {
    id: "log-2",
    userId: "coord-1",
    userName: "Marie Kone",
    userRole: "coordinator",
    action: "TELEVERSEMENT_DOCUMENT",
    details:
      "Téléversement du fichier 'Formulaire_Fiche_Incident_Terrain.docx' dans la catégorie 'Terrain'.",
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
  },
];

const MOCK_SURVEYS: SurveyRecord[] = [
  {
    id: "surv-1",
    district: "Dakar Plateau",
    zone: "Nord",
    investigatorId: "invest-1",
    investigatorName: "Amadou Sow",
    householdsTargeted: 50,
    householdsSurveyed: 45,
    refusalsCount: 2,
    status: "validated",
    notes: "Campagne complétée avec un excellent taux de réponse au Plateau.",
    createdAt: new Date(Date.now() - 3600000 * 48).toISOString(),
  },
  {
    id: "surv-2",
    district: "Saint-Louis Commune",
    zone: "Nord",
    investigatorId: "invest-1",
    investigatorName: "Amadou Sow",
    householdsTargeted: 80,
    householdsSurveyed: 72,
    refusalsCount: 4,
    status: "validated",
    notes:
      "La zone nord de Saint-Louis est stable. Quelques refus liés à des absences temporaires.",
    createdAt: new Date(Date.now() - 3600000 * 24).toISOString(),
  },
  {
    id: "surv-3",
    district: "Ziguinchor Ville",
    zone: "Sud",
    investigatorId: "invest-1",
    investigatorName: "Amadou Sow",
    householdsTargeted: 60,
    householdsSurveyed: 42,
    refusalsCount: 6,
    status: "pending",
    notes:
      "Collecte en cours. Climat pluvieux ralentissant légèrement la progression.",
    createdAt: new Date(Date.now() - 3600000 * 4).toISOString(),
  },
  {
    id: "surv-4",
    district: "Tambacounda Est",
    zone: "Est",
    investigatorId: "super-1",
    investigatorName: "Alassane Diallo",
    householdsTargeted: 100,
    householdsSurveyed: 85,
    refusalsCount: 10,
    status: "pending",
    notes:
      "Supervision directe effectuée. Les enquêteurs de Tamba font face à de grandes distances inter-ménages.",
    createdAt: new Date(Date.now() - 3600000 * 8).toISOString(),
  },
  {
    id: "surv-5",
    district: "Thiès Est",
    zone: "Ouest",
    investigatorId: "invest-1",
    investigatorName: "Amadou Sow",
    householdsTargeted: 40,
    householdsSurveyed: 38,
    refusalsCount: 1,
    status: "validated",
    notes: "Excellente réactivité des ménages de Thiès.",
    createdAt: new Date(Date.now() - 3600000 * 36).toISOString(),
  },
];

// Helper to load or initialize LocalStorage simulated collections
const loadLocalState = <T>(key: string, initialData: T[]): T[] => {
  const data = localStorage.getItem(`hiswaca_${key}`);
  if (!data) {
    localStorage.setItem(`hiswaca_${key}`, JSON.stringify(initialData));
    return initialData;
  }
  return JSON.parse(data);
};

const saveLocalState = <T>(key: string, data: T[]) => {
  localStorage.setItem(`hiswaca_${key}`, JSON.stringify(data));
};

// ==========================================
// DB SERVICE METHODS (Dual Engine: Firestore vs Mock State)
// ==========================================

export const dbService = {
  // --- USERS SECTION ---
  async getUserProfile(uid: string): Promise<UserProfile | null> {
    if (isFirestoreReady()) {
      try {
        const userDoc = await getDoc(doc(db, "users", uid));
        if (userDoc.exists()) {
          return userDoc.data() as UserProfile;
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${uid}`);
      }
    }
    // Mock Fallback
    const users = loadLocalState<UserProfile>("users", MOCK_USERS);
    return users.find((u) => u.uid === uid) || null;
  },

  subscribeToUserProfile(
    uid: string,
    callback: (profile: UserProfile | null) => void,
  ): () => void {
    if (isFirestoreReady()) {
      try {
        return onSnapshot(
          doc(db, "users", uid),
          (docSnap) => {
            if (docSnap.exists()) {
              callback(docSnap.data() as UserProfile);
            } else {
              callback(null);
            }
          },
          (err) => {
            console.warn("Error subscribing to user profile:", err);
          },
        );
      } catch (err) {
        console.warn("Failed to setup profile subscription:", err);
      }
    }

    // Mock Fallback
    let lastSerialized = "";
    const interval = setInterval(() => {
      const users = loadLocalState<UserProfile>("users", MOCK_USERS);
      const user = users.find((u) => u.uid === uid) || null;
      const serialized = JSON.stringify(user);
      if (serialized !== lastSerialized) {
        lastSerialized = serialized;
        callback(user);
      }
    }, 1000);

    const initialUsers = loadLocalState<UserProfile>("users", MOCK_USERS);
    const initialUser = initialUsers.find((u) => u.uid === uid) || null;
    lastSerialized = JSON.stringify(initialUser);
    callback(initialUser);

    return () => clearInterval(interval);
  },

  async saveUserProfile(profile: UserProfile): Promise<void> {
    const cleanProfile = { ...profile };
    Object.keys(cleanProfile).forEach((key) => {
      if ((cleanProfile as any)[key] === undefined) {
        delete (cleanProfile as any)[key];
      }
    });

    if (isFirestoreReady()) {
      try {
        await setDoc(doc(db, "users", cleanProfile.uid), cleanProfile);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${cleanProfile.uid}`);
      }
    }
    // Mock Fallback
    const users = loadLocalState<UserProfile>("users", MOCK_USERS);
    const index = users.findIndex((u) => u.uid === profile.uid);
    if (index >= 0) {
      users[index] = profile;
    } else {
      users.push(profile);
    }
    saveLocalState("users", users);
  },

  async getAllUsers(): Promise<UserProfile[]> {
    let allUsers: UserProfile[] = [];
    if (isFirestoreReady()) {
      try {
        const q = query(collection(db, "users"), orderBy("lastName", "asc"));
        const snapshots = await getDocs(q);
        allUsers = snapshots.docs.map((d) => d.data() as UserProfile);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, "users");
      }
    } else {
      allUsers = loadLocalState<UserProfile>("users", MOCK_USERS);
    }

    // Deduplicate by email: prefer actual Firebase UIDs over temporary 'user_' ones
    const deduplicated = allUsers.reduce((acc, user) => {
      const emailLower = user.email.toLowerCase();
      const existing = acc.find((u) => u.email.toLowerCase() === emailLower);
      if (existing) {
        // If the existing one is a temporary UID and the new one is not, replace it
        if (existing.uid.startsWith("user_") && !user.uid.startsWith("user_")) {
          return acc.map((u) => (u.uid === existing.uid ? user : u));
        }
        return acc;
      }
      acc.push(user);
      return acc;
    }, [] as UserProfile[]);

    return deduplicated;
  },

  async deleteUserProfile(uid: string): Promise<void> {
    if (isFirestoreReady()) {
      try {
        await deleteDoc(doc(db, "users", uid));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${uid}`);
      }
    }
    // Mock Fallback
    const users = loadLocalState<UserProfile>("users", MOCK_USERS);
    const updated = users.filter((u) => u.uid !== uid);
    saveLocalState("users", updated);
  },

  subscribeToUsers(callback: (users: UserProfile[]) => void): () => void {
    if (isFirestoreReady()) {
      try {
        const q = query(collection(db, "users"), orderBy("lastName", "asc"));
        return onSnapshot(
          q,
          (snapshot) => {
            const list = snapshot.docs.map((d) => d.data() as UserProfile);
            callback(list);
          },
          (err) => {
            console.warn("Error subscribing to users:", err);
          },
        );
      } catch (err) {
        console.warn("Error setting up users subscription:", err);
      }
    }

    // Mock Fallback
    let lastSerialized = "";
    const interval = setInterval(() => {
      const users = loadLocalState<UserProfile>("users", MOCK_USERS);
      const serialized = JSON.stringify(users);
      if (serialized !== lastSerialized) {
        lastSerialized = serialized;
        callback(users);
      }
    }, 2000);

    const initialUsers = loadLocalState<UserProfile>("users", MOCK_USERS);
    lastSerialized = JSON.stringify(initialUsers);
    callback(initialUsers);

    return () => clearInterval(interval);
  },

  async updateUserStatus(
    uid: string,
    status: "online" | "offline" | "busy",
  ): Promise<void> {
    if (isFirestoreReady()) {
      try {
        await updateDoc(doc(db, "users", uid), {
          status,
          lastActive: Timestamp.now(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }
    }
    // Mock Fallback
    const users = loadLocalState<UserProfile>("users", MOCK_USERS);
    const index = users.findIndex((u) => u.uid === uid);
    if (index >= 0) {
      users[index].status = status;
      users[index].lastActive = new Date().toISOString();
      saveLocalState("users", users);
    }
  },

  // --- CHANNELS SECTION ---
  async getChannels(): Promise<Channel[]> {
    let list: Channel[] = [];
    if (isFirestoreReady()) {
      try {
        const snapshots = await getDocs(collection(db, "channels"));
        list = snapshots.docs.map((d) => d.data() as Channel);
      } catch (err) {
        console.warn("Error reading channels from Firestore:", err);
      }
    } else {
      list = loadLocalState<Channel>("channels", MOCK_CHANNELS);
    }
    // Deduplicate list by id to guarantee unique keys
    return list.filter(
      (chan, index, self) => self.findIndex((c) => c.id === chan.id) === index,
    );
  },

  subscribeToChannels(callback: (channels: Channel[]) => void): () => void {
    if (isFirestoreReady()) {
      try {
        const q = query(collection(db, "channels"), orderBy("createdAt", "asc"));
        return onSnapshot(
          q,
          (snapshot) => {
            const list = snapshot.docs.map((d) => d.data() as Channel);
            callback(list);
          },
          (err) => {
            console.warn("Error subscribing to channels:", err);
          },
        );
      } catch (err) {
        console.warn("Error setting up channels subscription:", err);
      }
    }

    // Mock Fallback
    let lastSerialized = "";
    const interval = setInterval(() => {
      const channels = loadLocalState<Channel>("channels", MOCK_CHANNELS);
      const serialized = JSON.stringify(channels);
      if (serialized !== lastSerialized) {
        lastSerialized = serialized;
        callback(channels);
      }
    }, 1000);

    const initialChannels = loadLocalState<Channel>("channels", MOCK_CHANNELS);
    lastSerialized = JSON.stringify(initialChannels);
    callback(initialChannels);

    return () => clearInterval(interval);
  },

  async createChannel(channel: Channel): Promise<void> {
    if (isFirestoreReady()) {
      try {
        await setDoc(doc(db, "channels", channel.id), channel);
      } catch (err) {
        console.warn(
          "Error creating channel in Firestore, falling back to LocalStorage:",
          err,
        );
      }
    }
    // Mock Fallback
    const channels = loadLocalState<Channel>("channels", MOCK_CHANNELS);
    const existingIndex = channels.findIndex((c) => c.id === channel.id);
    if (existingIndex >= 0) {
      channels[existingIndex] = channel;
    } else {
      channels.push(channel);
    }
    saveLocalState("channels", channels);
  },

  // --- MESSAGES SECTION (Realtime Capable) ---
  subscribeToLatestMessage(callback: (message: Message) => void): () => void {
    if (isFirestoreReady()) {
      try {
        let isInitial = true;
        const q = query(
          collection(db, "messages"),
          orderBy("createdAt", "desc"),
          limit(1),
        );
        return onSnapshot(
          q,
          (snapshot) => {
            snapshot.docChanges().forEach((change) => {
              if (change.type === "added") {
                if (!isInitial) {
                  callback(change.doc.data() as Message);
                }
              }
            });
            isInitial = false;
          },
          (err) => {
            console.warn("Error subscribing to latest message:", err);
          },
        );
      } catch (err) {
        console.warn("Error setting up latest message subscription:", err);
      }
    }

    // Mock Fallback
    let lastId = "";
    const initialMessages = loadLocalState<Message>("messages", MOCK_MESSAGES);
    if (initialMessages.length > 0) {
      lastId = initialMessages.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      )[0].id;
    }

    const interval = setInterval(() => {
      const messages = loadLocalState<Message>("messages", MOCK_MESSAGES);
      if (messages.length > 0) {
        const latest = messages.sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        )[0];
        if (latest && latest.id !== lastId) {
          lastId = latest.id;
          callback(latest);
        }
      }
    }, 1000);
    return () => clearInterval(interval);
  },

  subscribeToMessages(
    channelId: string,
    callback: (messages: Message[]) => void,
  ): () => void {
    if (isFirestoreReady()) {
      try {
        const q = query(
          collection(db, "messages"),
          where("channelId", "==", channelId),
        );
        return onSnapshot(
          q,
          (snapshot) => {
            let messages = snapshot.docs.map((d) => d.data() as Message);
            messages = messages.sort(
              (a, b) =>
                new Date(a.createdAt).getTime() -
                new Date(b.createdAt).getTime(),
            );
            callback(messages);
          },
          (err) => {
            console.warn("Error subscribing to Firestore messages:", err);
          },
        );
      } catch (err) {
        console.warn("Error setting up message subscription:", err);
      }
    }

    // Mock Fallback: Setup simulated interval emitter to simulate real-time sync with localStorage
    let lastSerialized = "";
    const interval = setInterval(() => {
      const messages = loadLocalState<Message>("messages", MOCK_MESSAGES);
      const filtered = messages.filter((m) => m.channelId === channelId);
      const serialized = JSON.stringify(filtered);
      if (serialized !== lastSerialized) {
        lastSerialized = serialized;
        callback(filtered);
      }
    }, 1000);

    // Immediately trigger first callback
    const initialMessages = loadLocalState<Message>("messages", MOCK_MESSAGES);
    const initialFiltered = initialMessages.filter(
      (m) => m.channelId === channelId,
    );
    lastSerialized = JSON.stringify(initialFiltered);
    callback(initialFiltered);

    return () => clearInterval(interval);
  },

  subscribeToAllMessages(
    callback: (messages: Message[]) => void,
  ): () => void {
    if (isFirestoreReady()) {
      try {
        const q = collection(db, "messages");
        return onSnapshot(
          q,
          (snapshot) => {
            const messages = snapshot.docs.map((d) => d.data() as Message);
            callback(messages);
          },
          (err) => {
            console.warn("Error subscribing to all Firestore messages:", err);
          },
        );
      } catch (err) {
        console.warn("Error setting up all messages subscription:", err);
      }
    }

    // Mock Fallback
    let lastSerialized = "";
    const interval = setInterval(() => {
      const messages = loadLocalState<Message>("messages", MOCK_MESSAGES);
      const serialized = JSON.stringify(messages);
      if (serialized !== lastSerialized) {
        lastSerialized = serialized;
        callback(messages);
      }
    }, 1000);

    const initialMessages = loadLocalState<Message>("messages", MOCK_MESSAGES);
    lastSerialized = JSON.stringify(initialMessages);
    callback(initialMessages);

    return () => clearInterval(interval);
  },

  async sendMessage(message: Message): Promise<void> {
    if (!message.readBy) {
      message.readBy = [message.senderId];
    }
    if (isFirestoreReady()) {
      try {
        await setDoc(doc(db, "messages", message.id), message);
      } catch (err) {
        console.warn(
          "Error saving message to Firestore, falling back to LocalStorage:",
          err,
        );
      }
    }
    // Mock Fallback
    const messages = loadLocalState<Message>("messages", MOCK_MESSAGES);
    messages.push(message);
    saveLocalState("messages", messages);

    // AI Assistant background hook (DISABLED by user request to disable automatic messages in chat)
    /*
    if (
      message.channelId === "assistant-ia" &&
      message.senderId !== "assistant-ia-uid"
    ) {
      setTimeout(async () => {
        try {
          const res = await fetch("/api/chat-ai", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              prompt: message.content,
              context: `Discussion en cours. L'expéditeur du message est ${message.senderName}.`,
            }),
          });
          const data = await res.json();
          const aiResponseText =
            data.response ||
            "Désolé, je rencontre une difficulté pour me connecter à mon service d'intelligence artificielle.";

          const aiMessage: Message = {
            id: "msg_" + Math.random().toString(36).substring(2, 11),
            channelId: "assistant-ia",
            senderId: "assistant-ia-uid",
            senderName: "Assistant HISWACA IA",
            senderAvatar:
              "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150",
            content: aiResponseText,
            attachments: [],
            reactions: [],
            parentId: message.id, // Threaded reply to the user's message
            isPinned: false,
            createdAt: new Date().toISOString(),
            readBy: ["assistant-ia-uid"],
          };

          if (isFirestoreReady()) {
            try {
              await setDoc(doc(db, "messages", aiMessage.id), aiMessage);
            } catch (err) {
              console.warn(
                "Error saving AI message to Firestore, falling back to LocalStorage:",
                err,
              );
            }
          }

          const updatedMessages = loadLocalState<Message>(
            "messages",
            MOCK_MESSAGES,
          );
          updatedMessages.push(aiMessage);
          saveLocalState("messages", updatedMessages);
        } catch (err) {
          console.warn("Failed to generate AI response:", err);
        }
      }, 1000);
    }
    */
  },

  async markMessageAsRead(messageId: string, userId: string): Promise<void> {
    if (isFirestoreReady()) {
      try {
        const docRef = doc(db, "messages", messageId);
        await updateDoc(docRef, {
          readBy: arrayUnion(userId)
        });
      } catch (err) {
        console.warn("Error marking message as read in Firestore:", err);
        handleFirestoreError(err, OperationType.UPDATE, `messages/${messageId}`);
      }
    }
    // Mock Fallback
    const messages = loadLocalState<Message>("messages", MOCK_MESSAGES);
    const index = messages.findIndex((m) => m.id === messageId);
    if (index !== -1) {
      const readBy = messages[index].readBy || [];
      if (!readBy.includes(userId)) {
        messages[index].readBy = [...readBy, userId];
        saveLocalState("messages", messages);
      }
    }
  },

  async addReaction(
    messageId: string,
    emoji: string,
    userId: string,
  ): Promise<void> {
    if (isFirestoreReady()) {
      try {
        // Advanced reaction logic on Firestore
        const docRef = doc(db, "messages", messageId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const msgData = docSnap.data() as Message;
          const reactions = [...(msgData.reactions || [])];
          const reactionIndex = reactions.findIndex((r) => r.emoji === emoji);

          if (reactionIndex >= 0) {
            if (!reactions[reactionIndex].userIds.includes(userId)) {
              reactions[reactionIndex].userIds.push(userId);
            } else {
              // Toggle: remove if already present
              reactions[reactionIndex].userIds = reactions[
                reactionIndex
              ].userIds.filter((id) => id !== userId);
            }
          } else {
            reactions.push({ emoji, userIds: [userId] });
          }
          await updateDoc(docRef, { reactions });
        }
      } catch (err) {
        console.warn(
          "Error adding reaction in Firestore, falling back to LocalStorage:",
          err,
        );
        handleFirestoreError(err, OperationType.UPDATE, `messages/${messageId}`);
      }
    }
    // Mock Fallback
    const messages = loadLocalState<Message>("messages", MOCK_MESSAGES);
    const msgIndex = messages.findIndex((m) => m.id === messageId);
    if (msgIndex >= 0) {
      const msg = messages[msgIndex];
      const reactions = [...(msg.reactions || [])];
      const reactionIndex = reactions.findIndex((r) => r.emoji === emoji);

      if (reactionIndex >= 0) {
        if (!reactions[reactionIndex].userIds.includes(userId)) {
          reactions[reactionIndex].userIds.push(userId);
        } else {
          reactions[reactionIndex].userIds = reactions[
            reactionIndex
          ].userIds.filter((id) => id !== userId);
        }
      } else {
        reactions.push({ emoji, userIds: [userId] });
      }
      messages[msgIndex].reactions = reactions.filter(
        (r) => r.userIds.length > 0,
      );
      saveLocalState("messages", messages);
    }
  },

  async togglePinMessage(messageId: string): Promise<void> {
    if (isFirestoreReady()) {
      try {
        const docRef = doc(db, "messages", messageId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const msgData = docSnap.data() as Message;
          const isPinned = !msgData.isPinned;
          await updateDoc(docRef, { isPinned });
        }
      } catch (err) {
        console.warn("Error pinning message in Firestore, falling back to LocalStorage:", err);
        handleFirestoreError(err, OperationType.UPDATE, `messages/${messageId}`);
      }
    }
    // Mock Fallback
    const messages = loadLocalState<Message>("messages", MOCK_MESSAGES);
    const msgIndex = messages.findIndex((m) => m.id === messageId);
    if (msgIndex >= 0) {
      messages[msgIndex].isPinned = !messages[msgIndex].isPinned;
      saveLocalState("messages", messages);
    }
  },

  // --- ANNOUNCEMENTS SECTION ---
  subscribeToLatestAnnouncement(
    callback: (announcement: Announcement) => void,
  ): () => void {
    if (isFirestoreReady()) {
      try {
        let isInitial = true;
        const q = query(
          collection(db, "announcements"),
          orderBy("createdAt", "desc"),
          limit(1),
        );
        return onSnapshot(
          q,
          (snapshot) => {
            snapshot.docChanges().forEach((change) => {
              if (change.type === "added") {
                if (!isInitial) {
                  callback(change.doc.data() as Announcement);
                }
              }
            });
            isInitial = false;
          },
          (err) => {
            console.warn("Error subscribing to latest announcement:", err);
          },
        );
      } catch (err) {
        console.warn(
          "Error setting up latest announcement subscription:",
          err,
        );
      }
    }

    // Mock Fallback
    let lastId = "";
    const initialAnns = loadLocalState<Announcement>(
      "announcements",
      MOCK_ANNOUNCEMENTS,
    );
    if (initialAnns.length > 0) {
      lastId = initialAnns.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      )[0].id;
    }

    const interval = setInterval(() => {
      const announcements = loadLocalState<Announcement>(
        "announcements",
        MOCK_ANNOUNCEMENTS,
      );
      if (announcements.length > 0) {
        const latest = announcements.sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        )[0];
        if (latest && latest.id !== lastId) {
          lastId = latest.id;
          callback(latest);
        }
      }
    }, 1000);
    return () => clearInterval(interval);
  },

  async getAnnouncements(): Promise<Announcement[]> {
    if (isFirestoreReady()) {
      try {
        const q = query(
          collection(db, "announcements"),
          orderBy("createdAt", "desc"),
        );
        const snapshots = await getDocs(q);
        return snapshots.docs.map((d) => d.data() as Announcement);
      } catch (err) {
        console.warn("Error reading announcements from Firestore:", err);
      }
    }
    return loadLocalState<Announcement>("announcements", MOCK_ANNOUNCEMENTS);
  },

  subscribeToAnnouncements(
    callback: (announcements: Announcement[]) => void,
  ): () => void {
    if (isFirestoreReady()) {
      try {
        const q = query(
          collection(db, "announcements"),
          orderBy("createdAt", "desc"),
        );
        return onSnapshot(
          q,
          (snapshot) => {
            const list = snapshot.docs.map((d) => d.data() as Announcement);
            callback(list);
          },
          (err) => {
            console.warn("Error subscribing to announcements:", err);
          },
        );
      } catch (err) {
        console.warn("Error setting up announcements subscription:", err);
      }
    }

    // Mock Fallback
    let lastSerialized = "";
    const interval = setInterval(() => {
      const announcements = loadLocalState<Announcement>(
        "announcements",
        MOCK_ANNOUNCEMENTS,
      );
      const sorted = announcements.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
      const serialized = JSON.stringify(sorted);
      if (serialized !== lastSerialized) {
        lastSerialized = serialized;
        callback(sorted);
      }
    }, 1000);

    const initialAnns = loadLocalState<Announcement>(
      "announcements",
      MOCK_ANNOUNCEMENTS,
    );
    const sortedInitial = initialAnns.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
    lastSerialized = JSON.stringify(sortedInitial);
    callback(sortedInitial);

    return () => clearInterval(interval);
  },

  async publishAnnouncement(announcement: Announcement): Promise<void> {
    if (isFirestoreReady()) {
      try {
        await setDoc(doc(db, "announcements", announcement.id), announcement);
      } catch (err) {
        console.warn(
          "Error publishing announcement to Firestore, falling back to LocalStorage:",
          err,
        );
      }
    }
    // Mock Fallback
    const announcements = loadLocalState<Announcement>(
      "announcements",
      MOCK_ANNOUNCEMENTS,
    );
    const existingIndex = announcements.findIndex((a) => a.id === announcement.id);
    if (existingIndex >= 0) {
      announcements[existingIndex] = announcement;
    } else {
      announcements.unshift(announcement); // Put on top
    }
    saveLocalState("announcements", announcements);
  },

  async updateAnnouncement(announcement: Announcement): Promise<void> {
    const updatedAnn = {
      ...announcement,
      updatedAt: new Date().toISOString()
    };
    
    if (isFirestoreReady()) {
      try {
        await updateDoc(doc(db, "announcements", announcement.id), { ...updatedAnn });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `announcements/${announcement.id}`);
      }
    }
    // Mock Fallback
    const announcements = loadLocalState<Announcement>("announcements", MOCK_ANNOUNCEMENTS);
    const index = announcements.findIndex((a) => a.id === announcement.id);
    if (index >= 0) {
      announcements[index] = updatedAnn;
      saveLocalState("announcements", announcements);
    }
  },

  async deleteAnnouncement(announcementId: string): Promise<void> {
    if (isFirestoreReady()) {
      try {
        await deleteDoc(doc(db, "announcements", announcementId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `announcements/${announcementId}`);
      }
    }
    // Mock Fallback
    const announcements = loadLocalState<Announcement>("announcements", MOCK_ANNOUNCEMENTS);
    const updated = announcements.filter((a) => a.id !== announcementId);
    saveLocalState("announcements", updated);
  },

  async acknowledgeAnnouncement(
    announcementId: string,
    userId: string,
  ): Promise<void> {
    if (isFirestoreReady()) {
      try {
        const ref = doc(db, "announcements", announcementId);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          const data = snap.data() as Announcement;
          const acknowledgedBy = data.acknowledgedBy || [];
          if (!acknowledgedBy.includes(userId)) {
            acknowledgedBy.push(userId);
            await updateDoc(ref, { acknowledgedBy });
          }
        }
      } catch (err) {
        console.warn("Error acknowledging announcement in Firestore:", err);
      }
    }
    const announcements = loadLocalState<Announcement>(
      "announcements",
      MOCK_ANNOUNCEMENTS,
    );
    const existing = announcements.find((a) => a.id === announcementId);
    if (existing) {
      if (!existing.acknowledgedBy) existing.acknowledgedBy = [];
      if (!existing.acknowledgedBy.includes(userId)) {
        existing.acknowledgedBy.push(userId);
      }
      saveLocalState("announcements", announcements);
    }
  },

  // --- DOCUMENTS SECTION ---
  subscribeToLatestDocument(
    callback: (document: DocumentMeta) => void,
  ): () => void {
    if (isFirestoreReady()) {
      try {
        let isInitial = true;
        const q = query(
          collection(db, "documents"),
          orderBy("createdAt", "desc"),
          limit(1),
        );
        return onSnapshot(
          q,
          (snapshot) => {
            snapshot.docChanges().forEach((change) => {
              if (change.type === "added") {
                if (!isInitial) {
                  callback(change.doc.data() as DocumentMeta);
                }
              }
            });
            isInitial = false;
          },
          (err) => {
            console.warn("Error subscribing to latest document:", err);
          },
        );
      } catch (err) {
        console.warn("Error setting up latest document subscription:", err);
      }
    }

    // Mock Fallback
    let lastId = "";
    const initialDocs = loadLocalState<DocumentMeta>(
      "documents",
      MOCK_DOCUMENTS,
    );
    if (initialDocs.length > 0) {
      lastId = initialDocs.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      )[0].id;
    }

    const interval = setInterval(() => {
      const documents = loadLocalState<DocumentMeta>(
        "documents",
        MOCK_DOCUMENTS,
      );
      if (documents.length > 0) {
        const latest = documents.sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        )[0];
        if (latest && latest.id !== lastId) {
          lastId = latest.id;
          callback(latest);
        }
      }
    }, 1000);
    return () => clearInterval(interval);
  },

  async getDocuments(): Promise<DocumentMeta[]> {
    if (isFirestoreReady()) {
      try {
        const q = query(
          collection(db, "documents"),
          orderBy("createdAt", "desc"),
        );
        const snapshots = await getDocs(q);
        return snapshots.docs.map((d) => d.data() as DocumentMeta);
      } catch (err) {
        console.warn("Error reading documents metadata from Firestore:", err);
      }
    }
    return loadLocalState<DocumentMeta>("documents", MOCK_DOCUMENTS);
  },

  subscribeToDocuments(
    callback: (documents: DocumentMeta[]) => void,
  ): () => void {
    if (isFirestoreReady()) {
      try {
        const q = query(
          collection(db, "documents"),
          orderBy("createdAt", "desc"),
        );
        return onSnapshot(
          q,
          (snapshot) => {
            const list = snapshot.docs.map((d) => d.data() as DocumentMeta);
            callback(list);
          },
          (err) => {
            console.warn("Error subscribing to documents:", err);
          },
        );
      } catch (err) {
        console.warn("Error setting up documents subscription:", err);
      }
    }

    // Mock Fallback
    let lastSerialized = "";
    const interval = setInterval(() => {
      const documents = loadLocalState<DocumentMeta>(
        "documents",
        MOCK_DOCUMENTS,
      );
      const sorted = documents.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
      const serialized = JSON.stringify(sorted);
      if (serialized !== lastSerialized) {
        lastSerialized = serialized;
        callback(sorted);
      }
    }, 1000);

    const initialDocs = loadLocalState<DocumentMeta>(
      "documents",
      MOCK_DOCUMENTS,
    );
    const sortedInitial = initialDocs.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
    lastSerialized = JSON.stringify(sortedInitial);
    callback(sortedInitial);

    return () => clearInterval(interval);
  },

  async addDocument(document: DocumentMeta): Promise<void> {
    if (isFirestoreReady()) {
      try {
        await setDoc(doc(db, "documents", document.id), document);
      } catch (err) {
        console.warn(
          "Error saving document metadata to Firestore, falling back to LocalStorage:",
          err,
        );
      }
    }
    // Mock Fallback
    const documents = loadLocalState<DocumentMeta>("documents", MOCK_DOCUMENTS);
    const existingIndex = documents.findIndex((d) => d.id === document.id);
    if (existingIndex >= 0) {
      documents[existingIndex] = document;
    } else {
      documents.unshift(document);
    }
    saveLocalState("documents", documents);
  },

  async deleteDocument(id: string): Promise<void> {
    if (isFirestoreReady()) {
      try {
        // On Firestore, delete the metadata
        // In actual production, file deletion on Storage would also be triggered
        // But deleting doc is first step
        await deleteDoc(doc(db, "documents", id));
      } catch (err) {
        console.warn("Error deleting document from Firestore:", err);
      }
    }
    const documents = loadLocalState<DocumentMeta>("documents", MOCK_DOCUMENTS);
    const updated = documents.filter((d) => d.id !== id);
    saveLocalState("documents", updated);
  },

  async addDocumentVersion(docId: string, version: DocumentVersion): Promise<void> {
    const documents = loadLocalState<DocumentMeta>("documents", MOCK_DOCUMENTS);
    const docIndex = documents.findIndex((d) => d.id === docId);
    
    if (docIndex === -1) return;
    
    const docMeta = documents[docIndex];
    if (!docMeta.versions) {
      // If no versions exist yet, create the first version from current state
      docMeta.versions = [{
        id: "v1_" + docMeta.id,
        versionNumber: 1,
        fileUrl: docMeta.fileUrl,
        fileSize: docMeta.fileSize,
        fileType: docMeta.fileType,
        uploadedAt: docMeta.createdAt,
        uploadedBy: docMeta.authorId,
        authorName: docMeta.authorName,
        changeLog: "Version initiale"
      }];
      docMeta.currentVersionNumber = 1;
    }
    
    // Add new version
    docMeta.versions.push(version);
    docMeta.fileUrl = version.fileUrl;
    docMeta.fileSize = version.fileSize;
    docMeta.fileType = version.fileType;
    docMeta.currentVersionNumber = version.versionNumber;
    
    if (isFirestoreReady()) {
      try {
        const { DocumentReference } = await import("firebase/firestore");
        await updateDoc(doc(db, "documents", docId), {
           fileUrl: version.fileUrl,
           fileSize: version.fileSize,
           fileType: version.fileType,
           currentVersionNumber: version.versionNumber,
           versions: docMeta.versions
        });
      } catch (err) {
        console.warn("Error updating document version in Firestore:", err);
      }
    }
    
    saveLocalState("documents", documents);
  },

  subscribeToDocumentComments(
    docId: string,
    callback: (comments: DocumentComment[]) => void,
  ): () => void {
    if (isFirestoreReady()) {
      try {
        const q = query(
          collection(db, "document_comments"),
          where("docId", "==", docId),
          orderBy("createdAt", "asc"),
        );
        return onSnapshot(
          q,
          (snapshot) => {
            const list = snapshot.docs.map((d) => d.data() as DocumentComment);
            callback(list);
          },
          (err) => {
            console.warn("Error subscribing to document comments:", err);
          },
        );
      } catch (err) {
        console.warn("Error setting up document comments subscription:", err);
      }
    }

    // Mock Fallback (only if Firestore not ready or failed to setup)
    console.log("Using Mock Fallback for document comments subscription");
    let lastSerialized = "";
    const interval = setInterval(() => {
      const allComments = loadLocalState<DocumentComment>(
        "document_comments",
        [],
      );
      const filtered = allComments.filter((c) => c.docId === docId);
      const serialized = JSON.stringify(filtered);
      if (serialized !== lastSerialized) {
        lastSerialized = serialized;
        callback(filtered);
      }
    }, 1000);

    const initial = loadLocalState<DocumentComment>("document_comments", []);
    const filteredInitial = initial.filter((c) => c.docId === docId);
    lastSerialized = JSON.stringify(filteredInitial);
    callback(filteredInitial);

    return () => clearInterval(interval);
  },

  async addDocumentComment(comment: DocumentComment): Promise<void> {
    // 1. Always sync with Mock first for immediate local UI responsiveness
    const comments = loadLocalState<DocumentComment>("document_comments", []);
    comments.push(comment);
    saveLocalState("document_comments", comments);

    const documents = loadLocalState<DocumentMeta>("documents", MOCK_DOCUMENTS);
    const docIdx = documents.findIndex((d) => d.id === comment.docId);
    if (docIdx >= 0) {
      documents[docIdx].commentsCount = (documents[docIdx].commentsCount || 0) + 1;
      saveLocalState("documents", documents);
    }

    if (isFirestoreReady()) {
      const commentPath = "document_comments";
      try {
        const commentRef = doc(db!, commentPath, comment.id);
        await setDoc(commentRef, comment);
        
        // Try to update the document's comment count in Firestore (non-blocking)
        const docPath = "documents";
        try {
          const docRef = doc(db!, docPath, comment.docId);
          await updateDoc(docRef, {
            commentsCount: increment(1),
          });
        } catch (countErr) {
          console.warn("[Firestore] Non-fatal error updating document count:", countErr);
        }
      } catch (err: any) {
        handleFirestoreError(err, OperationType.WRITE, `${commentPath}/${comment.id}`);
        throw err;
      }
    }
  },

  // --- CALENDAR EVENTS ---
  subscribeToLatestEvent(callback: (event: CalendarEvent) => void): () => void {
    if (isFirestoreReady()) {
      try {
        let isInitial = true;
        const q = query(
          collection(db, "events"),
          orderBy("createdAt", "desc"),
          limit(1),
        );
        return onSnapshot(
          q,
          (snapshot) => {
            snapshot.docChanges().forEach((change) => {
              if (change.type === "added") {
                if (!isInitial) {
                  callback(change.doc.data() as CalendarEvent);
                }
              }
            });
            isInitial = false;
          },
          (err) => {
            console.warn("Error subscribing to latest event:", err);
          },
        );
      } catch (err) {
        console.warn("Error setting up latest event subscription:", err);
      }
    }

    // Mock Fallback
    let lastId = "";
    const initialEvents = loadLocalState<CalendarEvent>("events", MOCK_EVENTS);
    if (initialEvents.length > 0) {
      const latest = initialEvents
        .filter((e) => e.createdAt)
        .sort(
          (a, b) =>
            new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime(),
        )[0];
      if (latest) lastId = latest.id;
    }

    const interval = setInterval(() => {
      const events = loadLocalState<CalendarEvent>("events", MOCK_EVENTS);
      if (events.length > 0) {
        // Find latest created event (some might not have createdAt, fallback to startDate or whatever is available, better to assume they do if they were just created)
        const latest = events
          .filter((e) => e.createdAt)
          .sort(
            (a, b) =>
              new Date(b.createdAt!).getTime() -
              new Date(a.createdAt!).getTime(),
          )[0];
        if (latest && latest.id !== lastId) {
          lastId = latest.id;
          callback(latest);
        }
      }
    }, 1000);
    return () => clearInterval(interval);
  },

  async getEvents(): Promise<CalendarEvent[]> {
    if (isFirestoreReady()) {
      try {
        const q = query(collection(db, "events"), orderBy("startDate", "asc"));
        const snapshots = await getDocs(q);
        return snapshots.docs.map((d) => d.data() as CalendarEvent);
      } catch (err) {
        console.warn("Error fetching events from Firestore:", err);
      }
    }
    return loadLocalState<CalendarEvent>("events", MOCK_EVENTS);
  },

  subscribeToEvents(
    callback: (events: CalendarEvent[]) => void,
  ): () => void {
    if (isFirestoreReady()) {
      try {
        const q = query(collection(db, "events"), orderBy("startDate", "asc"));
        return onSnapshot(
          q,
          (snapshot) => {
            const list = snapshot.docs.map((d) => d.data() as CalendarEvent);
            callback(list);
          },
          (err) => {
            console.warn("Error subscribing to events:", err);
          },
        );
      } catch (err) {
        console.warn("Error setting up events subscription:", err);
      }
    }

    // Mock Fallback
    let lastSerialized = "";
    const interval = setInterval(() => {
      const events = loadLocalState<CalendarEvent>("events", MOCK_EVENTS);
      const sorted = events.sort(
        (a, b) =>
          new Date(a.startDate).getTime() - new Date(b.startDate).getTime(),
      );
      const serialized = JSON.stringify(sorted);
      if (serialized !== lastSerialized) {
        lastSerialized = serialized;
        callback(sorted);
      }
    }, 1000);

    const initialEvents = loadLocalState<CalendarEvent>("events", MOCK_EVENTS);
    const sortedInitial = initialEvents.sort(
      (a, b) =>
        new Date(a.startDate).getTime() - new Date(b.startDate).getTime(),
    );
    lastSerialized = JSON.stringify(sortedInitial);
    callback(sortedInitial);

    return () => clearInterval(interval);
  },

  async addEvent(event: CalendarEvent): Promise<void> {
    if (isFirestoreReady()) {
      try {
        await setDoc(doc(db, "events", event.id), event);
      } catch (err) {
        console.warn(
          "Error creating calendar event in Firestore, falling back to LocalStorage:",
          err,
        );
      }
    }
    // Mock Fallback
    const events = loadLocalState<CalendarEvent>("events", MOCK_EVENTS);
    const existingIndex = events.findIndex((e) => e.id === event.id);
    if (existingIndex >= 0) {
      events[existingIndex] = event;
    } else {
      events.push(event);
    }
    saveLocalState("events", events);
  },

  async updateEvent(event: CalendarEvent, user?: any): Promise<void> {
    if (isFirestoreReady()) {
      try {
        await updateDoc(doc(db, "events", event.id), { ...event });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `events/${event.id}`);
      }
    }
    // Mock Fallback
    const events = loadLocalState<CalendarEvent>("events", MOCK_EVENTS);
    const index = events.findIndex((e) => e.id === event.id);
    if (index >= 0) {
      events[index] = event;
      saveLocalState("events", events);
    }
  },

  async deleteEvent(eventId: string, title: string, user?: any): Promise<void> {
    if (isFirestoreReady()) {
      try {
        await deleteDoc(doc(db, "events", eventId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `events/${eventId}`);
      }
    }
    // Mock Fallback
    const events = loadLocalState<CalendarEvent>("events", MOCK_EVENTS);
    const updated = events.filter((e) => e.id !== eventId);
    saveLocalState("events", updated);
  },

  // --- AUDIT TRAIL LOGS ---
  async getLogs(): Promise<ActivityLog[]> {
    if (isFirestoreReady()) {
      try {
        const q = query(
          collection(db, "activity_logs"),
          orderBy("createdAt", "desc"),
          limit(1000),
        );
        const snapshots = await getDocs(q);
        return snapshots.docs.map((d) => d.data() as ActivityLog);
      } catch (err) {
        console.warn("Error reading activity logs from Firestore:", err);
      }
    }
    return loadLocalState<ActivityLog>("activity_logs", MOCK_LOGS);
  },

  async logAction(
    userId: string,
    userName: string,
    role: UserRole,
    action: string,
    details: string,
  ): Promise<void> {
    const newLog: ActivityLog = {
      id: "log_" + Math.random().toString(36).substr(2, 9),
      userId,
      userName,
      userRole: role,
      action,
      details,
      createdAt: new Date().toISOString(),
    };

    if (isFirestoreReady()) {
      try {
        await setDoc(doc(db, "activity_logs", newLog.id), newLog);
      } catch (err) {
        console.warn(
          "Error creating audit log in Firestore, falling back to LocalStorage:",
          err,
        );
      }
    }
    // Mock Fallback
    const logs = loadLocalState<ActivityLog>("activity_logs", MOCK_LOGS);
    logs.unshift(newLog);
    if (logs.length > 1000) logs.pop(); // Cap log size
    saveLocalState("activity_logs", logs);
  },

  // --- SURVEYS /PROGRESS TRACKING ---
  async getSurveys(): Promise<SurveyRecord[]> {
    if (isFirestoreReady()) {
      try {
        const q = query(
          collection(db, "surveys"),
          orderBy("createdAt", "desc"),
        );
        const snapshots = await getDocs(q);
        return snapshots.docs.map((d) => d.data() as SurveyRecord);
      } catch (err) {
        console.warn("Error fetching surveys from Firestore:", err);
      }
    }
    return loadLocalState<SurveyRecord>("surveys", MOCK_SURVEYS);
  },

  subscribeToSurveys(
    callback: (surveys: SurveyRecord[]) => void,
  ): () => void {
    if (isFirestoreReady()) {
      try {
        const q = query(
          collection(db, "surveys"),
          orderBy("createdAt", "desc"),
        );
        return onSnapshot(
          q,
          (snapshot) => {
            const list = snapshot.docs.map((d) => d.data() as SurveyRecord);
            callback(list);
          },
          (err) => {
            console.warn("Error subscribing to surveys:", err);
          },
        );
      } catch (err) {
        console.warn("Error setting up surveys subscription:", err);
      }
    }

    // Mock Fallback
    let lastSerialized = "";
    const interval = setInterval(() => {
      const surveys = loadLocalState<SurveyRecord>("surveys", MOCK_SURVEYS);
      const sorted = surveys.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
      const serialized = JSON.stringify(sorted);
      if (serialized !== lastSerialized) {
        lastSerialized = serialized;
        callback(sorted);
      }
    }, 1000);

    const initialSurveys = loadLocalState<SurveyRecord>("surveys", MOCK_SURVEYS);
    const sortedInitial = initialSurveys.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
    lastSerialized = JSON.stringify(sortedInitial);
    callback(sortedInitial);

    return () => clearInterval(interval);
  },

  async addSurvey(survey: SurveyRecord): Promise<void> {
    const cleanSurvey = { ...survey };
    Object.keys(cleanSurvey).forEach((key) => {
      if ((cleanSurvey as any)[key] === undefined) {
        delete (cleanSurvey as any)[key];
      }
    });

    if (isFirestoreReady()) {
      try {
        await setDoc(doc(db, "surveys", survey.id), cleanSurvey);
      } catch (err) {
        console.warn("Error adding survey to Firestore:", err);
      }
    }
    const surveys = loadLocalState<SurveyRecord>("surveys", MOCK_SURVEYS);
    surveys.unshift(survey);
    saveLocalState("surveys", surveys);
  },

  async updateSurveyStatus(
    id: string,
    status: "pending" | "validated" | "rejected",
  ): Promise<void> {
    if (isFirestoreReady()) {
      try {
        await updateDoc(doc(db, "surveys", id), { status });
      } catch (err) {
        console.warn("Error updating survey status in Firestore:", err);
      }
    }
    const surveys = loadLocalState<SurveyRecord>("surveys", MOCK_SURVEYS);
    const existing = surveys.find((s) => s.id === id);
    if (existing) {
      existing.status = status;
      saveLocalState("surveys", surveys);
    }
  },

  async setTypingStatus(userId: string, userName: string, channelId: string, isTyping: boolean): Promise<void> {
    if (isFirestoreReady()) {
      try {
        const typingDocRef = doc(db, "typing_status", `${channelId}_${userId}`);
        if (isTyping) {
          await setDoc(typingDocRef, {
            userId,
            userName,
            channelId,
            isTyping: true,
            lastUpdated: new Date().toISOString()
          });
        } else {
          await deleteDoc(typingDocRef);
        }
      } catch (err) {
        console.warn("Error updating typing status:", err);
      }
    }
  },

  subscribeToTypingStatus(channelId: string, callback: (typingUsers: TypingStatus[]) => void) {
    if (!isFirestoreReady()) {
      callback([]);
      return () => {};
    }

    const q = query(
      collection(db, "typing_status"),
      where("channelId", "==", channelId),
      where("isTyping", "==", true)
    );

    return onSnapshot(q, (snapshot) => {
      const typingUsers: TypingStatus[] = [];
      snapshot.forEach((doc) => {
        typingUsers.push(doc.data() as TypingStatus);
      });
      callback(typingUsers);
    });
  },

  // --- SEED FIREBASE FUNCTION ---
  async seedFirestoreData(): Promise<void> {
    if (!isFirestoreReady()) {
      alert("Firebase n'est pas configuré ou vous n'êtes pas connecté.");
      return;
    }

    try {
      console.log("Début de la migration des données vers Firestore...");

      // Seed Users
      for (const user of MOCK_USERS) {
        await setDoc(doc(db, "users", user.uid), user);
      }

      // Seed Channels
      for (const channel of MOCK_CHANNELS) {
        await setDoc(doc(db, "channels", channel.id), channel);
      }

      // Seed Messages
      for (const msg of MOCK_MESSAGES) {
        await setDoc(doc(db, "messages", msg.id), msg);
      }

      // Seed Announcements
      for (const ann of MOCK_ANNOUNCEMENTS) {
        await setDoc(doc(db, "announcements", ann.id), ann);
      }

      // Seed Documents
      for (const docMeta of MOCK_DOCUMENTS) {
        await setDoc(doc(db, "documents", docMeta.id), docMeta);
      }

      // Seed Events
      for (const evt of MOCK_EVENTS) {
        await setDoc(doc(db, "events", evt.id), evt);
      }

      // Seed Surveys
      for (const survey of MOCK_SURVEYS) {
        await setDoc(doc(db, "surveys", survey.id), survey);
      }

      console.log("Migration des données terminée avec succès.");
      alert("Toutes les données ont été migrées vers Firestore avec succès !");
    } catch (err: any) {
      console.warn("Erreur lors de la migration:", err);
      alert("Erreur lors de la migration des données: " + err.message);
    }
  },
};
