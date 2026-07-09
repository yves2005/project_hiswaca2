const fs = require('fs');
let content = fs.readFileSync('src/components/TrainingSection.tsx', 'utf8');

content = content.replace(
  'className="d-flex justify-content-end mt-2"',
  'className="d-flex flex-column flex-sm-row justify-content-sm-end mt-2"'
);

content = content.replace(
  'className="btn text-white px-5 py-2.5 font-weight-bold d-flex align-items-center justify-content-center gap-2 w-100 w-sm-auto"',
  'className="btn text-white px-5 py-2.5 font-weight-bold d-flex align-items-center justify-content-center gap-2"'
);

fs.writeFileSync('src/components/TrainingSection.tsx', content);
