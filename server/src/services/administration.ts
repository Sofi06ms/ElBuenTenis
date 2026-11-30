import type {
  Pool,
  ResultSetHeader,
  RowDataPacket,
} from "mysql2/promise";
import type {
  ConceptoPago,
  EstadoDisponibilidad,
  EstadoPedido,
  MetodoPago,
  TipoOperacion,
} from "../types/database.js";

export interface ModelSizeInput {
  label: string;
  stock: number;
}

export interface ModelInput {
  brand: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  price: string;
  availability: EstadoDisponibilidad;
  active: boolean;
}

export interface NewModelInput extends ModelInput {
  sizes: ModelSizeInput[];
}

export interface OwnerModel {
  id: number;
  brand: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  price: string;
  availability: EstadoDisponibilidad;
  active: boolean;
  sizes: ModelSizeInput[];
}

export interface OwnerOrder {
  id: number;
  customerName: string;
  customerEmail: string;
  operation: TipoOperacion;
  status: EstadoPedido;
  total: string;
  paid: string;
  balance: string;
  createdAt: string;
  items: OwnerOrderItem[];
  payments: OwnerPayment[];
}

export interface OwnerOrderItem {
  brand: string;
  model: string;
  size: string;
  quantity: number;
  unitPrice: string;
}

export interface OwnerPayment {
  method: MetodoPago;
  concept: ConceptoPago;
  amount: string;
  createdAt: string;
}

interface ModelRow extends RowDataPacket {
  id: number;
  brand: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  price: string;
  availability: EstadoDisponibilidad;
  active: number;
  sizeLabel: string | null;
  stock: number | null;
}

interface OrderRow extends RowDataPacket {
  id: number;
  customerName: string;
  customerEmail: string;
  operation: TipoOperacion;
  status: EstadoPedido;
  total: string;
  paid: string;
  balance: string;
  createdAt: string;
  brand: string | null;
  model: string | null;
  size: string | null;
  quantity: number | null;
  unitPrice: string | null;
}

interface PaymentRow extends RowDataPacket {
  orderId: number;
  method: MetodoPago;
  concept: ConceptoPago;
  amount: string;
  createdAt: string;
}

interface InventoryRow extends RowDataPacket {
  id: number;
  stock: number;
}

interface OrderStatusRow extends RowDataPacket {
  status: EstadoPedido;
  total: string;
  paid: string;
}

export class AdministrationError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = "AdministrationError";
  }
}

function priceToCents(value: string): number {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(value);
  if (!match) {
    throw new Error("El precio guardado no tiene un formato monetario válido.");
  }
  const cents = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  if (!Number.isSafeInteger(cents)) {
    throw new Error("El precio guardado excede el rango permitido.");
  }
  return cents;
}

export async function listOwnerModels(database: Pool): Promise<OwnerModel[]> {
  const [rows] = await database.execute<ModelRow[]>(
    `SELECT
      m.id,
      m.marca AS brand,
      m.nombre AS name,
      m.descripcion AS description,
      m.imagen_url AS imageUrl,
      CAST(m.precio AS CHAR) AS price,
      m.estado_disponibilidad AS availability,
      m.activo AS active,
      t.etiqueta AS sizeLabel,
      i.stock_fisico AS stock
    FROM modelos AS m
    LEFT JOIN inventario_tallas AS i ON i.modelo_id = m.id
    LEFT JOIN tallas AS t ON t.id = i.talla_id
    ORDER BY m.marca, m.nombre, t.etiqueta`,
  );
  const models = new Map<number, OwnerModel>();

  for (const row of rows) {
    let model = models.get(row.id);
    if (!model) {
      model = {
        id: row.id,
        brand: row.brand,
        name: row.name,
        description: row.description,
        imageUrl: row.imageUrl,
        price: row.price,
        availability: row.availability,
        active: Boolean(row.active),
        sizes: [],
      };
      models.set(row.id, model);
    }

    if (row.sizeLabel !== null && row.stock !== null) {
      model.sizes.push({ label: row.sizeLabel, stock: row.stock });
    }
  }

  return Array.from(models.values());
}

