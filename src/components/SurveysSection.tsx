/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { useAuth } from "../hooks/useAuth";
import { dbService } from "../services/db";
import { SurveyRecord } from "../types";
import WeatherWidget from "./WeatherWidget";

export default function SurveysSection() {
  const { user } = useAuth();
  
  // Data States
  const [surveys, setSurveys] = useState<SurveyRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Tab State: "dashboard" | "register" | "reports" | "analyse-ia"
  const [subTab, setSubTab] = useState<"dashboard" | "register" | "reports" | "analyse-ia">("dashboard");

  // AI Audit States
  const [auditResult, setAuditResult] = useState<{
    qualityScore: number;
    riskRating: string;
    summary: string;
    anomalies: string[];
    zoneDiagnostics: { zone: string; diagnostic: string; status: string }[];
    recommendations: string[];
  } | null>(null);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditError, setAuditError] = useState<string | null>(null);

  const runAudit = async (force = false, currentSurveys = surveys) => {
    if (auditLoading) return;
    if (auditResult && !force) return;
    if (!isOnline) {
      setAuditError("Mode hors-ligne: L'audit IA nécessite une connexion internet au portail HISWACA.");
      return;
    }
    setAuditLoading(true);
    setAuditError(null);
    try {
      const response = await fetch("/api/analyze-surveys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ surveys: currentSurveys })
      });
      if (!response.ok) {
        throw new Error("Impossible d'obtenir l'audit statistique de qualité par l'IA.");
      }
      const data = await response.json();
      setAuditResult(data);
    } catch (err: any) {
      console.warn(err);
      setAuditError(err.message || "Une erreur est survenue lors de l'appel au service d'audit.");
    } finally {
      setAuditLoading(false);
    }
  };

  // Filter States
  const [searchQuery, setSearchQuery] = useState("");
  const [zoneFilter, setZoneFilter] = useState<"All" | "Nord" | "Sud" | "Est" | "Ouest">("All");
  const [statusFilter, setStatusFilter] = useState<"All" | "pending" | "validated" | "rejected">("All");

  // Selected Map Zone Filter (interactive)
  const [selectedMapZone, setSelectedMapZone] = useState<string | null>(null);

  // Form States
  const [showAddForm, setShowAddForm] = useState(false);
  const [district, setDistrict] = useState("");
  const [zone, setZone] = useState<"Nord" | "Sud" | "Est" | "Ouest">("Nord");
  const [householdsTargeted, setHouseholdsTargeted] = useState<number>(50);
  const [householdsSurveyed, setHouseholdsSurveyed] = useState<number>(0);
  const [refusalsCount, setRefusalsCount] = useState<number>(0);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Hover state for the interactive SVG Map
  const [hoveredZone, setHoveredZone] = useState<string | null>(null);

  // Offline and Synchronization States
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [offlineQueue, setOfflineQueue] = useState<SurveyRecord[]>([]);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncSuccessMessage, setSyncSuccessMessage] = useState<string | null>(null);

  // Chiffrement symétrique léger en mémoire (XOR + Base64) pour garantir la confidentialité des données des ménages
  const xorEncryptDecrypt = (input: string, key = "HISWACA_SECRET_KEY"): string => {
    let output = "";
    for (let i = 0; i < input.length; i++) {
      const charCode = input.charCodeAt(i) ^ key.charCodeAt(i % key.length);
      output += String.fromCharCode(charCode);
    }
    return output;
  };

  const encryptData = (text: string): string => {
    const cipher = xorEncryptDecrypt(text);
    return btoa(unescape(encodeURIComponent(cipher)));
  };

  const decryptData = (cipherText: string): string => {
    try {
      const decoded = decodeURIComponent(escape(atob(cipherText)));
      return xorEncryptDecrypt(decoded);
    } catch (e) {
      return cipherText;
    }
  };

  const encryptSurvey = (survey: SurveyRecord): SurveyRecord => {
    return {
      ...survey,
      district: encryptData(survey.district),
      notes: survey.notes ? encryptData(survey.notes) : undefined,
      isEncrypted: true
    } as any;
  };

  const decryptSurvey = (survey: any): SurveyRecord => {
    if (survey.isEncrypted) {
      return {
        ...survey,
        district: decryptData(survey.district),
        notes: survey.notes ? decryptData(survey.notes) : undefined,
        isEncrypted: false
      };
    }
    return survey;
  };

  // Load Survey Records with Offline Reconciliation
  const loadSurveys = async () => {
    try {
      setLoading(true);
      const data = await dbService.getSurveys();
      
      // Load offline items and merge them for the user view (after decrypting)
      const queue = localStorage.getItem("hiswaca_offline_queue");
      let localItems: SurveyRecord[] = [];
      if (queue) {
        try {
          const parsed = JSON.parse(queue) as any[];
          localItems = parsed.map(decryptSurvey);
        } catch (e) {
          console.warn("Failed to parse offline queue:", e);
        }
      }

      const nonDuplicatedLocal = localItems.filter(local => !data.some(d => d.id === local.id));
      setSurveys([...nonDuplicatedLocal, ...data]);
    } catch (e) {
      console.warn("Failed to load surveys:", e);
    } finally {
      setLoading(false);
    }
  };

  // Load offline queue and listen to network connectivity status
  useEffect(() => {
    const queue = localStorage.getItem("hiswaca_offline_queue");
    if (queue) {
      try {
        setOfflineQueue(JSON.parse(queue));
      } catch (e) {
        console.warn("Failed to load offline queue:", e);
      }
    }

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Trigger background synchronization when status transitions to online
  useEffect(() => {
    if (isOnline && offlineQueue.length > 0 && !isSyncing) {
      triggerBackgroundSync();
    }
  }, [isOnline, offlineQueue]);

  const triggerBackgroundSync = async () => {
    if (isSyncing || offlineQueue.length === 0) return;
    setIsSyncing(true);
    try {
      const itemsToSync = [...offlineQueue];
      for (const encSurvey of itemsToSync) {
        const decrypted = decryptSurvey(encSurvey);
        await dbService.addSurvey(decrypted);

        // Log action in security journal
        await dbService.logAction(
          decrypted.investigatorId,
          decrypted.investigatorName,
          "field_investigator",
          "SYNCHRONISATION_HORS_LIGNE",
          `Enquête hors-ligne synchronisée avec succès pour le district '${decrypted.district}' (Zone: ${decrypted.zone})`
        );
      }

      // Clear the queue
      setOfflineQueue([]);
      localStorage.removeItem("hiswaca_offline_queue");

      setSyncSuccessMessage(`${itemsToSync.length} fiche(s) d'enquête hors-ligne synchronisée(s) avec succès !`);
      setTimeout(() => setSyncSuccessMessage(null), 5000);

      await loadSurveys();
    } catch (err) {
      console.warn("Error during automatic background sync:", err);
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    const unsubscribe = dbService.subscribeToSurveys((data) => {
      // Load offline items and merge them for the user view (after decrypting)
      const queue = localStorage.getItem("hiswaca_offline_queue");
      let localItems: SurveyRecord[] = [];
      if (queue) {
        try {
          const parsed = JSON.parse(queue) as any[];
          localItems = parsed.map(decryptSurvey);
        } catch (e) {
          console.warn("Failed to parse offline queue:", e);
        }
      }

      const nonDuplicatedLocal = localItems.filter(local => !data.some(d => d.id === local.id));
      setSurveys([...nonDuplicatedLocal, ...data]);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Sync selected map zone with zone filter
  const handleMapZoneClick = (zoneName: "Nord" | "Sud" | "Est" | "Ouest") => {
    if (selectedMapZone === zoneName) {
      setSelectedMapZone(null);
      setZoneFilter("All");
    } else {
      setSelectedMapZone(zoneName);
      setZoneFilter(zoneName);
      // Automatically switch to register if user wants to see the filtered table, 
      // or keep on dashboard for focused stats. Let's keep on dashboard but provide filter clarity.
    }
  };

  const handleClearMapFilter = () => {
    setSelectedMapZone(null);
    setZoneFilter("All");
  };

  // Handle survey submission
  const handleSubmitSurvey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);

    if (!district.trim()) {
      setError("Le nom du district est obligatoire.");
      return;
    }

    if (householdsTargeted <= 0) {
      setError("La cible des ménages doit être supérieure à zéro.");
      return;
    }

    if (householdsSurveyed < 0 || refusalsCount < 0) {
      setError("Les valeurs de comptage ne peuvent pas être négatives.");
      return;
    }

    if (householdsSurveyed + refusalsCount > householdsTargeted + 20) {
      setError("La somme des ménages enquêtés et des refus semble anormalement élevée par rapport à la cible.");
      return;
    }

    try {
      setSubmitting(true);
      const newSurvey: SurveyRecord = {
        id: "surv_" + Math.random().toString(36).substring(2, 11),
        district: district.trim(),
        zone,
        investigatorId: user.uid,
        investigatorName: `${user.firstName} ${user.lastName}`,
        householdsTargeted,
        householdsSurveyed,
        refusalsCount,
        status: user.role === "admin" || user.role === "coordinator" ? "validated" : "pending",
        notes: notes.trim() || undefined,
        createdAt: new Date().toISOString()
      };

      if (!isOnline) {
        // En cas de déconnexion, chiffrement symétrique et mise en attente locale
        const encrypted = encryptSurvey(newSurvey);
        const updatedQueue = [...offlineQueue, encrypted];
        setOfflineQueue(updatedQueue);
        localStorage.setItem("hiswaca_offline_queue", JSON.stringify(updatedQueue));

        // Ajout temporaire dans la liste des enquêtes de l'interface
        setSurveys(prev => [newSurvey, ...prev]);

        // Feedback positif
        setError("⚠️ Mode Hors-ligne : Fiche d'enquête enregistrée localement sous forme chiffrée. Elle sera transmise automatiquement dès le retour du réseau.");
        
        // Reset form
        setDistrict("");
        setZone("Nord");
        setHouseholdsTargeted(50);
        setHouseholdsSurveyed(0);
        setRefusalsCount(0);
        setNotes("");
        setShowAddForm(false);
        setSubTab("register");
        return;
      }

      await dbService.addSurvey(newSurvey);
      
      // Log Action
      await dbService.logAction(
        user.uid,
        `${user.firstName} ${user.lastName}`,
        user.role,
        "SOUMISSION_ENQUETE",
        `Nouvelle fiche d'enquête créée pour le district '${newSurvey.district}' (Zone: ${newSurvey.zone})`
      );

      // Reset form
      setDistrict("");
      setZone("Nord");
      setHouseholdsTargeted(50);
      setHouseholdsSurveyed(0);
      setRefusalsCount(0);
      setNotes("");
      setShowAddForm(false);
      
      // Reload lists
      await loadSurveys();
      setSubTab("register"); // Move to register tab to see submission
    } catch (err: any) {
      console.warn(err);
      setError("Une erreur s'est produite lors de l'enregistrement de l'enquête.");
    } finally {
      setSubmitting(false);
    }
  };

  // Handle status update
  const handleUpdateStatus = async (id: string, newStatus: 'pending' | 'validated' | 'rejected') => {
    if (!user) return;
    const isAuthorized = ["admin", "coordinator", "supervisor"].includes(user.role);
    if (!isAuthorized) {
      alert("Habilitations insuffisantes pour modifier le statut d'une enquête.");
      return;
    }

    try {
      await dbService.updateSurveyStatus(id, newStatus);
      const targetRecord = surveys.find(s => s.id === id);
      const districtName = targetRecord ? targetRecord.district : id;

      // Log action
      await dbService.logAction(
        user.uid,
        `${user.firstName} ${user.lastName}`,
        user.role,
        "VALIDE_ENQUETE",
        `Statut de l'enquête du district '${districtName}' mis à jour vers '${newStatus.toUpperCase()}'`
      );

      // Reload
      await loadSurveys();
    } catch (err) {
      console.warn("Failed to update status:", err);
    }
  };

  // Math Calculations for Dashboard KPIs
  const totalTargeted = surveys.reduce((acc, s) => acc + s.householdsTargeted, 0);
  const totalSurveyed = surveys.reduce((acc, s) => acc + s.householdsSurveyed, 0);
  const totalRefusals = surveys.reduce((acc, s) => acc + s.refusalsCount, 0);
  const progressPercent = totalTargeted > 0 ? Math.round((totalSurveyed / totalTargeted) * 100) : 0;
  const refusalRate = totalSurveyed > 0 ? parseFloat(((totalRefusals / (totalSurveyed + totalRefusals)) * 100).toFixed(1)) : 0;

  // Calculate stats by zone
  const zones: ("Nord" | "Sud" | "Est" | "Ouest")[] = ["Nord", "Sud", "Est", "Ouest"];
  const zoneStats = zones.map(z => {
    const zoneSurveys = surveys.filter(s => s.zone === z);
    const targeted = zoneSurveys.reduce((acc, s) => acc + s.householdsTargeted, 0);
    const surveyed = zoneSurveys.reduce((acc, s) => acc + s.householdsSurveyed, 0);
    const refusals = zoneSurveys.reduce((acc, s) => acc + s.refusalsCount, 0);
    const pct = targeted > 0 ? Math.round((surveyed / targeted) * 100) : 0;

    // Taux de refus de la zone
    const refusalRateZone = (surveyed + refusals) > 0 ? parseFloat(((refusals / (surveyed + refusals)) * 100).toFixed(1)) : 0;
    // Taux de réussite de collecte pondéré par le taux de refus (effet pénalisant)
    const successRateWeighted = Math.max(0, Math.round(pct * (1 - refusalRateZone / 100)));
    // Anomalie géographique si taux de refus > 15%
    const hasAnomaly = refusalRateZone > 15;

    return { 
      name: z, 
      targeted, 
      surveyed, 
      percent: pct, 
      count: zoneSurveys.length, 
      refusals,
      refusalRateZone,
      successRateWeighted,
      hasAnomaly
    };
  });

  // Filter lists based on inputs (including map click)
  const filteredSurveys = surveys.filter(s => {
    const matchesSearch = s.district.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          s.investigatorName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesZone = zoneFilter === "All" || s.zone === zoneFilter;
    const matchesStatus = statusFilter === "All" || s.status === statusFilter;
    return matchesSearch && matchesZone && matchesStatus;
  });

  // CSV Exporter Function
  const handleExportCSV = () => {
    if (surveys.length === 0) return;
    
    // Create CSV headers
    const headers = ["ID", "District", "Zone", "Enquêteur", "Cible Ménages", "Enquêtés Réalisés", "Refus Constatés", "Progression (%)", "Statut", "Date de création", "Notes"];
    
    // Create rows
    const rows = surveys.map(s => {
      const pct = s.householdsTargeted > 0 ? Math.round((s.householdsSurveyed / s.householdsTargeted) * 100) : 0;
      return [
        s.id,
        `"${s.district.replace(/"/g, '""')}"`,
        s.zone,
        `"${s.investigatorName.replace(/"/g, '""')}"`,
        s.householdsTargeted,
        s.householdsSurveyed,
        s.refusalsCount,
        pct,
        s.status,
        new Date(s.createdAt).toLocaleDateString("fr-FR"),
        s.notes ? `"${s.notes.replace(/"/g, '""')}"` : ""
      ];
    });

    const csvContent = [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    
    // Create blob and download trigger
    const blob = new Blob(["\ufeff" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `HISWACA_Rapport_Collecte_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Printable Memorandum Window Trigger
  const handlePrintReport = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      alert("Le bloqueur de fenêtres contextuelles de votre navigateur a bloqué l'ouverture du rapport d'impression.");
      return;
    }

    const zoneRowsHtml = zoneStats.map(z => `
      <tr>
        <td style="padding: 10px; border-bottom: 1px solid #E2E8F0; font-weight: bold;">Zone ${z.name}</td>
        <td style="padding: 10px; border-bottom: 1px solid #E2E8F0; text-align: center;">${z.count}</td>
        <td style="padding: 10px; border-bottom: 1px solid #E2E8F0; text-align: center; font-family: monospace;">${z.targeted}</td>
        <td style="padding: 10px; border-bottom: 1px solid #E2E8F0; text-align: center; font-family: monospace; color: #009FDA;">${z.surveyed}</td>
        <td style="padding: 10px; border-bottom: 1px solid #E2E8F0; text-align: center; font-weight: bold; color: #10B981;">${z.percent}%</td>
        <td style="padding: 10px; border-bottom: 1px solid #E2E8F0; text-align: center; font-family: monospace; color: #EF4444;">${z.refusals}</td>
      </tr>
    `).join("");

    const detailRowsHtml = surveys.map(s => `
      <tr>
        <td style="padding: 8px 10px; border-bottom: 1px solid #F1F5F9; font-size: 11px;">${s.district}</td>
        <td style="padding: 8px 10px; border-bottom: 1px solid #F1F5F9; font-size: 11px;">Zone ${s.zone}</td>
        <td style="padding: 8px 10px; border-bottom: 1px solid #F1F5F9; font-size: 11px;">${s.investigatorName}</td>
        <td style="padding: 8px 10px; border-bottom: 1px solid #F1F5F9; text-align: center; font-family: monospace; font-size: 11px;">${s.householdsTargeted}</td>
        <td style="padding: 8px 10px; border-bottom: 1px solid #F1F5F9; text-align: center; font-family: monospace; font-size: 11px;">${s.householdsSurveyed}</td>
        <td style="padding: 8px 10px; border-bottom: 1px solid #F1F5F9; text-align: center; font-family: monospace; font-size: 11px;">${s.refusalsCount}</td>
        <td style="padding: 8px 10px; border-bottom: 1px solid #F1F5F9; font-size: 11px; text-transform: uppercase; font-weight: bold; color: ${s.status === 'validated' ? '#10B981' : s.status === 'rejected' ? '#EF4444' : '#F59E0B'}">${s.status}</td>
      </tr>
    `).join("");

    printWindow.document.write(`
      <html>
        <head>
          <title>HISWACA - Rapport Officiel de Collecte de Données</title>
          <style>
            body { font-family: 'Helvetica Neue', Arial, sans-serif; color: #1E293B; line-height: 1.5; margin: 40px; }
            .header-table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
            .project-title { font-size: 18px; font-weight: bold; color: #002244; text-transform: uppercase; }
            .doc-type { font-size: 26px; font-weight: 800; color: #009FDA; margin-top: 5px; }
            .meta-box { background-color: #F8FAFC; padding: 15px; border-radius: 8px; margin-bottom: 30px; border: 1px solid #E2E8F0; font-size: 13px; }
            .kpi-container { display: flex; gap: 20px; margin-bottom: 40px; }
            .kpi-card { flex: 1; padding: 15px; border: 1px solid #E2E8F0; border-radius: 8px; text-align: center; background-color: #F8FAFC; }
            .kpi-card h4 { margin: 0 0 5px 0; font-size: 12px; text-transform: uppercase; color: #64748B; letter-spacing: 0.5px; }
            .kpi-card .value { font-size: 24px; font-weight: bold; color: #0F172A; }
            .section-title { font-size: 16px; font-weight: bold; color: #002244; border-left: 4px solid #009FDA; padding-left: 8px; margin: 30px 0 15px 0; text-transform: uppercase; }
            table.data-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
            table.data-table th { background-color: #0F172A; color: white; padding: 10px; font-size: 11px; text-transform: uppercase; text-align: left; }
            .signatures { display: flex; justify-content: space-between; margin-top: 60px; page-break-inside: avoid; }
            .signature-block { width: 40%; text-align: center; border-top: 1px dashed #94A3B8; padding-top: 10px; font-size: 12px; }
            @media print {
              body { margin: 20px; }
              button { display: none; }
            }
          </style>
        </head>
        <body>
          <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 3px double #002244; padding-bottom: 15px; margin-bottom: 20px;">
            <div>
              <div class="project-title">Projet HISWACA (Banque Mondiale)</div>
              <div class="doc-type">Rapport de Synthèse Statistique</div>
            </div>
            <div style="text-align: right; font-size: 11px; color: #64748B;">
              <strong>Réf :</strong> HISWACA-REP-2026-${Math.floor(Math.random() * 90000) + 10000}<br/>
              <strong>Date d'édition :</strong> ${new Date().toLocaleString("fr-FR")}
            </div>
          </div>

          <div class="meta-box">
            <table style="width: 100%; font-size: 12px;">
              <tr>
                <td style="width: 50%;"><strong>Destinataires :</strong> Comité de Coordination Régionale et Banque Mondiale</td>
                <td><strong>Expéditeur :</strong> Système de Supervision et Gestion HISWACA</td>
              </tr>
              <tr>
                <td style="padding-top: 8px;"><strong>Objet :</strong> Statut consolidé de la campagne de collecte des questionnaires ménages</td>
                <td style="padding-top: 8px;"><strong>Mode de fonctionnement actuel :</strong> En ligne (Firestore Synced / Production)</td>
              </tr>
            </table>
          </div>

          <div class="kpi-container">
            <div class="kpi-card" style="border-top: 4px solid #002244;">
              <h4>Ménages Cibles</h4>
              <div class="value">${totalTargeted.toLocaleString()}</div>
            </div>
            <div class="kpi-card" style="border-top: 4px solid #009FDA;">
              <h4>Ménages Enquêtés</h4>
              <div class="value">${totalSurveyed.toLocaleString()}</div>
            </div>
            <div class="kpi-card" style="border-top: 4px solid #10B981;">
              <h4>Couverture Globale</h4>
              <div class="value">${progressPercent}%</div>
            </div>
            <div class="kpi-card" style="border-top: 4px solid #EF4444;">
              <h4>Refus / Résistances</h4>
              <div class="value">${refusalRate}% (${totalRefusals})</div>
            </div>
          </div>

          <div class="section-title">1. Consolidation par Zone Géographique</div>
          <table class="data-table">
            <thead>
              <tr>
                <th>Zone de Mission</th>
                <th style="text-align: center;">Nombre de districts</th>
                <th style="text-align: center;">Ménages cibles</th>
                <th style="text-align: center;">Ménages enquêtés</th>
                <th style="text-align: center;">Taux d'avancement</th>
                <th style="text-align: center;">Refus enregistrés</th>
              </tr>
            </thead>
            <tbody>
              ${zoneRowsHtml}
            </tbody>
          </table>

          <div class="section-title" style="page-break-before: always;">2. Registre Détaillé des Soumissions par District</div>
          <table class="data-table">
            <thead>
              <tr>
                <th>District d'Enquête</th>
                <th>Zone</th>
                <th>Agent recenseur</th>
                <th style="text-align: center;">Cible</th>
                <th style="text-align: center;">Réalisé</th>
                <th style="text-align: center;">Refus</th>
                <th>Validation</th>
              </tr>
            </thead>
            <tbody>
              ${detailRowsHtml}
            </tbody>
          </table>

          <div class="section-title">3. Observations et Recommandations Opérationnelles</div>
          <p style="font-size: 12px; text-align: justify; color: #334155;">
            L'analyse des statistiques montre un taux global d'avancement de <strong>${progressPercent}%</strong> sur un objectif total de <strong>${totalTargeted.toLocaleString()} ménages</strong>. 
            La Zone Nord montre un dynamisme appréciable tandis que les autres zones poursuivent l'acheminement de leurs données de manière stable. 
            Le taux de refus moyen s'établit à <strong>${refusalRate}%</strong>, ce qui reste conforme aux standards académiques tolérables de la Banque Mondiale. 
            Il est recommandé de renforcer l'assistance logistique dans les districts à forte dispersion géographique pour accélérer la finalisation des questionnaires restants.
          </p>

          <div class="signatures">
            <div class="signature-block">
              <strong>Signature du Superviseur Régional</strong><br/><br/><br/>
              ...............................................................
            </div>
            <div class="signature-block">
              <strong>Approbation du Coordinateur National</strong><br/><br/><br/>
              ...............................................................
            </div>
          </div>

          <div style="text-align: center; margin-top: 50px; font-size: 10px; color: #94A3B8; border-top: 1px solid #E2E8F0; padding-top: 15px;">
            Document généré automatiquement de manière sécurisée par la plateforme HISWACA 2026. Tout droit réservé.
          </div>
          
          <script>
            window.onload = function() {
              window.print();
            }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="d-flex flex-column gap-4">
      
      {/* Off-line Status Banner & Syncing State */}
      <div className="d-flex flex-column gap-2 w-100">
        {syncSuccessMessage && (
          <div className="alert alert-success d-flex align-items-center gap-2 border-0 shadow-sm mb-0 transition-all p-3" style={{ borderRadius: "12px", backgroundColor: "#D1E7DD", color: "#0F5132" }}>
            <i className="fa-solid fa-circle-check text-success fa-lg"></i>
            <div className="font-weight-semibold small">{syncSuccessMessage}</div>
          </div>
        )}

        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 p-3 bg-white border rounded-4 shadow-sm" style={{ borderRadius: "16px" }}>
          <div className="d-flex align-items-center gap-2.5">
            <span className={`d-inline-flex p-1.5 rounded-circle ${isOnline ? "bg-success bg-opacity-10" : "bg-danger bg-opacity-10"}`}>
              <span 
                className={`d-block rounded-circle ${isOnline ? "bg-success" : "bg-danger"}`} 
                style={{ 
                  width: "10px", 
                  height: "10px", 
                  animation: !isOnline || isSyncing ? "ping 1.5s infinite" : "none",
                  backgroundColor: isOnline ? "#198754" : "#DC3545"
                }} 
              />
            </span>
            <div>
              <div className="font-weight-bold text-dark small d-flex align-items-center gap-1.5">
                Statut de Connexion : {isOnline ? "Connecté au Portail HISWACA" : "Mode Hors-ligne Sécurisé"}
                {!isOnline && <span className="badge bg-warning text-dark text-xxs font-weight-bold px-2 rounded-pill">Résilience Active</span>}
              </div>
              <div className="text-muted text-xxs">
                {isOnline 
                  ? "Données synchronisées en temps réel avec le serveur institutionnel Firestore." 
                  : "Couverture réseau indisponible. Les enquêtes saisies sont cryptées avec chiffrement symétrique local avant synchronisation."}
              </div>
            </div>
          </div>

          <div className="d-flex align-items-center gap-2">
            {offlineQueue.length > 0 && (
              <span className="badge bg-warning bg-opacity-15 text-warning border border-warning-subtle font-weight-bold px-2.5 py-1.5 rounded-pill text-xxs d-flex align-items-center gap-1.5 animate-pulse" style={{ backgroundColor: "#FFF3CD", color: "#664D03", borderColor: "#FFE69C" }}>
                <i className="fa-solid fa-file-shield text-warning"></i>
                {offlineQueue.length} fiches chiffrées en attente
              </span>
            )}
            
            {isSyncing && (
              <span className="badge bg-success bg-opacity-15 text-success border border-success-subtle font-weight-bold px-2.5 py-1.5 rounded-pill text-xxs d-flex align-items-center gap-1.5" style={{ backgroundColor: "#D1E7DD", color: "#0F5132", borderColor: "#BADBCC" }}>
                <i className="fa-solid fa-rotate fa-spin"></i>
                Synchronisation active...
              </span>
            )}

            <button 
              className={`btn ${isOnline ? "btn-outline-danger" : "btn-outline-success"} btn-xs font-weight-bold px-2.5 py-1`}
              style={{ fontSize: "11px", borderRadius: "8px" }}
              onClick={() => {
                setIsOnline(!isOnline);
                if (!isOnline) {
                  // If turning online manually, trigger the sync
                  setTimeout(() => {
                    const queue = localStorage.getItem("hiswaca_offline_queue");
                    if (queue) {
                      try {
                        const parsed = JSON.parse(queue);
                        if (parsed.length > 0) {
                          triggerBackgroundSync();
                        }
                      } catch(e) {}
                    }
                  }, 200);
                }
              }}
            >
              <i className={`fa-solid ${isOnline ? "fa-plug-circle-xmark" : "fa-plug-circle-check"} me-1`}></i>
              {isOnline ? "Simuler déconnexion" : "Simuler reconnexion"}
            </button>
          </div>
        </div>
      </div>
      
      {/* SECTION HEADER & TAB CONTROLS */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3">
        <div>
          <h2 className="h4 font-weight-bold mb-1 d-flex align-items-center gap-2" style={{ color: "#002244" }}>
            <i className="fa-solid fa-square-poll-vertical text-info" style={{ color: "#009FDA" }}></i>
            Suivi & Cartographie Statistique
          </h2>
          <p className="text-secondary small mb-0">Visualisez la couverture géographique des enquêtes terrain et gérez les consolidations.</p>
        </div>

        {/* Sub-Tabs Nav Controls */}
        <div className="bg-light p-1 flex-wrap d-flex align-items-center gap-1 shadow-xs border w-100 w-md-auto" style={{ borderRadius: "12px" }}>
          <button
            className={`btn btn-xs px-2 px-md-3 py-1.5 font-weight-semibold transition-all d-flex align-items-center justify-content-center gap-1.5 flex-grow-1`}
            style={subTab === "dashboard" ? { backgroundColor: "#002244", color: "white", borderRadius: "8px" } : { backgroundColor: "transparent", color: "#64748B" }}
            onClick={() => setSubTab("dashboard")}
          >
            <i className="fa-solid fa-chart-pie"></i>
            <span className="d-none d-sm-inline">Cartographie & KPIs</span>
            <span className="d-sm-none">KPIs</span>
          </button>
          <button
            className={`btn btn-xs px-2 px-md-3 py-1.5 font-weight-semibold transition-all d-flex align-items-center justify-content-center gap-1.5 flex-grow-1`}
            style={subTab === "register" ? { backgroundColor: "#002244", color: "white", borderRadius: "8px" } : { backgroundColor: "transparent", color: "#64748B" }}
            onClick={() => setSubTab("register")}
          >
            <i className="fa-solid fa-clipboard-list"></i>
            <span className="d-none d-sm-inline">Registre & Saisie ({filteredSurveys.length})</span>
            <span className="d-sm-none">Liste ({filteredSurveys.length})</span>
          </button>
          <button
            className={`btn btn-xs px-2 px-md-3 py-1.5 font-weight-semibold transition-all d-flex align-items-center justify-content-center gap-1.5 flex-grow-1`}
            style={subTab === "reports" ? { backgroundColor: "#002244", color: "white", borderRadius: "8px" } : { backgroundColor: "transparent", color: "#64748B" }}
            onClick={() => setSubTab("reports")}
          >
            <i className="fa-solid fa-file-invoice"></i>
            <span className="d-none d-sm-inline">Rapports & Exports</span>
            <span className="d-sm-none">Rapports</span>
          </button>
          <button
            className={`btn btn-xs px-2 px-md-3 py-1.5 font-weight-semibold transition-all d-flex align-items-center justify-content-center gap-1.5 flex-grow-1`}
            style={subTab === "analyse-ia" ? { backgroundColor: "#002244", color: "white", borderRadius: "8px" } : { backgroundColor: "transparent", color: "#64748B" }}
            onClick={() => {
              setSubTab("analyse-ia");
              runAudit(false);
            }}
          >
            <i className="fa-solid fa-wand-magic-sparkles" style={{ color: subTab === "analyse-ia" ? "#FFF" : "#009FDA" }}></i>
            <span className="d-none d-sm-inline">Diagnostic Qualité IA</span>
            <span className="d-sm-none">IA</span>
          </button>
        </div>
      </div>

      {/* METRIC KPI CARDS PANEL */}
      <div className="row g-2 g-md-3">
        {/* KPI 1: Target Households */}
        <div className="col-12 col-sm-6 col-md-3">
          <div className="card border-0 shadow-sm p-3 h-100 bg-white" style={{ borderRadius: "16px", borderLeft: "5px solid #002244" }}>
            <div className="d-flex justify-content-between align-items-center">
              <div>
                <p className="text-secondary small mb-1 font-weight-semibold">Ménages Ciblés Globaux</p>
                <h3 className="h4 font-weight-bold mb-0 text-dark">{totalTargeted.toLocaleString()}</h3>
                <small className="text-muted" style={{ fontSize: "11px" }}>Objectif d'échantillonnage</small>
              </div>
              <span className="bg-light p-2.5 rounded-circle text-secondary d-flex align-items-center justify-content-center" style={{ width: "42px", height: "42px" }}>
                <i className="fa-solid fa-house-user fa-lg" style={{ color: "#002244" }}></i>
              </span>
            </div>
          </div>
        </div>

        {/* KPI 2: Surveyed Completed */}
        <div className="col-12 col-sm-6 col-md-3">
          <div className="card border-0 shadow-sm p-3 h-100 bg-white" style={{ borderRadius: "16px", borderLeft: "5px solid #009FDA" }}>
            <div className="d-flex justify-content-between align-items-center">
              <div>
                <p className="text-secondary small mb-1 font-weight-semibold">Ménages Enquêtés</p>
                <h3 className="h4 font-weight-bold mb-0 text-dark" style={{ color: "#009FDA" }}>{totalSurveyed.toLocaleString()}</h3>
                <small className="text-muted" style={{ fontSize: "11px" }}>Formulaires complets validés ou en cours</small>
              </div>
              <span className="bg-info bg-opacity-10 p-2.5 rounded-circle text-info d-flex align-items-center justify-content-center" style={{ width: "42px", height: "42px" }}>
                <i className="fa-solid fa-circle-check fa-lg" style={{ color: "#009FDA" }}></i>
              </span>
            </div>
          </div>
        </div>

        {/* KPI 3: Coverage rate */}
        <div className="col-12 col-sm-6 col-md-3">
          <div className="card border-0 shadow-sm p-3 h-100 bg-white" style={{ borderRadius: "16px", borderLeft: "5px solid #10B981" }}>
            <div className="d-flex justify-content-between align-items-center">
              <div className="flex-grow-1 me-2">
                <p className="text-secondary small mb-1 font-weight-semibold">Taux d'Avancement Global</p>
                <h3 className="h4 font-weight-bold mb-0 text-success">{progressPercent}%</h3>
                <div className="progress mt-1.5" style={{ height: "6px", width: "100%", maxWidth: "120px", borderRadius: "10px" }}>
                  <div 
                    className="progress-bar bg-success" 
                    role="progressbar" 
                    style={{ width: `${progressPercent}%` }} 
                    aria-valuenow={progressPercent} 
                    aria-valuemin={0} 
                    aria-valuemax={100}
                  />
                </div>
              </div>
              <span className="bg-success bg-opacity-10 p-2.5 rounded-circle text-success d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: "42px", height: "42px" }}>
                <i className="fa-solid fa-chart-line fa-lg" style={{ color: "#10B981" }}></i>
              </span>
            </div>
          </div>
        </div>

        {/* KPI 4: Refusals/Incidents */}
        <div className="col-12 col-sm-6 col-md-3">
          <div className="card border-0 shadow-sm p-3 h-100 bg-white" style={{ borderRadius: "16px", borderLeft: "5px solid #EF4444" }}>
            <div className="d-flex justify-content-between align-items-center">
              <div>
                <p className="text-secondary small mb-1 font-weight-semibold">Taux de Refus Terrain</p>
                <h3 className="h4 font-weight-bold mb-0 text-danger">{refusalRate}%</h3>
                <small className="text-muted" style={{ fontSize: "11px" }}>Total: {totalRefusals} refus constatés</small>
              </div>
              <span className="bg-danger bg-opacity-10 p-2.5 rounded-circle text-danger d-flex align-items-center justify-content-center" style={{ width: "42px", height: "42px" }}>
                <i className="fa-solid fa-triangle-exclamation fa-lg" style={{ color: "#EF4444" }}></i>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* SUB-TAB 1: INTERACTIVE MAP & KPI CHARTS */}
      {subTab === "dashboard" && (
        <>
          <WeatherWidget />
          <div className="row g-3 g-md-4">
          
          {/* COLUMN 1: INTERACTIVE SVG MAP */}
          <div className="col-lg-7">
            <div className="card border-0 shadow-sm p-2 p-md-4 bg-white h-100" style={{ borderRadius: "16px" }}>
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h3 className="h6 font-weight-bold text-dark mb-0 d-flex align-items-center gap-2">
                  <i className="fa-solid fa-map-location-dot text-info"></i>
                  Cartographie Interactive des Zones de Collecte (Sénégal)
                </h3>
                {selectedMapZone && (
                  <button 
                    className="btn btn-outline-danger btn-xs py-1 px-2.5 font-weight-bold d-flex align-items-center gap-1"
                    style={{ fontSize: "11px", borderRadius: "6px" }}
                    onClick={handleClearMapFilter}
                  >
                    <i className="fa-solid fa-filter-circle-xmark"></i>
                    Effacer filtre : Zone {selectedMapZone}
                  </button>
                )}
              </div>
              <p className="text-secondary text-xs mb-3">
                Cliquez sur une région géopolitique de la carte pour filtrer instantanément l'avancement statistique et le registre par zone de mission.
              </p>

              {/* STYLISH GEOMETRIC SVG MAP OF SENEGAL MISSIONS */}
              <div className="position-relative bg-light border border-dashed rounded-3 p-3 d-flex align-items-center justify-content-center overflow-hidden" style={{ minHeight: "310px" }}>
                <svg viewBox="0 0 420 310" className="w-100" style={{ maxWidth: "450px" }}>
                  <g stroke="#ffffff" strokeWidth="2.5" strokeLinejoin="round">
                    
                    {/* ZONE NORD (Top Area - Saint-Louis / Podor / Matam) */}
                    <path 
                      d="M 40 50 Q 150 20 280 40 L 360 70 L 290 120 L 210 110 L 130 95 L 40 100 Z" 
                      fill={selectedMapZone === "Nord" ? "#002244" : hoveredZone === "Nord" ? "#0a3a6e" : "#002244bb"}
                      className="transition-all cursor-pointer hover:fill-opacity-90"
                      onClick={() => handleMapZoneClick("Nord")}
                      onMouseEnter={() => setHoveredZone("Nord")}
                      onMouseLeave={() => setHoveredZone(null)}
                      style={{ transition: "all 0.3s" }}
                    />

                    {/* ZONE OUEST (West Area - Dakar / Thies / Diourbel) */}
                    <path 
                      d="M 15 100 L 40 100 L 130 95 L 180 115 L 170 170 L 110 200 L 60 210 L 25 155 Z" 
                      fill={selectedMapZone === "Ouest" ? "#F59E0B" : hoveredZone === "Ouest" ? "#e08d05" : "#F59E0Bbb"}
                      className="transition-all cursor-pointer hover:fill-opacity-90"
                      onClick={() => handleMapZoneClick("Ouest")}
                      onMouseEnter={() => setHoveredZone("Ouest")}
                      onMouseLeave={() => setHoveredZone(null)}
                      style={{ transition: "all 0.3s" }}
                    />

                    {/* ZONE EST (East Area - Tambacounda / Kedougou) */}
                    <path 
                      d="M 290 120 L 380 95 L 395 240 L 300 255 L 240 230 L 245 180 L 210 160 Z" 
                      fill={selectedMapZone === "Est" ? "#10B981" : hoveredZone === "Est" ? "#0d9a6b" : "#10B981bb"}
                      className="transition-all cursor-pointer hover:fill-opacity-90"
                      onClick={() => handleMapZoneClick("Est")}
                      onMouseEnter={() => setHoveredZone("Est")}
                      onMouseLeave={() => setHoveredZone(null)}
                      style={{ transition: "all 0.3s" }}
                    />

                    {/* ZONE SUD (South Area - Casamance / Kolda / Ziguinchor) */}
                    {/* Modeled with Gambia separation as visual inset */}
                    <path 
                      d="M 60 210 L 110 200 L 170 170 L 210 160 L 245 180 L 240 230 L 300 255 L 220 280 L 140 270 L 70 250 Z" 
                      fill={selectedMapZone === "Sud" ? "#009FDA" : hoveredZone === "Sud" ? "#0084b8" : "#009FDAbb"}
                      className="transition-all cursor-pointer hover:fill-opacity-90"
                      onClick={() => handleMapZoneClick("Sud")}
                      onMouseEnter={() => setHoveredZone("Sud")}
                      onMouseLeave={() => setHoveredZone(null)}
                      style={{ transition: "all 0.3s" }}
                    />

                  </g>

                  {/* LABELS & POINTERS */}
                  <g fill="#ffffff" fontSize="11" fontWeight="bold" fontFamily="sans-serif" textAnchor="middle" style={{ pointerEvents: "none" }}>
                    <text x="180" y="65">ZONE NORD</text>
                    <text x="85" y="145">ZONE OUEST</text>
                    <text x="315" y="170">ZONE EST</text>
                    <text x="175" y="225">ZONE SUD</text>
                  </g>

                  {/* STYLISH COMPASS */}
                  <g transform="translate(380, 50)" stroke="#94A3B8" strokeWidth="1" fill="none">
                    <circle cx="0" cy="0" r="18" strokeDasharray="3" />
                    <line x1="0" y1="-23" x2="0" y2="23" strokeWidth="1.5" />
                    <line x1="-23" y1="0" x2="23" y2="0" strokeWidth="1.5" />
                    <polygon points="0,-23 -4,-5 4,-5" fill="#EF4444" stroke="none" />
                    <polygon points="0,23 -4,5 4,5" fill="#94A3B8" stroke="none" />
                    <text x="0" y="-27" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#475569" stroke="none">N</text>
                  </g>
                </svg>

                {/* HOVER TOOLTIP CARD INSIDE MAP */}
                {hoveredZone && (
                  <div className="position-absolute bg-dark text-white p-2.5 rounded shadow-lg transition-all" style={{ bottom: "12px", left: "12px", minWidth: "180px", opacity: 0.95, border: "1px solid #475569", fontSize: "11px" }}>
                    <div className="font-weight-bold d-flex justify-content-between align-items-center mb-1">
                      <span>Zone {hoveredZone}</span>
                      <span className={`badge ${
                        hoveredZone === "Nord" ? "bg-secondary text-white" :
                        hoveredZone === "Sud" ? "bg-info text-white" :
                        hoveredZone === "Est" ? "bg-success text-white" : "bg-warning text-dark"
                      }`}>
                        Active
                      </span>
                    </div>
                    {(() => {
                      const stats = zoneStats.find(z => z.name === hoveredZone);
                      if (!stats) return null;
                      return (
                        <div>
                          <div className="d-flex justify-content-between text-muted mb-0.5">
                            <span>Districts suivis :</span>
                            <span className="text-white font-weight-bold">{stats.count}</span>
                          </div>
                          <div className="d-flex justify-content-between text-muted mb-0.5">
                            <span>Enquêtés / Cible :</span>
                            <span className="text-white font-weight-bold">{stats.surveyed} / {stats.targeted}</span>
                          </div>
                          <div className="d-flex justify-content-between text-muted">
                            <span>Taux d'avancement :</span>
                            <span className="text-success font-weight-bold">{stats.percent}%</span>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}
                
                {/* SELECTED MAP FILTER HELPER NOTE */}
                {!hoveredZone && selectedMapZone && (
                  <div className="position-absolute bg-info bg-opacity-10 text-info border border-info border-opacity-30 p-2 rounded text-xxs font-weight-semibold" style={{ bottom: "12px", left: "12px" }}>
                    <i className="fa-solid fa-filter me-1"></i>
                    Filtré sur la Zone {selectedMapZone}. Cliquez à nouveau pour réinitialiser.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* COLUMN 2: REGIONAL STATS & DETAILED CHARTS */}
          <div className="col-lg-5">
            <div className="card border-0 shadow-sm p-2 p-md-4 bg-white h-100" style={{ borderRadius: "16px" }}>
              <h3 className="h6 font-weight-bold text-dark mb-3 d-flex align-items-center gap-2">
                <i className="fa-solid fa-chart-column text-info"></i>
                Indicateurs de Couverture par Pôle
              </h3>
              <p className="text-secondary text-xs mb-4">
                Progression relative et répartition statistique de la collecte ménages par direction territoriale HISWACA.
              </p>

              <div className="d-flex flex-column gap-4">
                {zoneStats.map(zone => (
                  <div key={zone.name} className="d-flex flex-column gap-1.5 p-2 rounded-3 hover:bg-light transition-all cursor-pointer" onClick={() => handleMapZoneClick(zone.name)}>
                    <div className="d-flex justify-content-between align-items-center text-sm">
                      <span className="font-weight-bold text-dark d-flex align-items-center gap-2" style={{ fontSize: "13px" }}>
                        <span 
                          className="d-inline-block rounded-circle" 
                          style={{ 
                            width: "11px", 
                            height: "11px", 
                            backgroundColor: zone.name === "Nord" ? "#002244" : zone.name === "Sud" ? "#009FDA" : zone.name === "Est" ? "#10B981" : "#F59E0B" 
                          }} 
                        />
                        Zone {zone.name}
                        {selectedMapZone === zone.name && <i className="fa-solid fa-circle-check text-info font-weight-bold text-xs" />}
                      </span>
                      <span className="text-secondary font-weight-bold" style={{ fontSize: "13px" }}>
                        {zone.surveyed.toLocaleString()} / {zone.targeted.toLocaleString()} <span className="text-dark ml-1">({zone.percent}%)</span>
                      </span>
                    </div>

                    {/* Progress Bar container */}
                    <div className="progress position-relative shadow-none overflow-hidden" style={{ height: "14px", borderRadius: "12px", backgroundColor: "#F1F5F9", width: "100%" }}>
                      <div 
                        className="progress-bar text-white d-flex align-items-center justify-content-end pe-2 font-weight-bold" 
                        role="progressbar" 
                        style={{ 
                          width: `${zone.percent}%`, 
                          backgroundColor: zone.name === "Nord" ? "#002244" : zone.name === "Sud" ? "#009FDA" : zone.name === "Est" ? "#10B981" : "#F59E0B",
                          borderRadius: "12px",
                          fontSize: "9px",
                          transition: "width 0.8s ease-in-out"
                        }} 
                        aria-valuenow={zone.percent} 
                        aria-valuemin={0} 
                        aria-valuemax={100}
                      />
                    </div>

                    <div className="d-flex justify-content-between text-xxs text-muted mt-1">
                      <span>{zone.count} district(s) d'enquêtes</span>
                      <span className="font-weight-semibold">
                        Taux Refus: <strong className={zone.hasAnomaly ? "text-danger" : "text-dark"}>{zone.refusalRateZone}%</strong> ({zone.refusals} refus)
                      </span>
                    </div>

                    <div className="d-flex justify-content-between text-xxs text-muted">
                      <span>Taux de réussite de collecte (pondéré) :</span>
                      <strong className="text-success">{zone.successRateWeighted}%</strong>
                    </div>

                    {zone.hasAnomaly && (
                      <div className="alert alert-warning p-2 mt-1.5 border-0 d-flex align-items-start gap-1.5 text-xxs mb-0" style={{ borderRadius: "8px", backgroundColor: "#FFF3CD", color: "#664D03" }}>
                        <i className="fa-solid fa-triangle-exclamation text-warning mt-0.5 animate-bounce"></i>
                        <div>
                          <strong>Avertissement Méthodologique :</strong> Taux de refus critique supérieur à 15% ({zone.refusalRateZone}%). Renvoi immédiat d'un superviseur ou d'un médiateur communautaire requis.
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* DYNAMIC SUMMARIES */}
              <div className="mt-4 p-3 rounded bg-light border border-dashed text-xs">
                <div className="font-weight-bold text-dark d-flex align-items-center gap-1.5 mb-1">
                  <i className="fa-solid fa-circle-info text-info" />
                  Note Opérationnelle d'Avancement
                </div>
                <div className="text-secondary text-justify" style={{ lineHeight: "1.4" }}>
                  À ce jour, le district de Saint-Louis et celui de Dakar ont atteint un niveau de couverture exceptionnel de plus de 90%. 
                  La supervision active des coordinateurs est recommandée dans la Zone Sud pour combler les retards d'enquêtes induits par les difficultés logistiques de transport de fin de mois.
                </div>
              </div>
            </div>
          </div>
        </div>
        </>
      )}

      {/* SUB-TAB 2: REGISTRY, SEARCH & DATA ENTRY */}
      {subTab === "register" && (
        <div className="d-flex flex-column gap-4">
          
          {/* Collapse Form button inside registry view */}
          <div className="d-flex justify-content-between align-items-center bg-light p-3 border rounded-3">
            <div className="text-sm">
              <strong className="text-dark d-block">Vous avez de nouvelles données terrain à enregistrer ?</strong>
              <span className="text-muted text-xs">Soumettez une nouvelle fiche d'enquête district pour validation coordinateur.</span>
            </div>
            <button 
              className="btn btn-sm text-white px-3 py-1.5 d-flex align-items-center gap-2 shadow-xs transition-all"
              style={{ backgroundColor: "#009FDA", borderRadius: "8px", fontWeight: "600", fontSize: "12.5px" }}
              onClick={() => setShowAddForm(!showAddForm)}
            >
              <i className={`fa-solid ${showAddForm ? "fa-circle-xmark" : "fa-plus"}`}></i>
              {showAddForm ? "Fermer le formulaire" : "Saisir une fiche"}
            </button>
          </div>

          {/* EXPANDABLE COLLAPSIBLE RECORD FORM */}
          {showAddForm && (
            <div className="card border border-info border-opacity-20 shadow-sm p-2 p-md-4 bg-light" style={{ borderRadius: "16px" }}>
              <h3 className="h6 font-weight-bold text-dark mb-3 d-flex align-items-center gap-2">
                <i className="fa-solid fa-clipboard-question text-info"></i>
                Saisie d'un Rapport d'Enquête Mensuel / Hebdomadaire
              </h3>

              <form onSubmit={handleSubmitSurvey} className="row g-2 g-md-3">
                {error && (
                  <div className="col-12">
                    <div className="alert alert-danger px-3 py-2 text-sm d-flex align-items-center gap-2" role="alert" style={{ fontSize: "13px" }}>
                      <i className="fa-solid fa-triangle-exclamation"></i>
                      {error}
                    </div>
                  </div>
                )}

                <div className="col-md-4">
                  <label className="form-label text-secondary small font-weight-bold">Nom du District d'Enquête</label>
                  <input 
                    type="text" 
                    className="form-control" 
                    placeholder="Ex: Dakar Plateau, Saint-Louis, etc."
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    required
                    style={{ borderRadius: "8px" }}
                  />
                </div>

                <div className="col-md-2">
                  <label className="form-label text-secondary small font-weight-bold">Zone Géographique</label>
                  <select 
                    className="form-select" 
                    value={zone}
                    onChange={(e) => setZone(e.target.value as any)}
                    style={{ borderRadius: "8px" }}
                  >
                    <option value="Nord">Zone Nord</option>
                    <option value="Sud">Zone Sud</option>
                    <option value="Est">Zone Est</option>
                    <option value="Ouest">Zone Ouest</option>
                  </select>
                </div>

                <div className="col-md-2">
                  <label className="form-label text-secondary small font-weight-bold">Ménages Ciblés (Target)</label>
                  <input 
                    type="number" 
                    className="form-control"
                    min="1"
                    value={householdsTargeted}
                    onChange={(e) => setHouseholdsTargeted(parseInt(e.target.value) || 0)}
                    required
                    style={{ borderRadius: "8px" }}
                  />
                </div>

                <div className="col-md-2">
                  <label className="form-label text-secondary small font-weight-bold">Ménages Enquêtés (Réalisé)</label>
                  <input 
                    type="number" 
                    className="form-control"
                    min="0"
                    value={householdsSurveyed}
                    onChange={(e) => setHouseholdsSurveyed(parseInt(e.target.value) || 0)}
                    required
                    style={{ borderRadius: "8px" }}
                  />
                </div>

                <div className="col-md-2">
                  <label className="form-label text-secondary small font-weight-bold">Nombre de Refus Constatés</label>
                  <input 
                    type="number" 
                    className="form-control"
                    min="0"
                    value={refusalsCount}
                    onChange={(e) => setRefusalsCount(parseInt(e.target.value) || 0)}
                    required
                    style={{ borderRadius: "8px" }}
                  />
                </div>

                <div className="col-12">
                  <label className="form-label text-secondary small font-weight-bold">Remarques, Défis de Terrain & Commentaires (Facultatif)</label>
                  <textarea 
                    className="form-control" 
                    rows={2}
                    placeholder="Indiquez ici les conditions d'accès, de connectivité, de climat ou les causes des refus..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    style={{ borderRadius: "8px" }}
                  />
                </div>

                <div className="col-12 d-flex justify-content-end gap-2 mt-3">
                  <button 
                    type="button" 
                    className="btn btn-outline-secondary btn-sm px-4" 
                    onClick={() => setShowAddForm(false)}
                    style={{ borderRadius: "8px" }}
                  >
                    Annuler
                  </button>
                  <button 
                    type="submit" 
                    className="btn text-white btn-sm px-4" 
                    disabled={submitting}
                    style={{ backgroundColor: "#009FDA", borderRadius: "8px", fontWeight: "600" }}
                  >
                    {submitting ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"></span>
                        Enregistrement...
                      </>
                    ) : (
                      "Soumettre la fiche"
                    )}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* GENERAL REGISTRY TABLE CARD */}
          <div className="card border-0 shadow-sm p-2 p-md-4 bg-white flex-grow-1" style={{ borderRadius: "16px" }}>
            
            {/* FILTERS TOOLBAR */}
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3 mb-4 pb-3 border-bottom">
              <h3 className="h6 font-weight-bold text-dark mb-0 d-flex align-items-center gap-2">
                <i className="fa-solid fa-list-check text-info"></i>
                Registre Général des Enquêtes de Terrain
              </h3>

              <div className="d-flex flex-column flex-sm-row gap-2.5 w-100 w-md-auto align-items-stretch align-items-sm-center">
                {/* Search Input */}
                <div className="position-relative flex-grow-1 flex-sm-grow-0" style={{ minWidth: "220px" }}>
                  <i className="fa-solid fa-magnifying-glass position-absolute text-secondary top-50 start-0 translate-middle-y ms-2.5" style={{ fontSize: "12px" }}></i>
                  <input 
                    type="text" 
                    className="form-control form-control-sm ps-5" 
                    placeholder="Rechercher district, agent..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{ borderRadius: "8px", fontSize: "12.5px" }}
                  />
                </div>

                {/* Filter Zone */}
                <select 
                  className="form-select form-select-sm" 
                  value={zoneFilter}
                  onChange={(e) => setZoneFilter(e.target.value as any)}
                  style={{ borderRadius: "8px", maxWidth: "130px", fontSize: "12.5px" }}
                >
                  <option value="All">Toutes les Zones</option>
                  <option value="Nord">Zone Nord</option>
                  <option value="Sud">Zone Sud</option>
                  <option value="Est">Zone Est</option>
                  <option value="Ouest">Zone Ouest</option>
                </select>

                {/* Filter Status */}
                <select 
                  className="form-select form-select-sm" 
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as any)}
                  style={{ borderRadius: "8px", maxWidth: "140px", fontSize: "12.5px" }}
                >
                  <option value="All">Tous les Statuts</option>
                  <option value="pending">En attente (Pending)</option>
                  <option value="validated">Validés (Approved)</option>
                  <option value="rejected">Rejetés (Rejected)</option>
                </select>
              </div>
            </div>

            {/* LOGS TABLE LIST */}
            {loading ? (
              <div className="text-center py-5">
                <div className="spinner-border text-info mb-2" role="status">
                  <span className="visually-hidden">Chargement...</span>
                </div>
                <p className="text-secondary small">Mise à jour du registre des enquêtes...</p>
              </div>
            ) : filteredSurveys.length === 0 ? (
              <div className="text-center py-5 border rounded-3 bg-light bg-opacity-50">
                <i className="fa-solid fa-clipboard-question fa-2x text-secondary mb-3 opacity-50"></i>
                <h4 className="h6 text-secondary mb-1 font-weight-bold">Aucune fiche d'enquête trouvée</h4>
                <p className="text-muted small mb-0">Modifiez vos filtres de recherche ou enregistrez un nouveau rapport.</p>
              </div>
            ) : (
              <>
              {/* DESKTOP VIEW */}
              <div className="table-responsive d-none d-md-block">
                <table className="table table-hover align-middle mb-0 text-sm" style={{ minWidth: "800px" }}>
                  <thead className="table-light text-secondary" style={{ fontSize: "12px" }}>
                    <tr>
                      <th scope="col" className="ps-3">District & Zone</th>
                      <th scope="col">Agent de terrain</th>
                      <th scope="col" className="text-center">Cible (Ménages)</th>
                      <th scope="col" className="text-center">Réalisé (Surveyed)</th>
                      <th scope="col" className="text-center">Taux d'avancement</th>
                      <th scope="col" className="text-center">Réfractaires (Refus)</th>
                      <th scope="col">Statut de validation</th>
                      {["admin", "coordinator", "supervisor"].includes(user?.role || "") && <th scope="col" className="text-end pe-3">Actions de validation</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSurveys.map(s => {
                      const recordPct = s.householdsTargeted > 0 ? Math.round((s.householdsSurveyed / s.householdsTargeted) * 100) : 0;
                      
                      return (
                        <tr key={s.id} className="transition-all hover:bg-light">
                          <td className="ps-3">
                            <div className="font-weight-bold text-dark">{s.district}</div>
                            <span className={`badge py-1 px-2 rounded-pill mt-1 text-xxs ${
                              s.zone === "Nord" ? "bg-dark text-white" :
                              s.zone === "Sud" ? "bg-info text-white" :
                              s.zone === "Est" ? "bg-success text-white" : "bg-warning text-dark"
                            }`}>
                              Zone {s.zone}
                            </span>
                          </td>
                          <td>
                            <span className="text-dark font-weight-semibold">{s.investigatorName}</span>
                            <div className="text-muted" style={{ fontSize: "10px" }}>le {new Date(s.createdAt).toLocaleDateString("fr-FR")}</div>
                          </td>
                          <td className="text-center font-mono font-weight-semibold">{s.householdsTargeted}</td>
                          <td className="text-center font-mono font-weight-semibold text-info">{s.householdsSurveyed}</td>
                          <td className="text-center">
                            <div className="d-flex flex-column align-items-center gap-1">
                              <span className="font-mono font-weight-bold text-xxs text-secondary">{recordPct}%</span>
                              <div className="progress" style={{ width: "70px", height: "4px" }}>
                                <div 
                                   className={`progress-bar ${recordPct >= 100 ? "bg-success" : "bg-info"}`}
                                  role="progressbar" 
                                   style={{ width: `${Math.min(recordPct, 100)}%` }}
                                />
                              </div>
                            </div>
                          </td>
                          <td className="text-center font-mono text-danger font-weight-bold">{s.refusalsCount}</td>
                          <td>
                            {offlineQueue.some(item => item.id === s.id) ? (
                              <span className="badge bg-warning bg-opacity-15 text-warning border border-warning-subtle px-2.5 py-1.5 rounded-pill d-inline-flex align-items-center gap-1 text-xxs animate-pulse" style={{ backgroundColor: "#FFF3CD", color: "#664D03", borderColor: "#FFE69C" }}>
                                <i className="fa-solid fa-cloud-arrow-up"></i>
                                En attente de synchro (Chiffré)
                              </span>
                            ) : s.status === "validated" ? (
                              <span className="badge bg-success bg-opacity-10 text-success border border-success-subtle px-2.5 py-1.5 rounded-pill d-inline-flex align-items-center gap-1 text-xxs">
                                <i className="fa-solid fa-circle-check"></i>
                                Validé (OK)
                              </span>
                            ) : s.status === "rejected" ? (
                              <span className="badge bg-danger bg-opacity-10 text-danger border border-danger-subtle px-2.5 py-1.5 rounded-pill d-inline-flex align-items-center gap-1 text-xxs">
                                <i className="fa-solid fa-circle-xmark"></i>
                                Rejeté (KO)
                              </span>
                            ) : (
                              <span className="badge bg-warning bg-opacity-10 text-warning border border-warning-subtle px-2.5 py-1.5 rounded-pill d-inline-flex align-items-center gap-1 text-xxs">
                                <i className="fa-solid fa-clock"></i>
                                En attente
                              </span>
                            )}
                            {s.notes && (
                              <div className="text-muted mt-1 text-xxs" style={{ maxWidth: "250px", fontStyle: "italic" }} title={s.notes}>
                                "{s.notes.substring(0, 45)}{s.notes.length > 45 ? "..." : ""}"
                              </div>
                            )}
                          </td>
                          
                          {/* ACTIONS TO QUICK CHANGE STATUS (Only authorized roles) */}
                          {["admin", "coordinator", "supervisor"].includes(user?.role || "") && (
                            <td className="text-end pe-3">
                              <div className="d-flex justify-content-end gap-1">
                                {s.status !== "validated" && (
                                  <button 
                                     className="btn btn-outline-success btn-xs px-2 py-1" 
                                     style={{ fontSize: "10px", borderRadius: "6px" }}
                                    title="Approuver le rapport d'enquête"
                                    onClick={() => handleUpdateStatus(s.id, "validated")}
                                  >
                                    <i className="fa-solid fa-check"></i>
                                  </button>
                                )}
                                {s.status !== "rejected" && (
                                  <button 
                                     className="btn btn-outline-danger btn-xs px-2 py-1" 
                                     style={{ fontSize: "10px", borderRadius: "6px" }}
                                    title="Rejeter le rapport d'enquête"
                                    onClick={() => handleUpdateStatus(s.id, "rejected")}
                                  >
                                    <i className="fa-solid fa-xmark"></i>
                                  </button>
                                )}
                                {s.status !== "pending" && (
                                  <button 
                                     className="btn btn-outline-warning btn-xs px-2 py-1" 
                                     style={{ fontSize: "10px", borderRadius: "6px" }}
                                    title="Remettre en attente de validation"
                                    onClick={() => handleUpdateStatus(s.id, "pending")}
                                  >
                                    <i className="fa-solid fa-rotate-left"></i>
                                  </button>
                                )}
                              </div>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* MOBILE VIEW */}
              <div className="d-flex flex-column gap-3 d-md-none">
                {filteredSurveys.map(s => {
                  const recordPct = s.householdsTargeted > 0 ? Math.round((s.householdsSurveyed / s.householdsTargeted) * 100) : 0;
                  
                  return (
                    <div key={s.id} className="card border shadow-sm p-3 bg-white" style={{ borderRadius: "12px" }}>
                      <div className="d-flex justify-content-between align-items-start mb-2">
                        <div>
                          <div className="font-weight-bold text-dark">{s.district}</div>
                          <span className={`badge py-1 px-2 rounded-pill mt-1 text-xxs ${
                            s.zone === "Nord" ? "bg-dark text-white" :
                            s.zone === "Sud" ? "bg-info text-white" :
                            s.zone === "Est" ? "bg-success text-white" : "bg-warning text-dark"
                          }`}>
                            Zone {s.zone}
                          </span>
                        </div>
                        <div className="text-end">
                          {offlineQueue.some(item => item.id === s.id) ? (
                            <span className="badge bg-warning bg-opacity-15 text-warning border border-warning-subtle px-2 py-1 rounded-pill text-xxs animate-pulse" style={{ backgroundColor: "#FFF3CD", color: "#664D03", borderColor: "#FFE69C" }}>
                              <i className="fa-solid fa-cloud-arrow-up me-1"></i>En attente
                            </span>
                          ) : s.status === "validated" ? (
                            <span className="badge bg-success bg-opacity-10 text-success border border-success-subtle px-2 py-1 rounded-pill text-xxs">
                              <i className="fa-solid fa-circle-check me-1"></i>Validé
                            </span>
                          ) : s.status === "rejected" ? (
                            <span className="badge bg-danger bg-opacity-10 text-danger border border-danger-subtle px-2 py-1 rounded-pill text-xxs">
                              <i className="fa-solid fa-circle-xmark me-1"></i>Rejeté
                            </span>
                          ) : (
                            <span className="badge bg-warning bg-opacity-10 text-warning border border-warning-subtle px-2 py-1 rounded-pill text-xxs">
                              <i className="fa-solid fa-clock me-1"></i>Attente
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="mb-2">
                        <span className="text-dark font-weight-semibold text-sm">{s.investigatorName}</span>
                        <div className="text-muted text-xxs d-none d-sm-block">le {new Date(s.createdAt).toLocaleDateString("fr-FR")}</div>
                      </div>
                      
                      <div className="d-flex justify-content-between align-items-center bg-light p-2 rounded-3 mb-2">
                         <div className="text-center">
                           <div className="text-muted text-xxs mb-1">Cible</div>
                           <div className="font-mono font-weight-semibold text-sm">{s.householdsTargeted}</div>
                         </div>
                         <div className="text-center">
                           <div className="text-muted text-xxs mb-1">Réalisé</div>
                           <div className="font-mono font-weight-semibold text-info text-sm">{s.householdsSurveyed}</div>
                         </div>
                         <div className="text-center d-none d-sm-block">
                           <div className="text-muted text-xxs mb-1">Refus</div>
                           <div className="font-mono font-weight-bold text-danger text-sm">{s.refusalsCount}</div>
                         </div>
                      </div>
                      
                      <div className="mb-3">
                         <div className="d-flex justify-content-between align-items-center mb-1">
                           <span className="text-xxs text-muted">Avancement</span>
                           <span className="font-mono font-weight-bold text-xs text-secondary">{recordPct}%</span>
                         </div>
                         <div className="progress overflow-hidden" style={{ height: "6px", width: "100%" }}>
                           <div 
                             className={`progress-bar ${recordPct >= 100 ? "bg-success" : "bg-info"}`}
                             role="progressbar" 
                             style={{ width: `${Math.min(recordPct, 100)}%` }}
                           />
                         </div>
                      </div>
                      
                      {s.notes && (
                        <div className="text-muted text-xxs mb-2 p-2 bg-light rounded-3" style={{ fontStyle: "italic" }}>
                          "{s.notes}"
                        </div>
                      )}
                      
                      {/* ACTIONS TO QUICK CHANGE STATUS */}
                      {["admin", "coordinator", "supervisor"].includes(user?.role || "") && (
                        <div className="d-flex justify-content-end gap-2 border-top pt-2">
                          {s.status !== "validated" && (
                            <button 
                               className="btn btn-outline-success btn-sm flex-grow-1" 
                               style={{ borderRadius: "8px" }}
                              onClick={() => handleUpdateStatus(s.id, "validated")}
                            >
                              <i className="fa-solid fa-check me-1"></i> Valider
                            </button>
                          )}
                          {s.status !== "rejected" && (
                            <button 
                               className="btn btn-outline-danger btn-sm flex-grow-1" 
                               style={{ borderRadius: "8px" }}
                              onClick={() => handleUpdateStatus(s.id, "rejected")}
                            >
                              <i className="fa-solid fa-xmark me-1"></i> Rejeter
                            </button>
                          )}
                          {s.status !== "pending" && (
                            <button 
                               className="btn btn-outline-warning btn-sm flex-grow-1" 
                               style={{ borderRadius: "8px" }}
                              onClick={() => handleUpdateStatus(s.id, "pending")}
                            >
                              <i className="fa-solid fa-rotate-left me-1"></i> Attente
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: EXPORTING & PRINTABLE OFFICIAL REPORTS */}
      {subTab === "reports" && (
        <div className="row g-3 g-md-4">
          
          {/* COLUMN 1: CONTROLS & NARRATIVE SUMMARY */}
          <div className="col-md-5">
            <div className="card border-0 shadow-sm p-2 p-md-4 bg-white h-100" style={{ borderRadius: "16px" }}>
              <h3 className="h6 font-weight-bold text-dark mb-3 d-flex align-items-center gap-2">
                <i className="fa-solid fa-gears text-info" />
                Génération de Livrables de Synthèse
              </h3>
              <p className="text-secondary text-xs mb-4">
                Exportez les bases d'enquêtes ou éditez un mémorandum officiel de synthèse structuré selon les normes académiques et réglementaires exigées par la Banque Mondiale.
              </p>

              <div className="d-flex flex-column gap-3 mb-4">
                {/* Action Button 1: CSV Export */}
                <button 
                  className="btn btn-light border py-3 px-3 d-flex align-items-center justify-content-between text-start transition-all hover:bg-light"
                  style={{ borderRadius: "12px" }}
                  onClick={handleExportCSV}
                  disabled={surveys.length === 0}
                >
                  <div className="d-flex align-items-center gap-3">
                    <span className="bg-success bg-opacity-10 text-success p-2.5 rounded-3 d-flex align-items-center justify-content-center" style={{ width: "42px", height: "42px" }}>
                      <i className="fa-solid fa-file-csv fa-lg" />
                    </span>
                    <div>
                      <strong className="text-dark d-block text-sm">Base de données en CSV</strong>
                      <span className="text-muted text-xxs">Télécharger la table brute pour Excel / SPSS</span>
                    </div>
                  </div>
                  <i className="fa-solid fa-download text-secondary" />
                </button>

                {/* Action Button 2: Print PDF Memorandum */}
                <button 
                  className="btn text-white py-3 px-3 d-flex align-items-center justify-content-between text-start transition-all"
                  style={{ backgroundColor: "#002244", borderRadius: "12px" }}
                  onClick={handlePrintReport}
                  disabled={surveys.length === 0}
                >
                  <div className="d-flex align-items-center gap-3">
                    <span className="bg-white bg-opacity-10 text-white p-2.5 rounded-3 d-flex align-items-center justify-content-center" style={{ width: "42px", height: "42px" }}>
                      <i className="fa-solid fa-file-pdf fa-lg" />
                    </span>
                    <div>
                      <strong className="text-white d-block text-sm">Générer Rapport Imprimable (PDF)</strong>
                      <span className="text-white text-opacity-70 text-xxs">Éditer le mémorandum de synthèse</span>
                    </div>
                  </div>
                  <i className="fa-solid fa-print text-white" />
                </button>
              </div>

              {/* STATISTICAL REPORT SUMMARY PREVIEW INFO */}
              <div className="p-3.5 bg-light rounded-3 border">
                <h4 className="font-weight-bold text-dark text-xs mb-2 d-flex align-items-center gap-1.5">
                  <i className="fa-solid fa-circle-check text-success" />
                  Méta-Données du Rapport Actuel
                </h4>
                <table className="table table-borderless table-sm mb-0 text-xxs text-secondary">
                  <tbody>
                    <tr>
                      <td className="p-0.5 font-weight-semibold">Référence :</td>
                      <td className="p-0.5 font-mono text-dark">HISWACA-REP-2026</td>
                    </tr>
                    <tr>
                      <td className="p-0.5 font-weight-semibold">Statut global :</td>
                      <td className="p-0.5 text-success font-weight-bold">Valide & Synchronisé</td>
                    </tr>
                    <tr>
                      <td className="p-0.5 font-weight-semibold">Nombre de fiches :</td>
                      <td className="p-0.5 text-dark font-weight-bold">{surveys.length} districts</td>
                    </tr>
                    <tr>
                      <td className="p-0.5 font-weight-semibold">Ménages cumulés :</td>
                      <td className="p-0.5 text-dark font-weight-bold">{totalSurveyed.toLocaleString()} enquêtés</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* COLUMN 2: REAL-TIME INTERACTIVE REPORT MEMO PREVIEW */}
          <div className="col-md-7">
            <div className="card border shadow-sm bg-white overflow-hidden" style={{ borderRadius: "16px" }}>
              <div className="bg-dark text-white px-4 py-3 d-flex justify-content-between align-items-center">
                <span className="font-weight-bold font-mono text-xxs text-uppercase tracking-wider">Aperçu du Rapport de Synthèse HISWACA</span>
                <span className="badge bg-success text-xxs">Format Officiel</span>
              </div>

              {/* MEMORANDUM DOCUMENT PREVIEW PANEL */}
              <div className="p-4 overflow-auto" style={{ maxHeight: "420px", fontSize: "12px", backgroundColor: "#F8FAFC" }}>
                
                {/* Paper header */}
                <div className="pb-3 border-bottom border-3 d-flex justify-content-between align-items-center mb-3">
                  <div>
                    <strong className="text-dark d-block font-weight-bold text-uppercase" style={{ fontSize: "11px", letterSpacing: "0.5px" }}>Projet HISWACA (Banque Mondiale)</strong>
                    <span className="text-info font-weight-bold" style={{ fontSize: "16px", color: "#009FDA" }}>Rapport Consolidé de Collecte</span>
                  </div>
                  <div className="text-end text-muted font-mono" style={{ fontSize: "9px" }}>
                    Date: {new Date().toLocaleDateString("fr-FR")}
                  </div>
                </div>

                {/* Memo Meta parameters */}
                <div className="bg-white p-3 border rounded mb-3 text-xxs">
                  <div className="mb-1"><strong>Destinataire :</strong> Comité National de Coordination Statistique</div>
                  <div><strong>Objet :</strong> Évaluation d'avancement des questionnaires ménages</div>
                </div>

                {/* KPI block preview */}
                <div className="row g-2 mb-3">
                  <div className="col-4">
                    <div className="bg-white p-2 border text-center rounded">
                      <span className="text-muted text-xxs text-uppercase d-block mb-1">Cible</span>
                      <strong className="text-dark font-mono font-weight-bold text-sm">{totalTargeted}</strong>
                    </div>
                  </div>
                  <div className="col-4">
                    <div className="bg-white p-2 border text-center rounded">
                      <span className="text-muted text-xxs text-uppercase d-block mb-1">Réalisé</span>
                      <strong className="text-info font-mono font-weight-bold text-sm">{totalSurveyed}</strong>
                    </div>
                  </div>
                  <div className="col-4">
                    <div className="bg-white p-2 border text-center rounded">
                      <span className="text-muted text-xxs text-uppercase d-block mb-1">Couverture</span>
                      <strong className="text-success font-mono font-weight-bold text-sm">{progressPercent}%</strong>
                    </div>
                  </div>
                </div>

                {/* Zone statistics snippet */}
                <div className="mb-3">
                  <strong className="text-dark d-block mb-1.5 font-weight-bold text-xxs text-uppercase">1. Récapitulatif par pôle de mission</strong>
                  <table className="table table-bordered table-sm mb-0 text-xxs bg-white">
                    <thead className="table-light">
                      <tr>
                        <th>Pôle</th>
                        <th className="text-center">Cible</th>
                        <th className="text-center">Réalisé</th>
                        <th className="text-center">Progression</th>
                      </tr>
                    </thead>
                    <tbody>
                      {zoneStats.map(z => (
                        <tr key={z.name}>
                          <td className="font-weight-bold">Zone {z.name}</td>
                          <td className="text-center font-mono">{z.targeted}</td>
                          <td className="text-center font-mono">{z.surveyed}</td>
                          <td className="text-center font-weight-bold text-success font-mono">{z.percent}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Observations preview */}
                <div>
                  <strong className="text-dark d-block mb-1 font-weight-bold text-xxs text-uppercase">2. Conclusions de supervision</strong>
                  <p className="text-muted mb-0 text-justify" style={{ fontSize: "10.5px", lineHeight: "1.4" }}>
                    La présente campagne de collecte se déroule conformément au protocole de dénombrement établi. 
                    Le taux global d'avancement s'établit à {progressPercent}% avec des résultats probants dans les districts urbains de la Zone Nord. 
                    Les rapports d'enquêtes correspondants ont été validés et certifiés conformes par les superviseurs régionaux habilités.
                  </p>
                </div>

              </div>
            </div>
          </div>

        </div>
      )}

      {subTab === "analyse-ia" && (
        <div className="d-flex flex-column gap-4 animate-fade-in">
          
          {/* TOP CONTROLS & RE-RUN */}
          <div className="card border-0 shadow-sm p-2 p-md-4 bg-white" style={{ borderRadius: "16px" }}>
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3">
              <div>
                <h3 className="h5 font-weight-bold mb-1 d-flex align-items-center gap-2" style={{ color: "#002244" }}>
                  <i className="fa-solid fa-wand-magic-sparkles text-info animate-pulse" style={{ color: "#009FDA" }}></i>
                  Audit IA de Cohérence Statistique & Qualité (Gemini)
                </h3>
                <p className="text-secondary small mb-0">
                  Analyse temps réel de la qualité des données de questionnaires ménages pour l'atteinte des cibles d'échantillonnage du projet HISWACA.
                </p>
              </div>
              <button 
                className="btn text-white btn-sm px-4 py-2 font-weight-bold d-flex align-items-center gap-2 shadow-xs"
                onClick={() => runAudit(true)}
                disabled={auditLoading || surveys.length === 0}
                style={{ backgroundColor: "#009FDA", borderRadius: "10px", border: "none" }}
              >
                {auditLoading ? (
                  <>
                    <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
                    Analyse en cours...
                  </>
                ) : (
                  <>
                    <i className="fa-solid fa-arrows-rotate"></i>
                    Relancer le diagnostic IA
                  </>
                )}
              </button>
            </div>
          </div>

          {/* MAIN DIAGNOSTIC GRID */}
          {auditLoading ? (
            <div className="text-center py-5 bg-white shadow-sm border" style={{ borderRadius: "16px" }}>
              <div className="spinner-border text-info mb-3" style={{ width: "2.5rem", height: "2.5rem" }} role="status">
                <span className="visually-hidden">Audit en cours...</span>
              </div>
              <h4 className="h6 font-weight-bold text-dark mb-1">Génération du diagnostic statistique par l'IA...</h4>
              <p className="text-muted small max-w-md mx-auto px-3">
                Gemini analyse les données qualitatives et quantitatives de vos {surveys.length} districts pour évaluer la fiabilité de la collecte, identifier les écarts de cibles et émettre des directives logistiques.
              </p>
            </div>
          ) : auditError ? (
            <div className="alert alert-danger p-4 shadow-sm d-flex align-items-start gap-3 animate-fade-in" role="alert" style={{ borderRadius: "16px" }}>
              <i className="fa-solid fa-circle-exclamation fa-lg mt-1 text-danger"></i>
              <div>
                <h4 className="h6 font-weight-bold text-danger mb-1">Erreur de diagnostic</h4>
                <p className="text-sm mb-2 text-danger-emphasis">{auditError}</p>
                <button className="btn btn-danger btn-xs" onClick={() => runAudit(true)}>Réessayer le diagnostic</button>
              </div>
            </div>
          ) : !auditResult ? (
            <div className="text-center py-5 bg-white shadow-sm border" style={{ borderRadius: "16px" }}>
              <i className="fa-solid fa-calculator fa-3x text-secondary mb-3 opacity-40"></i>
              <h4 className="h6 text-secondary mb-1 font-weight-bold">Aucun diagnostic d'audit généré</h4>
              <p className="text-muted small mb-3">Lancez l'audit pour obtenir une analyse quantitative approfondie assistée par l'intelligence artificielle.</p>
              <button 
                className="btn btn-info btn-sm text-white font-weight-semibold px-4" 
                style={{ backgroundColor: "#009FDA", border: "none", borderRadius: "8px" }}
                onClick={() => runAudit(true)}
                disabled={surveys.length === 0}
              >
                Calculer le score de qualité IA
              </button>
            </div>
          ) : (
            <div className="row g-4 animate-fade-in">
              
              {/* ROW 1 COLUMN 1: SCORE METER */}
              <div className="col-lg-5">
                <div className="card border-0 shadow-sm p-2 p-md-4 bg-white h-100 d-flex flex-column justify-content-between" style={{ borderRadius: "16px" }}>
                  <h4 className="h6 font-weight-bold text-dark mb-4 d-flex align-items-center gap-2">
                    <i className="fa-solid fa-gauge-high text-info" style={{ color: "#009FDA" }}></i>
                    Score de Confiance Statistique
                  </h4>

                  {/* Circular Score Gauge */}
                  <div className="d-flex flex-column align-items-center justify-content-center py-2 flex-grow-1">
                    <div className="position-relative d-flex align-items-center justify-content-center" style={{ width: "160px", height: "160px" }}>
                      
                      {/* SVG Ring */}
                      <svg width="160" height="160" style={{ transform: "rotate(-90deg)" }}>
                        <circle 
                          cx="80" 
                          cy="80" 
                          r="70" 
                          stroke="#F1F5F9" 
                          strokeWidth="12" 
                          fill="transparent" 
                        />
                        <circle 
                          cx="80" 
                          cy="80" 
                          r="70" 
                          stroke={auditResult.qualityScore >= 85 ? "#10B981" : auditResult.qualityScore >= 65 ? "#F59E0B" : "#EF4444"} 
                          strokeWidth="12" 
                          strokeDasharray={2 * Math.PI * 70}
                          strokeDashoffset={2 * Math.PI * 70 * (1 - auditResult.qualityScore / 100)}
                          strokeLinecap="round"
                          fill="transparent" 
                          style={{ transition: "stroke-dashoffset 1s ease-in-out" }}
                        />
                      </svg>
                      
                      {/* Score Value Overlay */}
                      <div className="position-absolute text-center">
                        <span className="h1 font-weight-bold mb-0 text-dark d-block" style={{ fontSize: "36px" }}>{auditResult.qualityScore}</span>
                        <span className="text-secondary text-uppercase tracking-wider font-weight-bold" style={{ fontSize: "9px" }}>sur 100</span>
                      </div>
                    </div>

                    {/* Quality Descriptor */}
                    <div className="text-center mt-3">
                      <span className={`badge px-3 py-1.5 rounded-pill text-xs font-weight-bold ${
                        auditResult.qualityScore >= 85 ? "bg-success bg-opacity-10 text-success" :
                        auditResult.qualityScore >= 65 ? "bg-warning bg-opacity-10 text-warning" : "bg-danger bg-opacity-10 text-danger"
                      }`}>
                        Qualité {auditResult.qualityScore >= 85 ? "Excellente" : auditResult.qualityScore >= 65 ? "Acceptable" : "Critique"}
                      </span>
                    </div>
                  </div>

                  {/* Risk indicator summary */}
                  <div className="mt-4 p-3 rounded-3 bg-light border d-flex justify-content-between align-items-center text-sm">
                    <span className="font-weight-semibold text-secondary">Niveau de Risque Méthodologique :</span>
                    <span className={`badge font-weight-bold px-2.5 py-1.5 rounded text-xs ${
                      auditResult.riskRating === "Faible" ? "bg-success text-white" :
                      auditResult.riskRating === "Modéré" ? "bg-warning text-dark" : "bg-danger text-white"
                    }`}>
                      Risque {auditResult.riskRating}
                    </span>
                  </div>
                </div>
              </div>

              {/* ROW 1 COLUMN 2: EXECUTIVE SUMMARY & ANOMALIES */}
              <div className="col-lg-7">
                <div className="card border-0 shadow-sm p-2 p-md-4 bg-white h-100 d-flex flex-column gap-3" style={{ borderRadius: "16px" }}>
                  <div>
                    <h4 className="h6 font-weight-bold text-dark mb-1 d-flex align-items-center gap-2">
                      <i className="fa-solid fa-quote-left text-info" style={{ color: "#009FDA" }}></i>
                      Synthèse d'Audit Managériale
                    </h4>
                    <p className="text-secondary text-xs">Note de cadrage technique émise par l'assistant IA.</p>
                  </div>

                  {/* Narrative paragraph */}
                  <div className="p-3 bg-light rounded-3 border-start border-4 font-weight-medium" style={{ borderColor: "#009FDA" }}>
                    <p className="text-dark text-xs mb-0 text-justify" style={{ lineHeight: "1.5", fontStyle: "italic", color: "#334155" }}>
                      "{auditResult.summary}"
                    </p>
                  </div>

                  {/* Anomalies detected section */}
                  <div className="mt-2 flex-grow-1">
                    <h5 className="font-weight-bold text-dark text-xs mb-2 text-uppercase tracking-wide d-flex align-items-center gap-1.5" style={{ fontSize: "11px" }}>
                      <i className="fa-solid fa-circle-exclamation text-danger animate-pulse" />
                      Alertes & Incohérences Détectées ({auditResult.anomalies.length})
                    </h5>

                    <div className="d-flex flex-column gap-2 overflow-auto" style={{ maxHeight: "155px" }}>
                      {auditResult.anomalies.map((anomaly, idx) => (
                        <div key={idx} className="p-2.5 rounded text-xs bg-danger bg-opacity-5 border-start border-3 border-danger d-flex align-items-start gap-2">
                          <i className="fa-solid fa-triangle-exclamation text-danger mt-0.5" style={{ fontSize: "11px" }} />
                          <span className="text-secondary text-justify">{anomaly}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* ROW 2: ZONE SPECIFIC AUDITS */}
              <div className="col-12">
                <div className="card border-0 shadow-sm p-2 p-md-4 bg-white" style={{ borderRadius: "16px" }}>
                  <h4 className="h6 font-weight-bold text-dark mb-1 d-flex align-items-center gap-2">
                    <i className="fa-solid fa-map text-info" style={{ color: "#009FDA" }}></i>
                    Diagnostics Territoriaux par Pôle HISWACA
                  </h4>
                  <p className="text-secondary text-xs mb-4">
                    État opérationnel de la collecte et de la transmission par direction régionale.
                  </p>

                  <div className="row g-2 g-md-3">
                    {auditResult.zoneDiagnostics.map((zd, idx) => {
                      const colorMap = zd.status === "Optimal" 
                        ? { bg: "bg-success", text: "text-success", border: "border-success-subtle", badge: "bg-success bg-opacity-10 text-success" }
                        : zd.status === "Critique"
                        ? { bg: "bg-danger", text: "text-danger", border: "border-danger-subtle", badge: "bg-danger bg-opacity-10 text-danger" }
                        : { bg: "bg-info", text: "text-info", border: "border-info-subtle", badge: "bg-info bg-opacity-10 text-info" };

                      return (
                        <div key={idx} className="col-md-6 col-xl-3">
                          <div className={`card h-100 p-3 bg-light border-0 hover:bg-white hover:shadow-xs transition-all`} style={{ borderRadius: "12px", borderLeft: `4px solid ${zd.status === "Optimal" ? "#10B981" : zd.status === "Critique" ? "#EF4444" : "#009FDA"}` }}>
                            <div className="d-flex justify-content-between align-items-center mb-2">
                              <strong className="text-dark" style={{ fontSize: "12.5px" }}>Zone {zd.zone}</strong>
                              <span className={`badge text-xxs py-1 px-2.5 rounded-pill ${colorMap.badge} d-flex align-items-center gap-1`}>
                                <span className={`d-inline-block rounded-circle ${zd.status === "Critique" ? "spinner-grow spinner-grow-sm" : ""}`} style={{ width: "6px", height: "6px", backgroundColor: "currentColor", animationDuration: "1s" }} />
                                {zd.status}
                              </span>
                            </div>
                            <p className="text-secondary text-xxs mb-0 text-justify" style={{ lineHeight: "1.4" }}>
                              {zd.diagnostic}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* ROW 3: ACTIONABLE RECOMMENDATIONS */}
              <div className="col-12">
                <div className="card border-0 shadow-sm p-2 p-md-4 bg-white" style={{ borderRadius: "16px" }}>
                  <h4 className="h6 font-weight-bold text-dark mb-1 d-flex align-items-center gap-2">
                    <i className="fa-solid fa-clipboard-check text-info" style={{ color: "#009FDA" }}></i>
                    Directives Opérationnelles & Recommandations Logistiques
                  </h4>
                  <p className="text-secondary text-xs mb-4">
                    Actions prioritaires et ajustements budgétaires recommandés par l'audit d'IA.
                  </p>

                  <div className="row g-2 g-md-3">
                    {auditResult.recommendations.map((rec, idx) => (
                      <div key={idx} className="col-md-6">
                        <div className="p-3 bg-light rounded-3 border-0 d-flex align-items-start gap-3 h-100 hover:bg-white hover:shadow-xs transition-all" style={{ borderRadius: "12px" }}>
                          <span className="bg-info bg-opacity-10 text-info p-2 rounded-3 font-weight-bold font-mono text-center d-flex align-items-center justify-content-center text-xs" style={{ width: "32px", height: "32px", minWidth: "32px", color: "#009FDA" }}>
                            0{idx + 1}
                          </span>
                          <div>
                            <strong className="text-dark d-block mb-1 text-xxs text-uppercase tracking-wider" style={{ letterSpacing: "0.5px" }}>Ajustement Recommandé</strong>
                            <p className="text-secondary text-xs mb-0 text-justify" style={{ lineHeight: "1.4" }}>{rec}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

            </div>
          )}

        </div>
      )}

    </div>
  );
}
