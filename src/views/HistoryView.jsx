import { useState, useEffect, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import SpeakResultButton from "../components/SpeakResultButton";

function StatusDot({ etat }) {
  const cls = etat === "sain" ? "dot-healthy" : etat === "malade" ? "dot-sick" : "dot-unsure";
  return <span className={`status-dot ${cls}`} />;
}

export default function HistoryView({ t, lang }) {
  const { token } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedId, setExpandedId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/history", { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setItems(data.history);
    } catch {
      setError(t.errorGeneric);
    } finally {
      setLoading(false);
    }
  }, [token, t.errorGeneric]);

  useEffect(() => {
    load();
  }, [load]);

  const deleteItem = async (id) => {
    try {
      const res = await fetch(`/api/history/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setItems((prev) => prev.filter((i) => i.id !== id));
      }
    } catch {
      // silencieux: on laisse l'item visible si l'effacement échoue
    }
  };

  const formatDate = (iso) => {
    const d = new Date(iso + "Z");
    return d.toLocaleDateString(lang === "ar" ? "ar-MA" : "fr-FR", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading) {
    return (
      <div className="history-view">
        <p className="history-loading">{t.loading}</p>
      </div>
    );
  }

  return (
    <div className="history-view">
      <h2 className="history-title">{t.historyTitle}</h2>

      {error && <p className="auth-error">{error}</p>}

      {!error && items.length === 0 && (
        <p className="history-empty">{t.historyEmpty}</p>
      )}

      <ul className="history-list">
        {items.map((item) => {
          const isOpen = expandedId === item.id;
          const diseaseName = lang === "fr" ? item.maladie_fr : item.maladie_ar;
          return (
            <li key={item.id} className="history-item">
              <button
                className="history-row"
                onClick={() => setExpandedId(isOpen ? null : item.id)}
              >
                {item.image_data && (
                  <img src={item.image_data} alt="" className="history-thumb" />
                )}
                <div className="history-info">
                  <div className="history-info-top">
                    <StatusDot etat={item.etat} />
                    <span className="history-plant">{item.plante_identifiee}</span>
                  </div>
                  <span className="history-date">{formatDate(item.created_at)}</span>
                </div>
                {item.etat === "malade" && diseaseName && (
                  <span className="history-disease-pill">{diseaseName}</span>
                )}
              </button>

              {isOpen && (
                <div className="history-detail">
                  <p>
                    <strong>{t.symptomsLabel}:</strong>{" "}
                    {lang === "fr" ? item.symptomes_observes_fr : item.symptomes_observes_ar}
                  </p>
                  {item.etat === "malade" && (
                    <>
                      <p>
                        <strong>{t.treatmentLabel}:</strong>{" "}
                        {lang === "fr" ? item.traitement_fr : item.traitement_ar}
                      </p>
                      <p>
                        <strong>{t.preventionLabel}:</strong>{" "}
                        {lang === "fr" ? item.prevention_fr : item.prevention_ar}
                      </p>
                    </>
                  )}
                  <SpeakResultButton result={item} t={t} lang={lang} />
                  <button className="history-delete" onClick={() => deleteItem(item.id)}>
                    {t.deleteCta}
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
