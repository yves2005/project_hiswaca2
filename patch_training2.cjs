const fs = require('fs');
let content = fs.readFileSync('src/components/TrainingSection.tsx', 'utf8');

// Reduce lateral margins on cards
content = content.replace(/className="card border-0 shadow-sm p-3 p-md-4/g, 'className="card border-0 shadow-sm p-2 p-md-4');
content = content.replace(/className="card border-0 shadow-sm p-3 h-100/g, 'className="card border-0 shadow-sm p-2 p-md-3 h-100');
content = content.replace(/className="card border-0 shadow-sm p-4/g, 'className="card border-0 shadow-sm p-3 p-md-4');
content = content.replace(/className="p-4 p-md-5 d-flex/g, 'className="p-3 p-md-5 d-flex');

// Grid gaps
content = content.replace(/className="row g-4"/g, 'className="row g-3 g-md-4"');
content = content.replace(/className="row g-3"/g, 'className="row g-2 g-md-3"');

fs.writeFileSync('src/components/TrainingSection.tsx', content);
console.log("Patched TrainingSection spacing");
