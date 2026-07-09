const fs = require('fs');
let content = fs.readFileSync('src/components/SurveysSection.tsx', 'utf8');

const oldStr = '<div className="bg-light p-1 d-flex align-items-center gap-1 shadow-xs border overflow-x-auto" style={{ borderRadius: "12px", whiteSpace: "nowrap" }}>';
const newStr = '<div className="bg-light p-1 flex-wrap d-flex align-items-center gap-1 shadow-xs border" style={{ borderRadius: "12px" }}>';

content = content.replace(oldStr, newStr);

// Now for each button inside this section, add flex-grow-1 and justify-content-center
content = content.replace(
  /className=\{`btn btn-xs px-3 py-1.5 font-weight-semibold transition-all d-flex align-items-center gap-1.5`\}/g,
  'className={`btn btn-xs px-3 py-1.5 font-weight-semibold transition-all d-flex align-items-center justify-content-center gap-1.5 flex-grow-1`}'
);

fs.writeFileSync('src/components/SurveysSection.tsx', content);
console.log("Patched tab nav");
