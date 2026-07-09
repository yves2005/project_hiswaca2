import React, { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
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

export default function SettingsSection() {
  const { user, updateProfile } = useAuth();
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [showSeedConfirm, setShowSeedConfirm] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);

  // Password change state
  const [showPwdModal, setShowPwdModal] = useState(false);
  const [currentPwd, setCurrentPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [pwdError, setPwdError] = useState("");
  const [isChangingPwd, setIsChangingPwd] = useState(false);

  // 2FA state
  const [showTwoFactorModal, setShowTwoFactorModal] = useState(false);
  const [twoFactorStep, setTwoFactorStep] = useState<1 | 2 | 3>(1);
  const [twoFactorSecretState, setTwoFactorSecretState] = useState("");
  const [twoFactorRawSecret, setTwoFactorRawSecret] = useState("");
  const [twoFactorCode, setTwoFactorCode] = useState("");
  const [twoFactorCodeError, setTwoFactorCodeError] = useState("");
  const [isActivating2FA, setIsActivating2FA] = useState(false);
  const [showDisableConfirm, setShowDisableConfirm] = useState(false);
  const [isDisabling2FA, setIsDisabling2FA] = useState(false);

  const start2FAConfig = () => {
    // Generate a standard 16-character Base32 secret key (A-Z, 2-7) for Google/Microsoft Authenticator
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
    let raw = "";
    for (let i = 0; i < 16; i++) {
      raw += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setTwoFactorRawSecret(raw);

    // Format secret key for display: ABCD-EFGH-IJKL-MNOP
    let formatted = "";
    for (let i = 0; i < raw.length; i++) {
      formatted += raw.charAt(i);
      if ((i + 1) % 4 === 0 && i < raw.length - 1) {
        formatted += "-";
      }
    }
    setTwoFactorSecretState(formatted);

    setTwoFactorStep(1);
    setTwoFactorCode("");
    setTwoFactorCodeError("");
    setShowTwoFactorModal(true);
  };

  const verifyAndActivate2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    setTwoFactorCodeError("");

    if (!/^\d{6}$/.test(twoFactorCode)) {
      setTwoFactorCodeError(
        "Le code de vérification doit être composé de 6 chiffres.",
      );
      return;
    }

    setIsActivating2FA(true);

    try {
      // Simulate validation / processing latency
      await new Promise((resolve) => setTimeout(resolve, 1000));

      if (user) {
        await updateProfile({
          isTwoFactorEnabled: true,
          twoFactorSecret: twoFactorSecretState,
        });

        await dbService.logAction(
          user.uid,
          `${user.firstName} ${user.lastName}`,
          user.role,
          "ENABLE_2FA",
          "Activation de l'authentification à deux facteurs (2FA) sur le compte.",
        );
      }

      setTwoFactorStep(3);
      toast.success(
        "Authentification à deux facteurs configurée avec succès !",
      );
    } catch (err: any) {
      setTwoFactorCodeError(
        "Erreur lors de la configuration du 2FA. Veuillez réessayer.",
      );
    } finally {
      setIsActivating2FA(false);
    }
  };

  const handleDisable2FA = async () => {
    setIsDisabling2FA(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 1000));

      if (user) {
        await updateProfile({
          isTwoFactorEnabled: false,
          twoFactorSecret: "",
        });

        await dbService.logAction(
          user.uid,
          `${user.firstName} ${user.lastName}`,
          user.role,
          "DISABLE_2FA",
          "Désactivation de l'authentification à deux facteurs (2FA) sur le compte.",
        );
      }

      toast.success("Authentification à deux facteurs désactivée avec succès.");
      setShowDisableConfirm(false);
    } catch (err: any) {
      toast.error("Impossible de désactiver le 2FA.");
    } finally {
      setIsDisabling2FA(false);
    }
  };

  const [preferences, setPreferences] = useState({
    emailNotifications: user?.preferences?.emailNotifications ?? true,
    pushNotifications: user?.preferences?.pushNotifications ?? false,
    browserNotifications: user?.preferences?.browserNotifications ?? false,
    language: user?.preferences?.language ?? "fr",
    density: user?.preferences?.density ?? "comfortable",
  });

  const handleBrowserNotifToggle = async (enabled: boolean) => {
    if (enabled) {
      if (!("Notification" in window)) {
        toast.error("Votre navigateur ne prend pas en charge les notifications de bureau.");
        return;
      }

      const permission = await Notification.requestPermission();
      if (permission === "granted") {
        setPreferences((prev) => ({
          ...prev,
          browserNotifications: true,
        }));
        try {
          new Notification("Portail HISWACA", {
            body: "Les notifications de bureau ont été activées avec succès !",
            icon: "https://financesao.com/wp-content/uploads/2026/02/HISWACA-e1770819554832.jpg"
          });
        } catch (e) {
          console.warn("Could not fire standard browser notification:", e);
        }
      } else {
        toast.warning(
          "L'autorisation des notifications a été refusée par votre navigateur. Veuillez l'activer dans les paramètres du site."
        );
        setPreferences((prev) => ({
          ...prev,
          browserNotifications: false,
        }));
      }
    } else {
      setPreferences((prev) => ({
        ...prev,
        browserNotifications: false,
      }));
    }
  };

  const handleSave = async () => {
    if (!user) return;
    setIsSaving(true);
    setSaveMessage("");

    try {
      await updateProfile({ preferences });

      // Log this action securely
      await dbService.logAction(
        user.uid,
        `${user.firstName} ${user.lastName}`,
        user.role,
        "UPDATE_SETTINGS",
        "Mise à jour des paramètres et préférences de l'utilisateur.",
      );

      setSaveMessage("Vos préférences ont été sauvegardées avec succès.");
      setTimeout(() => setSaveMessage(""), 3000);
    } catch (error) {
      console.warn("Error saving settings:", error);
      setSaveMessage("Erreur lors de la sauvegarde.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdError("");

    if (newPwd.length < 6) {
      setPwdError(
        "Le nouveau mot de passe doit contenir au moins 6 caractères.",
      );
      return;
    }
    if (newPwd !== confirmPwd) {
      setPwdError("Les mots de passe ne correspondent pas.");
      return;
    }
    if (newPwd === "hiswaca") {
      setPwdError(
        "Veuillez choisir un mot de passe différent de celui par défaut.",
      );
      return;
    }

    setIsChangingPwd(true);

    try {
      if (hasFirebaseConfig) {
        const auth = getAuth();
        const currentUser = auth.currentUser;
        if (currentUser && user && currentUser.email) {
          // Re-authenticate user first
          const credential = EmailAuthProvider.credential(
            currentUser.email,
            currentPwd,
          );
          try {
            await reauthenticateWithCredential(currentUser, credential);
          } catch (reauthErr: any) {
            setPwdError("Le mot de passe actuel est incorrect.");
            setIsChangingPwd(false);
            return;
          }

          // Then update password
          await updatePassword(currentUser, newPwd);
        }
      }

      if (user) {
        await dbService.logAction(
          user.uid,
          `${user.firstName} ${user.lastName}`,
          user.role,
          "PASSWORD_UPDATE",
          "Mot de passe modifié manuellement depuis les paramètres.",
        );
      }

      toast.success("Mot de passe modifié avec succès.");
      setSaveMessage("Mot de passe modifié avec succès.");
      setShowPwdModal(false);
      setCurrentPwd("");
      setNewPwd("");
      setConfirmPwd("");
      setTimeout(() => setSaveMessage(""), 3000);
    } catch (err: any) {
      console.warn(err);
      if (err.code === "auth/requires-recent-login") {
        setPwdError(
          "Votre session a expiré pour cette action. Veuillez vous reconnecter et réessayer.",
        );
      } else {
        setPwdError(
          err.message || "Erreur lors du changement de mot de passe.",
        );
      }
    } finally {
      setIsChangingPwd(false);
    }
  };

  return (
    <div className="h-100 d-flex flex-column" style={{ overflowY: "auto" }}>
      {/* Header */}
      <div className="p-3 p-md-4 border-bottom bg-white sticky-top z-1">
        <h4 className="mb-1 font-weight-bold text-dark d-flex align-items-center gap-2">
          <i className="fa-solid fa-gear text-primary"></i> Paramètres
        </h4>
        <p className="text-secondary small mb-0">
          Personnalisez votre expérience et gérez votre sécurité.
        </p>
      </div>

      <div className="p-2.5 p-md-4 flex-grow-1 bg-light">
        <div className="row g-4 max-w-4xl mx-auto">
          {/* Notifications Panel */}
          <div className="col-12 col-md-6">
            <div className="card border-0 shadow-sm rounded-4 h-100">
              <div className="card-body p-3 p-md-4">
                <h5 className="font-weight-bold mb-4 d-flex align-items-center gap-2">
                  <i className="fa-solid fa-bell text-warning"></i>{" "}
                  Notifications
                </h5>

                <div className="form-check form-switch mb-4">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    id="emailNotif"
                    checked={preferences.emailNotifications}
                    onChange={(e) =>
                      setPreferences({
                        ...preferences,
                        emailNotifications: e.target.checked,
                      })
                    }
                  />
                  <label
                    className="form-check-label d-flex flex-column"
                    htmlFor="emailNotif"
                  >
                    <span className="font-weight-bold">
                      Notifications par Email
                    </span>
                    <small className="text-muted">
                      Recevez un résumé quotidien et les alertes urgentes par
                      email.
                    </small>
                  </label>
                </div>

                <div className="form-check form-switch mb-4">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    id="pushNotif"
                    checked={preferences.pushNotifications}
                    onChange={(e) =>
                      setPreferences({
                        ...preferences,
                        pushNotifications: e.target.checked,
                      })
                    }
                  />
                  <label
                    className="form-check-label d-flex flex-column"
                    htmlFor="pushNotif"
                  >
                    <span className="font-weight-bold">
                      Notifications In-App (Bannière)
                    </span>
                    <small className="text-muted">
                      Soyez alerté par toast en temps réel lorsque vous utilisez
                      l'application.
                    </small>
                  </label>
                </div>

                <div className="form-check form-switch mb-3">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    id="browserNotif"
                    checked={preferences.browserNotifications}
                    onChange={(e) => handleBrowserNotifToggle(e.target.checked)}
                  />
                  <label
                    className="form-check-label d-flex flex-column"
                    htmlFor="browserNotif"
                  >
                    <span className="font-weight-bold">
                      Notifications Système (Bureau / Navigateur)
                    </span>
                    <small className="text-muted">
                      Recevez des alertes de bureau (Notification API) pour les messages et les annonces, même en arrière-plan.
                    </small>
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* Interface & Regional Panel */}
          <div className="col-12 col-md-6">
            <div className="card border-0 shadow-sm rounded-4 h-100">
              <div className="card-body p-3 p-md-4">
                <h5 className="font-weight-bold mb-4 d-flex align-items-center gap-2">
                  <i className="fa-solid fa-palette text-info"></i> Affichage &
                  Région
                </h5>

                <div className="mb-4">
                  <label className="form-label font-weight-bold">
                    Langue de l'interface
                  </label>
                  <select
                    className="form-select bg-light border-0"
                    value={preferences.language}
                    onChange={(e) =>
                      setPreferences({
                        ...preferences,
                        language: e.target.value as any,
                      })
                    }
                  >
                    <option value="fr">Français (Défaut)</option>
                    <option value="en">Anglais (English)</option>
                    <option value="pt">Portugais (Português)</option>
                  </select>
                </div>

                <div className="mb-3">
                  <label className="form-label font-weight-bold">
                    Densité d'affichage
                  </label>
                  <div className="btn-group w-100" role="group">
                    <input
                      type="radio"
                      className="btn-check"
                      name="density"
                      id="density-comfort"
                      checked={preferences.density === "comfortable"}
                      onChange={() =>
                        setPreferences({
                          ...preferences,
                          density: "comfortable",
                        })
                      }
                    />
                    <label
                      className="btn btn-outline-secondary"
                      htmlFor="density-comfort"
                    >
                      Confortable
                    </label>

                    <input
                      type="radio"
                      className="btn-check"
                      name="density"
                      id="density-compact"
                      checked={preferences.density === "compact"}
                      onChange={() =>
                        setPreferences({ ...preferences, density: "compact" })
                      }
                    />
                    <label
                      className="btn btn-outline-secondary"
                      htmlFor="density-compact"
                    >
                      Compact
                    </label>
                  </div>
                  <small className="text-muted d-block mt-2">
                    Le mode compact est recommandé pour les écrans de petite
                    taille ou les gros volumes de données.
                  </small>
                </div>
              </div>
            </div>
          </div>

          {/* Security Panel */}
          <div className="col-12">
            <div className="card border-0 shadow-sm rounded-4">
              <div className="card-body p-3 p-md-4">
                <h5 className="font-weight-bold mb-4 d-flex align-items-center gap-2">
                  <i className="fa-solid fa-shield-halved text-success"></i>{" "}
                  Sécurité du Compte
                </h5>

                <div className="d-flex flex-column flex-sm-row align-items-sm-start align-items-sm-center justify-content-between gap-3 p-3 bg-light rounded-3 mb-3">
                  <div>
                    <h6 className="mb-1 font-weight-bold">Mot de passe</h6>
                    <p className="small text-muted mb-0">
                      Modifier votre mot de passe pour sécuriser votre compte.
                    </p>
                  </div>
                  <button
                    className="btn btn-outline-dark btn-sm w-100 w-sm-auto"
                    onClick={() => setShowPwdModal(true)}
                  >
                    Changer le mot de passe
                  </button>
                </div>

                <div className="d-flex flex-column flex-sm-row align-items-sm-start align-items-sm-center justify-content-between gap-3 p-3 bg-light rounded-3">
                  <div>
                    <div className="d-flex align-items-center flex-wrap gap-2 mb-1">
                      <h6 className="mb-0 font-weight-bold">
                        Authentification à deux facteurs (2FA)
                      </h6>
                      {user?.isTwoFactorEnabled ? (
                        <span
                          className="badge bg-success bg-opacity-10 text-success border border-success border-opacity-20 rounded-pill px-2.5 py-0.5 small"
                          style={{ fontSize: "10px", fontWeight: "600" }}
                        >
                          <i className="fa-solid fa-shield me-1"></i> Activée
                        </span>
                      ) : (
                        <span
                          className="badge bg-secondary bg-opacity-10 text-secondary border border-secondary border-opacity-20 rounded-pill px-2.5 py-0.5 small"
                          style={{ fontSize: "10px", fontWeight: "600" }}
                        >
                          Désactivée
                        </span>
                      )}
                    </div>
                    <p className="small text-muted mb-0">
                      Ajoutez une couche de sécurité supplémentaire à votre
                      compte en utilisant une application d'authentification
                      (Google Authenticator, Duo, Microsoft Authenticator,
                      etc.).
                    </p>
                  </div>
                  {user?.isTwoFactorEnabled ? (
                    <button
                      className="btn btn-outline-danger btn-sm rounded-3 font-weight-semibold w-100 w-sm-auto"
                      onClick={() => setShowDisableConfirm(true)}
                    >
                      Désactiver
                    </button>
                  ) : (
                    <button
                      className="btn btn-primary btn-sm rounded-3 font-weight-semibold w-100 w-sm-auto"
                      onClick={start2FAConfig}
                    >
                      Configurer
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Admin Panel */}
          {user?.role === "admin" && (
            <div className="col-12">
              <div className="card border-0 shadow-sm rounded-4 border-danger border border-2">
                <div className="card-body p-3 p-md-4">
                  <h5 className="font-weight-bold mb-4 d-flex align-items-center gap-2 text-danger">
                    <i className="fa-solid fa-triangle-exclamation"></i>{" "}
                    Administration & Base de Données
                  </h5>

                  <div className="d-flex flex-column flex-sm-row align-items-sm-start align-items-sm-center justify-content-between gap-3 p-3 bg-danger bg-opacity-10 rounded-3 mb-3">
                    <div>
                      <h6 className="mb-1 font-weight-bold text-danger">
                        Synchronisation Initiale Firestore
                      </h6>
                      <p className="small text-dark mb-0">
                        Déployer les données fictives (utilisateurs, annonces,
                        documents, etc.) vers la base de données Firebase
                        configurée.
                      </p>
                    </div>
                    <button
                      className="btn btn-danger btn-sm fw-bold w-100 w-sm-auto"
                      onClick={() => setShowSeedConfirm(true)}
                    >
                      <i className="fa-solid fa-cloud-arrow-up me-2"></i> Migrer les données vers Firebase
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Action Footer */}
          <div className="col-12 mt-3 mt-md-4 d-flex flex-column flex-sm-row align-items-center justify-content-between bg-white p-3 p-md-4 shadow-sm rounded-4">
            <div className="mb-3 mb-sm-0 text-success small font-weight-bold text-center text-sm-start">
              {saveMessage && (
                <>
                  <i className="fa-solid fa-check-circle me-1"></i>{" "}
                  {saveMessage}
                </>
              )}
            </div>
            <button
              className="btn btn-primary px-4 py-2 rounded-pill shadow-sm w-100 w-sm-auto"
              onClick={handleSave}
              disabled={isSaving}
            >
              {isSaving ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2"></span>{" "}
                  Sauvegarde...
                </>
              ) : (
                <>
                  <i className="fa-solid fa-save me-2"></i> Enregistrer les modifications
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Password Change Modal */}
      {showPwdModal && (
        <div
          className="modal d-block"
          tabIndex={-1}
          style={{ backgroundColor: "rgba(0,0,0,0.5)", zIndex: 1050 }}
        >
          <div className="modal-dialog modal-dialog-centered mx-2 mx-sm-auto">
            <div className="modal-content border-0 shadow-lg rounded-4">
              <div className="modal-header border-bottom-0 pb-0">
                <h5 className="modal-title font-weight-bold">
                  Changer le mot de passe
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowPwdModal(false)}
                ></button>
              </div>
              <div className="modal-body p-4">
                {pwdError && (
                  <div className="alert alert-danger py-2 small rounded-3">
                    <i className="fa-solid fa-circle-exclamation me-2"></i>
                    {pwdError}
                  </div>
                )}
                <form onSubmit={handleChangePassword}>
                  <div className="mb-3">
                    <label className="form-label small font-weight-bold">
                      Mot de passe actuel
                    </label>
                    <input
                      type="password"
                      className="form-control bg-light border-0"
                      value={currentPwd}
                      onChange={(e) => setCurrentPwd(e.target.value)}
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small font-weight-bold">
                      Nouveau mot de passe
                    </label>
                    <input
                      type="password"
                      className="form-control bg-light border-0"
                      value={newPwd}
                      onChange={(e) => setNewPwd(e.target.value)}
                      placeholder="Minimum 6 caractères"
                      required
                    />
                  </div>
                  <div className="mb-4">
                    <label className="form-label small font-weight-bold">
                      Confirmer le nouveau mot de passe
                    </label>
                    <input
                      type="password"
                      className="form-control bg-light border-0"
                      value={confirmPwd}
                      onChange={(e) => setConfirmPwd(e.target.value)}
                      placeholder="Répétez le mot de passe"
                      required
                    />
                  </div>
                  <div className="d-flex flex-column flex-sm-row justify-content-end gap-2 w-100">
                    <button
                      type="button"
                      className="btn btn-light rounded-pill w-100 w-sm-auto"
                      onClick={() => setShowPwdModal(false)}
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      className="btn btn-dark rounded-pill px-4 w-100 w-sm-auto"
                      disabled={isChangingPwd}
                    >
                      {isChangingPwd ? (
                        <span className="spinner-border spinner-border-sm"></span>
                      ) : (
                        "Valider"
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2FA Configuration Modal */}
      {showTwoFactorModal && (
        <div
          className="modal d-block"
          tabIndex={-1}
          style={{
            backgroundColor: "rgba(1, 15, 30, 0.65)",
            backdropFilter: "blur(4px)",
            zIndex: 1050,
          }}
        >
          <div
            className="modal-dialog modal-dialog-centered mx-2 mx-sm-auto"
            style={{ maxWidth: "480px" }}
          >
            <div className="modal-content border-0 shadow-lg rounded-4">
              <div className="modal-header border-bottom-0 pb-0 pt-4 px-4">
                <h5 className="modal-title font-weight-bold d-flex align-items-center gap-2">
                  <div
                    className="bg-primary bg-opacity-10 text-primary rounded-circle d-flex align-items-center justify-content-center"
                    style={{ width: 36, height: 36 }}
                  >
                    <i className="fa-solid fa-shield-halved"></i>
                  </div>
                  Configuration 2FA
                </h5>
                <button
                  type="button"
                  className="btn-close shadow-none"
                  onClick={() => setShowTwoFactorModal(false)}
                ></button>
              </div>

              <div className="modal-body p-4">
                {/* Step 1: Explanation */}
                {twoFactorStep === 1 && (
                  <div className="text-center py-2">
                    <i
                      className="fa-solid fa-mobile-screen-button text-primary mb-3"
                      style={{ fontSize: "48px" }}
                    ></i>
                    <h6 className="font-weight-bold text-dark mb-2">
                      Renforcez la sécurité de votre compte
                    </h6>
                    <p
                      className="text-secondary small px-3 mb-4"
                      style={{ lineHeight: "1.6" }}
                    >
                      L'authentification à deux facteurs ajoute une clé
                      numérique supplémentaire à votre mot de passe pour
                      garantir que vous seul pouvez accéder à votre espace
                      HISWACA.
                    </p>
                    <div className="d-flex flex-column gap-2 text-start px-3 py-3 bg-light rounded-3 mb-4">
                      <div className="d-flex gap-2.5 align-items-start text-xs">
                        <i className="fa-solid fa-1 text-primary mt-0.5 font-weight-bold"></i>
                        <span>
                          Générez une clé secrète sécurisée sur cette
                          plateforme.
                        </span>
                      </div>
                      <div className="d-flex gap-2.5 align-items-start text-xs">
                        <i className="fa-solid fa-2 text-primary mt-0.5 font-weight-bold"></i>
                        <span>
                          Saisissez-la dans votre application d'authentification
                          (Google Authenticator, Duo, etc.).
                        </span>
                      </div>
                      <div className="d-flex gap-2.5 align-items-start text-xs">
                        <i className="fa-solid fa-3 text-primary mt-0.5 font-weight-bold"></i>
                        <span>
                          Validez avec le code généré pour activer la
                          protection.
                        </span>
                      </div>
                    </div>
                    <div className="d-flex flex-column flex-sm-row justify-content-end gap-2 px-3 w-100">
                      <button
                        type="button"
                        className="btn btn-light rounded-pill btn-sm font-weight-semibold px-3 w-100 w-sm-auto"
                        onClick={() => setShowTwoFactorModal(false)}
                      >
                        Annuler
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary rounded-pill btn-sm font-weight-semibold px-4 w-100 w-sm-auto"
                        onClick={() => setTwoFactorStep(2)}
                      >
                        Suivant <i className="fa-solid fa-arrow-right ms-1"></i>
                      </button>
                    </div>
                  </div>
                )}

                {/* Step 2: Secret Scan & Code Check */}
                {twoFactorStep === 2 && (
                  <div>
                    <p
                      className="text-secondary small mb-3 text-center"
                      style={{ lineHeight: "1.5" }}
                    >
                      Copiez la clé ci-dessous et entrez-la dans votre
                      application d'authentification ou scannez le code pour
                      l'associer.
                    </p>

                    <div className="text-center mb-4">
                      {/* Real, scannable QR Code using qrcode.react */}
                      <div className="d-inline-block p-3 bg-white border rounded-3 shadow-sm mb-3 position-relative">
                        <div
                          className="p-1 bg-white"
                          style={{ display: "inline-block" }}
                        >
                          <QRCodeSVG
                            value={`otpauth://totp/HISWACA:${encodeURIComponent(user?.email || "user@hiswaca.org")}?secret=${twoFactorRawSecret}&issuer=HISWACA`}
                            size={140}
                            level="M"
                            includeMargin={false}
                          />
                        </div>
                        <span
                          className="position-absolute badge bg-primary text-white text-xxs font-weight-bold"
                          style={{
                            bottom: "-6px",
                            left: "50%",
                            transform: "translateX(-50%)",
                            fontSize: "9px",
                          }}
                        >
                          SCANNER LE CODE
                        </span>
                      </div>

                      <div className="bg-light p-2.5 rounded-3 border border-secondary border-opacity-10 d-flex align-items-center justify-content-between max-w-sm mx-auto mb-1">
                        <code className="text-primary font-weight-bold font-monospace" style={{ fontSize: "clamp(10px, 3.5vw, 13px)" }}>
                          {twoFactorSecretState}
                        </code>
                        <button
                          type="button"
                          className="btn btn-link p-1 text-decoration-none text-secondary"
                          onClick={() => {
                            navigator.clipboard.writeText(twoFactorSecretState);
                            toast.success(
                              "Clé secrète copiée dans le presse-papiers !",
                            );
                          }}
                          title="Copier la clé"
                        >
                          <i className="fa-regular fa-copy"></i>
                        </button>
                      </div>
                      <small className="text-muted text-xxs d-block mb-3">
                        Clé secrète d'association
                      </small>
                    </div>

                    <form onSubmit={verifyAndActivate2FA}>
                      {twoFactorCodeError && (
                        <div className="alert alert-danger py-2 px-3 small rounded-3 mb-3">
                          <i className="fa-solid fa-circle-exclamation me-2"></i>
                          {twoFactorCodeError}
                        </div>
                      )}

                      <div className="mb-4 text-center max-w-xs mx-auto">
                        <label className="form-label small font-weight-bold text-dark d-block mb-2">
                          Saisir le code à 6 chiffres
                        </label>
                        <input
                          type="text"
                          className="form-control form-control-lg text-center font-monospace tracking-widest font-weight-bold shadow-sm bg-light border-0"
                          style={{ fontSize: "24px", letterSpacing: "8px" }}
                          maxLength={6}
                          placeholder="000000"
                          value={twoFactorCode}
                          onChange={(e) =>
                            setTwoFactorCode(e.target.value.replace(/\D/g, ""))
                          }
                          required
                        />
                        <small
                          className="text-muted d-block mt-1.5"
                          style={{ fontSize: "11px" }}
                        >
                          Entrez le code dynamique généré par votre application
                          (ou tout autre code à 6 chiffres pour valider la
                          démo).
                        </small>
                      </div>

                      <div className="d-flex flex-column flex-sm-row justify-content-between gap-2 border-top pt-3 w-100">
                        <button
                          type="button"
                          className="btn btn-light rounded-pill btn-sm font-weight-semibold px-3 w-100 w-sm-auto mb-1 mb-sm-0"
                          onClick={() => setTwoFactorStep(1)}
                        >
                          Retour
                        </button>
                        <button
                          type="submit"
                          className="btn btn-primary rounded-pill btn-sm font-weight-semibold px-4 w-100 w-sm-auto"
                          disabled={isActivating2FA}
                        >
                          {isActivating2FA ? (
                            <>
                              <span className="spinner-border spinner-border-sm me-1.5"></span>
                              Vérification...
                            </>
                          ) : (
                            <>
                              <i className="fa-solid fa-check-double me-1.5"></i>
                              Activer la protection
                            </>
                          )}
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {/* Step 3: Success */}
                {twoFactorStep === 3 && (
                  <div className="text-center py-2">
                    <div
                      className="text-success mb-3 d-inline-flex align-items-center justify-content-center bg-success bg-opacity-10 rounded-circle"
                      style={{ width: "70px", height: "70px" }}
                    >
                      <i
                        className="fa-solid fa-shield-halved"
                        style={{ fontSize: "36px" }}
                      ></i>
                    </div>
                    <h5 className="font-weight-bold text-success mb-2">
                      Protection 2FA Active !
                    </h5>
                    <p
                      className="text-secondary small px-3 mb-4"
                      style={{ lineHeight: "1.6" }}
                    >
                      L'authentification à deux facteurs est maintenant activée
                      sur votre compte. Conservez précieusement ces codes de
                      secours à usage unique en cas de perte de votre téléphone.
                    </p>

                    <div className="bg-light p-3 rounded-3 mb-4 text-start">
                      <div className="text-xxs font-weight-bold text-uppercase text-muted tracking-wider mb-2">
                        Codes de secours (Usage unique)
                      </div>
                      <div className="row g-2 font-monospace text-xs text-dark font-weight-semibold">
                        <div className="col-6">● 4829-1940</div>
                        <div className="col-6">● 3912-7495</div>
                        <div className="col-6">● 8104-5832</div>
                        <div className="col-6">● 9257-2301</div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-link btn-xs text-decoration-none p-0 mt-2.5 text-primary font-weight-semibold"
                        onClick={() => {
                          navigator.clipboard.writeText(
                            "Codes de secours HISWACA :\n- 4829-1940\n- 3912-7495\n- 8104-5832\n- 9257-2301",
                          );
                          toast.success("Codes de secours copiés !");
                        }}
                      >
                        <i className="fa-regular fa-copy me-1"></i> Copier les
                        codes de secours
                      </button>
                    </div>

                    <div className="d-flex justify-content-center w-100">
                      <button
                        type="button"
                        className="btn btn-dark rounded-pill btn-sm font-weight-semibold px-5 w-100 w-sm-auto"
                        onClick={() => setShowTwoFactorModal(false)}
                      >
                        Terminer
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Disable 2FA Confirmation Modal */}
      {showDisableConfirm && (
        <div
          className="modal d-block"
          tabIndex={-1}
          style={{
            backgroundColor: "rgba(1, 15, 30, 0.65)",
            backdropFilter: "blur(4px)",
            zIndex: 1050,
          }}
        >
          <div
            className="modal-dialog modal-dialog-centered mx-2 mx-sm-auto"
            style={{ maxWidth: "420px" }}
          >
            <div className="modal-content border-0 shadow-lg rounded-4">
              <div className="modal-header border-bottom-0 pb-0 pt-4 px-4">
                <h5 className="modal-title font-weight-bold d-flex align-items-center gap-2 text-danger">
                  <div
                    className="bg-danger bg-opacity-10 text-danger rounded-circle d-flex align-items-center justify-content-center"
                    style={{ width: 36, height: 36 }}
                  >
                    <i className="fa-solid fa-triangle-exclamation"></i>
                  </div>
                  Désactiver la protection
                </h5>
                <button
                  type="button"
                  className="btn-close shadow-none"
                  onClick={() => setShowDisableConfirm(false)}
                ></button>
              </div>

              <div className="modal-body p-4 text-center">
                <p className="text-dark font-weight-medium mb-2">
                  Désactiver l'authentification à deux facteurs ?
                </p>
                <p
                  className="text-secondary small mb-4 px-2"
                  style={{ lineHeight: "1.5" }}
                >
                  Cette action réduira considérablement la sécurité de votre
                  compte HISWACA. Vous n'aurez plus besoin de code
                  d'authentification pour vous connecter.
                </p>

                <div className="d-flex flex-column flex-sm-row justify-content-end gap-2 w-100">
                  <button
                    type="button"
                    className="btn btn-light rounded-pill btn-sm font-weight-semibold px-3 w-100 w-sm-auto"
                    onClick={() => setShowDisableConfirm(false)}
                  >
                    Annuler
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger rounded-pill btn-sm font-weight-semibold px-4 w-100 w-sm-auto"
                    disabled={isDisabling2FA}
                    onClick={handleDisable2FA}
                  >
                    {isDisabling2FA ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-1.5"></span>
                        Désactivation...
                      </>
                    ) : (
                      "Confirmer la désactivation"
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SEED CONFIRM MODAL */}
      {showSeedConfirm && (
        <div
          className="position-fixed top-0 start-0 w-full h-full bg-dark bg-opacity-60 d-flex align-items-center justify-content-center px-3"
          style={{ zIndex: 1100 }}
        >
          <div
            className="card border-0 shadow-lg text-dark animate-fade-in animate-duration-150"
            style={{ maxWidth: "450px", borderRadius: "14px" }}
          >
            <div className="card-body p-4 text-center">
              <div className="text-danger bg-danger bg-opacity-10 d-inline-flex p-3 rounded-circle mb-3">
                <i className="fa-solid fa-triangle-exclamation fa-2x"></i>
              </div>
              <h5 className="font-weight-bold text-dark mb-2">Confirmation d'injection</h5>
              <p className="text-secondary text-xs mb-4">
                Êtes-vous sûr de vouloir injecter les données de démonstration dans Firestore ? Cette opération complétera ou écrasera certaines données existantes.
              </p>
              <div className="d-flex flex-column flex-sm-row gap-2 justify-content-center w-100">
                <button
                  type="button"
                  className="btn btn-light btn-sm px-4 text-xs w-100 w-sm-auto"
                  disabled={isSeeding}
                  onClick={() => setShowSeedConfirm(false)}
                >
                  Annuler
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm px-4 text-xs font-weight-bold w-100 w-sm-auto"
                  disabled={isSeeding}
                  onClick={async () => {
                    setIsSeeding(true);
                    const toastId = toast.loading("Migration des données de démonstration...");
                    try {
                      await dbService.seedFirestoreData();
                      toast.success("Données de démonstration migrées avec succès !", { id: toastId });
                    } catch (err: any) {
                      console.warn(err);
                      toast.error("Erreur lors de la migration des données.", { id: toastId });
                    } finally {
                      setIsSeeding(false);
                      setShowSeedConfirm(false);
                    }
                  }}
                >
                  {isSeeding ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-1.5"></span>
                      Migration...
                    </>
                  ) : (
                    "Migrer"
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
