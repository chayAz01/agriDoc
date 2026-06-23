import { useState, useRef, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import SpeakResultButton from "../components/SpeakResultButton";

const API_URL = "/api/diagnose";

function UrgencyBadge({ level, t }) {
  const map = {
    faible: { label: t.urgencyLow, color: "var(--color-olive)" },
    moyenne: { label: t.urgencyMedium, color: "var(--color-clay)" },
    elevee: { label: t.urgencyHigh, color: "var(--color-warn)" },
  };
  const item = map[level] || map["moyenne"];
  return (
    <span className="badge" style={{ "--badge-color": item.color }}>
      {t.urgency}: {item.label}
    </span>
  );
}

export default function ScannerView({ t, lang }) {
  const { token } = useAuth();
  const [imagePreview, setImagePreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  const resetScan = () => {
    setResult(null);
    setError(null);
    setImagePreview(null);
  };

  const handleFile = useCallback(
    async (file) => {
      if (!file) return;
      setError(null);
      setResult(null);
      setImagePreview(URL.createObjectURL(file));
      setLoading(true);

      try {
        const formData = new FormData();
        formData.append("image", file);

        const res = await fetch(API_URL, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: formData,
        });
        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.error || "Erreur");
        }
        setResult(data);
      } catch (err) {
        setError(err.message || t.errorGeneric);
      } finally {
        setLoading(false);
      }
    },
    [t.errorGeneric, token]
  );

  const onInputChange = (e) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const stateClass = result
    ? result.etat === "sain"
      ? "state-healthy"
      : result.etat === "malade"
      ? "state-sick"
      : "state-unsure"
    : "";

  return (
    <>
      {!imagePreview && !loading && (
        <main className="hero">

          <h1 className="hero-title">
            {t.heroTitle.split("\n").map((line, i) => (
              <span key={i} className="hero-line">
                {line}
              </span>
            ))}
          </h1>
          <p className="hero-subtitle">{t.heroSubtitle}</p>

          <button className="capture-button" onClick={() => fileInputRef.current?.click()}>
            <span className="capture-icon">📷</span>
            {t.captureCta}
          </button>
          <p className="capture-hint">{t.captureHint}</p>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={onInputChange}
            hidden
          />
        </main>
      )}

      {(imagePreview || loading) && (
        <main className="result-view">
          <div className="image-panel">
            <img src={imagePreview} alt="" className="leaf-photo" />
          </div>

          {loading && (
            <div className="analyzing">
              <div className="spinner" aria-hidden="true" />
              <p className="analyzing-title">{t.analyzing}</p>
              <p className="analyzing-hint">{t.analyzingHint}</p>
            </div>
          )}

          {error && !loading && (
            <div className="error-panel">
              <p>{error}</p>
              <button className="secondary-button" onClick={resetScan}>
                {t.newScanCta}
              </button>
            </div>
          )}

          {result && !loading && (
            <div className={`diagnosis ${stateClass}`}>
              <div className="diagnosis-header">
                <span className="diagnosis-status">
                  {result.etat === "sain"
                    ? t.resultHealthy
                    : result.etat === "malade"
                    ? t.resultSick
                    : t.resultUnsure}
                </span>
                {result.urgence && result.etat === "malade" && <UrgencyBadge level={result.urgence} t={t} />}
              </div>

              <p className="plant-name">
                {t.plantLabel}: <strong>{result.plante_identifiee}</strong>
              </p>

              {result.etat === "malade" && (
                <h2 className="disease-name">{lang === "fr" ? result.maladie_fr : result.maladie_ar}</h2>
              )}

              <div className="diagnosis-block">
                <h3>{t.symptomsLabel}</h3>
                <p>{lang === "fr" ? result.symptomes_observes_fr : result.symptomes_observes_ar}</p>
              </div>

              {result.etat === "malade" && (
                <>
                  <div className="diagnosis-block treatment">
                    <h3>{t.treatmentLabel}</h3>
                    <p>{lang === "fr" ? result.traitement_fr : result.traitement_ar}</p>
                  </div>

                  <div className="diagnosis-block">
                    <h3>{t.preventionLabel}</h3>
                    <p>{lang === "fr" ? result.prevention_fr : result.prevention_ar}</p>
                  </div>
                </>
              )}

              <p className="confidence-line">
                {t.confidence}:{" "}
                {result.confiance === "haute"
                  ? t.confidenceHigh
                  : result.confiance === "basse"
                  ? t.confidenceLow
                  : t.confidenceMedium}
              </p>

              <SpeakResultButton result={result} t={t} lang={lang} />

              <button className="secondary-button" onClick={resetScan}>
                {t.newScanCta}
              </button>
            </div>
          )}
        </main>
      )}
    </>
  );
}
