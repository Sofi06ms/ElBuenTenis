# Arquitectura

## Componentes

- `client/`: React, TypeScript y Vite. Presenta catálogo, autenticación, carrito y apartados.
- `server/`: Express y TypeScript. Expone API, autentica sesiones, aplica autorización y ejecuta reglas de negocio.
- MySQL: modelo relacional, integridad y saldo pendiente generado.

## Flujo de checkout

1. El frontend envía líneas con `inventorySizeId` y cantidad.
2. `cobrar()` obtiene la conexión, inicia transacción y ordena las líneas.
3. Cada inventario se bloquea con `SELECT ... FOR UPDATE`.
4. Se releen precio y disponibilidad desde MySQL.
5. Se calcula el total exacto en centavos.
6. Se inserta pedido, detalles, pago y movimientos dentro de la misma transacción.
7. Ante cualquier fallo se ejecuta rollback.

## Seguridad

- Cookies de sesión `HttpOnly` y `SameSite=Strict`.
- Contraseñas con bcrypt.
- Helmet y límite de solicitudes.
- Consultas con parámetros.
- Validación de entrada y autorización por rol en el servidor.

## Documentación relacionada

- [Especificación](../specs/001-sistema-pedidos-apartados/spec.md)
- [Modelo de datos](../specs/001-sistema-pedidos-apartados/data-model.md)
- [Esquema MySQL](../server/database/schema.sql)
