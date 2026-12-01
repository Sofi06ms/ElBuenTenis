import assert from "node:assert/strict";
import { test } from "node:test";
import type { Server } from "node:http";
import express from "express";
import type { Pool, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { createApp } from "./app.js";
import { setSessionCookie } from "./services/auth.js";
import type { RolUsuario } from "./types/database.js";

function createTestDatabase(role: RolUsuario | null): Pool {
  const database = {
    async execute<T extends RowDataPacket[] | ResultSetHeader>(
      sql: string,
    ): Promise<[T, unknown]> {
      if (sql.includes("FROM sesiones AS s")) {
        const rows =
          role === null
            ? []
            : [
                {
                  id: 7,
                  nombre: "Dueña de prueba",
                  correo: "owner@example.com",
                  rol: role,
                } as RowDataPacket,
              ];
        return [rows as T, undefined];
      }

      if (
        sql.includes("FROM usuarios") &&
        sql.includes("rol = 'ADMINISTRADOR'")
      ) {
        return [[] as unknown as T, undefined];
      }

      if (sql.includes("FROM modelos AS m")) {
        return [[] as unknown as T, undefined];
      }

      if (sql.startsWith("INSERT INTO usuarios")) {
        return [
          { insertId: 9 } as unknown as T,
          undefined,
        ];
      }

      return [[] as unknown as T, undefined];
    },
  };
  return database as unknown as Pool;
}

async function startTestServer(role: RolUsuario | null) {
  const server = createApp(createTestDatabase(role)).listen(0);
  await new Promise<void>((resolve) => server.once("listening", resolve));
  const address = server.address();
  if (!address || typeof address === "string") {
    throw new Error("No se pudo iniciar el servidor de pruebas.");
  }
  return { server, baseUrl: `http://127.0.0.1:${address.port}` };
}

async function stopTestServer(server: Server): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => {
      if (error) {
        reject(error);
      } else {
        resolve();
      }
    });
  });
}

test("owner endpoints reject requests without a session", async (context) => {
  const { server, baseUrl } = await startTestServer(null);
  context.after(() => stopTestServer(server));

  const response = await fetch(`${baseUrl}/api/owner/models`);
  assert.equal(response.status, 401);
});

test("a customer session cannot access owner endpoints", async (context) => {
  const { server, baseUrl } = await startTestServer("CLIENTE");
  context.after(() => stopTestServer(server));

  const response = await fetch(`${baseUrl}/api/owner/models`, {
    headers: { Cookie: `el_buen_tenis_session=${"a".repeat(64)}` },
  });
  assert.equal(response.status, 403);
});

test("an administrator session can open the owner model list", async (context) => {
  const { server, baseUrl } = await startTestServer("ADMINISTRADOR");
  context.after(() => stopTestServer(server));

  const response = await fetch(`${baseUrl}/api/owner/models`, {
    headers: { Cookie: `el_buen_tenis_session=${"b".repeat(64)}` },
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { models: [] });
});

test("public registration always creates a customer account", async (context) => {
  const { server, baseUrl } = await startTestServer(null);
  context.after(() => stopTestServer(server));

  const response = await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Cliente de prueba",
      email: "customer@example.com",
      password: "password-de-prueba",
      role: "ADMINISTRADOR",
    }),
  });
  assert.equal(response.status, 201);
  const data: unknown = await response.json();
  assert.equal(
    typeof data === "object" && data !== null && "user" in data
      ? (data.user as { role?: string }).role
      : null,
    "CLIENTE",
  );
});

test("owner model creation validates prices on the server", async (context) => {
  const { server, baseUrl } = await startTestServer("ADMINISTRADOR");
  context.after(() => stopTestServer(server));

  const response = await fetch(`${baseUrl}/api/owner/models`, {
    method: "POST",
    headers: {
      Cookie: `el_buen_tenis_session=${"c".repeat(64)}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      brand: "Marca de prueba",
      name: "Modelo de prueba",
      description: null,
      imageUrl: null,
      price: "1 OR 1=1",
      availability: "EN_STOCK",
      sizes: [{ label: "27", stock: 1 }],
    }),
  });
  assert.equal(response.status, 400);
});

test("frontend routes serve the compiled React application", async (context) => {
  const { server, baseUrl } = await startTestServer(null);
  context.after(() => stopTestServer(server));

  const response = await fetch(`${baseUrl}/catalogo`, {
    headers: { Accept: "text/html" },
  });
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /text\/html/);
  assert.match(await response.text(), /<div id="root"><\/div>/);
});

test("unknown API routes return JSON instead of the frontend application", async (context) => {
  const { server, baseUrl } = await startTestServer(null);
  context.after(() => stopTestServer(server));

  const response = await fetch(`${baseUrl}/api/does-not-exist`, {
    headers: { Accept: "text/html" },
  });
  assert.equal(response.status, 404);
  assert.match(response.headers.get("content-type") ?? "", /application\/json/);
  assert.deepEqual(await response.json(), { error: "Recurso no encontrado." });
});

test("production session cookies use Secure, HttpOnly, and SameSite=Strict", async (context) => {
  const app = express();
  app.get("/session-cookie", (_request, response) => {
    setSessionCookie(response, "a".repeat(64));
    response.status(204).end();
  });
  const server = app.listen(0);
  context.after(() => stopTestServer(server));
  await new Promise<void>((resolve) => server.once("listening", resolve));
  const address = server.address();
  if (!address || typeof address === "string") {
    throw new Error("No se pudo iniciar el servidor de pruebas.");
  }

  const previousEnvironment = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";
  let cookie: string | null;
  try {
    const response = await fetch(
      `http://127.0.0.1:${address.port}/session-cookie`,
    );
    cookie = response.headers.get("set-cookie");
  } finally {
    if (previousEnvironment === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = previousEnvironment;
    }
  }

  assert.match(cookie ?? "", /HttpOnly/);
  assert.match(cookie ?? "", /SameSite=Strict/);
  assert.match(cookie ?? "", /; Secure/);
});
