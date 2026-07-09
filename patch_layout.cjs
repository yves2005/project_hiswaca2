const fs = require('fs');
let content = fs.readFileSync('src/components/UserGuideSection.tsx', 'utf8');

// Currently, it's col-lg-8 (Accordion) and col-lg-4 (FAQ).
// Let's change the layout to:
// col-lg-3 (Navigation menu)
// col-lg-6 (Main content)
// col-lg-3 (FAQ / RBAC)
// On mobile, the Navigation menu becomes an Accordion or Dropdown.

// However, maybe simpler: just wrap the Search & Filters in an accordion on mobile.
// Wait, the user said "la navigation dans le guide". 
