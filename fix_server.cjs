const fs = require('fs');

let content = fs.readFileSync('server.ts', 'utf8');

if (!content.includes('import multer')) {
  content = content.replace(
    'import express from "express";',
    'import express from "express";\nimport multer from "multer";\nimport fsSync from "fs";'
  );
  
  const uploadLogic = `
// Multer setup for file uploads
const uploadDir = path.join(process.cwd(), "uploads");
if (!fsSync.existsSync(uploadDir)) {
  fsSync.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir)
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
    cb(null, uniqueSuffix + '-' + file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_'))
  }
})
const upload = multer({ storage: storage, limits: { fileSize: 50 * 1024 * 1024 } })

app.post("/api/upload", upload.single("file"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "Aucun fichier n'a été uploadé." });
  }
  const fileUrl = \`/uploads/\${req.file.filename}\`;
  return res.json({ fileUrl });
});

// Serve uploads statically
app.use("/uploads", express.static(uploadDir));
`;

  content = content.replace(
    'app.use(express.json());',
    'app.use(express.json());\n' + uploadLogic
  );

  fs.writeFileSync('server.ts', content);
  console.log('Server updated with multer!');
}
