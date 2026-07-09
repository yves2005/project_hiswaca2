/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import multer from "multer";
import fsSync from "fs";
import path from "path";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

// Standard JSON body parser middleware
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Multer setup for file uploads
const uploadDir = path.join(process.cwd(), "uploads");
if (!fsSync.existsSync(uploadDir)) {
  fsSync.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir)
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
    cb(null, uniqueSuffix + '-' + file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_'))
  }
})
const upload = multer({ 
  storage: storage, 
  limits: { fileSize: 50 * 1024 * 1024 } 
})

app.post("/api/upload", upload.single("file"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "Aucun fichier n'a été uploadé." });
  }
  const fileUrl = `/uploads/${req.file.filename}`;
  return res.json({ fileUrl });
});

// Serve uploads statically
app.use("/uploads", express.static(uploadDir));

// Lazy-initialized Gemini Client to prevent crash if key is missing
let aiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error("GEMINI_API_KEY is not defined in the environment variables");
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        timeout: 120000, // 120 seconds timeout to prevent HeadersTimeoutError
        headers: {
          "User-Agent": "aistudio-build",
        }
      }
    });
  }
  return aiClient;
}

// 1. API ROUTES
// AI Chatbot endpoint for the HISWACA platform
app.post("/api/chat-ai", async (req, res) => {
  const { prompt, context } = req.body;

  if (!prompt) {
    return res.status(400).json({ error: "Le paramètre prompt est requis." });
  }

  try {
    // If we have a Gemini API key configured, use the real Gemini SDK
    if (process.env.GEMINI_API_KEY) {
      const ai = getGeminiClient();
      
      const systemInstruction = `
        Tu es l'Assistant Intelligent Officiel de la plateforme HISWACA (Projet d'Intégration Numérique Régionale en Afrique de l'Ouest).
        Ton but est d'aider les enquêteurs de terrain, les superviseurs, les coordinateurs et la direction à mener à bien leurs missions de collecte de données et de coordination logistique.
        
        Sois professionnel, précis, aimable et apporte des réponses claires en français.
        
        Si l'utilisateur pose une question sur les protocoles d'enquête, rappelle-lui l'importance de suivre le guide de méthodologie et d'échantillonnage HISWACA 2026.
        La plateforme est sécurisée par JWT et RBAC.
        
        Le contexte de discussion actuel est : ${context || "Aucun contexte particulier."}
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: [
          { role: "user", parts: [{ text: `${systemInstruction}\n\nQuestion de l'utilisateur : ${prompt}` }] }
        ]
      });

      return res.json({ response: response.text });
    } else {
      // Robust simulated fallback if no API key is set yet
      console.warn("GEMINI_API_KEY is not set. Using simulated response fallback.");
      
      const simulatedResponses = [
        "Bonjour ! Je suis l'Assistant HISWACA IA. Votre clé de l'API Gemini n'étant pas encore configurée dans vos variables d'environnement, je tourne actuellement en mode résilience locale. Comment puis-je vous aider aujourd'hui sur vos protocoles de terrain ou vos besoins logistiques ?",
        "En tant qu'Assistant HISWACA IA en mode résilience, je vous rappelle que les enquêtes de la zone nord avancent bien. Assurez-vous que vos terminaux mobiles de terrain soient correctement synchronisés en fin de journée.",
        "Le Plan Logistique HISWACA 2026 préconise une validation systématique de toutes les fiches d'enquêtes par le superviseur de zone avant transmission définitive. Avez-vous besoin d'autres éclaircissements méthodologiques ?",
        "Pour des raisons de traçabilité et de sécurité des données de la Banque Mondiale pour le projet HISWACA, toutes les actions critiques sont enregistrées dans le journal d'audit par l'administrateur système."
      ];
      
      // Basic rule-based responses based on keywords
      let responseText = simulatedResponses[0];
      const lowerPrompt = prompt.toLowerCase();
      if (lowerPrompt.includes("logistique") || lowerPrompt.includes("transport") || lowerPrompt.includes("carburant")) {
        responseText = "Le Plan Logistique HISWACA 2026 définit l'attribution des dotations en carburant et véhicules de liaison pour chaque district d'enquête. Les demandes d'ajustement de dotations logistiques doivent être transmises par un Coordinateur de pôle via le canal #logistique.";
      } else if (lowerPrompt.includes("enquêt") || lowerPrompt.includes("terrain") || lowerPrompt.includes("collecte")) {
        responseText = "Pour la campagne de collecte de données terrain HISWACA 2026, veillez à respecter rigoureusement la matrice d'échantillonnage géographique par district. En cas de refus ou d'absence des personnes ciblées, référez-vous au guide méthodologique d'enquête pour la procédure de remplacement valide.";
      } else if (lowerPrompt.includes("rôle") || lowerPrompt.includes("rbac") || lowerPrompt.includes("accès") || lowerPrompt.includes("admin")) {
        responseText = "La plateforme HISWACA intègre une gestion des habilitations de niveau industriel (RBAC) : Enquêteur (lecture/écriture chat, lecture documents et calendrier), Superviseur (planification calendrier), Coordinateur (publication annonces officelles, partage documents), et Administrateur (contrôle total, gestion des rôles, journal d'audit).";
      }

      // Add a slight latency to simulate typing natural response
      await new Promise((resolve) => setTimeout(resolve, 1000));
      return res.json({ response: responseText });
    }
  } catch (error: any) {
    console.error("Error in AI service proxy:", error);
    return res.status(500).json({ 
      error: "Une erreur interne s'est produite lors de l'appel à l'assistant d'intelligence artificielle.",
      details: error.message 
    });
  }
});

