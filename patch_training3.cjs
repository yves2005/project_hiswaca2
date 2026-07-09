const fs = require('fs');
let content = fs.readFileSync('src/components/TrainingSection.tsx', 'utf8');

// Fix certificate modal padding
content = content.replace('bg-white p-5 position-relative', 'bg-white p-3 p-md-5 position-relative');

// Fix header layout in certificate modal
content = content.replace(
  'd-flex justify-content-between align-items-center px-4 mb-4',
  'd-flex flex-column flex-sm-row justify-content-between align-items-center px-2 px-sm-4 mb-4 gap-3'
);
content = content.replace(
  'd-flex justify-content-between align-items-center px-4 mt-4 text-xs',
  'd-flex flex-column flex-sm-row justify-content-between align-items-center px-2 px-sm-4 mt-4 text-xs gap-3'
);

// Form groups in exam
content = content.replace(/className="form-group"/g, 'className="form-group mb-3 mb-md-0"'); // Give form groups some margin on mobile if needed. Wait, actually they are inside d-flex flex-column gap-4 so they already have gap.
// Let's ensure the textarea doesn't overflow. It is fine as form-control.

// Let's replace the exam form container:
// d-flex flex-column gap-4
// is fine.

fs.writeFileSync('src/components/TrainingSection.tsx', content);
console.log("Patched TrainingSection modal");
