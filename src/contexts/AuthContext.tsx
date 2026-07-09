/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useState, useEffect, ReactNode } from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  User as FirebaseUser,
} from "firebase/auth";
import { toast } from "sonner";
import { auth, hasFirebaseConfig } from "../services/firebase";
import { dbService } from "../services/db";
import { UserProfile, UserRole } from "../types";

interface AuthContextType {
  user: UserProfile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (updatedFields: Partial<UserProfile>) => Promise<void>;
  error: string | null;
  clearError: () => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(
  undefined,
);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Clear any existing authentication error
  const clearError = () => setError(null);

  // Initialize Auth state
  useEffect(() => {
    let unsubscribe = () => {};

    if (hasFirebaseConfig && auth) {
      unsubscribe = onAuthStateChanged(
        auth,
        async (firebaseUser: FirebaseUser | null) => {
          setLoading(true);
          if (firebaseUser) {
            try {
              const profile = await dbService.getUserProfile(firebaseUser.uid);
              if (profile) {
                setUser(profile);
                // Update status to online when logged in
                await dbService.updateUserStatus(firebaseUser.uid, "online");
                await dbService.logAction(
                  profile.uid,
                  `${profile.firstName} ${profile.lastName}`,
                  profile.role,
                  "CONNEXION",
                  "Connexion utilisateur sécurisée.",
                );
              } else {
                // Check if a profile with the same email was pre-added by the Admin
                const allUsers = await dbService.getAllUsers();
                const preCreated = allUsers.find(
                  (u) =>
                    u.email.trim().toLowerCase() ===
                    (firebaseUser.email || "").trim().toLowerCase(),
                );

                if (preCreated) {
                  const oldUid = preCreated.uid;
                  const linkedProfile: UserProfile = {
                    ...preCreated,
                    uid: firebaseUser.uid,
                    status: "online",
                    lastActive: new Date().toISOString(),
                  };

                  // Save linked profile with the correct Firebase UID
                  await dbService.saveUserProfile(linkedProfile);

                  // Delete the old profile with temporary UID to avoid duplicates
                  if (oldUid !== firebaseUser.uid) {
                    try {
                      await dbService.deleteUserProfile(oldUid);
                    } catch (e) {
                      console.warn(
                        "Failed to delete temporary profile, continuing...",
                        e,
                      );
                    }
                  }

                  setUser(linkedProfile);
                  await dbService.logAction(
                    linkedProfile.uid,
                    `${linkedProfile.firstName} ${linkedProfile.lastName}`,
                    linkedProfile.role,
                    "CONNEXION",
                    "Liaison automatique de la session de connexion avec le profil d'équipe pré-configuré par l'administrateur.",
                  );
                } else {
                  // Create default profile if not exists
                  const nameParts = firebaseUser.email?.split("@")[0] || "User";
                  const isAdminEmail =
                    firebaseUser.email?.toLowerCase() === "admin@hiswaca.org" ||
                    firebaseUser.email?.toLowerCase() ===
                      "tchapwouo2005@gmail.com";

                  const newProfile: UserProfile = {
                    uid: firebaseUser.uid,
                    email: firebaseUser.email || "",
                    firstName:
                      nameParts.charAt(0).toUpperCase() + nameParts.slice(1),
                    lastName: isAdminEmail ? "Admin" : "Membre",
                    role: isAdminEmail ? "admin" : "field_investigator", // Default lowest role or admin
                    teamId: "general",
                    phone: "",
                    location: "",
                    status: "online",
                    avatarUrl: `https://api.dicebear.com/7.x/initials/svg?seed=${firebaseUser.email}`,
                    createdAt: new Date().toISOString(),
                    lastActive: new Date().toISOString(),
                  };
                  await dbService.saveUserProfile(newProfile);
                  setUser(newProfile);
                  await dbService.logAction(
                    newProfile.uid,
                    `${newProfile.firstName} ${newProfile.lastName}`,
                    newProfile.role,
                    "INSCRIPTION",
                    "Création automatique du profil utilisateur.",
                  );
                }
              }
            } catch (err) {
              console.warn("Error setting up auth user profile:", err);
              setError("Erreur lors de la récupération de votre profil.");
            }
          } else {
            // If no Firebase user, check if there is a local session (fallback mode)
            const storedUser = localStorage.getItem("hiswaca_current_user");
            if (storedUser) {
              try {
                const mockUser = JSON.parse(storedUser) as UserProfile;
                setUser(mockUser);
                dbService.updateUserStatus(mockUser.uid, "online");
              } catch (e) {
                localStorage.removeItem("hiswaca_current_user");
                setUser(null);
              }
            } else {
              setUser(null);
            }
          }
          setLoading(false);
        },
      );
    } else {
      // Offline/Mock mode auth persistence
      const storedUser = localStorage.getItem("hiswaca_current_user");
      if (storedUser) {
        try {
          const mockUser = JSON.parse(storedUser) as UserProfile;
          setUser(mockUser);
          dbService.updateUserStatus(mockUser.uid, "online");
        } catch (e) {
          localStorage.removeItem("hiswaca_current_user");
        }
      }
      setLoading(false);
    }

    return () => unsubscribe();
  }, []);

