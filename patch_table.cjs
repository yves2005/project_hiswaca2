const fs = require('fs');
let content = fs.readFileSync('src/components/SurveysSection.tsx', 'utf8');

const replacement = `              <>
              {/* DESKTOP VIEW */}
              <div className="table-responsive d-none d-md-block">
                <table className="table table-hover align-middle mb-0 text-sm" style={{ minWidth: "800px" }}>
                  <thead className="table-light text-secondary" style={{ fontSize: "12px" }}>
                    <tr>
                      <th scope="col" className="ps-3">District & Zone</th>
                      <th scope="col">Agent de terrain</th>
                      <th scope="col" className="text-center">Cible (Ménages)</th>
                      <th scope="col" className="text-center">Réalisé (Surveyed)</th>
                      <th scope="col" className="text-center">Taux d'avancement</th>
                      <th scope="col" className="text-center">Réfractaires (Refus)</th>
                      <th scope="col">Statut de validation</th>
                      {["admin", "coordinator", "supervisor"].includes(user?.role || "") && <th scope="col" className="text-end pe-3">Actions de validation</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSurveys.map(s => {
                      const recordPct = s.householdsTargeted > 0 ? Math.round((s.householdsSurveyed / s.householdsTargeted) * 100) : 0;
                      
                      return (
                        <tr key={s.id} className="transition-all hover:bg-light">
                          <td className="ps-3">
                            <div className="font-weight-bold text-dark">{s.district}</div>
                            <span className={\`badge py-1 px-2 rounded-pill mt-1 text-xxs \${
                              s.zone === "Nord" ? "bg-dark text-white" :
                              s.zone === "Sud" ? "bg-info text-white" :
                              s.zone === "Est" ? "bg-success text-white" : "bg-warning text-dark"
                            }\`}>
                              Zone {s.zone}
                            </span>
                          </td>
                          <td>
                            <span className="text-dark font-weight-semibold">{s.investigatorName}</span>
                            <div className="text-muted" style={{ fontSize: "10px" }}>le {new Date(s.createdAt).toLocaleDateString("fr-FR")}</div>
                          </td>
                          <td className="text-center font-mono font-weight-semibold">{s.householdsTargeted}</td>
                          <td className="text-center font-mono font-weight-semibold text-info">{s.householdsSurveyed}</td>
                          <td className="text-center">
                            <div className="d-flex flex-column align-items-center gap-1">
                              <span className="font-mono font-weight-bold text-xxs text-secondary">{recordPct}%</span>
                              <div className="progress" style={{ width: "70px", height: "4px" }}>
                                <div 
                                   className={\`progress-bar \${recordPct >= 100 ? "bg-success" : "bg-info"}\`}
                                  role="progressbar" 
                                   style={{ width: \`\${Math.min(recordPct, 100)}%\` }}
                                />
                              </div>
                            </div>
                          </td>
                          <td className="text-center font-mono text-danger font-weight-bold">{s.refusalsCount}</td>
                          <td>
                            {offlineQueue.some(item => item.id === s.id) ? (
                              <span className="badge bg-warning bg-opacity-15 text-warning border border-warning-subtle px-2.5 py-1.5 rounded-pill d-inline-flex align-items-center gap-1 text-xxs animate-pulse" style={{ backgroundColor: "#FFF3CD", color: "#664D03", borderColor: "#FFE69C" }}>
                                <i className="fa-solid fa-cloud-arrow-up"></i>
                                En attente de synchro (Chiffré)
                              </span>
                            ) : s.status === "validated" ? (
                              <span className="badge bg-success bg-opacity-10 text-success border border-success-subtle px-2.5 py-1.5 rounded-pill d-inline-flex align-items-center gap-1 text-xxs">
                                <i className="fa-solid fa-circle-check"></i>
                                Validé (OK)
                              </span>
                            ) : s.status === "rejected" ? (
                              <span className="badge bg-danger bg-opacity-10 text-danger border border-danger-subtle px-2.5 py-1.5 rounded-pill d-inline-flex align-items-center gap-1 text-xxs">
                                <i className="fa-solid fa-circle-xmark"></i>
                                Rejeté (KO)
                              </span>
                            ) : (
                              <span className="badge bg-warning bg-opacity-10 text-warning border border-warning-subtle px-2.5 py-1.5 rounded-pill d-inline-flex align-items-center gap-1 text-xxs">
                                <i className="fa-solid fa-clock"></i>
                                En attente
                              </span>
                            )}
                            {s.notes && (
                              <div className="text-muted mt-1 text-xxs" style={{ maxWidth: "250px", fontStyle: "italic" }} title={s.notes}>
                                "{s.notes.substring(0, 45)}{s.notes.length > 45 ? "..." : ""}"
                              </div>
                            )}
                          </td>
                          
                          {/* ACTIONS TO QUICK CHANGE STATUS (Only authorized roles) */}
                          {["admin", "coordinator", "supervisor"].includes(user?.role || "") && (
                            <td className="text-end pe-3">
                              <div className="d-flex justify-content-end gap-1">
                                {s.status !== "validated" && (
                                  <button 
                                     className="btn btn-outline-success btn-xs px-2 py-1" 
                                     style={{ fontSize: "10px", borderRadius: "6px" }}
                                    title="Approuver le rapport d'enquête"
                                    onClick={() => handleUpdateStatus(s.id, "validated")}
                                  >
                                    <i className="fa-solid fa-check"></i>
                                  </button>
                                )}
                                {s.status !== "rejected" && (
                                  <button 
                                     className="btn btn-outline-danger btn-xs px-2 py-1" 
                                     style={{ fontSize: "10px", borderRadius: "6px" }}
                                    title="Rejeter le rapport d'enquête"
                                    onClick={() => handleUpdateStatus(s.id, "rejected")}
                                  >
                                    <i className="fa-solid fa-xmark"></i>
                                  </button>
                                )}
                                {s.status !== "pending" && (
                                  <button 
                                     className="btn btn-outline-warning btn-xs px-2 py-1" 
                                     style={{ fontSize: "10px", borderRadius: "6px" }}
                                    title="Remettre en attente de validation"
                                    onClick={() => handleUpdateStatus(s.id, "pending")}
                                  >
                                    <i className="fa-solid fa-rotate-left"></i>
                                  </button>
                                )}
                              </div>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* MOBILE VIEW */}
              <div className="d-flex flex-column gap-3 d-md-none">
                {filteredSurveys.map(s => {
                  const recordPct = s.householdsTargeted > 0 ? Math.round((s.householdsSurveyed / s.householdsTargeted) * 100) : 0;
                  
                  return (
                    <div key={s.id} className="card border shadow-sm p-3 bg-white" style={{ borderRadius: "12px" }}>
                      <div className="d-flex justify-content-between align-items-start mb-2">
                        <div>
                          <div className="font-weight-bold text-dark">{s.district}</div>
                          <span className={\`badge py-1 px-2 rounded-pill mt-1 text-xxs \${
                            s.zone === "Nord" ? "bg-dark text-white" :
                            s.zone === "Sud" ? "bg-info text-white" :
                            s.zone === "Est" ? "bg-success text-white" : "bg-warning text-dark"
                          }\`}>
                            Zone {s.zone}
                          </span>
                        </div>
                        <div className="text-end">
                          {offlineQueue.some(item => item.id === s.id) ? (
                            <span className="badge bg-warning bg-opacity-15 text-warning border border-warning-subtle px-2 py-1 rounded-pill text-xxs animate-pulse" style={{ backgroundColor: "#FFF3CD", color: "#664D03", borderColor: "#FFE69C" }}>
                              <i className="fa-solid fa-cloud-arrow-up me-1"></i>En attente
                            </span>
                          ) : s.status === "validated" ? (
                            <span className="badge bg-success bg-opacity-10 text-success border border-success-subtle px-2 py-1 rounded-pill text-xxs">
                              <i className="fa-solid fa-circle-check me-1"></i>Validé
                            </span>
                          ) : s.status === "rejected" ? (
                            <span className="badge bg-danger bg-opacity-10 text-danger border border-danger-subtle px-2 py-1 rounded-pill text-xxs">
                              <i className="fa-solid fa-circle-xmark me-1"></i>Rejeté
                            </span>
                          ) : (
                            <span className="badge bg-warning bg-opacity-10 text-warning border border-warning-subtle px-2 py-1 rounded-pill text-xxs">
                              <i className="fa-solid fa-clock me-1"></i>Attente
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="mb-2">
                        <span className="text-dark font-weight-semibold text-sm">{s.investigatorName}</span>
                        <div className="text-muted text-xxs">le {new Date(s.createdAt).toLocaleDateString("fr-FR")}</div>
                      </div>
                      
                      <div className="d-flex justify-content-between align-items-center bg-light p-2 rounded-3 mb-2">
                         <div className="text-center">
                           <div className="text-muted text-xxs mb-1">Cible</div>
                           <div className="font-mono font-weight-semibold text-sm">{s.householdsTargeted}</div>
                         </div>
                         <div className="text-center">
                           <div className="text-muted text-xxs mb-1">Réalisé</div>
                           <div className="font-mono font-weight-semibold text-info text-sm">{s.householdsSurveyed}</div>
                         </div>
                         <div className="text-center">
                           <div className="text-muted text-xxs mb-1">Refus</div>
                           <div className="font-mono font-weight-bold text-danger text-sm">{s.refusalsCount}</div>
                         </div>
                      </div>
                      
                      <div className="mb-3">
                         <div className="d-flex justify-content-between align-items-center mb-1">
                           <span className="text-xxs text-muted">Avancement</span>
                           <span className="font-mono font-weight-bold text-xs text-secondary">{recordPct}%</span>
                         </div>
                         <div className="progress" style={{ height: "6px" }}>
                           <div 
                             className={\`progress-bar \${recordPct >= 100 ? "bg-success" : "bg-info"}\`}
                             role="progressbar" 
                             style={{ width: \`\${Math.min(recordPct, 100)}%\` }}
                           />
                         </div>
                      </div>
                      
                      {s.notes && (
                        <div className="text-muted text-xxs mb-2 p-2 bg-light rounded-3" style={{ fontStyle: "italic" }}>
                          "{s.notes}"
                        </div>
                      )}
                      
                      {/* ACTIONS TO QUICK CHANGE STATUS */}
                      {["admin", "coordinator", "supervisor"].includes(user?.role || "") && (
                        <div className="d-flex justify-content-end gap-2 border-top pt-2">
                          {s.status !== "validated" && (
                            <button 
                               className="btn btn-outline-success btn-sm flex-grow-1" 
                               style={{ borderRadius: "8px" }}
                              onClick={() => handleUpdateStatus(s.id, "validated")}
                            >
                              <i className="fa-solid fa-check me-1"></i> Valider
                            </button>
                          )}
                          {s.status !== "rejected" && (
                            <button 
                               className="btn btn-outline-danger btn-sm flex-grow-1" 
                               style={{ borderRadius: "8px" }}
                              onClick={() => handleUpdateStatus(s.id, "rejected")}
                            >
                              <i className="fa-solid fa-xmark me-1"></i> Rejeter
                            </button>
                          )}
                          {s.status !== "pending" && (
                            <button 
                               className="btn btn-outline-warning btn-sm flex-grow-1" 
                               style={{ borderRadius: "8px" }}
                              onClick={() => handleUpdateStatus(s.id, "pending")}
                            >
                              <i className="fa-solid fa-rotate-left me-1"></i> Attente
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              </>`;

// Replace from `<div className="table-responsive">` to `</div>` just before `)}`
const startIndex = content.indexOf('<div className="table-responsive">');
let endIndex = content.indexOf('</div>', startIndex);

// Find the corresponding closing div. We can just use the snippet since we know how it ends.
// Let's replace the whole block by extracting substring

let lines = content.split('\n');
let i = 0;
let out = [];
let replaced = false;

while(i < lines.length) {
    if (lines[i].includes('<div className="table-responsive">') && !replaced) {
        // Skip lines until the end of the table div
        while(!lines[i].includes('</table>')) {
            i++;
        }
        // skip </table>
        i++;
        // skip </div>
        while(!lines[i].includes('</div>')) {
            i++;
        }
        out.push(replacement);
        replaced = true;
    } else {
        out.push(lines[i]);
    }
    i++;
}

fs.writeFileSync('src/components/SurveysSection.tsx', out.join('\n'));
console.log("Success");