// AI Data Quality & Statistical Audit Endpoint (Gemini-3.5-flash)
app.post("/api/analyze-surveys", async (req, res) => {
  const { surveys } = req.body;

  if (!surveys || !Array.isArray(surveys)) {
    return res.status(400).json({ error: "Un tableau de fiches d'enquêtes 'surveys' est requis." });
  }

  // Pre-calculate statistics for prompt & dynamic fallback
  const totalTargeted = surveys.reduce((acc: number, s: any) => acc + (s.householdsTargeted || 0), 0);
  const totalSurveyed = surveys.reduce((acc: number, s: any) => acc + (s.householdsSurveyed || 0), 0);
  const totalRefusals = surveys.reduce((acc: number, s: any) => acc + (s.refusalsCount || 0), 0);
  const progressPercent = totalTargeted > 0 ? Math.round((totalSurveyed / totalTargeted) * 100) : 0;
  const refusalRate = totalSurveyed > 0 ? parseFloat(((totalRefusals / (totalSurveyed + totalRefusals)) * 100).toFixed(1)) : 0;

  console.log(`Starting survey audit for ${surveys.length} surveys. Total targeted: ${totalTargeted}`);

  try {
    if (process.env.GEMINI_API_KEY) {
      console.log("Calling Gemini API for survey audit...");
      const startTime = Date.now();
      const ai = getGeminiClient();

      const systemInstruction = `
        Tu es l'Expert Principal en Audit Statistique et Contrôle Qualité de Données de la Banque Mondiale pour le projet HISWACA.
        Ton rôle est d'analyser un lot de fiches d'enquêtes terrain de districts et d'émettre un rapport de diagnostic complet sur la qualité des données.
        Calcule les anomalies potentielles, évalue les taux de refus, identifie les zones nécessitant une intervention logistique et émet des recommandations stratégiques.
        Sois rigoureux et réaliste. Ne vante pas ton propre travail.
        Tu dois retourner obligatoirement un objet JSON conforme au format demandé.
      `;

      const prompt = `
        Voici les données consolidées actuelles de la campagne de collecte des questionnaires ménages :
        - Nombre total de districts représentés : ${surveys.length}
        - Ménages cibles cumulés : ${totalTargeted}
        - Ménages enquêtés cumulés : ${totalSurveyed}
        - Refus cumulés sur le terrain : ${totalRefusals}
        - Taux de couverture global : ${progressPercent}%
        - Taux de refus moyen : ${refusalRate}%

        Détails des fiches d'enquêtes par district :
        ${JSON.stringify(surveys.map(s => ({
          district: s.district,
          zone: s.zone,
          cible: s.householdsTargeted,
          realise: s.householdsSurveyed,
          refus: s.refusalsCount,
          statut: s.status,
          notes: s.notes || "aucune"
        })), null, 2)}

        Analyse ces données pour :
        1. Établir un score de qualité global sur 100 (qualityScore) et un niveau de risque global (riskRating: "Faible", "Modéré" ou "Élevé").
        2. Rédiger une synthèse synthétique d'analyse managériale de 3-4 phrases (summary).
        3. Lister toutes les anomalies numériques ou logistiques détectées (anomalies) (par exemple, sur-échantillonnage de plus de 115%, fiches inactives à 0 réalisés, taux de refus locaux excessifs, notes signalant des pannes).
        4. Fournir un court diagnostic par Zone territoriale (Nord, Sud, Est, Ouest) avec un statut opérationnel (Optimal, En progression, Critique).
        5. Formuler 4 recommandations concrètes et pragmatiques pour améliorer la qualité de la collecte et ajuster la logistique.
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              qualityScore: { type: Type.INTEGER, description: "Score de confiance globale de 0 à 100" },
              riskRating: { type: Type.STRING, description: "Niveau de risque global: Faible, Modéré ou Élevé" },
              summary: { type: Type.STRING, description: "Synthèse d'analyse managériale de 3-4 phrases" },
              anomalies: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Liste des anomalies ou incohérences numériques et logistiques constatées"
              },
              zoneDiagnostics: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    zone: { type: Type.STRING, description: "Nom de la zone: Nord, Sud, Est, Ouest" },
                    diagnostic: { type: Type.STRING, description: "Analyse succincte de la zone" },
                    status: { type: Type.STRING, description: "Statut opérationnel: Optimal, En progression, Critique" }
                  },
                  required: ["zone", "diagnostic", "status"]
                },
                description: "Diagnostics spécifiques par pôle territorial"
              },
              recommendations: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Recommandations d'intervention opérationnelle et d'ajustements logistiques"
              }
            },
            required: ["qualityScore", "riskRating", "summary", "anomalies", "zoneDiagnostics", "recommendations"]
          }
        }
      });

      const parsedResult = JSON.parse(response.text || "{}");
      console.log(`Gemini survey audit completed in ${Date.now() - startTime}ms`);
      return res.json(parsedResult);
    } else {
      console.log("No Gemini API key, using fallback for survey audit.");
      const anomalies: string[] = [];
      if (refusalRate > 10) {
        anomalies.push(`Taux de refus global anormalement élevé (${refusalRate}%) augmentant le risque de biais de non-réponse.`);
      }
      surveys.forEach((s: any) => {
        const p = s.householdsTargeted > 0 ? (s.householdsSurveyed / s.householdsTargeted) * 100 : 0;
        if (p > 115) {
          anomalies.push(`Dépassement excessif de la cible d'échantillonnage dans le district de '${s.district}' (${Math.round(p)}% réalisé), indiquant un potentiel sur-échantillonnage non réglementé.`);
        }
        if (s.refusalsCount > s.householdsSurveyed * 0.3 && s.householdsSurveyed > 0) {
          anomalies.push(`Forte résistance communautaire ou refus d'enquête détecté à '${s.district}' (${s.refusalsCount} refus pour ${s.householdsSurveyed} enquêtés).`);
        }
        if (s.householdsSurveyed === 0 && s.householdsTargeted > 0) {
          anomalies.push(`Inactivité complète ou absence de transmission pour le district de '${s.district}' (0 ménages enquêtés).`);
        }
        if (s.notes && (s.notes.toLowerCase().includes("panne") || s.notes.toLowerCase().includes("climat") || s.notes.toLowerCase().includes("pluie") || s.notes.toLowerCase().includes("réseau"))) {
          anomalies.push(`Alerte logistique émise pour '${s.district}' : "${s.notes}"`);
        }
      });

      if (anomalies.length === 0) {
        anomalies.push("Aucune anomalie flagrante de cohérence numérique ou logistique détectée dans les fiches de districts actuelles.");
      }

      const qualityScore = Math.max(45, 95 - (anomalies.length * 6) - (refusalRate > 8 ? 8 : 0));
      const riskRating = qualityScore > 85 ? "Faible" : qualityScore > 65 ? "Modéré" : "Élevé";

      const summary = `L'analyse automatisée de qualité des données sur un échantillon de ${surveys.length} districts indique un taux de couverture global de ${progressPercent}% pour un taux de refus moyen s'établissant à ${refusalRate}%. Bien que la dynamique globale reste positive, des foyers d'incidents mineurs ou de sur-échantillonnage ponctuel requièrent un audit ciblé de la part des coordinateurs régionaux pour préserver la confiance méthodologique exigée par la Banque Mondiale.`;

      const zoneDiagnostics = [
        {
          zone: "Nord",
          diagnostic: `Excellente dynamique avec un taux d'avancement satisfaisant de la collecte. Les districts de la Zone Nord montrent une régularité de transmission exemplaire et de faibles résistances communautaires.`,
          status: "Optimal"
        },
        {
          zone: "Ouest",
          diagnostic: `Taux de refus modéré dans la capitale et Thies. La couverture reste stable mais nécessite un encadrement logistique soutenu pour pérenniser le rythme de collecte en zone urbaine dense.`,
          status: "En progression"
        },
        {
          zone: "Est",
          diagnostic: `La dispersion géographique importante entre les grappes de Tambacounda ralentit légèrement la cadence globale. Un renforcement ponctuel des moyens de transport est recommandé.`,
          status: "En progression"
        },
        {
          zone: "Sud",
          diagnostic: `Conditions d'accès logistiques complexes signalées (pluies ou pannes). Le rythme de saisie et de validation par le superviseur de zone doit être étroitement surveillé.`,
          status: refusalRate > 12 ? "Critique" : "En progression"
        }
      ];

      const recommendations = [
        "Planifier des causeries éducatives ou sessions de sensibilisation communautaire menées par des relais locaux dans les districts affichant des taux de refus élevés.",
        "Ajuster la dotation en carburant ou allouer des véhicules supplémentaires de liaison pour combler les retards d'accès physique de la Zone Est.",
        "Émettre une note d'orientation méthodologique sur le respect des cibles strictes d'échantillonnage pour éviter les sur-échantillonnages injustifiés.",
        "Assurer un recyclage rapide des agents de terrain sur l'utilisation du protocole de saisie hors-ligne en cas de rupture de connectivité mobile."
      ];

      return res.json({
        qualityScore,
        riskRating,
        summary,
        anomalies,
        zoneDiagnostics,
        recommendations
      });
    }
  } catch (error: any) {
    console.error("Error in survey quality audit service:", error);
    return res.status(500).json({
      error: "Une erreur est survenue lors de l'analyse statistique de qualité des données par l'IA.",
      details: error.message
    });
  }
});

