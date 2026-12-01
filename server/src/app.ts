import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import express, { type ErrorRequestHandler } from "express";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import bcrypt from "bcryptjs";
import type { Pool, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import {
  clearSessionCookie,
  createUserSession,
  deleteUserSession,
  findAuthenticatedUser,
  setSessionCookie,
  type AuthenticatedUser,
} from "./services/auth.js";
import {
  cobrar,
  OrderError,
  type OrderLineInput,
} from "./services/cobrar.js";
import {
  AdministrationError,
  createOwnerModel,
  listOwnerModels,
  listOwnerOrders,
  updateOwnerInventory,
  updateOwnerModel,
  updateOwnerOrderStatus,
  type ModelInput,
  type ModelSizeInput,
  type NewModelInput,
} from "./services/administration.js";
import type {
  EstadoDisponibilidad,
  EstadoPedido,
  TipoOperacion,
} from "./types/database.js";

const BCRYPT_COST = 12;
const MAX_BCRYPT_PASSWORD_BYTES = 72;
const CLIENT_DIST_DIRECTORY = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../../client/dist",
);
const CLIENT_INDEX_PATH = resolve(CLIENT_DIST_DIRECTORY, "index.html");

interface LoginRow extends RowDataPacket {
  id: number;
  nombre: string;
  correo: string;
  password_hash: string;
  activo: number;
}

class HttpError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isDuplicateEntryError(error: unknown): boolean {
  return (
    isRecord(error) &&
    "code" in error &&
    error.code === "ER_DUP_ENTRY"
  );
}

function serializeUser(user: AuthenticatedUser) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

async function requireCustomer(
  database: Pool,
  request: express.Request,
  signInMessage = "Inicia sesión para completar tu pedido.",
): Promise<AuthenticatedUser> {
  const user = await findAuthenticatedUser(database, request);
  if (!user) {
    throw new HttpError(signInMessage, 401);
  }
  if (user.role !== "CLIENTE") {
    throw new HttpError("Esta operación está disponible para clientes.", 403);
  }
  return user;
}

async function requireAdministrator(
  database: Pool,
  request: express.Request,
): Promise<AuthenticatedUser> {
  const user = await findAuthenticatedUser(database, request);
  if (!user) {
    throw new HttpError("Inicia sesión con una cuenta de dueño.", 401);
  }
  if (user.role !== "ADMINISTRADOR") {
    throw new HttpError("Esta operación requiere acceso de dueño.", 403);
  }
  return user;
}

function parseModelFields(body: unknown): Omit<ModelInput, "active"> {
  if (
    !isRecord(body) ||
    typeof body.brand !== "string" ||
    typeof body.name !== "string" ||
    (body.description !== null && typeof body.description !== "string") ||
    (body.imageUrl !== null && typeof body.imageUrl !== "string") ||
    typeof body.price !== "string" ||
    (body.availability !== "EN_STOCK" &&
      body.availability !== "SOBRE_PEDIDO")
  ) {
    throw new HttpError("Revisa los datos del modelo.", 400);
  }

  const brand = body.brand.trim();
  const name = body.name.trim();
  const description =
    typeof body.description === "string" ? body.description.trim() : null;
  const imageUrl =
    typeof body.imageUrl === "string" ? body.imageUrl.trim() : null;
  const price = body.price.trim();
  const availability = body.availability as EstadoDisponibilidad;

  if (brand.length < 1 || brand.length > 80) {
    throw new HttpError("La marca debe tener entre 1 y 80 caracteres.", 400);
  }
  if (name.length < 1 || name.length > 120) {
    throw new HttpError("El modelo debe tener entre 1 y 120 caracteres.", 400);
  }
  if (description !== null && description.length > 65535) {
    throw new HttpError("La descripción es demasiado larga.", 400);
  }
  if (!/^\d{1,8}(?:\.\d{1,2})?$/.test(price)) {
    throw new HttpError("Escribe un precio válido de hasta 8 cifras y 2 decimales.", 400);
  }
  if (
    imageUrl !== null &&
    (imageUrl.length > 500 ||
      !/^\/productos\/[A-Za-z0-9._/-]+$/.test(imageUrl) ||
      imageUrl.includes(".."))
  ) {
    throw new HttpError("La imagen debe ser una ruta válida dentro de /productos/.", 400);
  }

  return { brand, name, description, imageUrl, price, availability };
}

