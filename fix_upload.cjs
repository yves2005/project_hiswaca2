const fs = require('fs');

let content = fs.readFileSync('src/components/DocumentsSection.tsx', 'utf8');

// 1. Add imports
if (!content.includes('import { getStorage')) {
  content = content.replace(
    'import { DocumentCard } from "./DocumentCard";',
    'import { DocumentCard } from "./DocumentCard";\nimport { getStorage, ref, uploadBytesResumable, getDownloadURL } from "firebase/storage";\nimport { toast } from "sonner";'
  );
}

// 2. Add state variables
content = content.replace(
  'const [simulatedSize, setSimulatedSize] = React.useState<number>(1500000);',
  'const [selectedFile, setSelectedFile] = React.useState<File | null>(null);\n  const [uploadProgress, setUploadProgress] = React.useState(0);\n  const [isUploading, setIsUploading] = React.useState(false);'
);

// 3. Update handleUploadDocument
const oldHandleUpload = `  // Handle fake upload submission
  const handleUploadDocument = async (e: React.FormEvent) => {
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
      authorName: user.name,
      teamId: user.teamId || "global",
      createdAt: new Date().toISOString(),
      description: docDesc,
    };

    try {
      await dbService.addDocument(newDoc);
      toast.success("Le document a été publié dans la base institutionnelle.");
      setShowUploadModal(false);
      setDocName("");
      setDocDesc("");
    } catch (err) {
      toast.error("Échec de la publication du document.");
    }
  };`;

const newHandleUpload = `  // Handle actual upload to Firebase Storage
  const handleUploadDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAuthorizedToUpload) return;
    if (!docName.trim()) return;
    if (!selectedFile) {
      toast.error("Veuillez sélectionner un fichier à envoyer.");
      return;
    }
    
    if (selectedFile.size > 50 * 1024 * 1024) {
      toast.error("Le fichier dépasse la limite autorisée de 50 Mo.");
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);

    let nameWithExt = docName.trim();
    const fileExt = selectedFile.name.split('.').pop();
    if (!nameWithExt.includes(".") && fileExt) {
      nameWithExt += "." + fileExt;
    }

    const type = nameWithExt.split(".").pop() || "pdf";
    const fileId = "doc_" + Math.random().toString(36).substr(2, 9);

    try {
      const storage = getStorage();
      const storageRef = ref(storage, "documents/" + fileId + "_" + nameWithExt);
      const uploadTask = uploadBytesResumable(storageRef, selectedFile);

      uploadTask.on('state_changed', 
        (snapshot) => {
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          setUploadProgress(progress);
        }, 
        (error) => {
          console.warn("Storage upload error:", error);
          toast.error("Erreur lors de l'envoi au serveur de stockage.");
          setIsUploading(false);
        }, 
        async () => {
          const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
          const newDoc: DocumentMeta = {
            id: fileId,
            name: nameWithExt,
            category: docCategory,
            fileUrl: downloadURL,
            fileSize: selectedFile.size,
            fileType: type,
            authorId: user.uid,
            authorName: user.name,
            teamId: user.teamId || "global",
            createdAt: new Date().toISOString(),
            description: docDesc,
          };

          try {
            await dbService.addDocument(newDoc);
            toast.success("Le document a été publié dans la base institutionnelle.");
            setShowUploadModal(false);
            setDocName("");
            setDocDesc("");
            setSelectedFile(null);
            setUploadProgress(0);
          } catch (err) {
            toast.error("Échec de la publication du document.");
          } finally {
            setIsUploading(false);
          }
        }
      );
    } catch (err) {
      toast.error("Erreur d'initialisation du stockage.");
      setIsUploading(false);
    }
  };`;

content = content.replace(oldHandleUpload, newHandleUpload);

// 4. Update the form UI to include the file input and progress bar, and remove the simulated size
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
                <label className="form-label text-dark small font-weight-bold">Fichier (Max 50 Mo)</label>
                <input 
                  type="file" 
                  className="form-control" 
                  onChange={(e) => setSelectedFile(e.target.files ? e.target.files[0] : null)}
                  required
                  disabled={isUploading}
                  id="document_file_input"
                />
              </div>

              <div className="mb-3">
                <label className="form-label text-dark small font-weight-bold">Nom (optionnel, sans extension)</label>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="ex: Guide_Saisie_Enqueteurs"
                  value={docName}
                  onChange={(e) => setDocName(e.target.value)}
                  disabled={isUploading}
                  id="document_name_input"
                />
              </div>

              <div className="row g-2 mb-3">
                <div className="col-12">
                  <label className="form-label text-dark small font-weight-bold">Catégorie</label>
                  <select 
                    className="form-select"
                    value={docCategory}
                    onChange={(e) => setDocCategory(e.target.value)}
                    disabled={isUploading}
                  >
                    <option value="Formation">Formation / Guides</option>
                    <option value="Terrain">Terrain / Fiches</option>
                    <option value="Logistique">Logistique / Véhicules</option>
                    <option value="Rapports">Rapports d'activité</option>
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
                  disabled={isUploading}
                  id="document_desc_textarea"
                />
              </div>
              {isUploading && (
                <div className="progress mb-3" style={{ height: "10px" }}>
                  <div className="progress-bar progress-bar-striped progress-bar-animated bg-info" role="progressbar" style={{ width: \`\${uploadProgress}%\` }}></div>
                </div>
              )}
              <div className="d-flex gap-2 justify-content-end">
                <button type="button" className="btn btn-light" onClick={() => setShowUploadModal(false)} disabled={isUploading}>Annuler</button>
                <button type="submit" className="btn btn-info text-white" style={{ backgroundColor: "#009FDA" }} disabled={isUploading || !selectedFile} id="document_submit_btn">
                  {isUploading ? "Envoi en cours..." : "Déposer la ressource"}
                </button>
              </div>
            </form>`;

content = content.replace(oldForm, newForm);

fs.writeFileSync('src/components/DocumentsSection.tsx', content);
console.log('Update complete!');
