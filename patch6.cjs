const fs = require('fs');
let content = fs.readFileSync('src/components/CalendarSection.tsx', 'utf8');

const target = `              className="card border-0 p-4 p-md-4.5 w-full text-dark calendar-modal my-auto" 
              style={{ maxWidth: "580px" }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="d-flex justify-content-between align-items-center mb-3.5 pb-2.5 border-bottom">
                <h5 className="font-weight-bold text-dark m-0 d-flex align-items-center gap-3" style={{ fontFamily: '"Space Grotesk", "Inter", sans-serif', fontSize: "16px", fontWeight: 750 }}>
                  <div className="bg-info-subtle p-2 rounded-3 text-info d-flex align-items-center justify-content-center" style={{ backgroundColor: "rgba(0, 159, 218, 0.1)", width: "36px", height: "36px" }}>
                    <i className={\`fa-solid \${editingEvent ? "fa-pen-to-square" : "fa-calendar-plus"}\`} style={{ fontSize: "14px", color: "#009FDA" }}></i>
                  </div>
                  {editingEvent ? "Modifier l'activité opérationnelle" : "Planifier une activité opérationnelle"}
                </h5>
                <button type="button" className="btn-close" onClick={closeModal} style={{ fontSize: "13px" }}></button>
              </div>`;

const replacement = `              className="card border-0 p-3 p-md-4 w-full text-dark calendar-modal my-auto mx-2 mx-md-0" 
              style={{ maxWidth: "580px" }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom">
                <h5 className="font-weight-bold text-dark m-0 d-flex align-items-center gap-2 gap-md-3 text-truncate" style={{ fontFamily: '"Space Grotesk", "Inter", sans-serif', fontSize: "15px", fontWeight: 750 }}>
                  <div className="bg-info-subtle p-2 rounded-3 text-info d-flex align-items-center justify-content-center flex-shrink-0" style={{ backgroundColor: "rgba(0, 159, 218, 0.1)", width: "32px", height: "32px" }}>
                    <i className={\`fa-solid \${editingEvent ? "fa-pen-to-square" : "fa-calendar-plus"}\`} style={{ fontSize: "13px", color: "#009FDA" }}></i>
                  </div>
                  <span className="text-truncate">{editingEvent ? "Modifier l'activité" : "Planifier une activité"}</span>
                </h5>
                <button type="button" className="btn-close flex-shrink-0 ms-2" onClick={closeModal} style={{ fontSize: "12px" }}></button>
              </div>`;

if(content.includes(target)) {
  fs.writeFileSync('src/components/CalendarSection.tsx', content.replace(target, replacement));
  console.log("Success");
} else {
  console.log("Not found");
}