function parseModelInput(body: unknown): ModelInput {
  const fields = parseModelFields(body);
  if (!isRecord(body) || typeof body.active !== "boolean") {
    throw new HttpError("Indica si el modelo estará activo.", 400);
  }
  return { ...fields, active: body.active };
}

function parseModelSizeInput(value: unknown): ModelSizeInput {
  if (
    !isRecord(value) ||
    typeof value.label !== "string" ||
    typeof value.stock !== "number" ||
    !Number.isSafeInteger(value.stock) ||
    value.stock < 0 ||
    value.stock > 2_147_483_647
  ) {
    throw new HttpError("Revisa la talla y la existencia indicada.", 400);
  }
  const label = value.label.trim();
  if (label.length < 1 || label.length > 10) {
    throw new HttpError("La talla debe tener entre 1 y 10 caracteres.", 400);
  }
  return { label, stock: value.stock };
}

function parseNewModelInput(body: unknown): NewModelInput {
  const fields = parseModelFields(body);
  if (!isRecord(body) || !Array.isArray(body.sizes) || body.sizes.length < 1 || body.sizes.length > 25) {
    throw new HttpError("Agrega entre 1 y 25 tallas al modelo.", 400);
  }
  const sizes = body.sizes.map(parseModelSizeInput);
  const uniqueLabels = new Set(sizes.map((size) => size.label.toLocaleLowerCase()));
  if (uniqueLabels.size !== sizes.length) {
    throw new HttpError("No repitas tallas en el mismo modelo.", 400);
  }
  return { ...fields, active: true, sizes };
}

function parsePositiveId(value: string): number {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id < 1) {
    throw new HttpError("El identificador solicitado no es válido.", 400);
  }
  return id;
}

function isOrderStatus(value: unknown): value is EstadoPedido {
  return (
    value === "PENDIENTE" ||
    value === "EN_PREPARACION" ||
    value === "LISTO_PARA_ENTREGA" ||
    value === "COMPLETADO"
  );
}

interface CatalogRow extends RowDataPacket {
  modelId: number;
  brand: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  price: string;
  availability: "EN_STOCK" | "SOBRE_PEDIDO";
  sizeId: number | null;
  inventorySizeId: number | null;
  size: string | null;
  stock: number | null;
}

interface CatalogSize {
  id: number;
  inventorySizeId: number;
  label: string;
  stock: number;
}

interface CatalogProduct {
  id: number;
  brand: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  price: string;
  availability: "EN_STOCK" | "SOBRE_PEDIDO";
  sizes: CatalogSize[];
}

interface ReservationRow extends RowDataPacket {
  orderId: number;
  status: EstadoPedido;
  total: string;
  paid: string;
  balance: string;
  createdAt: string;
  brand: string;
  model: string;
  size: string;
  quantity: number;
  unitPrice: string;
}

