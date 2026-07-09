const fs = require('fs');
let content = fs.readFileSync('src/components/UserGuideSection.tsx', 'utf8');

// 1. Add state variable
if (!content.includes('const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);')) {
  content = content.replace(
    'const [showPrintView, setShowPrintView] = useState(false);',
    'const [showPrintView, setShowPrintView] = useState(false);\n  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);'
  );
}

// 2. Replace SEARCH & FILTERS BOX entirely.
// Find start of: <div className="card border-0 shadow-sm rounded-4 overflow-hidden bg-white">
// Find end of: {/* Mobile version of the module selector */} ... </div> (the wrapper of it)

const startStr = '{/* SEARCH & FILTERS BOX */}';
const endStr = '          {/* MAIN DOCUMENTATION ACCORDION & MODULE CARDS */}';

const newSearchBox = `{/* SEARCH & FILTERS BOX */}
          <div className="col-12">
            <div className="card border-0 shadow-sm rounded-4 overflow-hidden bg-white">
              <div className="card-body p-4">
                <div className="d-flex align-items-center mb-3 mb-md-4">
                  <div className="bg-info bg-opacity-10 text-info rounded-3 d-flex align-items-center justify-content-center" style={{ width: "38px", height: "38px" }}>
                    <i className="fa-solid fa-compass"></i>
                  </div>
                  <h5 className="mb-0 ms-3 font-weight-bold text-dark">Navigation & Recherche</h5>
                </div>
                
                {/* Desktop View */}
                <div className="d-none d-md-flex input-group input-group-lg border rounded-4 overflow-hidden bg-white shadow-sm border-light">
                  <span className="input-group-text bg-white border-0 ps-3 text-secondary opacity-50">
                    <i className="fa-solid fa-magnifying-glass"></i>
                  </span>
                  <input
                    type="text"
                    className="form-control border-0 py-3 shadow-none text-dark"
                    style={{ fontSize: "15px" }}
                    placeholder="Rechercher une fonctionnalité (ex: '2FA', 'Quiz', 'Audit')..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  <div className="vr my-2 opacity-10" style={{ width: "1px", backgroundColor: "#e2e8f0" }}></div>
                  <select
                    className="form-select border-0 py-3 shadow-none text-dark font-weight-bold"
                    style={{ maxWidth: "300px", cursor: "pointer", fontSize: "14px", backgroundPosition: "right 1rem center" }}
                    value={selectedModule}
                    onChange={(e) => setSelectedModule(e.target.value)}
                  >
                    <option value="all">Tous les modules applicatifs</option>
                    {features.map((m) => (
                      <option key={m.id} value={m.id}>{m.title}</option>
                    ))}
                  </select>
                </div>

                {/* Mobile View: Accordion Navigation */}
                <div className="d-md-none d-flex flex-column gap-3">
                  <div className="input-group border rounded-3 overflow-hidden bg-white shadow-sm">
                    <span className="input-group-text bg-white border-0 ps-3 text-secondary opacity-50">
                      <i className="fa-solid fa-magnifying-glass"></i>
                    </span>
                    <input
                      type="text"
                      className="form-control border-0 py-2 shadow-none text-dark"
                      style={{ fontSize: "14px" }}
                      placeholder="Rechercher..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                  
                  <div className="border rounded-3 overflow-hidden shadow-sm">
                    <button 
                      className="d-flex justify-content-between align-items-center w-100 border-0 bg-light p-3 text-dark font-weight-semibold text-start"
                      onClick={() => setIsMobileNavOpen(!isMobileNavOpen)}
                    >
                      <span className="d-flex align-items-center gap-2">
                        <i className="fa-solid fa-bars text-primary"></i> 
                        {selectedModule === 'all' ? 'Tous les modules' : features.find(f => f.id === selectedModule)?.title || 'Sélectionner un module'}
                      </span>
                      <i className={\`fa-solid fa-chevron-down transition-transform \${isMobileNavOpen ? "rotate-180 text-primary" : "text-secondary"}\`}></i>
                    </button>
                    
                    <AnimatePresence>
                      {isMobileNavOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          style={{ overflow: "hidden" }}
                        >
                          <div className="list-group list-group-flush border-top" style={{ maxHeight: "250px", overflowY: "auto" }}>
                            <button 
                              className={\`list-group-item list-group-item-action border-0 py-2.5 \${selectedModule === 'all' ? 'bg-primary bg-opacity-10 text-primary font-weight-bold' : 'text-secondary'}\`} 
                              onClick={() => { setSelectedModule('all'); setIsMobileNavOpen(false); }}
                            >
                              Tous les modules
                            </button>
                            {features.map(m => (
                              <button 
                                key={m.id} 
                                className={\`list-group-item list-group-item-action border-0 py-2.5 \${selectedModule === m.id ? 'bg-primary bg-opacity-10 text-primary font-weight-bold' : 'text-secondary'}\`} 
                                onClick={() => { setSelectedModule(m.id); setIsMobileNavOpen(false); setActiveAccordion(m.id); }}
                              >
                                {m.title}
                              </button>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

              </div>
            </div>
          </div>
`;

const startIndex = content.indexOf(startStr);
const endIndex = content.indexOf(endStr);

if (startIndex !== -1 && endIndex !== -1) {
  content = content.substring(0, startIndex) + newSearchBox + '\n' + content.substring(endIndex);
  fs.writeFileSync('src/components/UserGuideSection.tsx', content);
  console.log("Navigation patched.");
} else {
  console.log("Could not find boundaries.");
}
