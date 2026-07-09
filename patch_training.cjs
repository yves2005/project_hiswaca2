const fs = require('fs');
let content = fs.readFileSync('src/components/TrainingSection.tsx', 'utf8');

// Subtabs
content = content.replace(
  'd-flex flex-row gap-2',
  'd-flex flex-column flex-sm-row gap-2'
);

// Results card inner wrapper
content = content.replace(
  '<div className="d-flex align-items-center gap-4">',
  '<div className="d-flex flex-column flex-sm-row align-items-center text-center text-sm-start gap-3 gap-sm-4">'
);

// Hero Header buttons (diplome button)
content = content.replace(
  'mt-2.5 px-3 py-1',
  'mt-2.5 px-3 py-1 w-100' // Ensure button looks good
);

// Active Guide Viewer header
content = content.replace(
  'd-flex align-items-center gap-3 border-bottom pb-3.5 mb-4',
  'd-flex flex-column flex-sm-row align-items-start align-items-sm-center text-center text-sm-start gap-3 border-bottom pb-3.5 mb-4'
);

// Update file
fs.writeFileSync('src/components/TrainingSection.tsx', content);
console.log("Patched TrainingSection");
