import { useState, useCallback, useEffect, useRef } from "react";

// Préférences de voix par langue : on essaie plusieurs codes BCP-47 dans l'ordre,
// et on garde le premier qui correspond à une voix réellement installée par le navigateur.
const LANG_VOICE_PREFERENCES = {
  fr: ["fr-FR", "fr-CA", "fr-BE", "fr-MA", "fr"],
  ar: ["ar-SA", "ar-EG", "ar-AE", "ar"],
  darija: ["ar-MA", "ar-SA", "ar-EG", "ar"],
};

function pickVoice(voices, langKey) {
  if (!voices || voices.length === 0) return null;
  const prefs = LANG_VOICE_PREFERENCES[langKey] || ["fr-FR"];

  for (const code of prefs) {
    const exact = voices.find((v) => v.lang.toLowerCase() === code.toLowerCase());
    if (exact) return exact;
  }
  const baseLang = prefs[0].split("-")[0].toLowerCase();
  const partial = voices.find((v) => v.lang.toLowerCase().startsWith(baseLang));
  if (partial) return partial;

  return null;
}

// Récupère les voix de façon fiable : sur certains navigateurs, getVoices()
// renvoie un tableau vide tant que le moteur de synthèse n'a pas fini de charger
// la liste en arrière-plan. On relance donc activement la requête sur un court délai.
function loadVoicesAsync(callback) {
  if (typeof window === "undefined" || !window.speechSynthesis) return;

  const existing = window.speechSynthesis.getVoices();
  if (existing.length > 0) {
    callback(existing);
    return;
  }

  let attempts = 0;
  const interval = setInterval(() => {
    attempts += 1;
    const v = window.speechSynthesis.getVoices();
    if (v.length > 0) {
      clearInterval(interval);
      callback(v);
    } else if (attempts > 20) {
      clearInterval(interval);
    }
  }, 150);
}

export function useSpeech() {
  const [voices, setVoices] = useState([]);
  const [speaking, setSpeaking] = useState(false);
  const [voicesReady, setVoicesReady] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;

    const handleVoices = (v) => {
      setVoices(v);
      setVoicesReady(true);
    };

    loadVoicesAsync(handleVoices);
    window.speechSynthesis.onvoiceschanged = () => {
      handleVoices(window.speechSynthesis.getVoices());
    };

    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  const supported = typeof window !== "undefined" && !!window.speechSynthesis;

  const speak = useCallback(
    (text, langKey) => {
      if (!supported || !text) return;
      window.speechSynthesis.cancel();

      // Si les voix ne sont pas encore chargées, on les redemande juste avant de parler
      // plutôt que de risquer une voix par défaut qui ne correspond pas à la langue.
      const currentVoices = voices.length > 0 ? voices : window.speechSynthesis.getVoices();

      const utterance = new SpeechSynthesisUtterance(text);
      const voice = pickVoice(currentVoices, langKey);

      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      } else {
        // Aucune voix correspondante trouvée : on force au moins le bon code de langue.
        // Certains navigateurs choisissent alors une voix cohérente même sans correspondance
        // exacte, plutôt que de tomber sur l'anglais par défaut.
        utterance.lang = LANG_VOICE_PREFERENCES[langKey]?.[0] || "fr-FR";
      }
      utterance.rate = 0.9;
      utterance.pitch = 1;

      utterance.onstart = () => setSpeaking(true);
      utterance.onend = () => setSpeaking(false);
      utterance.onerror = () => setSpeaking(false);

      window.speechSynthesis.speak(utterance);

      return voice;
    },
    [voices, supported]
  );

  const stop = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }, [supported]);

  return { speak, stop, speaking, supported, voices, voicesReady };
}

/**
 * Construit le texte à lire à voix haute à partir d'un diagnostic,
 * dans la langue choisie ("fr" ou "ar" — la voix "darija" réutilise
 * le texte arabe standard avec une voix marocaine quand disponible).
 */
export function buildSpeechText(result, t, langForText) {
  if (!result) return "";
  const isFr = langForText === "fr";

  const parts = [];

  parts.push(
    isFr
      ? `Plante identifiée : ${result.plante_identifiee}.`
      : `النبتة المحددة: ${result.plante_identifiee}.`
  );

  if (result.etat === "sain") {
    parts.push(isFr ? "Cette plante semble saine." : "هذه النبتة تبدو سليمة.");
  } else if (result.etat === "malade") {
    const disease = isFr ? result.maladie_fr : result.maladie_ar;
    parts.push(isFr ? `Maladie détectée : ${disease}.` : `تم اكتشاف مرض: ${disease}.`);
  }

  const symptoms = isFr ? result.symptomes_observes_fr : result.symptomes_observes_ar;
  if (symptoms) {
    parts.push((isFr ? t.symptomsLabel + " : " : t.symptomsLabel + ": ") + symptoms);
  }

  if (result.etat === "malade") {
    const treatment = isFr ? result.traitement_fr : result.traitement_ar;
    if (treatment) {
      parts.push((isFr ? t.treatmentLabel + " : " : t.treatmentLabel + ": ") + treatment);
    }
    const prevention = isFr ? result.prevention_fr : result.prevention_ar;
    if (prevention) {
      parts.push((isFr ? t.preventionLabel + " : " : t.preventionLabel + ": ") + prevention);
    }
  }

  return parts.join(" ");
}