export function createApp(database: Pool) {
  const app = express();

  app.disable("x-powered-by");
  if (process.env.NODE_ENV === "production") {
    app.set("trust proxy", 1);
  }
  app.use(helmet());
  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 100,
      standardHeaders: "draft-8",
      legacyHeaders: false,
    }),
  );
  app.use(express.json({ limit: "10kb" }));

  app.get("/api/health", (_request, response) => {
    response.json({ status: "ok" });
  });

  app.post("/api/auth/register", async (request, response, next) => {
    try {
      const body: unknown = request.body;
      if (
        !isRecord(body) ||
        typeof body.name !== "string" ||
        typeof body.email !== "string" ||
        typeof body.password !== "string"
      ) {
        throw new HttpError("Completa nombre, correo y contraseña.", 400);
      }

      const name = body.name.trim();
      const email = body.email.trim().toLowerCase();
      const password = body.password;
      if (name.length < 2 || name.length > 120) {
        throw new HttpError("El nombre debe tener entre 2 y 120 caracteres.", 400);
      }
      if (
        email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      ) {
        throw new HttpError("Escribe un correo electrónico válido.", 400);
      }
      if (
        password.length < 10 ||
        Buffer.byteLength(password, "utf8") > MAX_BCRYPT_PASSWORD_BYTES
      ) {
        throw new HttpError(
          "La contraseña debe tener al menos 10 caracteres y no superar 72 bytes.",
          400,
        );
      }

      const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
      const [result] = await database.execute<ResultSetHeader>(
        `INSERT INTO usuarios (nombre, correo, password_hash, rol)
        VALUES (?, ?, ?, 'CLIENTE')`,
        [name, email, passwordHash],
      );
      const userId = Number(result.insertId);
      if (!Number.isSafeInteger(userId) || userId <= 0) {
        throw new Error("MySQL devolvió un identificador de usuario inválido.");
      }

      const user: AuthenticatedUser = {
        id: userId,
        name,
        email,
        role: "CLIENTE",
      };
      const token = await createUserSession(database, userId);
      setSessionCookie(response, token);
      response.status(201).json({ user: serializeUser(user) });
    } catch (error: unknown) {
      if (isDuplicateEntryError(error)) {
        next(new HttpError("Ya existe una cuenta con ese correo.", 409));
        return;
      }
      next(error);
    }
  });

  app.post("/api/auth/login", async (request, response, next) => {
    try {
      const body: unknown = request.body;
      if (
        !isRecord(body) ||
        typeof body.email !== "string" ||
        typeof body.password !== "string"
      ) {
        throw new HttpError("Escribe tu correo y contraseña.", 400);
      }
      if (
        body.password.length < 1 ||
        Buffer.byteLength(body.password, "utf8") > MAX_BCRYPT_PASSWORD_BYTES
      ) {
        throw new HttpError("La contraseña no tiene un formato válido.", 400);
      }

      const email = body.email.trim().toLowerCase();
      const [rows] = await database.execute<LoginRow[]>(
        `SELECT id, nombre, correo, password_hash, activo
        FROM usuarios
        WHERE correo = ? AND rol = 'CLIENTE'
        LIMIT 1`,
        [email],
      );
      const customer = rows[0];

      if (
        !customer ||
        !customer.activo ||
        !(await bcrypt.compare(body.password, customer.password_hash))
      ) {
        throw new HttpError("Correo o contraseña incorrectos.", 401);
      }

      const user: AuthenticatedUser = {
        id: customer.id,
        name: customer.nombre,
        email: customer.correo,
        role: "CLIENTE",
      };
      const token = await createUserSession(database, user.id);
      setSessionCookie(response, token);
      response.json({ user: serializeUser(user) });
    } catch (error: unknown) {
      next(error);
    }
  });

  app.post("/api/auth/owner/login", async (request, response, next) => {
    try {
      const body: unknown = request.body;
      if (
        !isRecord(body) ||
        typeof body.email !== "string" ||
        typeof body.password !== "string"
      ) {
        throw new HttpError("Escribe el correo y la contraseña de dueño.", 400);
      }
      if (
        body.password.length < 1 ||
        Buffer.byteLength(body.password, "utf8") > MAX_BCRYPT_PASSWORD_BYTES
      ) {
        throw new HttpError("La contraseña no tiene un formato válido.", 400);
      }

      const email = body.email.trim().toLowerCase();
      const [rows] = await database.execute<LoginRow[]>(
        `SELECT id, nombre, correo, password_hash, activo
        FROM usuarios
        WHERE correo = ? AND rol = 'ADMINISTRADOR'
        LIMIT 1`,
        [email],
      );
      const owner = rows[0];
      if (
        !owner ||
        !owner.activo ||
        !(await bcrypt.compare(body.password, owner.password_hash))
      ) {
        throw new HttpError("Correo o contraseña incorrectos.", 401);
      }

      const user: AuthenticatedUser = {
        id: owner.id,
        name: owner.nombre,
        email: owner.correo,
        role: "ADMINISTRADOR",
      };
      const token = await createUserSession(database, user.id);
      setSessionCookie(response, token);
      response.json({ user: serializeUser(user) });
    } catch (error: unknown) {
      next(error);
    }
  });

  app.get("/api/auth/me", async (request, response, next) => {
    try {
      const user = await findAuthenticatedUser(database, request);
      response.json({ user: user ? serializeUser(user) : null });
    } catch (error: unknown) {
      next(error);
    }
  });

  app.post("/api/auth/logout", async (request, response, next) => {
    try {
      await deleteUserSession(database, request);
      clearSessionCookie(response);
      response.status(204).end();
    } catch (error: unknown) {
      next(error);
    }
  });

  app.get("/api/catalog", async (_request, response, next) => {
    try {
      const [rows] = await database.execute<CatalogRow[]>(
        `SELECT
          m.id AS modelId,
          m.marca AS brand,
          m.nombre AS name,
          m.descripcion AS description,
          m.imagen_url AS imageUrl,
          CAST(m.precio AS CHAR) AS price,
          m.estado_disponibilidad AS availability,
          t.id AS sizeId,
          i.id AS inventorySizeId,
          t.etiqueta AS size,
          i.stock_fisico AS stock
        FROM modelos AS m
        LEFT JOIN inventario_tallas AS i ON i.modelo_id = m.id
        LEFT JOIN tallas AS t ON t.id = i.talla_id
        WHERE m.activo = TRUE
        ORDER BY m.marca, m.nombre, t.etiqueta`,
      );
      const products = new Map<number, CatalogProduct>();

      for (const row of rows) {
        let product = products.get(row.modelId);
        if (!product) {
          product = {
            id: row.modelId,
            brand: row.brand,
            name: row.name,
            description: row.description,
            imageUrl: row.imageUrl,
            price: row.price,
            availability: row.availability,
            sizes: [],
          };
          products.set(row.modelId, product);
        }

        if (
          row.sizeId !== null &&
          row.inventorySizeId !== null &&
          row.size !== null &&
          row.stock !== null
        ) {
          product.sizes.push({
            id: row.sizeId,
            inventorySizeId: row.inventorySizeId,
            label: row.size,
            stock: row.stock,
          });
        }
      }

      response.json({ products: Array.from(products.values()) });
    } catch (error: unknown) {
      next(error);
    }
  });

  app.get("/api/customer/reservations", async (request, response, next) => {
    try {
      const customer = await requireCustomer(
        database,
        request,
        "Inicia sesión para consultar tus apartados.",
      );
      const [rows] = await database.execute<ReservationRow[]>(
        `SELECT
          p.id AS orderId,
          p.estado_pedido AS status,
          CAST(p.monto_total AS CHAR) AS total,
          CAST(p.monto_pagado AS CHAR) AS paid,
          CAST(p.saldo_pendiente AS CHAR) AS balance,
          DATE_FORMAT(p.creado_en, '%Y-%m-%dT%H:%i:%s') AS createdAt,
          m.marca AS brand,
          m.nombre AS model,
          t.etiqueta AS size,
          d.cantidad AS quantity,
          CAST(d.precio_unitario AS CHAR) AS unitPrice
        FROM pedidos AS p
        INNER JOIN detalle_pedido AS d ON d.pedido_id = p.id
        INNER JOIN inventario_tallas AS i ON i.id = d.inventario_talla_id
        INNER JOIN modelos AS m ON m.id = i.modelo_id
        INNER JOIN tallas AS t ON t.id = i.talla_id
        WHERE p.cliente_usuario_id = ? AND p.tipo_operacion = 'APARTADO'
        ORDER BY p.creado_en DESC, p.id DESC, d.id`,
        [customer.id],
      );
      const reservations = new Map<
        number,
        {
          id: number;
          status: EstadoPedido;
          total: string;
          paid: string;
          balance: string;
          createdAt: string;
          items: {
            brand: string;
            model: string;
            size: string;
            quantity: number;
            unitPrice: string;
          }[];
        }
      >();

      for (const row of rows) {
        let reservation = reservations.get(row.orderId);
        if (!reservation) {
          reservation = {
            id: row.orderId,
            status: row.status,
            total: row.total,
            paid: row.paid,
            balance: row.balance,
            createdAt: row.createdAt,
            items: [],
          };
          reservations.set(row.orderId, reservation);
        }
        reservation.items.push({
          brand: row.brand,
          model: row.model,
          size: row.size,
          quantity: row.quantity,
          unitPrice: row.unitPrice,
        });
      }

      response.json({ reservations: Array.from(reservations.values()) });
    } catch (error: unknown) {
      next(error);
    }
  });

  app.post("/api/orders", async (request, response, next) => {
    try {
      const customer = await requireCustomer(database, request);
      const body: unknown = request.body;
      if (
        !isRecord(body) ||
        (body.operation !== "COMPRA_TOTAL" && body.operation !== "APARTADO") ||
        !Array.isArray(body.lines) ||
        body.lines.length < 1 ||
        body.lines.length > 20
      ) {
        throw new HttpError("Revisa los productos y el tipo de operación.", 400);
      }

      const lines: OrderLineInput[] = [];
      const seenInventoryIds = new Set<number>();
      for (const input of body.lines) {
        if (
          !isRecord(input) ||
          typeof input.inventorySizeId !== "number" ||
          !Number.isSafeInteger(input.inventorySizeId) ||
          input.inventorySizeId < 1 ||
          typeof input.quantity !== "number" ||
          !Number.isSafeInteger(input.quantity) ||
          input.quantity < 1 ||
          input.quantity > 10 ||
          seenInventoryIds.has(input.inventorySizeId)
        ) {
          throw new HttpError("Hay una talla o cantidad inválida en el carrito.", 400);
        }
        seenInventoryIds.add(input.inventorySizeId);
        lines.push({
          inventorySizeId: input.inventorySizeId,
          quantity: input.quantity,
        });
      }

      const operation = body.operation as TipoOperacion;
      const order = await cobrar(database, customer.id, operation, lines);
      response.status(201).json({ order });
    } catch (error: unknown) {
      next(error);
    }
  });

  app.get("/api/owner/models", async (request, response, next) => {
    try {
      await requireAdministrator(database, request);
      response.json({ models: await listOwnerModels(database) });
    } catch (error: unknown) {
      next(error);
    }
  });

  app.post("/api/owner/models", async (request, response, next) => {
    try {
      const owner = await requireAdministrator(database, request);
      const modelId = await createOwnerModel(
        database,
        parseNewModelInput(request.body),
        owner.id,
      );
      response.status(201).json({ modelId });
    } catch (error: unknown) {
      next(error);
    }
  });

  app.put("/api/owner/models/:modelId", async (request, response, next) => {
    try {
      await requireAdministrator(database, request);
      await updateOwnerModel(
        database,
        parsePositiveId(request.params.modelId),
        parseModelInput(request.body),
      );
      response.status(204).end();
    } catch (error: unknown) {
      next(error);
    }
  });

  app.put(
    "/api/owner/models/:modelId/sizes",
    async (request, response, next) => {
      try {
        const owner = await requireAdministrator(database, request);
        await updateOwnerInventory(
          database,
          parsePositiveId(request.params.modelId),
          parseModelSizeInput(request.body),
          owner.id,
        );
        response.status(204).end();
      } catch (error: unknown) {
        next(error);
      }
    },
  );

  app.get("/api/owner/orders", async (request, response, next) => {
    try {
      await requireAdministrator(database, request);
      response.json({ orders: await listOwnerOrders(database) });
    } catch (error: unknown) {
      next(error);
    }
  });

  app.patch(
    "/api/owner/orders/:orderId/status",
    async (request, response, next) => {
      try {
        await requireAdministrator(database, request);
        const body: unknown = request.body;
        if (!isRecord(body) || !isOrderStatus(body.status)) {
          throw new HttpError("El estado del pedido no es válido.", 400);
        }
        await updateOwnerOrderStatus(
          database,
          parsePositiveId(request.params.orderId),
          body.status,
        );
        response.status(204).end();
      } catch (error: unknown) {
        next(error);
      }
    },
  );

  app.use("/api", (_request, response) => {
    response.status(404).json({ error: "Recurso no encontrado." });
  });

  app.use(express.static(CLIENT_DIST_DIRECTORY));

  app.use((request, response, next) => {
    const acceptHeader = request.get("accept")?.toLowerCase() ?? "";
    if (
      request.method !== "GET" ||
      !acceptHeader.includes("text/html") ||
      !existsSync(CLIENT_INDEX_PATH)
    ) {
      next();
      return;
    }

    response.sendFile(CLIENT_INDEX_PATH, (error) => {
      if (error) {
        next(error);
      }
    });
  });

  app.use((_request, response) => {
    response.status(404).json({ error: "Recurso no encontrado." });
  });

  const errorHandler: ErrorRequestHandler = (
    error: unknown,
    _request,
    response,
    _next,
  ) => {
    if (
      error instanceof HttpError ||
      error instanceof OrderError ||
      error instanceof AdministrationError
    ) {
      response.status(error.statusCode).json({ error: error.message });
      return;
    }
    console.error(error);
    response.status(500).json({ error: "Ocurrió un error interno." });
  };

  app.use(errorHandler);

  return app;
}
