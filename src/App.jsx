import { useState } from "react";
import { translations } from "./i18n";
import { AuthProvider, useAuth } from "./context/AuthContext";
import AuthView from "./views/AuthView";
import ScannerView from "./views/ScannerView";
import HistoryView from "./views/HistoryView";
import ChatView from "./views/ChatView";
import NatureBackground from "./components/NatureBackground";
import "./App.css";

function LeafIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M24 4C24 4 10 10 10 26C10 36 16 44 24 44C32 44 38 36 38 26C38 10 24 4 24 4Z"
        stroke="currentColor"
        strokeWidth="2"
        fill="none"
      />
      <path d="M24 44V14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M24 22C24 22 18 20 16 24" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M24 30C24 30 30 28 32 32" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function AppShell() {
  const [lang, setLang] = useState("fr");
  const [tab, setTab] = useState("scanner"); // "scanner" | "history" | "chat"
  const { user, loading, logout } = useAuth();

  const t = translations[lang];
  const toggleLang = () => setLang((l) => (l === "fr" ? "ar" : "fr"));

  if (loading) {
    return (
      <div className="app boot-loading" dir={t.dir}>
        <LeafIcon className="boot-icon" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="app" dir={t.dir}>
        <NatureBackground />
        <header className="topbar">
          <div className="brand">
            <LeafIcon className="brand-icon" />
            <span className="brand-name">{t.appName}</span>
          </div>
          <button className="lang-toggle" onClick={toggleLang} aria-label="Changer de langue">
            {t.langSwitch}
          </button>
        </header>
        <AuthView t={t} />
      </div>
    );
  }

  return (
    <div className="app" dir={t.dir}>
      <NatureBackground />
      <header className="topbar">
        <div className="brand">
          <LeafIcon className="brand-icon" />
          <span className="brand-name">{t.appName}</span>
        </div>
        <div className="topbar-actions">
          <span className="user-pseudo">{user.pseudo}</span>
          <button className="lang-toggle" onClick={toggleLang} aria-label="Changer de langue">
            {t.langSwitch}
          </button>
          <button className="logout-button" onClick={logout}>
            {t.logoutCta}
          </button>
        </div>
      </header>

      <nav className="main-tabs">
        <button className={`main-tab ${tab === "scanner" ? "active" : ""}`} onClick={() => setTab("scanner")}>
          {t.tabScanner}
        </button>
        <button className={`main-tab ${tab === "history" ? "active" : ""}`} onClick={() => setTab("history")}>
          {t.tabHistory}
        </button>
        <button className={`main-tab ${tab === "chat" ? "active" : ""}`} onClick={() => setTab("chat")}>
          {t.tabChat}
        </button>
      </nav>

      {tab === "scanner" && <ScannerView t={t} lang={lang} />}
      {tab === "history" && <HistoryView t={t} lang={lang} />}
      {tab === "chat" && <ChatView t={t} lang={lang} />}

      <footer className="footer">
        <p>{t.footerNote}</p>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
