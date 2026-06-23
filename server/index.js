import express from "express";
import cors from "cors";
import multer from "multer";
import dotenv from "dotenv";
import http from "http";

import db from "./db/database.js";
import { registerUser, loginUser, authMiddleware } from "./auth.js";
import { setupChatWebSocket, getRoomHistory, ROOMS } from "./chat.js";

dotenv.config();

const app = express();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

app.use(cors());
app.use(express.json({ limit: "10mb" }));

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const MODEL = "gemini-2.5-flash";

const SYSTEM_PROMPT = `Tu es un agronome expert spécialisé dans le diagnostic des maladies des plantes pour les petits agriculteurs de la région de l'Oriental au Maroc (céréales: blé, orge ; arboriculture: olivier, agrumes, amandier ; cultures maraîchères).

Analyse la photo de la plante fournie et réponds UNIQUEMENT avec un objet JSON valide, sans aucun texte avant ou après, sans balises markdown, selon ce schéma exact:

{
  "plante_identifiee": "nom de la plante en français",
  "etat": "sain" | "malade" | "incertain",
  "maladie_fr": "nom de la maladie en français, ou null si sain",
  "maladie_ar": "نفس الاسم بالعربية، أو null إذا كانت سليمة",
  "confiance": "haute" | "moyenne" | "basse",
  "symptomes_observes_fr": "description courte des symptômes visibles, 1-2 phrases",
  "symptomes_observes_ar": "نفس الوصف بالعربية، جملة أو جملتين",
  "traitement_fr": "conseil de traitement pratique et accessible, 2-3 phrases, adapté à un petit producteur local (produits disponibles localement si possible)",
  "traitement_ar": "نفس النصيحة بالعربية، عملية وواضحة",
  "urgence": "faible" | "moyenne" | "elevee",
  "prevention_fr": "1 conseil de prévention pour éviter que ça se reproduise",
  "prevention_ar": "نفس نصيحة الوقاية بالعربية"
}

Si l'image ne montre clairement pas de plante ou de feuille, mets "etat": "incertain" et explique pourquoi dans symptomes_observes_fr/ar.
Sois concret et pratique, pense à un agriculteur qui n'a pas accès facilement à un expert. Reste honnête sur ton niveau de confiance.`;

/* ---------------------- AUTH ---------------------- */

app.post("/api/auth/register", async (req, res) => {
  const { email, password, pseudo } = req.body || {};
  try {
    const { user, token } = await registerUser(email, password, pseudo);
    res.json({ user, token });
  } catch (err) {
    const map = {
      EMAIL_TAKEN: "Cet email est déjà utilisé.",
      MISSING_FIELDS: "Tous les champs sont requis.",
      PASSWORD_TOO_SHORT: "Le mot de passe doit faire au moins 6 caractères.",
      EMAIL_FORMAT_INVALID: "Le format de cet email n'est pas valide.",
      EMAIL_DOMAIN_INVALID: "Cette adresse email ne semble pas exister (domaine introuvable). Vérifie l'orthographe.",
    };
    res.status(400).json({ error: map[err.message] || "Erreur d'inscription." });
  }
});

app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body || {};
  try {
    const { user, token } = loginUser(email, password);
    res.json({ user, token });
  } catch (err) {
    res.status(401).json({ error: "Email ou mot de passe incorrect." });
  }
});

app.get("/api/auth/me", authMiddleware, (req, res) => {
  res.json({ user: req.user });
});

/* ---------------------- DIAGNOSTIC IA ---------------------- */

