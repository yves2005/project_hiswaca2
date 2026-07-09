/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";

interface HarmonizationReport {
  divergenceScore: number;
  methodologyA: string;
  methodologyB: string;
  biases: string[];
  recommendations: string[];
  reportSummary: string;
}

const COUNTRIES = [
  { code: "SN", name: "Sénégal", icon: "🇸🇳", std: "SDDS (Banque Mondiale)" },
  { code: "ML", name: "Mali", icon: "🇲🇱", std: "GDDS" },
  { code: "NE", name: "Niger", icon: "🇳🇪", std: "GDDS" },
  { code: "GN", name: "Guinée", icon: "🇬🇳", std: "GDDS" },
  { code: "TD", name: "Tchad", icon: "🇹🇩", std: "GDDS" },
  { code: "BJ", name: "Bénin", icon: "🇧🇯", std: "SDDS" },
  { code: "TG", name: "Togo", icon: "🇹🇬", std: "GDDS" },
  { code: "CI", name: "Côte d'Ivoire", icon: "🇨🇮", std: "SDDS (Banque Mondiale)" },
];

const INDICATORS = [
  { id: "ihpc", name: "Indice Harmonisé des Prix à la Consommation (IHPC)", icon: "fa-arrow-trend-up", desc: "Mesure de l'inflation et du coût de la vie harmonisée d'Afristat." },
  { id: "poverty_line", name: "Seuil de Pauvreté Monétaire (PPA)", icon: "fa-hand-holding-dollar", desc: "Seuil international Banque Mondiale converti en PPA locale." },
  { id: "household_survey", name: "Enquête Harmonisée Conditions de Vie (EHCVM)", icon: "fa-house-chimney-user", desc: "Enquête standardisée de consommation et pauvreté des ménages." },
  { id: "employment_rate", name: "Taux d'Activité et Emploi Informel", icon: "fa-briefcase", desc: "Statistiques de population active conformes aux normes de l'OIT." },
];

