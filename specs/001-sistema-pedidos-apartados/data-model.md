# Data Model: Sistema de pedidos y apartados

Referencia normativa: [server/database/schema.sql](../../server/database/schema.sql).

## usuarios

- `id`: BIGINT UNSIGNED, llave primaria.
- `nombre`: VARCHAR(120), requerido.
- `correo`: VARCHAR(254), requerido y único.
- `password_hash`: VARCHAR(255), requerido.
- `rol`: ENUM `ADMINISTRADOR`, `CLIENTE`, `PERSONAL_ALMACEN`, `PERSONAL_CAJA`.
- `activo`: BOOLEAN.

## sesiones

- `token_hash`: CHAR(64), llave primaria.
- `usuario_id`: llave foránea hacia `usuarios`.
- `expira_en`: UNIX timestamp entero.
- `creado_en`: timestamp.

## modelos

- `marca`, `nombre`, `descripcion`, `imagen_url`.
- `precio`: DECIMAL(10,2), no negativo.
- `estado_disponibilidad`: `EN_STOCK` o `SOBRE_PEDIDO`.
- `activo`: controla si aparece en el catálogo.

## tallas

- `etiqueta`: única, por ejemplo `"25"`, `"26"`, `"27"`.

## inventario_tallas

- Relación única entre `modelo_id` y `talla_id`.
- `stock_fisico`: entero sin signo.
- Validación: una operación no puede reducirlo por debajo de cero.

## pedidos

- `cliente_usuario_id`: cliente propietario.
- `tipo_operacion`: `COMPRA_TOTAL` o `APARTADO`.
- `estado_pedido`: `PENDIENTE`, `EN_PREPARACION`, `LISTO_PARA_ENTREGA`, `COMPLETADO`.
- `monto_total`, `monto_pagado`: DECIMAL(10,2).
- `saldo_pendiente`: columna generada como `monto_total - monto_pagado`; el backend no la calcula ni la incluye en INSERT/UPDATE.

## detalle_pedido

- Relaciona pedido e inventario por talla.
- `cantidad`: entero mayor que cero.
- `precio_unitario`: precio confirmado al momento del checkout.

## pagos

- Relación con pedido.
- `metodo_pago`: `SIMULADO` o `EFECTIVO`.
- `concepto`: `ANTICIPO_50`, `LIQUIDACION` o `PAGO_COMPLETO`.
- `registrado_por_usuario_id`: obligatorio para pagos físicos, nulo para pagos simulados.

## movimientos_inventario

- `tipo_movimiento`: `ENTRADA`, `AJUSTE` o `VENTA`.
- `cantidad_delta`: distinta de cero.
- `usuario_id`: responsable.
- `pedido_id`: obligatorio para ventas.

## Relaciones

- Usuario 1:N sesiones y pedidos.
- Modelo 1:N inventario_tallas.
- Talla 1:N inventario_tallas.
- Pedido 1:N detalles y pagos.
- Inventario por talla 1:N detalles y movimientos.