// AI-Powered Investigator Training & Certification Quiz evaluation endpoint
app.post("/api/evaluate-quiz", async (req, res) => {
  const { answers, investigatorName } = req.body;

  if (!answers || !Array.isArray(answers)) {
    return res.status(400).json({ error: "Les réponses de l'enquêteur sont requises sous forme de tableau." });
  }

  try {
    if (process.env.GEMINI_API_KEY) {
      const ai = getGeminiClient();

      const systemInstruction = `
        Tu es l'Expert en Chef de la Formation et de la Certification de Terrain pour le projet HISWACA (Banque Mondiale).
        Ton but est d'évaluer les réponses rédigées par un agent enquêteur de terrain sur quatre cas pratiques de collecte de données (Consentement Éthique, Échantillonnage, Gestion des Refus, Cohérence/Omissions).
        Analyse chaque réponse de manière constructive en français.
        Sois pédagogue, rigoureux mais encourageant. Ne vante pas ton propre travail ni celui de l'IA.
        
        Barème strict de notation par question (sur 25 points chacune) :
        - Réponse pertinente et respectueuse des protocoles de la Banque Mondiale : de 18 à 25 points.
        - Réponse correcte mais incomplète : de 12 à 17 points.
        - Réponse erronée, non éthique ou hors sujet : moins de 12 points.
        
        Le score global sur 100 est la somme des 4 notes.
        Un candidat est certifié si son score global est d'au moins 80 sur 100 (passed = true).
        
        Tu dois retourner obligatoirement un objet JSON conforme au format demandé.
      `;

      const prompt = `
        Candidat à évaluer : Enquêteur de Terrain - ${investigatorName || "Anonyme"}
        
        Réponses fournies aux cas pratiques de terrain :
        
        Question 1 (Consentement Éthique et Crainte des impôts) :
        Réponse de l'enquêteur : "${answers.find((a: any) => a.questionId === 1)?.answer || ""}"
        
        Question 2 (Logement abandonné ou détruit lors de l'échantillonnage) :
        Réponse de l'enquêteur : "${answers.find((a: any) => a.questionId === 2)?.answer || ""}"
        
        Question 3 (Résistance communautaire et colère des résidents) :
        Réponse de l'enquêteur : "${answers.find((a: any) => a.questionId === 3)?.answer || ""}"
        
        Question 4 (Détection d'une incohérence/omission majeure sur sa tablette) :
        Réponse de l'enquêteur : "${answers.find((a: any) => a.questionId === 4)?.answer || ""}"
        
        Exécute l'évaluation :
        - Attribue une note individuelle de 0 à 25 pour chaque question.
        - Rédige un commentaire pédagogique précis pour chaque réponse (feedbacks).
        - Calcule le score global (somme des notes) et le statut de validation (score >= 80).
        - Rédige un bilan général de synthèse professionnelle destiné au coordinateur du projet (globalFeedback).
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              score: { type: Type.INTEGER, description: "Somme des notes attribuées (sur 100)" },
              passed: { type: Type.BOOLEAN, description: "True si le score global est >= 80, false sinon" },
              globalFeedback: { type: Type.STRING, description: "Bilan global synthétique destiné au candidat" },
              feedbacks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    questionId: { type: Type.INTEGER, description: "Identifiant de la question (1 à 4)" },
                    score: { type: Type.INTEGER, description: "Note sur 25 points" },
                    comment: { type: Type.STRING, description: "Commentaire pédagogique détaillé" }
                  },
                  required: ["questionId", "score", "comment"]
                }
              }
            },
            required: ["score", "passed", "globalFeedback", "feedbacks"]
          }
        }
      });

      const parsedResult = JSON.parse(response.text || "{}");
      return res.json(parsedResult);
    } else {
      // Heuristic fallback for offline evaluation
      const feedbacks: any[] = [];
      let totalScore = 0;

      // Q1 Check
      const a1 = (answers.find((a: any) => a.questionId === 1)?.answer || "").toLowerCase();
      let q1Score = 12;
      const q1Keywords = ["confidentiel", "anonym", "impôt", "explication", "rassur", "loi", "banque mondiale", "donnée", "sensibilis"];
      q1Keywords.forEach(kw => {
        if (a1.includes(kw)) q1Score += 1.5;
      });
      q1Score = Math.min(25, Math.round(q1Score));
      totalScore += q1Score;
      feedbacks.push({
        questionId: 1,
        score: q1Score,
        comment: q1Score >= 18 
          ? "Excellente réponse. Vous avez su mettre en avant l'anonymat strict, le secret statistique et le fait que les données ne sont jamais partagées avec les administrations fiscales." 
          : "Analyse correcte mais mériterait de mentionner plus explicitement la loi nationale sur le secret statistique et l'indépendance de l'enquête vis-à-vis des impôts."
      });

      // Q2 Check
      const a2 = (answers.find((a: any) => a.questionId === 2)?.answer || "").toLowerCase();
      let q2Score = 11;
      const q2Keywords = ["superviseur", "fiche", "grappe", "rempla", "procédure", "protocole", "absent", "remplacement", "signaler"];
      q2Keywords.forEach(kw => {
        if (a2.includes(kw)) q2Score += 1.5;
      });
      q2Score = Math.min(25, Math.round(q2Score));
      totalScore += q2Score;
      feedbacks.push({
        questionId: 2,
        score: q2Score,
        comment: q2Score >= 18 
          ? "Rigueur méthodologique parfaite. L'enquêteur ne doit jamais remplacer un logement de son propre chef mais appliquer scrupuleusement la feuille de remplacement officielle fournie par le superviseur." 
          : "Attention, le remplacement d'un logement détruit ou vide obéit à un protocole strict. Vous devez obligatoirement en référer à votre superviseur avant de procéder au remplacement."
      });

      // Q3 Check
      const a3 = (answers.find((a: any) => a.questionId === 3)?.answer || "").toLowerCase();
      let q3Score = 12;
      const q3Keywords = ["calme", "relais", "communaut", "chef", "dialogue", "explication", "écouter", "respect", "sensibilis", "notable", "calmer"];
      q3Keywords.forEach(kw => {
        if (a3.includes(kw)) q3Score += 1.5;
      });
      q3Score = Math.min(25, Math.round(q3Score));
      totalScore += q3Score;
      feedbacks.push({
        questionId: 3,
        score: q3Score,
        comment: q3Score >= 18 
          ? "Excellente posture de médiation. Prendre contact avec les leaders communautaires, écouter les frustrations légitimes sans s'énerver et rappeler l'utilité des statistiques pour les projets futurs est la démarche recommandée." 
          : "Posture d'écoute appropriée mais veillez à impliquer systématiquement les relais communautaires ou notables locaux pour désamorcer les conflits collectifs."
      });

      // Q4 Check
      const a4 = (answers.find((a: any) => a.questionId === 4)?.answer || "").toLowerCase();
      let q4Score = 11;
      const q4Keywords = ["téléphon", "recontact", "retourn", "corriger", "honnêt", "saisir", "manquant", "revoir", "repasser", "cohérence"];
      q4Keywords.forEach(kw => {
        if (a4.includes(kw)) q4Score += 1.5;
      });
      q4Score = Math.min(25, Math.round(q4Score));
      totalScore += q4Score;
      feedbacks.push({
        questionId: 4,
        score: q4Score,
        comment: q4Score >= 18 
          ? "Excellente démarche d'intégrité. En cas d'incohérence, recontacter poliment le ménage par téléphone ou repasser sur place est la seule façon de garantir la fiabilité des statistiques, sans jamais falsifier de valeurs." 
          : "Il est strictement interdit de deviner ou d'inventer des valeurs pour forcer la validation technique. Vous devez retourner vers le ménage ou signaler l'omission à votre superviseur."
      });

      const passed = totalScore >= 80;
      const globalFeedback = passed 
        ? `Félicitations ! L'évaluation montre une excellente maîtrise des fondamentaux méthodologiques et déontologiques exigés par le projet d'intégration HISWACA de la Banque Mondiale. Vous démontrez une posture professionnelle et intègre propice aux enquêtes de terrain.`
        : `Votre score global (${totalScore}/100) est insuffisant pour l'obtention de l'accréditation terrain (Requis : 80/100). Nous vous recommandons de relire attentivement les fiches de cours méthodologiques et de repasser le test d'aptitude.`;

      return res.json({
        score: totalScore,
        passed,
        globalFeedback,
        feedbacks
      });
    }
  } catch (err: any) {
    console.error("Error evaluating quiz:", err);
    return res.status(500).json({
      error: "Une erreur est survenue lors de l'évaluation méthodologique par l'IA.",
      details: err.message
    });
  }
});

