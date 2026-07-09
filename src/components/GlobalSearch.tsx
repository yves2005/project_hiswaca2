import { useState, useEffect, useRef } from "react";
import { dbService } from "../services/db";
import { Announcement, DocumentMeta, UserProfile, SurveyRecord } from "../types";

interface SearchResult {
  id: string;
  type: "announcement" | "document" | "user" | "survey";
  title: string;
  subtitle: string;
  tab: string;
  icon: string;
  color: string;
}

interface GlobalSearchProps {
  setActiveTab: (tab: string) => void;
  isOpen: boolean;
  onClose: () => void;
}

export default function GlobalSearch({ setActiveTab, isOpen, onClose }: GlobalSearchProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Close on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
      // Focus input when opened
      setTimeout(() => inputRef.current?.focus(), 100);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }

    const performSearch = async () => {
      setIsLoading(true);
      try {
        const q = query.toLowerCase().trim();
        
        // Fetch all searchable data concurrently
        const [announcements, documents, users, surveys] = await Promise.all([
          dbService.getAnnouncements(),
          dbService.getDocuments(),
          dbService.getAllUsers(),
          dbService.getSurveys()
        ]);

        const searchResults: SearchResult[] = [];

        // Search Announcements
        announcements.forEach(ann => {
          if (ann.title.toLowerCase().includes(q) || ann.content.toLowerCase().includes(q)) {
            searchResults.push({
              id: ann.id,
              type: "announcement",
              title: ann.title,
              subtitle: `Annonce by ${ann.authorName}`,
              tab: "announcements",
              icon: "fa-bullhorn",
              color: "text-primary"
            });
          }
        });

        // Search Documents
        documents.forEach(doc => {
          if (doc.name.toLowerCase().includes(q) || (doc.description && doc.description.toLowerCase().includes(q))) {
            searchResults.push({
              id: doc.id,
              type: "document",
              title: doc.name,
              subtitle: `Fichier • ${doc.category}`,
              tab: "documents",
              icon: "fa-folder",
              color: "text-warning"
            });
          }
        });

        // Search Users
        users.forEach(user => {
          const fullName = `${user.firstName} ${user.lastName}`.toLowerCase();
          if (fullName.includes(q) || user.email.toLowerCase().includes(q) || user.role.toLowerCase().includes(q)) {
            searchResults.push({
              id: user.uid,
              type: "user",
              title: `${user.firstName} ${user.lastName}`,
              subtitle: `Membre • ${user.role}`,
              tab: "members",
              icon: "fa-user",
              color: "text-success"
            });
          }
        });

        // Search Surveys
        surveys.forEach(survey => {
          if (survey.district.toLowerCase().includes(q) || survey.investigatorName.toLowerCase().includes(q)) {
            searchResults.push({
              id: survey.id,
              type: "survey",
              title: `Enquête: ${survey.district}`,
              subtitle: `Agent: ${survey.investigatorName} • Statut: ${survey.status}`,
              tab: "surveys",
              icon: "fa-poll",
              color: "text-info"
            });
          }
        });

        setResults(searchResults.slice(0, 15)); // Limit to 15 results
      } catch (error) {
        console.warn("Erreur de recherche:", error);
      } finally {
        setIsLoading(false);
      }
    };

    // Debounce search
    const timeoutId = setTimeout(performSearch, 300);
    return () => clearTimeout(timeoutId);
  }, [query]);

  if (!isOpen) return null;

  return (
    <div className="modal d-block" tabIndex={-1} style={{ backgroundColor: "rgba(0,0,0,0.5)", zIndex: 1050 }}>
      <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
        <div className="modal-content shadow-lg border-0" style={{ borderRadius: "16px", overflow: "hidden" }}>
          <div className="modal-header border-0 pb-0 pt-4 px-4 bg-white d-flex align-items-center">
            <div className="input-group input-group-lg border rounded-pill overflow-hidden shadow-sm">
              <span className="input-group-text bg-white border-0 ps-4">
                <i className="fa-solid fa-search text-secondary"></i>
              </span>
              <input
                ref={inputRef}
                type="text"
                className="form-control border-0 shadow-none bg-white"
                placeholder="Rechercher annonces, documents, membres..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {query && (
                <button 
                  className="btn btn-link text-secondary text-decoration-none border-0" 
                  onClick={() => setQuery("")}
                >
                  <i className="fa-solid fa-xmark"></i>
                </button>
              )}
            </div>
          </div>
          
          <div className="modal-body px-4 py-4" style={{ minHeight: "300px" }}>
            {isLoading ? (
              <div className="text-center text-muted my-5">
                <div className="spinner-border spinner-border-sm me-2"></div>
                Recherche en cours...
              </div>
            ) : results.length > 0 ? (
              <div className="list-group list-group-flush border-0">
                {results.map(result => (
                  <button
                    key={result.id + result.type}
                    className="list-group-item list-group-item-action border-0 d-flex align-items-center gap-3 py-3 rounded mb-1 hover-bg-light transition-all"
                    onClick={() => {
                      setActiveTab(result.tab);
                      onClose();
                    }}
                  >
                    <div className={`rounded-circle d-flex align-items-center justify-content-center bg-light ${result.color}`} style={{ width: "40px", height: "40px" }}>
                      <i className={`fa-solid ${result.icon}`}></i>
                    </div>
                    <div>
                      <h6 className="mb-0 font-weight-bold text-dark">{result.title}</h6>
                      <small className="text-muted">{result.subtitle}</small>
                    </div>
                    <i className="fa-solid fa-chevron-right ms-auto text-light" style={{ fontSize: "10px" }}></i>
                  </button>
                ))}
              </div>
            ) : query.trim() !== "" ? (
              <div className="text-center text-muted my-5">
                <i className="fa-solid fa-ghost fa-2x mb-3 text-light"></i>
                <p>Aucun résultat trouvé pour "{query}".</p>
              </div>
            ) : (
              <div className="text-center text-muted my-5">
                <i className="fa-solid fa-keyboard fa-2x mb-3 text-light"></i>
                <p>Commencez à taper pour rechercher dans toute la plateforme.</p>
              </div>
            )}
          </div>
          
          <div className="modal-footer border-top px-4 py-3 bg-light d-flex justify-content-between">
            <small className="text-muted"><kbd className="bg-secondary text-white">Esc</kbd> pour fermer</small>
            <button className="btn btn-outline-secondary btn-sm rounded-pill px-3" onClick={onClose}>
              Fermer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
