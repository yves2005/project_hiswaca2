const fs = require('fs');
const path = require('path');

const targetFile = 'src/components/DocumentsSection.tsx';
let content = fs.readFileSync(targetFile, 'utf8');

// 1. Update imports
content = content.replace(
  'import React, { useState, useEffect } from "react";\nimport { useAuth } from "../hooks/useAuth";\nimport { dbService } from "../services/db";\nimport { DocumentMeta } from "../types";',
  'import React, { useState, useEffect } from "react";\nimport { useAuth } from "../hooks/useAuth";\nimport { dbService } from "../services/db";\nimport { DocumentMeta } from "../types";\nimport { toast } from "sonner";'
);

// 2. Update states
content = content.replace(
  '  const [docDesc, setDocDesc] = useState("");\n  const [simulatedSize, setSimulatedSize] = useState<number>(1450000); // Default 1.45MB\n  const categories = ["Tout", "Formation", "Terrain", "Logistique", "Rapports"];',
  '  const [docDesc, setDocDesc] = useState("");\n  const [selectedFile, setSelectedFile] = useState<File | null>(null);\n  const [isUploading, setIsUploading] = useState(false);\n  const [uploadProgress, setUploadProgress] = useState(0);\n  const categories = ["Tout", "Formation", "Terrain", "Logistique", "Rapports"];'
);

// 3. Update handleUploadDocument
const oldHandleUpload = `  const handleUploadDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAuthorizedToUpload) return;
    if (!docName.trim()) return;

    // Sanitize extension
    let nameWithExt = docName.trim();
    if (!nameWithExt.includes(".")) {
      nameWithExt += ".pdf";
    }

    const type = nameWithExt.split(".").pop() || "pdf";

    const newDoc: DocumentMeta = {
      id: "doc_" + Math.random().toString(36).substr(2, 9),
      name: nameWithExt,
      category: docCategory,
      fileUrl: "#", // Real Cloud Storage Link in production
      fileSize: simulatedSize,
      fileType: type,
      authorId: user.uid,
      authorName: \`\${user.firstName} \${user.lastName}\`,
      teamId: user.teamId,
      createdAt: new Date().toISOString(),
      commentsCount: 0,
      description: docDesc.trim()
    };

    try {
      await dbService.addDocument(newDoc);
      // Log Action
      await dbService.logAction(user.uid, \`\${user.firstName} \${user.lastName}\`, user.role, "TELEVERSEMENT_DOCUMENT", \`Téléversement du document : "\${newDoc.name}" [Catégorie : \${newDoc.category}]\`);
      
      fetchDocuments();
      
      // Reset & close
      setDocName("");
      setDocCategory("Formation");
      setDocDesc("");
      setShowUploadModal(false);
    } catch (err) {
      console.warn("Error adding document metadata:", err);
    }
  };`;

const newHandleUpload = `  // Handle real upload submission
  const handleUploadDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAuthorizedToUpload) return;
    if (!selectedFile) {
      toast.error("Veuillez sélectionner un fichier.");
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);

    const fileId = "doc_" + Math.random().toString(36).substr(2, 9);
    const nameWithExt = docName.trim() || selectedFile.name;
    const type = nameWithExt.split(".").pop() || "pdf";

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      // Simulate progress for UX (since fetch doesn't have native upload progress)
      let progress = 0;
      const progressInterval = setInterval(() => {
        progress += 5;
        if (progress > 90) progress = 90;
        setUploadProgress(progress);
      }, 200);

      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData
      });

      clearInterval(progressInterval);

      if (!response.ok) {
        throw new Error("Erreur serveur lors de l'upload");
      }

      const { fileUrl } = await response.json();
      setUploadProgress(100);

      const newDoc: DocumentMeta = {
        id: fileId,
        name: nameWithExt,
        category: docCategory,
        fileUrl: fileUrl,
        fileSize: selectedFile.size,
        fileType: type,
        authorId: user.uid,
        authorName: \`\${user.firstName} \${user.lastName}\`,
        teamId: user.teamId || "global",
        createdAt: new Date().toISOString(),
        description: docDesc.trim() || "Aucune description fournie."
      };

      await dbService.addDocument(newDoc);

      // Log Action
      await dbService.logAction(
        user.uid, 
        \`\${user.firstName} \${user.lastName}\`, 
        user.role, 
        "TELEVERSEMENT_DOCUMENT", 
        \`Téléversement du document : "\${newDoc.name}"\`
      );

      toast.success("Document publié avec succès.");
      fetchDocuments();
      
      // Reset & close
      setDocName("");
      setDocDesc("");
      setSelectedFile(null);
      setShowUploadModal(false);
    } catch (err) {
      console.error("Upload error:", err);
      toast.error("Échec du téléversement du document.");
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };`;

// Note: Using a more robust regex-like replacement if exact string match fails
if (content.includes('const handleUploadDocument = async (e: React.FormEvent) =>')) {
    // Find the end of the function (rough estimation by looking for fetchDocuments)
    const startIndex = content.indexOf('const handleUploadDocument = async (e: React.FormEvent) =>');
    const endIndex = content.indexOf('  };', startIndex) + 4;
    
    // Check if the content between them matches the structure we expect
    const oldSegment = content.substring(startIndex, endIndex);
    content = content.replace(oldSegment, newHandleUpload);
}

