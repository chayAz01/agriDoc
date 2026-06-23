import { useState } from "react";
import { useSpeech, buildSpeechText } from "../hooks/useSpeech";

const VOICE_OPTIONS = [
  { key: "fr", labelFr: "Français", labelAr: "الفرنسية", textLang: "fr" },
  { key: "ar", labelFr: "Arabe", labelAr: "العربية", textLang: "ar" },
  { key: "darija", labelFr: "Darija (voix marocaine)", labelAr: "الدارجة (صوت مغربي)", textLang: "ar" },
];

export default function SpeakResultButton({ result, t, lang }) {
  const { speak, stop, speaking, supported, voices } = useSpeech();
  const [lastUsedVoice, setLastUsedVoice] = useState(null);
  const [noVoiceWarning, setNoVoiceWarning] = useState(false);

  if (!supported || !result) return null;

  const handleSpeak = (option) => {
    if (speaking) {
      stop();
      return;
    }
    const text = buildSpeechText(result, t, option.textLang);
    const usedVoice = speak(text, option.key);
    setLastUsedVoice(usedVoice);
    setNoVoiceWarning(!usedVoice);
  };

  return (
    <div className="speak-controls">
      <p className="speak-label">{lang === "fr" ? "Écouter le diagnostic :" : "استمع للتشخيص:"}</p>
      <div className="speak-buttons">
        {VOICE_OPTIONS.map((option) => (
          <button
            key={option.key}
            type="button"
            className="speak-button"
            onClick={() => handleSpeak(option)}
          >
            🔊 {lang === "fr" ? option.labelFr : option.labelAr}
          </button>
        ))}
        {speaking && (
          <button type="button" className="speak-button speak-stop" onClick={stop}>
            ⏹ {lang === "fr" ? "Arrêter" : "إيقاف"}
          </button>
        )}
      </div>

      {noVoiceWarning && (
        <p className="speak-warning">
          {lang === "fr"
            ? "⚠️ Aucune voix correspondante trouvée sur cet appareil — le résultat peut être mal prononcé. Voir la note ci-dessous."
            : "⚠️ لم يتم العثور على صوت مناسب على هذا الجهاز."}
        </p>
      )}

      {lastUsedVoice && !noVoiceWarning && (
        <p className="speak-voice-info">
          {lang === "fr" ? "Voix utilisée : " : "الصوت المستخدم: "}
          {lastUsedVoice.name} ({lastUsedVoice.lang})
        </p>
      )}

      {voices.length === 0 && (
        <p className="speak-warning">
          {lang === "fr"
            ? "⚠️ Aucune voix détectée sur ce navigateur. Essaie de recharger la page, ou utilise Chrome/Edge."
            : "⚠️ لم يتم العثور على أي صوت في هذا المتصفح."}
        </p>
      )}
    </div>
  );
}
