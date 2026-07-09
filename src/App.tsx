/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, Suspense } from "react";
import { motion, AnimatePresence } from "motion/react";
import { AuthProvider } from "./contexts/AuthContext";
import { useAuth } from "./hooks/useAuth";
import { hasFirebaseConfig } from "./services/firebase";
import { dbService } from "./services/db";
import LoginScreen from "./components/LoginScreen";
import ForcePasswordChange from "./components/ForcePasswordChange";
import GlobalSearch from "./components/GlobalSearch";
import { UserRole } from "./types";
import { Toaster, toast } from "sonner";

// Lazy-loaded section components for code-splitting and faster initial bundle loading
const ChatSection = React.lazy(() => import("./components/ChatSection"));
const AnnouncementsSection = React.lazy(() => import("./components/AnnouncementsSection"));
const DocumentsSection = React.lazy(() => import("./components/DocumentsSection"));
const CalendarSection = React.lazy(() => import("./components/CalendarSection"));
const AuditSection = React.lazy(() => import("./components/AuditSection"));
const MembersSection = React.lazy(() => import("./components/MembersSection"));
const SurveysSection = React.lazy(() => import("./components/SurveysSection"));
const TrainingSection = React.lazy(() => import("./components/TrainingSection"));
const HarmonizationSection = React.lazy(() => import("./components/HarmonizationSection"));
const ProfileSection = React.lazy(() => import("./components/ProfileSection"));
const SettingsSection = React.lazy(() => import("./components/SettingsSection"));
const UserGuideSection = React.lazy(() => import("./components/UserGuideSection"));
const DashboardSection = React.lazy(() => import("./components/DashboardSection"));

function SectionLoader() {
  return (
    <div className="d-flex justify-content-center align-items-center h-100 text-secondary">
      <div
        className="spinner-border spinner-border-sm me-2"
        role="status"
      ></div>
      <small>Chargement du module...</small>
    </div>
  );
}

  // Role display label
export const getRoleBadge = (role: UserRole) => {
    switch (role) {
      case "admin":
        return (
          <span className="badge bg-danger text-white font-weight-bold px-2.5 py-1 text-xxs">
            Administrateur
          </span>
        );
      case "coordinator":
        return (
          <span className="badge bg-primary text-white font-weight-bold px-2.5 py-1 text-xxs">
            Coordinateur
          </span>
        );
      case "supervisor":
        return (
          <span className="badge bg-warning text-dark font-weight-bold px-2.5 py-1 text-xxs">
            Superviseur
          </span>
        );
      case "field_investigator":
        return (
          <span className="badge bg-success text-white font-weight-bold px-2.5 py-1 text-xxs">
            Enquêteur Terrain
          </span>
        );
      default:
        return (
          <span className="badge bg-secondary text-white font-weight-bold px-2.5 py-1 text-xxs">
            {role}
          </span>
        );
    }
  };

  // Status indicator colors
export const getStatusColor = (status: string) => {
    switch (status) {
      case "online":
        return "#10B981"; // green
      case "busy":
        return "#F59E0B"; // orange/amber
      default:
        return "#94A3B8"; // slate grey
    }
  };



const UserWidget = React.memo(({ user, activeTab, setActiveTab, setIsSearchOpen, setShowLogoutConfirm, handleStatusChange }: any) => {
  return (
    <div className="d-flex align-items-center gap-1.5 gap-sm-3">
      {/* Global Search Button */}
      <button
        className="btn btn-sm btn-outline-light d-flex align-items-center gap-2 rounded-pill px-2.5 px-sm-3 py-1.5 border-opacity-50"
        onClick={() => setIsSearchOpen(true)}
        title="Recherche Globale (Ctrl+K)"
      >
        <i className="fa-solid fa-search"></i>
        <span className="d-none d-lg-inline small">Rechercher...</span>
        <kbd
          className="d-none d-lg-inline bg-white text-dark ms-1 font-monospace"
          style={{
            fontSize: "10px",
            padding: "1px 4px",
            borderRadius: "3px",
          }}
        >
          ⌘K
        </kbd>
      </button>

      <div className="dropdown">
        <button
          className="btn btn-link p-0 text-decoration-none d-flex align-items-center gap-1.5 gap-sm-2.5 border-0 border-sm-end pe-0 pe-sm-3 border-secondary border-opacity-50 text-start"
          type="button"
          data-bs-toggle="dropdown"
          aria-expanded="false"
          style={{ outline: "none", boxShadow: "none" }}
        >
          <div className="position-relative">
            <img
              src={user.avatarUrl}
              alt={`${user.firstName} ${user.lastName}`}
              className="rounded-circle border border-white"
              style={{
                width: "34px",
                height: "34px",
                objectFit: "cover",
              }}
              referrerPolicy="no-referrer"
            />
            <span
              className="position-absolute bottom-0 end-0 rounded-circle border border-white"
              style={{
                width: "10px",
                height: "10px",
                backgroundColor: getStatusColor(user.status),
                transform: "translate(1px, 1px)",
              }}
              title={`Statut: ${user.status}`}
            />
          </div>

          <div className="d-none d-sm-block text-white">
            <p className="small font-weight-bold mb-0 text-white leading-tight">
              {user.firstName} {user.lastName}
              {user.isCertified && (
                <span
                  className="ms-2 badge bg-warning text-dark font-weight-bold"
                  style={{ fontSize: "9px" }}
                  title="Certifié Terrain HISWACA"
                >
                  <i className="fa-solid fa-award me-1"></i>Certifié
                </span>
              )}
            </p>
            <div className="d-flex align-items-center gap-1.5 mt-0.5">
              {getRoleBadge(user.role)}
              <span
                className="text-white-50 text-xxs"
                style={{ fontSize: "10px" }}
              >
                {user.status === "online"
                  ? "● En ligne"
                  : user.status === "busy"
                    ? "● Occupé"
                    : "● Hors ligne"}
              </span>
            </div>
          </div>
        </button>

        <ul
          className="dropdown-menu dropdown-menu-dark dropdown-menu-end border-0 shadow-lg text-xs"
          style={{
            backgroundColor: "#001A35",
            minWidth: "240px",
            borderRadius: "12px",
            padding: "8px",
            border: "1px solid rgba(255,255,255,0.08)",
          }}
        >
          {/* User info block */}
          <li className="px-3 py-2.5 border-bottom border-secondary border-opacity-20 mb-2">
            <div className="font-weight-bold text-white text-xs">
              {user.firstName} {user.lastName}
            </div>
            <div
              className="text-white-50 text-xxs mt-0.5"
              style={{ fontSize: "10px" }}
            >
              {user.email}
            </div>
            <div className="mt-2 d-flex align-items-center gap-1.5">
              {getRoleBadge(user.role)}
              <span
                className="badge bg-light bg-opacity-10 text-white border border-white border-opacity-10 rounded text-xxs"
                style={{ fontSize: "9px" }}
              >
                {user.teamId
                  ? `Équipe: ${user.teamId.toUpperCase()}`
                  : "Général"}
              </span>
            </div>
          </li>

          {/* Status section */}
          <li
            className="px-3 py-1 text-white-50 text-uppercase tracking-wider font-weight-bold"
            style={{ fontSize: "9px" }}
          >
            Disponibilité
          </li>
          <li>
            <button
              className={`dropdown-item d-flex align-items-center justify-content-between py-1.5 rounded-2 ${user.status === "online" ? "active bg-primary" : ""}`}
              onClick={() => handleStatusChange("online")}
              style={{ fontSize: "11px" }}
            >
              <div className="d-flex align-items-center gap-2">
                <span
                  className="rounded-circle"
                  style={{
                    width: "8px",
                    height: "8px",
                    backgroundColor: "#10B981",
                  }}
                />
                <span>En ligne</span>
              </div>
              {user.status === "online" && (
                <i className="fa-solid fa-check text-white fa-xs"></i>
              )}
            </button>
          </li>
          <li>
            <button
              className={`dropdown-item d-flex align-items-center justify-content-between py-1.5 rounded-2 ${user.status === "busy" ? "active bg-primary" : ""}`}
              onClick={() => handleStatusChange("busy")}
              style={{ fontSize: "11px" }}
            >
              <div className="d-flex align-items-center gap-2">
                <span
                  className="rounded-circle"
                  style={{
                    width: "8px",
                    height: "8px",
                    backgroundColor: "#F59E0B",
                  }}
                />
                <span>Occupé</span>
              </div>
              {user.status === "busy" && (
                <i className="fa-solid fa-check text-white fa-xs"></i>
              )}
            </button>
          </li>
          <li>
            <button
              className={`dropdown-item d-flex align-items-center justify-content-between py-1.5 rounded-2 ${user.status === "offline" ? "active bg-primary" : ""}`}
              onClick={() => handleStatusChange("offline")}
              style={{ fontSize: "11px" }}
            >
              <div className="d-flex align-items-center gap-2">
                <span
                  className="rounded-circle"
                  style={{
                    width: "8px",
                    height: "8px",
                    backgroundColor: "#94A3B8",
                  }}
                />
                <span>Hors ligne</span>
              </div>
              {user.status === "offline" && (
                <i className="fa-solid fa-check text-white fa-xs"></i>
              )}
            </button>
          </li>

          <li className="dropdown-divider border-secondary border-opacity-20 my-2"></li>

          {/* Navigation links */}
          <li>
            <button
              className={`dropdown-item d-flex align-items-center gap-2 py-2 rounded-2 ${activeTab === "profile" ? "bg-light bg-opacity-10 text-white" : ""}`}
              onClick={() => setActiveTab("profile")}
              style={{ fontSize: "11px" }}
            >
              <i
                className="fa-solid fa-id-card text-white-50"
                style={{ width: "14px" }}
              ></i>
              <span>Mon Profil</span>
            </button>
          </li>
          <li>
            <button
              className={`dropdown-item d-flex align-items-center gap-2 py-2 rounded-2 ${activeTab === "settings" ? "bg-light bg-opacity-10 text-white" : ""}`}
              onClick={() => setActiveTab("settings")}
              style={{ fontSize: "11px" }}
            >
              <i
                className="fa-solid fa-sliders text-white-50"
                style={{ width: "14px" }}
              ></i>
              <span>Paramètres</span>
            </button>
          </li>

          <li className="dropdown-divider border-secondary border-opacity-20 my-2"></li>

          {/* Direct disconnect option */}
          <li>
            <button
              className="dropdown-item text-danger hover-danger d-flex align-items-center gap-2 py-2 rounded-2"
              onClick={() => setShowLogoutConfirm(true)}
              style={{ fontSize: "11px", fontWeight: "600" }}
            >
              <i
                className="fa-solid fa-right-from-bracket text-danger"
                style={{ width: "14px" }}
              ></i>
              <span>Fermer la session</span>
            </button>
          </li>
        </ul>
      </div>

      {/* Quick settings button */}
      <button
        className={`btn ${activeTab === "settings" ? "btn-light" : "btn-outline-light"} btn-sm px-2 px-sm-3 border-secondary border-opacity-40 d-none d-md-inline-block`}
        style={{
          borderRadius: "8px",
          fontSize: "12px",
          transition: "all 0.2s",
        }}
        onClick={() => setActiveTab("settings")}
        title="Paramètres de l'application"
      >
        <i className="fa-solid fa-gear"></i>
      </button>

      {/* Redesigned Quick Logout / Quit button */}
      <button
        className="btn btn-outline-danger btn-sm px-2 px-sm-3 border-danger border-opacity-40 text-white hover-danger d-none d-md-flex align-items-center gap-1.5 transition-all"
        style={{
          borderRadius: "8px",
          fontSize: "12px",
          fontWeight: "600",
        }}
        onClick={() => setShowLogoutConfirm(true)}
        title="Fermer la session de manière sécurisée"
        id="dashboard_logout_btn"
      >
        <i className="fa-solid fa-power-off text-danger"></i>
        <span>Quitter</span>
      </button>
    </div>

  );
});

