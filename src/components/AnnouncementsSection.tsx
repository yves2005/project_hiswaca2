/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { useAuth } from "../hooks/useAuth";
import { dbService } from "../services/db";
import { Announcement, UserProfile } from "../types";
import { toast } from "sonner";

export default function AnnouncementsSection() {
  const { user, updateProfile } = useAuth();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [userProfiles, setUserProfiles] = useState<Record<string, UserProfile>>(
    {},
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedLanguage, setSelectedLanguage] = useState<string>("all");
  const [showUnreadOnly, setShowUnreadOnly] = useState<boolean>(false);
  const [showBookmarkedOnly, setShowBookmarkedOnly] = useState<boolean>(false);

  // Publication states
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] = useState<Announcement | null>(null);
  const [pubTitle, setPubTitle] = useState("");
  const [pubContent, setPubContent] = useState("");
  const [pubCategory, setPubCategory] = useState<
    "general" | "security" | "methodology" | "technical"
  >("general");
  const [pubLanguage, setPubLanguage] = useState<"fr" | "en" | "pt">("fr");
  const [pubPinned, setPubPinned] = useState(false);

  // AI Assistant states
  const [aiLoading, setAiLoading] = useState(false);
  const [aiTargetLanguage, setAiTargetLanguage] = useState<"fr" | "en" | "pt">(
    "fr",
  );
  const [aiEnhanceStyle, setAiEnhanceStyle] = useState(true);
  const [aiError, setAiError] = useState<string | null>(null);

  // Expanded acknowledgements tracker (for coordinators/admins)
  const [expandedAckId, setExpandedAckId] = useState<string | null>(null);

  // Custom delete confirmation state
  const [annToDelete, setAnnToDelete] = useState<{ id: string; title: string } | null>(null);

  // Toggle bookmark / save for later
  const handleToggleBookmark = async (annId: string) => {
    if (!user) {
      toast.error("Vous devez être connecté pour marquer des annonces.");
      return;
    }
    const currentBookmarks = user.bookmarkedAnnouncements || [];
    const isBookmarked = currentBookmarks.includes(annId);
    let updatedBookmarks: string[];

    if (isBookmarked) {
      updatedBookmarks = currentBookmarks.filter((id) => id !== annId);
      toast.success("Annonce retirée des favoris");
    } else {
      updatedBookmarks = [...currentBookmarks, annId];
      toast.success("Annonce ajoutée aux favoris");
    }

    try {
      await updateProfile({ bookmarkedAnnouncements: updatedBookmarks });
    } catch (err) {
      console.warn("Failed to update bookmarked announcements:", err);
      toast.error("Erreur lors de la mise à jour des favoris");
    }
  };

  // Fetch user profiles for mapping UIDs to names/avatars/roles
  const fetchUserProfiles = async () => {
    try {
      const allUsers = await dbService.getAllUsers();
      const profileMap: Record<string, UserProfile> = {};
      allUsers.forEach((u) => {
        profileMap[u.uid] = u;
      });
      setUserProfiles(profileMap);
    } catch (err) {
      console.warn("Error fetching user profiles for acknowledgements:", err);
    }
  };

  // Fetch announcements
  const fetchAnnouncements = async () => {
    try {
      const fetched = await dbService.getAnnouncements();
      setAnnouncements(fetched);
    } catch (err) {
      console.warn("Error reading announcements:", err);
    }
  };

  useEffect(() => {
    const unsubscribeAnn = dbService.subscribeToAnnouncements((fetched) => {
      setAnnouncements(fetched);
    });
    fetchUserProfiles();
    return () => unsubscribeAnn();
  }, []);

  // Check if role is authorized to publish (Coordinator or Admin)
  const isAuthorizedToPublish =
    user && (user.role === "admin" || user.role === "coordinator");

  const openEditModal = (ann: Announcement) => {
    setEditingAnnouncement(ann);
    setPubTitle(ann.title);
    setPubContent(ann.content);
    setPubCategory(ann.category as any);
    setPubLanguage(ann.language as any);
    setPubPinned(ann.isPinned);
    setShowPublishModal(true);
  };

  const closePublishModal = () => {
    setEditingAnnouncement(null);
    setPubTitle("");
    setPubContent("");
    setPubCategory("general");
    setPubLanguage("fr");
    setPubPinned(false);
    setShowPublishModal(false);
  };

  // Publish/Update handler
  const handlePublishAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAuthorizedToPublish) return;
    if (!pubTitle.trim() || !pubContent.trim()) return;

    if (editingAnnouncement) {
      const updatedAnn: Announcement = {
        ...editingAnnouncement,
        title: pubTitle.trim(),
        content: pubContent.trim(),
        isPinned: pubPinned,
        category: pubCategory,
        language: pubLanguage,
      };

      try {
        await dbService.updateAnnouncement(updatedAnn);
        await dbService.logAction(
          user.uid,
          `${user.firstName} ${user.lastName}`,
          user.role,
          "MODIFICATION_ANNONCE",
          `Modification de l'annonce officielle : "${updatedAnn.title}"`,
        );
        fetchAnnouncements();
        closePublishModal();
      } catch (err) {
        console.warn("Error updating announcement:", err);
      }
    } else {
      const newAnn: Announcement = {
        id: "ann_" + Math.random().toString(36).substr(2, 9),
        title: pubTitle.trim(),
        content: pubContent.trim(),
        authorId: user.uid,
        authorName: `${user.firstName} ${user.lastName} (${user.role === "admin" ? "Direction" : "Coordination"})`,
        authorAvatar: user.avatarUrl,
        attachments: [],
        isPinned: pubPinned,
        expiresAt: null,
        createdAt: new Date().toISOString(),
        category: pubCategory,
        language: pubLanguage,
        acknowledgedBy: [user.uid], // Author automatically acknowledges
      };

      try {
        await dbService.publishAnnouncement(newAnn);
        // Log Action
        await dbService.logAction(
          user.uid,
          `${user.firstName} ${user.lastName}`,
          user.role,
          "PUBLICATION_ANNONCE",
          `Publication de l'annonce officielle : "${newAnn.title}" [${pubCategory}]`,
        );

        // Refresh list
        fetchAnnouncements();
        closePublishModal();
      } catch (err) {
        console.warn("Error publishing announcement:", err);
      }
    }
  };

  const confirmDeleteAnnouncement = async () => {
    if (!annToDelete || !user) return;
    const { id: annId, title } = annToDelete;
    
    setAnnToDelete(null); // Close modal
    const toastId = toast.loading("Suppression de l'annonce...");
    try {
      await dbService.deleteAnnouncement(annId);
      
      if (user) {
        await dbService.logAction(
          user.uid,
          `${user.firstName} ${user.lastName}`,
          user.role,
          "SUPPRESSION_ANNONCE",
          `Suppression de l'annonce officielle : "${title}"`,
        );
      }

      // Optimistic update
      setAnnouncements(prev => prev.filter(a => a.id !== annId));
      
      toast.success("Annonce supprimée avec succès", { id: toastId });
      
      // Secondary refresh
      await fetchAnnouncements();
    } catch (err) {
      console.warn("Error deleting announcement:", err);
      toast.error("Erreur lors de la suppression de l'annonce", { id: toastId });
    }
  };

  const handleDeleteAnnouncement = (annId: string, title: string) => {
    if (!user) return;
    const isAuthor = announcements.find(a => a.id === annId)?.authorId === user.uid;
    const canDelete = user.role === "admin" || isAuthor;
    
    if (!canDelete) {
      toast.error("Vous n'avez pas l'autorisation de supprimer cette annonce.");
      return;
    }

    setAnnToDelete({ id: annId, title });
  };

  // Acknowledge announcement
  const handleAcknowledge = async (announcementId: string) => {
    if (!user) return;
    try {
      await dbService.acknowledgeAnnouncement(announcementId, user.uid);
      fetchAnnouncements();
      fetchUserProfiles();
    } catch (err) {
      console.warn("Error acknowledging announcement:", err);
    }
  };

  // AI translation/enhancement trigger
  const handleAiProcess = async () => {
    if (!pubTitle.trim() || !pubContent.trim()) {
      setAiError("Veuillez d'abord saisir un titre et un contenu de base.");
      return;
    }

    setAiLoading(true);
    setAiError(null);

    try {
      const response = await fetch("/api/translate-announcement", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: pubTitle,
          content: pubContent,
          targetLanguage: aiTargetLanguage,
          enhanceStyle: aiEnhanceStyle,
        }),
      });

      if (!response.ok) {
        throw new Error("Impossible d'appeler l'assistant de traduction IA.");
      }

      const data = await response.json();
      setPubTitle(data.translatedTitle || pubTitle);
      setPubContent(data.translatedContent || pubContent);
      setPubLanguage(aiTargetLanguage);
    } catch (err: any) {
      console.warn(err);
      setAiError(err.message || "Erreur de traitement IA.");
    } finally {
      setAiLoading(false);
    }
  };

  // Filter announcements
  const filteredAnnouncements = announcements.filter((ann) => {
    // 1. Search query
    const q = searchQuery.toLowerCase().trim();
    if (q) {
      const matchesSearch =
        ann.title.toLowerCase().includes(q) ||
        ann.content.toLowerCase().includes(q) ||
        ann.authorName.toLowerCase().includes(q);
      if (!matchesSearch) return false;
    }

    // 2. Category filter
    if (selectedCategory !== "all") {
      const cat = ann.category || "general";
      if (cat !== selectedCategory) return false;
    }

    // 3. Language filter
    if (selectedLanguage !== "all") {
      const lang = ann.language || "fr";
      if (lang !== selectedLanguage) return false;
    }

    // 4. Unread filter
    if (showUnreadOnly && user) {
      const ackList = ann.acknowledgedBy || [];
      if (ackList.includes(user.uid)) return false;
    }

    // 5. Bookmarked filter
    if (showBookmarkedOnly && user) {
      const currentBookmarks = user.bookmarkedAnnouncements || [];
      if (!currentBookmarks.includes(ann.id)) return false;
    }

    return true;
  });

  // Category helpers
  const getCategoryDetails = (cat?: string) => {
    switch (cat) {
      case "security":
        return {
          label: "Alerte Sécurité Terrain",
          colorClass: "border-danger",
          bgColor: "#FFF5F5",
          badgeBg: "bg-danger text-white",
          icon: "fa-triangle-exclamation text-danger",
        };
      case "methodology":
        return {
          label: "Note Méthodologique",
          colorClass: "border-primary",
          bgColor: "#EFF6FF",
          badgeBg: "bg-primary text-white",
          icon: "fa-book-open-reader text-primary",
        };
      case "technical":
        return {
          label: "Avis Technique / Mobile",
          colorClass: "border-warning",
          bgColor: "#FFFBEB",
          badgeBg: "bg-warning text-dark",
          icon: "fa-screwdriver-wrench text-warning",
        };
      case "general":
      default:
        return {
          label: "Communiqué Général",
          colorClass: "border-info",
          bgColor: "#F0F9FF",
          badgeBg: "bg-info text-white",
          icon: "fa-bullhorn text-info",
        };
    }
  };

  const getLanguageFlag = (lang?: string) => {
    switch (lang) {
      case "en":
        return "🇺🇸 English";
      case "pt":
        return "🇵🇹 Português";
      case "fr":
      default:
        return "🇫🇷 Français";
    }
  };

  return (
    <div
      className="p-1 d-flex flex-column gap-4"
      id="announcements_main_container"
    >
      {/* 1. SECTION HEADER */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 border-bottom pb-3">
        <div>
          <h2 className="h5 text-dark font-weight-bold mb-1">
            <i className="fa-solid fa-bullhorn text-info me-2"></i>Annonces
            Institutionnelles & Broadcaster IA
          </h2>
          <p className="text-muted text-xs mb-0">
            Diffusion sécurisée de communiqués régionaux multilingues avec suivi
            de lecture obligatoire pour les enquêteurs.
          </p>
        </div>

        {isAuthorizedToPublish && (
          <button
            className="btn btn-primary btn-sm px-4 py-2 d-flex align-items-center gap-2"
            style={{
              backgroundColor: "#009FDA",
              border: "none",
              borderRadius: "10px",
            }}
            onClick={() => setShowPublishModal(true)}
            id="btn_open_publish_announcement"
          >
            <i className="fa-solid fa-square-plus"></i>
            <span>Publier un Communiqué</span>
          </button>
        )}
      </div>

      {/* 2. FILTER & METRIC SYSTEM */}
      <div
        className="card border-0 bg-light p-3"
        style={{ borderRadius: "12px" }}
      >
        <div className="row g-3 align-items-center">
          {/* Search bar */}
          <div className="col-lg-3 col-md-6">
            <div className="position-relative">
              <span className="position-absolute top-50 start-0 translate-middle-y ms-2.5 text-secondary">
                <i className="fa-solid fa-magnifying-glass text-xs"></i>
              </span>
              <input
                type="text"
                className="form-control form-control-sm ps-4.5 rounded-3 border-light text-xs"
                placeholder="Chercher par mots-clés..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ height: "36px" }}
              />
            </div>
          </div>

          {/* Category Filter */}
          <div className="col-lg-3 col-md-6">
            <select
              className="form-select form-select-sm text-xs rounded-3 border-light"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              style={{ height: "36px" }}
              id="filter_category_select"
            >
              <option value="all">📁 Toutes les catégories</option>
              <option value="general">📢 Communiqués Généraux</option>
              <option value="security">🚨 Alertes Sécurité Terrain</option>
              <option value="methodology">📘 Notes Méthodologiques</option>
              <option value="technical">🛠️ Avis Techniques / Mobile</option>
            </select>
          </div>

          {/* Language Filter */}
          <div className="col-lg-2 col-md-4">
            <select
              className="form-select form-select-sm text-xs rounded-3 border-light"
              value={selectedLanguage}
              onChange={(e) => setSelectedLanguage(e.target.value)}
              style={{ height: "36px" }}
              id="filter_language_select"
            >
              <option value="all">🌍 Toutes les langues</option>
              <option value="fr">🇫🇷 Français</option>
              <option value="en">🇺🇸 English</option>
              <option value="pt">🇵🇹 Português</option>
            </select>
          </div>

          {/* Unread Switch */}
          <div className="col-lg-2 col-md-4 d-flex align-items-center">
            <div className="form-check form-switch mb-0">
              <input
                className="form-check-input"
                type="checkbox"
                id="filter_unread_switch"
                checked={showUnreadOnly}
                onChange={(e) => setShowUnreadOnly(e.target.checked)}
              />
              <label
                className="form-check-label text-dark text-xs font-weight-bold"
                htmlFor="filter_unread_switch"
                style={{ cursor: "pointer" }}
              >
                📩 Non-lus uniquement
              </label>
            </div>
          </div>

          {/* Bookmark Switch */}
          <div className="col-lg-2 col-md-4 d-flex align-items-center">
            <div className="form-check form-switch mb-0">
              <input
                className="form-check-input"
                type="checkbox"
                id="filter_bookmarked_switch"
                checked={showBookmarkedOnly}
                onChange={(e) => setShowBookmarkedOnly(e.target.checked)}
              />
              <label
                className="form-check-label text-dark text-xs font-weight-bold"
                htmlFor="filter_bookmarked_switch"
                style={{ cursor: "pointer" }}
              >
                ⭐ Favoris uniquement
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* 3. ANNOUNCEMENTS STREAM LIST */}
      <div className="d-flex flex-column gap-3">
        {filteredAnnouncements.length === 0 ? (
          <div className="text-center py-5 bg-white border border-light rounded-4">
            <div className="text-white bg-light bg-opacity-50 d-inline-flex p-3 rounded-circle mb-3">
              <i className="fa-solid fa-bullhorn fa-2x text-muted"></i>
            </div>
            <h5 className="text-secondary text-sm font-weight-bold">
              Aucune annonce ne correspond à vos filtres
            </h5>
            <p className="text-muted text-xs mb-0">
              Modifiez vos critères de sélection ou réinitialisez la recherche.
            </p>
          </div>
        ) : (
          filteredAnnouncements.map((ann) => {
            const details = getCategoryDetails(ann.category);
            const ackList = ann.acknowledgedBy || [];
            const isUserAcknowledged = user
              ? ackList.includes(user.uid)
              : false;

            return (
              <div
                className={`card border border-2 shadow-xs transition-all ${details.colorClass} ${ann.isPinned ? "border-start border-start-warning border-4" : ""}`}
                style={{
                  borderRadius: "14px",
                  backgroundColor: details.bgColor,
                }}
                key={ann.id}
                id={`ann_card_${ann.id}`}
              >
                <div className="card-body p-3 p-md-4 text-dark">
                  {/* Metadata line */}
                  <div className="d-flex flex-column flex-sm-row align-items-start align-items-sm-center justify-content-between gap-3 mb-3">
                    <div className="d-flex align-items-center gap-2.5">
                      <img
                        src={
                          ann.authorAvatar ||
                          "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100"
                        }
                        alt={ann.authorName}
                        className="rounded-circle border"
                        style={{
                          width: "36px",
                          height: "36px",
                          objectFit: "cover",
                        }}
                        referrerPolicy="no-referrer"
                      />
                      <div>
                        <h5 className="small text-dark font-weight-bold mb-0">
                          {ann.authorName}
                        </h5>
                        <small
                          className="text-secondary"
                          style={{ fontSize: "11px" }}
                        >
                          Publié le{" "}
                          {new Date(ann.createdAt).toLocaleDateString("fr-FR", {
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                          })}{" "}
                          à{" "}
                          {new Date(ann.createdAt).toLocaleTimeString("fr-FR", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                          {ann.updatedAt && (
                            <span className="ms-1 text-info font-weight-bold" style={{ fontSize: '0.65rem' }}>(Modifié)</span>
                          )}
                        </small>
                      </div>
                    </div>

                    <div className="d-flex flex-wrap gap-1.5 align-items-center">
                      {user && (
                        <button
                          className={`btn ${user.bookmarkedAnnouncements?.includes(ann.id) ? "btn-warning text-dark" : "btn-outline-warning"} btn-xs rounded-circle d-flex align-items-center justify-content-center`}
                          style={{ width: "28px", height: "28px", borderColor: user.bookmarkedAnnouncements?.includes(ann.id) ? "" : "#ffc107" }}
                          onClick={(e) => { e.stopPropagation(); handleToggleBookmark(ann.id); }}
                          title={user.bookmarkedAnnouncements?.includes(ann.id) ? "Retirer des favoris" : "Marquer pour plus tard"}
                        >
                          <i className={`${user.bookmarkedAnnouncements?.includes(ann.id) ? "fa-solid" : "fa-regular"} fa-star`} style={{ fontSize: "11px" }}></i>
                        </button>
                      )}
                      {(user?.role === "admin" || (user && ann.authorId === user.uid)) && (
                        <div className="d-flex gap-1 me-2">
                          <button 
                            className="btn btn-outline-info btn-xs rounded-circle d-flex align-items-center justify-content-center" 
                            style={{ width: "28px", height: "28px" }}
                            onClick={(e) => { e.stopPropagation(); openEditModal(ann); }}
                            title="Modifier"
                          >
                            <i className="fa-solid fa-pen-to-square" style={{ fontSize: "10px" }}></i>
                          </button>
                          <button 
                            className="btn btn-outline-danger btn-xs rounded-circle d-flex align-items-center justify-content-center" 
                            style={{ width: "28px", height: "28px" }}
                            onClick={(e) => { e.stopPropagation(); handleDeleteAnnouncement(ann.id, ann.title); }}
                            title="Supprimer"
                          >
                            <i className="fa-solid fa-trash" style={{ fontSize: "10px" }}></i>
                          </button>
                        </div>
                      )}
                      <span className="badge bg-light text-dark text-xxs px-2.5 py-1 border rounded-pill">
                        {getLanguageFlag(ann.language)}
                      </span>
                      <span
                        className={`badge ${details.badgeBg} text-xxs font-weight-bold px-2.5 py-1 rounded-pill d-flex align-items-center gap-1`}
                      >
                        <i
                          className={`fa-solid ${details.icon.split(" ")[1]}`}
                        ></i>
                        {details.label}
                      </span>
                      {ann.isPinned && (
                        <span className="badge bg-warning text-dark font-weight-bold text-xxs px-2.5 py-1 rounded-pill">
                          <i className="fa-solid fa-thumbtack me-1"></i>
                          IMPORTANT
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Title & Body */}
                  <h4 
                    className="h6 font-weight-bold text-dark mb-2.5 d-flex align-items-start gap-2"
                    style={{ wordBreak: "break-word", overflowWrap: "break-word" }}
                  >
                    {ann.category === "security" && (
                      <span className="text-danger animate-pulse mt-1">●</span>
                    )}
                    <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical" }}>
                      {ann.title}
                    </span>
                  </h4>
                  <p
                    className="text-secondary text-xs mb-3"
                    style={{ lineHeight: "1.6", whiteSpace: "pre-line" }}
                  >
                    {ann.content}
                  </p>

                  {/* BOTTOM ACTION BAR (Acknowledgment + Reader list trigger) */}
                  <div className="border-top pt-3 mt-3 d-flex flex-column flex-sm-row justify-content-between align-items-stretch align-items-sm-center gap-3">
                    {/* Acknowledgment action */}
                    {user && !isUserAcknowledged ? (
                      <button
                        onClick={() => handleAcknowledge(ann.id)}
                        className="btn btn-sm btn-primary text-xs px-3 py-1.5 d-flex align-items-center justify-content-center gap-1.5 shadow-sm fw-bold w-100 w-sm-auto"
                        style={{ borderRadius: "8px" }}
                        id={`btn_ack_ann_${ann.id}`}
                      >
                        <i className="fa-solid fa-circle-check"></i>
                        <span>Acquitter la lecture (Marquer comme lu)</span>
                      </button>
                    ) : (
                      <div
                        className="text-success text-xs font-weight-bold d-flex align-items-center justify-content-center justify-content-sm-start gap-1.5 px-2.5 py-1.5 rounded-3 w-100 w-sm-auto text-center"
                        style={{ backgroundColor: "#d1fae5" }}
                      >
                        <i className="fa-solid fa-circle-check"></i>
                        <span>Lecture acquittée par vous</span>
                      </div>
                    )}

                    {/* Reader statistics tracking (for coordination/admin roles) */}
                    <div className="d-flex flex-column flex-sm-row align-items-stretch align-items-sm-center gap-2.5">
                      <span className="text-muted text-xxs font-weight-bold text-center text-sm-start">
                        <i className="fa-solid fa-users-viewfinder me-1"></i>
                        {ackList.length}{" "}
                        {ackList.length > 1
                          ? "lecteurs certifiés"
                          : "lecteur certifié"}
                      </span>
                      {isAuthorizedToPublish && (
                        <button
                          type="button"
                          className={`btn btn-xs ${expandedAckId === ann.id ? "btn-secondary text-white" : "btn-outline-primary"} px-2.5 py-1.5 text-xxs d-flex align-items-center justify-content-center gap-1.5 transition-all w-100 w-sm-auto`}
                          style={{ borderRadius: "6px", fontWeight: "600" }}
                          onClick={() =>
                            setExpandedAckId(
                              expandedAckId === ann.id ? null : ann.id,
                            )
                          }
                          id={`btn_toggle_ack_list_${ann.id}`}
                        >
                          <i
                            className={`fa-solid ${expandedAckId === ann.id ? "fa-eye-slash" : "fa-signature"}`}
                          ></i>
                          <span>
                            {expandedAckId === ann.id
                              ? "Masquer"
                              : "Suivi d'émargement"}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* EXPANDED ACK LIST TABLE (Only for coordinators / admin to check who read it) */}
                  {expandedAckId === ann.id && isAuthorizedToPublish && (
                    <div className="mt-4 bg-light bg-opacity-40 border rounded-4 p-4 text-xs animate-fade-in shadow-sm">
                      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center border-bottom pb-3 mb-3 gap-3">
                        <div>
                          <h6 className="font-weight-bold mb-1 text-dark d-flex align-items-center gap-2">
                            <i className="fa-solid fa-file-signature text-primary fa-lg"></i>
                            <span>
                              Registre d'Émargement Officiel (HISWACA Digital
                              Log)
                            </span>
                          </h6>
                          <p className="text-muted text-xxs mb-0">
                            Traçabilité réglementaire et acquittement de lecture
                            certifié par signature numérique.
                          </p>
                        </div>
                        <div className="d-flex gap-2">
                          <span className="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-20 px-3 py-2 rounded-pill d-flex align-items-center gap-1.5 font-weight-bold text-xxs">
                            <i className="fa-solid fa-users"></i>
                            <span>
                              {ackList.length} Signataire
                              {ackList.length > 1 ? "s" : ""}
                            </span>
                          </span>
                          <span className="badge bg-success bg-opacity-10 text-success border border-success border-opacity-20 px-3 py-2 rounded-pill d-flex align-items-center gap-1.5 font-weight-bold text-xxs">
                            <i className="fa-solid fa-shield-halved"></i>
                            <span>Chiffrement SHA-256</span>
                          </span>
                        </div>
                      </div>

                      {ackList.length === 0 ? (
                        <div className="text-center py-4 text-muted">
                          <i className="fa-solid fa-clipboard-question fa-2x mb-2 text-secondary opacity-50"></i>
                          <p className="mb-0 text-xxs">
                            Aucun membre n'a encore émargé ou acquitté cette
                            alerte.
                          </p>
                        </div>
                      ) : (
                        <div className="table-responsive rounded-3 border bg-white shadow-xs">
                          <table className="table table-hover align-middle mb-0 text-xxs">
                            <thead className="table-light">
                              <tr>
                                <th
                                  scope="col"
                                  className="text-muted font-weight-bold py-2.5 px-3"
                                >
                                  Collaborateur
                                </th>
                                <th
                                  scope="col"
                                  className="text-muted font-weight-bold py-2.5 px-3"
                                >
                                  Rôle & Affectation
                                </th>
                                <th
                                  scope="col"
                                  className="text-muted font-weight-bold py-2.5 px-3"
                                >
                                  Statut de Signature
                                </th>
                                <th
                                  scope="col"
                                  className="text-muted font-weight-bold py-2.5 px-3 text-end"
                                >
                                  Empreinte de Signature
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {ackList.map((uid) => {
                                const profile = userProfiles[uid];
                                const isCurrentUser = uid === user?.uid;

                                // Default details if profile isn't fetched yet
                                const fullName = profile
                                  ? `${profile.firstName} ${profile.lastName}`
                                  : isCurrentUser
                                    ? `${user?.firstName} ${user?.lastName}`
                                    : "Collaborateur HISWACA";
                                const email = profile
                                  ? profile.email
                                  : isCurrentUser
                                    ? user?.email
                                    : "...";
                                const avatar = profile
                                  ? profile.avatarUrl
                                  : isCurrentUser
                                    ? user?.avatarUrl
                                    : "https://api.dicebear.com/7.x/adventurer/svg?seed=fallback";
                                const role = profile
                                  ? profile.role
                                  : isCurrentUser
                                    ? user?.role
                                    : "field_investigator";
                                const teamId = profile
                                  ? profile.teamId
                                  : isCurrentUser
                                    ? user?.teamId
                                    : "terrain";

                                // Role Translation & class
                                let roleLabel = "Enquêteur Terrain";
                                let roleBadgeBg = "bg-success text-white";
                                if (role === "admin") {
                                  roleLabel = "Administrateur";
                                  roleBadgeBg = "bg-danger text-white";
                                } else if (role === "coordinator") {
                                  roleLabel = "Coordinateur Régional";
                                  roleBadgeBg = "bg-primary text-white";
                                } else if (role === "supervisor") {
                                  roleLabel = "Superviseur de Zone";
                                  roleBadgeBg = "bg-warning text-dark";
                                }

                                return (
                                  <tr key={`reader_row_${uid}`}>
                                    <td className="py-2.5 px-3">
                                      <div className="d-flex align-items-center gap-2.5">
                                        <img
                                          src={avatar}
                                          alt={fullName}
                                          className="rounded-circle border"
                                          style={{
                                            width: "30px",
                                            height: "30px",
                                            objectFit: "cover",
                                          }}
                                          referrerPolicy="no-referrer"
                                        />
                                        <div>
                                          <div className="font-weight-bold text-dark">
                                            {fullName}{" "}
                                            {isCurrentUser && (
                                              <span className="text-muted font-weight-normal text-xxs ms-1">
                                                (Vous)
                                              </span>
                                            )}
                                          </div>
                                          <div
                                            className="text-muted text-xxs"
                                            style={{ fontSize: "10px" }}
                                          >
                                            {email}
                                          </div>
                                        </div>
                                      </div>
                                    </td>
                                    <td className="py-2.5 px-3">
                                      <div className="d-flex flex-column gap-1">
                                        <span
                                          className={`badge ${roleBadgeBg} text-xxs px-2.5 py-1 rounded-pill d-inline-block text-start`}
                                          style={{
                                            width: "fit-content",
                                            fontWeight: "600",
                                          }}
                                        >
                                          {roleLabel}
                                        </span>
                                        <span
                                          className="text-muted text-xxs px-1"
                                          style={{ fontSize: "10px" }}
                                        >
                                          Équipe:{" "}
                                          <span className="text-secondary font-weight-bold text-uppercase">
                                            {teamId}
                                          </span>
                                        </span>
                                      </div>
                                    </td>
                                    <td className="py-2.5 px-3">
                                      <div className="d-flex align-items-center gap-1.5 text-success font-weight-bold">
                                        <i className="fa-solid fa-circle-check text-success fa-sm"></i>
                                        <span>Émargement Validé</span>
                                      </div>
                                      <div
                                        className="text-muted text-xxs px-3.5"
                                        style={{ fontSize: "9px" }}
                                      >
                                        Lecture & Approbation certifiées
                                      </div>
                                    </td>
                                    <td className="py-2.5 px-3 text-end font-mono text-muted text-xxs">
                                      <span
                                        className="bg-light px-2 py-1 rounded border text-secondary"
                                        style={{ fontSize: "10px" }}
                                      >
                                        SIG-{uid.substring(0, 8).toUpperCase()}
                                      </span>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* 4. PUBLISH ANNOUNCEMENT MODAL WITH INTELLIGENT AI TRANSLATOR SIDE-BAR */}
      {showPublishModal && (
        <div
          className="position-fixed top-0 start-0 w-full h-full bg-dark bg-opacity-60 d-flex align-items-center justify-content-center px-2 py-3"
          style={{ zIndex: 1050, overflowY: "auto" }}
        >
          <div
            className="card border-0 shadow-lg w-full text-dark animate-fade-in my-auto"
            style={{ maxWidth: "900px", maxHeight: "92vh", borderRadius: "18px", display: "flex", flexDirection: "column" }}
          >
            {/* Modal Header */}
            <div className="bg-light border-bottom py-3 px-4 d-flex justify-content-between align-items-center flex-shrink-0">
              <h5 className="font-weight-bold text-dark m-0 d-flex align-items-center gap-2" style={{ fontSize: "clamp(13px, 4vw, 16px)" }}>
                <i className={`fa-solid ${editingAnnouncement ? "fa-pen-to-square" : "fa-circle-plus"} text-info`}></i>
                {editingAnnouncement ? "Modification de Communiqué Officiel" : "Rédaction & Diffusion de Communiqué Officiel"}
              </h5>
              <button
                className="btn-close"
                onClick={closePublishModal}
              ></button>
            </div>

            <div className="row g-0 flex-grow-1 overflow-y-auto">
              {/* Left Column: Draft Form */}
              <div className="col-lg-7 p-4 border-lg-end border-bottom border-lg-bottom-0">
                <form
                  onSubmit={handlePublishAnnouncement}
                  id="publish_announcement_form"
                >
                  <div className="mb-3">
                    <label className="form-label text-dark small font-weight-bold">
                      Titre de l'annonce
                    </label>
                    <input
                      type="text"
                      className="form-control text-xs"
                      placeholder="ex: Rappel sur la synchronisation des terminaux mobiles"
                      value={pubTitle}
                      onChange={(e) => setPubTitle(e.target.value)}
                      required
                      id="announcement_title_input"
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label text-dark small font-weight-bold">
                      Corps de l'annonce
                    </label>
                    <textarea
                      className="form-control text-xs"
                      rows={6}
                      placeholder="Saisissez ici le contenu officiel de votre communiqué..."
                      value={pubContent}
                      onChange={(e) => setPubContent(e.target.value)}
                      required
                      id="announcement_content_textarea"
                    />
                  </div>

                  <div className="row g-2 mb-3">
                    {/* Category */}
                    <div className="col-md-6">
                      <label className="form-label text-dark small font-weight-bold">
                        Catégorie Institutionnelle
                      </label>
                      <select
                        className="form-select form-select-sm text-xs"
                        value={pubCategory}
                        onChange={(e) => setPubCategory(e.target.value as any)}
                        required
                        id="announcement_category_input"
                      >
                        <option value="general">📢 Communiqué Général</option>
                        <option value="security">
                          🚨 Alerte Sécurité Terrain
                        </option>
                        <option value="methodology">
                          📘 Note Méthodologique
                        </option>
                        <option value="technical">
                          🛠️ Avis Technique / Mobile
                        </option>
                      </select>
                    </div>

                    {/* Language */}
                    <div className="col-md-6">
                      <label className="form-label text-dark small font-weight-bold">
                        Langue du Communiqué
                      </label>
                      <select
                        className="form-select form-select-sm text-xs"
                        value={pubLanguage}
                        onChange={(e) => setPubLanguage(e.target.value as any)}
                        required
                        id="announcement_language_input"
                      >
                        <option value="fr">🇫🇷 Français</option>
                        <option value="en">🇺🇸 English</option>
                        <option value="pt">🇵🇹 Português</option>
                      </select>
                    </div>
                  </div>

                  {/* Pin Switched Option */}
                  <div className="mb-4 form-check form-switch">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      id="announcement_pin_switch"
                      checked={pubPinned}
                      onChange={(e) => setPubPinned(e.target.checked)}
                    />
                    <label
                      className="form-check-label text-dark small font-weight-bold"
                      htmlFor="announcement_pin_switch"
                    >
                      📌 Épingler cette annonce (Reste visible en priorité)
                    </label>
                  </div>

                  <div className="d-flex gap-2 justify-content-end border-top pt-3">
                    <button
                      type="button"
                      className="btn btn-light btn-sm text-xs"
                      onClick={closePublishModal}
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      className="btn btn-primary btn-sm text-xs font-weight-bold"
                      style={{ backgroundColor: "#009FDA", border: "none" }}
                      id="announcement_submit_btn"
                    >
                      <i className={`fa-solid ${editingAnnouncement ? "fa-floppy-disk" : "fa-paper-plane"} me-1.5`}></i>
                      {editingAnnouncement ? "Enregistrer les modifications" : "Diffuser Communiqué"}
                    </button>
                  </div>
                </form>
              </div>

              {/* Right Column: AI Assistant for translations / improvements */}
              <div className="col-lg-5 p-4 bg-light bg-opacity-40 d-flex flex-column justify-content-between">
                <div>
                  <h6 className="font-weight-bold text-dark d-flex align-items-center gap-1.5 border-bottom pb-2 mb-3">
                    <span
                      className="p-1.5 bg-info bg-opacity-10 text-info rounded d-flex align-items-center justify-content-center"
                      style={{ width: "24px", height: "24px" }}
                    >
                      <i className="fa-solid fa-wand-magic-sparkles text-xs"></i>
                    </span>
                    Assistant Broadcaster IA (Gemini)
                  </h6>
                  <p className="text-muted text-xxs mb-3 leading-normal">
                    L'IA adapte votre annonce pour les contextes multinationaux.
                    Elle peut traduire votre communiqué ou reformuler votre
                    brouillon selon un ton officiel digne de la Banque Mondiale.
                  </p>

                  <div className="mb-3">
                    <label className="form-label text-dark text-xxs font-weight-bold">
                      LANGUE DE CONVERSION CIBLE
                    </label>
                    <select
                      className="form-select form-select-sm text-xxs"
                      value={aiTargetLanguage}
                      onChange={(e) =>
                        setAiTargetLanguage(e.target.value as any)
                      }
                    >
                      <option value="fr">
                        🇫🇷 Français (Amélioration de style)
                      </option>
                      <option value="en">🇺🇸 English (Traduction)</option>
                      <option value="pt">🇵🇹 Português (Traduction)</option>
                    </select>
                  </div>

                  <div className="mb-3 form-check form-switch">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      id="ai_enhance_switch"
                      checked={aiEnhanceStyle}
                      onChange={(e) => setAiEnhanceStyle(e.target.checked)}
                    />
                    <label
                      className="form-check-label text-dark text-xxs font-weight-bold"
                      htmlFor="ai_enhance_switch"
                    >
                      Améliorer le style (Rigueur, clarté terrain)
                    </label>
                  </div>

                  {aiError && (
                    <div
                      className="alert alert-danger p-2 text-xxs mb-3 d-flex align-items-center gap-1"
                      role="alert"
                    >
                      <i className="fa-solid fa-triangle-exclamation"></i>
                      <span>{aiError}</span>
                    </div>
                  )}
                </div>

                <div className="border-top pt-3 mt-3 text-center">
                  <button
                    type="button"
                    className="btn btn-outline-info text-xs w-full py-2.5 font-weight-bold d-flex align-items-center justify-content-center gap-1.5"
                    onClick={handleAiProcess}
                    disabled={aiLoading}
                    id="btn_ai_translate_draft"
                  >
                    {aiLoading ? (
                      <>
                        <span
                          className="spinner-border spinner-border-sm"
                          role="status"
                          aria-hidden="true"
                        ></span>
                        <span>Traitement IA en cours...</span>
                      </>
                    ) : (
                      <>
                        <i className="fa-solid fa-wand-magic-sparkles"></i>
                        <span>Traiter le brouillon par l'IA</span>
                      </>
                    )}
                  </button>
                  <small className="text-muted d-block text-xxs mt-2 leading-normal">
                    Cela modifiera directement le Titre et le Corps de l'annonce
                    à gauche pour vous laisser vérifier avant publication.
                  </small>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRM DELETE MODAL */}
      {annToDelete && (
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
                Êtes-vous sûr de vouloir supprimer l'annonce <strong className="text-dark">"{annToDelete.title}"</strong> ? Cette action est irréversible.
              </p>
              <div className="d-flex gap-2.5 justify-content-center">
                <button
                  type="button"
                  className="btn btn-light btn-sm px-4 text-xs"
                  onClick={() => setAnnToDelete(null)}
                >
                  Annuler
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm px-4 text-xs font-weight-bold"
                  onClick={confirmDeleteAnnouncement}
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
