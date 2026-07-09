/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { useAuth } from "../hooks/useAuth";
import { hasFirebaseConfig } from "../services/firebase";

export default function LoginScreen() {
  const { login, error, clearError, loading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearError();

    if (!email.trim() || !password.trim()) {
      setLocalError("Veuillez remplir tous les champs.");
      return;
    }

    try {
      await login(email, password);
    } catch (err: any) {
      // Expected error handled by UI, do not log to console to prevent false-positive error tracking
    }
  };

  return (
    <>
      <style>{`
        .login-card {
          border: 1px solid rgba(255, 255, 255, 0.8) !important;
          background-color: rgba(255, 255, 255, 0.95) !important;
          backdrop-filter: blur(20px) !important;
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(0, 0, 0, 0.02) !important;
          border-radius: 24px !important;
          transition: transform 0.3s ease, box-shadow 0.3s ease;
        }
        .login-input-group {
          border: 1.5px solid #E2E8F0 !important;
          background-color: #F8FAFC !important;
          border-radius: 14px !important;
          transition: all 0.2s ease !important;
        }
        .login-input-group:focus-within {
          border-color: #009FDA !important;
          background-color: #ffffff !important;
          box-shadow: 0 0 0 4px rgba(0, 159, 218, 0.12) !important;
        }
        .login-btn {
          background-color: #009FDA !important;
          border-radius: 14px !important;
          font-weight: 600 !important;
          letter-spacing: 0.5px !important;
          transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1) !important;
          box-shadow: 0 8px 20px rgba(0, 159, 218, 0.3) !important;
        }
        .login-btn:hover {
          background-color: #008ac2 !important;
          transform: translateY(-1px) !important;
          box-shadow: 0 12px 24px rgba(0, 159, 218, 0.45) !important;
        }
        .login-btn:active {
          transform: translateY(1px) !important;
        }
        .login-glow {
          position: absolute;
          width: 500px;
          height: 500px;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(0, 159, 218, 0.12) 0%, rgba(0, 159, 218, 0) 70%);
          filter: blur(60px);
          pointer-events: none;
          z-index: 1;
        }
      `}</style>

      <div 
        className="min-h-screen d-flex flex-column py-5 px-3 overflow-y-auto position-relative" 
        style={{ 
          backgroundColor: "#030C17", 
          backgroundImage: "radial-gradient(circle at center, #071E36 0%, #01060D 100%)" 
        }}
      >
        {/* Ambient glow decoration */}
        <div className="login-glow" style={{ top: "-10%", right: "-10%" }}></div>
        <div className="login-glow" style={{ bottom: "-10%", left: "-10%" }}></div>

        <div 
          className="card border-0 p-4 p-md-5 my-auto mx-auto w-100 login-card position-relative" 
          style={{ 
            maxWidth: "460px",
            zIndex: 10
          }}
        >
          
          {/* Brand / Logo */}
          <div className="text-center mb-4.5 d-flex flex-column align-items-center">
            <div 
              className="d-flex align-items-center justify-content-center mb-3.5 bg-white shadow-sm"
              style={{
                width: "84px",
                height: "84px",
                borderRadius: "20px",
                padding: "8px",
                border: "1px solid rgba(0,0,0,0.03)"
              }}
            >
              <img 
                src="https://financesao.com/wp-content/uploads/2026/02/HISWACA-e1770819554832.jpg" 
                alt="Logo HISWACA" 
                className="img-fluid animate__animated animate__fadeIn" 
                style={{ width: "90%", height: "90%", objectFit: "contain" }} 
              />
            </div>
            <h2 
              className="h3 font-weight-bold tracking-widest mb-1 text-dark" 
              style={{ 
                letterSpacing: "3px",
                fontFamily: '"Space Grotesk", "Inter", sans-serif',
                fontWeight: 800
              }}
            >
              HISWACA
            </h2>
            <p 
              className="text-uppercase tracking-wider text-muted font-weight-bold mb-0" 
              style={{ fontSize: "10px", letterSpacing: "2.5px", color: "#64748B" }}
            >
              Plateforme Régionale Intégrée
            </p>
          </div>

          {/* Secure connection indicator bar */}
          <div 
            className="d-flex align-items-center justify-content-center gap-2 mb-4 py-1.5 px-3 mx-auto bg-light rounded-pill border" 
            style={{ fontSize: "11px", width: "fit-content" }}
          >
            <span 
              className="spinner-grow spinner-grow-sm" 
              style={{ 
                width: "6px", 
                height: "6px", 
                color: hasFirebaseConfig ? "#10b981" : "#f59e0b" 
              }}
            ></span>
            <span className="text-secondary font-weight-medium">Chiffrement AES-256 :</span>
            <strong className="text-dark font-weight-bold">{hasFirebaseConfig ? "Serveur Cloud" : "Stockage Local"}</strong>
          </div>

          {/* Login Form */}
          <form onSubmit={handleLoginSubmit} id="login_form">
            {(error || localError) && (
              <div 
                className="alert border-0 text-danger py-3 px-3.5 mb-4 d-flex align-items-center gap-3 animate__animated animate__headShake" 
                style={{ 
                  backgroundColor: "rgba(239, 68, 68, 0.08)", 
                  borderLeft: "4px solid #ef4444", 
                  borderRadius: "12px", 
                  fontSize: "12.5px",
                  fontWeight: 500
                }}
              >
                <i className="fa-solid fa-triangle-exclamation text-danger fa-lg"></i>
                <span className="leading-tight">{localError || error}</span>
              </div>
            )}

            <div className="mb-3.5">
              <label className="form-label text-dark small font-weight-bold mb-2 ms-1">Adresse Courriel</label>
              <div className="input-group login-input-group">
                <span className="input-group-text border-0 bg-transparent text-secondary ps-3.5 pe-2">
                  <i className="fa-solid fa-envelope text-muted" style={{ fontSize: "13px" }}></i>
                </span>
                <input 
                  type="email" 
                  className="form-control border-0 text-dark shadow-none bg-transparent py-2.5 px-2" 
                  placeholder="nom@hiswaca.org"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (localError) setLocalError(null);
                  }}
                  disabled={loading}
                  style={{ fontSize: "13.5px" }}
                />
              </div>
            </div>

            <div className="mb-4.5">
              <label className="form-label text-dark small font-weight-bold mb-2 ms-1">Mot de Passe</label>
              <div className="input-group login-input-group">
                <span className="input-group-text border-0 bg-transparent text-secondary ps-3.5 pe-2">
                  <i className="fa-solid fa-lock text-muted" style={{ fontSize: "13px" }}></i>
                </span>
                <input 
                  type={showPassword ? "text" : "password"} 
                  className="form-control border-0 text-dark shadow-none bg-transparent py-2.5 px-2" 
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (localError) setLocalError(null);
                  }}
                  disabled={loading}
                  style={{ 
                    fontSize: "13.5px", 
                    letterSpacing: showPassword ? "normal" : "2px" 
                  }}
                />
                <button 
                  type="button"
                  className="btn border-0 bg-transparent text-secondary pe-3.5"
                  onClick={() => setShowPassword(!showPassword)}
                  tabIndex={-1}
                >
                  <i className={`fa-solid ${showPassword ? "fa-eye-slash" : "fa-eye"} text-muted`} style={{ fontSize: "13px" }}></i>
                </button>
              </div>
            </div>

            <button 
              type="submit" 
              className="btn w-100 text-white login-btn py-3 mb-1 border-0 d-flex align-items-center justify-content-center gap-2" 
              disabled={loading}
              id="login_submit_btn"
            >
              {loading ? (
                <>
                  <span className="spinner-border spinner-border-sm" role="status" style={{ width: "16px", height: "16px" }}></span>
                  <span>Validation en cours...</span>
                </>
              ) : (
                <>
                  <span>Accéder à l'espace sécurisé</span>
                  <i className="fa-solid fa-arrow-right" style={{ fontSize: "12px" }}></i>
                </>
              )}
            </button>
          </form>

        </div>
        
        {/* Footer minimal */}
        <div className="text-center mt-5 text-white-50 position-relative" style={{ fontSize: "11px", letterSpacing: "0.5px", zIndex: 10 }}>
          &copy; {new Date().getFullYear()} Projet HISWACA. Tous droits réservés.
        </div>
      </div>
    </>
  );
}
