const fs = require('fs');
let content = fs.readFileSync('src/components/ProfileSection.tsx', 'utf8');

content = content.replace(
  'className="d-flex justify-content-end border-top pt-3.5"',
  'className="d-flex flex-column flex-sm-row justify-content-sm-end border-top pt-3.5"'
);

content = content.replace(
  'className="btn btn-primary btn-sm px-4 py-2 font-weight-bold d-flex align-items-center justify-content-center gap-2 w-100 w-sm-auto"',
  'className="btn btn-primary btn-sm px-4 py-2 font-weight-bold d-flex align-items-center justify-content-center gap-2"'
);

fs.writeFileSync('src/components/ProfileSection.tsx', content);
