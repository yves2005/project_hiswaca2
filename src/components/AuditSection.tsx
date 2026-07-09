/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { useAuth } from "../hooks/useAuth";
import { dbService } from "../services/db";
import { ActivityLog } from "../types";
import { jsPDF } from "jspdf";
import { toast } from "sonner";

export default function AuditSection() {
  const { user } = useAuth();
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [searchQuery, setSearchQuery] = useState("");

  const fetchLogs = async () => {
    try {
      const fetched = await dbService.getLogs();
      setLogs(fetched);
    } catch (err) {
      console.warn("Error reading activity logs:", err);
    }
  };

  useEffect(() => {
    if (user?.role === "admin") {
      fetchLogs();
    }
  }, [user]);

  if (user?.role !== "admin") {
    return (
      <div className="alert alert-danger border-0 p-4 rounded-4 text-white bg-opacity-90 d-flex align-items-center gap-3" style={{ backgroundColor: "#EF4444" }}>
        <i className="fa-solid fa-triangle-exclamation fa-2x"></i>
        <div>
          <h4 className="h5 font-weight-bold mb-1">Accès refusé - Privilèges insuffisants</h4>
          <p className="small mb-0">Le journal d'audit et de traçabilité est strictement réservé aux comptes possédant le rôle d'Administrateur Système.</p>
        </div>
      </div>
    );
  }

  // Filter logs
  const filteredLogs = logs.filter(log => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return log.userName.toLowerCase().includes(q) || log.action.toLowerCase().includes(q) || log.details.toLowerCase().includes(q);
  });

  // Action badge style mapper
  const getActionBadgeClass = (action: string) => {
    switch (action.toUpperCase()) {
      case "CONNEXION":
        return "bg-success-subtle text-success";
      case "DECONNEXION":
        return "bg-secondary-subtle text-secondary";
      case "TELEVERSEMENT_DOCUMENT":
        return "bg-primary-subtle text-primary";
      case "CREATION_CANAL":
        return "bg-info-subtle text-info";
      case "PUBLICATION_ANNONCE":
        return "bg-warning-subtle text-warning";
      case "PLANIFICATION_ACTIVITE":
        return "bg-indigo-subtle text-indigo";
      case "MISE_A_JOUR_PROFIL":
        return "bg-teal-subtle text-teal";
      default:
        return "bg-light text-dark";
    }
  };

  // Role display mapper
  const getRoleDisplayName = (role: string) => {
    switch (role) {
      case "admin": return "Administrateur";
      case "coordinator": return "Coordinateur";
      case "supervisor": return "Superviseur";
      case "field_investigator": return "Enquêteur";
      default: return role;
    }
  };

  const handleExportPDF = () => {
    if (filteredLogs.length === 0) {
      toast.error("Aucune donnée à exporter.");
      return;
    }

    toast.info("Génération du rapport d'audit en cours...");
    
    const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
    const pageWidth = 297;
    const margin = 15;
    let y = 20;

    // Header
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.setTextColor(15, 23, 42); // Slate 900
    doc.text("RAPPORT D'AUDIT ET DE TRAÇABILITÉ - HISWACA", pageWidth / 2, y, { align: "center" });
    y += 10;

    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 116, 139); // Slate 500
    doc.text(`Généré le : ${new Date().toLocaleString('fr-FR')} | Utilisateur : ${user?.firstName} ${user?.lastName}`, pageWidth / 2, y, { align: "center" });
    y += 15;

    // Table Headers
    const headers = ["Horodatage (UTC)", "Utilisateur", "Rôle", "Action", "Détails"];
    const colWidths = [45, 40, 30, 45, 110];
    
    doc.setFillColor(241, 245, 249); // Slate 100
    doc.rect(margin, y - 5, pageWidth - (margin * 2), 8, "F");
    
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(51, 65, 85); // Slate 700
    
    let currentX = margin;
    headers.forEach((header, i) => {
      doc.text(header, currentX + 2, y);
      currentX += colWidths[i];
    });
    
    y += 8;

    // Table Rows
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105); // Slate 600

    filteredLogs.forEach((log) => {
      if (y > 185) {
        doc.addPage();
        y = 20;
        // Repeat headers on new page
        doc.setFillColor(241, 245, 249);
        doc.rect(margin, y - 5, pageWidth - (margin * 2), 8, "F");
        doc.setFont("helvetica", "bold");
        currentX = margin;
        headers.forEach((header, i) => {
          doc.text(header, currentX + 2, y);
          currentX += colWidths[i];
        });
        y += 8;
        doc.setFont("helvetica", "normal");
      }

      currentX = margin;
      const timestamp = new Date(log.createdAt).toISOString().replace("T", " ").substring(0, 19);
      
      // Draw cells
      doc.text(timestamp, currentX + 2, y);
      currentX += colWidths[0];
      
      doc.text(log.userName, currentX + 2, y);
      currentX += colWidths[1];
      
      doc.text(getRoleDisplayName(log.userRole), currentX + 2, y);
      currentX += colWidths[2];
      
      doc.text(log.action, currentX + 2, y);
      currentX += colWidths[3];
      
      const details = doc.splitTextToSize(log.details, colWidths[4] - 4);
      doc.text(details, currentX + 2, y);
      
      const rowHeight = (details.length * 4) > 6 ? (details.length * 4) : 6;
      
      doc.setDrawColor(241, 245, 249);
      doc.line(margin, y + (rowHeight - 4), pageWidth - margin, y + (rowHeight - 4));
      
      y += rowHeight;
    });

    doc.save(`journal_audit_hiswaca_${new Date().getTime()}.pdf`);
    toast.success("Rapport d'audit exporté avec succès.");
  };

  // Left border helper for mobile cards
  const getActionLeftBorder = (action: string) => {
    switch (action.toUpperCase()) {
      case "CONNEXION":
        return "4px solid #10B981";
      case "DECONNEXION":
        return "4px solid #6B7280";
      case "TELEVERSEMENT_DOCUMENT":
        return "4px solid #3B82F6";
      case "CREATION_CANAL":
        return "4px solid #06B6D4";
      case "PUBLICATION_ANNONCE":
        return "4px solid #F59E0B";
      case "PLANIFICATION_ACTIVITE":
        return "4px solid #6366F1";
      case "MISE_A_JOUR_PROFIL":
        return "4px solid #14B8A6";
      case "SUPPRESSION_MEMBRE":
        return "4px solid #EF4444";
      default:
        return "4px solid #CBD5E1";
    }
  };

  return (
    <div className="p-1 p-md-3 overflow-y-auto h-100">
      {/* Header section with actions */}
      <div className="d-flex flex-column flex-lg-row justify-content-between align-items-stretch align-items-lg-center gap-3 mb-4">
        <div>
          <h3 className="h5 text-dark font-weight-bold mb-1">
            <i className="fa-solid fa-user-shield text-danger me-2"></i>Journal de Sécurité & d'Audit (Admin)
          </h3>
          <p className="text-secondary small mb-0">Traçabilité complète des actions utilisateurs à des fins de sécurité, conformité et d'audit interne.</p>
        </div>

        <div className="d-flex flex-column flex-sm-row gap-2.5 align-items-stretch align-items-sm-center">
          {/* Search bar */}
          <div className="position-relative flex-grow-1" style={{ minWidth: "200px" }}>
            <span className="position-absolute top-50 start-0 translate-middle-y ms-2.5 text-secondary">
              <i className="fa-solid fa-magnifying-glass small"></i>
            </span>
            <input 
              type="text" 
              className="form-control form-control-sm ps-4 rounded-pill border-light text-xs py-2" 
              placeholder="Rechercher un log d'action..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="d-flex gap-2 justify-content-end">
            <button 
              className="btn btn-outline-primary btn-sm px-3 rounded-pill font-weight-bold d-flex align-items-center justify-content-center gap-2 flex-grow-1 flex-sm-grow-0"
              onClick={handleExportPDF}
              title="Exporter en PDF"
            >
              <i className="fa-solid fa-file-pdf"></i>
              <span>Exporter PDF</span>
            </button>

            <button 
              className="btn btn-outline-secondary btn-sm px-2.5 rounded-pill d-flex align-items-center justify-content-center"
              onClick={fetchLogs}
              title="Rafraîchir les logs"
            >
              <i className="fa-solid fa-rotate"></i>
            </button>
          </div>
        </div>
      </div>

      {/* Table view on desktop / larger screens (d-none d-md-block) */}
      <div className="card border-0 shadow-sm d-none d-md-block" style={{ borderRadius: "16px" }}>
        <div className="table-responsive" style={{ maxHeight: "650px", overflowY: "auto" }}>
          <table className="table table-hover align-middle mb-0 text-dark" style={{ fontSize: "13px" }}>
            <thead className="sticky-top bg-light text-uppercase font-weight-bold" style={{ fontSize: "11px", color: "#475569", zIndex: 5 }}>
              <tr>
                <th className="py-3 px-4">Horodatage (UTC)</th>
                <th className="py-3">Utilisateur</th>
                <th className="py-3">Rôle</th>
                <th className="py-3">Action</th>
                <th className="py-3 px-4">Détails de l'événement</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-5 text-secondary">
                    <i className="fa-solid fa-circle-info fa-lg me-2 text-secondary"></i>
                    Aucun log d'activité disponible dans le journal.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} id={`log_row_${log.id}`}>
                    <td className="px-4 text-secondary font-mono" style={{ fontSize: "11px" }}>
                      {new Date(log.createdAt).toISOString().replace("T", " ").substring(0, 19)}
                    </td>
                    <td className="font-weight-bold text-dark">{log.userName}</td>
                    <td>
                      <span className="badge bg-light border text-dark font-weight-normal text-xxs px-2 py-1">
                        {getRoleDisplayName(log.userRole)}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${getActionBadgeClass(log.action)} font-weight-bold text-xxs px-2 py-1`}>
                        {log.action}
                      </span>
                    </td>
                    <td className="px-4 text-secondary max-w-sm text-truncate" title={log.details}>
                      {log.details}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Card view on mobile screens (d-block d-md-none) */}
      <div className="d-flex flex-column gap-3 d-md-none">
        {filteredLogs.length === 0 ? (
          <div className="card border-0 shadow-sm p-4 text-center text-secondary" style={{ borderRadius: "16px" }}>
            <i className="fa-solid fa-circle-info fa-2x mb-2 text-secondary opacity-50"></i>
            <p className="mb-0">Aucun log d'activité disponible dans le journal.</p>
          </div>
        ) : (
          filteredLogs.map((log) => (
            <div 
              key={log.id} 
              className="card border-0 shadow-sm p-3 bg-white" 
              style={{ borderRadius: "14px", borderLeft: getActionLeftBorder(log.action) }}
              id={`log_mobile_card_${log.id}`}
            >
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-secondary font-mono text-xxs" style={{ fontSize: "10.5px" }}>
                  {new Date(log.createdAt).toLocaleString("fr-FR")}
                </span>
                <span className={`badge ${getActionBadgeClass(log.action)} font-weight-bold text-xxs px-2 py-1`}>
                  {log.action}
                </span>
              </div>
              
              <div className="d-flex align-items-center gap-2 mb-2">
                <strong className="text-dark text-xs">{log.userName}</strong>
                <span className="badge bg-light border text-muted font-weight-normal text-xxs px-1.5 py-0.5">
                  {getRoleDisplayName(log.userRole)}
                </span>
              </div>
              
              <div className="p-2 bg-light rounded text-secondary" style={{ fontSize: "11.5px", lineHeight: "1.4" }}>
                {log.details}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
