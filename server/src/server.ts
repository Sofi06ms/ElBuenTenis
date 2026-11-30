import "dotenv/config";
import { createApp } from "./app.js";
import { createDatabasePool } from "./config/database.js";

const port = Number(process.env.PORT ?? 3000);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT debe ser un número entero entre 1 y 65535.");
}

const database = createDatabasePool();

async function startServer(): Promise<void> {
  try {
    await database.query("SELECT 1");

    const app = createApp(database);
    const server = app.listen(port, () => {
      console.info(`Servidor disponible en http://localhost:${port}`);
      console.info("Conexión a MySQL establecida.");
    });

    function shutDown(): void {
      server.close(() => {
        void database
          .end()
          .then(() => {
            process.exitCode = 0;
          })
          .catch((error: unknown) => {
            console.error("No se pudo cerrar correctamente la conexión a MySQL.", error);
            process.exitCode = 1;
          });
      });
    }

    process.once("SIGINT", shutDown);
    process.once("SIGTERM", shutDown);
  } catch (error: unknown) {
    console.error("No se pudo iniciar el servidor o conectar con MySQL.", error);
    await database.end();
    process.exitCode = 1;
  }
}

void startServer();
