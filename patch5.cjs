const fs = require('fs');
let content = fs.readFileSync('src/components/CalendarSection.tsx', 'utf8');

const target = `                <div className="d-flex flex-column-reverse flex-sm-row gap-2 justify-content-end border-top pt-3 mt-4 mt-md-0">
                <button type="button" className="btn btn-light px-4 text-xs font-weight-bold w-100" onClick={closeModal} style={{ borderRadius: "10px" }}>
                  Annuler
                </button>
                <button 
                  type="submit" 
                  className="btn btn-info text-white px-4 text-xs font-weight-bold d-flex align-items-center justify-content-center gap-1.5 w-100" 
                  style={{ backgroundColor: "#009FDA", border: "none", borderRadius: "10px", boxShadow: "0 4px 12px rgba(0, 159, 218, 0.2)" }} 
                  id="event_submit_btn"
                >
                  <span>{editingEvent ? "Enregistrer les modifications" : "Inscrire à l'agenda"}</span>
                  <i className="fa-solid fa-arrow-right-long "></i>
                </button>
              </div>`;

const replacement = `                <div className="d-grid gap-2 d-sm-flex justify-content-sm-end border-top pt-3 mt-4 mt-md-0">
                <button type="button" className="btn btn-light px-4 py-2 text-xs font-weight-bold order-2 order-sm-1" onClick={closeModal} style={{ borderRadius: "10px" }}>
                  Annuler
                </button>
                <button 
                  type="submit" 
                  className="btn btn-info text-white px-4 py-2 text-xs font-weight-bold d-flex align-items-center justify-content-center gap-1.5 order-1 order-sm-2" 
                  style={{ backgroundColor: "#009FDA", border: "none", borderRadius: "10px", boxShadow: "0 4px 12px rgba(0, 159, 218, 0.2)" }} 
                  id="event_submit_btn"
                >
                  <span>{editingEvent ? "Enregistrer les modifications" : "Inscrire à l'agenda"}</span>
                  <i className="fa-solid fa-arrow-right-long "></i>
                </button>
              </div>`;

if(content.includes(target)) {
  fs.writeFileSync('src/components/CalendarSection.tsx', content.replace(target, replacement));
  console.log("Success");
} else {
  console.log("Not found");
}
