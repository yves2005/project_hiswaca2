const fs = require('fs');
let content = fs.readFileSync('src/components/CalendarSection.tsx', 'utf8');

// Replace <div className="col-6"> inside the modal to be responsive <div className="col-12 col-md-6">
let out = content.replace(/<div className="col-6">/g, '<div className="col-12 col-md-6">');

fs.writeFileSync('src/components/CalendarSection.tsx', out);
console.log("Success");
