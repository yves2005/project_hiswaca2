const fs = require('fs');
let content = fs.readFileSync('src/components/UserGuideSection.tsx', 'utf8');

content = content.replace(
  'className="row g-4"',
  'className="row g-3 g-md-4"'
);
content = content.replace(
  'className="row g-4 max-w-7xl mx-auto"',
  'className="row g-3 g-md-4 max-w-7xl mx-auto"'
);

fs.writeFileSync('src/components/UserGuideSection.tsx', content);
console.log("Patched UserGuideSection rows");
