const fs = require('fs');
let content = fs.readFileSync('src/components/CalendarSection.tsx', 'utf8');
const target = `        <div className="d-flex gap-2">
          {/* Search bar */}
          <div className="position-relative" style={{ maxWidth: "250px" }}>`;
const replacement = `        <div className="d-flex flex-wrap gap-2 w-100 w-sm-auto">
          {/* Search bar */}
          <div className="position-relative flex-grow-1 flex-sm-grow-0" style={{ minWidth: "180px", maxWidth: "100%" }}>`;
if(content.includes(target)) {
  fs.writeFileSync('src/components/CalendarSection.tsx', content.replace(target, replacement));
  console.log("Success");
} else {
  console.log("Not found");
}
