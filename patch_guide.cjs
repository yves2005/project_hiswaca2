const fs = require('fs');
let content = fs.readFileSync('src/components/UserGuideSection.tsx', 'utf8');

// 1. Add CSS for text and images
const styleHtml = `<style dangerouslySetInnerHTML={{ __html: \`
        .guide-content img {
          max-width: 100% !important;
          height: auto !important;
          border-radius: 8px;
        }
        .guide-content {
          overflow-wrap: break-word;
          word-wrap: break-word;
          word-break: break-word;
        }
      \`}} />`;

content = content.replace('{/* SEARCH & FILTERS BOX */}', styleHtml + '\n          {/* SEARCH & FILTERS BOX */}');
content = content.replace(/className="accordion-body p-4 border-top bg-white"/g, 'className="accordion-body p-4 border-top bg-white guide-content"');

// 2. Make the filter box an accordion on mobile
// Search for: <div className="card border-0 shadow-sm rounded-4 overflow-hidden bg-white">
// Replace with an accordion structure for mobile, but keep it open on desktop.
// Wait, an easier way is to use a state to toggle it on mobile.
// Or just use bootstrap classes: d-none d-md-block for the content, and a button to toggle on mobile.

fs.writeFileSync('src/components/UserGuideSection.tsx', content);
console.log("CSS patched.");