export async function createOwnerModel(
  database: Pool,
  input: NewModelInput,
  ownerId: number,
): Promise<number> {
  const connection = await database.getConnection();
  try {
    await connection.beginTransaction();
    const [modelResult] = await connection.execute<ResultSetHeader>(
      `INSERT INTO modelos
        (marca, nombre, descripcion, imagen_url, precio, estado_disponibilidad)
      VALUES (?, ?, ?, ?, ?, ?)`,
      [
        input.brand,
        input.name,
        input.description,
        input.imageUrl,
        input.price,
        input.availability,
      ],
    );
    const modelId = Number(modelResult.insertId);
    if (!Number.isSafeInteger(modelId) || modelId <= 0) {
      throw new Error("MySQL devolvió un identificador de modelo inválido.");
    }

    for (const size of input.sizes) {
      const [sizeResult] = await connection.execute<ResultSetHeader>(
        `INSERT INTO tallas (etiqueta) VALUES (?)
        ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)`,
        [size.label],
      );
      const sizeId = Number(sizeResult.insertId);
      if (!Number.isSafeInteger(sizeId) || sizeId <= 0) {
        throw new Error("MySQL devolvió un identificador de talla inválido.");
      }

      const [inventoryResult] = await connection.execute<ResultSetHeader>(
        `INSERT INTO inventario_tallas (modelo_id, talla_id, stock_fisico)
        VALUES (?, ?, ?)`,
        [modelId, sizeId, size.stock],
      );
      const inventorySizeId = Number(inventoryResult.insertId);
      if (size.stock > 0) {
        await connection.execute(
          `INSERT INTO movimientos_inventario
            (inventario_talla_id, usuario_id, tipo_movimiento, cantidad_delta, nota)
          VALUES (?, ?, 'ENTRADA', ?, 'Existencia inicial registrada por el dueño')`,
          [inventorySizeId, ownerId, size.stock],
        );
      }
    }

    await connection.commit();
    return modelId;
  } catch (error: unknown) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function updateOwnerModel(
  database: Pool,
  modelId: number,
  input: ModelInput,
): Promise<void> {
  const [result] = await database.execute<ResultSetHeader>(
    `UPDATE modelos
    SET marca = ?, nombre = ?, descripcion = ?, imagen_url = ?,
      precio = ?, estado_disponibilidad = ?, activo = ?
    WHERE id = ?`,
    [
      input.brand,
      input.name,
      input.description,
      input.imageUrl,
      input.price,
      input.availability,
      input.active,
      modelId,
    ],
  );
  if (result.affectedRows === 0) {
    const [rows] = await database.execute<RowDataPacket[]>(
      "SELECT id FROM modelos WHERE id = ?",
      [modelId],
    );
    if (rows.length === 0) {
      throw new AdministrationError("No se encontró ese modelo.", 404);
    }
  }
}

export async function updateOwnerInventory(
  database: Pool,
  modelId: number,
  size: ModelSizeInput,
  ownerId: number,
): Promise<void> {
  const connection = await database.getConnection();
  try {
    await connection.beginTransaction();
    const [modelRows] = await connection.execute<RowDataPacket[]>(
      "SELECT id FROM modelos WHERE id = ? FOR UPDATE",
      [modelId],
    );
    if (modelRows.length === 0) {
      throw new AdministrationError("No se encontró ese modelo.", 404);
    }

    const [sizeResult] = await connection.execute<ResultSetHeader>(
      `INSERT INTO tallas (etiqueta) VALUES (?)
      ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)`,
      [size.label],
    );
    const sizeId = Number(sizeResult.insertId);
    if (!Number.isSafeInteger(sizeId) || sizeId <= 0) {
      throw new Error("MySQL devolvió un identificador de talla inválido.");
    }

    const [inventoryRows] = await connection.execute<InventoryRow[]>(
      `SELECT id, stock_fisico AS stock
      FROM inventario_tallas
      WHERE modelo_id = ? AND talla_id = ?
      FOR UPDATE`,
      [modelId, sizeId],
    );
    const inventory = inventoryRows[0];

    if (!inventory) {
      const [insertResult] = await connection.execute<ResultSetHeader>(
        `INSERT INTO inventario_tallas (modelo_id, talla_id, stock_fisico)
        VALUES (?, ?, ?)`,
        [modelId, sizeId, size.stock],
      );
      if (size.stock > 0) {
        await connection.execute(
          `INSERT INTO movimientos_inventario
            (inventario_talla_id, usuario_id, tipo_movimiento, cantidad_delta, nota)
          VALUES (?, ?, 'ENTRADA', ?, 'Talla agregada por el dueño')`,
          [insertResult.insertId, ownerId, size.stock],
        );
      }
    } else {
      const delta = size.stock - inventory.stock;
      if (delta !== 0) {
        await connection.execute(
          "UPDATE inventario_tallas SET stock_fisico = ? WHERE id = ?",
          [size.stock, inventory.id],
        );
        await connection.execute(
          `INSERT INTO movimientos_inventario
            (inventario_talla_id, usuario_id, tipo_movimiento, cantidad_delta, nota)
          VALUES (?, ?, 'AJUSTE', ?, 'Ajuste de existencia realizado por el dueño')`,
          [inventory.id, ownerId, delta],
        );
      }
    }

    await connection.commit();
  } catch (error: unknown) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function listOwnerOrders(database: Pool): Promise<OwnerOrder[]> {
  const [rows] = await database.execute<OrderRow[]>(
    `SELECT
      p.id,
      u.nombre AS customerName,
      u.correo AS customerEmail,
      p.tipo_operacion AS operation,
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
    FROM (
      SELECT id FROM pedidos
      ORDER BY creado_en DESC, id DESC
      LIMIT 200
    ) AS recent_orders
    INNER JOIN pedidos AS p ON p.id = recent_orders.id
    INNER JOIN usuarios AS u ON u.id = p.cliente_usuario_id
    LEFT JOIN detalle_pedido AS d ON d.pedido_id = p.id
    LEFT JOIN inventario_tallas AS i ON i.id = d.inventario_talla_id
    LEFT JOIN modelos AS m ON m.id = i.modelo_id
    LEFT JOIN tallas AS t ON t.id = i.talla_id
    ORDER BY p.creado_en DESC, p.id DESC, d.id`,
  );
  const orders = new Map<number, OwnerOrder>();
  for (const row of rows) {
    let order = orders.get(row.id);
    if (!order) {
      order = {
        id: row.id,
        customerName: row.customerName,
        customerEmail: row.customerEmail,
        operation: row.operation,
        status: row.status,
        total: row.total,
        paid: row.paid,
        balance: row.balance,
        createdAt: row.createdAt,
        items: [],
        payments: [],
      };
      orders.set(row.id, order);
    }

    if (
      row.brand !== null &&
      row.model !== null &&
      row.size !== null &&
      row.quantity !== null &&
      row.unitPrice !== null
    ) {
      order.items.push({
        brand: row.brand,
        model: row.model,
        size: row.size,
        quantity: row.quantity,
        unitPrice: row.unitPrice,
      });
    }
  }

  const orderIds = Array.from(orders.keys());
  if (orderIds.length > 0) {
    const placeholders = orderIds.map(() => "?").join(", ");
    const [paymentRows] = await database.execute<PaymentRow[]>(
      `SELECT
        pedido_id AS orderId,
        metodo_pago AS method,
        concepto AS concept,
        CAST(monto AS CHAR) AS amount,
        DATE_FORMAT(creado_en, '%Y-%m-%dT%H:%i:%s') AS createdAt
      FROM pagos
      WHERE pedido_id IN (${placeholders})
      ORDER BY pedido_id DESC, creado_en, id`,
      orderIds,
    );
    for (const payment of paymentRows) {
      orders.get(payment.orderId)?.payments.push({
        method: payment.method,
        concept: payment.concept,
        amount: payment.amount,
        createdAt: payment.createdAt,
      });
    }
  }

  return Array.from(orders.values());
}

export async function updateOwnerOrderStatus(
  database: Pool,
  orderId: number,
  nextStatus: EstadoPedido,
): Promise<void> {
  const allowedNextStatus: Record<EstadoPedido, EstadoPedido | null> = {
    PENDIENTE: "EN_PREPARACION",
    EN_PREPARACION: "LISTO_PARA_ENTREGA",
    LISTO_PARA_ENTREGA: "COMPLETADO",
    COMPLETADO: null,
  };
  const connection = await database.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute<OrderStatusRow[]>(
      `SELECT estado_pedido AS status,
        CAST(monto_total AS CHAR) AS total,
        CAST(monto_pagado AS CHAR) AS paid
      FROM pedidos WHERE id = ? FOR UPDATE`,
      [orderId],
    );
    const order = rows[0];
    if (!order) {
      throw new AdministrationError("No se encontró ese pedido.", 404);
    }
    if (allowedNextStatus[order.status] !== nextStatus) {
      throw new AdministrationError(
        "Ese cambio de estado no está permitido.",
        409,
      );
    }
    if (
      nextStatus === "COMPLETADO" &&
      priceToCents(order.paid) < priceToCents(order.total)
    ) {
      throw new AdministrationError(
        "No se puede completar el pedido mientras tenga saldo pendiente.",
        409,
      );
    }

    await connection.execute(
      "UPDATE pedidos SET estado_pedido = ? WHERE id = ?",
      [nextStatus, orderId],
    );
    await connection.commit();
  } catch (error: unknown) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