const TopHeader = React.memo(({ user, activeTab, setActiveTab, setIsSearchOpen, setShowLogoutConfirm, handleStatusChange }: any) => {
  return (
    <header
      className="navbar navbar-expand-lg border-bottom px-3 px-md-4 py-2 py-md-3 shadow-sm sticky-top"
      style={{ backgroundColor: "#002244", zIndex: 100 }}
    >
      <div className="container-fluid d-flex justify-content-between align-items-center px-0">
        {/* Brand/Logo Area */}
        <div className="d-flex align-items-center">
          <div
            className="me-2 me-sm-3 rounded shadow-sm bg-white overflow-hidden d-flex align-items-center justify-content-center"
            style={{
              width: "clamp(34px, 8vw, 42px)",
              height: "clamp(34px, 8vw, 42px)",
            }}
          >
            <img
              src="https://financesao.com/wp-content/uploads/2026/02/HISWACA-e1770819554832.jpg"
              alt="Logo HISWACA"
              style={{ width: "100%", height: "100%", objectFit: "contain" }}
            />
          </div>
          <div>
            <h1 className="text-white mb-0 font-weight-bold tracking-tight" style={{ fontSize: "clamp(12px, 3.5vw, 18px)", lineHeight: "1.2" }}>
              Plateforme HISWACA
            </h1>
            <small className="text-white-50 d-none d-sm-block" style={{ fontSize: "11px" }}>
              Espace Collaboratif Interne & Opérationnel
            </small>
          </div>
        </div>

        {/* Engine Connection Badge */}
        <div className="d-none d-lg-flex align-items-center">
          {hasFirebaseConfig ? (
            <span
              className="badge px-3 py-1.5 rounded-pill d-flex align-items-center gap-1.5 text-success border border-success-subtle bg-success bg-opacity-10"
              style={{ fontSize: "11px" }}
            >
              <span
                className="spinner-grow spinner-grow-sm me-1"
                style={{ width: "8px", height: "8px" }}
              ></span>
              Cloud Firestore Synced (Temps Réel)
            </span>
          ) : (
            <span
              className="badge px-3 py-1.5 rounded-pill d-flex align-items-center gap-1.5 text-warning border border-warning-subtle bg-warning bg-opacity-10"
              style={{ fontSize: "11px" }}
            >
              <span
                className="spinner-grow spinner-grow-sm me-1 text-warning"
                style={{ width: "8px", height: "8px" }}
              ></span>
              Mode Résilient (Stockage Local Sécurisé)
            </span>
          )}
        </div>

        {/* User Widget Action area */}
        <UserWidget
          user={user}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          setIsSearchOpen={setIsSearchOpen}
          setShowLogoutConfirm={setShowLogoutConfirm}
          handleStatusChange={handleStatusChange}
        />
      </div>
    </header>


  );
});

