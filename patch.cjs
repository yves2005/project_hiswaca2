const fs = require('fs');
let content = fs.readFileSync('src/components/CalendarSection.tsx', 'utf8');

const replacement = `                <div className="card border-light bg-white p-3 p-md-4 shadow-sm w-100 overflow-hidden" style={{ borderRadius: "16px" }}>
                  <div className="row g-2 g-md-3 align-items-start">
                    {/* Left Date indicator block */}
                    <div className="col-12 col-md-2 d-flex flex-row flex-md-column align-items-center justify-content-start justify-content-md-center text-md-center border-bottom border-md-bottom-0 border-md-end pb-2 pb-md-0 mb-1 mb-md-0 gap-3 gap-md-0">
                      <div className="p-2 p-md-2.5 rounded-3 mb-0 mb-md-2 inline-block flex-shrink-0" style={{ backgroundColor: cat.bgLight, color: cat.color }}>
                        <i className={\`fa-solid \${cat.icon} fa-lg\`}></i>
                      </div>
                      <div className="d-flex flex-row flex-md-column align-items-baseline align-items-md-center gap-2 gap-md-0">
                        <h5 className="text-dark font-weight-bold mb-0" style={{ fontSize: "14px" }}>{formattedTime}</h5>
                        <span className="text-secondary block font-weight-medium text-uppercase mt-0 mt-md-1" style={{ fontSize: "10px" }}>{formattedDate.split(" ")[1]} {formattedDate.split(" ")[2]}</span>
                      </div>
                    </div>
                    {/* Middle Title / Details block */}
                    <div className="col-12 col-md-7">
                      <div className="d-flex align-items-center gap-2 mb-1">
                        <h4 className="h6 text-dark font-weight-bold mb-0 text-truncate">{evt.title}</h4>
                      </div>
                      <p className="text-secondary text-xs mb-2 mb-md-3 line-clamp-2">{evt.description || "Aucun descriptif complémentaire fourni."}</p>
                      
                      <div className="d-flex flex-wrap gap-2 text-secondary text-xs">
                        <span className="text-truncate" style={{ maxWidth: "100%" }}>
                          <i className="fa-solid fa-location-dot text-danger me-1.5"></i>{evt.location}
                        </span>
                        {evt.participants.length > 0 && (
                          <span className="flex-shrink-0">
                            <i className="fa-solid fa-users text-primary me-1.5"></i>
                            {evt.participants.length} participant{evt.participants.length > 1 ? "s" : ""}
                          </span>
                        )}
                      </div>
                    </div>
                    {/* Right action / status block */}
                    <div className="col-12 col-md-3 text-md-end d-flex flex-row flex-md-column justify-content-between align-items-center align-items-md-end h-100 gap-2 mt-2 mt-md-0 border-top border-md-top-0 pt-2 pt-md-0">
                      <div className="d-flex flex-row flex-md-column align-items-center align-items-md-end gap-2">
                        <span className="badge font-weight-bold py-1.5 px-3 rounded-pill text-xxs" style={cat.badgeStyle}>
                          {cat.label}
                        </span>`;

// Do replacement by finding lines containing specific keywords in order
const lines = content.split('\n');
const out = [];
let i = 0;
while(i < lines.length) {
    if (lines[i].includes('className="card border-light bg-white p-4 shadow-sm"')) {
        let j = i;
        while(j < lines.length && !lines[j].includes('{cat.label}')) {
            j++;
        }
        if (lines[j].includes('{cat.label}')) {
            j++; // include the line
            while(j < lines.length && !lines[j].includes('</span>')) {
                j++;
            }
            if (lines[j].includes('</span>')) {
                j++;
                out.push(replacement);
                i = j;
                continue;
            }
        }
    }
    out.push(lines[i]);
    i++;
}

fs.writeFileSync('src/components/CalendarSection.tsx', out.join('\n'));
