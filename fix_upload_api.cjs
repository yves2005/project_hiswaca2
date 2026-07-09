const fs = require('fs');

let content = fs.readFileSync('src/components/DocumentsSection.tsx', 'utf8');

const oldHandleUpload = `    try {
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
    }`;

const newHandleUpload = `    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      // Simulate progress for UI (since fetch doesn't have native upload progress)
      let progress = 0;
      const progressInterval = setInterval(() => {
        progress += 15;
        if (progress > 90) progress = 90;
        setUploadProgress(progress);
      }, 300);

      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData
      });

      clearInterval(progressInterval);
      setUploadProgress(100);

      if (!response.ok) {
        throw new Error("Upload failed on server");
      }

      const { fileUrl } = await response.json();

      const newDoc: DocumentMeta = {
        id: fileId,
        name: nameWithExt,
        category: docCategory,
        fileUrl: fileUrl,
        fileSize: selectedFile.size,
        fileType: type,
        authorId: user.uid,
        authorName: user.name,
        teamId: user.teamId || "global",
        createdAt: new Date().toISOString(),
        description: docDesc,
      };

      await dbService.addDocument(newDoc);
      toast.success("Le document a été publié dans la base institutionnelle.");
      setShowUploadModal(false);
      setDocName("");
      setDocDesc("");
      setSelectedFile(null);
      setUploadProgress(0);
    } catch (err) {
      console.warn("Upload error:", err);
      toast.error("Erreur lors de l'envoi au serveur.");
    } finally {
      setIsUploading(false);
    }`;

content = content.replace(oldHandleUpload, newHandleUpload);
fs.writeFileSync('src/components/DocumentsSection.tsx', content);
console.log('Documents section updated to use /api/upload');
