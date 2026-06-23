import { useState, useEffect, useRef, useCallback } from "react";
import { useAuth } from "../context/AuthContext";

function roomLabel(room, t) {
  const map = {
    general: t.roomGeneral,
    ble_orge: t.roomBleOrge,
    olivier: t.roomOlivier,
    agrumes: t.roomAgrumes,
    maraichage: t.roomMaraichage,
  };
  return map[room] || room;
}

export default function ChatView({ t, lang }) {
  const { token, user } = useAuth();
  const [rooms, setRooms] = useState([]);
  const [activeRoom, setActiveRoom] = useState("general");
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [connected, setConnected] = useState(false);
  const wsRef = useRef(null);
  const scrollRef = useRef(null);

  // Charger la liste des salons une fois
  useEffect(() => {
    fetch("/api/chat/rooms", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((d) => setRooms(d.rooms || []))
      .catch(() => setRooms(["general", "ble_orge", "olivier", "agrumes", "maraichage"]));
  }, [token]);

  // Connexion WebSocket + historique à chaque changement de salon
  useEffect(() => {
    let isCancelled = false;

    fetch(`/api/chat/${activeRoom}/history`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((d) => {
        if (!isCancelled) setMessages(d.messages || []);
      })
      .catch(() => {});

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws/chat?token=${encodeURIComponent(token)}&room=${activeRoom}`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => setConnected(true);
    ws.onclose = () => setConnected(false);
    ws.onerror = () => setConnected(false);
    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === "message") {
          setMessages((prev) => [...prev, data]);
        }
      } catch {
        // ignore message mal formé
      }
    };

    return () => {
      isCancelled = true;
      ws.close();
    };
  }, [activeRoom, token]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const send = useCallback(
    (e) => {
      e.preventDefault();
      const content = draft.trim();
      if (!content || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
      wsRef.current.send(JSON.stringify({ type: "message", content }));
      setDraft("");
    },
    [draft]
  );

  const formatTime = (iso) => {
    const d = new Date(iso);
    return d.toLocaleTimeString(lang === "ar" ? "ar-MA" : "fr-FR", { hour: "2-digit", minute: "2-digit" });
  };

  return (
    <div className="chat-view">
      <nav className="chat-rooms">
        {rooms.map((room) => (
          <button
            key={room}
            className={`chat-room-tab ${room === activeRoom ? "active" : ""}`}
            onClick={() => setActiveRoom(room)}
          >
            {roomLabel(room, t)}
          </button>
        ))}
      </nav>

      <div className="chat-status">
        <span className={`connection-dot ${connected ? "online" : "offline"}`} />
        {connected ? t.chatConnected : t.chatConnecting}
      </div>

      <div className="chat-messages" ref={scrollRef}>
        {messages.length === 0 && <p className="chat-empty">{t.chatEmpty}</p>}
        {messages.map((m) => {
          const mine = m.user_id === user?.id;
          return (
            <div key={m.id} className={`chat-bubble-row ${mine ? "mine" : ""}`}>
              <div className={`chat-bubble ${mine ? "mine" : ""}`}>
                {!mine && <span className="chat-author">{m.pseudo}</span>}
                <p className="chat-content">{m.content}</p>
                <span className="chat-time">{formatTime(m.created_at)}</span>
              </div>
            </div>
          );
        })}
      </div>

      <form className="chat-input-row" onSubmit={send}>
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={t.chatPlaceholder}
          maxLength={1000}
        />
        <button type="submit" disabled={!draft.trim() || !connected}>
          {t.chatSendCta}
        </button>
      </form>
    </div>
  );
}