  // Listen for real-time profile updates (e.g. if an admin modifies the user's role or info)
  useEffect(() => {
    let unsubProfile = () => {};
    if (user?.uid) {
      unsubProfile = dbService.subscribeToUserProfile(
        user.uid,
        (updatedProfile) => {
          if (updatedProfile) {
            setUser((prevUser) => {
              if (prevUser) {
                const hasCriticalChanges =
                  prevUser.role !== updatedProfile.role ||
                  prevUser.teamId !== updatedProfile.teamId ||
                  prevUser.phone !== updatedProfile.phone ||
                  prevUser.location !== updatedProfile.location;

                if (hasCriticalChanges) {
                  toast.info(
                    "Vos informations de profil ont été modifiées par l'administrateur.",
                    {
                      duration: 6000,
                      style: {
                        background: "#f8f9fa",
                        border: "1px solid #0d6efd",
                        borderRadius: "12px",
                      },
                    },
                  );
                }
              }
              // Sync local storage
              localStorage.setItem(
                "hiswaca_current_user",
                JSON.stringify(updatedProfile),
              );
              return updatedProfile;
            });
          }
        },
      );
    }
    return () => unsubProfile();
  }, [user?.uid]);

  // Login handler
  const login = async (email: string, password: string) => {
    setLoading(true);
    setError(null);

    const runMockLogin = async () => {
      const users = await dbService.getAllUsers();
      let found = users.find(
        (u) => u.email.toLowerCase() === email.toLowerCase(),
      );

      if (!found) {
        throw new Error("Ce compte n'existe pas dans le système.");
      }

      // En mode de simulation locale (sans Firebase), nous exigeons un mot de passe spécifique pour les comptes existants
      if (
        password === "hiswaca" ||
        password === "password" ||
        password === "admin123"
      ) {
        const updatedUser: UserProfile = {
          ...found,
          status: "online",
          lastActive: new Date().toISOString(),
        };
        setUser(updatedUser);
        localStorage.setItem(
          "hiswaca_current_user",
          JSON.stringify(updatedUser),
        );
        await dbService.updateUserStatus(updatedUser.uid, "online");
        await dbService.logAction(
          updatedUser.uid,
          `${updatedUser.firstName} ${updatedUser.lastName}`,
          updatedUser.role,
          "CONNEXION",
          "Connexion réussie.",
        );
      } else {
        throw new Error(
          "Identifiants incorrects. Veuillez vérifier votre adresse e-mail et votre mot de passe.",
        );
      }
    };

    try {
      if (hasFirebaseConfig && auth) {
        try {
          await signInWithEmailAndPassword(auth, email, password);
        } catch (firebaseErr: any) {
          if (
            firebaseErr.code === "auth/user-not-found" ||
            firebaseErr.code === "auth/invalid-credential" ||
            firebaseErr.code === "auth/invalid-login-credentials" ||
            firebaseErr.code === "auth/wrong-password"
          ) {
            // Bootstrap admin account on first use if it doesn't exist
            if (
              email === "admin@hiswaca.org" ||
              email === "tchapwouo2005@gmail.com"
            ) {
              try {
                const userCredential = await createUserWithEmailAndPassword(
                  auth,
                  email,
                  password,
                );

                // Initialize admin profile in Firestore
                await dbService.saveUserProfile({
                  uid: userCredential.user.uid,
                  email: email,
                  firstName: "Administrateur",
                  lastName: "Système",
                  role: "admin",
                  teamId: "direction",
                  phone: "+33 6 00 00 00 00",
                  location: "En ligne",
                  status: "online",
                  avatarUrl: `https://api.dicebear.com/7.x/adventurer/svg?seed=admin`,
                  createdAt: new Date().toISOString(),
                  lastActive: new Date().toISOString(),
                });
                return; // Successfully created and logged in
              } catch (createErr: any) {
                throw new Error(
                  "Identifiants incorrects. Veuillez vérifier votre adresse e-mail et votre mot de passe.",
                );
              }
            }

            // Bootstrap normal user created by admin if they exist in DB and use default password
            if (password === "hiswaca") {
              try {
                const users = await dbService.getAllUsers();
                const existingUser = users.find(
                  (u) => u.email.toLowerCase() === email.toLowerCase(),
                );
                if (existingUser) {
                  const userCredential = await createUserWithEmailAndPassword(
                    auth,
                    email,
                    password,
                  );
                  // Replace the old temporary UID profile with the real Firebase UID profile
                  const newProfile = {
                    ...existingUser,
                    uid: userCredential.user.uid,
                    status: "online" as const,
                    lastActive: new Date().toISOString(),
                  };
                  await dbService.saveUserProfile(newProfile);
                  // Optionally delete the old dummy profile, but we might just leave it or overwrite if UID was somehow matched
                  if (existingUser.uid !== userCredential.user.uid) {
                    try {
                      await dbService.deleteUserProfile(existingUser.uid);
                    } catch (err) {
                      console.warn(
                        "Could not delete temporary profile, continuing login.",
                        err,
                      );
                    }
                  }
                  return;
                }
              } catch (e) {
                // Fallback to error
              }
            }

            throw new Error(
              "Identifiants incorrects. Veuillez vérifier votre adresse e-mail et votre mot de passe.",
            );
          } else if (firebaseErr.code === "auth/operation-not-allowed") {
            throw new Error(
              "Authentification E-mail/Mot de passe non activée dans Firebase. Allez sur console.firebase.google.com -> Authentication -> Sign-in method, et activez 'Email/Password'.",
            );
          } else {
            throw new Error(
              "Erreur de connexion au serveur d'authentification.",
            );
          }
        }
      } else {
        await runMockLogin();
      }
    } catch (err: any) {
      setError(err.message || "Impossible de se connecter.");
      setLoading(false);
      throw err;
    }
  };

