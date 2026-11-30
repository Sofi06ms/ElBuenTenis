import { createHash, randomBytes } from "node:crypto";
import type { Request, Response } from "express";
import type { Pool, RowDataPacket } from "mysql2/promise";
import type { RolUsuario } from "../types/database.js";

const SESSION_COOKIE = "el_buen_tenis_session";
const SESSION_DURATION_HOURS = 8;

export interface AuthenticatedUser {
  id: number;
  name: string;
  email: string;
  role: RolUsuario;
}

interface UserRow extends RowDataPacket {
  id: number;
  nombre: string;
  correo: string;
  rol: RolUsuario;
}

function readSessionToken(request: Request): string | null {
  const cookieHeader = request.headers.cookie;
  if (!cookieHeader) {
    return null;
  }

  const sessionCookie = cookieHeader
    .split(";")
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith(`${SESSION_COOKIE}=`));
  const token = sessionCookie?.slice(SESSION_COOKIE.length + 1);

  return token && /^[a-f0-9]{64}$/.test(token) ? token : null;
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function setSessionCookie(response: Response, token: string): void {
  const maxAge = SESSION_DURATION_HOURS * 60 * 60;
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.setHeader(
    "Set-Cookie",
    `${SESSION_COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${secure}`,
  );
}

export function clearSessionCookie(response: Response): void {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.setHeader(
    "Set-Cookie",
    `${SESSION_COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secure}`,
  );
}

export async function createUserSession(
  database: Pool,
  userId: number,
): Promise<string> {
  const token = randomBytes(32).toString("hex");
  const expiresAt =
    Math.floor(Date.now() / 1000) + SESSION_DURATION_HOURS * 60 * 60;

  await database.execute(
    "INSERT INTO sesiones (token_hash, usuario_id, expira_en) VALUES (?, ?, ?)",
    [hashToken(token), userId, expiresAt],
  );

  return token;
}

export async function findAuthenticatedUser(
  database: Pool,
  request: Request,
): Promise<AuthenticatedUser | null> {
  const token = readSessionToken(request);
  if (!token) {
    return null;
  }

  const [rows] = await database.execute<UserRow[]>(
    `SELECT u.id, u.nombre, u.correo, u.rol
    FROM sesiones AS s
    INNER JOIN usuarios AS u ON u.id = s.usuario_id
    WHERE s.token_hash = ? AND s.expira_en > UNIX_TIMESTAMP() AND u.activo = TRUE
    LIMIT 1`,
    [hashToken(token)],
  );
  const user = rows[0];

  if (!user) {
    return null;
  }

  return {
    id: user.id,
    name: user.nombre,
    email: user.correo,
    role: user.rol,
  };
}

export async function deleteUserSession(
  database: Pool,
  request: Request,
): Promise<void> {
  const token = readSessionToken(request);
  if (!token) {
    return;
  }

  await database.execute("DELETE FROM sesiones WHERE token_hash = ?", [hashToken(token)]);
}
