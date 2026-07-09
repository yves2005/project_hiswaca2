const fs = require('fs');
let content = fs.readFileSync('src/components/UserGuideSection.tsx', 'utf8');

// Padding on header
content = content.replace(
  'className="p-4 border-bottom bg-white sticky-top z-1"',
  'className="p-3 p-md-4 border-bottom bg-white sticky-top z-1"'
);

// Buttons mobile layout
content = content.replace(
  '<div className="d-flex gap-2">',
  '<div className="d-flex flex-column flex-sm-row gap-2">'
);

content = content.replace(
  'className="btn btn-outline-secondary btn-sm rounded-pill font-weight-bold px-3 shadow-sm d-flex align-items-center gap-1.5"',
  'className="btn btn-outline-secondary btn-sm rounded-pill font-weight-bold px-3 shadow-sm d-flex align-items-center justify-content-center gap-1.5 w-100 w-sm-auto"'
);

content = content.replace(
  'className="btn btn-primary btn-sm rounded-pill font-weight-bold px-3 shadow-sm d-flex align-items-center gap-1.5 animate-pulse"',
  'className="btn btn-primary btn-sm rounded-pill font-weight-bold px-3 shadow-sm d-flex align-items-center justify-content-center gap-1.5 animate-pulse w-100 w-sm-auto"'
);

// Padding on the main body
content = content.replace(
  'className="p-4 flex-grow-1 bg-light"',
  'className="p-2 p-md-4 flex-grow-1 bg-light"'
);

// Padding on cards
content = content.replace(
  /className="card-body p-4"/g,
  'className="card-body p-3 p-md-4"'
);
content = content.replace(
  /className="p-4 bg-white/g,
  'className="p-3 p-md-4 bg-white'
);

fs.writeFileSync('src/components/UserGuideSection.tsx', content);
console.log("Patched UserGuideSection");