const NavigationTabs = React.memo(({ 
  activeTab, 
  setActiveTab, 
  userRole, 
  unreadMessagesCount, 
  unreadAnnouncementsCount 
}: any) => {
  const mainTabs = [
    { id: "dashboard", label: "Tableau de Bord", icon: "fa-gauge-high", description: "Consulter la vue d'ensemble et les indicateurs clés" },
    { id: "chat", label: "Messagerie", icon: "fa-comments", description: "Échanger avec les membres de l'équipe en temps réel" },
    { id: "announcements", label: "Annonces Officielles", icon: "fa-bullhorn", description: "Lire les annonces et notes de service de la coordination" },
    { id: "documents", label: "Base Documentaire", icon: "fa-folder-open", description: "Accéder et gérer les documents et ressources du projet" },
    { id: "calendar", label: "Calendrier", icon: "fa-calendar-day", description: "Planifier et visualiser les activités et réunions" },
    { id: "surveys", label: "Suivi des Enquêtes", icon: "fa-square-poll-vertical", description: "Suivre l'avancement et les données des enquêtes terrain" },
    { id: "training", label: "Formation & Certification", icon: "fa-graduation-cap", description: "Accéder aux modules de formation et passer des certifications" },
    { id: "harmonization", label: "Harmonisation Régionale", icon: "fa-circle-nodes", description: "Consulter les directives et procédures régionales" },
    { id: "profile", label: "Mon Profil", icon: "fa-id-card-clip", description: "Gérer vos informations personnelles et préférences" },
    { id: "guide", label: "Guide de l'Utilisateur", icon: "fa-book-open", description: "Consulter le manuel d'utilisation de la plateforme" },
  ];

  const adminTabs = [
    { id: "members", label: "Gestion des Membres", icon: "fa-users-gear", description: "Administrer les comptes utilisateurs et rôles" },
    { id: "audit", label: "Journal d'Audit", icon: "fa-user-shield", description: "Consulter l'historique de sécurité et d'activité" },
  ];

  const getTabStyle = (tabId: string, isActive: boolean) => {
    if (!isActive) {
      return {
        borderRadius: "10px",
        fontSize: "13.5px",
        fontWeight: "500",
        color: "#475569",
        transition: "all 0.2s ease-in-out",
        border: "1px solid transparent",
        textAlign: "left" as const,
        backgroundColor: "transparent",
      };
    }

    let bg = "#009FDA";
    if (tabId === "members") bg = "#10B981";
    if (tabId === "audit") bg = "#EF4444";
    if (tabId === "guide") bg = "#6366F1";

    return {
      backgroundColor: bg,
      borderRadius: "10px",
      fontWeight: "600",
      color: "#ffffff",
      boxShadow: `0 4px 10px ${bg}20`,
      transition: "all 0.2s ease-in-out",
      border: `1px solid ${bg}`,
      textAlign: "left" as const,
    };
  };

  const getMobileTabStyle = (tabId: string, isActive: boolean) => {
    if (!isActive) {
      return {
        borderRadius: "20px",
        fontSize: "13px",
        fontWeight: "500",
        color: "#64748B",
        backgroundColor: "#F1F5F9",
        padding: "8px 16px",
        whiteSpace: "nowrap" as const,
        border: "1px solid #E2E8F0",
        transition: "all 0.2s",
      };
    }

    let bg = "#009FDA";
    if (tabId === "members") bg = "#10B981";
    if (tabId === "audit") bg = "#EF4444";
    if (tabId === "guide") bg = "#6366F1";

    return {
      backgroundColor: bg,
      borderRadius: "20px",
      fontWeight: "600",
      color: "#ffffff",
      padding: "8px 16px",
      whiteSpace: "nowrap" as const,
      border: `1px solid ${bg}`,
      boxShadow: `0 4px 8px ${bg}20`,
      transition: "all 0.2s",
    };
  };

  const renderTabButton = (tab: any, isMobile: boolean) => {
    const isActive = activeTab === tab.id;
    const style = isMobile ? getMobileTabStyle(tab.id, isActive) : getTabStyle(tab.id, isActive);
    
    let iconColorClass = "";
    if (!isActive) {
      if (tab.id === "members") iconColorClass = "text-success";
      else if (tab.id === "audit") iconColorClass = "text-danger";
      else if (tab.id === "guide") iconColorClass = "text-primary text-opacity-75";
      else iconColorClass = "text-muted";
    }

    return (
      <button
        key={tab.id}
        onClick={() => setActiveTab(tab.id)}
        id={`tab_trigger_${tab.id}`}
        title={tab.description || tab.label}
        className="btn d-flex align-items-center gap-2 px-3 py-2.5 transition-all w-100 border-0 shadow-none position-relative"
        style={style}
      >
        <i className={`fa-solid ${tab.icon} ${iconColorClass}`} style={{ width: "16px", fontSize: "14px" }}></i>
        <span style={{ fontSize: "13.5px" }}>{tab.label}</span>
        
        {tab.id === "chat" && unreadMessagesCount > 0 && (
          <span className="position-absolute top-50 translate-middle-y end-0 me-3 badge rounded-pill bg-danger border border-white shadow-sm" style={{ fontSize: '10px' }}>
            {unreadMessagesCount > 99 ? '99+' : unreadMessagesCount}
          </span>
        )}
        {tab.id === "announcements" && unreadAnnouncementsCount > 0 && (
          <span className="position-absolute top-50 translate-middle-y end-0 me-3 badge rounded-pill bg-warning text-dark border border-white shadow-sm" style={{ fontSize: '10px' }}>
            {unreadAnnouncementsCount > 99 ? '99+' : unreadAnnouncementsCount}
          </span>
        )}
      </button>
    );
  };

  return (
    <>
      <style>{`
        .no-scrollbar::-webkit-scrollbar {
          display: none !important;
        }
        .no-scrollbar {
          -ms-overflow-style: none !important;
          scrollbar-width: none !important;
        }
        .sidebar-nav-item:hover button:not(.active) {
          background-color: #F8FAFC !important;
          color: #0F172A !important;
        }
      `}</style>

      {/* 1. DESKTOP SIDEBAR NAVIGATION (Hidden on Mobile) */}
      <div
        className="d-none d-md-flex flex-column bg-white p-4 shadow-sm border"
        style={{
          width: "280px",
          minWidth: "280px",
          borderRadius: "20px",
          height: "fit-content",
          position: "sticky",
          top: "100px",
        }}
      >
        <div className="mb-4">
          <small className="text-uppercase tracking-wider text-muted font-weight-bold" style={{ fontSize: "10px", letterSpacing: "1.2px" }}>
            Espace Travail
          </small>
          <div className="d-flex flex-column gap-1.5 mt-2">
            {mainTabs.map((tab) => (
              <div key={tab.id} className="sidebar-nav-item">
                {renderTabButton(tab, false)}
              </div>
            ))}
          </div>
        </div>

        {userRole === "admin" && (
          <div className="pt-3 border-top mt-2">
            <small className="text-uppercase tracking-wider text-muted font-weight-bold" style={{ fontSize: "10px", letterSpacing: "1.2px" }}>
              Administration
            </small>
            <div className="d-flex flex-column gap-1.5 mt-2">
              {adminTabs.map((tab) => (
                <div key={tab.id} className="sidebar-nav-item">
                  {renderTabButton(tab, false)}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 2. MOBILE HORIZONTAL RIBBON (Hidden on Desktop) */}
      <div
        className="d-md-none w-100 no-scrollbar mb-4 px-2"
        style={{
          overflowX: "auto",
          whiteSpace: "nowrap",
          WebkitOverflowScrolling: "touch",
          paddingBottom: "8px",
        }}
      >
        <div className="d-flex gap-2 flex-nowrap align-items-center py-1">
          {mainTabs.map((tab) => (
            <div key={tab.id}>
              {renderTabButton(tab, true)}
            </div>
          ))}
          {/* Settings Tab on mobile */}
          <div key="settings">
            {renderTabButton({ id: "settings", label: "Paramètres", icon: "fa-sliders", description: "Paramètres de l'application" }, true)}
          </div>
          {userRole === "admin" && (
            <>
              <div className="vr mx-1 bg-secondary bg-opacity-30" style={{ height: "24px" }}></div>
              {adminTabs.map((tab) => (
                <div key={tab.id}>
                  {renderTabButton(tab, true)}
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    </>
  );
});

function MainDashboard() {
  const { user, logout, updateProfile } = useAuth();
  const [activeTab, setActiveTab] = useState<
    | "dashboard"
    | "chat"
    | "announcements"
    | "documents"
    | "calendar"
    | "audit"
    | "members"
    | "surveys"
    | "training"
    | "harmonization"
    | "profile"
    | "settings"
    | "guide"
  >("dashboard");
  const [visitedTabs, setVisitedTabs] = useState<string[]>(["dashboard"]);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showShortcutsHelp, setShowShortcutsHelp] = useState(false);

  // Global Unread State
  const [unreadMessagesCount, setUnreadMessagesCount] = useState(0);
  const [unreadAnnouncementsCount, setUnreadAnnouncementsCount] = useState(0);

  // Persistence of last read times (copied logic from ChatSection but global)
  const [lastReadTimes, setLastReadTimes] = useState<Record<string, string>>(() => {
    try {
      const stored = localStorage.getItem(`lastReadTimes_${user?.uid || "guest"}`);
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    if (user?.uid) {
      localStorage.setItem(`lastReadTimes_${user.uid}`, JSON.stringify(lastReadTimes));
    }
  }, [lastReadTimes, user?.uid]);

  // Subscriptions for unread counts
  useEffect(() => {
    if (!user) return;

    const unsubMessages = dbService.subscribeToAllMessages((msgs) => {
      const count = msgs.filter(msg => {
        if (msg.senderId === user.uid) return false;
        if (msg.readBy?.includes(user.uid)) return false;
        const lastRead = lastReadTimes[msg.channelId];
        if (lastRead && msg.createdAt <= lastRead) return false;
        return true;
      }).length;
      setUnreadMessagesCount(count);
    });

    const unsubAnn = dbService.subscribeToAnnouncements((anns) => {
      const count = anns.filter(ann => {
        if (ann.authorId === user.uid) return false;
        if (ann.acknowledgedBy?.includes(user.uid)) return false;
        return true;
      }).length;
      setUnreadAnnouncementsCount(count);
    });

    return () => {
      unsubMessages();
      unsubAnn();
    };
  }, [user?.uid, lastReadTimes]);

  // Track visited tabs to keep them alive (avoiding expensive remounts)
  useEffect(() => {
    if (!visitedTabs.includes(activeTab)) {
      setVisitedTabs((prev) => [...prev, activeTab]);
    }
  }, [activeTab, visitedTabs]);

  // Queue for background toast notifications to prevent overlapping and masking each other
  const toastQueueRef = useRef<{ content: React.ReactNode; options: any }[]>([]);
  const isToastActiveRef = useRef<boolean>(false);

  const processToastQueue = React.useCallback(() => {
    if (isToastActiveRef.current || toastQueueRef.current.length === 0) {
      return;
    }

    const nextToast = toastQueueRef.current.shift();
    if (!nextToast) return;

    isToastActiveRef.current = true;
    const duration = nextToast.options?.duration || 5000;

    let timerId: NodeJS.Timeout;
    let hasTriggered = false;

    const triggerNext = () => {
      if (hasTriggered) return;
      hasTriggered = true;
      clearTimeout(timerId);
      isToastActiveRef.current = false;
      setTimeout(() => {
        processToastQueue();
      }, 300);
    };

    timerId = setTimeout(() => {
      triggerNext();
    }, duration);

    toast(nextToast.content, {
      ...nextToast.options,
      onDismiss: () => {
        if (nextToast.options?.onDismiss) nextToast.options.onDismiss();
        triggerNext();
      },
      onAutoClose: () => {
        if (nextToast.options?.onAutoClose) nextToast.options.onAutoClose();
        triggerNext();
      }
    });
  }, []);

  const queueToast = React.useCallback((content: React.ReactNode, options: any) => {
    toastQueueRef.current.push({ content, options });
    processToastQueue();
  }, [processToastQueue]);

  // Global Listeners for Toasts (Messages, Announcements, Documents)
  useEffect(() => {
    if (!user) return;

    const hasPush = user.preferences?.pushNotifications !== false;
    const hasBrowser = user.preferences?.browserNotifications === true;
    if (!hasPush && !hasBrowser) return;

    const sendBrowserNotification = (title: string, body: string, onClick?: () => void) => {
      if (!hasBrowser) return;
      if (!("Notification" in window) || Notification.permission !== "granted") return;

      try {
        const notif = new Notification(title, {
          body,
          icon: "https://financesao.com/wp-content/uploads/2026/02/HISWACA-e1770819554832.jpg",
        });

        notif.onclick = () => {
          window.focus();
          if (onClick) onClick();
          notif.close();
        };
      } catch (err) {
        console.warn("Error sending browser notification:", err);
      }
    };

    const unsubMsg = dbService.subscribeToLatestMessage((msg) => {
      if (msg.senderId !== user.uid) {
        if (hasPush) {
          queueToast(
            <div className="d-flex flex-column gap-1 w-100" id={`toast_message_${msg.id}`}>
              <div className="d-flex align-items-center gap-2">
                {msg.senderAvatar ? (
                  <img
                    src={msg.senderAvatar}
                    alt={msg.senderName}
                    className="rounded-circle"
                    style={{ width: 24, height: 24, objectFit: "cover" }}
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div
                    className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center"
                    style={{ width: 24, height: 24, fontSize: 10 }}
                  >
                    {msg.senderName?.charAt(0) || "?"}
                  </div>
                )}
                <strong className="text-dark" style={{ fontSize: 13 }}>
                  {msg.senderName}
                </strong>
                <span
                  className="badge bg-light text-dark border ms-auto"
                  style={{ fontSize: 10 }}
                >
                  Nouveau Message
                </span>
              </div>
              <p
                className="mb-0 text-secondary text-truncate"
                style={{ fontSize: 13 }}
              >
                {msg.content}
              </p>
              <button
                id={`toast_msg_btn_${msg.id}`}
                className="btn btn-sm btn-link p-0 text-start text-primary text-decoration-none mt-1"
                style={{ fontSize: 12, fontWeight: 500 }}
                onClick={() => {
                  setActiveTab("chat");
                  toast.dismiss();
                }}
              >
                Voir le message &rarr;
              </button>
            </div>,
            {
              duration: 5000,
              style: {
                background: "white",
                border: "1px solid #e2e8f0",
                borderRadius: "12px",
              },
            },
          );
        }
        sendBrowserNotification(
          `Nouveau Message de ${msg.senderName}`,
          msg.content,
          () => setActiveTab("chat")
        );
      }
    });

    const unsubAnn = dbService.subscribeToLatestAnnouncement((ann) => {
      if (ann.authorId !== user.uid) {
        if (hasPush) {
          queueToast(
            <div className="d-flex flex-column gap-1 w-100" id={`toast_ann_${ann.id}`}>
              <div className="d-flex align-items-center gap-2">
                <div
                  className="rounded-circle bg-warning text-dark d-flex align-items-center justify-content-center"
                  style={{ width: 24, height: 24, fontSize: 12 }}
                >
                  <i className="fa-solid fa-bullhorn"></i>
                </div>
                <strong className="text-dark" style={{ fontSize: 13 }}>
                  Nouveau Poste
                </strong>
                <span
                  className="badge bg-light text-dark border ms-auto"
                  style={{ fontSize: 10 }}
                >
                  Annonce
                </span>
              </div>
              <p
                className="mb-0 text-secondary text-truncate"
                style={{ fontSize: 13, fontWeight: 600 }}
              >
                {ann.title}
              </p>
              <button
                id={`toast_ann_btn_${ann.id}`}
                className="btn btn-sm btn-link p-0 text-start text-primary text-decoration-none mt-1"
                style={{ fontSize: 12, fontWeight: 500 }}
                onClick={() => {
                  setActiveTab("announcements");
                  toast.dismiss();
                }}
              >
                Voir l'annonce &rarr;
              </button>
            </div>,
            {
              duration: 6000,
              style: {
                background: "white",
                border: "1px solid #e2e8f0",
                borderRadius: "12px",
              },
            },
          );
        }
        sendBrowserNotification(
          `Nouvelle Annonce : ${ann.title}`,
          ann.content,
          () => setActiveTab("announcements")
        );
      }
    });

    const unsubDoc = dbService.subscribeToLatestDocument((doc) => {
      if (doc.authorId !== user.uid) {
        if (hasPush) {
          queueToast(
            <div className="d-flex flex-column gap-1 w-100" id={`toast_doc_${doc.id}`}>
              <div className="d-flex align-items-center gap-2">
                <div
                  className="rounded-circle bg-info text-white d-flex align-items-center justify-content-center"
                  style={{ width: 24, height: 24, fontSize: 12 }}
                >
                  <i className="fa-solid fa-file-pdf"></i>
                </div>
                <strong className="text-dark" style={{ fontSize: 13 }}>
                  Nouveau Document
                </strong>
                <span
                  className="badge bg-light text-dark border ms-auto"
                  style={{ fontSize: 10 }}
                >
                  Fichier
                </span>
              </div>
              <p
                className="mb-0 text-secondary text-truncate"
                style={{ fontSize: 13 }}
              >
                {doc.name}
              </p>
              <button
                id={`toast_doc_btn_${doc.id}`}
                className="btn btn-sm btn-link p-0 text-start text-primary text-decoration-none mt-1"
                style={{ fontSize: 12, fontWeight: 500 }}
                onClick={() => {
                  setActiveTab("documents");
                  toast.dismiss();
                }}
              >
                Ouvrir les documents &rarr;
              </button>
            </div>,
            {
              duration: 5000,
              style: {
                background: "white",
                border: "1px solid #e2e8f0",
                borderRadius: "12px",
              },
            },
          );
        }
        sendBrowserNotification(
          `Nouveau Document : ${doc.name}`,
          `Catégorie : ${doc.category}`,
          () => setActiveTab("documents")
        );
      }
    });

    const unsubEvent = dbService.subscribeToLatestEvent((event) => {
      if (event.createdBy !== user.uid) {
        if (hasPush) {
          queueToast(
            <div className="d-flex flex-column gap-1 w-100" id={`toast_event_${event.id}`}>
              <div className="d-flex align-items-center gap-2">
                <div
                  className="rounded-circle bg-success text-white d-flex align-items-center justify-content-center"
                  style={{ width: 24, height: 24, fontSize: 12 }}
                >
                  <i className="fa-regular fa-calendar"></i>
                </div>
                <strong className="text-dark" style={{ fontSize: 13 }}>
                  Nouvel Événement
                </strong>
                <span
                  className="badge bg-light text-dark border ms-auto"
                  style={{ fontSize: 10 }}
                >
                  Agenda
                </span>
              </div>
              <p
                className="mb-0 text-secondary text-truncate"
                style={{ fontSize: 13 }}
              >
                {event.title}
              </p>
              <button
                id={`toast_event_btn_${event.id}`}
                className="btn btn-sm btn-link p-0 text-start text-primary text-decoration-none mt-1"
                style={{ fontSize: 12, fontWeight: 500 }}
                onClick={() => {
                  setActiveTab("calendar");
                  toast.dismiss();
                }}
              >
                Voir l'agenda &rarr;
              </button>
            </div>,
            {
              duration: 5000,
              style: {
                background: "white",
                border: "1px solid #e2e8f0",
                borderRadius: "12px",
              },
            },
          );
        }
        sendBrowserNotification(
          `Nouvel Événement : ${event.title}`,
          event.description || "Un nouvel événement a été ajouté au calendrier.",
          () => setActiveTab("calendar")
        );
      }
    });

    return () => {
      unsubMsg();
      unsubAnn();
      unsubDoc();
      unsubEvent();
    };
  }, [user?.uid, user?.preferences?.pushNotifications, user?.preferences?.browserNotifications, queueToast]);

  // Ctrl+K shortcut for Global Search
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setIsSearchOpen(true);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Keyboard Shortcuts navigation and "Shift" key help overlay
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // 1. Check Shift key for context-help overlay
      if (e.key === "Shift") {
        if (!e.repeat) {
          setShowShortcutsHelp(true);
        }
      }

      // 2. Ignore navigation shortcuts if typing in any text fields
      const activeEl = document.activeElement;
      const isTyping = activeEl && (
        activeEl.tagName === "INPUT" ||
        activeEl.tagName === "TEXTAREA" ||
        (activeEl as HTMLElement).isContentEditable
      );
      if (isTyping) {
        return;
      }

      // Check if a navigation modifier is active: Ctrl (or Cmd on Mac) OR Alt
      const modifier = e.ctrlKey || e.metaKey || e.altKey;
      if (!modifier) return;

      const keyLower = e.key.toLowerCase();
      let targetTab: typeof activeTab | null = null;
      let tabLabel = "";

      // Map shortcuts to tabs
      switch (keyLower) {
        case "m":
          targetTab = "chat";
          tabLabel = "Messagerie";
          break;
        case "a":
          targetTab = "announcements";
          tabLabel = "Annonces Officielles";
          break;
        case "d":
          targetTab = "documents";
          tabLabel = "Base Documentaire";
          break;
        case "c":
          targetTab = "calendar";
          tabLabel = "Calendrier";
          break;
        case "e":
          targetTab = "surveys";
          tabLabel = "Suivi des Enquêtes";
          break;
        case "f":
          targetTab = "training";
          tabLabel = "Formation & Certification";
          break;
        case "h":
          targetTab = "harmonization";
          tabLabel = "Harmonisation Régionale";
          break;
        case "p":
          targetTab = "profile";
          tabLabel = "Mon Profil";
          break;
        case "s":
          targetTab = "settings";
          tabLabel = "Paramètres";
          break;
        case "g":
          targetTab = "guide";
          tabLabel = "Guide de l'Utilisateur";
          break;
        case "u":
          if (user?.role === "admin") {
            targetTab = "members";
            tabLabel = "Gestion des Membres";
          }
          break;
        case "l":
          if (user?.role === "admin") {
            targetTab = "audit";
            tabLabel = "Journal d'Audit";
          }
          break;
        default:
          break;
      }

      if (targetTab) {
        e.preventDefault();
        setActiveTab(targetTab);
        toast.success(`Navigation rapide : ${tabLabel}`, {
          id: "shortcut-navigation-toast",
          duration: 3000,
        });
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === "Shift") {
        setShowShortcutsHelp(false);
      }
    };

    const handleBlur = () => {
      setShowShortcutsHelp(false);
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", handleBlur);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleBlur);
    };
  }, [user?.role, setActiveTab]);

  if (!user) return null;

  // Handle status toggle
  const handleStatusChange = async (status: "online" | "offline" | "busy") => {
    try {
      await updateProfile({ status });
    } catch (e) {
      console.warn("Failed to update status:", e);
    }
  };

  return (
    <div
      className="min-h-screen d-flex flex-column"
      style={{
        backgroundColor: "#F8FAFC",
        color: "#1E293B",
        fontFamily: '"Inter", sans-serif',
      }}
    >
      <Toaster position="bottom-right" />

      {/* 1. TOP HEADER / APP NAVIGATION */}
      <TopHeader
        user={user}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        setIsSearchOpen={setIsSearchOpen}
        setShowLogoutConfirm={setShowLogoutConfirm}
        handleStatusChange={handleStatusChange}
      />

      {/* 2. MAIN CONTAINER & TABS LAYOUT */}
      <div
        className="container-fluid py-4 px-3 px-md-5 flex-grow-1 d-flex flex-column flex-md-row gap-4 align-items-start"
        style={{ maxWidth: "1600px" }}
      >
        {/* Navigation Tabs Bar (Sidebar on desktop, horizontal ribbon on mobile) */}
        <NavigationTabs 
          activeTab={activeTab} 
          setActiveTab={setActiveTab} 
          userRole={user.role} 
          unreadMessagesCount={unreadMessagesCount}
          unreadAnnouncementsCount={unreadAnnouncementsCount}
        />

        {/* Tab contents wrapper */}
        <main
          className="flex-grow-1 w-100 d-flex flex-column overflow-hidden"
          style={{ minWidth: 0, height: "100%" }}
        >
          <div
            className="card border-0 shadow-sm p-2 p-md-4 bg-white flex-grow-1 d-flex flex-column overflow-hidden w-100 main-content-card"
            style={{ borderRadius: "20px", minHeight: window.innerWidth < 768 ? "auto" : "650px" }}
          >
            <div className={activeTab === "dashboard" ? "flex-grow-1 d-flex flex-column overflow-hidden" : "d-none"}>
              {visitedTabs.includes("dashboard") && (
                <Suspense fallback={<SectionLoader />}>
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={activeTab === "dashboard" ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
                    transition={{ duration: 0.25, ease: "easeOut" }}
                    className="flex-grow-1 d-flex flex-column"
                  >
                    <DashboardSection />
                  </motion.div>
                </Suspense>
              )}
            </div>
            <div className={activeTab === "chat" ? "flex-grow-1 d-flex flex-column overflow-hidden" : "d-none"}>
              {visitedTabs.includes("chat") && (
                <Suspense fallback={<SectionLoader />}>
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={activeTab === "chat" ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
                    transition={{ duration: 0.25, ease: "easeOut" }}
                    className="flex-grow-1 d-flex flex-column overflow-hidden"
                  >
                    <ChatSection />
                  </motion.div>
                </Suspense>
              )}
            </div>
            <div className={activeTab === "announcements" ? "flex-grow-1 d-flex flex-column" : "d-none"}>
              {visitedTabs.includes("announcements") && (
                <Suspense fallback={<SectionLoader />}>
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={activeTab === "announcements" ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
                    transition={{ duration: 0.25, ease: "easeOut" }}
                    className="flex-grow-1 d-flex flex-column"
                  >
                    <AnnouncementsSection />
                  </motion.div>
                </Suspense>
              )}
            </div>
            <div className={activeTab === "documents" ? "flex-grow-1 d-flex flex-column" : "d-none"}>
              {visitedTabs.includes("documents") && (
                <Suspense fallback={<SectionLoader />}>
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={activeTab === "documents" ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
                    transition={{ duration: 0.25, ease: "easeOut" }}
                    className="flex-grow-1 d-flex flex-column"
                  >
                    <DocumentsSection />
                  </motion.div>
                </Suspense>
              )}
            </div>
            <div className={activeTab === "calendar" ? "flex-grow-1 d-flex flex-column" : "d-none"}>
              {visitedTabs.includes("calendar") && (
                <Suspense fallback={<SectionLoader />}>
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={activeTab === "calendar" ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
                    transition={{ duration: 0.25, ease: "easeOut" }}
                    className="flex-grow-1 d-flex flex-column"
                  >
                    <CalendarSection />
                  </motion.div>
                </Suspense>
              )}
            </div>
            <div className={activeTab === "surveys" ? "flex-grow-1 d-flex flex-column" : "d-none"}>
              {visitedTabs.includes("surveys") && (
                <Suspense fallback={<SectionLoader />}>
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={activeTab === "surveys" ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
                    transition={{ duration: 0.25, ease: "easeOut" }}
                    className="flex-grow-1 d-flex flex-column"
                  >
                    <SurveysSection />
                  </motion.div>
                </Suspense>
              )}
            </div>
            <div className={activeTab === "training" ? "flex-grow-1 d-flex flex-column" : "d-none"}>
              {visitedTabs.includes("training") && (
                <Suspense fallback={<SectionLoader />}>
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={activeTab === "training" ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
                    transition={{ duration: 0.25, ease: "easeOut" }}
                    className="flex-grow-1 d-flex flex-column"
                  >
                    <TrainingSection />
                  </motion.div>
                </Suspense>
              )}
            </div>
            <div className={activeTab === "harmonization" ? "flex-grow-1 d-flex flex-column" : "d-none"}>
              {visitedTabs.includes("harmonization") && (
                <Suspense fallback={<SectionLoader />}>
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={activeTab === "harmonization" ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
                    transition={{ duration: 0.25, ease: "easeOut" }}
                    className="flex-grow-1 d-flex flex-column"
                  >
                    <HarmonizationSection />
                  </motion.div>
                </Suspense>
              )}
            </div>
            <div className={activeTab === "audit" ? "flex-grow-1 d-flex flex-column" : "d-none"}>
              {visitedTabs.includes("audit") && (
                <Suspense fallback={<SectionLoader />}>
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={activeTab === "audit" ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
                    transition={{ duration: 0.25, ease: "easeOut" }}
                    className="flex-grow-1 d-flex flex-column"
                  >
                    <AuditSection />
                  </motion.div>
                </Suspense>
              )}
            </div>
            <div className={activeTab === "members" ? "flex-grow-1 d-flex flex-column" : "d-none"}>
              {visitedTabs.includes("members") && (
                <Suspense fallback={<SectionLoader />}>
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={activeTab === "members" ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
                    transition={{ duration: 0.25, ease: "easeOut" }}
                    className="flex-grow-1 d-flex flex-column"
                  >
                    <MembersSection />
                  </motion.div>
                </Suspense>
              )}
            </div>
            <div className={activeTab === "profile" ? "flex-grow-1 d-flex flex-column" : "d-none"}>
              {visitedTabs.includes("profile") && (
                <Suspense fallback={<SectionLoader />}>
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={activeTab === "profile" ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
                    transition={{ duration: 0.25, ease: "easeOut" }}
                    className="flex-grow-1 d-flex flex-column"
                  >
                    <ProfileSection />
                  </motion.div>
                </Suspense>
              )}
            </div>
            <div className={activeTab === "settings" ? "flex-grow-1 d-flex flex-column" : "d-none"}>
              {visitedTabs.includes("settings") && (
                <Suspense fallback={<SectionLoader />}>
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={activeTab === "settings" ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
                    transition={{ duration: 0.25, ease: "easeOut" }}
                    className="flex-grow-1 d-flex flex-column"
                  >
                    <SettingsSection />
                  </motion.div>
                </Suspense>
              )}
            </div>
            <div className={activeTab === "guide" ? "flex-grow-1 d-flex flex-column" : "d-none"}>
              {visitedTabs.includes("guide") && (
                <Suspense fallback={<SectionLoader />}>
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={activeTab === "guide" ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
                    transition={{ duration: 0.25, ease: "easeOut" }}
                    className="flex-grow-1 d-flex flex-column"
                  >
                    <UserGuideSection />
                  </motion.div>
                </Suspense>
              )}
            </div>
          </div>
        </main>
      </div>

      {/* 3. FOOTER */}
      <footer className="py-4 mt-auto border-top text-center text-secondary bg-white">
        <div className="container d-flex flex-column flex-sm-row justify-content-between align-items-center gap-2">
          <small className="mb-0">
            © 2026 Projet HISWACA. Tous droits réservés.
          </small>
          <div className="d-flex gap-3 small" style={{ fontSize: "11px" }}>
            <span className="text-secondary">Secured by JWT & RBAC</span>
            <span className="text-muted">|</span>
            <span className="text-secondary">Version 1.2.0-stable</span>
          </div>
        </div>
      </footer>

      {/* Global Search Modal */}
      <GlobalSearch
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        setActiveTab={(tab: any) => setActiveTab(tab)}
      />

      {/* Keyboard Shortcuts Help Modal */}
      {showShortcutsHelp && (
        <div
          className="modal d-block animate-fade-in"
          style={{
            backgroundColor: "rgba(1, 15, 30, 0.75)",
            backdropFilter: "blur(6px)",
            zIndex: 1060,
          }}
          onClick={() => setShowShortcutsHelp(false)}
        >
          <div
            className="modal-dialog modal-dialog-centered modal-lg animate__animated animate__zoomIn animate__faster"
            style={{ maxWidth: "680px" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="modal-content shadow-lg border-0 rounded-4 overflow-hidden"
              style={{ background: "#ffffff" }}
            >
              {/* Header */}
              <div className="modal-header border-bottom-0 pb-0 pt-4 px-4 d-flex align-items-center justify-content-between">
                <div className="d-flex align-items-center gap-2.5">
                  <div
                    className="bg-primary bg-opacity-10 text-primary rounded-circle d-flex align-items-center justify-content-center"
                    style={{ width: 40, height: 40 }}
                  >
                    <i className="fa-solid fa-keyboard fa-lg text-primary"></i>
                  </div>
                  <div>
                    <h5
                      className="modal-title font-weight-bold text-dark mb-0"
                      style={{ letterSpacing: "-0.5px" }}
                    >
                      Raccourcis Clavier Globaux
                    </h5>
                    <span className="text-muted small">
                      Navigation ultra-rapide entre les onglets
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-close shadow-none"
                  onClick={() => setShowShortcutsHelp(false)}
                  aria-label="Fermer"
                ></button>
              </div>

              {/* Content */}
              <div className="modal-body text-secondary py-4 px-4">
                <div 
                  className="alert border-0 d-flex align-items-center gap-2.5 mb-4 py-2 px-3" 
                  style={{ borderRadius: "10px", backgroundColor: "#E6F6FC", color: "#009FDA" }}
                >
                  <i className="fa-solid fa-circle-info"></i>
                  <span className="small font-weight-semibold">
                    Maintenez la touche <strong className="font-weight-bold">Maj (Shift)</strong> enfoncée pour afficher cette aide instantanément de n'importe où !
                  </span>
                </div>

                <div className="row g-3">
                  {/* Left Column: Navigation Principale */}
                  <div className="col-12 col-md-6">
                    <h6 className="text-dark font-weight-bold border-bottom pb-2 mb-3" style={{ fontSize: "14px" }}>
                      <i className="fa-solid fa-compass text-primary me-2"></i>Navigation Principale
                    </h6>
                    <div className="d-flex flex-column gap-2">
                      <div className="d-flex justify-content-between align-items-center py-1.5 border-bottom border-light">
                        <span className="small text-secondary"><i className="fa-solid fa-comments text-muted me-2" style={{ width: 16 }}></i>Messagerie</span>
                        <div>
                          <kbd className="px-2 py-1 bg-light border text-dark rounded shadow-xs small font-monospace">Ctrl</kbd> + <kbd className="px-2 py-1 bg-light border text-dark rounded shadow-xs small font-monospace">M</kbd>
                        </div>
                      </div>
                      <div className="d-flex justify-content-between align-items-center py-1.5 border-bottom border-light">
                        <span className="small text-secondary"><i className="fa-solid fa-bullhorn text-muted me-2" style={{ width: 16 }}></i>Annonces</span>
                        <div>
                          <kbd className="px-2 py-1 bg-light border text-dark rounded shadow-xs small font-monospace">Ctrl</kbd> + <kbd className="px-2 py-1 bg-light border text-dark rounded shadow-xs small font-monospace">A</kbd>
                        </div>
                      </div>
                      <div className="d-flex justify-content-between align-items-center py-1.5 border-bottom border-light">
                        <span className="small text-secondary"><i className="fa-solid fa-folder-open text-muted me-2" style={{ width: 16 }}></i>Documents</span>
                        <div>
                          <kbd className="px-2 py-1 bg-light border text-dark rounded shadow-xs small font-monospace">Ctrl</kbd> + <kbd className="px-2 py-1 bg-light border text-dark rounded shadow-xs small font-monospace">D</kbd>
                        </div>
                      </div>
                      <div className="d-flex justify-content-between align-items-center py-1.5 border-bottom border-light">
                        <span className="small text-secondary"><i className="fa-solid fa-calendar-day text-muted me-2" style={{ width: 16 }}></i>Calendrier</span>
                        <div>
                          <kbd className="px-2 py-1 bg-light border text-dark rounded shadow-xs small font-monospace">Ctrl</kbd> + <kbd className="px-2 py-1 bg-light border text-dark rounded shadow-xs small font-monospace">C</kbd>
                        </div>
                      </div>
                      <div className="d-flex justify-content-between align-items-center py-1.5 border-bottom border-light">
                        <span className="small text-secondary"><i className="fa-solid fa-square-poll-vertical text-muted me-2" style={{ width: 16 }}></i>Enquêtes</span>
                        <div>
                          <kbd className="px-2 py-1 bg-light border text-dark rounded shadow-xs small font-monospace">Ctrl</kbd> + <kbd className="px-2 py-1 bg-light border text-dark rounded shadow-xs small font-monospace">E</kbd>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Autres Pages & Administration */}
                  <div className="col-12 col-md-6">
                    <h6 className="text-dark font-weight-bold border-bottom pb-2 mb-3" style={{ fontSize: "14px" }}>
                      <i className="fa-solid fa-layer-group text-primary me-2"></i>Autres Modules
                    </h6>
                    <div className="d-flex flex-column gap-2">
                      <div className="d-flex justify-content-between align-items-center py-1.5 border-bottom border-light">
                        <span className="small text-secondary"><i className="fa-solid fa-graduation-cap text-muted me-2" style={{ width: 16 }}></i>Formation</span>
                        <div>
                          <kbd className="px-2 py-1 bg-light border text-dark rounded shadow-xs small font-monospace">Ctrl</kbd> + <kbd className="px-2 py-1 bg-light border text-dark rounded shadow-xs small font-monospace">F</kbd>
                        </div>
                      </div>
                      <div className="d-flex justify-content-between align-items-center py-1.5 border-bottom border-light">
                        <span className="small text-secondary"><i className="fa-solid fa-circle-nodes text-muted me-2" style={{ width: 16 }}></i>Harmonisation</span>
                        <div>
                          <kbd className="px-2 py-1 bg-light border text-dark rounded shadow-xs small font-monospace">Ctrl</kbd> + <kbd className="px-2 py-1 bg-light border text-dark rounded shadow-xs small font-monospace">H</kbd>
                        </div>
                      </div>
                      <div className="d-flex justify-content-between align-items-center py-1.5 border-bottom border-light">
                        <span className="small text-secondary"><i className="fa-solid fa-id-card-clip text-muted me-2" style={{ width: 16 }}></i>Mon Profil</span>
                        <div>
                          <kbd className="px-2 py-1 bg-light border text-dark rounded shadow-xs small font-monospace">Ctrl</kbd> + <kbd className="px-2 py-1 bg-light border text-dark rounded shadow-xs small font-monospace">P</kbd>
                        </div>
                      </div>
                      <div className="d-flex justify-content-between align-items-center py-1.5 border-bottom border-light">
                        <span className="small text-secondary"><i className="fa-solid fa-gear text-muted me-2" style={{ width: 16 }}></i>Paramètres</span>
                        <div>
                          <kbd className="px-2 py-1 bg-light border text-dark rounded shadow-xs small font-monospace">Ctrl</kbd> + <kbd className="px-2 py-1 bg-light border text-dark rounded shadow-xs small font-monospace">S</kbd>
                        </div>
                      </div>
                      <div className="d-flex justify-content-between align-items-center py-1.5 border-bottom border-light">
                        <span className="small text-secondary"><i className="fa-solid fa-book-open text-muted me-2" style={{ width: 16 }}></i>Guide</span>
                        <div>
                          <kbd className="px-2 py-1 bg-light border text-dark rounded shadow-xs small font-monospace">Ctrl</kbd> + <kbd className="px-2 py-1 bg-light border text-dark rounded shadow-xs small font-monospace">G</kbd>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Additional shortcuts line */}
                <div className="row g-3 mt-1">
                  <div className="col-12">
                    <h6 className="text-dark font-weight-bold border-bottom pb-2 mb-3" style={{ fontSize: "14px" }}>
                      <i className="fa-solid fa-star text-warning me-2"></i>Utilitaires & Accès Direct
                    </h6>
                    <div className="row g-2">
                      <div className="col-12 col-md-6 d-flex justify-content-between align-items-center py-1.5 border-bottom border-light">
                        <span className="small text-secondary"><i className="fa-solid fa-magnifying-glass text-muted me-2" style={{ width: 16 }}></i>Recherche Globale</span>
                        <div>
                          <kbd className="px-2 py-1 bg-light border text-dark rounded shadow-xs small font-monospace">Ctrl</kbd> + <kbd className="px-2 py-1 bg-light border text-dark rounded shadow-xs small font-monospace">K</kbd>
                        </div>
                      </div>
                      {user?.role === "admin" && (
                        <>
                          <div className="col-12 col-md-6 d-flex justify-content-between align-items-center py-1.5 border-bottom border-light">
                            <span className="small text-secondary"><i className="fa-solid fa-users-gear text-success me-2" style={{ width: 16 }}></i>Gestion Membres</span>
                            <div>
                              <kbd className="px-2 py-1 bg-light border text-dark rounded shadow-xs small font-monospace">Ctrl</kbd> + <kbd className="px-2 py-1 bg-light border text-dark rounded shadow-xs small font-monospace">U</kbd>
                            </div>
                          </div>
                          <div className="col-12 col-md-6 d-flex justify-content-between align-items-center py-1.5 border-bottom border-light">
                            <span className="small text-secondary"><i className="fa-solid fa-user-shield text-danger me-2" style={{ width: 16 }}></i>Journal d'Audit</span>
                            <div>
                              <kbd className="px-2 py-1 bg-light border text-dark rounded shadow-xs small font-monospace">Ctrl</kbd> + <kbd className="px-2 py-1 bg-light border text-dark rounded shadow-xs small font-monospace">L</kbd>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="modal-footer border-top-0 pt-0 pb-4 px-4 d-flex justify-content-between align-items-center">
                <span className="small text-muted">
                  <i className="fa-solid fa-lightbulb text-warning me-1.5"></i>
                  Note : Vous pouvez aussi utiliser <strong className="font-weight-bold">Alt + Touche</strong> si <strong className="font-weight-bold">Ctrl</strong> entre en conflit.
                </span>
                <button
                  type="button"
                  className="btn btn-primary px-4 py-1.5 font-weight-semibold shadow-sm transition-all"
                  style={{ borderRadius: "8px", fontSize: "12px" }}
                  onClick={() => setShowShortcutsHelp(false)}
                >
                  D'accord !
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Logout Confirmation Modal */}
      {showLogoutConfirm && (
        <div
          className="modal d-block animate-fade-in"
          style={{
            backgroundColor: "rgba(1, 15, 30, 0.65)",
            backdropFilter: "blur(4px)",
            zIndex: 1050,
          }}
          tabIndex={-1}
        >
          <div
            className="modal-dialog modal-dialog-centered"
            style={{ maxWidth: "420px" }}
          >
            <div
              className="modal-content shadow-lg border border-danger border-opacity-20 rounded-4 overflow-hidden"
              style={{ background: "#ffffff" }}
            >
              <div className="modal-header border-bottom-0 pb-0 pt-4 px-4 d-flex align-items-center justify-content-between">
                <div className="d-flex align-items-center gap-2.5">
                  <div
                    className="bg-danger bg-opacity-10 text-danger rounded-circle d-flex align-items-center justify-content-center"
                    style={{ width: 40, height: 40 }}
                  >
                    <i className="fa-solid fa-right-from-bracket fa-lg"></i>
                  </div>
                  <h5
                    className="modal-title font-weight-bold text-dark mb-0"
                    style={{ letterSpacing: "-0.5px" }}
                  >
                    Fermer la session
                  </h5>
                </div>
                <button
                  type="button"
                  className="btn-close shadow-none"
                  onClick={() => setShowLogoutConfirm(false)}
                  aria-label="Fermer"
                ></button>
              </div>
              <div className="modal-body text-secondary py-4 px-4">
                <p
                  className="mb-2 font-weight-medium text-dark"
                  style={{ fontSize: "14px" }}
                >
                  Êtes-vous sûr de vouloir vous déconnecter ?
                </p>
                <p
                  className="small text-muted mb-0"
                  style={{ lineHeight: "1.5" }}
                >
                  Vous allez quitter l'espace collaboratif et sécurisé de la
                  plateforme HISWACA. Vos données non synchronisées pourraient
                  être perdues.
                </p>
              </div>
              <div className="modal-footer border-top-0 pt-0 pb-4 px-4 d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="btn btn-light border-secondary border-opacity-20 px-3.5 py-2 font-weight-semibold text-secondary transition-all"
                  style={{ borderRadius: "8px", fontSize: "12px" }}
                  onClick={() => setShowLogoutConfirm(false)}
                >
                  Annuler
                </button>
                <button
                  type="button"
                  className="btn btn-danger px-4 py-2 font-weight-semibold shadow-sm d-flex align-items-center gap-1.5 transition-all"
                  style={{ borderRadius: "8px", fontSize: "12px" }}
                  onClick={() => {
                    setShowLogoutConfirm(false);
                    logout();
                  }}
                >
                  <i className="fa-solid fa-power-off"></i>
                  <span>Se déconnecter</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function DashboardLoader() {
  return (
    <>
      <style>{`
        @keyframes subtlePulse {
          0%, 100% { transform: scale(1); opacity: 0.95; }
          50% { transform: scale(1.03); opacity: 1; }
        }
        @keyframes progressAnimation {
          0% { left: -100%; width: 30%; }
          50% { left: 30%; width: 40%; }
          100% { left: 100%; width: 30%; }
        }
        .glow-sphere {
          position: absolute;
          width: 400px;
          height: 400px;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(0, 159, 218, 0.12) 0%, rgba(0, 159, 218, 0) 70%);
          filter: blur(50px);
          pointer-events: none;
          z-index: 1;
        }
      `}</style>
      
      <div
        className="min-h-screen d-flex flex-column align-items-center justify-content-center position-relative overflow-hidden"
        style={{
          backgroundColor: "#030C17",
          backgroundImage: "radial-gradient(circle at center, #071E36 0%, #01060D 100%)",
        }}
      >
        {/* Glow Spheres for ambient light */}
        <div className="glow-sphere" style={{ top: "10%", left: "10%" }}></div>
        <div className="glow-sphere" style={{ bottom: "10%", right: "10%" }}></div>

        <div 
          className="d-flex flex-column align-items-center p-5 text-center position-relative" 
          style={{ 
            zIndex: 10,
            maxWidth: "460px",
            width: "90%"
          }}
        >
          {/* Outer Glassmorphic Card containing Logo */}
          <div 
            className="d-flex align-items-center justify-content-center mb-4 p-4 shadow-2xl position-relative"
            style={{
              width: "110px",
              height: "110px",
              borderRadius: "24px",
              backgroundColor: "rgba(255, 255, 255, 0.95)",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              boxShadow: "0 20px 40px rgba(0,0,0,0.3), inset 0 2px 4px rgba(255,255,255,0.4)",
              animation: "subtlePulse 3s infinite ease-in-out"
            }}
          >
            <img
              src="https://financesao.com/wp-content/uploads/2026/02/HISWACA-e1770819554832.jpg"
              alt="Logo HISWACA"
              style={{
                width: "85%",
                height: "85%",
                objectFit: "contain",
              }}
            />
          </div>

          <h3
            className="h3 font-weight-bold mb-1 text-white tracking-widest mt-2"
            style={{ 
              letterSpacing: "4px",
              fontFamily: '"Space Grotesk", "Inter", sans-serif',
              fontWeight: 800,
              textShadow: "0 2px 10px rgba(0,0,0,0.5)"
            }}
          >
            HISWACA
          </h3>
          
          <span 
            className="text-uppercase tracking-wider font-weight-bold mb-5 d-block"
            style={{ 
              fontSize: "10px", 
              letterSpacing: "3px", 
              color: "#009FDA",
              opacity: 0.95
            }}
          >
            Plateforme Collaborative & Décisionnelle
          </span>

          <div className="d-flex flex-column align-items-center gap-2 w-100" style={{ maxWidth: "240px" }}>
            {/* Minimal line loader */}
            <div 
              className="w-100 position-relative overflow-hidden rounded-pill" 
              style={{ 
                height: "4px", 
                backgroundColor: "rgba(255, 255, 255, 0.08)",
                boxShadow: "inset 0 1px 2px rgba(0,0,0,0.2)"
              }}
            >
              <div 
                className="position-absolute top-0 bottom-0 rounded-pill"
                style={{
                  backgroundColor: "#009FDA",
                  boxShadow: "0 0 10px #009FDA, 0 0 4px #009FDA",
                  animation: "progressAnimation 2.2s infinite ease-in-out"
                }}
              ></div>
            </div>
            
            <span
              className="text-white-50 text-xxs mt-2.5 tracking-wider"
              style={{ 
                letterSpacing: "1px",
                fontSize: "10.5px"
              }}
            >
              Initialisation de la session sécurisée...
            </span>
          </div>
        </div>
        
        {/* Safe footer branding */}
        <div className="position-absolute bottom-0 mb-4 text-center text-white-50 opacity-50" style={{ fontSize: "10px", letterSpacing: "1px" }}>
          Système de Surveillance Intégré de l'Afrique de l'Ouest
        </div>
      </div>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AuthConsumer />
    </AuthProvider>
  );
}

function AuthConsumer() {
  const { user, loading } = useAuth();

  if (loading) {
    return <DashboardLoader />;
  }

  if (!user) {
    return <LoginScreen />;
  }

  if (user.mustChangePassword) {
    return <ForcePasswordChange />;
  }

  return <MainDashboard />;
}