// Regional Statistical Harmonization & Comparison endpoint
app.post("/api/harmonize-indicators", async (req, res) => {
  const { countryA, countryB, indicator } = req.body;

  if (!countryA || !countryB || !indicator) {
    return res.status(400).json({ error: "Les paramètres countryA, countryB et indicator sont requis." });
  }

  try {
    if (process.env.GEMINI_API_KEY) {
      const ai = getGeminiClient();

      const systemInstruction = `
        Tu es l'Expert Principal de la Banque Mondiale en Harmonisation Statistique et Intégration Régionale en Afrique de l'Ouest (Projet HISWACA).
        Ton but est d'analyser et de comparer de manière rigoureuse les méthodologies de calcul de deux pays d'Afrique subsaharienne pour un indicateur donné.
        Tu dois évaluer les écarts méthodologiques (paniers, échantillonnage, déflateurs, standards GDDS/SDDS de la Banque Mondiale), identifier les biais de comparabilité et formuler des recommandations précises de convergence pour obtenir des données comparables et harmonisées à 100% de manière transfrontalière.
        Ne vante jamais l'intelligence artificielle ni tes propres capacités. Reste technique, institutionnel et rigoureux.
        
        Retourne obligatoirement un objet JSON contenant les champs requis.
      `;

      const prompt = `
        Analyse comparative demandée entre :
        - Pays A : ${countryA}
        - Pays B : ${countryB}
        - Indicateur : ${indicator}
        
        Effectue une évaluation approfondie :
        1. Estime un score d'écart méthodologique global (divergenceScore) entre 0% (totalement convergent et harmonisé) et 100% (totalement divergent et incomparable).
        2. Rédige un résumé clair de la méthodologie typique utilisée ou constatée dans le Pays A (methodologyA) et dans le Pays B (methodologyB) pour cet indicateur (périodes de base, normes suivies).
        3. Identifie une liste de biais ou d'obstacles majeurs à la comparabilité transfrontalière directe (biases).
        4. Fournis une liste d'étapes d'harmonisation concrètes (recommendations) alignées sur les standards internationaux de la Banque Mondiale et d'Afristat.
        5. Rédige un résumé exécutif global (reportSummary) du niveau d'harmonisation de ces deux pays.
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              divergenceScore: { type: Type.INTEGER, description: "Score d'écart de 0 (harmonisé) à 100 (fortement divergent)" },
              methodologyA: { type: Type.STRING, description: "Résumé de la méthodologie dans le Pays A" },
              methodologyB: { type: Type.STRING, description: "Résumé de la méthodologie dans le Pays B" },
              biases: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Liste des biais ou obstacles à la comparabilité"
              },
              recommendations: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Recommandations méthodologiques de convergence"
              },
              reportSummary: { type: Type.STRING, description: "Synthèse exécutive institutionnelle globale" }
            },
            required: ["divergenceScore", "methodologyA", "methodologyB", "biases", "recommendations", "reportSummary"]
          }
        }
      });

      const parsedResult = JSON.parse(response.text || "{}");
      return res.json(parsedResult);
    } else {
      // Heuristic fallback if no API key is available
      let divergenceScore = 35;
      let methodologyA = "";
      let methodologyB = "";
      let biases: string[] = [];
      let recommendations: string[] = [];
      let reportSummary = "";

      const ind = indicator.toLowerCase();
      if (ind === "ihpc") {
        divergenceScore = 25;
        methodologyA = `Utilisation de l'Indice Harmonisé des Prix à la Consommation (IHPC) basé sur l'année de référence 2018. Couverture principalement urbaine (Capitale) avec un panier de 650 variétés réparties selon la nomenclature COICOP standard.`;
        methodologyB = `Application de l'IHPC avec l'année de référence 2018 également, mais incluant une extension semi-urbaine récente. Suivi de 620 variétés avec des fréquences de relevés hebdomadaires sur les marchés locaux de la capitale.`;
        biases = [
          `Différence d'extension géographique (couverture strictement urbaine vs couverture élargie semi-urbaine).`,
          `Légères disparités dans les coefficients de pondération des produits alimentaires de première nécessité.`,
          `Méthodes d'imputation des valeurs manquantes ou hors saison non synchronisées.`
        ];
        recommendations = [
          `Élargir l'échantillon du Pays A pour intégrer les marchés secondaires des villes régionales secondaires.`,
          `Harmoniser les coefficients de pondération COICOP en appliquant les fiches de pondération régionales unifiées d'AFRISTAT.`,
          `Mettre en place un protocole d'imputation commun pour les produits saisonniers agricoles (fruits, légumes, céréales).`
        ];
        reportSummary = `Les cadres méthodologiques de calcul de l'inflation de ${countryA} et ${countryB} présentent une forte convergence structurelle de l'ordre de 75% du fait de l'intégration régionale de l'UEMOA/CEMAC et du soutien d'AFRISTAT. Les principaux ajustements concernent la couverture territoriale de l'indice.`;
      } else if (ind === "poverty_line") {
        divergenceScore = 45;
        methodologyA = `Seuil de pauvreté monétaire basé sur l'approche des besoins fondamentaux (2400 calories par équivalent-adulte et par jour + composante non-alimentaire). Utilisation des données de l'enquête ménages nationale datant de 2019.`;
        methodologyB = `Seuil calculé selon les standards internationaux de la Banque Mondiale révisés (2.15 USD par jour par personne en parité de pouvoir d'achat PPA 2017). Base d'enquête datant de 2021.`;
        biases = [
          `Différence d'année de référence pour la collecte des données primaires (2019 vs 2021, impact du COVID-19 asymétrique).`,
          `Biais lié à la conversion en PPA 2017 face aux monnaies nationales et à la structure de l'inflation locale.`,
          `Critère d'équivalent-adulte différencié pour l'échelle de consommation alimentaire.`
        ];
        recommendations = [
          `Adopter une échelle d'équivalent-adulte commune validée par la Banque Mondiale pour les pays HISWACA.`,
          `Mettre à jour les seuils en utilisant la même année de référence nominale (prochaine campagne harmonisée 2026/2027).`,
          `Synchroniser les déflateurs spatiaux utilisés pour corriger le coût de la vie entre les capitales et les zones rurales.`
        ];
        reportSummary = `Il subsiste des disparités modérées ( divergence de 45% ) entre ${countryA} et ${countryB} quant à la définition opérationnelle du seuil de pauvreté. L'harmonisation complète nécessite l'adoption conjointe des paniers nutritionnels de référence révisés par la Banque Mondiale.`;
      } else if (ind === "household_survey") {
        divergenceScore = 40;
        methodologyA = `Enquête nationale de type EHCVM (Enquête Harmonisée sur les Conditions de Vie des Ménages) réalisée sur un cycle de 12 mois pour capter la saisonnalité. Échantillon de 6 500 ménages avec tirage à deux degrés.`;
        methodologyB = `Enquête nationale de consommation et de bien-être rapide, condensée sur un cycle de terrain de 3 mois sans couverture complète de la saisonnalité agricole. Échantillon de 5 000 ménages.`;
        biases = [
          `Biais de saisonnalité majeur pour le Pays B dû à la collecte rapide en période sèche uniquement.`,
          `Divergences de nomenclature de consommation alimentaire (détails des céréales secondaires).`,
          `Différences dans l'estimation de la valeur locative imputée des logements occupés par leurs propriétaires.`
        ];
        recommendations = [
          `Obliger l'étalement de la collecte sur un cycle annuel complet pour lisser les effets saisonniers agricoles régionaux.`,
          `Adopter la nomenclature standard de consommation EHCVM promue par la Commission de l'UEMOA.`,
          `Standardiser le modèle de régression hédonique pour le calcul des loyers imputés.`
        ];
        reportSummary = `Les deux pays s'inspirent des standards EHCVM mais divergent sur les calendriers opérationnels et la saisonnalité. Une harmonisation stricte de la temporalité des enquêtes est indispensable pour garantir des indicateurs comparables de bien-être.`;
      } else {
        divergenceScore = 30;
        methodologyA = `Calcul basé sur l'Enquête Nationale sur l'Emploi et le Secteur Informel (ENESI), suivant les normes de la 19ème Conférence Internationale des Statisticiens du Travail (CIST-19).`;
        methodologyB = `Estimation basée sur les données administratives combinées de la sécurité sociale et d'un module d'enquête léger inséré dans le recensement général.`;
        biases = [
          `Sous-estimation structurelle de l'emploi informel dans le Pays B dû à l'usage de données principalement administratives.`,
          `Divergence sur la définition du travail familial non rémunéré et des aides ménagères d'exploitation agricole.`,
          `Fréquence de production annuelle pour le Pays A vs pluriannuelle pour le Pays B.`
        ];
        recommendations = [
          `Systématiser l'intégration d'un module spécifique sur l'emploi informel et l'auto-emploi agricole selon les directives de l'OIT.`,
          `Harmoniser la définition opérationnelle de la population active occupée (au moins 1 heure de travail durant la semaine de référence).`,
          `Mettre en place des enquêtes emploi autonomes à périodicité semestrielle ou annuelle.`
        ];
        reportSummary = `La comparabilité des indicateurs du marché du travail entre ${countryA} et ${countryB} est limitée par le recours à des sources de données disparates (enquêtes ménages vs registres administratifs). Un alignement complet sur les normes OIT / CIST-19 s'impose.`;
      }

      return res.json({
        divergenceScore,
        methodologyA,
        methodologyB,
        biases,
        recommendations,
        reportSummary
      });
    }
  } catch (err: any) {
    console.error("Error in regional harmonization:", err);
    return res.status(500).json({
      error: "Une erreur est survenue lors de l'analyse d'harmonisation régionale par l'IA.",
      details: err.message
    });
  }
});

