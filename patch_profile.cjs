const fs = require('fs');
let content = fs.readFileSync('src/components/ProfileSection.tsx', 'utf8');

// Reduce lateral margins on cards
content = content.replace(/className="card-body p-4/g, 'className="card-body p-3 p-md-4');

// Grid gaps
content = content.replace(/className="row g-4"/g, 'className="row g-3 g-md-4"');
content = content.replace(/className="row g-3 mb-3"/g, 'className="row g-2 g-md-3 mb-3"');
content = content.replace(/className="row g-2 align-items-end"/g, 'className="row g-2 g-sm-3 align-items-end"');

// Nav tabs avatar editor
content = content.replace(
  'id="avatar_editor_tabs"',
  'id="avatar_editor_tabs" style={{ flexWrap: "nowrap", overflowX: "auto", whiteSpace: "nowrap" }}'
);

// Buttons mobile sizes
content = content.replace(
  'className="btn text-white px-4 py-2 font-weight-bold d-flex align-items-center gap-2"',
  'className="btn text-white px-4 py-2 font-weight-bold d-flex align-items-center justify-content-center gap-2 w-100 w-sm-auto"'
);
content = content.replace(
  'className="btn btn-dark text-white px-4 py-2 font-weight-bold d-flex align-items-center gap-2"',
  'className="btn btn-dark text-white px-4 py-2 font-weight-bold d-flex align-items-center justify-content-center gap-2 w-100 w-sm-auto"'
);

// Adjust avatar row if any
content = content.replace(
  'className="row g-2 align-items-end"',
  'className="row g-2 g-md-3 align-items-end"'
);

fs.writeFileSync('src/components/ProfileSection.tsx', content);
console.log("Patched ProfileSection layout");
