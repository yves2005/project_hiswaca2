const fs = require('fs');
let content = fs.readFileSync('src/components/CalendarSection.tsx', 'utf8');

let out = content.replace(/p-3\.5/g, 'p-3 p-md-4');
out = out.replace(/mb-3\.5/g, 'mb-3 mb-md-4');

fs.writeFileSync('src/components/CalendarSection.tsx', out);
console.log("Success");