// AI Announcement translation and enhancement
app.post("/api/translate-announcement", async (req, res) => {
  const { title, content, targetLanguage, enhanceStyle } = req.body;

  if (!title || !content || !targetLanguage) {
    return res.status(400).json({ error: "Les paramètres title, content et targetLanguage sont requis." });
  }

  try {
    if (process.env.GEMINI_API_KEY) {
      const ai = getGeminiClient();

      const systemInstruction = `
        Tu es le Secrétaire Général et Directeur de la Communication du projet d'enquêtes régionales d'Afrique de l'Ouest (HISWACA), financé par la Banque Mondiale.
        Ton objectif est d'assurer une communication claire, solennelle, institutionnelle et exempte de tout jargon technique artificiel ou mention d'IA.
        Tu dois traduire et éventuellement améliorer le style d'un communiqué officiel destiné aux enquêteurs, superviseurs et coordinateurs de terrain.
        Garde un ton rigoureux, digne, professionnel et orienté vers l'action ou la sécurité.
        
        Retourne obligatoirement un objet JSON contenant les champs requis : translatedTitle et translatedContent.
      `;

      const prompt = `
        Voici le communiqué original à traiter :
        Titre : "${title}"
        Contenu :
        "${content}"

        Instructions de traitement :
        1. Traduis le titre et le contenu dans la langue cible : ${targetLanguage === "en" ? "Anglais" : targetLanguage === "pt" ? "Portugais" : "Français"}.
        2. ${enhanceStyle ? "Améliore le style pour qu'il soit extrêmement formel, diplomatique et professionnel, tout en restant parfaitement clair pour des agents de terrain." : "Garde la structure exacte, traduis de manière fidèle et fluide."}
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              translatedTitle: { type: Type.STRING, description: "Le titre traduit/amélioré" },
              translatedContent: { type: Type.STRING, description: "Le contenu traduit/amélioré avec des retours à la ligne" }
            },
            required: ["translatedTitle", "translatedContent"]
          }
        }
      });

      const parsedResult = JSON.parse(response.text || "{}");
      return res.json(parsedResult);
    } else {
      // Heuristic fallback translation / style enhancement
      let translatedTitle = title;
      let translatedContent = content;

      if (targetLanguage === "en") {
        translatedTitle = `[EN] ${title}`;
        translatedContent = `[Official English Translation - Fallback Mode]\n\n${content}\n\n---\n*Note: This translation was auto-generated by the institutional fallback model. Please consult the coordination team for legal questions.*`;
      } else if (targetLanguage === "pt") {
        translatedTitle = `[PT] ${title}`;
        translatedContent = `[Tradução Oficial Portuguesa - Modo Fallback]\n\n${content}\n\n---\n*Nota: Esta tradução foi gerada automaticamente pelo sistema de contingência. Em caso de dúvida, consulte a coordenação.*`;
      } else if (enhanceStyle) {
        translatedTitle = `📢 COMMUNIQUÉ OFFICIEL : ${title}`;
        translatedContent = `À l'attention de l'ensemble des équipes opérationnelles et des partenaires institutionnels de la mission HISWACA.\n\n${content}\n\nFait à Dakar, Secrétariat de Coordination Générale du Projet HISWACA.`;
      }

      return res.json({
        translatedTitle,
        translatedContent
      });
    }
  } catch (err: any) {
    console.error("Error translating announcement:", err);
    return res.status(500).json({
      error: "Une erreur est survenue lors du traitement du communiqué par l'IA.",
      details: err.message
    });
  }
});

// AI Bio generator for user profiles
app.post("/api/generate-bio", async (req, res) => {
  const { notes, name, role, location } = req.body;

  if (!notes) {
    return res.status(400).json({ error: "Le paramètre notes est requis." });
  }

  try {
    if (process.env.GEMINI_API_KEY) {
      const ai = getGeminiClient();

      const systemInstruction = `
        Tu es le Directeur des Ressources Humaines et du Développement Organisationnel du projet d'intégration régionale d'Afrique de l'Ouest (HISWACA), financé par la Banque Mondiale.
        Ton but est de réécrire les notes brutes d'un membre de l'équipe sous forme de biographie professionnelle officielle, rigoureuse, soignée et de haut niveau institutionnel.
        La biographie doit faire 2 à 3 phrases maximum. Pas de mention d'IA ou de texte artificiel. Pas de salutations.
        Réponds directement en Français avec la biographie générée.
      `;

      const prompt = `
        Nom du collaborateur : ${name || "Un collaborateur"}
        Rôle au sein du projet HISWACA : ${role || "Collaborateur technique"}
        Zone d'affectation : ${location || "Région d'Afrique de l'Ouest"}
        Notes ou expérience brute : "${notes}"

        Rédige sa biographie officielle courte et valorisante :
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction,
        }
      });

      const bio = response.text?.trim() || "";
      return res.json({ bio });
    } else {
      // Fallback response generator
      const cleanName = name || "Le collaborateur";
      const cleanRole = role === "admin" ? "Administrateur Système" : role === "coordinator" ? "Coordinateur Régional" : role === "supervisor" ? "Superviseur de District" : "Enquêteur de Terrain";
      const cleanLoc = location ? `basé à ${location}` : "affecté au projet HISWACA";
      
      const fallbackBio = `${cleanName} exerce en qualité de ${cleanRole} ${cleanLoc}. Fortement engagé dans la réussite de la campagne nationale d'enquêtes HISWACA 2026, il apporte ses compétences techniques en collecte et en contrôle qualité pour assurer l'intégrité des indicateurs de développement régionaux.`;
      
      return res.json({ bio: fallbackBio });
    }
  } catch (err: any) {
    console.error("Error generating biography:", err);
    return res.status(500).json({
      error: "Une erreur est survenue lors de la génération de la biographie par l'IA.",
      details: err.message
    });
  }
});

// Serve health status
app.get("/api/health", (req, res) => {
  res.json({ status: "healthy", fullstack: true, timestamp: new Date().toISOString() });
});

// 2. VITE MIDDLEWARE OR STATIC FILES SERVING
async function setupServer() {
  if (process.env.NODE_ENV !== "production") {
    // In development mode, load Vite server
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Vite development middleware integrated successfully.");
  } else {
    // In production mode, serve the static bundle in `./dist`
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    console.log("Serving static production assets from:", distPath);
  }

  // Bind to port 3000 and 0.0.0.0 as required by the reverse proxy ingress
  if (!process.env.VERCEL) {
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running on port ${PORT} in ${process.env.NODE_ENV || "development"} mode.`);
    });
  }
}

setupServer();

export default app;
