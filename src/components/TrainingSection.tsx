/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { useAuth } from "../hooks/useAuth";
import { dbService } from "../services/db";
import { motion, AnimatePresence } from "motion/react";

interface FeedbackItem {
  questionId: number;
  score: number;
  comment: string;
}

interface QuizResult {
  score: number;
  passed: boolean;
  globalFeedback: string;
  feedbacks: FeedbackItem[];
}

export default function TrainingSection() {
  const { user, updateProfile } = useAuth();
  const [activeSubTab, setActiveSubTab] = useState<"guides" | "exam">("guides");
  const [selectedGuideId, setSelectedGuideId] = useState<number>(1);

  // Quiz input states
  const [answers, setAnswers] = useState<{ [key: number]: string }>({
    1: "",
    2: "",
    3: "",
    4: ""
  });

  const [loading, setLoading] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);
  const [quizResult, setQuizResult] = useState<QuizResult | null>(null);
  const [showCertificateModal, setShowCertificateModal] = useState(false);

  // Pre-populate if already certified in profile
  useEffect(() => {
    if (user?.isCertified && user?.certificationScore) {
      setQuizResult({
        score: user.certificationScore,
        passed: true,
        globalFeedback: "Félicitations actives ! Votre accréditation officielle de terrain HISWACA est enregistrée avec succès sur votre profil d'équipe.",
        feedbacks: [
          { questionId: 1, score: Math.round(user.certificationScore * 0.25), comment: "Compétence démontrée sur la déontologie et le respect strict du secret statistique de la Banque Mondiale." },
          { questionId: 2, score: Math.round(user.certificationScore * 0.25), comment: "Excellente maîtrise du protocole de remplacement et de la rigueur d'échantillonnage de la grappe." },
          { questionId: 3, score: Math.round(user.certificationScore * 0.25), comment: "Posture d'écoute et de diplomatie communautaire hautement satisfaisante." },
          { questionId: 4, score: Math.round(user.certificationScore * 0.25), comment: "Intégrité irréprochable concernant l'imputation des valeurs et la vérification de la cohérence." }
        ]
      });
    }
  }, [user]);

  const guides = [
    {
      id: 1,
      title: "Échantillonnage Systématique & Cartographie",
      icon: "fa-map-location-dot",
      color: "#009FDA",
      bgLight: "#F0F9FF",
      summary: "Comprendre la sélection scientifique des ménages pour éliminer les biais de sélection.",
      content: (
        <div className="text-secondary small">
          <p className="font-weight-medium text-dark">La méthode d'échantillonnage systématique est la pierre angulaire de la représentativité statistique du projet HISWACA :</p>
          <ul className="ps-3 d-flex flex-column gap-2 mb-3">
            <li><strong>Le Pas de Tirage (Intervalle)</strong> : Calculé en divisant le nombre total de logements de la grappe par la cible fixée (ex: 15 ménages par grappe). Vous devez suivre rigoureusement cet intervalle de saut géographique.</li>
            <li><strong>L'Origine Aléatoire</strong> : Le premier ménage est tiré au sort à partir d'un point de départ de la grappe, en présence du superviseur de zone.</li>
            <li><strong>Règle de Remplacement Strict</strong> : Un enquêteur n'est <span className="text-danger font-weight-bold">jamais autorisé</span> à remplacer un ménage absent ou refusant d'un simple geste. Le remplacement s'effectue uniquement à l'aide de la liste officielle ordonnée émise par le superviseur, après constatation d'inaccessibilité absolue.</li>
          </ul>
          <div className="p-3 bg-light rounded border-start border-3 border-info mb-1.5">
            <h6 className="font-weight-bold text-dark text-xs mb-1"><i className="fa-solid fa-triangle-exclamation text-info me-1.5"></i>Rappel de Terrain :</h6>
            <p className="mb-0 text-xxs">Chaque logement visité doit correspondre précisément aux coordonnées géographiques et aux identifiants uniques fournis sur votre feuille de route de collecte.</p>
          </div>
        </div>
      )
    },
    {
      id: 2,
      title: "Consentement Libre & Éthique",
      icon: "fa-handshake",
      color: "#10B981",
      bgLight: "#F0FDF4",
      summary: "Présenter l'enquête, garantir le secret statistique et rassurer les ménages.",
      content: (
        <div className="text-secondary small">
          <p className="font-weight-medium text-dark">L'instauration d'un climat de confiance est indispensable avant de poser la moindre question :</p>
          <ul className="ps-3 d-flex flex-column gap-2 mb-3">
            <li><strong>Déclaration Préalable</strong> : Présentez-vous poliment avec votre badge officiel HISWACA et la lettre d'accréditation signée par l'institution nationale.</li>
            <li><strong>Secret Statistique absolu</strong> : Expliquez clairement que toutes les informations recueillies sont couvertes par la loi sur le secret statistique. Les réponses sont agrégées de manière totalement anonyme et <span className="text-danger font-weight-bold">ne peuvent en aucun cas</span> être utilisées à des fins fiscales ou administratives individuelles.</li>
            <li><strong>Consentement Éclairé</strong> : Lisez le texte d'introduction éthique officiel de la tablette. Recueillez le consentement oral ou signé du chef de ménage avant de lancer la saisie.</li>
          </ul>
          <div className="p-3 bg-light rounded border-start border-3 border-success mb-1.5">
            <h6 className="font-weight-bold text-dark text-xs mb-1"><i className="fa-solid fa-circle-check text-success me-1.5"></i>Bonne Pratique :</h6>
            <p className="mb-0 text-xxs">Si le répondant exprime des craintes vis-à-vis des impôts, rassurez-le en lui montrant que l'application de saisie crypte les noms de famille et ne stocke que des agrégats démographiques globaux.</p>
          </div>
        </div>
      )
    },
    {
      id: 3,
      title: "Gestion des Obstacles & Refus",
      icon: "fa-people-group",
      color: "#F59E0B",
      bgLight: "#FEF3C7",
      summary: "Désamorcer la méfiance communautaire et résoudre les réticences locales.",
      content: (
        <div className="text-secondary small">
          <p className="font-weight-medium text-dark">Face aux résistances collectives ou individuelles, la diplomatie de terrain prévaut :</p>
          <ul className="ps-3 d-flex flex-column gap-2 mb-3">
            <li><strong>Le Dialogue et l'Écoute</strong> : Écoutez attentivement les frustrations des répondants sans jamais contredire ou argumenter agressivement. Validez leur point de vue avant d'apporter vos explications.</li>
            <li><strong>Implication des Leaders d'Opinion</strong> : En cas de blocage d'un village ou d'un quartier, demandez l'appui du superviseur pour organiser un dialogue préalable avec le chef de village, l'imam ou le président de l'association locale.</li>
            <li><strong>Expliquer les Retombées</strong> : Montrez que les statistiques permettent d'identifier les besoins en infrastructures (écoles, forages, centres de santé) pour l'allocation des futurs projets d'aide au développement (Banque Mondiale).</li>
          </ul>
          <div className="p-3 bg-light rounded border-start border-3 border-warning mb-1.5">
            <h6 className="font-weight-bold text-dark text-xs mb-1"><i className="fa-solid fa-user-shield text-warning me-1.5"></i>Mesure de Sécurité :</h6>
            <p className="mb-0 text-xxs">Ne forcez jamais l'accès physique à une concession si la tension ou la sécurité de l'équipe de collecte est menacée. Repliez-vous et informez immédiatement votre superviseur.</p>
          </div>
        </div>
      )
    },
    {
      id: 4,
      title: "Intégrité des Données & Tablette",
      icon: "fa-tablet-screen-button",
      color: "#8B5CF6",
      bgLight: "#F5F3FF",
      summary: "Contrôles de cohérence, gestion des pannes et absence d'imputation arbitraire.",
      content: (
        <div className="text-secondary small">
          <p className="font-weight-medium text-dark">L'intégrité déontologique de la saisie numérique garantit la qualité finale de l'indicateur :</p>
          <ul className="ps-3 d-flex flex-column gap-2 mb-3">
            <li><strong>Interdiction d'Imputer (Falsification)</strong> : Il est <span className="text-danger font-weight-bold">strictement interdit d'inventer</span> des valeurs ou d'estimer arbitrairement des réponses manquantes. Si une information est omise, repassez voir le répondant ou appelez-le pour compléter.</li>
            <li><strong>Contrôles de Cohérence Logique</strong> : Soyez attentifs aux alertes de cohérence de l'application (ex: nombre d'enfants déclarés supérieur au nombre de personnes composant le ménage). Corrigez l'anomalie directement avec le répondant.</li>
            <li><strong>Sauvegarde et Synchronisation</strong> : Sauvegardez fréquemment vos fiches d'enquêtes sur la tablette et synchronisez vos résultats dès l'accès à un réseau mobile stable.</li>
          </ul>
          <div className="p-3 bg-light rounded border-start border-3 border-primary mb-1.5">
            <h6 className="font-weight-bold text-dark text-xs mb-1"><i className="fa-solid fa-network-wired text-primary me-1.5"></i>Gestion Hors-ligne :</h6>
            <p className="mb-0 text-xxs">La plateforme stocke les données localement de manière sécurisée en cas de panne réseau. N'éteignez pas brutalement la tablette sans avoir validé l'état de la fiche.</p>
          </div>
        </div>
      )
    }
  ];

  const handleInputChange = (questionId: number, value: string) => {
    setAnswers(prev => ({ ...prev, [questionId]: value }));
  };

  const handleResetQuiz = () => {
    setQuizResult(null);
    setQuizError(null);
    setAnswers({
      1: "",
      2: "",
      3: "",
      4: ""
    });
  };

  const submitQuiz = async () => {
    setLoading(true);
    setQuizError(null);

    // Validate that all questions are answered and have reasonable length
    const unanswered = Object.entries(answers).filter(([_, text]) => (text as string).trim().length < 20);
    if (unanswered.length > 0) {
      setQuizError("Veuillez rédiger des réponses complètes et détaillées (minimum 20 caractères par cas pratique) pour être évalué par l'IA.");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/evaluate-quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answers: Object.entries(answers).map(([id, text]) => ({ questionId: parseInt(id), answer: text })),
          investigatorName: user ? `${user.firstName} ${user.lastName}` : "Candidat"
        })
      });

      if (!response.ok) {
        throw new Error("Impossible d'accéder au service d'évaluation de l'IA.");
      }

      const result: QuizResult = await response.json();
      setQuizResult(result);

      // Save to user profile if passed
      if (result.passed && user) {
        await updateProfile({
          isCertified: true,
          certificationScore: result.score,
          certifiedAt: new Date().toISOString()
        });

        // Audit log action
        await dbService.logAction(
          user.uid,
          `${user.firstName} ${user.lastName}`,
          user.role,
          "CERTIFICATION_AGENT",
          `Accréditation officielle obtenue à l'examen d'aptitude terrain (Score : ${result.score}/100)`
        );
      }
    } catch (err: any) {
      console.warn(err);
      setQuizError("Une erreur est survenue lors de l'analyse par l'IA. Veuillez réessayer dans quelques instants.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="d-flex flex-column gap-4 animate-fade-in" style={{ fontFamily: '"Inter", sans-serif' }}>
      
      {/* 1. HERO HEADER AREA */}
      <div className="card border-0 shadow-sm overflow-hidden text-white" style={{ borderRadius: "18px", background: "linear-gradient(135deg, #002244 0%, #004B87 100%)" }}>
        <div className="p-3 p-md-5 d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-4">
          <div className="max-w-xl">
            <span className="badge bg-info text-white font-weight-bold px-3 py-1.5 rounded-pill text-uppercase mb-3 tracking-wider d-inline-flex align-items-center gap-1.5" style={{ fontSize: "10px", backgroundColor: "#009FDA" }}>
              <i className="fa-solid fa-graduation-cap"></i> Formation Méthodologique HISWACA
            </span>
            <h2 className="h4 font-weight-bold tracking-tight text-white mb-2">Centre d'Apprentissage & de Certification de Terrain</h2>
            <p className="text-white-50 small mb-0 text-justify" style={{ lineHeight: "1.5" }}>
              Formez-vous aux protocoles de collecte de la Banque Mondiale, maîtrisez les enjeux d'échantillonnage de grappes et soumettez vos réponses pour validation par l'IA afin d'obtenir votre badge officiel d'aptitude de terrain.
            </p>
          </div>

          <div className="bg-white bg-opacity-10 p-4 rounded-4 border border-white border-opacity-10 text-center d-flex flex-column align-items-center justify-content-center min-w-[200px] shadow-sm">
            {user?.isCertified ? (
              <>
                <div className="text-warning mb-2 animate-bounce">
                  <i className="fa-solid fa-award fa-3x" style={{ color: "#FBBF24" }}></i>
                </div>
                <strong className="text-white text-xs text-uppercase tracking-wider">Accréditation Active</strong>
                <span className="h4 text-warning font-weight-bold my-1 d-block" style={{ color: "#FBBF24" }}>{user.certificationScore}/100</span>
                <small className="text-white-50 text-xxs">Certifié le {new Date(user.certifiedAt || "").toLocaleDateString("fr-FR")}</small>
                <button 
                  className="btn btn-warning btn-xs text-dark font-weight-bold mt-2.5 px-3 py-1 w-100 rounded-pill"
                  onClick={() => setShowCertificateModal(true)}
                  style={{ fontSize: "10px" }}
                >
                  <i className="fa-solid fa-file-pdf me-1"></i> Voir le diplôme
                </button>
              </>
            ) : (
              <>
                <div className="text-white-50 mb-2">
                  <i className="fa-solid fa-circle-notch fa-spin fa-3x text-white-50"></i>
                </div>
                <strong className="text-white text-xs text-uppercase tracking-wider">Statut Personnel</strong>
                <span className="badge bg-secondary bg-opacity-40 text-white font-weight-semibold my-2 text-xxs">Non Certifié</span>
                <small className="text-white-50 text-xxs">Examen en attente</small>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 2. SUB NAVIGATION TABS */}
      <div className="card border-0 shadow-sm p-1.5 bg-white d-flex flex-column flex-sm-row gap-2" style={{ borderRadius: "12px" }}>
        <button 
          className={`btn btn-sm flex-grow-1 font-weight-semibold py-2 d-flex align-items-center justify-content-center gap-2 border-0 ${activeSubTab === "guides" ? "text-white shadow-xs" : "text-secondary bg-transparent hover:bg-light"}`}
          onClick={() => setActiveSubTab("guides")}
          style={activeSubTab === "guides" ? { backgroundColor: "#009FDA", borderRadius: "8px" } : { borderRadius: "8px" }}
        >
          <i className="fa-solid fa-book-open"></i>
          <span>Fiches de Cours & Guides</span>
        </button>
        <button 
          className={`btn btn-sm flex-grow-1 font-weight-semibold py-2 d-flex align-items-center justify-content-center gap-2 border-0 ${activeSubTab === "exam" ? "text-white shadow-xs" : "text-secondary bg-transparent hover:bg-light"}`}
          onClick={() => setActiveSubTab("exam")}
          style={activeSubTab === "exam" ? { backgroundColor: "#009FDA", borderRadius: "8px" } : { borderRadius: "8px" }}
        >
          <i className="fa-solid fa-chalkboard-user"></i>
          <span>Examen d'Aptitude Terrain</span>
        </button>
      </div>

      {/* 3. CONTENTS */}
      <AnimatePresence mode="wait">
        {activeSubTab === "guides" ? (
          <motion.div
            key="guides"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.25 }}
            className="row g-3 g-md-4"
          >
            
            {/* List of Guides */}
            <div className="col-lg-4">
              <div className="card border-0 shadow-sm p-3 bg-white h-100 d-flex flex-column gap-2" style={{ borderRadius: "16px" }}>
                <h5 className="font-weight-bold text-dark text-xs mb-3 text-uppercase tracking-wider"><i className="fa-solid fa-list me-1.5 text-secondary"></i>Sommaire d'apprentissage</h5>
                {guides.map((g) => (
                  <button
                    key={g.id}
                    className="text-start p-3 border-0 transition-all d-flex align-items-start gap-3 h-100"
                    onClick={() => setSelectedGuideId(g.id)}
                    style={{
                      borderRadius: "12px",
                      backgroundColor: selectedGuideId === g.id ? g.bgLight : "transparent",
                      borderLeft: selectedGuideId === g.id ? `4px solid ${g.color}` : "4px solid transparent"
                    }}
                  >
                    <span className="p-2 rounded-3 d-flex align-items-center justify-content-center" style={{ backgroundColor: selectedGuideId === g.id ? "#ffffff" : g.bgLight, color: g.color }}>
                      <i className={`fa-solid ${g.icon}`}></i>
                    </span>
                    <div>
                      <strong className="d-block mb-1 text-xs" style={{ color: selectedGuideId === g.id ? "#002244" : "#475569" }}>{g.title}</strong>
                      <p className="text-secondary mb-0 text-xxs line-clamp-1">{g.summary}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Active Guide Viewer */}
            <div className="col-lg-8">
              <AnimatePresence mode="wait">
                {(() => {
                  const activeGuide = guides.find(g => g.id === selectedGuideId)!;
                  return (
                    <motion.div
                      key={selectedGuideId}
                      initial={{ opacity: 0, x: 15 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -15 }}
                      transition={{ duration: 0.2 }}
                      className="card border-0 shadow-sm p-3 p-md-4 bg-white h-100"
                      style={{ borderRadius: "16px" }}
                    >
                      <div className="d-flex flex-column flex-sm-row align-items-start align-items-sm-center text-center text-sm-start gap-3 border-bottom pb-3.5 mb-4">
                        <span className="text-white p-3.5 rounded-4 d-flex align-items-center justify-content-center shadow-xs" style={{ backgroundColor: activeGuide.color }}>
                          <i className={`fa-solid ${activeGuide.icon} fa-xl`}></i>
                        </span>
                        <div>
                          <h4 className="h5 font-weight-bold text-dark mb-1">{activeGuide.title}</h4>
                          <p className="text-secondary small mb-0">{activeGuide.summary}</p>
                        </div>
                      </div>

                      <div className="pe-1" style={{ minHeight: "220px" }}>
                        {activeGuide.content}
                      </div>
                    </motion.div>
                  );
                })()}
              </AnimatePresence>
            </div>

          </motion.div>
        ) : (
          <motion.div
            key="exam"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.25 }}
            className="card border-0 shadow-sm p-3 p-md-4 bg-white"
            style={{ borderRadius: "16px" }}
          >
          
          {/* HEADER EXAM */}
          <div className="border-bottom pb-3 mb-4">
            <h4 className="h5 font-weight-bold text-dark mb-1 d-flex align-items-center gap-2">
              <i className="fa-solid fa-file-signature text-info" style={{ color: "#009FDA" }}></i>
              Formulaire de Certification Terrain (Examen d'Aptitude)
            </h4>
            <p className="text-secondary small mb-0">
              Rédigez vos réponses détaillées aux situations réelles suivantes de collecte démographique pour examen par le module de correction de l'IA.
            </p>
          </div>

          {/* ERROR ALERT */}
          {quizError && (
            <div className="alert alert-danger p-3 rounded-3 mb-4 small d-flex align-items-start gap-2 animate-fade-in" role="alert">
              <i className="fa-solid fa-triangle-exclamation fa-lg mt-0.5"></i>
              <div>
                <strong className="d-block mb-0.5">Erreur de soumission</strong>
                <p className="mb-0 text-danger-emphasis">{quizError}</p>
              </div>
            </div>
          )}

          {/* IF QUIZ RESULT / EVALUATION SHOWN */}
          {quizResult ? (
            <div className="d-flex flex-column gap-4 animate-fade-in">
              
              {/* RESULTS CARD */}
              <div className="p-4 rounded-4 border d-flex flex-column flex-md-row align-items-center justify-content-between gap-4" style={{ backgroundColor: quizResult.passed ? "#F0FDF4" : "#FEF2F2", borderColor: quizResult.passed ? "#86EFAC" : "#FCA5A5" }}>
                <div className="d-flex flex-column flex-sm-row align-items-center text-center text-sm-start gap-3 gap-sm-4">
                  
                  {/* Gauge score circle */}
                  <div className="position-relative d-flex align-items-center justify-content-center" style={{ width: "90px", height: "90px" }}>
                    <svg width="90" height="90" style={{ transform: "rotate(-90deg)" }}>
                      <circle cx="45" cy="45" r="38" stroke="#ffffff" strokeWidth="6" fill="transparent" />
                      <circle 
                        cx="45" 
                        cy="45" 
                        r="38" 
                        stroke={quizResult.passed ? "#10B981" : "#EF4444"} 
                        strokeWidth="6" 
                        strokeDasharray={2 * Math.PI * 38}
                        strokeDashoffset={2 * Math.PI * 38 * (1 - quizResult.score / 100)}
                        strokeLinecap="round"
                        fill="transparent" 
                        style={{ transition: "stroke-dashoffset 0.8s ease" }}
                      />
                    </svg>
                    <div className="position-absolute text-center">
                      <span className="h4 font-weight-bold mb-0 text-dark d-block">{quizResult.score}</span>
                      <small className="text-secondary text-xxs font-weight-bold" style={{ fontSize: "8px" }}>sur 100</small>
                    </div>
                  </div>

                  <div>
                    <h5 className={`h6 font-weight-bold mb-1 ${quizResult.passed ? "text-success" : "text-danger"}`}>
                      {quizResult.passed ? (
                        <>
                          <i className="fa-solid fa-circle-check me-1.5 animate-pulse"></i>
                          Félicitations, Accréditation Validée !
                        </>
                      ) : (
                        <>
                          <i className="fa-solid fa-circle-xmark me-1.5"></i>
                          Accréditation non obtenue
                        </>
                      )}
                    </h5>
                    <p className="text-secondary text-xs mb-0 text-justify" style={{ lineHeight: "1.4", maxWidth: "480px" }}>
                      {quizResult.globalFeedback}
                    </p>
                  </div>
                </div>

                <div className="d-flex flex-row flex-md-column gap-2 w-100 w-md-auto justify-content-end">
                  {quizResult.passed ? (
                    <button 
                      className="btn text-white btn-sm px-4 py-2 font-weight-bold d-flex align-items-center justify-content-center gap-2 shadow-xs w-100"
                      onClick={() => setShowCertificateModal(true)}
                      style={{ backgroundColor: "#10B981", borderRadius: "10px", border: "none" }}
                    >
                      <i className="fa-solid fa-award"></i>
                      <span>Voir le diplôme</span>
                    </button>
                  ) : (
                    <button 
                      className="btn btn-danger btn-sm px-4 py-2 font-weight-bold d-flex align-items-center justify-content-center gap-2 w-100"
                      onClick={handleResetQuiz}
                      style={{ borderRadius: "10px" }}
                    >
                      <i className="fa-solid fa-rotate-left"></i>
                      <span>Recommencer le test</span>
                    </button>
                  )}
                </div>
              </div>

              {/* QUESTIONS DETAIL FEEDBACKS */}
              <div>
                <h5 className="font-weight-bold text-dark text-xs mb-3 text-uppercase tracking-wider">Analyse détaillée de vos acquis</h5>
                <div className="d-flex flex-column gap-3">
                  {quizResult.feedbacks.map((f, idx) => (
                    <div key={idx} className="card p-3 border bg-light bg-opacity-40" style={{ borderRadius: "12px" }}>
                      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2 mb-2 border-bottom pb-2">
                        <strong className="text-dark" style={{ fontSize: "12px" }}>
                          Cas Pratique 0{f.questionId} : {
                            f.questionId === 1 ? "Déontologie & Secret Statistique" :
                            f.questionId === 2 ? "Méthodologie de l'Échantillonnage" :
                            f.questionId === 3 ? "Dialogue Communautaire" : "Intégrité des Données"
                          }
                        </strong>
                        <span className={`badge ${f.score >= 18 ? "bg-success bg-opacity-10 text-success" : f.score >= 12 ? "bg-warning bg-opacity-10 text-warning" : "bg-danger bg-opacity-10 text-danger"} font-weight-bold font-mono text-xs`} style={{ borderRadius: "6px" }}>
                          Note : {f.score}/25
                        </span>
                      </div>
                      
                      {/* Your response excerpt */}
                      <div className="p-2 rounded bg-white text-muted mb-2 border-start border-3" style={{ fontSize: "11px", fontStyle: "italic" }}>
                        "{answers[f.questionId] || "Réponse sauvegardée dans votre dossier."}"
                      </div>
                      
                      {/* Teacher evaluation comment */}
                      <p className="text-secondary text-xs mb-0 text-justify" style={{ lineHeight: "1.4" }}>
                        <strong className="text-dark d-block mb-0.5 text-xxs text-uppercase tracking-wider" style={{ color: "#475569" }}><i className="fa-solid fa-wand-magic-sparkles text-info me-1"></i>Critique d'Expert IA :</strong>
                        {f.comment}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          ) : (
            
            /* EXAM QUESTIONS LIST FORM */
            <div className="d-flex flex-column gap-4">
              
              <div className="card p-3 rounded-4 bg-light bg-opacity-40 border border-info border-opacity-20 d-flex flex-row align-items-start gap-3">
                <i className="fa-solid fa-circle-info text-info fa-lg mt-0.5" style={{ color: "#009FDA" }}></i>
                <div className="small">
                  <strong className="text-dark">Exigences méthodologiques Banque Mondiale :</strong>
                  <p className="text-secondary mb-0 text-xxs mt-0.5">
                    Chaque cas pratique doit être rédigé sous forme de court paragraphe argumenté en français. L'IA étudiera l'adéquation de vos propositions de posture face aux exigences du guide officiel. Vous devez obtenir une note totale de <strong>80/100</strong> pour être accrédité.
                  </p>
                </div>
              </div>

              {/* Q1 */}
              <div className="form-group mb-3 mb-md-0">
                <label className="form-label font-weight-bold text-dark text-xs mb-2">
                  Cas Pratique 1 : Un chef de ménage refuse de participer à l'enquête car il craint que ses déclarations de revenus ne soient transmises aux impôts. Comment gérez-vous cette objection ? *
                </label>
                <textarea
                  className="form-control text-xs"
                  rows={3}
                  placeholder="Rédigez votre explication déontologique détaillée..."
                  value={answers[1]}
                  onChange={(e) => handleInputChange(1, e.target.value)}
                  disabled={loading}
                  maxLength={500}
                />
                <div className="d-flex justify-content-between align-items-center mt-1">
                  <small className="text-muted text-xxs">Conseil : Mentionnez le secret statistique et la Banque Mondiale.</small>
                  <small className="text-muted text-xxs font-mono">{answers[1].length}/500</small>
                </div>
              </div>

              {/* Q2 */}
              <div className="form-group mb-3 mb-md-0">
                <label className="form-label font-weight-bold text-dark text-xs mb-2">
                  Cas Pratique 2 : Lors de l'échantillonnage systématique d'une grappe, vous trouvez que le logement sélectionné est abandonné ou détruit. Quelle est la procédure exacte à appliquer ? *
                </label>
                <textarea
                  className="form-control text-xs"
                  rows={3}
                  placeholder="Décrivez précisément les étapes de remplacement méthodologique..."
                  value={answers[2]}
                  onChange={(e) => handleInputChange(2, e.target.value)}
                  disabled={loading}
                  maxLength={500}
                />
                <div className="d-flex justify-content-between align-items-center mt-1">
                  <small className="text-muted text-xxs">Conseil : Expliquez le rôle du superviseur et la liste ordonnée.</small>
                  <small className="text-muted text-xxs font-mono">{answers[2].length}/500</small>
                </div>
              </div>

              {/* Q3 */}
              <div className="form-group mb-3 mb-md-0">
                <label className="form-label font-weight-bold text-dark text-xs mb-2">
                  Cas Pratique 3 : À votre arrivée dans un quartier, un groupe de résidents en colère refuse de vous laisser entrer en affirmant que les précédentes enquêtes n'ont rien changé à leur quotidien. Comment réagissez-vous ? *
                </label>
                <textarea
                  className="form-control text-xs"
                  rows={3}
                  placeholder="Décrivez votre méthode de dialogue communautaire et de désamorçage de conflit..."
                  value={answers[3]}
                  onChange={(e) => handleInputChange(3, e.target.value)}
                  disabled={loading}
                  maxLength={500}
                />
                <div className="d-flex justify-content-between align-items-center mt-1">
                  <small className="text-muted text-xxs">Conseil : Parlez d'écoute, de relais communautaires et d'utilité publique.</small>
                  <small className="text-muted text-xxs font-mono">{answers[3].length}/500</small>
                </div>
              </div>

              {/* Q4 */}
              <div className="form-group mb-3 mb-md-0">
                <label className="form-label font-weight-bold text-dark text-xs mb-2">
                  Cas Pratique 4 : Vous constatez en fin de journée qu'un questionnaire validé sur votre tablette contient une incohérence flagrante ou une omission majeure (ex: âge de la mère inférieur à l'âge de l'aîné). Que faites-vous ? *
                </label>
                <textarea
                  className="form-control text-xs"
                  rows={3}
                  placeholder="Comment corrigez-vous cette omission pour garantir l'intégrité ?"
                  value={answers[4]}
                  onChange={(e) => handleInputChange(4, e.target.value)}
                  disabled={loading}
                  maxLength={500}
                />
                <div className="d-flex justify-content-between align-items-center mt-1">
                  <small className="text-muted text-xxs">Conseil : Rappelez l'interdiction de falsifier des valeurs.</small>
                  <small className="text-muted text-xxs font-mono">{answers[4].length}/500</small>
                </div>
              </div>

              {/* ACTION BUTTON */}
              <div className="d-flex flex-column flex-sm-row justify-content-sm-end mt-2">
                <button
                  className="btn text-white px-5 py-2.5 font-weight-bold d-flex align-items-center justify-content-center gap-2"
                  style={{ backgroundColor: "#009FDA", borderRadius: "10px", border: "none" }}
                  onClick={submitQuiz}
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-1.5" role="status" aria-hidden="true" />
                      Évaluation IA en cours...
                    </>
                  ) : (
                    <>
                      <i className="fa-solid fa-circle-check"></i>
                      Soumettre mes réponses pour évaluation par l'IA
                    </>
                  )}
                </button>
              </div>

            </div>
          )}

        </motion.div>
      )}
      </AnimatePresence>

      {/* 4. DIPLOME CERTIFICATE MODAL */}
      {showCertificateModal && user && (
        <div className="modal show d-block bg-dark bg-opacity-75 animate-fade-in" style={{ zIndex: 1050 }} tabIndex={-1}>
          <div className="modal-dialog modal-lg modal-dialog-centered">
            <div className="modal-content border-0 bg-transparent shadow-none" style={{ borderRadius: "20px" }}>
              
              {/* CERTIFICATE BACKGROUND CARD */}
              <div className="card border-0 p-4 p-md-5 bg-white position-relative text-center overflow-hidden shadow-2xl" 
                style={{ 
                  borderRadius: "16px", 
                  border: "12px double #B45309",
                  background: "radial-gradient(circle, #FCFBF7 0%, #F5F1E6 100%)",
                  boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.45)"
                }}
                id="certificate_pdf_area"
              >
                
                {/* Close Button on print hide */}
                <button 
                  type="button" 
                  className="btn-close position-absolute top-0 end-0 m-4 shadow-none d-print-none" 
                  onClick={() => setShowCertificateModal(false)}
                ></button>

                {/* Print Banner info for desktop */}
                <div className="mb-4 d-print-none text-end">
                  <button 
                    className="btn btn-dark btn-sm font-weight-bold px-3 d-inline-flex align-items-center gap-1.5 shadow-sm"
                    onClick={() => window.print()}
                    style={{ borderRadius: "6px" }}
                  >
                    <i className="fa-solid fa-print"></i>
                    <span>Imprimer / Exporter PDF</span>
                  </button>
                </div>

                {/* Institution logos header */}
                <div className="d-flex flex-column flex-sm-row justify-content-between align-items-center px-2 px-sm-4 mb-4 gap-3">
                  <div className="text-start">
                    <span className="text-secondary font-weight-bold font-mono tracking-wider text-uppercase" style={{ fontSize: "10px" }}>PROJET INTEGRATION REGIONALE</span>
                    <strong className="d-block text-dark font-weight-bold" style={{ fontSize: "12px", color: "#002244" }}>HISWACA PORTAL</strong>
                  </div>
                  <div>
                    <i className="fa-solid fa-globe fa-2x text-amber-800" style={{ color: "#92400E" }} />
                  </div>
                  <div className="text-end">
                    <span className="text-secondary font-weight-bold font-mono tracking-wider text-uppercase" style={{ fontSize: "10px" }}>BANQUE MONDIALE</span>
                    <strong className="d-block text-dark font-weight-bold" style={{ fontSize: "12px", color: "#002244" }}>ACCREDITATION</strong>
                  </div>
                </div>

                <hr className="my-3 border-amber-800 opacity-20" style={{ borderColor: "#92400E" }} />

                {/* Certificate Core Header */}
                <div className="py-4">
                  <h1 className="font-weight-bold text-uppercase tracking-wide mb-2 text-amber-900" style={{ fontFamily: "Georgia, serif", fontSize: "24px", color: "#78350F" }}>
                    Certificat d'Aptitude Opérationnelle
                  </h1>
                  <h2 className="text-secondary font-mono text-xs text-uppercase tracking-widest mb-4">
                    Expert de Collecte Terrain HISWACA
                  </h2>
                  <p className="text-secondary font-sans text-xs italic mb-4">
                    Le comité d'évaluation académique de la Banque Mondiale certifie que :
                  </p>

                  {/* USER NAME DISPLAY */}
                  <h3 className="h3 font-weight-bold my-3 text-dark text-uppercase border-bottom pb-2 max-w-md mx-auto" style={{ fontFamily: "Georgia, serif", color: "#1E293B", borderBottomColor: "#92400E" }}>
                    {user.firstName} {user.lastName}
                  </h3>

                  <p className="text-secondary text-xs max-w-lg mx-auto leading-relaxed mt-4 px-3">
                    A complété avec succès et rigueur l'ensemble des modules d'évaluation méthodologique de la Banque Mondiale, incluant l'échantillonnage systématique de grappes, le recueil éthique de consentement, le désamorçage de résistance communautaire et la validation numérique de l'intégrité de données sur terminal mobile.
                  </p>
                </div>

                {/* Score badge & seals */}
                <div className="row justify-content-center align-items-center g-4 my-3">
                  <div className="col-4">
                    <div className="border border-amber-800 border-opacity-30 p-2 rounded text-center" style={{ backgroundColor: "#FCF6EB" }}>
                      <span className="text-secondary text-xxs font-weight-bold text-uppercase tracking-wider block mb-0.5">Note Obtenue</span>
                      <strong className="h5 text-amber-900 font-weight-bold mb-0 font-mono d-block" style={{ color: "#78350F" }}>{user.certificationScore}/100</strong>
                    </div>
                  </div>
                  <div className="col-4 d-flex justify-content-center">
                    {/* Watermark Crest Seal SVG */}
                    <svg width="72" height="72" viewBox="0 0 100 100" fill="none">
                      <polygon points="50,5 95,25 95,75 50,95 5,75 5,25" stroke="#B45309" strokeWidth="3" fill="#FEF3C7" fillOpacity="0.4" />
                      <circle cx="50" cy="50" r="32" stroke="#B45309" strokeWidth="1" fill="none" />
                      <path d="M40 35 L50 25 L60 35 L55 35 L55 65 L45 65 L45 35 Z" fill="#B45309" />
                      <text x="50" y="80" textAnchor="middle" fontSize="8" fontWeight="bold" fill="#B45309" fontFamily="monospace">HISWACA</text>
                    </svg>
                  </div>
                  <div className="col-4">
                    <div className="border border-amber-800 border-opacity-30 p-2 rounded text-center" style={{ backgroundColor: "#FCF6EB" }}>
                      <span className="text-secondary text-xxs font-weight-bold text-uppercase tracking-wider block mb-0.5">Identifiant</span>
                      <strong className="text-dark font-weight-bold font-mono text-xxs d-block">HW-{user.uid.substr(0, 8).toUpperCase()}</strong>
                    </div>
                  </div>
                </div>

                <hr className="my-4 border-amber-800 opacity-20" style={{ borderColor: "#92400E" }} />

                {/* Signatures */}
                <div className="d-flex flex-column flex-sm-row justify-content-between align-items-center px-2 px-sm-4 mt-4 text-xs gap-3">
                  <div className="text-center">
                    <span className="text-muted d-block text-xxs" style={{ fontStyle: "italic", textDecoration: "underline" }}>Directrice de Mission HISWACA</span>
                    <strong className="text-dark d-block mt-1 text-xxs font-weight-bold">Dr. Safietou DIENG</strong>
                  </div>
                  <div className="text-center text-secondary font-mono text-xxs">
                    Fait le {new Date(user.certifiedAt || "").toLocaleDateString("fr-FR")}
                  </div>
                  <div className="text-center">
                    <span className="text-muted d-block text-xxs" style={{ fontStyle: "italic", textDecoration: "underline" }}>Président d'Audit IA</span>
                    <strong className="text-dark d-block mt-1 text-xxs font-weight-bold">Gemini-3.5-flash System</strong>
                  </div>
                </div>

              </div>

            </div>
          </div>
        </div>
      )}

    </div>
  );
}
