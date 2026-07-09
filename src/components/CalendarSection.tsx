/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { useAuth } from "../hooks/useAuth";
import { dbService } from "../services/db";
import { CalendarEvent, UserProfile } from "../types";
import { toast } from "sonner";
import { motion, AnimatePresence } from "motion/react";

export default function CalendarSection() {
  const { user } = useAuth();
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [eventToDelete, setEventToDelete] = useState<{ id: string; title: string } | null>(null);

  // New/Edit Event states
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [evtTitle, setEvtTitle] = useState("");
  const [evtDesc, setEvtDesc] = useState("");
  const [evtDate, setEvtDate] = useState("");
  const [evtTime, setEvtTime] = useState("");
  const [evtLocation, setEvtLocation] = useState("");
  const [evtCategory, setEvtCategory] = useState("briefing"); // New: category of activity
  const [evtDuration, setEvtDuration] = useState(60); // New: duration in minutes
  const [evtParticipants, setEvtParticipants] = useState<string[]>([]);
  const [participantSearch, setParticipantSearch] = useState("");
  const [manualParticipantEmail, setManualParticipantEmail] = useState("");
  const [userProfiles, setUserProfiles] = useState<UserProfile[]>([]);

  // Fetch events
  const fetchEvents = async () => {
    try {
      const fetched = await dbService.getEvents();
      const visibleEvents = fetched.filter(e => 
        e.createdBy === user?.uid || 
        (user?.email && e.participants?.includes(user.email))
      );
      setEvents(visibleEvents);
    } catch (err) {
      console.warn("Error fetching events:", err);
    }
  };

  useEffect(() => {
    const unsubscribeEvents = dbService.subscribeToEvents((fetched) => {
      const visibleEvents = fetched.filter(e => 
        e.createdBy === user?.uid || 
        (user?.email && e.participants?.includes(user.email))
      );
      setEvents(visibleEvents);
    });
    const unsubscribeUsers = dbService.subscribeToUsers((fetchedUsers) => {
      setUserProfiles(fetchedUsers);
    });
    return () => {
      unsubscribeEvents();
      unsubscribeUsers();
    };
  }, []);

  // Write permissions (Supervisor, Coordinator, Admin)
  const canSchedule = user && ["admin", "coordinator", "supervisor"].includes(user.role);
  
  // Can delete if admin OR if they created the event
  const canModify = (evt: CalendarEvent) => {
    if (!user) return false;
    if (user.role === "admin") return true;
    return evt.createdBy === user.uid;
  };

  const openEditModal = (event: CalendarEvent) => {
    const startDate = new Date(event.startDate);
    const endDate = new Date(event.endDate);
    const diffMs = endDate.getTime() - startDate.getTime();
    const diffMins = Math.round(diffMs / 60000);

    setEditingEvent(event);
    setEvtTitle(event.title);
    setEvtDesc(event.description || "");
    setEvtDate(startDate.toISOString().split("T")[0]);
    setEvtTime(startDate.toTimeString().split(" ")[0].substring(0, 5));
    setEvtLocation(event.location);
    setEvtCategory(event.category || "briefing");
    setEvtDuration(diffMins || 60);
    setEvtParticipants(event.participants || []);
    setShowAddModal(true);
  };

  const closeModal = () => {
    setEditingEvent(null);
    setEvtTitle("");
    setEvtDesc("");
    setEvtDate("");
    setEvtTime("");
    setEvtLocation("");
    setEvtCategory("briefing");
    setEvtDuration(60);
    setEvtParticipants([]);
    setParticipantSearch("");
    setManualParticipantEmail("");
    setShowAddModal(false);
  };

  // Form submit handler
  const handleAddEventSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !canSchedule) return;
    if (!evtTitle.trim() || !evtDate || !evtTime) return;

    const toastId = toast.loading(editingEvent ? "Mise à jour de l'activité..." : "Création de l'activité...");

    // Build ISO timestamp
    const fullStartDate = new Date(`${evtDate}T${evtTime}`);
    const fullEndDate = new Date(fullStartDate.getTime() + evtDuration * 60000);

    const participantsList = evtParticipants;

    if (editingEvent) {
      const updatedEvent: CalendarEvent = {
        ...editingEvent,
        title: evtTitle.trim(),
        description: evtDesc.trim(),
        startDate: fullStartDate.toISOString(),
        endDate: fullEndDate.toISOString(),
        location: evtLocation.trim() || "Visioconférence en ligne",
        participants: participantsList,
        category: evtCategory,
      };

      try {
        await dbService.updateEvent(updatedEvent, user);
        await dbService.logAction(user.uid, `${user.firstName} ${user.lastName}`, user.role, "MODIFICATION_ACTIVITE", `Modification de l'activité agenda : "${updatedEvent.title}"`);
        toast.success("Activité mise à jour avec succès", { id: toastId });
        fetchEvents();
        closeModal();
      } catch (err) {
        console.warn("Error updating event:", err);
        toast.error("Erreur lors de la mise à jour", { id: toastId });
      }
    } else {
      const event: CalendarEvent = {
        id: "evt_" + Math.random().toString(36).substr(2, 9),
        title: evtTitle.trim(),
        description: evtDesc.trim(),
        startDate: fullStartDate.toISOString(),
        endDate: fullEndDate.toISOString(),
        location: evtLocation.trim() || "Visioconférence en ligne",
        participants: participantsList,
        createdBy: user.uid,
        createdAt: new Date().toISOString(),
        category: evtCategory,
      };

      try {
        await dbService.addEvent(event);
        // Log Action
        await dbService.logAction(user.uid, `${user.firstName} ${user.lastName}`, user.role, "PLANIFICATION_ACTIVITE", `Planification de l'activité agenda : "${event.title}"`);
        
        toast.success("Activité planifiée avec succès", { id: toastId });
        fetchEvents();
        closeModal();
      } catch (err) {
        console.warn("Error creating event:", err);
        toast.error("Erreur lors de la planification", { id: toastId });
      }
    }
  };

  const confirmDeleteEvent = async () => {
    if (!eventToDelete || !user) return;
    const { id: eventId, title } = eventToDelete;
    
    setEventToDelete(null); // Close modal
    setIsDeleting(eventId);
    const toastId = toast.loading("Suppression de l'activité...");
    
    try {
      await dbService.deleteEvent(eventId, title, user);
      await dbService.logAction(user.uid, `${user.firstName} ${user.lastName}`, user.role, "SUPPRESSION_ACTIVITE", `Suppression de l'activité agenda : "${title}"`);
      
      // Optimistic update
      setEvents(prev => prev.filter(e => e.id !== eventId));
      
      toast.success("Activité supprimée avec succès", { id: toastId });
      fetchEvents();
    } catch (err) {
      console.warn("Error deleting event:", err);
      toast.error("Erreur lors de la suppression", { id: toastId });
    } finally {
      setIsDeleting(null);
    }
  };

  const handleDeleteEvent = (eventId: string, title: string) => {
    if (!user) return;
    
    const targetEvent = events.find(e => e.id === eventId);
    if (!targetEvent) return;

    if (!canModify(targetEvent)) {
      toast.error("Vous n'avez pas l'autorisation de supprimer cette activité.");
      return;
    }

    setEventToDelete({ id: eventId, title });
  };


  const getCategoryDetails = (category?: string) => {
    switch (category) {
      case "collecte":
        return {
          label: "Collecte de données",
          icon: "fa-database",
          color: "#009FDA",
          bgLight: "rgba(0, 159, 218, 0.08)",
          badgeStyle: { backgroundColor: "rgba(0, 159, 218, 0.12)", color: "#0087BA", border: "1px solid rgba(0, 159, 218, 0.2)" }
        };
      case "formation":
        return {
          label: "Formation d'équipe",
          icon: "fa-graduation-cap",
          color: "#10B981",
          bgLight: "rgba(16, 185, 129, 0.08)",
          badgeStyle: { backgroundColor: "rgba(16, 185, 129, 0.12)", color: "#059669", border: "1px solid rgba(16, 185, 129, 0.2)" }
        };
      case "logistique":
        return {
          label: "Réunion Logistique",
          icon: "fa-truck-ramp-box",
          color: "#8B5CF6",
          bgLight: "rgba(139, 92, 246, 0.08)",
          badgeStyle: { backgroundColor: "rgba(139, 92, 246, 0.12)", color: "#7C3AED", border: "1px solid rgba(139, 92, 246, 0.2)" }
        };
      case "reunion":
        return {
          label: "Réunion d'équipe",
          icon: "fa-handshake",
          color: "#EC4899",
          bgLight: "rgba(236, 72, 153, 0.08)",
          badgeStyle: { backgroundColor: "rgba(236, 72, 153, 0.12)", color: "#DB2777", border: "1px solid rgba(236, 72, 153, 0.2)" }
        };
      case "autre":
        return {
          label: "Autre Activité",
          icon: "fa-calendar-days",
          color: "#64748B",
          bgLight: "rgba(100, 116, 139, 0.08)",
          badgeStyle: { backgroundColor: "rgba(100, 116, 139, 0.12)", color: "#4B5563", border: "1px solid rgba(100, 116, 139, 0.2)" }
        };
      case "briefing":
      default:
        return {
          label: "Briefing Terrain",
          icon: "fa-bullhorn",
          color: "#F59E0B",
          bgLight: "rgba(245, 158, 11, 0.08)",
          badgeStyle: { backgroundColor: "rgba(245, 158, 11, 0.12)", color: "#D97706", border: "1px solid rgba(245, 158, 11, 0.2)" }
        };
    }
  };

  // Filter events
  const filteredEvents = events.filter(evt => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return evt.title.toLowerCase().includes(q) || evt.description.toLowerCase().includes(q) || evt.location.toLowerCase().includes(q);
  });

  return (
    <div className="p-1 overflow-y-auto h-100">
      <style>{`
        .calendar-modal {
          background: #ffffff !important;
          border-radius: 20px !important;
          border: 1px solid rgba(0, 0, 0, 0.05) !important;
          box-shadow: 0 25px 50px -12px rgba(0, 34, 68, 0.25) !important;
        }
        .form-label-custom {
          font-size: 12px !important;
          text-transform: uppercase !important;
          letter-spacing: 0.5px !important;
          font-weight: 600 !important;
          color: #475569 !important;
          margin-bottom: 8px !important;
          display: inline-block;
        }
        .form-input-custom {
          border: 1.5px solid #E2E8F0 !important;
          background-color: #F8FAFC !important;
          border-radius: 12px !important;
          padding: 10px 14px;
          font-size: 14px !important;
          color: #0F172A !important;
          transition: all 0.15s ease-in-out !important;
          width: 100%;
        }
        .form-input-custom:focus {
          background-color: #ffffff !important;
          border-color: #009FDA !important;
          box-shadow: 0 0 0 4px rgba(0, 159, 218, 0.12) !important;
          outline: none !important;
        }
        .form-input-custom::placeholder {
          color: #94A3B8 !important;
          font-size: 12.5px !important;
        }
        .member-select-card {
          border: 1px solid #E2E8F0 !important;
          background-color: #F8FAFC !important;
          border-radius: 12px !important;
          padding: 8px 12px !important;
          transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1) !important;
          user-select: none !important;
          cursor: pointer !important;
        }
        .member-select-card:hover {
          background-color: #F1F5F9 !important;
          border-color: #CBD5E1 !important;
          transform: translateY(-1px);
        }
        .member-select-card.selected {
          background-color: rgba(0, 159, 218, 0.06) !important;
          border-color: rgba(0, 159, 218, 0.35) !important;
          box-shadow: 0 4px 6px -1px rgba(0, 159, 218, 0.05) !important;
        }
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
          height: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #F1F5F9;
          border-radius: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #CBD5E1;
          border-radius: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #94A3B8;
        }
        .badge-admin-custom {
          background-color: #FEE2E2 !important;
          color: #EF4444 !important;
        }
        .badge-coordinator-custom {
          background-color: #E0F2FE !important;
          color: #0284C7 !important;
        }
        .badge-supervisor-custom {
          background-color: #DCFCE7 !important;
          color: #16A34A !important;
        }
        .badge-field-custom {
          background-color: #FEF3C7 !important;
          color: #D97706 !important;
        }
        .leading-tight-custom {
          line-height: 1.25 !important;
        }
      `}</style>
      {/* Header section with actions */}
      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-stretch align-items-sm-center gap-3 mb-4">
        <div>
          <h3 className="h5 text-dark font-weight-bold mb-1">
            <i className="fa-solid fa-calendar-day text-info me-2"></i>Calendrier d'Activités & Briefings
          </h3>
          <p className="text-secondary small mb-0">Planification des opérations logistiques, briefings de collecte et visioconférences d'évaluation.</p>
        </div>

        <div className="d-flex flex-wrap gap-2 w-100 w-sm-auto">
          {/* Search bar */}
          <div className="position-relative flex-grow-1 flex-sm-grow-0" style={{ minWidth: "180px", maxWidth: "100%" }}>
            <span className="position-absolute top-50 start-0 translate-middle-y ms-2 text-secondary">
              <i className="fa-solid fa-magnifying-glass small"></i>
            </span>
            <input 
              type="text" 
              className="form-control form-control-sm ps-4 rounded-pill border-light text-xs" 
              placeholder="Rechercher une activité..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {/* Add Activity Button (Authorized only) */}
          {canSchedule && (
            <button 
              className="btn btn-info btn-sm text-white px-3 d-flex align-items-center gap-1.5"
              style={{ backgroundColor: "#009FDA", borderRadius: "8px" }}
              onClick={() => setShowAddModal(true)}
              id="btn_open_add_event"
            >
              <i className="fa-solid fa-calendar-plus"></i>
              <span>Planifier</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Agenda list layout */}
      <div className="row g-3">
        {filteredEvents.length === 0 ? (
          <div className="text-center py-5 bg-white border rounded-4 w-full">
            <div className="text-white bg-secondary bg-opacity-10 d-inline-flex p-3 rounded-circle mb-3">
              <i className="fa-solid fa-calendar-days fa-2x text-secondary"></i>
            </div>
            <h5 className="text-secondary small font-weight-bold">Aucune activité planifiée</h5>
            <p className="text-secondary small mb-0">Aucun briefing ou réunion n'est enregistré dans l'agenda d'équipe.</p>
          </div>
        ) : (
          filteredEvents.map((evt) => {
            const startDateObj = new Date(evt.startDate);
            const formattedDate = startDateObj.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
            const formattedTime = startDateObj.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
            const cat = getCategoryDetails(evt.category);

            return (
              <div className="col-12" key={evt.id} id={`event_card_${evt.id}`}>
                <div className="card border-light bg-white p-3 p-md-4 shadow-sm w-100 overflow-hidden" style={{ borderRadius: "16px" }}>
                  <div className="row g-2 g-md-3 align-items-start">
                    {/* Left Date indicator block */}
                    <div className="col-12 col-md-2 d-flex flex-row flex-md-column align-items-center justify-content-start justify-content-md-center text-md-center border-bottom border-md-bottom-0 border-md-end pb-2 pb-md-0 mb-1 mb-md-0 gap-3 gap-md-0">
                      <div className="p-2 p-md-2.5 rounded-3 mb-0 mb-md-2 inline-block flex-shrink-0" style={{ backgroundColor: cat.bgLight, color: cat.color }}>
                        <i className={`fa-solid ${cat.icon} fa-lg`}></i>
                      </div>
                      <div className="d-flex flex-row flex-md-column align-items-baseline align-items-md-center gap-2 gap-md-0">
                        <h5 className="text-dark font-weight-bold mb-0" style={{ fontSize: "14px" }}>{formattedTime}</h5>
                        <span className="text-secondary block font-weight-medium text-uppercase mt-0 mt-md-1" style={{ fontSize: "10px" }}>{formattedDate.split(" ")[1]} {formattedDate.split(" ")[2]}</span>
                      </div>
                    </div>
                    {/* Middle Title / Details block */}
                    <div className="col-12 col-md-7">
                      <div className="d-flex align-items-center gap-2 mb-1">
                        <h4 className="h6 text-dark font-weight-bold mb-0 text-truncate">{evt.title}</h4>
                      </div>
                      <p className="text-secondary text-xs mb-2 mb-md-3 line-clamp-2">{evt.description || "Aucun descriptif complémentaire fourni."}</p>
                      
                      <div className="d-flex flex-wrap gap-2 text-secondary text-xs">
                        <span className="text-truncate" style={{ maxWidth: "100%" }}>
                          <i className="fa-solid fa-location-dot text-danger me-1.5"></i>{evt.location}
                        </span>
                        {evt.participants.length > 0 && (
                          <span className="flex-shrink-0">
                            <i className="fa-solid fa-users text-primary me-1.5"></i>
                            {evt.participants.length} participant{evt.participants.length > 1 ? "s" : ""}
                          </span>
                        )}
                      </div>
                    </div>
                    {/* Right action / status block */}
                    <div className="col-12 col-md-3 text-md-end d-flex flex-row flex-md-column justify-content-between align-items-center align-items-md-end h-100 gap-2 mt-2 mt-md-0 border-top border-md-top-0 pt-2 pt-md-0">
                      <div className="d-flex flex-row flex-md-column align-items-center align-items-md-end gap-2">
                        <span className="badge font-weight-bold py-1.5 px-3 rounded-pill text-xxs" style={cat.badgeStyle}>
                          {cat.label}
                        </span>
                        {canModify(evt) && (
                          <div className="d-flex gap-2">
                            <button 
                              className="btn btn-outline-info btn-xs rounded-circle d-flex align-items-center justify-content-center" 
                              style={{ width: "32px", height: "32px" }}
                              onClick={(e) => { e.stopPropagation(); openEditModal(evt); }}
                              title="Modifier l'activité"
                            >
                              <i className="fa-solid fa-pen-to-square"></i>
                            </button>
                            <button 
                              className="btn btn-outline-danger btn-xs rounded-circle d-flex align-items-center justify-content-center" 
                              style={{ width: "32px", height: "32px" }}
                              onClick={(e) => { e.stopPropagation(); handleDeleteEvent(evt.id, evt.title); }}
                              disabled={isDeleting === evt.id}
                              title="Supprimer l'activité"
                            >
                              <i className={`fa-solid ${isDeleting === evt.id ? "fa-spinner fa-spin" : "fa-trash"}`}></i>
                            </button>
                          </div>
                        )}
                      </div>
                      {(evt.participants || []).length > 0 && (
                        <div className="avatar-group d-flex justify-content-md-end">
                          {(evt.participants || []).slice(0, 4).map((p, index) => {
                            const profile = userProfiles.find(u => u.email === p);
                            const initials = profile ? `${profile.firstName.charAt(0)}${profile.lastName.charAt(0)}`.toUpperCase() : p.charAt(0).toUpperCase();
                            const tooltipTitle = profile ? `${profile.firstName} ${profile.lastName} (${profile.email})` : p;
                            return (
                              <span 
                                key={index} 
                                className="rounded-circle text-white d-flex align-items-center justify-content-center border border-white font-weight-bold "
                                style={{ 
                                  width: "26px", 
                                  height: "26px", 
                                  backgroundColor: ["#009FDA", "#10B981", "#F59E0B", "#EF4444"][index % 4],
                                  marginLeft: index > 0 ? "-8px" : "0px",
                                  zIndex: 10 - index 
                                }}
                                title={tooltipTitle}
                              >
                                {initials}
                              </span>
                            );
                          })}
                          {(evt.participants || []).length > 4 && (
                            <span 
                              className="rounded-circle bg-secondary text-white d-flex align-items-center justify-content-center border border-white font-weight-bold "
                              style={{ width: "26px", height: "26px", marginLeft: "-8px", zIndex: 5 }}
                            >
                              +{(evt.participants || []).length - 4}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* --- POPUP MODAL: ADD/SCHEDULE ACTIVITY (Authorized roles) --- */}
      <AnimatePresence>
        {showAddModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="position-fixed top-0 start-0 w-full h-full bg-dark bg-opacity-40 d-flex justify-content-center align-items-start px-3 py-4 py-md-5 overflow-y-auto" 
            style={{ zIndex: 1050, backdropFilter: "blur(6px)" }}
            onClick={closeModal}
          >
            <motion.div 
              initial={{ scale: 0.95, y: 30, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 30, opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 350 }}
              className="card border-0 p-3 p-md-4 w-full text-dark calendar-modal my-auto mx-2 mx-md-0" 
              style={{ maxWidth: "580px" }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom">
                <h5 className="font-weight-bold text-dark m-0 d-flex align-items-center gap-2 gap-md-3 text-truncate" style={{ fontFamily: '"Space Grotesk", "Inter", sans-serif', fontSize: "15px", fontWeight: 750 }}>
                  <div className="bg-info-subtle p-2 rounded-3 text-info d-flex align-items-center justify-content-center flex-shrink-0" style={{ backgroundColor: "rgba(0, 159, 218, 0.1)", width: "32px", height: "32px" }}>
                    <i className={`fa-solid ${editingEvent ? "fa-pen-to-square" : "fa-calendar-plus"}`} style={{ fontSize: "13px", color: "#009FDA" }}></i>
                  </div>
                  <span className="text-truncate">{editingEvent ? "Modifier l'activité" : "Planifier une activité"}</span>
                </h5>
                <button type="button" className="btn-close flex-shrink-0 ms-2" onClick={closeModal} style={{ fontSize: "12px" }}></button>
              </div>
              
              <form onSubmit={handleAddEventSubmit} id="add_event_form">
                
                {/* SECTION 1: Informations Générales */}
                <div className="mb-4">
                  <h6 className="font-weight-bold text-dark mb-3 d-flex align-items-center" style={{ fontSize: "13px", letterSpacing: "0.5px", textTransform: "uppercase" }}>
                    <i className="fa-solid fa-circle-info text-info me-2"></i> Informations générales
                  </h6>
                  <div className="bg-light p-3 p-md-4 rounded-4 border" style={{ borderColor: "#E2E8F0" }}>
                    
                    <div className="mb-3">
                      <label className="form-label-custom">Titre de l'activité</label>
                      <div className="position-relative d-flex align-items-center">
                        <span className="position-absolute text-muted" style={{ left: "16px", top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
                          <i className="fa-solid fa-heading" style={{ fontSize: "14px" }}></i>
                        </span>
                        <input 
                          type="text" 
                          className="form-input-custom" 
                          style={{ paddingLeft: "42px" }}
                          placeholder="ex: Briefing de lancement - Collecte Nord"
                          value={evtTitle}
                          onChange={(e) => setEvtTitle(e.target.value)}
                          required
                          id="event_title_input"
                        />
                      </div>
                    </div>

                    <div className="row g-3 mb-3">
                      <div className="col-12 col-md-6">
                        <label className="form-label-custom">Type d'activité</label>
                        <div className="position-relative d-flex align-items-center">
                          <span className="position-absolute text-muted" style={{ left: "16px", top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
                            <i className="fa-solid fa-tags" style={{ fontSize: "14px", color: "#64748B" }}></i>
                          </span>
                          <select
                            className="form-input-custom"
                            style={{ paddingLeft: "42px" }}
                            value={evtCategory}
                            onChange={(e) => setEvtCategory(e.target.value)}
                          >
                            <option value="briefing">📢 Briefing Terrain</option>
                            <option value="collecte">📊 Collecte de données</option>
                            <option value="formation">🎓 Formation d'équipe</option>
                            <option value="logistique">🚛 Réunion Logistique</option>
                            <option value="reunion">🤝 Réunion d'équipe</option>
                            <option value="autre">🗓️ Autre Activité</option>
                          </select>
                        </div>
                      </div>
                      <div className="col-12 col-md-6">
                        <label className="form-label-custom">Durée estimée</label>
                        <div className="position-relative d-flex align-items-center">
                          <span className="position-absolute text-muted" style={{ left: "16px", top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
                            <i className="fa-solid fa-hourglass-half" style={{ fontSize: "14px", color: "#64748B" }}></i>
                          </span>
                          <select
                            className="form-input-custom"
                            style={{ paddingLeft: "42px" }}
                            value={evtDuration}
                            onChange={(e) => setEvtDuration(parseInt(e.target.value))}
                          >
                            <option value={30}>30 minutes</option>
                            <option value={45}>45 minutes</option>
                            <option value={60}>1 heure</option>
                            <option value={90}>1 h 30 min</option>
                            <option value={120}>2 heures</option>
                            <option value={180}>3 heures</option>
                            <option value={1440}>Journée entière</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    <div className="mb-0">
                      <label className="form-label-custom">Description de l'activité</label>
                      <textarea 
                        className="form-input-custom" 
                        rows={3}
                        placeholder="Ordre du jour ou instructions logistiques..."
                        value={evtDesc}
                        onChange={(e) => setEvtDesc(e.target.value)}
                        id="event_desc_textarea"
                      />
                    </div>
                  </div>
                </div>

                {/* SECTION 2: Date et Heure */}
                <div className="mb-4">
                  <h6 className="font-weight-bold text-dark mb-3 d-flex align-items-center" style={{ fontSize: "13px", letterSpacing: "0.5px", textTransform: "uppercase" }}>
                    <i className="fa-solid fa-clock text-warning me-2"></i> Date et Heure
                  </h6>
                  <div className="bg-light p-3 p-md-4 rounded-4 border" style={{ borderColor: "#E2E8F0" }}>
                    <div className="row g-3">
                      <div className="col-12 col-md-6">
                        <label className="form-label-custom">Date de l'activité</label>
                        <div className="position-relative d-flex align-items-center">
                          <span className="position-absolute text-muted" style={{ left: "16px", top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
                            <i className="fa-solid fa-calendar-day" style={{ fontSize: "14px" }}></i>
                          </span>
                          <input 
                            type="date" 
                            className="form-input-custom" 
                            style={{ paddingLeft: "42px" }}
                            value={evtDate}
                            onChange={(e) => setEvtDate(e.target.value)}
                            required
                          />
                        </div>
                      </div>
                      <div className="col-12 col-md-6">
                        <label className="form-label-custom">Heure (Locale)</label>
                        <div className="position-relative d-flex align-items-center">
                          <span className="position-absolute text-muted" style={{ left: "16px", top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
                            <i className="fa-solid fa-clock" style={{ fontSize: "14px" }}></i>
                          </span>
                          <input 
                            type="time" 
                            className="form-input-custom" 
                            style={{ paddingLeft: "42px" }}
                            value={evtTime}
                            onChange={(e) => setEvtTime(e.target.value)}
                            required
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* SECTION 3: Lieu & Participants */}
                <div className="mb-4">
                  <h6 className="font-weight-bold text-dark mb-3 d-flex align-items-center" style={{ fontSize: "13px", letterSpacing: "0.5px", textTransform: "uppercase" }}>
                    <i className="fa-solid fa-location-dot text-success me-2"></i> Lieu & Participants
                  </h6>
                  <div className="bg-light p-3 p-md-4 rounded-4 border" style={{ borderColor: "#E2E8F0" }}>
                    <div className="mb-3 mb-md-4">
                      <label className="form-label-custom">Lieu / Lien de visioconférence</label>
                      <div className="position-relative d-flex align-items-center">
                        <span className="position-absolute text-muted" style={{ left: "16px", top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
                          <i className="fa-solid fa-map-location-dot" style={{ fontSize: "14px" }}></i>
                        </span>
                        <input 
                          type="text" 
                          className="form-input-custom" 
                          style={{ paddingLeft: "42px" }}
                          placeholder="ex: Salle de réunion virtuelle 1 ou Dakar - Bureau 12"
                          value={evtLocation}
                          onChange={(e) => setEvtLocation(e.target.value)}
                          id="event_location_input"
                        />
                      </div>
                    </div>

                    <div className="mb-0">
                      <label className="form-label-custom text-info d-flex align-items-center gap-1.5 mb-2" style={{ color: "#009FDA" }}>
                        <i className="fa-solid fa-users" style={{ fontSize: "14px" }}></i>
                        Participants affectés
                      </label>
                      
                      {/* Selected participants list as interactive pill badges */}
                      <div className="d-flex flex-wrap gap-1.5 mb-3 p-2 bg-white rounded-3 border custom-scrollbar" style={{ minHeight: "50px", maxHeight: "120px", overflowY: "auto" }}>
                        {evtParticipants.length === 0 ? (
                          <span className="text-secondary text-xs align-self-center ps-1" style={{ fontStyle: "italic", fontSize: "12.5px" }}>
                            Aucun membre sélectionné. Cliquez sur les cartes ci-dessous.
                          </span>
                        ) : (
                          evtParticipants.map((email) => {
                            const profile = userProfiles.find(u => u.email === email);
                            const displayName = profile ? `${profile.firstName} ${profile.lastName}` : email;
                            return (
                              <span
                                key={email}
                                className="badge bg-white text-dark border d-flex align-items-center gap-2 py-1.5 px-2.5 rounded-pill shadow-xs border-light animate__animated animate__fadeIn animate__faster"
                                style={{ fontSize: "13px", fontWeight: 550, color: "#1E293B" }}
                              >
                                <div className="rounded-circle bg-info-subtle d-flex align-items-center justify-content-center text-info" style={{ width: "16px", height: "16px", fontSize: "8px", backgroundColor: "rgba(0, 159, 218, 0.1)" }}>
                                  <i className="fa-solid fa-user"></i>
                                </div>
                                {displayName}
                                <button
                                  type="button"
                                  className="btn-close p-0 ms-1 hover-scale"
                                  style={{ fontSize: "8.5px", width: "7px", height: "7px" }}
                                  onClick={() => setEvtParticipants(prev => prev.filter(p => p !== email))}
                                  title="Retirer"
                                ></button>
                              </span>
                            );
                          })
                        )}
                      </div>

                      {/* Symmetrical Search & Custom fields with explicit labels */}
                      <div className="row g-3 mb-3">
                        <div className="col-md-6">
                          <label className="form-label-custom mb-2 text-muted"><i className="fa-solid fa-magnifying-glass me-1"></i> Rechercher dans l'équipe</label>
                          <div className="position-relative d-flex align-items-center">
                            <span className="position-absolute text-muted" style={{ left: "16px", top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
                              <i className="fa-solid fa-magnifying-glass" style={{ fontSize: "14px", color: "#64748B" }}></i>
                            </span>
                            <input
                              type="text"
                              className="form-input-custom"
                              style={{ paddingLeft: "42px", paddingRight: "12px" }}
                              placeholder="Tapez un nom ou email..."
                              value={participantSearch}
                              onChange={(e) => setParticipantSearch(e.target.value)}
                            />
                          </div>
                        </div>
                        <div className="col-md-6">
                          <label className="form-label-custom mb-2 text-muted"><i className="fa-solid fa-envelope me-1"></i> Ajouter par Email</label>
                          <div className="position-relative d-flex align-items-center">
                            <span className="position-absolute text-muted" style={{ left: "16px", top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
                              <i className="fa-solid fa-envelope" style={{ fontSize: "14px", color: "#64748B" }}></i>
                            </span>
                            <input
                              type="email"
                              className="form-input-custom"
                              style={{ paddingLeft: "42px", paddingRight: "46px" }}
                              placeholder="invité@partenaire.org"
                              value={manualParticipantEmail}
                              onChange={(e) => setManualParticipantEmail(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  const email = manualParticipantEmail.trim().toLowerCase();
                                  if (!email) return;
                                  if (!email.includes("@")) {
                                    toast.error("Veuillez entrer une adresse email valide.");
                                    return;
                                  }
                                  if (evtParticipants.includes(email)) {
                                    toast.warning("Cet email est déjà ajouté.");
                                    return;
                                  }
                                  setEvtParticipants(prev => [...prev, email]);
                                  setManualParticipantEmail("");
                                }
                              }}
                            />
                            <button
                              type="button"
                              className="position-absolute end-0 btn btn-sm btn-info text-white d-flex align-items-center justify-content-center me-1.5"
                              style={{ 
                                backgroundColor: "#009FDA", 
                                border: "none", 
                                borderRadius: "8px", 
                                width: "32px", 
                                height: "32px" 
                              }}
                              onClick={() => {
                                const email = manualParticipantEmail.trim().toLowerCase();
                                if (!email) return;
                                if (!email.includes("@")) {
                                  toast.error("Veuillez entrer une adresse email valide.");
                                  return;
                                }
                                if (evtParticipants.includes(email)) {
                                  toast.warning("Cet email est déjà ajouté.");
                                  return;
                                }
                                setEvtParticipants(prev => [...prev, email]);
                                setManualParticipantEmail("");
                              }}
                            >
                              <i className="fa-solid fa-plus text-xs"></i>
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Team Member List for Click-to-Select */}
                      <label className="form-label-custom mb-2 text-muted"><i className="fa-solid fa-user-plus me-1"></i> Sélectionner des membres d'équipe</label>
                      <div 
                        className="border rounded-3 p-2 bg-white overflow-auto custom-scrollbar" 
                        style={{ maxHeight: "170px" }}
                      >
                        <div className="text-secondary text-xs font-weight-bold px-1.5 pb-1.5 mb-2 border-bottom d-flex justify-content-between">
                          <span>ANNUAIRE INTERNE ({userProfiles.length} membres)</span>
                          <span className="text-info">{evtParticipants.length} sélectionné(s)</span>
                        </div>
                        
                        <div className="d-flex flex-column gap-1.5">
                          {userProfiles
                            .filter(profile => {
                              if (!participantSearch) return true;
                              const search = participantSearch.toLowerCase();
                              const fullName = `${profile.firstName} ${profile.lastName}`.toLowerCase();
                              const email = profile.email.toLowerCase();
                              return fullName.includes(search) || email.includes(search);
                            })
                            .map((profile) => {
                              const isSelected = evtParticipants.includes(profile.email);
                              const roleLabel = 
                                profile.role === "admin" ? "Administrateur" :
                                profile.role === "coordinator" ? "Coordinateur" :
                                profile.role === "supervisor" ? "Superviseur" : "Enquêteur";
                                
                              const roleBadgeClass = 
                                profile.role === "admin" ? "badge-admin-custom" :
                                profile.role === "coordinator" ? "badge-coordinator-custom" :
                                profile.role === "supervisor" ? "badge-supervisor-custom" : "badge-field-custom";

                              return (
                                <div
                                  key={profile.uid}
                                  className={`d-flex align-items-center justify-content-between p-2 rounded-3 text-xs member-select-card ${isSelected ? 'selected' : ''}`}
                                  onClick={() => {
                                    if (isSelected) {
                                      setEvtParticipants(prev => prev.filter(p => p !== profile.email));
                                    } else {
                                      setEvtParticipants(prev => [...prev, profile.email]);
                                    }
                                  }}
                                >
                                  <div className="d-flex align-items-center gap-2">
                                    <div 
                                      className={`rounded-circle d-flex align-items-center justify-content-center text-white font-weight-bold shadow-xs`}
                                      style={{ 
                                        width: "28px", 
                                        height: "28px", 
                                        backgroundColor: isSelected ? "#009FDA" : "#64748B",
                                        fontSize: "13px",
                                        transition: "background-color 0.2s"
                                      }}
                                    >
                                      {profile.firstName.charAt(0)}{profile.lastName.charAt(0)}
                                    </div>
                                    <div className="d-flex flex-column">
                                      <span className="font-weight-bold text-dark " style={{ fontSize: "13px", color: "#1E293B" }}>
                                        {profile.firstName} {profile.lastName}
                                      </span>
                                      <span className="text-secondary " style={{ fontSize: "11px" }}>
                                        {profile.email}
                                      </span>
                                    </div>
                                  </div>
                                  
                                  <div className="d-flex align-items-center gap-2">
                                    <span className={`badge ${roleBadgeClass} rounded-pill font-weight-bold`} style={{ fontSize: "8.5px", padding: "4px 8px" }}>
                                      {roleLabel}
                                    </span>
                                    {isSelected ? (
                                      <i className="fa-solid fa-circle-check text-info" style={{ fontSize: "15px", color: "#009FDA" }}></i>
                                    ) : (
                                      <i className="fa-regular fa-circle text-muted" style={{ fontSize: "15px" }}></i>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                            
                          {userProfiles.filter(profile => {
                            if (!participantSearch) return true;
                            const search = participantSearch.toLowerCase();
                            const fullName = `${profile.firstName} ${profile.lastName}`.toLowerCase();
                            const email = profile.email.toLowerCase();
                            return fullName.includes(search) || email.includes(search);
                          }).length === 0 && (
                            <div className="text-center py-3 text-secondary text-xs">
                              Aucun membre d'équipe ne correspond à votre recherche.
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="d-grid gap-2 d-sm-flex justify-content-sm-end border-top pt-3 mt-4 mt-md-0">
                <button type="button" className="btn btn-light px-4 py-2 text-xs font-weight-bold order-2 order-sm-1" onClick={closeModal} style={{ borderRadius: "10px" }}>
                  Annuler
                </button>
                <button 
                  type="submit" 
                  className="btn btn-info text-white px-4 py-2 text-xs font-weight-bold d-flex align-items-center justify-content-center gap-1.5 order-1 order-sm-2" 
                  style={{ backgroundColor: "#009FDA", border: "none", borderRadius: "10px", boxShadow: "0 4px 12px rgba(0, 159, 218, 0.2)" }} 
                  id="event_submit_btn"
                >
                  <span>{editingEvent ? "Enregistrer les modifications" : "Inscrire à l'agenda"}</span>
                  <i className="fa-solid fa-arrow-right-long "></i>
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>

      {/* CONFIRM DELETE MODAL */}
      {eventToDelete && (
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
                Êtes-vous sûr de vouloir supprimer l'activité <strong className="text-dark">"{eventToDelete.title}"</strong> de l'agenda ? Cette action est irréversible.
              </p>
              <div className="d-flex gap-3 justify-content-center">
                <button
                  type="button"
                  className="btn btn-light btn-sm px-4 text-xs"
                  onClick={() => setEventToDelete(null)}
                >
                  Annuler
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm px-4 text-xs font-weight-bold"
                  onClick={confirmDeleteEvent}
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
