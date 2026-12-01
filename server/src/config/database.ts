import { createPool, type Pool } from "mysql2/promise";

function requiredEnvironmentVariable(name: string): string {
  const value = process.env[name];
  if (!value || value.trim() === "") {
    throw new Error(`Falta configurar la variable de entorno ${name}.`);
  }
  return value;
}

export function createDatabasePool(): Pool {
  const host = requiredEnvironmentVariable("DB_HOST");
  const portValue = requiredEnvironmentVariable("DB_PORT");
  const user = requiredEnvironmentVariable("DB_USER");
  const password = requiredEnvironmentVariable("DB_PASSWORD");
  const database = requiredEnvironmentVariable("DB_NAME");
  if (!/^\d+$/.test(portValue)) {
    throw new Error("DB_PORT debe ser un número entero entre 1 y 65535.");
  }
  const port = Number(portValue);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("DB_PORT debe ser un número entero entre 1 y 65535.");
  }

  return createPool({
    host,
    port,
    user,
    password,
    database,
    waitForConnections: true,
    connectionLimit: 10,
    maxIdle: 10,
    idleTimeout: 60_000,
    queueLimit: 0,
    connectTimeout: 10_000,
    enableKeepAlive: true,
  });
}
