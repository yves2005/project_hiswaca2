/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useAuth } from "../hooks/useAuth";
import { dbService } from "../services/db";
import { DocumentMeta, DocumentVersion } from "../types";
import { toast } from "sonner";
import DocumentCommentsPanel from "./DocumentCommentsPanel";
import { 
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid
} from 'recharts';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

const DocStats = ({ documents }: { documents: DocumentMeta[] }) => {
  const totalCount = documents.length;
  const totalSize = documents.reduce((acc, doc) => acc + doc.fileSize, 0);
  const sizeInMB = (totalSize / (1024 * 1024)).toFixed(2);

  const categoryData = documents.reduce((acc: any, doc) => {
    const cat = doc.category || "Inconnu";
    if (!acc[cat]) acc[cat] = { name: cat, value: 0 };
    acc[cat].value += 1;
    return acc;
  }, {});

  const chartData = Object.values(categoryData);

  return (
    <div className="card border-0 bg-white shadow-sm mb-4 overflow-hidden" style={{ borderRadius: "24px" }}>
      <div className="card-body p-4">
        <div className="row align-items-center">
          <div className="col-lg-4 col-12 mb-3 mb-lg-0">
            <div className="d-flex flex-column flex-sm-row flex-lg-column gap-3">
              <div className="p-3 bg-light rounded-4 d-flex align-items-center gap-3 flex-grow-1">
                <div className="bg-primary bg-opacity-10 p-3 rounded-circle">
                  <i className="fa-solid fa-file-lines text-primary fa-lg"></i>
                </div>
                <div>
                  <h4 className="m-0 font-weight-bold text-dark">{totalCount}</h4>
                  <p className="text-secondary text-xxs mb-0 font-weight-medium">Documents totaux</p>
                </div>
              </div>
              <div className="p-3 bg-light rounded-4 d-flex align-items-center gap-3 flex-grow-1">
                <div className="bg-success bg-opacity-10 p-3 rounded-circle">
                  <i className="fa-solid fa-database text-success fa-lg"></i>
                </div>
                <div>
                  <h4 className="m-0 font-weight-bold text-dark">{sizeInMB} MB</h4>
                  <p className="text-secondary text-xxs mb-0 font-weight-medium">Volume de données</p>
                </div>
              </div>
            </div>
          </div>
          <div className="col-lg-8 d-none d-lg-block">
            <div style={{ width: '100%', height: 180 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={40}
                    outerRadius={70}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                  />
                  <Legend verticalAlign="middle" align="right" layout="vertical" iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const DocumentCard = React.memo(({
  doc,
  onDownload,
  onPreview,
  onCopyLink,
  onDelete,
  onViewVersions,
  onViewComments,
  fileIconClass,
  viewMode,
  isAdmin,
  isRecent
}: {
  doc: DocumentMeta;
  onDownload: (doc: DocumentMeta) => void;
  onPreview: (doc: DocumentMeta) => void;
  onCopyLink: (url: string) => void;
  onDelete: (id: string) => void;
  onViewVersions: (doc: DocumentMeta) => void;
  onViewComments: (doc: DocumentMeta) => void;
  fileIconClass: (fileType: string) => string;
  viewMode: "grid" | "list";
  isAdmin: boolean;
  isRecent?: boolean;
}) => {
  const isPdf = doc.fileType?.toLowerCase() === "pdf" || doc.name.toLowerCase().endsWith(".pdf");

  if (viewMode === "list") {
    return (
      <div className="card border-0 bg-white p-2.5 mb-2 hover:bg-light transition-all shadow-sm" style={{ borderRadius: "12px" }}>
        <div className="d-flex flex-column flex-sm-row align-items-stretch align-items-sm-center justify-content-between gap-3">
          <div className="d-flex align-items-center gap-3 flex-grow-1" style={{ minWidth: 0 }}>
            <div className="p-2 bg-light rounded-3 d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: "40px", height: "40px" }}>
              <i className={`${fileIconClass(doc.fileType)}`}></i>
            </div>
            <div className="flex-grow-1 overflow-hidden" style={{ minWidth: 0 }}>
              <div className="d-flex align-items-center gap-2 overflow-hidden flex-wrap">
                <h6 className="small text-dark font-weight-bold text-truncate mb-0" style={{ maxWidth: "100%" }}>{doc.name}</h6>
                {isRecent && <span className="badge bg-warning bg-opacity-10 text-warning text-xxs border border-warning border-opacity-20 flex-shrink-0">Récent</span>}
                {doc.currentVersionNumber && doc.currentVersionNumber > 1 && (
                  <span className="badge bg-secondary bg-opacity-10 text-secondary text-xxs border border-secondary border-opacity-20 flex-shrink-0">v{doc.currentVersionNumber}</span>
                )}
              </div>
              <div className="d-flex gap-2 text-xxs text-secondary flex-wrap mt-0.5">
                <span className="text-info font-weight-medium">{doc.category}</span>
                <span>•</span>
                <span>{(doc.fileSize / (1024 * 1024)).toFixed(2)} MB</span>
              </div>
            </div>
          </div>
          <div className="d-flex gap-1.5 justify-content-end align-items-center border-top border-light pt-2 pt-sm-0 border-sm-top-0 flex-wrap">
            {isPdf && (
              <button onClick={() => onPreview(doc)} className="btn btn-sm btn-light rounded-circle text-secondary hover:text-info" style={{ width: "32px", height: "32px" }} title="Aperçu">
                <i className="fa-solid fa-eye text-xs"></i>
              </button>
            )}
            <button onClick={() => onCopyLink(doc.fileUrl)} className="btn btn-sm btn-light rounded-circle text-secondary hover:text-info" style={{ width: "32px", height: "32px" }} title="Copier le lien">
              <i className="fa-solid fa-link text-xs"></i>
            </button>
            <button onClick={() => onViewVersions(doc)} className="btn btn-sm btn-light rounded-circle text-secondary hover:text-info" style={{ width: "32px", height: "32px" }} title="Historique des versions">
              <i className="fa-solid fa-clock-rotate-left text-xs"></i>
            </button>
            <button onClick={() => onViewComments(doc)} className="btn btn-sm btn-light rounded-circle text-secondary hover:text-primary position-relative" style={{ width: "32px", height: "32px" }} title="Commentaires">
              <i className="fa-solid fa-comments text-xs"></i>
              {doc.commentsCount > 0 && (
                <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger" style={{ fontSize: '8px', padding: '2px 4px' }}>
                  {doc.commentsCount}
                </span>
              )}
            </button>
            {isAdmin && (
              <button onClick={() => onViewVersions(doc)} className="btn btn-sm btn-light rounded-circle text-secondary hover:text-info" style={{ width: "32px", height: "32px" }} title="Mettre à jour le fichier">
                <i className="fa-solid fa-file-arrow-up text-xs text-primary"></i>
              </button>
            )}
            <button onClick={() => onDownload(doc)} className="btn btn-sm btn-light rounded-circle text-secondary hover:text-info" style={{ width: "32px", height: "32px" }} title="Télécharger">
              <i className="fa-solid fa-download text-xs"></i>
            </button>
            {isAdmin && (
              <button 
                type="button"
                onClick={(e) => { e.stopPropagation(); onDelete(doc.id); }} 
                className="btn btn-sm btn-light rounded-circle text-secondary hover:text-danger" 
                style={{ width: "32px", height: "32px" }}
                title="Supprimer"
              >
                <i className="fa-solid fa-trash text-xs"></i>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="card border-0 bg-white p-2 p-md-3 shadow-sm h-100 hover:shadow-md transition-all group" style={{ borderRadius: "20px" }}>
      <div className="d-flex flex-column h-100 overflow-hidden">
        <div className="d-flex align-items-start justify-content-between mb-2 mb-md-3 gap-2">
          <div className="bg-light rounded-4 d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: "46px", height: "46px" }}>
            <i className={`${fileIconClass(doc.fileType)} fa-xl`}></i>
          </div>
          <div className="d-flex gap-1 flex-shrink-0">
            <button onClick={() => onViewComments(doc)} className="btn btn-light btn-sm rounded-circle text-secondary hover:text-primary position-relative" title="Discussion">
              <i className="fa-solid fa-comments"></i>
              {doc.commentsCount > 0 && (
                <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger" style={{ fontSize: '8px', padding: '2px 4px' }}>
                  {doc.commentsCount}
                </span>
              )}
            </button>
            <button onClick={() => onCopyLink(doc.fileUrl)} className="btn btn-light btn-sm rounded-circle text-secondary hover:text-info" title="Copier le lien">
              <i className="fa-solid fa-link"></i>
            </button>
            <div className="dropdown">
              <button className="btn btn-light btn-sm rounded-circle text-secondary" data-bs-toggle="dropdown">
                <i className="fa-solid fa-ellipsis-vertical"></i>
              </button>
              <ul className="dropdown-menu dropdown-menu-end border-0 shadow-lg p-2 rounded-4">
                <li><button className="dropdown-item rounded-3 small py-2" onClick={() => onDownload(doc)}><i className="fa-solid fa-download me-2"></i>Télécharger</button></li>
                {isPdf && <li><button className="dropdown-item rounded-3 small py-2" onClick={() => onPreview(doc)}><i className="fa-solid fa-eye me-2"></i>Aperçu</button></li>}
                <li><button className="dropdown-item rounded-3 small py-2" onClick={() => onViewComments(doc)}><i className="fa-solid fa-comments me-2"></i>Discussion</button></li>
                <li><button className="dropdown-item rounded-3 small py-2" onClick={() => onViewVersions(doc)}><i className="fa-solid fa-clock-rotate-left me-2"></i>Historique des versions</button></li>
                {isAdmin && (
                  <li><button className="dropdown-item rounded-3 small py-2 text-primary" onClick={() => onViewVersions(doc)}><i className="fa-solid fa-file-arrow-up me-2"></i>Mettre à jour le fichier</button></li>
                )}
                {isAdmin && (
                  <>
                    <li><hr className="dropdown-divider opacity-50" /></li>
                    <li>
                      <button 
                        type="button"
                        className="dropdown-item rounded-3 small py-2 text-danger" 
                        onClick={(e) => { e.stopPropagation(); onDelete(doc.id); }}
                      >
                        <i className="fa-solid fa-trash me-2"></i>Supprimer
                      </button>
                    </li>
                  </>
                )}
              </ul>
            </div>
          </div>
        </div>

        <div className="flex-grow-1 overflow-hidden">
          <div className="d-flex justify-content-between align-items-start mb-2 gap-1 flex-wrap">
            <div className="d-flex gap-1 flex-wrap">
              <span className="badge bg-info bg-opacity-10 text-info font-weight-bold text-xxs px-2 py-1 rounded-pill">
                {doc.category}
              </span>
              {doc.currentVersionNumber && doc.currentVersionNumber > 1 && (
                <span className="badge bg-secondary bg-opacity-10 text-secondary font-weight-bold text-xxs px-2 py-1 rounded-pill">
                  v{doc.currentVersionNumber}
                </span>
              )}
            </div>
            {isRecent && (
              <span className="badge bg-warning bg-opacity-10 text-warning text-xxs border border-warning border-opacity-20 rounded-pill px-2">
                <i className="fa-solid fa-clock-rotate-left me-1"></i>
                Récent
              </span>
            )}
          </div>
          <h6 className="text-dark font-weight-bold mb-1 leading-tight text-truncate w-100" style={{ fontSize: "14px" }} title={doc.name}>
            {doc.name}
          </h6>
          <p className="text-secondary text-xxs mb-2 mb-md-3 line-clamp-2" style={{ height: "30px" }}>{doc.description || "Ressource institutionnelle HISWACA."}</p>
        </div>
        <div className="mt-auto pt-2 pt-md-3 border-top d-flex align-items-center justify-content-between">
          <div className="d-flex align-items-center gap-2">
            <div className="bg-secondary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center" style={{ width: "24px", height: "24px" }}>
              <i className="fa-solid fa-user text-xxs text-secondary"></i>
            </div>
            <span className="text-secondary text-xxs font-weight-medium">{doc.authorName}</span>
          </div>
          <div className="d-flex align-items-center gap-2">
            {isPdf && (
              <button 
                type="button" 
                onClick={() => onPreview(doc)}
                className="btn btn-info bg-opacity-10 text-info btn-sm rounded-pill px-3 py-1 border-0 hover:bg-info hover:text-white transition-all text-xxs font-weight-bold"
              >
                Aperçu
              </button>
            )}
            <button 
              type="button" 
              onClick={() => onDownload(doc)}
              className="btn btn-info btn-sm rounded-pill px-3 py-1 border-0 text-white transition-all text-xxs font-weight-bold shadow-sm"
              style={{ backgroundColor: "#009FDA" }}
            >
              <i className="fa-solid fa-download me-1"></i>
              Ouvrir
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});

export default function DocumentsSection() {
  const { user } = useAuth();
  const [documents, setDocuments] = useState<DocumentMeta[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("Tout");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  // New Document upload state
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [docName, setDocName] = useState("");
  const [docCategory, setDocCategory] = useState("Formation");
  const [docDesc, setDocDesc] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // PDF Preview state
  const [previewDoc, setPreviewDoc] = useState<DocumentMeta | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // Deletion Confirmation state
  const [docToDelete, setDocToDelete] = useState<DocumentMeta | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [recentDocIds, setRecentDocIds] = useState<Set<string>>(new Set());

  // Versioning state
  const [docForVersions, setDocForVersions] = useState<DocumentMeta | null>(null);
  const [showVersionsModal, setShowVersionsModal] = useState(false);
  const [isUploadingVersion, setIsUploadingVersion] = useState(false);
  const [versionChangeLog, setVersionChangeLog] = useState("");
  const [selectedVersionFile, setSelectedVersionFile] = useState<File | null>(null);

  const [selectedDocForComments, setSelectedDocForComments] = useState<DocumentMeta | null>(null);

  const categories = ["Tout", "Formation", "Terrain", "Logistique", "Rapports", "Document de travail"];

  // Fetch documents list
  const fetchDocuments = async () => {
    try {
      const fetched = await dbService.getDocuments();
      setDocuments(fetched);
    } catch (err) {
      console.warn("Error reading documents:", err);
    }
  };

  useEffect(() => {
    const unsubscribeDocs = dbService.subscribeToDocuments((fetched) => {
      setDocuments(fetched);
    });
    return () => unsubscribeDocs();
  }, []);

  // Check upload permissions (Coordinator and Admin only)
  const isAuthorizedToUpload = user && (user.role === "admin" || user.role === "coordinator");
  const isAdmin = user?.role === "admin";

  // Handle Document Deletion Trigger
  const handleDeleteTrigger = (id: string) => {
    if (!isAdmin) {
      toast.error("Accès refusé : Seuls les administrateurs peuvent supprimer des documents.");
      return;
    }
    const doc = documents.find(d => d.id === id);
    if (doc) {
      setDocToDelete(doc);
    }
  };

  // Execute Final Deletion
  const handleConfirmDelete = async () => {
    if (!docToDelete || !isAdmin) return;

    const targetId = docToDelete.id;
    const targetName = docToDelete.name;

    setIsDeleting(true);
    try {
      await dbService.deleteDocument(targetId);
      
      if (user) {
        await dbService.logAction(
          user.uid,
          `${user.firstName} ${user.lastName}`,
          user.role,
          "SUPPRESSION_DOCUMENT",
          `Suppression définitive du document : "${targetName}"`
        );
      }

      toast.success("Document supprimé avec succès.");
      setDocToDelete(null);
      
      // Optimistic update
      setDocuments(prev => prev.filter(d => d.id !== targetId));
      
      // Force refresh as well
      await fetchDocuments();
    } catch (err) {
      console.error("Error deleting document:", err);
      toast.error("Une erreur est survenue lors de la suppression.");
    } finally {
      setIsDeleting(false);
    }
  };

  // Handle PDF Preview
  const handlePreviewDocument = React.useCallback(async (doc: DocumentMeta) => {
    try {
      setPreviewDoc(doc);
      setIsPreviewLoading(true); // Separate loading state for preview
      
      setRecentDocIds(prev => new Set([...prev, doc.id]));
      
      let url = doc.fileUrl;
      
      // Attempt to create a Blob URL for better stability in the iframe
      if (doc.fileUrl && doc.fileUrl !== "#") {
        try {
          const response = await fetch(doc.fileUrl);
          if (!response.ok) throw new Error("Fetch failed");
          const blob = await response.blob();
          url = URL.createObjectURL(blob);
        } catch (err) {
          console.warn("Direct blob creation failed, using source URL:", err);
          url = doc.fileUrl;
        }
      } else {
        // Mock fallback PDF
        const content = `%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R /Resources << >> /Contents 4 0 R >>\nendobj\n4 0 obj\n<< /Length 100 >>\nstream\nBT /F1 12 Tf 70 700 Td (Aperçu HISWACA : ${doc.name}) Tj ET\nendstream\nendobj\nxref\n0 5\n0000000000 65535 f\ntrailer\n<< /Size 5 /Root 1 0 R >>\n%%EOF`;
        const blob = new Blob([content], { type: "application/pdf" });
        url = URL.createObjectURL(blob);
      }

      setPreviewUrl(url);
      
      if (user) {
        dbService.logAction(
          user.uid,
          `${user.firstName} ${user.lastName}`,
          user.role,
          "CONSULTATION_DOCUMENT",
          `Aperçu du document "${doc.name}"`
        ).catch(() => {});
      }
    } catch (err) {
      toast.error("Impossible de charger l'aperçu.");
    } finally {
      setIsPreviewLoading(false);
    }
  }, [user]);

  // Handle Fullscreen Open
  const handleOpenFullscreen = () => {
    if (previewUrl) {
      window.open(previewUrl, "_blank");
    }
  };

  // Close Preview
  const handleClosePreview = useCallback(() => {
    if (previewUrl && previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewDoc(null);
    setPreviewUrl(null);
  }, [previewUrl]);

  // Versioning actions
  const handleViewVersions = (doc: DocumentMeta) => {
    setDocForVersions(doc);
    setShowVersionsModal(true);
    setVersionChangeLog("");
    setSelectedVersionFile(null);
  };

  const handleVersionFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedVersionFile(e.target.files[0]);
    }
  };

  const submitNewVersion = async () => {
    if (!docForVersions || !selectedVersionFile || !user) return;

    try {
      setIsUploadingVersion(true);
      
      const formData = new FormData();
      formData.append("file", selectedVersionFile);
      
      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData
      });

      if (!response.ok) throw new Error("Erreur lors du téléversement");
      
      const data = await response.json();
      
      const nextVersionNumber = (docForVersions.currentVersionNumber || 1) + 1;
      
      const newVersion: DocumentVersion = {
        id: "v" + nextVersionNumber + "_" + docForVersions.id,
        versionNumber: nextVersionNumber,
        fileUrl: data.fileUrl,
        fileSize: selectedVersionFile.size,
        fileType: selectedVersionFile.name.split(".").pop() || "bin",
        uploadedAt: new Date().toISOString(),
        uploadedBy: user.uid,
        authorName: `${user.firstName} ${user.lastName}`,
        changeLog: versionChangeLog.trim() || `Mise à jour vers la version ${nextVersionNumber}`
      };

      await dbService.addDocumentVersion(docForVersions.id, newVersion);
      
      toast.success(`Nouvelle version (v${nextVersionNumber}) ajoutée avec succès !`);
      
      await fetchDocuments();
      setShowVersionsModal(false);
      
      dbService.logAction(
        user.uid,
        `${user.firstName} ${user.lastName}`,
        user.role,
        "VERSION_DOCUMENT",
        `Nouvelle version v${nextVersionNumber} pour "${docForVersions.name}"`
      ).catch(() => {});

    } catch (err) {
      console.error(err);
      toast.error("Échec du téléversement de la nouvelle version.");
    } finally {
      setIsUploadingVersion(false);
    }
  };

  // Keyboard shortcuts for Preview
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && previewDoc) {
        handleClosePreview();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [previewDoc, handleClosePreview]);

  // Helper to download document
  const handleDownloadDocument = React.useCallback((doc: DocumentMeta) => {
    try {
      setRecentDocIds(prev => new Set([...prev, doc.id]));
      
      // If we have a real URL that is not the mock placeholder, use it
      if (doc.fileUrl && doc.fileUrl !== "#") {
        const link = document.createElement("a");
        link.href = doc.fileUrl;
        link.download = doc.name;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        // Log audit event
        if (user) {
          dbService.logAction(
            user.uid,
            `${user.firstName} ${user.lastName}`,
            user.role,
            "Téléchargement de Document",
            `Téléchargement du document réel "${doc.name}" depuis le serveur.`
          ).catch(err => console.warn("Error logging download activity:", err));
        }
        return;
      }

      // Simulated fallback for mock data
      const fileType = doc.fileType || doc.name.split(".").pop() || "pdf";
      let content = "";
      let mimeType = "text/plain;charset=utf-8";

      if (fileType.toLowerCase() === "pdf") {
        content = `%PDF-1.4\n%âãÏÓ\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R /Resources << >> /Contents 4 0 R >>\nendobj\n4 0 obj\n<< /Length 150 >>\nstream\nBT\n/F1 12 Tf\n70 700 Td\n(Base Documentaire HISWACA - Document : ${doc.name}) Tj\n/F1 10 Tf\n0 -20 Td\n(Description : ${doc.description || "Aucune description"}) Tj\n/F1 10 Tf\n0 -20 Td\n(Categorie : ${doc.category}) Tj\n/F1 10 Tf\n0 -20 Td\n(Auteur : ${doc.authorName}) Tj\n/F1 10 Tf\n0 -20 Td\n(Date de depot : ${new Date(doc.createdAt).toLocaleDateString()}) Tj\nET\nendstream\nendobj\nxref\n0 5\n0000000000 65535 f\n0000000018 00000 n\n0000000073 00000 n\n0000000130 00000 n\n0000000216 00000 n\ntrailer\n<< /Size 5 /Root 1 0 R >>\nstartxref\n415\n%%EOF`;
        mimeType = "application/pdf";
      } else {
        content = `==================================================\n`;
        content += `    BASE DOCUMENTAIRE HISWACA - ARCHIVE OFFICIELLE   \n`;
        content += `==================================================\n\n`;
        content += `Nom de la ressource : ${doc.name}\n`;
        content += `Categorie : ${doc.category}\n`;
        content += `Description : ${doc.description || "Aucune description"}\n`;
        content += `Taille du fichier : ${(doc.fileSize / (1024 * 1024)).toFixed(2)} MB\n`;
        content += `Auteur du depot : ${doc.authorName}\n`;
        content += `Date de depot : ${new Date(doc.createdAt).toLocaleString("fr-FR")}\n\n`;
        content += `--------------------------------------------------\n`;
        content += `Contenu officiel de reference de terrain du projet HISWACA.\n`;
        content += `Ce fichier de travail est mis a disposition de l'ensemble de l'equipe\n`;
        content += `de surveillance epidemiologique regionale.\n\n`;
        content += `==================================================\n`;
        mimeType = "text/plain;charset=utf-8";
      }

      const blob = new Blob([content], { type: mimeType });
      const objectUrl = URL.createObjectURL(blob);
      
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = doc.name;
      document.body.appendChild(link);
      link.click();
      
      // Clean up
      document.body.removeChild(link);
      URL.revokeObjectURL(objectUrl);

      // Log audit event for document download
      if (user) {
        dbService.logAction(
          user.uid,
          `${user.firstName} ${user.lastName}`,
          user.role,
          "Téléchargement de Document",
          `Téléchargement du document officiel "${doc.name}" depuis la Base Documentaire.`
        ).catch(err => console.warn("Error logging download activity:", err));
      }
    } catch (err) {
      console.warn("Erreur lors de la generation du fichier :", err);
    }
  }, [user]);

  // Handle real upload submission
  const handleUploadDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAuthorizedToUpload) return;
    if (!selectedFile) {
      setUploadError("Veuillez sélectionner un fichier.");
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);
    setUploadError(null);

    const formData = new FormData();
    formData.append("file", selectedFile);

    const xhr = new XMLHttpRequest();
    
    xhr.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable) {
        const percent = Math.round((event.loaded / event.total) * 100);
        setUploadProgress(percent);
      }
    });

    xhr.addEventListener("load", async () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const response = JSON.parse(xhr.responseText);
          const fileUrl = response.fileUrl;
          
          const extension = selectedFile.name.split(".").pop();
          const nameWithExt = docName.trim() ? (docName.trim().endsWith(`.${extension}`) ? docName.trim() : `${docName.trim()}.${extension}`) : selectedFile.name;
          const type = extension || "pdf";

          const newDoc: DocumentMeta = {
            id: "doc_" + Math.random().toString(36).substr(2, 9),
            name: nameWithExt,
            category: docCategory,
            fileUrl: fileUrl,
            fileSize: selectedFile.size,
            fileType: type,
            authorId: user.uid,
            authorName: `${user.firstName} ${user.lastName}`,
            teamId: user.teamId,
            createdAt: new Date().toISOString(),
            commentsCount: 0,
            description: docDesc.trim()
          };

          await dbService.addDocument(newDoc);
          await dbService.logAction(
            user.uid, 
            `${user.firstName} ${user.lastName}`, 
            user.role, 
            "TELEVERSEMENT_DOCUMENT", 
            `Téléversement du document : "${newDoc.name}" [Catégorie : ${newDoc.category}]`
          );
          
          fetchDocuments();
          
          // Reset & close
          setDocName("");
          setDocCategory("Formation");
          setDocDesc("");
          setSelectedFile(null);
          setShowUploadModal(false);
          setIsUploading(false);
        } catch (err) {
          setUploadError("Erreur lors de l'enregistrement des métadonnées.");
          setIsUploading(false);
        }
      } else {
        setUploadError("Erreur lors de l'envoi du fichier au serveur.");
        setIsUploading(false);
      }
    });

    xhr.addEventListener("error", () => {
      setUploadError("Erreur réseau lors de l'upload.");
      setIsUploading(false);
    });

    xhr.open("POST", "/api/upload");
    xhr.send(formData);
  };

  // Filter documents
  const filteredDocuments = React.useMemo(() => {
    return documents.filter(doc => {
      const q = searchQuery.toLowerCase().trim();
      const categoryMatches = selectedCategory === "Tout" || doc.category === selectedCategory;
      const searchMatches = !q || doc.name.toLowerCase().includes(q) || (doc.description && doc.description.toLowerCase().includes(q)) || doc.authorName.toLowerCase().includes(q);
      return categoryMatches && searchMatches;
    });
  }, [documents, searchQuery, selectedCategory]);

  // Copy Link to Clipboard
  const handleCopyLink = (url: string) => {
    if (!url || url === "#") {
      toast.error("Lien non disponible pour ce document.");
      return;
    }
    const fullUrl = url.startsWith("http") ? url : window.location.origin + url;
    navigator.clipboard.writeText(fullUrl);
    toast.success("Lien copié dans le presse-papier");
  };

  // Get icon based on file type
  const getFileIconClass = React.useCallback((fileType: string) => {
    switch (fileType.toLowerCase()) {
      case "pdf":
        return "fa-solid fa-file-pdf text-danger";
      case "doc":
      case "docx":
        return "fa-solid fa-file-word text-primary";
      case "xls":
      case "xlsx":
        return "fa-solid fa-file-excel text-success";
      case "zip":
      case "rar":
        return "fa-solid fa-file-zipper text-warning";
      case "png":
      case "jpg":
      case "jpeg":
        return "fa-solid fa-file-image text-info";
      default:
        return "fa-solid fa-file text-secondary";
    }
  }, []);

  return (
    <div className="p-1 d-flex flex-column h-100 overflow-hidden">
      {/* Header section with actions */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-stretch align-items-md-center gap-3 mb-4">
        <div>
          <h3 className="h5 text-dark font-weight-bold mb-1">
            <i className="fa-solid fa-folder-open text-info me-2"></i>Base Documentaire Institutionnelle
          </h3>
          <p className="text-secondary small mb-0">Espace partagé de guides, supports pédagogiques, protocoles et rapports périodiques.</p>
        </div>

        <div className="d-flex flex-wrap gap-2">
          {/* Stats Toggle */}
          <button 
            className={`btn btn-sm rounded-pill px-3 d-flex align-items-center gap-2 ${showStats ? 'btn-info text-white' : 'btn-light text-secondary'}`}
            onClick={() => setShowStats(!showStats)}
            title="Statistiques de la base"
          >
            <i className="fa-solid fa-chart-pie"></i>
            <span className="d-none d-lg-inline">Statistiques</span>
          </button>

          {/* Search */}
          <div className="position-relative" style={{ maxWidth: "220px" }}>
            <span className="position-absolute top-50 start-0 translate-middle-y ms-2 text-secondary">
              <i className="fa-solid fa-magnifying-glass small"></i>
            </span>
            <input 
              type="text" 
              className="form-control form-control-sm ps-4 rounded-pill border-light text-xs" 
              placeholder="Rechercher un document..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {/* Upload Button (Authorized only) */}
          {isAuthorizedToUpload && (
            <button 
              className="btn btn-info btn-sm text-white px-3 d-flex align-items-center gap-1.5"
              style={{ backgroundColor: "#009FDA", borderRadius: "8px" }}
              onClick={() => setShowUploadModal(true)}
              id="btn_open_upload_document"
            >
              <i className="fa-solid fa-cloud-arrow-up"></i>
              <span>Ajouter</span>
            </button>
          )}
        </div>
      </div>

      {/* Category Pill Filters */}
      {showStats && <DocStats documents={documents} />}
      <div className="d-flex flex-wrap gap-2 mb-4">
        {categories.map((cat) => (
          <button
            key={cat}
            className={`btn btn-sm px-4 py-2 rounded-pill transition-all ${
              selectedCategory === cat 
                ? "bg-info text-white shadow-sm font-weight-bold border-info" 
                : "bg-white text-secondary border border-light hover:bg-light"
            }`}
            style={{ fontSize: "11px", letterSpacing: "0.3px" }}
            onClick={() => setSelectedCategory(cat)}
            id={`doc_category_pill_${cat}`}
          >
            {cat === "Tout" ? "Tous les fichiers" : cat}
          </button>
        ))}
      </div>

      <div className="flex-grow-1 overflow-y-auto pe-1" style={{ maxHeight: "calc(100vh - 350px)", minHeight: "400px" }}>
        <div className="row g-3 m-0">
          {filteredDocuments.length === 0 ? (
            <div className="text-center py-5 bg-white border border-light rounded-5 w-full shadow-sm">
              <div className="bg-light d-inline-flex p-4 rounded-circle mb-3">
                <i className="fa-solid fa-folder-open fa-3x text-secondary opacity-50"></i>
              </div>
              <h5 className="text-dark font-weight-bold mb-1">Aucune ressource trouvée</h5>
              <p className="text-secondary small mb-0 px-4">Affinez vos filtres ou vérifiez l'orthographe de votre recherche.</p>
            </div>
          ) : (
            filteredDocuments.map((doc) => (
              <div className={viewMode === "grid" ? "col-xl-4 col-lg-6 col-12" : "col-12"} key={doc.id} id={`document_card_${doc.id}`}>
                <DocumentCard
                  doc={doc}
                  onDownload={handleDownloadDocument}
                  onPreview={handlePreviewDocument}
                  onCopyLink={handleCopyLink}
                  onDelete={handleDeleteTrigger}
                  onViewVersions={handleViewVersions}
                  fileIconClass={getFileIconClass}
                  viewMode={viewMode}
                  isAdmin={isAdmin}
                  isRecent={recentDocIds.has(doc.id)}
                  onViewComments={setSelectedDocForComments}
                />
              </div>
            ))
          )}
        </div>
      </div>

      {/* Document Comments Panel Overlay */}
      {selectedDocForComments && (
        <div 
          className="position-fixed top-0 start-0 w-full h-full d-flex justify-content-end" 
          style={{ zIndex: 1200, pointerEvents: 'none' }}
        >
          <div 
            className="position-absolute top-0 start-0 w-full h-full bg-dark bg-opacity-25" 
            style={{ pointerEvents: 'auto' }}
            onClick={() => setSelectedDocForComments(null)}
          ></div>
          <div 
            className="position-relative h-full animate__animated animate__slideInRight animate__faster" 
            style={{ pointerEvents: 'auto', width: '400px', maxWidth: '100%' }}
          >
            <DocumentCommentsPanel 
              document={selectedDocForComments} 
              onClose={() => setSelectedDocForComments(null)} 
            />
          </div>
        </div>
      )}

      {/* --- POPUP MODAL: UPLOAD/ADD DOCUMENT (Coordinators & Admins) --- */}
      {showUploadModal && (
        <div className="position-fixed top-0 start-0 w-full h-full bg-dark bg-opacity-50 d-flex align-items-center justify-content-center p-2 py-3" style={{ zIndex: 1050, overflowY: "auto" }}>
          <div className="card border-0 p-3 p-md-4 w-full text-dark my-auto" style={{ maxWidth: "480px", maxHeight: "92vh", borderRadius: "16px", overflowY: "auto" }}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="font-weight-bold text-dark m-0" style={{ fontSize: "clamp(13px, 4.5vw, 16px)" }}>
                <i className="fa-solid fa-cloud-arrow-up text-info me-2"></i>Déposer un document de travail
              </h5>
              <button className="btn-close" onClick={() => setShowUploadModal(false)}></button>
            </div>
            
            <form onSubmit={handleUploadDocument} id="upload_document_form">
              <div className="mb-3">
                <label className="form-label text-dark small font-weight-bold">Fichier à téléverser</label>
                <div 
                  className={`border-2 border-dashed rounded-3 p-4 text-center cursor-pointer transition-all ${
                    selectedFile ? "border-success bg-success bg-opacity-5" : "border-light bg-light bg-opacity-50 hover:border-info"
                  }`}
                  onClick={() => document.getElementById("file_input_hidden")?.click()}
                  style={{ cursor: "pointer" }}
                >
                  <input 
                    type="file" 
                    id="file_input_hidden" 
                    className="d-none" 
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        const file = e.target.files[0];
                        setSelectedFile(file);
                        if (!docName) {
                          setDocName(file.name);
                        }
                      }
                    }}
                  />
                  {selectedFile ? (
                    <div>
                      <i className="fa-solid fa-file-circle-check text-success fa-2x mb-2"></i>
                      <p className="small mb-0 text-dark font-weight-bold">{selectedFile.name}</p>
                      <p className="text-secondary text-xxs mb-0">{(selectedFile.size / 1024).toFixed(1)} KB</p>
                    </div>
                  ) : (
                    <div>
                      <i className="fa-solid fa-cloud-arrow-up text-secondary fa-2x mb-2"></i>
                      <p className="small mb-0 text-secondary">Glissez un fichier ou cliquez pour parcourir</p>
                      <p className="text-secondary text-xxs mb-0">PDF, DOCX, XLSX, PNG (Max 50MB)</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="mb-3">
                <label className="form-label text-dark small font-weight-bold">Titre ou libellé de la ressource</label>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="ex: Guide de saisie des enquêtes"
                  value={docName}
                  onChange={(e) => setDocName(e.target.value)}
                  required
                  id="document_name_input"
                />
              </div>

              <div className="mb-3">
                <label className="form-label text-dark small font-weight-bold">Catégorie</label>
                <select 
                  className="form-select"
                  value={docCategory}
                  onChange={(e) => setDocCategory(e.target.value)}
                >
                  <option value="Formation">Formation / Guides</option>
                  <option value="Terrain">Terrain / Fiches</option>
                  <option value="Logistique">Logistique / Véhicules</option>
                  <option value="Rapports">Rapports d'activité</option>
                  <option value="Document de travail">Document de travail</option>
                </select>
              </div>

              <div className="mb-3">
                <label className="form-label text-dark small font-weight-bold">Description courte</label>
                <textarea 
                  className="form-control" 
                  rows={2}
                  placeholder="Expliquez brièvement l'utilité métier de ce fichier..."
                  value={docDesc}
                  onChange={(e) => setDocDesc(e.target.value)}
                  id="document_desc_textarea"
                />
              </div>

              {isUploading && (
                <div className="mb-3">
                  <div className="d-flex justify-content-between mb-1">
                    <span className="text-xs text-info">Téléversement en cours...</span>
                    <span className="text-xs text-info font-weight-bold">{uploadProgress}%</span>
                  </div>
                  <div className="progress" style={{ height: "6px" }}>
                    <div 
                      className="progress-bar progress-bar-striped progress-bar-animated bg-info" 
                      role="progressbar" 
                      style={{ width: `${uploadProgress}%` }}
                    ></div>
                  </div>
                </div>
              )}

              {uploadError && (
                <div className="alert alert-danger py-2 px-3 small mb-3">
                  <i className="fa-solid fa-triangle-exclamation me-2"></i>
                  {uploadError}
                </div>
              )}

              <div className="d-flex gap-2 justify-content-end mt-4">
                <button type="button" className="btn btn-light" onClick={() => setShowUploadModal(false)} disabled={isUploading}>Annuler</button>
                <button 
                  type="submit" 
                  className="btn btn-info text-white px-4 d-flex align-items-center gap-2" 
                  style={{ backgroundColor: "#009FDA" }} 
                  id="document_submit_btn"
                  disabled={isUploading || !selectedFile}
                >
                  {isUploading ? (
                    <>
                      <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                      <span>Envoi...</span>
                    </>
                  ) : (
                    <>
                      <i className="fa-solid fa-paper-plane"></i>
                      <span>Publier</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- POPUP MODAL: PDF PREVIEW --- */}
      {previewDoc && previewUrl && (
        <div className="position-fixed top-0 start-0 w-full h-full bg-dark bg-opacity-75 d-flex align-items-center justify-content-center px-3" style={{ zIndex: 1100 }}>
          <div className="card border-0 w-full text-dark bg-white shadow-lg overflow-hidden" style={{ maxWidth: "1000px", height: "90vh", borderRadius: "16px" }}>
            <div className="d-flex justify-content-between align-items-center px-4 py-3 bg-white border-bottom">
              <div className="d-flex align-items-center gap-3 overflow-hidden">
                <div className="p-2 bg-light rounded-2">
                  <i className="fa-solid fa-file-pdf text-danger fa-lg"></i>
                </div>
                <div className="text-truncate">
                  <h6 className="font-weight-bold text-dark m-0 text-truncate">{previewDoc.name}</h6>
                  <p className="text-secondary text-xxs mb-0">Prévisualisation du document institutionnel</p>
                </div>
              </div>
              <div className="d-flex gap-2">
                <button 
                  className="btn btn-outline-info btn-sm rounded-pill px-3 d-flex align-items-center gap-2" 
                  onClick={handleOpenFullscreen}
                  title="Ouvrir dans un nouvel onglet"
                >
                  <i className="fa-solid fa-up-right-from-square"></i>
                  <span className="d-none d-sm-inline">Plein écran</span>
                </button>
                <button 
                  className="btn btn-light btn-sm rounded-pill px-3 d-flex align-items-center gap-2" 
                  onClick={() => handleDownloadDocument(previewDoc)}
                >
                  <i className="fa-solid fa-download"></i>
                  <span className="d-none d-sm-inline">Télécharger</span>
                </button>
                <button className="btn-close ms-2" onClick={handleClosePreview}></button>
              </div>
            </div>
            
            <div className="flex-grow-1 bg-dark position-relative" style={{ minHeight: "300px" }}>
              {isPreviewLoading ? (
                <div className="position-absolute top-50 start-50 translate-middle text-center text-white">
                  <div className="spinner-border text-info mb-3" role="status"></div>
                  <h6 className="font-weight-light">Chargement du document...</h6>
                </div>
              ) : (
                <iframe 
                  src={`${previewUrl}#toolbar=0&navpanes=0`} 
                  className="w-full h-full border-0"
                  title={previewDoc.name}
                />
              )}
            </div>
            
            <div className="px-4 py-3 bg-light border-top d-flex justify-content-between align-items-center">
              <span className="text-secondary text-xxs">
                <i className="fa-solid fa-circle-info me-1"></i>
                L'aperçu peut varier selon les capacités de votre navigateur.
              </span>
              <button className="btn btn-secondary btn-sm px-4 rounded-pill" onClick={handleClosePreview}>Fermer</button>
            </div>
          </div>
        </div>
      )}
      {/* --- POPUP MODAL: DELETE CONFIRMATION (Admins only) --- */}
      {docToDelete && (
        <div className="position-fixed top-0 start-0 w-full h-full bg-dark bg-opacity-75 d-flex align-items-center justify-content-center px-3" style={{ zIndex: 1200 }}>
          <div className="card border-0 p-4 w-full text-dark bg-white shadow-lg" style={{ maxWidth: "420px", borderRadius: "24px" }}>
            <div className="text-center mb-4">
              <div className="bg-danger bg-opacity-10 d-inline-flex p-4 rounded-circle mb-4">
                <i className="fa-solid fa-triangle-exclamation fa-3x text-danger"></i>
              </div>
              <h4 className="font-weight-bold text-dark mb-2">Suppression Définitive</h4>
              <p className="text-secondary small px-3">
                Vous êtes sur le point de supprimer le document <strong className="text-dark">"{docToDelete.name}"</strong> de la base institutionnelle. Cette action est irréversible.
              </p>
            </div>
            
            <div className="d-flex flex-column gap-2">
              <button 
                className="btn btn-danger py-2.5 rounded-pill font-weight-bold d-flex align-items-center justify-content-center gap-2" 
                onClick={handleConfirmDelete}
                disabled={isDeleting}
              >
                {isDeleting ? (
                  <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                ) : (
                  <i className="fa-solid fa-trash-can"></i>
                )}
                Confirmer la suppression
              </button>
              <button 
                className="btn btn-light py-2.5 rounded-pill font-weight-bold" 
                onClick={() => setDocToDelete(null)}
                disabled={isDeleting}
              >
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Version History Modal */}
      {showVersionsModal && docForVersions && (
        <div className="position-fixed top-0 start-0 w-full h-full bg-dark bg-opacity-75 d-flex align-items-center justify-content-center p-2 py-3" style={{ zIndex: 1150, overflowY: "auto" }}>
          <div className="card border-0 w-full text-dark bg-white shadow-2xl my-auto" style={{ maxWidth: "800px", borderRadius: "28px", maxHeight: "92vh", overflowY: "auto" }}>
            <div className="modal-header border-0 p-4 bg-light d-flex align-items-center justify-content-between" style={{ borderTopLeftRadius: "28px", borderTopRightRadius: "28px" }}>
              <div>
                <h5 className="modal-title font-weight-bold text-dark mb-0">Historique des versions</h5>
                <p className="text-secondary text-xs mb-0">{docForVersions.name}</p>
              </div>
              <button type="button" className="btn-close shadow-none" onClick={() => setShowVersionsModal(false)}></button>
            </div>
            <div className="modal-body p-4 overflow-auto">
              <div className="row g-4">
                <div className={`col-lg-${isAdmin ? '7' : '12'}`}>
                  <div className="mb-3 d-flex align-items-center justify-content-between">
                    <span className="text-dark font-weight-bold small">Versions disponibles</span>
                    <span className="badge bg-primary bg-opacity-10 text-primary rounded-pill px-3">
                      {(docForVersions.versions?.length || 1)} version(s)
                    </span>
                  </div>
                  
                  <div className="version-list overflow-auto pe-2" style={{ maxHeight: "400px" }}>
                    {!docForVersions.versions || docForVersions.versions.length === 0 ? (
                      <div className="p-3 bg-light rounded-4 mb-2 border border-primary border-opacity-25 bg-primary bg-opacity-5">
                        <div className="d-flex justify-content-between align-items-center mb-1">
                          <span className="badge bg-primary text-white rounded-pill px-2">v1 (Actuelle)</span>
                          <span className="text-secondary text-xxs">{new Date(docForVersions.createdAt).toLocaleDateString()}</span>
                        </div>
                        <p className="text-dark small font-weight-medium mb-1">Version initiale</p>
                        <div className="d-flex justify-content-between align-items-center">
                          <span className="text-secondary text-xxs">Par {docForVersions.authorName}</span>
                          <button className="btn btn-link btn-sm text-info p-0 text-decoration-none" onClick={() => window.open(docForVersions.fileUrl, "_blank")}>
                            <i className="fa-solid fa-download me-1"></i>Télécharger
                          </button>
                        </div>
                      </div>
                    ) : (
                      [...docForVersions.versions].reverse().map((v, idx) => (
                        <div 
                          key={v.id} 
                          className={`p-3 rounded-4 mb-3 border ${idx === 0 ? 'border-primary border-opacity-25 bg-primary bg-opacity-5' : 'bg-light border-transparent shadow-sm'}`}
                        >
                          <div className="d-flex justify-content-between align-items-center mb-2">
                            <span className={`badge ${idx === 0 ? 'bg-primary' : 'bg-secondary'} text-white rounded-pill px-2`}>
                              v{v.versionNumber} {idx === 0 && "(Actuelle)"}
                            </span>
                            <span className="text-secondary text-xxs">{new Date(v.uploadedAt).toLocaleDateString()}</span>
                          </div>
                          <p className="text-dark small font-weight-bold mb-1">{v.changeLog || "Mise à jour du document"}</p>
                          <div className="d-flex justify-content-between align-items-center mt-2 pt-2 border-top border-light border-opacity-50">
                            <span className="text-secondary text-xxs">Par {v.authorName}</span>
                            <button className="btn btn-link btn-sm text-info p-0 text-decoration-none font-weight-bold" onClick={() => window.open(v.fileUrl, "_blank")}>
                              <i className="fa-solid fa-download me-1"></i>Télécharger
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
                
                {isAdmin && (
                  <div className="col-lg-5">
                    <div className="bg-light p-4 rounded-4 h-100">
                      <h6 className="font-weight-bold text-dark mb-3">Publier une mise à jour</h6>
                      
                      <div className="mb-4">
                        <label className="form-label text-secondary text-xxs font-weight-bold text-uppercase">Nouveau fichier</label>
                        <div 
                          className={`border-2 border-dashed rounded-4 p-4 text-center cursor-pointer transition-all ${selectedVersionFile ? 'bg-white border-success border-opacity-50' : 'bg-white hover:bg-light border-secondary border-opacity-25'}`}
                          onClick={() => document.getElementById('version-file-input')?.click()}
                        >
                          <input 
                            type="file" 
                            id="version-file-input" 
                            className="d-none" 
                            onChange={handleVersionFileUpload}
                          />
                          {selectedVersionFile ? (
                            <div>
                              <i className="fa-solid fa-file-circle-check text-success fa-2x mb-2"></i>
                              <p className="small text-dark font-weight-bold mb-0 text-truncate">{selectedVersionFile.name}</p>
                              <span className="text-xxs text-secondary">{(selectedVersionFile.size / 1024).toFixed(1)} KB</span>
                            </div>
                          ) : (
                            <div>
                              <i className="fa-solid fa-cloud-arrow-up text-primary fa-2x mb-2"></i>
                              <p className="small text-secondary mb-0">Sélectionner la nouvelle version</p>
                              <span className="text-xxs text-muted mt-1 d-block">PDF, DOC, XLS...</span>
                            </div>
                          )}
                        </div>
                      </div>
                      
                      <div className="mb-4">
                        <label className="form-label text-secondary text-xxs font-weight-bold text-uppercase">Notes de modification</label>
                        <textarea 
                          className="form-control rounded-3 small shadow-none border-0 bg-white" 
                          rows={4} 
                          placeholder="Décrivez les changements apportés dans cette version..."
                          value={versionChangeLog}
                          onChange={(e) => setVersionChangeLog(e.target.value)}
                        ></textarea>
                      </div>
                      
                      <button 
                        className="btn btn-primary w-full rounded-pill py-2.5 font-weight-bold shadow-sm" 
                        disabled={!selectedVersionFile || isUploadingVersion}
                        onClick={submitNewVersion}
                      >
                        {isUploadingVersion ? (
                          <><span className="spinner-border spinner-border-sm me-2"></span>Téléversement...</>
                        ) : (
                          <><i className="fa-solid fa-paper-plane me-2"></i>Publier v{(docForVersions.currentVersionNumber || 1) + 1}</>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
