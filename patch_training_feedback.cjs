const fs = require('fs');
let content = fs.readFileSync('src/components/TrainingSection.tsx', 'utf8');

// Fix feedback titles on mobile
content = content.replace(
  'className="d-flex justify-content-between align-items-center mb-2 border-bottom pb-2"',
  'className="d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2 mb-2 border-bottom pb-2"'
);

fs.writeFileSync('src/components/TrainingSection.tsx', content);
console.log("Patched TrainingSection feedback");
