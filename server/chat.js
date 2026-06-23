import { WebSocketServer } from "ws";
import db from "./db/database.js";
import { verifyToken } from "./auth.js";

export const ROOMS = ["general", "ble_orge", "olivier", "agrumes", "maraichage"];

export function setupChatWebSocket(server) {
  const wss = new WebSocketServer({ server, path: "/ws/chat" });

  // clients connectés, regroupés par salon
  const roomClients = new Map(ROOMS.map((r) => [r, new Set()]));

  wss.on("connection", (ws, req) => {
    const url = new URL(req.url, "http://localhost");
    const token = url.searchParams.get("token");
    const room = url.searchParams.get("room");

    const payload = verifyToken(token);
    if (!payload || !ROOMS.includes(room)) {
      ws.close(4001, "unauthorized_or_invalid_room");
      return;
    }

    ws.user = payload;
    ws.room = room;
    roomClients.get(room).add(ws);

    ws.on("message", (raw) => {
      let data;
      try {
        data = JSON.parse(raw.toString());
      } catch {
        return;
      }
      if (data.type !== "message" || typeof data.content !== "string") return;

      const content = data.content.trim().slice(0, 1000);
      if (!content) return;

      const result = db
        .prepare("INSERT INTO chat_messages (room, user_id, pseudo, content) VALUES (?, ?, ?, ?)")
        .run(room, ws.user.id, ws.user.pseudo, content);

      const messagePayload = JSON.stringify({
        type: "message",
        id: result.lastInsertRowid,
        room,
        user_id: ws.user.id,
        pseudo: ws.user.pseudo,
        content,
        created_at: new Date().toISOString(),
      });

      for (const client of roomClients.get(room)) {
        if (client.readyState === client.OPEN) {
          client.send(messagePayload);
        }
      }
    });

    ws.on("close", () => {
      roomClients.get(room)?.delete(ws);
    });
  });

  return wss;
}

export function getRoomHistory(room, limit = 50) {
  if (!ROOMS.includes(room)) return [];
  return db
    .prepare(
      "SELECT id, room, user_id, pseudo, content, created_at FROM chat_messages WHERE room = ? ORDER BY created_at DESC, id DESC LIMIT ?"
    )
    .all(room, limit)
    .reverse();
}
