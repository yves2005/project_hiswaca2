import React, { useState } from "react";
import { useAuth } from "../hooks/useAuth";
import { dbService } from "../services/db";
import {
  updatePassword,
  getAuth,
  EmailAuthProvider,
  reauthenticateWithCredential,
} from "firebase/auth";
import { hasFirebaseConfig } from "../services/firebase";
import { toast } from "sonner";

export default function ForcePasswordChange() {
  const { user, updateProfile, logout } = useAuth();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (newPassword.length < 6) {
      setError("Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }
    if (newPassword === "hiswaca") {
      setError("Vous ne pouvez pas réutiliser le mot de passe par défaut.");
      return;
    }

    setLoading(true);
    try {
      if (hasFirebaseConfig) {
        const auth = getAuth();
        const currentUser = auth.currentUser;
        if (currentUser && user) {
          // Attempt to update password
          await updatePassword(currentUser, newPassword);
        }
      }

      // Update DB profile to remove mustChangePassword
      if (user) {
        await updateProfile({ mustChangePassword: false });
        await dbService.logAction(
          user.uid,
          `${user.firstName} ${user.lastName}`,
          user.role,
          "PASSWORD_UPDATE",
          "Mot de passe modifié suite à la première connexion.",
        );
        toast.success("Mot de passe modifié avec succès.");
      }
    } catch (err: any) {
      console.warn(err);
      if (err.code === "auth/requires-recent-login") {
        setError(
          "Votre session a expiré pour cette action. Veuillez vous reconnecter et réessayer.",
        );
      } else {
        setError(err.message || "Erreur lors du changement de mot de passe.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen d-flex flex-column align-items-center justify-content-center p-3"
      style={{
        backgroundColor: "#002244",
        backgroundImage: "linear-gradient(135deg, #002244 0%, #001224 100%)",
      }}
    >
      <div
        className="card border-0 shadow-lg p-4 p-md-5 w-100"
        style={{
          maxWidth: "500px",
          borderRadius: "16px",
          backgroundColor: "#ffffff",
        }}
      >
        <div className="text-center mb-4">
          <div
            className="d-flex align-items-center justify-content-center mx-auto mb-3"
            style={{
              width: "64px",
              height: "64px",
              backgroundColor: "rgba(0, 159, 218, 0.1)",
              borderRadius: "50%",
            }}
          >
            <i className="fa-solid fa-lock text-primary fa-2x"></i>
          </div>
          <h2 className="h4 font-weight-bold text-dark">
            Changement de mot de passe requis
          </h2>
          <p className="text-muted small mt-2">
            Pour des raisons de sécurité, vous devez changer votre mot de passe
            par défaut lors de votre première connexion.
          </p>
        </div>

        {error && (
          <div
            className="alert alert-danger d-flex align-items-center gap-2 py-2"
            style={{ fontSize: "14px", borderRadius: "10px" }}
          >
            <i className="fa-solid fa-circle-exclamation"></i>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label className="form-label text-secondary small font-weight-bold">
              Nouveau mot de passe
            </label>
            <div className="input-group">
              <input
                type={showNewPassword ? "text" : "password"}
                className="form-control"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 6 caractères"
                required
                style={{
                  padding: "12px",
                  borderTopLeftRadius: "10px",
                  borderBottomLeftRadius: "10px",
                }}
              />
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => setShowNewPassword(!showNewPassword)}
                style={{
                  borderTopRightRadius: "10px",
                  borderBottomRightRadius: "10px",
                }}
                tabIndex={-1}
              >
                <i
                  className={`fa-solid ${showNewPassword ? "fa-eye-slash" : "fa-eye"}`}
                ></i>
              </button>
            </div>
          </div>
          <div className="mb-4">
            <label className="form-label text-secondary small font-weight-bold">
              Confirmer le nouveau mot de passe
            </label>
            <div className="input-group">
              <input
                type={showConfirmPassword ? "text" : "password"}
                className="form-control"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Répétez le mot de passe"
                required
                style={{
                  padding: "12px",
                  borderTopLeftRadius: "10px",
                  borderBottomLeftRadius: "10px",
                }}
              />
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                style={{
                  borderTopRightRadius: "10px",
                  borderBottomRightRadius: "10px",
                }}
                tabIndex={-1}
              >
                <i
                  className={`fa-solid ${showConfirmPassword ? "fa-eye-slash" : "fa-eye"}`}
                ></i>
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary w-100 py-3 font-weight-bold d-flex justify-content-center align-items-center gap-2"
            disabled={loading}
            style={{ borderRadius: "10px", fontSize: "15px" }}
          >
            {loading ? (
              <span className="spinner-border spinner-border-sm"></span>
            ) : (
              <i className="fa-solid fa-check"></i>
            )}
            <span>Valider et continuer</span>
          </button>
        </form>

        <div className="text-center mt-4">
          <button
            onClick={logout}
            className="btn btn-link text-muted small text-decoration-none"
          >
            Se déconnecter
          </button>
        </div>
      </div>
    </div>
  );
}
