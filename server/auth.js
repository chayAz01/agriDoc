import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import db from "./db/database.js";
import { isEmailDomainValid } from "./emailValidation.js";

const JWT_SECRET = process.env.JWT_SECRET || "agridoc-dev-secret-change-en-prod";
const TOKEN_EXPIRY = "30d";

export async function registerUser(email, password, pseudo) {
  if (!email || !password || !pseudo) {
    throw new Error("MISSING_FIELDS");
  }
  if (password.length < 6) {
    throw new Error("PASSWORD_TOO_SHORT");
  }

  const { valid, reason } = await isEmailDomainValid(email);
  if (!valid) {
    throw new Error(reason === "DOMAIN_NOT_FOUND" ? "EMAIL_DOMAIN_INVALID" : "EMAIL_FORMAT_INVALID");
  }

  const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email.toLowerCase().trim());
  if (existing) {
    throw new Error("EMAIL_TAKEN");
  }

  const passwordHash = bcrypt.hashSync(password, 10);
  const result = db
    .prepare("INSERT INTO users (email, password_hash, pseudo) VALUES (?, ?, ?)")
    .run(email.toLowerCase().trim(), passwordHash, pseudo.trim());

  const user = { id: result.lastInsertRowid, email, pseudo };
  const token = jwt.sign({ id: user.id, email: user.email, pseudo: user.pseudo }, JWT_SECRET, {
    expiresIn: TOKEN_EXPIRY,
  });
  return { user, token };
}

export function loginUser(email, password) {
  const row = db.prepare("SELECT * FROM users WHERE email = ?").get(email.toLowerCase().trim());
  if (!row) {
    throw new Error("INVALID_CREDENTIALS");
  }
  const valid = bcrypt.compareSync(password, row.password_hash);
  if (!valid) {
    throw new Error("INVALID_CREDENTIALS");
  }
  const user = { id: row.id, email: row.email, pseudo: row.pseudo };
  const token = jwt.sign(user, JWT_SECRET, { expiresIn: TOKEN_EXPIRY });
  return { user, token };
}

export function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }
}

export function authMiddleware(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ error: "NOT_AUTHENTICATED" });
  }
  const token = header.slice(7);
  const payload = verifyToken(token);
  if (!payload) {
    return res.status(401).json({ error: "INVALID_TOKEN" });
  }
  req.user = payload;
  next();
}

export { JWT_SECRET };
