import type { Pool, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import type { TipoOperacion } from "../types/database.js";

export interface OrderLineInput {
  inventorySizeId: number;
  quantity: number;
}

interface InventoryRow extends RowDataPacket {
  inventorySizeId: number;
  stock: number;
  price: string;
  availability: "EN_STOCK" | "SOBRE_PEDIDO";
}

interface CreatedOrderRow extends RowDataPacket {
  id: number;
  monto_total: string;
  monto_pagado: string;
  saldo_pendiente: string;
}

export interface CreatedOrder {
  id: number;
  total: string;
  paid: string;
  balance: string;
  operation: TipoOperacion;
}

export class OrderError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = "OrderError";
  }
}

function priceToCents(price: string): number {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(price);
  if (!match) {
    throw new Error("El precio guardado no tiene un formato monetario válido.");
  }

  const whole = Number(match[1]);
  const fraction = Number((match[2] ?? "").padEnd(2, "0"));
  const cents = whole * 100 + fraction;

  if (!Number.isSafeInteger(cents)) {
    throw new Error("El precio guardado excede el rango permitido.");
  }

  return cents;
}

function centsToDecimal(cents: number): string {
  const whole = Math.floor(cents / 100);
  const fraction = String(cents % 100).padStart(2, "0");
  return `${whole}.${fraction}`;
}

export async function cobrar(
  database: Pool,
  customerId: number,
  operation: TipoOperacion,
  lines: OrderLineInput[],
): Promise<CreatedOrder> {
  const connection = await database.getConnection();

  try {
    await connection.beginTransaction();
    const sortedLines = [...lines].sort(
      (first, second) => first.inventorySizeId - second.inventorySizeId,
    );
    const inventoryRows: InventoryRow[] = [];

    for (const line of sortedLines) {
      const [rows] = await connection.execute<InventoryRow[]>(
        `SELECT
          i.id AS inventorySizeId,
          i.stock_fisico AS stock,
          CAST(m.precio AS CHAR) AS price,
          m.estado_disponibilidad AS availability
        FROM inventario_tallas AS i
        INNER JOIN modelos AS m ON m.id = i.modelo_id
        WHERE i.id = ? AND m.activo = TRUE
        FOR UPDATE`,
        [line.inventorySizeId],
      );
      const inventory = rows[0];

      if (!inventory) {
        throw new OrderError("Una talla seleccionada ya no está disponible.", 409);
      }
      if (
        inventory.availability === "EN_STOCK" &&
        inventory.stock < line.quantity
      ) {
        throw new OrderError(
          "No hay suficiente existencia para una de las tallas. Actualiza el catálogo e inténtalo de nuevo.",
          409,
        );
      }

      inventoryRows.push(inventory);
    }

    const totalCents = inventoryRows.reduce(
      (total, inventory, index) =>
        total + priceToCents(inventory.price) * sortedLines[index].quantity,
      0,
    );
    if (!Number.isSafeInteger(totalCents) || totalCents <= 0) {
      throw new OrderError("El importe del pedido no es válido.", 400);
    }

    const paidCents =
      operation === "APARTADO" ? Math.round(totalCents / 2) : totalCents;
    const total = centsToDecimal(totalCents);
    const paid = centsToDecimal(paidCents);
    const concept = operation === "APARTADO" ? "ANTICIPO_50" : "PAGO_COMPLETO";

    const [orderResult] = await connection.execute<ResultSetHeader>(
      `INSERT INTO pedidos
        (cliente_usuario_id, tipo_operacion, estado_pedido, monto_total, monto_pagado)
      VALUES (?, ?, 'PENDIENTE', ?, ?)`,
      [customerId, operation, total, paid],
    );
    const orderId = Number(orderResult.insertId);

    if (!Number.isSafeInteger(orderId) || orderId <= 0) {
      throw new Error("MySQL devolvió un identificador de pedido inválido.");
    }

    for (let index = 0; index < sortedLines.length; index += 1) {
      const line = sortedLines[index];
      const inventory = inventoryRows[index];

      await connection.execute(
        `INSERT INTO detalle_pedido
          (pedido_id, inventario_talla_id, cantidad, precio_unitario)
        VALUES (?, ?, ?, ?)`,
        [orderId, line.inventorySizeId, line.quantity, inventory.price],
      );

      if (inventory.availability === "EN_STOCK") {
        const [updateResult] = await connection.execute<ResultSetHeader>(
          `UPDATE inventario_tallas
          SET stock_fisico = stock_fisico - ?
          WHERE id = ? AND stock_fisico >= ?`,
          [line.quantity, line.inventorySizeId, line.quantity],
        );
        if (updateResult.affectedRows !== 1) {
          throw new OrderError(
            "La existencia cambió mientras procesábamos el pedido. Actualiza el catálogo e inténtalo de nuevo.",
            409,
          );
        }

        await connection.execute(
          `INSERT INTO movimientos_inventario
            (inventario_talla_id, usuario_id, pedido_id, tipo_movimiento, cantidad_delta, nota)
          VALUES (?, ?, ?, 'VENTA', ?, 'Pedido web')`,
          [line.inventorySizeId, customerId, orderId, -line.quantity],
        );
      }
    }

    await connection.execute(
      `INSERT INTO pagos (pedido_id, metodo_pago, concepto, monto)
      VALUES (?, 'SIMULADO', ?, ?)`,
      [orderId, concept, paid],
    );

    const [createdRows] = await connection.execute<CreatedOrderRow[]>(
      `SELECT id, monto_total, monto_pagado, saldo_pendiente
      FROM pedidos WHERE id = ?`,
      [orderId],
    );
    const createdOrder = createdRows[0];
    if (!createdOrder) {
      throw new Error("No se pudo leer el pedido recién creado.");
    }

    await connection.commit();

    return {
      id: createdOrder.id,
      total: createdOrder.monto_total,
      paid: createdOrder.monto_pagado,
      balance: createdOrder.saldo_pendiente,
      operation,
    };
  } catch (error: unknown) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
