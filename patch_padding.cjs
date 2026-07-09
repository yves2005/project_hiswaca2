const fs = require('fs');
let content = fs.readFileSync('src/components/SurveysSection.tsx', 'utf8');

// Replace standard card paddings for mobile
content = content.replace(/className="card border-0 shadow-sm p-4/g, 'className="card border-0 shadow-sm p-3 p-md-4');
content = content.replace(/className="card border border-info border-opacity-20 shadow-sm p-4/g, 'className="card border border-info border-opacity-20 shadow-sm p-3 p-md-4');

fs.writeFileSync('src/components/SurveysSection.tsx', content);
console.log("Success");
