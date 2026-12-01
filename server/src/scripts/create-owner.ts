import "dotenv/config";
import { createInterface } from "node:readline/promises";
import bcrypt from "bcryptjs";
import type { Pool } from "mysql2/promise";
import { createDatabasePool } from "../config/database.js";

async function readTextValue(name: string, prompt: string): Promise<string> {
  const configuredValue = process.env[name];
  delete process.env[name];
  if (configuredValue !== undefined) {
    return configuredValue.trim();
  }
  if (!process.stdin.isTTY) {
    throw new Error(`Define ${name} para ejecutar este comando sin una terminal interactiva.`);
  }

  const prompts = createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  try {
    return (await prompts.question(prompt)).trim();
  } finally {
    prompts.close();
  }
}

async function readHiddenPassword(): Promise<string> {
  const input = process.stdin;
  if (!input.isTTY || !("setRawMode" in input)) {
    throw new Error("Ejecuta este comando desde una terminal interactiva.");
  }

  return new Promise((resolve, reject) => {
    let password = "";
    const cleanup = () => {
      input.setRawMode(false);
      input.pause();
      input.removeListener("data", onData);
    };
    const onData = (key: Buffer | string) => {
      const character = String(key);
      if (character === "\u0003") {
        cleanup();
        process.stdout.write("\n");
        reject(new Error("Operación cancelada."));
        return;
      }
      if (character === "\r" || character === "\n") {
        cleanup();
        process.stdout.write("\n");
        resolve(password);
        return;
      }
      if (character === "\u007f" || character === "\b") {
        password = password.slice(0, -1);
        return;
      }
      if (character >= " " && character !== "\u007f") {
        password += character;
      }
    };

    process.stdout.write("Contraseña del dueño (entrada oculta): ");
    input.setRawMode(true);
    input.resume();
    input.setEncoding("utf8");
    input.on("data", onData);
  });
}

function isDuplicateEntryError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "ER_DUP_ENTRY"
  );
}

async function createOwner(
  database: Pool,
  name: string,
  email: string,
  password: string,
): Promise<void> {
  const passwordHash = await bcrypt.hash(password, 12);
  await database.execute(
    `INSERT INTO usuarios (nombre, correo, password_hash, rol)
    VALUES (?, ?, ?, 'ADMINISTRADOR')`,
    [name, email, passwordHash],
  );
}

async function run(): Promise<void> {
  const name = await readTextValue("OWNER_NAME", "Nombre del dueño: ");
  const email = (
    await readTextValue("OWNER_EMAIL", "Correo del dueño: ")
  ).toLowerCase();

  if (name.length < 2 || name.length > 120) {
    throw new Error("El nombre debe tener entre 2 y 120 caracteres.");
  }
  if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    throw new Error("Escribe un correo electrónico válido.");
  }

  let password = "";
  let database: Pool | null = null;
  try {
    const configuredPassword = process.env.OWNER_PASSWORD;
    delete process.env.OWNER_PASSWORD;
    password = configuredPassword ?? (await readHiddenPassword());
    if (
      password.length < 10 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      throw new Error(
        "La contraseña debe tener al menos 10 caracteres y no superar 72 bytes.",
      );
    }

    database = createDatabasePool();
    try {
      await createOwner(database, name, email, password);
    } catch (error: unknown) {
      if (isDuplicateEntryError(error)) {
        throw new Error("Ya existe una cuenta con ese correo.");
      }
      throw error;
    }
    console.info("Cuenta de dueño creada. No se imprimió la contraseña.");
  } finally {
    password = "";
    if (database) {
      await database.end();
    }
  }
}

void run().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "No se pudo crear la cuenta de dueño.");
  process.exitCode = 1;
});
