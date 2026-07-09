const fs = require('fs');
let content = fs.readFileSync('src/components/SurveysSection.tsx', 'utf8');

// Reduce lateral margins on cards
content = content.replace(/className="card border-0 shadow-sm p-3 p-md-4/g, 'className="card border-0 shadow-sm p-2 p-md-4');
content = content.replace(/className="card border-0 shadow-sm p-3 h-100/g, 'className="card border-0 shadow-sm p-2 p-md-3 h-100');

// Grid gaps
content = content.replace(/className="row g-4"/g, 'className="row g-3 g-md-4"');
content = content.replace(/className="row g-3"/g, 'className="row g-2 g-md-3"');

// Fix mobile survey cards to hide secondary data on small screens
const oldCard = `<div className="text-center">
                           <div className="text-muted text-xxs mb-1">Refus</div>
                           <div className="font-mono font-weight-bold text-danger text-sm">{s.refusalsCount}</div>
                         </div>`;
const newCard = `<div className="text-center d-none d-sm-block">
                           <div className="text-muted text-xxs mb-1">Refus</div>
                           <div className="font-mono font-weight-bold text-danger text-sm">{s.refusalsCount}</div>
                         </div>`;
content = content.replace(oldCard, newCard);

// Hide investigator date on very small screens
const oldDate = `<div className="text-muted text-xxs">le {new Date(s.createdAt).toLocaleDateString("fr-FR")}</div>`;
const newDate = `<div className="text-muted text-xxs d-none d-sm-block">le {new Date(s.createdAt).toLocaleDateString("fr-FR")}</div>`;
content = content.replace(oldDate, newDate);

// Fix progress bar overflow issue
const oldProgress = `<div className="progress position-relative shadow-none" style={{ height: "14px", borderRadius: "12px", backgroundColor: "#F1F5F9" }}>`;
const newProgress = `<div className="progress position-relative shadow-none overflow-hidden" style={{ height: "14px", borderRadius: "12px", backgroundColor: "#F1F5F9", width: "100%" }}>`;
content = content.replace(oldProgress, newProgress);

// And the other progress bar
const oldProgress2 = `<div className="progress" style={{ height: "6px" }}>`;
const newProgress2 = `<div className="progress overflow-hidden" style={{ height: "6px", width: "100%" }}>`;
content = content.replace(oldProgress2, newProgress2);

fs.writeFileSync('src/components/SurveysSection.tsx', content);
console.log("Patched SurveysSection.");
