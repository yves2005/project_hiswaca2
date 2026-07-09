import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, Auth } from "firebase/auth";
import { getFirestore, Firestore, setLogLevel } from "firebase/firestore";
import { getStorage, FirebaseStorage } from "firebase/storage";
import firebaseAppletConfig from "../../firebase-applet-config.json";

const firebaseConfig = {
  apiKey: firebaseAppletConfig.apiKey || (import.meta as any).env.VITE_FIREBASE_API_KEY,
  authDomain: firebaseAppletConfig.authDomain || (import.meta as any).env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: firebaseAppletConfig.projectId || (import.meta as any).env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: firebaseAppletConfig.storageBucket || (import.meta as any).env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: firebaseAppletConfig.messagingSenderId || (import.meta as any).env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: firebaseAppletConfig.appId || (import.meta as any).env.VITE_FIREBASE_APP_ID,
};

// Vérifie si la configuration est présente et valide
const hasFirebaseConfig = !!(firebaseConfig.apiKey && firebaseConfig.projectId);

let app;
let auth: Auth | null = null;
let db: Firestore | null = null;
let storage: FirebaseStorage | null = null;

if (hasFirebaseConfig) {
  try {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    auth = getAuth(app);
    
    // Crucial: Use the named database if firestoreDatabaseId is provided, otherwise default
    const dbId = (firebaseAppletConfig as any).firestoreDatabaseId || (import.meta as any).env.VITE_FIREBASE_DATABASE_ID;
    if (dbId) {
      db = getFirestore(app, dbId);
    } else {
      db = getFirestore(app);
    }
    storage = getStorage(app);
    setLogLevel("silent");
    console.log("Firebase initialisé avec succès !");
  } catch (error) {
    console.warn("Erreur d'initialisation Firebase :", error);
  }
} else {
  console.warn(
    "La configuration Firebase est manquante ou incomplète. La plateforme utilisera un mode hors-ligne simulé pour le test."
  );
}

export { app, auth, db, storage, hasFirebaseConfig };