export default function HarmonizationSection() {
  const [countryA, setCountryA] = useState<string>("SN");
  const [countryB, setCountryB] = useState<string>("ML");
  const [indicator, setIndicator] = useState<string>("ihpc");
  
  const [loading, setLoading] = useState<boolean>(false);
  const [report, setReport] = useState<HarmonizationReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showPrintable, setShowPrintable] = useState<boolean>(false);

  const handleCompare = async () => {
    if (countryA === countryB) {
      setError("Veuillez sélectionner deux pays différents pour effectuer l'analyse comparative.");
      return;
    }
    
    setError(null);
    setLoading(true);
    setReport(null);

    const nameA = COUNTRIES.find(c => c.code === countryA)?.name || countryA;
    const nameB = COUNTRIES.find(c => c.code === countryB)?.name || countryB;

    try {
      const response = await fetch("/api/harmonize-indicators", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          countryA: nameA,
          countryB: nameB,
          indicator
        })
      });

      if (!response.ok) {
        throw new Error("Une erreur réseau est survenue lors de l'appel au service d'harmonisation.");
      }

      const data = await response.json();
      setReport(data);
    } catch (err: any) {
      console.warn(err);
      setError(err.message || "Impossible de générer le rapport d'harmonisation.");
    } finally {
      setLoading(false);
    }
  };

  const selectedCountryAName = COUNTRIES.find(c => c.code === countryA)?.name || "";
  const selectedCountryBName = COUNTRIES.find(c => c.code === countryB)?.name || "";
  const selectedIndicatorName = INDICATORS.find(i => i.id === indicator)?.name || "";

  // Helper for divergence color
  const getDivergenceColor = (score: number) => {
    if (score <= 25) return { text: "text-success", bg: "bg-success", label: "Convergence Forte" };
    if (score <= 50) return { text: "text-warning", bg: "bg-warning", label: "Divergence Modérée" };
    return { text: "text-danger", bg: "bg-danger", label: "Divergence Critique" };
  };

  const divMeta = report ? getDivergenceColor(report.divergenceScore) : { text: "", bg: "", label: "" };

  return (
    <div className="p-1 p-md-3 d-flex flex-column gap-3 gap-md-4" id="harmonization_main_container">
      
      {/* HEADER STATEMENT */}
      <div className="d-flex flex-column gap-1.5 border-bottom pb-3">
        <div className="d-flex align-items-center gap-2">
          <span className="p-2 bg-info bg-opacity-10 rounded text-info d-flex align-items-center justify-content-center" style={{ width: "38px", height: "38px" }}>
            <i className="fa-solid fa-circle-nodes fa-lg"></i>
          </span>
          <div>
            <h2 className="h5 font-weight-bold mb-0 text-dark">Module d'Harmonisation Statistique & Intégration (HISWACA Harmonizer)</h2>
            <p className="text-muted mb-0 text-xs">Outil d'alignement méthodologique et d'analyse de convergence inter-États supervisé par la Banque Mondiale.</p>
          </div>
        </div>
      </div>

      {/* DUAL SELECTOR PANELS */}
      <div className="row g-3">
        {/* Country Selector Grid */}
        <div className="col-lg-8">
          <div className="card h-100 border border-light shadow-xs" style={{ borderRadius: "12px" }}>
            <div className="card-header bg-transparent border-0 pt-3 pb-0 px-3">
              <h3 className="h6 font-weight-bold mb-0 d-flex align-items-center gap-2">
                <i className="fa-solid fa-earth-africa text-secondary"></i>
                Sélection des États Membres de l'Enquête
              </h3>
            </div>
            <div className="card-body p-3">
              <div className="row g-3">
                {/* Country A */}
                <div className="col-md-6">
                  <label className="form-label text-xs font-weight-bold text-secondary">PAYS SOUVERAIN DE RÉFÉRENCE (A)</label>
                  <div className="d-flex flex-row flex-md-wrap overflow-auto overflow-md-visible gap-2 pb-2 pb-md-0" style={{ WebkitOverflowScrolling: 'touch' }}>
                    {COUNTRIES.map((c) => (
                      <div className="flex-shrink-0" style={{ width: "160px" }} key={`country_a_col_${c.code}`}>
                        <button
                          type="button"
                          className={`btn btn-sm d-flex align-items-center gap-2 px-2.5 py-2 border text-start transition-all w-100 h-100 ${countryA === c.code ? "btn-dark border-dark" : "btn-outline-secondary border-light bg-light bg-opacity-30 text-dark"}`}
                          onClick={() => {
                            setCountryA(c.code);
                            if (c.code === countryB) {
                              // shift country B to something else
                              const other = COUNTRIES.find(x => x.code !== c.code);
                              if (other) setCountryB(other.code);
                            }
                          }}
                          style={{ borderRadius: "8px" }}
                          id={`btn_country_a_${c.code}`}
                        >
                          <span style={{ fontSize: "16px" }}>{c.icon}</span>
                          <div className="d-flex flex-column leading-none min-w-0">
                            <span className="font-weight-bold text-truncate" style={{ fontSize: "11px" }}>{c.name}</span>
                            <span className="text-xxs text-muted text-truncate" style={{ fontSize: "9px" }}>{c.std}</span>
                          </div>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Country B */}
                <div className="col-md-6">
                  <label className="form-label text-xs font-weight-bold text-secondary">PAYS COMPARATIF DE CONVERGENCE (B)</label>
                  <div className="d-flex flex-row flex-md-wrap overflow-auto overflow-md-visible gap-2 pb-2 pb-md-0" style={{ WebkitOverflowScrolling: 'touch' }}>
                    {COUNTRIES.map((c) => (
                      <div className="flex-shrink-0" style={{ width: "160px" }} key={`country_b_col_${c.code}`}>
                        <button
                          type="button"
                          className={`btn btn-sm d-flex align-items-center gap-2 px-2.5 py-2 border text-start transition-all w-100 h-100 ${countryB === c.code ? "btn-secondary border-secondary text-white" : "btn-outline-secondary border-light bg-light bg-opacity-30 text-dark"}`}
                          onClick={() => {
                            setCountryB(c.code);
                            if (c.code === countryA) {
                              const other = COUNTRIES.find(x => x.code !== c.code);
                              if (other) setCountryA(other.code);
                            }
                          }}
                          style={{ borderRadius: "8px" }}
                          disabled={c.code === countryA}
                          id={`btn_country_b_${c.code}`}
                        >
                          <span style={{ fontSize: "16px" }}>{c.icon}</span>
                          <div className="d-flex flex-column leading-none min-w-0">
                            <span className="font-weight-bold text-truncate" style={{ fontSize: "11px" }}>{c.name}</span>
                            <span className="text-xxs text-muted text-truncate" style={{ fontSize: "9px" }}>{c.std}</span>
                          </div>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Indicator list */}
        <div className="col-lg-4">
          <div className="card h-100 border border-light shadow-xs" style={{ borderRadius: "12px" }}>
            <div className="card-header bg-transparent border-0 pt-3 pb-0 px-3">
              <h3 className="h6 font-weight-bold mb-0 d-flex align-items-center gap-2">
                <i className="fa-solid fa-chart-line text-secondary"></i>
                Indicateur Statistique Ciblé
              </h3>
            </div>
            <div className="card-body p-3 d-flex flex-column gap-2">
              {INDICATORS.map((ind) => (
                <button
                  key={ind.id}
                  type="button"
                  className={`btn text-start p-2.5 border d-flex gap-3 align-items-start transition-all ${indicator === ind.id ? "border-info bg-info bg-opacity-5 text-dark" : "border-light bg-white"}`}
                  onClick={() => setIndicator(ind.id)}
                  style={{ borderRadius: "10px" }}
                  id={`btn_indicator_${ind.id}`}
                >
                  <span className={`p-1.5 rounded d-flex align-items-center justify-content-center ${indicator === ind.id ? "bg-info text-white" : "bg-light text-muted"}`} style={{ width: "32px", height: "32px" }}>
                    <i className={`fa-solid ${ind.icon}`}></i>
                  </span>
                  <div className="d-flex flex-column">
                    <span className="font-weight-bold text-xs" style={{ fontSize: "11px" }}>{ind.name}</span>
                    <span className="text-xxs text-muted mt-0.5" style={{ fontSize: "9.5px", lineHeight: "1.2" }}>{ind.desc}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* LAUNCH BUTTON */}
      <div className="text-center my-1">
        <button
          onClick={handleCompare}
          disabled={loading}
          className="btn btn-primary font-weight-bold px-4 py-2.5 shadow-sm d-flex d-sm-inline-flex align-items-center justify-content-center gap-2 w-100 w-sm-auto"
          style={{ backgroundColor: "#009FDA", border: "none", borderRadius: "10px" }}
          id="btn_launch_harmonization"
        >
          {loading ? (
            <>
              <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
              <span>Analyse comparative en cours par l'IA...</span>
            </>
          ) : (
            <>
              <i className="fa-solid fa-wand-magic-sparkles"></i>
              <span>Lancer l'Audit Comparative d'Harmonisation</span>
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="alert alert-danger d-flex align-items-center gap-2 text-xs" role="alert" style={{ borderRadius: "10px" }}>
          <i className="fa-solid fa-triangle-exclamation"></i>
          <span>{error}</span>
        </div>
      )}

      {/* COMPARISON RESULTS */}
      {report && (
        <div className="d-flex flex-column gap-4 animate-fade-in">
          
          {/* TOP METRICS & SUMMARY CARD */}
          <div className="card border-0 shadow-sm overflow-hidden" style={{ borderRadius: "16px", background: "linear-gradient(135deg, #002244 0%, #0a3a6e 100%)", color: "white" }}>
            <div className="card-body p-4">
              <div className="row align-items-center g-3">
                <div className="col-md-3 text-center pb-3 md:pb-0 md:pr-4 border-b md:border-b-0 md:border-r border-white/10">
                  <span className="text-white-50 text-xxs font-weight-bold tracking-wider uppercase">Écart de Convergence</span>
                  <div className="d-flex align-items-center justify-content-center gap-2 my-2">
                    <span className="h1 font-weight-bold mb-0 text-white">{report.divergenceScore}%</span>
                  </div>
                  <span className={`badge px-2.5 py-1 text-xxs font-weight-bold text-dark ${divMeta.bg === "bg-success" ? "bg-success text-white" : divMeta.bg === "bg-warning" ? "bg-warning text-dark" : "bg-danger text-white"}`}>
                    {divMeta.label}
                  </span>
                </div>
                <div className="col-md-9 pt-3 pt-md-0 ps-md-4">
                  <div className="d-flex align-items-center gap-2 text-info mb-1.5">
                    <i className="fa-solid fa-wand-magic-sparkles text-xs"></i>
                    <span className="text-xs font-weight-bold uppercase tracking-wider" style={{ color: "#009FDA" }}>Synthèse Stratégique Régionale</span>
                  </div>
                  <p className="text-white mb-0 text-xs font-serif" style={{ lineHeight: "1.5", fontSize: "13px" }}>
                    "{report.reportSummary}"
                  </p>
                  <div className="mt-3 d-flex flex-wrap gap-2">
                    <button
                      onClick={() => setShowPrintable(true)}
                      className="btn btn-outline-light btn-xs text-xxs px-3 py-1.5 d-flex align-items-center justify-content-center gap-1.5 border-white border-opacity-30 w-100 w-sm-auto"
                      style={{ borderRadius: "6px" }}
                      id="btn_open_printable_report"
                    >
                      <i className="fa-solid fa-print"></i>
                      Générer la Note d'Orientation Officielle
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* SIDE BY SIDE METHODOLOGY CARDS */}
          <div className="row g-3">
            <div className="col-md-6">
              <div className="card h-100 border-light shadow-xs bg-white" style={{ borderRadius: "12px" }}>
                <div className="card-header bg-dark text-white border-0 py-3 px-3 d-flex flex-wrap gap-2 justify-content-between align-items-center" style={{ borderTopLeftRadius: "12px", borderTopRightRadius: "12px" }}>
                  <span className="font-weight-bold text-xs d-flex align-items-center gap-1.5">
                    <span style={{ fontSize: "16px" }}>{COUNTRIES.find(c => c.code === countryA)?.icon}</span>
                    MÉTHODOLOGIE : {selectedCountryAName.toUpperCase()}
                  </span>
                  <span className="badge bg-secondary text-xxs" style={{ fontSize: "9px" }}>{COUNTRIES.find(c => c.code === countryA)?.std}</span>
                </div>
                <div className="card-body p-3">
                  <p className="text-secondary text-xs mb-0" style={{ lineHeight: "1.5" }}>
                    {report.methodologyA}
                  </p>
                </div>
              </div>
            </div>

            <div className="col-md-6">
              <div className="card h-100 border-light shadow-xs bg-white" style={{ borderRadius: "12px" }}>
                <div className="card-header bg-secondary text-white border-0 py-3 px-3 d-flex flex-wrap gap-2 justify-content-between align-items-center" style={{ borderTopLeftRadius: "12px", borderTopRightRadius: "12px" }}>
                  <span className="font-weight-bold text-xs d-flex align-items-center gap-1.5">
                    <span style={{ fontSize: "16px" }}>{COUNTRIES.find(c => c.code === countryB)?.icon}</span>
                    MÉTHODOLOGIE : {selectedCountryBName.toUpperCase()}
                  </span>
                  <span className="badge bg-dark text-xxs" style={{ fontSize: "9px" }}>{COUNTRIES.find(c => c.code === countryB)?.std}</span>
                </div>
                <div className="card-body p-3">
                  <p className="text-secondary text-xs mb-0" style={{ lineHeight: "1.5" }}>
                    {report.methodologyB}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* BIASES & OBSTACLES CHECKLIST */}
          <div className="card border-light shadow-xs bg-white" style={{ borderRadius: "12px" }}>
            <div className="card-header bg-transparent border-bottom-0 pt-3 pb-0 px-3">
              <h4 className="h6 font-weight-bold text-dark mb-0 d-flex align-items-center gap-2">
                <i className="fa-solid fa-triangle-exclamation text-danger"></i>
                Biais de Comparabilité & Obstacles à l'Intégration
              </h4>
              <p className="text-muted text-xxs mb-0 mt-0.5">Écarts méthodologiques bloquant une fusion directe des bases de données régionales.</p>
            </div>
            <div className="card-body p-3">
              <div className="d-flex flex-column gap-2">
                {report.biases.map((bias, idx) => (
                  <div key={`bias_${idx}`} className="p-2.5 rounded bg-danger bg-opacity-5 border border-danger border-opacity-10 d-flex gap-2.5 align-items-start">
                    <span className="text-danger mt-0.5" style={{ fontSize: "14px" }}>
                      <i className="fa-solid fa-circle-xmark"></i>
                    </span>
                    <span className="text-secondary text-xs" style={{ lineHeight: "1.4" }}>{bias}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* DETAILED RECOMMENDATIONS */}
          <div className="card border-light shadow-xs bg-white" style={{ borderRadius: "12px" }}>
            <div className="card-header bg-transparent border-bottom-0 pt-3 pb-0 px-3">
              <h4 className="h6 font-weight-bold text-dark mb-0 d-flex align-items-center gap-2">
                <i className="fa-solid fa-circle-check text-success"></i>
                Feuille de Route pour l'Harmonisation (Standards Banque Mondiale)
              </h4>
              <p className="text-muted text-xxs mb-0 mt-0.5">Actions techniques requises par les instituts de statistique nationaux pour combler les écarts.</p>
            </div>
            <div className="card-body p-3">
              <div className="d-flex flex-column gap-2.5">
                {report.recommendations.map((rec, idx) => (
                  <div key={`rec_${idx}`} className="p-2.5 rounded bg-success bg-opacity-5 border border-success border-opacity-10 d-flex gap-3 align-items-start">
                    <span className="badge bg-success text-white d-flex align-items-center justify-content-center px-2 py-1 rounded-circle" style={{ width: "20px", height: "20px", fontSize: "10px" }}>
                      {idx + 1}
                    </span>
                    <span className="text-dark text-xs" style={{ lineHeight: "1.4" }}>{rec}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

        </div>
      )}

      {/* PRINTABLE DIPLOMA/REPORT MODAL BACKDROP */}
      {showPrintable && report && (
        <div className="modal show d-block" tabIndex={-1} style={{ backgroundColor: "rgba(15, 23, 42, 0.75)", zIndex: 1050 }}>
          <div className="modal-dialog modal-lg modal-dialog-scrollable">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: "16px" }}>
              <div className="modal-header bg-light border-0 py-3 px-4">
                <h5 className="modal-title font-weight-bold text-dark text-sm">Aperçu du Rapport de Convergence Inter-États</h5>
                <button type="button" className="btn-close" onClick={() => setShowPrintable(false)} aria-label="Close"></button>
              </div>
              <div className="modal-body p-2 p-md-4 bg-white" id="printable-note-area">
                
                {/* Official Cert Document Border styling */}
                <div className="p-4 border border-secondary border-3" style={{ borderStyle: "double !important", minHeight: "650px", position: "relative", backgroundColor: "#FCFCF9" }}>
                  
                  {/* Background Watermark look */}
                  <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)", opacity: 0.03, pointerEvents: "none", zIndex: 0, width: "350px", height: "350px" }}>
                    <i className="fa-solid fa-earth-africa" style={{ fontSize: "350px", color: "#002244" }}></i>
                  </div>

                  <div className="text-center mb-4" style={{ position: "relative", zIndex: 1 }}>
                    <span className="badge bg-dark px-3 py-1 text-white text-xxs font-weight-bold tracking-wider uppercase mb-2">HISWACA REGIONAL COORDINATION COMMITTEE</span>
                    <h3 className="h5 font-weight-bold text-dark uppercase mb-1" style={{ letterSpacing: "1px" }}>NOTE D'ORIENTATION MÉTHODOLOGIQUE</h3>
                    <p className="text-muted text-xxs mb-0">Harmonisation des Statistiques en Afrique de l'Ouest et du Centre</p>
                    <div className="d-flex justify-content-center my-3">
                      <div className="bg-secondary" style={{ height: "2px", width: "100px" }}></div>
                    </div>
                  </div>

                  <div className="row text-xs mb-4" style={{ position: "relative", zIndex: 1 }}>
                    <div className="col-6">
                      <span className="text-muted d-block text-xxs uppercase">PROJET FINANCE PAR :</span>
                      <strong className="text-dark">La Banque Mondiale (BM)</strong>
                    </div>
                    <div className="col-6 text-end">
                      <span className="text-muted d-block text-xxs uppercase">DATE DE PRODUCTION :</span>
                      <strong className="text-dark">Juillet 2026</strong>
                    </div>
                  </div>

                  <div className="p-3 bg-light rounded border mb-4" style={{ position: "relative", zIndex: 1 }}>
                    <div className="row g-2 text-xs">
                      <div className="col-md-4">
                        <span className="text-muted text-xxs d-block">PAYS EN CONVERGENCE :</span>
                        <strong className="text-dark">{selectedCountryAName} ⚔️ {selectedCountryBName}</strong>
                      </div>
                      <div className="col-md-5">
                        <span className="text-muted text-xxs d-block">INDICATEUR STATISTIQUE ANALYSÉ :</span>
                        <strong className="text-dark">{selectedIndicatorName}</strong>
                      </div>
                      <div className="col-md-3 text-md-end">
                        <span className="text-muted text-xxs d-block">CONVERGENCE GLOBALE :</span>
                        <strong className="text-dark">{(100 - report.divergenceScore)}%</strong>
                      </div>
                    </div>
                  </div>

                  <div className="text-xs text-dark" style={{ position: "relative", zIndex: 1 }}>
                    <h5 className="font-weight-bold text-dark text-xxs uppercase border-bottom pb-1 mb-2">1. Synthèse de l'Écart Méthodologique</h5>
                    <p className="font-serif text-secondary mb-4" style={{ fontSize: "12px", lineHeight: "1.5", fontStyle: "italic" }}>
                      "{report.reportSummary}"
                    </p>

                    <h5 className="font-weight-bold text-dark text-xxs uppercase border-bottom pb-1 mb-2">2. Diagnostics Comparatifs</h5>
                    <div className="row g-3 mb-4">
                      <div className="col-12 col-sm-6">
                        <div className="p-2 bg-light border rounded">
                          <span className="font-weight-bold d-block text-xxs text-secondary mb-1">Méthode de calcul - {selectedCountryAName}</span>
                          <span className="text-muted d-block leading-normal" style={{ fontSize: "10px" }}>{report.methodologyA}</span>
                        </div>
                      </div>
                      <div className="col-12 col-sm-6">
                        <div className="p-2 bg-light border rounded">
                          <span className="font-weight-bold d-block text-xxs text-secondary mb-1">Méthode de calcul - {selectedCountryBName}</span>
                          <span className="text-muted d-block leading-normal" style={{ fontSize: "10px" }}>{report.methodologyB}</span>
                        </div>
                      </div>
                    </div>

                    <h5 className="font-weight-bold text-dark text-xxs uppercase border-bottom pb-1 mb-2">3. Actions Recommandées de Convergence</h5>
                    <ol className="ps-3 mb-4" style={{ fontSize: "11px" }}>
                      {report.recommendations.map((rec, idx) => (
                        <li key={`rec_p_${idx}`} className="mb-1.5 text-muted">
                          <strong className="text-dark">Phase {idx + 1} :</strong> {rec}
                        </li>
                      ))}
                    </ol>
                  </div>

                  {/* Signatures at bottom */}
                  <div className="row g-3 pt-4 text-center text-xxs border-top mt-4" style={{ position: "relative", zIndex: 1 }}>
                    <div className="col-12 col-sm-4">
                      <p className="text-muted mb-0 uppercase tracking-wide">Comité de Pilotage Regional</p>
                      <span className="d-block font-weight-bold text-dark mt-2" style={{ fontFamily: "monospace" }}>[ HISWACA_REG_OK ]</span>
                    </div>
                    <div className="col-12 col-sm-4">
                      <p className="text-muted mb-0 uppercase tracking-wide">Directrice de Mission BM</p>
                      <span className="d-block font-weight-bold text-dark mt-2" style={{ fontStyle: "italic" }}>Dr. Aminata Touré</span>
                    </div>
                    <div className="col-12 col-sm-4">
                      <p className="text-muted mb-0 uppercase tracking-wide">Système Expert HISWACA IA</p>
                      <span className="d-block font-weight-bold text-dark mt-2" style={{ fontFamily: "monospace" }}>[ CERTIFIED_BY_GEMINI ]</span>
                    </div>
                  </div>

                </div>

              </div>
              <div className="modal-footer border-0 bg-light px-4 py-3 d-flex flex-column flex-sm-row justify-content-end gap-2 w-100">
                <button type="button" className="btn btn-secondary text-xs w-100 w-sm-auto" onClick={() => setShowPrintable(false)}>Fermer</button>
                <button
                  type="button"
                  className="btn btn-dark text-xs d-flex align-items-center justify-content-center gap-1.5 w-100 w-sm-auto"
                  onClick={() => {
                    const printContents = document.getElementById("printable-note-area")?.innerHTML;
                    const originalContents = document.body.innerHTML;
                    if (printContents) {
                      document.body.innerHTML = printContents;
                      window.print();
                      document.body.innerHTML = originalContents;
                      // Reload to restore React state safely
                      window.location.reload();
                    }
                  }}
                >
                  <i className="fa-solid fa-print"></i>
                  Imprimer la Note d'Orientation
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
