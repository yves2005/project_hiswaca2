const fs = require('fs');
let content = fs.readFileSync('src/components/UserGuideSection.tsx', 'utf8');

content = content.replace(/ w-100 w-sm-auto/g, '');

fs.writeFileSync('src/components/UserGuideSection.tsx', content);
console.log("Patched UserGuideSection w-100");
