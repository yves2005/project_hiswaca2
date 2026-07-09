const fs = require('fs');
let content = fs.readFileSync('src/components/UserGuideSection.tsx', 'utf8');

content = content.replace(
  'className="d-flex justify-content-between align-items-center border-bottom pb-4 mb-4 d-print-none"',
  'className="d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-3 border-bottom pb-4 mb-4 d-print-none"'
);

content = content.replace(
  'className="btn btn-outline-dark rounded-pill btn-sm font-weight-bold px-3"',
  'className="btn btn-outline-dark rounded-pill btn-sm font-weight-bold px-3 w-100 w-sm-auto"'
);

content = content.replace(
  'className="btn btn-outline-primary rounded-pill btn-sm font-weight-bold px-3"',
  'className="btn btn-outline-primary rounded-pill btn-sm font-weight-bold px-3 w-100 w-sm-auto"'
);

content = content.replace(
  'className="btn btn-primary rounded-pill btn-sm font-weight-bold px-4 shadow"',
  'className="btn btn-primary rounded-pill btn-sm font-weight-bold px-4 shadow w-100 w-sm-auto"'
);

fs.writeFileSync('src/components/UserGuideSection.tsx', content);
console.log("Patched print view");
