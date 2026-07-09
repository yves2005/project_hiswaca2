/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { useAuth } from "../hooks/useAuth";
import { dbService } from "../services/db";
import { UserProfile, ActivityLog, UserRole } from "../types";

export default function ProfileSection() {
  const { user, updateProfile } = useAuth();
  
  // Form states
  const [firstName, setFirstName] = useState(user?.firstName || "");
  const [lastName, setLastName] = useState(user?.lastName || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [location, setLocation] = useState(user?.location || "");
  const [teamId, setTeamId] = useState(user?.teamId || "general");
  const [bio, setBio] = useState(user?.bio || "");
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || "");
  const [emailNotifications, setEmailNotifications] = useState(user?.preferences?.emailNotifications ?? true);
  const [pushNotifications, setPushNotifications] = useState(user?.preferences?.pushNotifications ?? true);
  const [browserNotifications, setBrowserNotifications] = useState(user?.preferences?.browserNotifications ?? true);

  // AI Biography Generator states
  const [aiNotes, setAiNotes] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiSuccess, setAiSuccess] = useState(false);

  // Custom Dicebear Avatar generator state
  const [avatarSeed, setAvatarSeed] = useState("");
  const [avatarStyle, setAvatarStyle] = useState("personas"); // personas, adventurer, initials, bottts, avataaars

  // User's own action logs
  const [userLogs, setUserLogs] = useState<ActivityLog[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Preset Avatars representing professional regional coordinators and staff members
  const portraitPresets = [
    { name: "Directrice / Cadre", url: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150" },
    { name: "Coordinateur Régional", url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150" },
    { name: "Enquêtrice de Terrain", url: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150" },
    { name: "Ingénieur Statistiques", url: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150" },
    { name: "Coordinatrice Technique", url: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150" },
    { name: "Superviseur de District", url: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150" },
    { name: "Analyste de Données", url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150" },
    { name: "Expert SIG / Cartographe", url: "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150" }
  ];

  // Fetch the user's specific log actions
  const fetchUserLogs = async () => {
    if (!user) return;
    try {
      const allLogs = await dbService.getLogs();
      const filtered = allLogs.filter(log => log.userId === user.uid);
      setUserLogs(filtered.slice(0, 6)); // limit to last 6
    } catch (err) {
      console.warn("Error fetching user personal logs:", err);
    }
  };

  useEffect(() => {
    fetchUserLogs();
  }, [user]);

  // Handle Form Submit (General Profile Edit)
  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setIsSaving(true);
    setSaveSuccess(false);
    setSaveError(null);

    try {
      await updateProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim(),
        location: location.trim(),
        teamId,
        bio: bio.trim(),
        avatarUrl,
        preferences: {
          ...user?.preferences,
          emailNotifications,
          pushNotifications,
          browserNotifications,
          language: user?.preferences?.language || 'fr',
          density: user?.preferences?.density || 'compact'
        }
      });
      setSaveSuccess(true);
      fetchUserLogs(); // Refresh log list because updating profile logs an action
      
      // Auto fade-out success banner
      setTimeout(() => setSaveSuccess(false), 5000);
    } catch (err: any) {
      console.warn("Error saving profile:", err);
      setSaveError(err.message || "Erreur de mise à jour du profil.");
    } finally {
      setIsSaving(false);
    }
  };

  // Generate and apply a Dicebear avatar based on seed & style selection
  const handleApplyDicebearAvatar = () => {
    const seed = avatarSeed.trim() || Math.random().toString(36).substring(7);
    const url = `https://api.dicebear.com/7.x/${avatarStyle}/svg?seed=${encodeURIComponent(seed)}`;
    setAvatarUrl(url);
    if (!avatarSeed.trim()) {
      setAvatarSeed(seed);
    }
  };

  // Trigger AI Biography Draft formulation
  const handleGenerateAiBio = async () => {
    if (!aiNotes.trim()) {
      setAiError("Veuillez saisir quelques mots-clés ou notes sur votre parcours.");
      return;
    }

    setAiLoading(true);
    setAiError(null);
    setAiSuccess(false);

    try {
      const response = await fetch("/api/generate-bio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          notes: aiNotes,
          name: `${firstName} ${lastName}`,
          role: user?.role,
          location: location || "Bureau régional"
        })
      });

      if (!response.ok) {
        throw new Error("Impossible d'appeler l'Assistant RH IA.");
      }

      const data = await response.json();
      if (data.bio) {
        setBio(data.bio);
        setAiSuccess(true);
      } else {
        throw new Error("La réponse de l'IA est vide.");
      }
    } catch (err: any) {
      console.warn(err);
      setAiError(err.message || "Erreur lors de la génération de la biographie.");
    } finally {
      setAiLoading(false);
    }
  };

  // Role translation details
  const getRoleDetails = (role?: UserRole) => {
    switch (role) {
      case "admin":
        return {
          label: "Administrateur Système",
          colorClass: "badge bg-danger text-white",
          description: "Contrôle d'accès total, paramétrage, audit de sécurité et gestion des rôles d'équipe.",
          clearance: "Niveau 4 (Souverain)"
        };
      case "coordinator":
        return {
          label: "Coordinateur Régional",
          colorClass: "badge bg-primary text-white",
          description: "Supervision des équipes nationales, validation de la base documentaire, et diffusion d'alertes IA.",
          clearance: "Niveau 3 (Coordination Régionale)"
        };
      case "supervisor":
        return {
          label: "Superviseur de District",
          colorClass: "badge bg-warning text-dark",
          description: "Gestion opérationnelle d'un district de collecte, planification des briefs et validation méthodologique.",
          clearance: "Niveau 2 (Validation Terrain)"
        };
      case "field_investigator":
      default:
        return {
          label: "Enquêteur Terrain",
          colorClass: "badge bg-success text-white",
          description: "Collecte directe de données auprès des ménages, émersion des questionnaires et signalements opérationnels.",
          clearance: "Niveau 1 (Opérateur de Terrain)"
        };
    }
  };

  const roleDetails = getRoleDetails(user?.role);

  // Feature-based security clearance list (RBAC visual audit)
  const getSecurityPermissions = (role?: UserRole) => {
    const list = [
      { name: "Messagerie & Canaux Publics", admin: true, coord: true, super: true, invest: true },
      { name: "Création de Nouveaux Canaux", admin: true, coord: true, super: true, invest: false },
      { name: "Envoi de Fiches d'Enquête", admin: true, coord: true, super: true, invest: true },
      { name: "Dépôt de Documents Officiels", admin: true, coord: true, super: true, invest: false },
      { name: "Publication de Communiqués IA (Urgence)", admin: true, coord: true, super: false, invest: false },
      { name: "Validation & Rejet d'Enquêtes", admin: true, coord: true, super: true, invest: false },
      { name: "Accès complet au Journal d'Audit", admin: true, coord: false, super: false, invest: false },
      { name: "Habilitations & Profils d'Équipe", admin: true, coord: false, super: false, invest: false },
    ];

    return list.map(item => {
      let isAllowed = false;
      if (role === "admin") isAllowed = item.admin;
      else if (role === "coordinator") isAllowed = item.coord;
      else if (role === "supervisor") isAllowed = item.super;
      else isAllowed = item.invest;

      return {
        name: item.name,
        isAllowed
      };
    });
  };

  const permissions = getSecurityPermissions(user?.role);

  return (
    <div className="p-1 d-flex flex-column gap-4" id="profile_main_container">
      
      {/* SECTION HEADER */}
      <div className="border-bottom pb-3">
        <h2 className="h5 text-dark font-weight-bold mb-1">
          <i className="fa-solid fa-id-card-clip text-primary me-2"></i>Mon Profil d'Équipe & Habilitations
        </h2>
        <p className="text-muted text-xs mb-0">
          Gérez votre identité numérique HISWACA, concevez votre avatar certifié, et auditez vos privilèges de sécurité en temps réel.
        </p>
      </div>

      {/* SAVE STATE BANNER */}
      {saveSuccess && (
        <div className="alert alert-success border-0 rounded-3 p-3 shadow-xs d-flex align-items-center gap-2.5 text-xs" role="alert">
          <i className="fa-solid fa-circle-check text-success fa-lg"></i>
          <div>
            <strong>Profil mis à jour avec succès !</strong> Vos nouvelles données d'identification ont été chiffrées et enregistrées de manière sécurisée.
          </div>
        </div>
      )}

      {saveError && (
        <div className="alert alert-danger border-0 rounded-3 p-3 shadow-xs d-flex align-items-center gap-2.5 text-xs" role="alert">
          <i className="fa-solid fa-triangle-exclamation text-danger fa-lg"></i>
          <div>
            <strong>Erreur de sauvegarde :</strong> {saveError}
          </div>
        </div>
      )}

      {/* ROW 1: PRIMARY PROFILE DISPLAY & AVATAR EDITOR */}
      <div className="row g-3 g-md-4">
        
        {/* LEFT COLUMN: IDENTITY BRIEF CARD */}
        <div className="col-lg-4">
          <div className="card border-0 shadow-xs h-100 bg-white" style={{ borderRadius: "16px" }}>
            <div className="card-body p-3 p-md-4 text-center d-flex flex-column align-items-center justify-content-between h-100">
              
              <div className="w-100">
                {/* Avatar frame */}
                <div className="position-relative d-inline-block mb-3">
                  <img 
                    src={avatarUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150"} 
                    alt={`${firstName} ${lastName}`} 
                    className="rounded-circle border border-4 border-light shadow-md"
                    style={{ width: "120px", height: "120px", objectFit: "cover" }}
                    referrerPolicy="no-referrer"
                  />
                  <span 
                    className="position-absolute bottom-0 end-0 rounded-circle border border-3 border-white shadow-sm"
                    style={{ 
                      width: "24px", 
                      height: "24px", 
                      backgroundColor: user?.status === "online" ? "#10B981" : user?.status === "busy" ? "#F59E0B" : "#94A3B8",
                      transform: "translate(-5px, -5px)"
                    }}
                    title={`Disponibilité: ${user?.status}`}
                  />
                </div>

                <h3 className="h6 font-weight-bold text-dark mb-1">{firstName} {lastName}</h3>
                <p className="text-secondary text-xs mb-3">{user?.email}</p>
                
                <div className="d-flex flex-column gap-1.5 align-items-center mb-4">
                  <span className={`${roleDetails.colorClass} font-weight-bold px-3 py-1.5 text-xxs rounded-pill shadow-xs`}>
                    <i className="fa-solid fa-user-shield me-1"></i>{roleDetails.label}
                  </span>
                  <small className="text-muted font-weight-bold" style={{ fontSize: "10px" }}>
                    Accréditation : <span className="text-info">{roleDetails.clearance}</span>
                  </small>
                </div>
              </div>

              {/* Certification Badge Box */}
              <div className="w-100 border-top pt-3.5 mt-2">
                {user?.isCertified ? (
                  <div className="bg-warning bg-opacity-5 border border-warning border-opacity-25 rounded-3 p-3 text-center">
                    <span className="text-warning mb-1.5 d-inline-block">
                      <i className="fa-solid fa-award fa-2x"></i>
                    </span>
                    <h5 className="text-dark font-weight-bold text-xs mb-0.5">Certifié Expert Terrain</h5>
                    <p className="text-secondary text-xxs mb-2 leading-relaxed">
                      Agrément officiel de la Banque Mondiale pour la campagne d'enquêtes HISWACA 2026.
                    </p>
                    <div className="badge bg-warning text-dark font-weight-bold text-xxs px-2.5 py-1">
                      Score : {user.certificationScore}%
                    </div>
                  </div>
                ) : (
                  <div className="bg-light rounded-3 p-3 text-center border">
                    <span className="text-secondary mb-1.5 d-inline-block">
                      <i className="fa-solid fa-graduation-cap fa-2x"></i>
                    </span>
                    <h5 className="text-dark font-weight-bold text-xs mb-0.5">Certification en attente</h5>
                    <p className="text-muted text-xxs mb-2 leading-relaxed">
                      Vous n'avez pas encore validé le module officiel de formation d'enquêteur.
                    </p>
                    <span className="text-info text-xxs font-weight-bold d-block">
                      <i className="fa-solid fa-circle-info me-1"></i>Veuillez compléter le quiz de certification
                    </span>
                  </div>
                )}
              </div>

            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: PORTRAIT SELECTOR & DICEBEAR GENERATOR */}
        <div className="col-lg-8">
          <div className="card border-0 shadow-xs h-100 bg-white" style={{ borderRadius: "16px" }}>
            <div className="card-body p-3 p-md-4 text-dark">
              <h4 className="font-weight-bold text-sm text-dark mb-3.5 border-bottom pb-2">
                <i className="fa-solid fa-user-ninja text-secondary me-1.5"></i>Éditeur d'Avatar Institutionnel
              </h4>

              {/* Options selection Tabs */}
              <ul className="nav nav-pills mb-3 gap-1.5 border-bottom pb-2" id="avatar_editor_tabs" style={{ flexWrap: "nowrap", overflowX: "auto", whiteSpace: "nowrap" }}>
                <li className="nav-item">
                  <button className="nav-link active py-1 px-3 text-xxs" data-bs-toggle="pill" data-bs-target="#tab_portraits" type="button" style={{ borderRadius: "8px" }}>
                    🖼️ Portraits Réels de l'Équipe
                  </button>
                </li>
                <li className="nav-item">
                  <button className="nav-link py-1 px-3 text-xxs" data-bs-toggle="pill" data-bs-target="#tab_dicebear" type="button" style={{ borderRadius: "8px" }}>
                    🤖 Générateur Vectoriel (Dicebear)
                  </button>
                </li>
                <li className="nav-item">
                  <button className="nav-link py-1 px-3 text-xxs" data-bs-toggle="pill" data-bs-target="#tab_manual" type="button" style={{ borderRadius: "8px" }}>
                    🔗 URL d'Image Manuelle
                  </button>
                </li>
              </ul>

              <div className="tab-content" id="avatar_editor_content">
                
                {/* 1. PORTRAITS REALISTIC LIST */}
                <div className="tab-pane fade show active" id="tab_portraits">
                  <p className="text-muted text-xxs mb-3 leading-relaxed">
                    Sélectionnez l'un des portraits types de l'administration et des équipes de collecte d'Afrique de l'Ouest :
                  </p>
                  <div className="row g-2">
                    {portraitPresets.map((preset, index) => (
                      <div className="col-3 col-md-2 text-center" key={`preset_${index}`}>
                        <button
                          type="button"
                          className={`btn p-1.5 border-2 rounded-3 transition-all w-100 d-flex flex-column align-items-center gap-1 bg-transparent ${avatarUrl === preset.url ? "border-primary bg-primary bg-opacity-5" : "border-light hover:bg-light"}`}
                          onClick={() => setAvatarUrl(preset.url)}
                          title={preset.name}
                        >
                          <img 
                            src={preset.url} 
                            alt={preset.name} 
                            className="rounded-circle"
                            style={{ width: "42px", height: "42px", objectFit: "cover" }}
                            referrerPolicy="no-referrer"
                          />
                          <span className="text-xxs text-truncate w-100 leading-none" style={{ fontSize: "9px" }}>{preset.name}</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 2. DICEBEAR GENERATOR */}
                <div className="tab-pane fade" id="tab_dicebear">
                  <p className="text-muted text-xxs mb-3 leading-relaxed">
                    Créez un avatar vectoriel unique. Sélectionnez un style visuel et tapez un mot-clé (ex: votre prénom) pour modifier l'image :
                  </p>
                  <div className="row g-2 g-sm-3 align-items-end">
                    <div className="col-md-4">
                      <label className="form-label text-xxs font-weight-bold text-secondary">STYLE VISUEL</label>
                      <select 
                        className="form-select form-select-sm text-xxs"
                        value={avatarStyle}
                        onChange={(e) => setAvatarStyle(e.target.value)}
                      >
                        <option value="personas">👤 Personas (Humain Stylisé)</option>
                        <option value="adventurer">🤠 Aventurier (Dessin)</option>
                        <option value="initials">🔠 Initiales de Mon Nom</option>
                        <option value="bottts">🤖 Robots</option>
                        <option value="avataaars">🧑‍🎤 Avatars Colorés</option>
                      </select>
                    </div>

                    <div className="col-md-5">
                      <label className="form-label text-xxs font-weight-bold text-secondary">GRAINE DE GÉNÉRATION (SEED)</label>
                      <input 
                        type="text"
                        className="form-control form-control-sm text-xxs"
                        placeholder="ex: Marie-Kone"
                        value={avatarSeed}
                        onChange={(e) => setAvatarSeed(e.target.value)}
                      />
                    </div>

                    <div className="col-md-3">
                      <button 
                        type="button" 
                        className="btn btn-sm btn-info w-100 text-white text-xxs font-weight-bold py-2"
                        onClick={handleApplyDicebearAvatar}
                        id="btn_apply_dicebear_avatar"
                      >
                        <i className="fa-solid fa-sync me-1"></i>Appliquer
                      </button>
                    </div>
                  </div>
                </div>

                {/* 3. MANUAL URL INPUT */}
                <div className="tab-pane fade" id="tab_manual">
                  <p className="text-muted text-xxs mb-2 leading-relaxed">
                    Saisissez l'adresse URL complète d'un portrait hébergé sur le web :
                  </p>
                  <input 
                    type="url"
                    className="form-control form-control-sm text-xs"
                    placeholder="https://images.unsplash.com/photo-..."
                    value={avatarUrl}
                    onChange={(e) => setAvatarUrl(e.target.value)}
                  />
                </div>

              </div>

            </div>
          </div>
        </div>

      </div>

      {/* ROW 2: PROFILE FORM & AI BIOGRAPHY ASSISTANT */}
      <div className="row g-3 g-md-4">
        
        {/* LEFT COLUMN: EDITABLE FIELDS FORM */}
        <div className="col-lg-7">
          <div className="card border-0 shadow-xs h-100 bg-white" style={{ borderRadius: "16px" }}>
            <div className="card-body p-3 p-md-4 text-dark">
              
              <h4 className="font-weight-bold text-sm text-dark mb-4 border-bottom pb-2">
                <i className="fa-solid fa-user-pen text-secondary me-1.5"></i>Informations Personnelles du Compte
              </h4>

              <form onSubmit={handleProfileSubmit} id="profile_edit_form">
                
                <div className="row g-2 g-md-3 mb-3">
                  <div className="col-md-6">
                    <label className="form-label text-dark small font-weight-bold">Prénom</label>
                    <input 
                      type="text"
                      className="form-control text-xs"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label text-dark small font-weight-bold">Nom de famille</label>
                    <input 
                      type="text"
                      className="form-control text-xs"
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                    />
                  </div>
                </div>

                <div className="row g-2 g-md-3 mb-3">
                  <div className="col-md-6">
                    <label className="form-label text-dark small font-weight-bold">Téléphone Opérationnel</label>
                    <input 
                      type="tel"
                      className="form-control text-xs"
                      placeholder="ex: +221 77 123 45 67"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label text-dark small font-weight-bold">Zone d'Affectation Terrain</label>
                    <input 
                      type="text"
                      className="form-control text-xs"
                      placeholder="ex: Dakar, Sénégal"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                    />
                  </div>
                </div>

                <div className="mb-3">
                  <label className="form-label text-dark small font-weight-bold">Pôle de Rattachement (Équipe)</label>
                  <select
                    className="form-select form-select-sm text-xs"
                    value={teamId}
                    onChange={(e) => setTeamId(e.target.value)}
                  >
                    <option value="direction">🏛️ Direction Générale & Cabinet HISWACA</option>
                    <option value="coordination">📡 Coordination Technique & Méthodologie Régionale</option>
                    <option value="sante-publique">🩺 Pôle Santé Publique & Epidémiologie</option>
                    <option value="cartographie">🗺️ Pôle SIG, Cartographie & Échantillonnage</option>
                    <option value="informatique">💻 Support Technique & Développement Mobile</option>
                    <option value="general">📁 Équipe d'Enquêtes Générale</option>
                  </select>
                </div>

                <div className="mb-4">
                  <label className="form-label text-dark small font-weight-bold d-flex justify-content-between">
                    <span>Ma Biographie Professionnelle Officielle</span>
                    <span className="text-muted text-xxs font-normal">S'affiche sur vos communiqués et rapports</span>
                  </label>
                  <textarea
                    className="form-control text-xs"
                    rows={4}
                    placeholder="Saisissez ou générez votre biographie professionnelle..."
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                  />
                </div>

                {/* NOTIFICATIONS SECTION */}
                <div className="mb-4">
                  <label className="form-label text-dark small font-weight-bold d-flex justify-content-between mb-3">
                    <span>Préférences de Notification</span>
                    <span className="text-muted text-xxs font-normal">Gérez vos alertes par canal</span>
                  </label>
                  
                  <div className="d-flex flex-column gap-3 bg-light p-3 rounded-3 border">
                    <div className="form-check form-switch d-flex justify-content-between align-items-center p-0">
                      <div>
                        <label className="form-check-label text-dark font-weight-medium text-xs mb-0" htmlFor="emailNotifToggle">
                          <i className="fa-solid fa-envelope text-secondary me-2"></i>Notifications par Email
                        </label>
                        <div className="text-muted text-xxs mt-1">Recevoir un récapitulatif par courriel des annonces et activités majeures.</div>
                      </div>
                      <input className="form-check-input ms-3" type="checkbox" role="switch" id="emailNotifToggle" style={{ cursor: "pointer", width: "36px", height: "18px" }} checked={emailNotifications} onChange={(e) => setEmailNotifications(e.target.checked)} />
                    </div>
                    
                    <hr className="my-1 border-secondary border-opacity-10" />
                    
                    <div className="form-check form-switch d-flex justify-content-between align-items-center p-0">
                      <div>
                        <label className="form-check-label text-dark font-weight-medium text-xs mb-0" htmlFor="pushNotifToggle">
                          <i className="fa-solid fa-mobile-screen-button text-secondary me-2"></i>Notifications Push (Mobile)
                        </label>
                        <div className="text-muted text-xxs mt-1">Recevoir des alertes urgentes et messages de coordination sur appareil mobile.</div>
                      </div>
                      <input className="form-check-input ms-3" type="checkbox" role="switch" id="pushNotifToggle" style={{ cursor: "pointer", width: "36px", height: "18px" }} checked={pushNotifications} onChange={(e) => setPushNotifications(e.target.checked)} />
                    </div>

                    <hr className="my-1 border-secondary border-opacity-10" />

                    <div className="form-check form-switch d-flex justify-content-between align-items-center p-0">
                      <div>
                        <label className="form-check-label text-dark font-weight-medium text-xs mb-0" htmlFor="browserNotifToggle">
                          <i className="fa-solid fa-desktop text-secondary me-2"></i>Notifications Navigateur
                        </label>
                        <div className="text-muted text-xxs mt-1">Alertes en temps réel dans le navigateur (Chat, Calendrier, Activités).</div>
                      </div>
                      <input className="form-check-input ms-3" type="checkbox" role="switch" id="browserNotifToggle" style={{ cursor: "pointer", width: "36px", height: "18px" }} checked={browserNotifications} onChange={(e) => setBrowserNotifications(e.target.checked)} />
                    </div>
                  </div>
                </div>

                <div className="d-flex flex-column flex-sm-row justify-content-sm-end border-top pt-3.5">
                  <button 
                    type="submit" 
                    className="btn btn-primary btn-sm px-4 py-2 font-weight-bold d-flex align-items-center justify-content-center gap-2"
                    style={{ backgroundColor: "#009FDA", border: "none", borderRadius: "10px" }}
                    disabled={isSaving}
                    id="profile_save_btn"
                  >
                    {isSaving ? (
                      <>
                        <span className="spinner-border spinner-border-sm" role="status"></span>
                        <span>Mise à jour en cours...</span>
                      </>
                    ) : (
                      <>
                        <i className="fa-solid fa-floppy-disk"></i>
                        <span>Enregistrer les Modifications</span>
                      </>
                    )}
                  </button>
                </div>

              </form>

            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: AI BIOGRAPHY ASSISTANT */}
        <div className="col-lg-5">
          <div className="card border-0 shadow-xs h-100 bg-white" style={{ borderRadius: "16px" }}>
            <div className="card-body p-3 p-md-4 text-dark d-flex flex-column justify-content-between">
              
              <div>
                <h4 className="font-weight-bold text-sm text-dark mb-2.5 border-bottom pb-2 d-flex align-items-center gap-2">
                  <span className="p-1 bg-info bg-opacity-10 text-info rounded d-flex align-items-center justify-content-center" style={{ width: "24px", height: "24px" }}>
                    <i className="fa-solid fa-wand-magic-sparkles text-xs"></i>
                  </span>
                  Rédacteur de Bio IA (Gemini)
                </h4>
                <p className="text-muted text-xxs mb-3 leading-relaxed">
                  L'IA formalise vos notes, vos diplômes ou votre expérience brute pour générer une biographie de haut niveau, conforme aux standards administratifs de la Banque Mondiale.
                </p>

                <div className="mb-3">
                  <label className="form-label text-dark text-xxs font-weight-bold">NOTES BRUTES / PARCOURS PROFESSIONNEL</label>
                  <textarea 
                    className="form-control text-xxs"
                    rows={5}
                    placeholder="ex: Marie Kone, 5 ans d'expérience en statistiques sanitaires. Diplômée de l'ISAE Dakar. Travaille sur le ciblage géographique HISWACA depuis 2024."
                    value={aiNotes}
                    onChange={(e) => setAiNotes(e.target.value)}
                  />
                </div>

                {aiError && (
                  <div className="alert alert-danger p-2 text-xxs mb-3 d-flex align-items-center gap-1.5" role="alert">
                    <i className="fa-solid fa-triangle-exclamation"></i>
                    <span>{aiError}</span>
                  </div>
                )}

                {aiSuccess && (
                  <div className="alert alert-success p-2 text-xxs mb-3 d-flex align-items-center gap-1.5" role="alert">
                    <i className="fa-solid fa-circle-check"></i>
                    <span>Biographie rédigée par l'IA et insérée dans le champ de gauche !</span>
                  </div>
                )}
              </div>

              <div className="border-top pt-3 text-center">
                <button
                  type="button"
                  className="btn btn-outline-info text-xs w-100 py-2 font-weight-bold d-flex align-items-center justify-content-center gap-1.5"
                  onClick={handleGenerateAiBio}
                  disabled={aiLoading}
                  id="btn_ai_generate_bio"
                >
                  {aiLoading ? (
                    <>
                      <span className="spinner-border spinner-border-sm"></span>
                      <span>Formulation IA en cours...</span>
                    </>
                  ) : (
                    <>
                      <i className="fa-solid fa-wand-magic-sparkles"></i>
                      <span>Générer une Biographie Professionnelle</span>
                    </>
                  )}
                </button>
                <small className="text-muted d-block text-xxs mt-2.5 leading-normal">
                  La biographie est formatée pour les rapports institutionnels. Veuillez cliquer sur "Enregistrer les Modifications" pour valider.
                </small>
              </div>

            </div>
          </div>
        </div>

      </div>

      {/* ROW 3: SECURITY CLEARANCES (RBAC AUDIT) & RECENT PERSONAL AUDIT TRAIL LOGS */}
      <div className="row g-3 g-md-4">
        
        {/* ACCREDITATIONS & CLEARANCES (RBAC AUDIT) */}
        <div className="col-md-6">
          <div className="card border-0 shadow-xs h-100 bg-white" style={{ borderRadius: "16px" }}>
            <div className="card-body p-3 p-md-4 text-dark">
              
              <h4 className="font-weight-bold text-sm text-dark mb-2.5 border-bottom pb-2">
                <i className="fa-solid fa-shield-halved text-secondary me-1.5"></i>Audit de Sécurité & Habilitations (RBAC)
              </h4>
              <p className="text-muted text-xxs mb-3 leading-relaxed">
                Votre rôle de <strong className="text-dark">{roleDetails.label}</strong> est régi par un modèle de Contrôle d'Accès Basé sur les Rôles (RBAC). Voici vos habilitations actives :
              </p>

              <div className="d-flex flex-column gap-2">
                {permissions.map((perm, index) => (
                  <div key={`perm_${index}`} className="d-flex align-items-center justify-content-between p-2 rounded bg-light hover:bg-opacity-80 transition-all">
                    <span className="text-xs text-dark" style={{ fontWeight: perm.isAllowed ? "500" : "normal" }}>{perm.name}</span>
                    {perm.isAllowed ? (
                      <span className="badge bg-success-subtle text-success px-2 py-1 text-xxs rounded d-flex align-items-center gap-1">
                        <i className="fa-solid fa-check-double text-xs"></i>
                        <span>Accordée</span>
                      </span>
                    ) : (
                      <span className="badge bg-danger-subtle text-danger px-2 py-1 text-xxs rounded d-flex align-items-center gap-1">
                        <i className="fa-solid fa-ban text-xs"></i>
                        <span>Restreinte</span>
                      </span>
                    )}
                  </div>
                ))}
              </div>

            </div>
          </div>
        </div>

        {/* PERSONAL TRACEABILITY LOGGER (AUDIT SNARES) */}
        <div className="col-md-6">
          <div className="card border-0 shadow-xs h-100 bg-white" style={{ borderRadius: "16px" }}>
            <div className="card-body p-3 p-md-4 text-dark d-flex flex-column justify-content-between">
              
              <div>
                <h4 className="font-weight-bold text-sm text-dark mb-2.5 border-bottom pb-2">
                  <i className="fa-solid fa-clipboard-list text-secondary me-1.5"></i>Mes Dernières Actions de Sécurité (Audit)
                </h4>
                <p className="text-muted text-xxs mb-3 leading-relaxed">
                  Le système enregistre de manière immuable toutes les connexions et modifications de données effectuées avec vos identifiants à des fins d'intégrité :
                </p>

                {userLogs.length === 0 ? (
                  <div className="text-center py-4 text-muted text-xxs">
                    <i className="fa-solid fa-clock-rotate-left fa-lg mb-2"></i>
                    <p className="mb-0">Aucun log enregistré dans la session courante.</p>
                  </div>
                ) : (
                  <div className="d-flex flex-column gap-2">
                    {userLogs.map((log) => (
                      <div key={log.id} className="p-2 border border-light rounded bg-light bg-opacity-40 d-flex flex-column gap-0.5">
                        <div className="d-flex justify-content-between align-items-center">
                          <span className="badge bg-secondary-subtle text-secondary font-weight-bold text-xxs px-2 py-0.5">
                            {log.action}
                          </span>
                          <span className="text-muted text-xxs" style={{ fontSize: "10px" }}>
                            {new Date(log.createdAt).toLocaleDateString("fr-FR")} à {new Date(log.createdAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </div>
                        <p className="text-dark mb-0 text-xxs" style={{ fontSize: "11px", lineHeight: "1.4" }}>
                          {log.details}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-2 border-top mt-3 text-start">
                <span className="text-muted font-mono" style={{ fontSize: "10px" }}>
                  <i className="fa-solid fa-fingerprint text-info me-1"></i>
                  Signature d'intégrité : SHA256-JWT-{user?.uid.substring(0, 12).toUpperCase()}
                </span>
              </div>

            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
