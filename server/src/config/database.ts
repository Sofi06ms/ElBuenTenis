import { createPool, type Pool } from "mysql2/promise";

function requiredEnvironmentVariable(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Falta configurar la variable de entorno ${name}.`);
  }
  return value;
}

export function createDatabasePool(): Pool {
  const portValue = requiredEnvironmentVariable("DB_PORT");
  const port = Number(portValue);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("DB_PORT debe ser un número entero entre 1 y 65535.");
  }

  return createPool({
    host: requiredEnvironmentVariable("DB_HOST"),
    port,
    user: requiredEnvironmentVariable("DB_USER"),
    password: requiredEnvironmentVariable("DB_PASSWORD"),
    database: requiredEnvironmentVariable("DB_NAME"),
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    enableKeepAlive: true,
  });
}