app.post("/api/diagnose", authMiddleware, upload.single("image"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "Aucune image reçue." });
    }
    if (!GEMINI_API_KEY) {
      return res.status(500).json({ error: "Clé API manquante côté serveur (GEMINI_API_KEY)." });
    }

    const base64Image = req.file.buffer.toString("base64");
    const mimeType = req.file.mimetype || "image/jpeg";

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${GEMINI_API_KEY}`;

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              { text: SYSTEM_PROMPT + "\n\nAnalyse cette photo de plante et donne le diagnostic au format JSON demandé." },
              { inline_data: { mime_type: mimeType, data: base64Image } },
            ],
          },
        ],
        generationConfig: { temperature: 0.4, responseMimeType: "application/json" },
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("Gemini API error:", response.status, errText);
      if (response.status === 429) {
        return res.status(429).json({ error: "Trop de requêtes pour le moment (limite gratuite atteinte), réessaie dans une minute." });
      }
      return res.status(502).json({ error: "Erreur de l'API d'analyse." });
    }

    const data = await response.json();
    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!raw) {
      return res.status(502).json({ error: "Réponse de l'IA vide, réessayez avec une photo plus nette." });
    }

    let diagnosis;
    try {
      diagnosis = JSON.parse(raw.replace(/```json\s*|```/g, "").trim());
    } catch {
      return res.status(502).json({ error: "Réponse de l'IA illisible, réessayez avec une photo plus nette." });
    }

    // Sauvegarde dans l'historique de l'utilisateur (image en base64 réduite pour la miniature)
    const thumbnail = `data:${mimeType};base64,${base64Image}`;
    db.prepare(
      `INSERT INTO diagnoses
        (user_id, plante_identifiee, etat, maladie_fr, maladie_ar, confiance,
         symptomes_observes_fr, symptomes_observes_ar, traitement_fr, traitement_ar,
         urgence, prevention_fr, prevention_ar, image_data)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      req.user.id,
      diagnosis.plante_identifiee || null,
      diagnosis.etat || null,
      diagnosis.maladie_fr || null,
      diagnosis.maladie_ar || null,
      diagnosis.confiance || null,
      diagnosis.symptomes_observes_fr || null,
      diagnosis.symptomes_observes_ar || null,
      diagnosis.traitement_fr || null,
      diagnosis.traitement_ar || null,
      diagnosis.urgence || null,
      diagnosis.prevention_fr || null,
      diagnosis.prevention_ar || null,
      thumbnail
    );

    return res.json(diagnosis);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Erreur serveur." });
  }
});

/* ---------------------- HISTORIQUE ---------------------- */

app.get("/api/history", authMiddleware, (req, res) => {
  const rows = db
    .prepare(
      `SELECT id, plante_identifiee, etat, maladie_fr, maladie_ar, confiance,
              symptomes_observes_fr, symptomes_observes_ar, traitement_fr, traitement_ar,
              urgence, prevention_fr, prevention_ar, image_data, created_at
       FROM diagnoses WHERE user_id = ? ORDER BY created_at DESC LIMIT 100`
    )
    .all(req.user.id);
  res.json({ history: rows });
});

app.delete("/api/history/:id", authMiddleware, (req, res) => {
  const result = db
    .prepare("DELETE FROM diagnoses WHERE id = ? AND user_id = ?")
    .run(req.params.id, req.user.id);
  if (result.changes === 0) {
    return res.status(404).json({ error: "Introuvable." });
  }
  res.json({ ok: true });
});

/* ---------------------- CHAT (historique HTTP + salons) ---------------------- */

app.get("/api/chat/rooms", authMiddleware, (req, res) => {
  res.json({ rooms: ROOMS });
});

app.get("/api/chat/:room/history", authMiddleware, (req, res) => {
  if (!ROOMS.includes(req.params.room)) {
    return res.status(404).json({ error: "Salon inconnu." });
  }
  res.json({ messages: getRoomHistory(req.params.room) });
});

app.get("/api/health", (req, res) => res.json({ ok: true }));

/* ---------------------- FICHIERS STATIQUES (build React) ---------------------- */
import path from "path";
import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distPath = path.join(__dirname, "../dist");
app.use(express.static(distPath));
app.get(/^\/(?!api|ws).*/, (req, res) => {
  res.sendFile(path.join(distPath, "index.html"));
});

/* ---------------------- DÉMARRAGE ---------------------- */

const PORT = process.env.PORT || 3001;
const server = http.createServer(app);
setupChatWebSocket(server);

server.listen(PORT, () => console.log(`AgriDoc server (HTTP + WS) running on http://localhost:${PORT}`));
