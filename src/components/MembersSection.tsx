/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { useAuth } from "../hooks/useAuth";
import { dbService } from "../services/db";
import { UserProfile, UserRole, UserStatus } from "../types";
import { toast } from "sonner";

const MemberCard = React.memo(({
  member,
  user,
  onEdit,
  onDelete,
  roleBadgeClass,
  roleDisplayName,
  teamDisplayName
}: {
  member: UserProfile;
  user: any;
  onEdit: (m: UserProfile) => void;
  onDelete: (uid: string, name: string) => void;
  roleBadgeClass: (role: UserRole) => string;
  roleDisplayName: (role: UserRole) => string;
  teamDisplayName: (team: string) => string;
}) => {
  return (
    <div className="card h-100 border shadow-sm transition-all hover:border-success-subtle hover:shadow" style={{ borderRadius: "14px" }}>
      <div className="card-body p-3.5 d-flex align-items-start gap-3">
        {/* Avatar */}
        <div className="position-relative">
          <img 
            src={member.avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${member.firstName}`}
            alt={`${member.firstName} ${member.lastName}`}
            className="rounded-circle border"
            style={{ width: "52px", height: "52px", objectFit: "cover" }}
          />
          <span 
            className="position-absolute bottom-0 end-0 border border-white rounded-circle"
            style={{
              width: "12px",
              height: "12px",
              backgroundColor: member.status === "online" ? "#10B981" : member.status === "busy" ? "#EF4444" : "#6B7280"
            }}
            title={`Statut: ${member.status}`}
          ></span>
        </div>

        {/* Info body */}
        <div className="flex-grow-1 min-w-0">
          <div className="d-flex flex-column flex-sm-row justify-content-between align-items-start gap-2 mb-1.5">
            <h4 className="h6 font-weight-bold text-dark mb-0 text-truncate" style={{ maxWidth: "100%" }}>
              {member.firstName} {member.lastName}
              {member.isCertified && (
                <span className="ms-1.5 badge bg-warning text-dark font-weight-bold" style={{ fontSize: "9px" }} title={`Certifié (${member.certificationScore}/100)`}>
                  <i className="fa-solid fa-award me-0.5"></i>Certifié ({member.certificationScore})
                </span>
              )}
            </h4>
            <span className={`badge ${roleBadgeClass(member.role)} small font-weight-semibold`} style={{ fontSize: "10px", padding: "3px 8px", borderRadius: "6px" }}>
              {roleDisplayName(member.role)}
            </span>
          </div>

          <p className="text-secondary mb-1 text-truncate" style={{ fontSize: "12px" }}>
            <i className="fa-regular fa-envelope me-1 text-muted"></i>
            {member.email}
          </p>

          <div className="d-flex flex-wrap gap-2 text-muted mt-2" style={{ fontSize: "11px" }}>
            <span>
              <i className="fa-solid fa-users-viewfinder me-1"></i>
              {teamDisplayName(member.teamId)}
            </span>
            {member.location && (
              <span>
                <i className="fa-solid fa-location-dot me-1"></i>
                {member.location}
              </span>
            )}
            {member.phone && (
              <span>
                <i className="fa-solid fa-phone me-1"></i>
                {member.phone}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Card Actions Footer */}
      <div className="card-footer bg-light bg-opacity-50 border-top p-2 d-flex justify-content-end gap-1.5" style={{ borderBottomLeftRadius: "14px", borderBottomRightRadius: "14px" }}>
        <button 
          type="button" 
          className="btn btn-sm btn-outline-primary py-1 px-2.5 d-flex align-items-center gap-1.5"
          style={{ fontSize: "11px", borderRadius: "6px" }}
          onClick={() => onEdit(member)}
        >
          <i className="fa-solid fa-user-gear"></i>
          <span>Modifier</span>
        </button>

        {member.uid !== user?.uid && (
          <button 
            type="button" 
            className="btn btn-sm btn-outline-danger py-1 px-2.5 d-flex align-items-center gap-1.5"
            style={{ fontSize: "11px", borderRadius: "6px" }}
            onClick={() => onDelete(member.uid, `${member.firstName} ${member.lastName}`)}
          >
            <i className="fa-solid fa-trash-can"></i>
            <span>Supprimer</span>
          </button>
        )}
      </div>
    </div>
  );
});

export default function MembersSection() {
  const { user } = useAuth();
  const [members, setMembers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<string>("all");
  const [memberToDelete, setMemberToDelete] = useState<{ uid: string; name: string } | null>(null);
  
  // Form State for Adding / Editing Member
  const [showForm, setShowForm] = useState(false);
  const [editingMember, setEditingMember] = useState<UserProfile | null>(null);
  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [role, setRole] = useState<UserRole>("field_investigator");
  const [teamId, setTeamId] = useState("general");
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const fetchMembers = async () => {
    setLoading(true);
    try {
      const fetched = await dbService.getAllUsers();
      // Deduplicate members by email to prevent double keys
      const unique = fetched.filter((m, idx, self) => self.findIndex(x => x.email.toLowerCase() === m.email.toLowerCase()) === idx);
      setMembers(unique);
    } catch (err) {
      console.warn("Error reading members:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role === "admin") {
      fetchMembers();
    }
  }, [user]);

  if (user?.role !== "admin") {
    return (
      <div className="alert alert-danger border-0 p-4 rounded-4 text-white bg-opacity-90 d-flex align-items-center gap-3" style={{ backgroundColor: "#EF4444" }}>
        <i className="fa-solid fa-triangle-exclamation fa-2x"></i>
        <div>
          <h4 className="h5 font-weight-bold mb-1">Accès refusé - Privilèges insuffisants</h4>
          <p className="small mb-0">La gestion des membres et l'attribution des rôles sont strictement réservées aux Administrateurs Système.</p>
        </div>
      </div>
    );
  }

  const handleOpenAddForm = React.useCallback(() => {
    setEditingMember(null);
    setEmail("");
    setFirstName("");
    setLastName("");
    setRole("field_investigator");
    setTeamId("general");
    setPhone("");
    setLocation("");
    setFormError(null);
    setFormSuccess(null);
    setShowForm(true);
  }, []);

  const handleOpenEditForm = React.useCallback((member: UserProfile) => {
    setEditingMember(member);
    setEmail(member.email);
    setFirstName(member.firstName);
    setLastName(member.lastName);
    setRole(member.role);
    setTeamId(member.teamId);
    setPhone(member.phone);
    setLocation(member.location);
    setFormError(null);
    setFormSuccess(null);
    setShowForm(true);
  }, []);

  const confirmDeleteMember = async () => {
    if (!memberToDelete || !user) return;
    const { uid: targetUid, name: targetName } = memberToDelete;
    setMemberToDelete(null); // Close modal

    const toastId = toast.loading("Suppression du membre...");

    try {
      await dbService.deleteUserProfile(targetUid);
      await dbService.logAction(
        user.uid,
        `${user.firstName} ${user.lastName}`,
        user.role,
        "SUPPRESSION_MEMBRE",
        `Suppression du compte de ${targetName} (${targetUid}).`
      );
      
      // Update local view state
      setMembers(prev => prev.filter(m => m.uid !== targetUid));
      toast.success("Membre supprimé avec succès", { id: toastId });
    } catch (err: any) {
      console.warn("Error deleting user:", err);
      toast.error("Une erreur est survenue lors de la suppression.", { id: toastId });
    }
  };

  const handleDeleteMember = React.useCallback((targetUid: string, targetName: string) => {
    if (!user) return;
    if (targetUid === user.uid) {
      toast.error("Erreur: Vous ne pouvez pas supprimer votre propre compte administrateur !");
      return;
    }

    setMemberToDelete({ uid: targetUid, name: targetName });
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    if (!email.trim() || !firstName.trim() || !lastName.trim()) {
      setFormError("Veuillez remplir tous les champs obligatoires (*).");
      return;
    }

    // Email regex validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      setFormError("Veuillez saisir une adresse e-mail valide.");
      return;
    }

    try {
      if (editingMember) {
        if (editingMember.uid === user.uid && role !== user.role) {
          setFormError("Vous ne pouvez pas modifier votre propre rôle.");
          return;
        }

        // Edit mode
        const updatedProfile: UserProfile = {
          ...editingMember,
          email: email.trim().toLowerCase(),
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          role: editingMember.uid === user.uid ? user.role : role,
          teamId,
          phone: phone.trim(),
          location: location.trim(),
          lastActive: new Date().toISOString()
        };

        await dbService.saveUserProfile(updatedProfile);
        await dbService.logAction(
          user.uid,
          `${user.firstName} ${user.lastName}`,
          user.role,
          "MODIFICATION_MEMBRE",
          `Profil de ${updatedProfile.firstName} ${updatedProfile.lastName} mis à jour avec le rôle "${role}".`
        );

        setFormSuccess(`Le profil de ${firstName} ${lastName} a été mis à jour.`);
        setTimeout(() => {
          setShowForm(false);
          fetchMembers();
        }, 1200);

      } else {
        // Add mode
        // Check if email already exists
        const emailLower = email.trim().toLowerCase();
        const duplicate = members.find(m => m.email.toLowerCase() === emailLower);
        if (duplicate) {
          setFormError("Un membre avec cette adresse e-mail existe déjà.");
          return;
        }

        // Generate a deterministic or temporary UID
        const generatedUid = "user_" + Math.random().toString(36).substr(2, 9);
        const newProfile: UserProfile = {
          uid: generatedUid,
          email: emailLower,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          role,
          teamId,
          phone: phone.trim(),
          location: location.trim(),
          status: "offline",
          avatarUrl: `https://api.dicebear.com/7.x/adventurer/svg?seed=${firstName.trim()}`,
          createdAt: new Date().toISOString(),
          lastActive: new Date().toISOString(),
          mustChangePassword: true
        };

        await dbService.saveUserProfile(newProfile);
        await dbService.logAction(
          user.uid,
          `${user.firstName} ${user.lastName}`,
          user.role,
          "AJOUT_MEMBRE",
          `Nouveau membre créé: ${newProfile.firstName} ${newProfile.lastName} avec le rôle "${role}".`
        );

        setFormSuccess(`Le membre ${firstName} ${lastName} a été ajouté avec succès.`);
        setTimeout(() => {
          setShowForm(false);
          fetchMembers();
        }, 1200);
      }
    } catch (err: any) {
      console.warn("Error saving member profile:", err);
      setFormError(err.message || "Impossible d'enregistrer les modifications.");
    }
  };

  // Filter members based on search and role
  const filteredMembers = React.useMemo(() => {
    return members.filter(member => {
      const nameMatch = `${member.firstName} ${member.lastName}`.toLowerCase().includes(searchQuery.toLowerCase()) || 
                        member.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        (member.location || "").toLowerCase().includes(searchQuery.toLowerCase());
      
      const roleMatch = selectedRoleFilter === "all" || member.role === selectedRoleFilter;
      
      return nameMatch && roleMatch;
    });
  }, [members, searchQuery, selectedRoleFilter]);

  const getRoleBadgeClass = React.useCallback((memberRole: string) => {
    switch (memberRole) {
      case "admin": return "bg-danger text-white";
      case "coordinator": return "bg-primary text-white";
      case "supervisor": return "bg-warning text-dark";
      case "field_investigator": return "bg-success text-white";
      default: return "bg-secondary text-white";
    }
  }, []);

  const getRoleDisplayName = React.useCallback((memberRole: string) => {
    switch (memberRole) {
      case "admin": return "Administrateur";
      case "coordinator": return "Coordinateur";
      case "supervisor": return "Superviseur";
      case "field_investigator": return "Enquêteur Terrain";
      default: return memberRole;
    }
  }, []);

  const getTeamDisplayName = React.useCallback((tId: string) => {
    switch (tId) {
      case "direction": return "Direction";
      case "general": return "Général";
      case "sante-publique": return "Santé Publique";
      case "terrain-nord": return "Zone Nord";
      case "terrain-sud": return "Zone Sud";
      default: return tId;
    }
  }, []);

  return (
    <div className="p-1 overflow-y-auto h-100">
      {/* Header section with actions */}
      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-stretch align-items-sm-center gap-3 mb-4">
        <div>
          <h3 className="h5 text-dark font-weight-bold mb-1">
            <i className="fa-solid fa-users text-success me-2"></i>Gestion des Membres HISWACA
          </h3>
          <p className="text-secondary small mb-0">
            Ajoutez de nouveaux membres d'équipe, modifiez leurs rôles d'accès et gérez les profils synchronisés avec Firestore.
          </p>
        </div>

        <div className="d-flex justify-content-stretch">
          <button 
            className="btn text-white px-4 py-2.5 d-flex align-items-center justify-content-center gap-2 font-weight-semibold shadow-sm w-100 w-sm-auto"
            style={{ backgroundColor: "#10B981", borderRadius: "10px" }}
            onClick={handleOpenAddForm}
            id="members_add_new_btn"
          >
            <i className="fa-solid fa-user-plus"></i>
            <span>Nouveau Membre</span>
          </button>
        </div>
      </div>

      {/* Main Grid View */}
      <div className="row g-4">
        
        {/* Sidebar Controls & Stats */}
        <div className="col-12 col-lg-3">
          <div className="card border p-3 bg-light bg-opacity-50" style={{ borderRadius: "14px" }}>
            <h4 className="h6 font-weight-bold text-dark mb-3">Filtres et Statistiques</h4>
            
            {/* Search Input */}
            <div className="mb-3 position-relative">
              <span className="position-absolute top-50 start-0 translate-middle-y ms-2.5 text-secondary">
                <i className="fa-solid fa-magnifying-glass small"></i>
              </span>
              <input 
                type="text"
                className="form-control form-control-sm ps-5 border-secondary border-opacity-25 bg-white"
                placeholder="Rechercher par nom, email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ borderRadius: "8px" }}
              />
            </div>

            {/* Role Filter Selector */}
            <div className="mb-4">
              <label className="form-label small text-secondary font-weight-medium">Rôle d'accès</label>
              <select 
                className="form-select form-select-sm border-secondary border-opacity-25 bg-white"
                value={selectedRoleFilter}
                onChange={(e) => setSelectedRoleFilter(e.target.value)}
                style={{ borderRadius: "8px" }}
              >
                <option value="all">Tous les rôles</option>
                <option value="admin">Administrateur</option>
                <option value="coordinator">Coordinateur</option>
                <option value="supervisor">Superviseur</option>
                <option value="field_investigator">Enquêteur Terrain</option>
              </select>
            </div>

            {/* Micro Stats Panel */}
            <div className="border-top pt-3">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="small text-secondary">Total Membres :</span>
                <span className="badge bg-secondary font-weight-bold px-2.5 py-1">{members.length}</span>
              </div>
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="small text-secondary">Enquêteurs :</span>
                <span className="badge bg-success font-weight-bold px-2.5 py-1">
                  {members.filter(m => m.role === "field_investigator").length}
                </span>
              </div>
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="small text-secondary">Coordinateurs :</span>
                <span className="badge bg-primary font-weight-bold px-2.5 py-1">
                  {members.filter(m => m.role === "coordinator").length}
                </span>
              </div>
              <div className="d-flex justify-content-between align-items-center">
                <span className="small text-secondary">En ligne :</span>
                <span className="badge bg-success bg-opacity-25 text-success font-weight-bold px-2.5 py-1">
                  {members.filter(m => m.status === "online").length}
                </span>
              </div>
            </div>

            <div className="alert bg-success bg-opacity-10 border-0 p-3 rounded-3 mt-4 text-success small mb-0">
              <i className="fa-solid fa-circle-info me-1.5"></i>
              <strong>Synchronisation Firebase :</strong> Tous les comptes créés ici sont enregistrés dans Firestore et associés automatiquement dès la première connexion Firebase correspondante de l'utilisateur !
            </div>
          </div>
        </div>

        {/* Member list and forms */}
        <div className="col-12 col-lg-9">
          
          {/* Form Modal/Card */}
          {showForm && (
            <div className="card border-success border-opacity-50 p-4 mb-4 bg-light shadow-sm" style={{ borderRadius: "16px" }}>
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h4 className="h6 font-weight-bold text-dark mb-0 d-flex align-items-center gap-2">
                  <i className={`fa-solid ${editingMember ? "fa-user-pen text-primary" : "fa-user-plus text-success"}`}></i>
                  <span>{editingMember ? `Modifier le membre : ${editingMember.firstName} ${editingMember.lastName}` : "Ajouter un nouveau membre d'équipe"}</span>
                </h4>
                <button 
                  type="button" 
                  className="btn-close btn-sm" 
                  onClick={() => setShowForm(false)}
                ></button>
              </div>

              {formError && (
                <div className="alert alert-danger p-2.5 rounded-3 mb-3 small d-flex align-items-center gap-2">
                  <i className="fa-solid fa-triangle-exclamation"></i>
                  <span>{formError}</span>
                </div>
              )}

              {formSuccess && (
                <div className="alert alert-success p-2.5 rounded-3 mb-3 small d-flex align-items-center gap-2">
                  <i className="fa-solid fa-circle-check"></i>
                  <span>{formSuccess}</span>
                </div>
              )}

              <form onSubmit={handleSubmit}>
                <div className="row g-3">
                  <div className="col-12 col-sm-6">
                    <label className="form-label small text-secondary font-weight-semibold">Prénom *</label>
                    <input 
                      type="text"
                      className="form-control form-control-sm bg-white"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="ex: Jean"
                    />
                  </div>

                  <div className="col-12 col-sm-6">
                    <label className="form-label small text-secondary font-weight-semibold">Nom de famille *</label>
                    <input 
                      type="text"
                      className="form-control form-control-sm bg-white"
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="ex: Dupont"
                    />
                  </div>

                  <div className="col-12 col-sm-6">
                    <label className="form-label small text-secondary font-weight-semibold">E-mail de connexion *</label>
                    <input 
                      type="email"
                      className="form-control form-control-sm bg-white"
                      required
                      disabled={!!editingMember}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="ex: jean.dupont@hiswaca.org"
                    />
                  </div>

                  <div className="col-12 col-sm-6">
                    <label className="form-label small text-secondary font-weight-semibold">Téléphone</label>
                    <input 
                      type="text"
                      className="form-control form-control-sm bg-white"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="ex: +237 600 00 00 00"
                    />
                  </div>

                  <div className="col-12 col-sm-6">
                    <label className="form-label small text-secondary font-weight-semibold">Rôle d'accès HISWACA *</label>
                    {editingMember?.uid === user.uid ? (
                      <div className="form-control form-control-sm bg-light text-muted d-flex align-items-center">
                        <i className="fa-solid fa-lock me-2"></i> {getRoleDisplayName(user.role)}
                      </div>
                    ) : (
                      <select 
                        className="form-select form-select-sm bg-white"
                        required
                        value={role}
                        onChange={(e) => setRole(e.target.value as UserRole)}
                      >
                        <option value="field_investigator">Enquêteur Terrain (Visualisation, messagerie et envoi)</option>
                        <option value="supervisor">Superviseur (Supervision des enquêtes & validation)</option>
                        <option value="coordinator">Coordinateur (Création d'annonces, téléversement de documents)</option>
                        <option value="admin">Administrateur (Accès complet + gestion sécurité & membres)</option>
                      </select>
                    )}
                    {editingMember?.uid === user.uid && (
                      <div className="form-text text-muted small mt-1">Vous ne pouvez pas modifier votre propre rôle.</div>
                    )}
                  </div>

                  <div className="col-12 col-sm-6">
                    <label className="form-label small text-secondary font-weight-semibold">Équipe / Pôle *</label>
                    <select 
                      className="form-select form-select-sm bg-white"
                      required
                      value={teamId}
                      onChange={(e) => setTeamId(e.target.value)}
                    >
                      <option value="general">Général / Commun</option>
                      <option value="direction">Direction HISWACA</option>
                      <option value="sante-publique">Pôle Santé Publique</option>
                      <option value="terrain-nord">Équipe Zone Nord</option>
                      <option value="terrain-sud">Équipe Zone Sud</option>
                    </select>
                  </div>

                  <div className="col-12">
                    <label className="form-label small text-secondary font-weight-semibold">Localisation / Base d'opération</label>
                    <input 
                      type="text"
                      className="form-control form-control-sm bg-white"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="ex: Yaoundé, Cameroun / Bureau Abidjan"
                    />
                  </div>

                  <div className="col-12 d-flex justify-content-end gap-2 mt-4">
                    <button 
                      type="button" 
                      className="btn btn-outline-secondary btn-sm px-4" 
                      onClick={() => setShowForm(false)}
                      style={{ borderRadius: "8px" }}
                    >
                      Annuler
                    </button>
                    <button 
                      type="submit" 
                      className="btn text-white btn-sm px-4 font-weight-semibold shadow-sm" 
                      style={{ backgroundColor: "#10B981", borderRadius: "8px" }}
                      id="members_form_submit_btn"
                    >
                      <i className="fa-solid fa-floppy-disk me-1.5"></i>
                      <span>{editingMember ? "Enregistrer" : "Créer le compte"}</span>
                    </button>
                  </div>
                </div>
              </form>
            </div>
          )}

          {/* Members Card Grid */}
          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-success" role="status">
                <span className="visually-hidden">Chargement des membres...</span>
              </div>
              <p className="text-secondary small mt-2">Chargement de la liste des membres...</p>
            </div>
          ) : filteredMembers.length === 0 ? (
            <div className="text-center border py-5 rounded-4 bg-light bg-opacity-25">
              <div className="text-muted bg-secondary bg-opacity-10 d-inline-flex p-3 rounded-circle mb-3">
                <i className="fa-solid fa-user-slash fa-2x"></i>
              </div>
              <h5 className="h6 font-weight-bold text-dark">Aucun membre trouvé</h5>
              <p className="text-secondary small mb-0">Essayez de modifier vos filtres ou créez un nouveau compte membre d'équipe.</p>
            </div>
          ) : (
            <div className="row g-3">
              {filteredMembers.map((member) => (
                <div key={member.uid} className="col-12 col-md-6">
                  <MemberCard
                    member={member}
                    user={user}
                    onEdit={handleOpenEditForm}
                    onDelete={handleDeleteMember}
                    roleBadgeClass={getRoleBadgeClass}
                    roleDisplayName={getRoleDisplayName}
                    teamDisplayName={getTeamDisplayName}
                  />
                </div>
              ))}
            </div>
          )}

        </div>
      </div>

      {/* CONFIRM DELETE MODAL */}
      {memberToDelete && (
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
              <h5 className="font-weight-bold text-dark mb-2">Confirmation de suppression</h5>
              <p className="text-secondary text-xs mb-4">
                Êtes-vous sûr de vouloir supprimer le membre d'équipe <strong className="text-dark">"{memberToDelete.name}"</strong> ? Cette action est irréversible.
              </p>
              <div className="d-flex gap-2.5 justify-content-center">
                <button
                  type="button"
                  className="btn btn-light btn-sm px-4 text-xs"
                  onClick={() => setMemberToDelete(null)}
                >
                  Annuler
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm px-4 text-xs font-weight-bold"
                  onClick={confirmDeleteMember}
                >
                  Supprimer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