  // Logout handler
  const logout = async () => {
    setLoading(true);
    try {
      if (user) {
        await dbService.updateUserStatus(user.uid, "offline");
        await dbService.logAction(
          user.uid,
          `${user.firstName} ${user.lastName}`,
          user.role,
          "DECONNEXION",
          "Déconnexion utilisateur.",
        );
      }
      localStorage.removeItem("hiswaca_current_user");
      setUser(null);
      if (hasFirebaseConfig && auth) {
        await signOut(auth);
      }
    } catch (err: any) {
      console.warn("Logout failure:", err);
      setError("Erreur lors de la déconnexion.");
    } finally {
      setLoading(false);
    }
  };

  // Update user profile handler
  const updateProfile = async (updatedFields: Partial<UserProfile>) => {
    if (!user) return;
    try {
      const updatedUser = { ...user, ...updatedFields } as UserProfile;
      await dbService.saveUserProfile(updatedUser);
      setUser(updatedUser);
      localStorage.setItem("hiswaca_current_user", JSON.stringify(updatedUser));
      await dbService.logAction(
        user.uid,
        `${user.firstName} ${user.lastName}`,
        user.role,
        "MISE_A_JOUR_PROFIL",
        "Mise à jour des informations personnelles du profil.",
      );
    } catch (err: any) {
      console.warn("Profile update failure:", err);
      setError("Impossible de mettre à jour le profil.");
      throw err;
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, login, logout, updateProfile, error, clearError }}
    >
      {children}
    </AuthContext.Provider>
  );
}
