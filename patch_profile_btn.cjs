const fs = require('fs');
let content = fs.readFileSync('src/components/ProfileSection.tsx', 'utf8');

content = content.replace(
  'className="btn btn-primary btn-sm px-4 py-2 font-weight-bold d-flex align-items-center gap-2"',
  'className="btn btn-primary btn-sm px-4 py-2 font-weight-bold d-flex align-items-center justify-content-center gap-2 w-100 w-sm-auto"'
);

// We should also check the bio generation button
content = content.replace(
  'className="btn btn-dark btn-sm font-weight-bold d-flex align-items-center gap-2"',
  'className="btn btn-dark btn-sm font-weight-bold d-flex align-items-center justify-content-center gap-2 w-100 w-sm-auto"'
);

fs.writeFileSync('src/components/ProfileSection.tsx', content);