// 4. Update Modal Form
const oldForm = `<form onSubmit={handleUploadDocument} id="upload_document_form">
              <div className="mb-3">
                <label className="form-label text-dark small font-weight-bold">Nom complet du fichier (avec extension)</label>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="ex: Guide_Saisie_Enqueteurs.pdf"
                  value={docName}
                  onChange={(e) => setDocName(e.target.value)}
                  required
                  id="document_name_input"
                />
              </div>
              <div className="row g-2 mb-3">
                <div className="col-6">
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
                  </select>
                </div>
                <div className="col-6">
                  <label className="form-label text-dark small font-weight-bold">Taille (Octets simulés)</label>
                  <select 
                    className="form-select"
                    value={simulatedSize}
                    onChange={(e) => setSimulatedSize(Number(e.target.value))}
                  >
                    <option value={750000}>750 KB</option>
                    <option value={1500000}>1.5 MB</option>
                    <option value={4200000}>4.2 MB</option>
                    <option value={12500000}>12.5 MB</option>
                  </select>
                </div>
              </div>
              <div className="mb-4">
                <label className="form-label text-dark small font-weight-bold">Description courte</label>
                <textarea 
                  className="form-control" 
                  rows={3}
                  placeholder="Expliquez brièvement l'utilité métier de ce fichier..."
                  value={docDesc}
                  onChange={(e) => setDocDesc(e.target.value)}
                  id="document_desc_textarea"
                />
              </div>
              <div className="d-flex gap-2 justify-content-end">
                <button type="button" className="btn btn-light" onClick={() => setShowUploadModal(false)}>Annuler</button>
                <button type="submit" className="btn btn-info text-white" style={{ backgroundColor: "#009FDA" }} id="document_submit_btn">Déposer la ressource</button>
              </div>
            </form>`;

const newForm = `<form onSubmit={handleUploadDocument} id="upload_document_form">
              <div className="mb-3">
                <label className="form-label text-dark small font-weight-bold">Fichier à téléverser</label>
                <div 
                  className={\`border-2 border-dashed rounded-3 p-4 text-center cursor-pointer transition-all \${
                    selectedFile ? "border-info bg-info bg-opacity-10" : "border-light hover:bg-light"
                  }\`}
                  onClick={() => document.getElementById("file_input_hidden")?.click()}
                >
                  <i className={\`fa-solid \${selectedFile ? "fa-file-circle-check text-info" : "fa-cloud-arrow-up text-secondary"} fa-2x mb-2\`}></i>
                  <p className="small mb-0 text-dark">
                    {selectedFile ? (
                      <strong>{selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)</strong>
                    ) : (
                      "Cliquez ou glissez un fichier ici"
                    )}
                  </p>
                  <input 
                    type="file" 
                    id="file_input_hidden" 
                    className="d-none" 
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setSelectedFile(file);
                        if (!docName) setDocName(file.name);
                      }
                    }}
                  />
                </div>
              </div>
              <div className="mb-3">
                <label className="form-label text-dark small font-weight-bold">Nom d'affichage (Optionnel)</label>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="ex: Guide_Saisie_Enqueteurs.pdf"
                  value={docName}
                  onChange={(e) => setDocName(e.target.value)}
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
                </select>
              </div>
              <div className="mb-4">
                <label className="form-label text-dark small font-weight-bold">Description courte</label>
                <textarea 
                  className="form-control" 
                  rows={3}
                  placeholder="Expliquez brièvement l'utilité métier de ce fichier..."
                  value={docDesc}
                  onChange={(e) => setDocDesc(e.target.value)}
                  id="document_desc_textarea"
                />
              </div>
              {isUploading && (
                <div className="mb-4">
                  <div className="d-flex justify-content-between mb-1">
                    <span className="text-xxs text-info font-weight-bold">Téléversement en cours...</span>
                    <span className="text-xxs text-info font-weight-bold">{Math.round(uploadProgress)}%</span>
                  </div>
                  <div className="progress" style={{ height: "6px", borderRadius: "3px" }}>
                    <div 
                      className="progress-bar bg-info progress-bar-striped progress-bar-animated" 
                      role="progressbar" 
                      style={{ width: \`\${uploadProgress}%\` }}
                    ></div>
                  </div>
                </div>
              )}
              <div className="d-flex gap-2 justify-content-end">
                <button type="button" className="btn btn-light" onClick={() => setShowUploadModal(false)} disabled={isUploading}>Annuler</button>
                <button 
                  type="submit" 
                  className="btn btn-info text-white px-4" 
                  style={{ backgroundColor: "#009FDA" }} 
                  id="document_submit_btn"
                  disabled={isUploading}
                >
                  {isUploading ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2"></span>
                      Envoi...
                    </>
                  ) : (
                    "Déposer la ressource"
                  )}
                </button>
              </div>
            </form>`;

if (content.includes('<form onSubmit={handleUploadDocument} id="upload_document_form">')) {
    const startIndex = content.indexOf('<form onSubmit={handleUploadDocument} id="upload_document_form">');
    const endIndex = content.indexOf('</form>', startIndex) + 7;
    const oldSegment = content.substring(startIndex, endIndex);
    content = content.replace(oldSegment, newForm);
}

fs.writeFileSync(targetFile, content);
console.log('Successfully updated DocumentsSection.tsx');
