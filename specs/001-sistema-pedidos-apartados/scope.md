# Enunciado del alcance: Sistema de pedidos y apartados

## Objetivo

Entregar el MVP del sistema digital de “El buen tenis” que permite consultar el catálogo, autenticarse como cliente, comprar o apartar tenis y realizar las operaciones operativas mínimas de administración e inventario.

## Dentro del MVP

### Experiencia del cliente

- Consulta de modelos activos.
- Búsqueda y filtros por marca, modelo y talla.
- Visualización de precio, descripción, talla, estado En Stock y estado Sobre Pedido.
- Registro e inicio de sesión de clientes.
- Carrito con revisión de artículos, tallas, cantidades y subtotal.
- Compra total con pago completo simulado.
- Apartado con anticipo del 50 % redondeado al centavo.
- Consulta exclusiva de los apartados propios.
- Estados de carga, error y ausencia de resultados.

### Operación de tienda

- Administración de modelos, precios, descripción e imagen.
- Gestión de tallas y existencia por modelo-talla.
- Consulta de pedidos, apartados, pagos y saldos.
- Preparación y avance de pedidos por estados válidos.
- Registro de ventas físicas y movimientos de inventario.
- Registro de liquidaciones físicas con identificación del empleado.

### Seguridad e integridad

- Autenticación por sesión segura.
- Autorización por rol en el backend.
- Contraseñas cifradas mediante bcrypt.
- Consultas parametrizadas.
- Helmet y express-rate-limit.
- Transacciones SQL con bloqueo `SELECT ... FOR UPDATE`.
- Cálculo exacto de importes en centavos.
- Reversión completa ante errores.
- No almacenamiento de datos reales de tarjetas.

## Fuera del MVP

- Pasarela de pagos real.
- Datos y cobros de tarjetas reales.
- Cancelaciones automáticas de apartados.
- Reembolsos y reglas comerciales de devolución.
- Integración automática con caja externa.
- Sincronización en tiempo real con sistemas ajenos.
- Promesas de plazos de entrega para modelos sobre pedido.
- Funcionalidades comerciales no aprobadas por la constitución.

## Entregas planificadas

### Entrega 1 - MVP demostrable

Incluye catálogo, filtros, cuenta de cliente, checkout simulado, compra total, apartado y consulta propia de apartados.

### Entrega 2 - Operación interna

Incluye administración de catálogo e inventario, movimientos trazables, preparación de pedidos y liquidaciones físicas con autorización por rol.

### Entrega 3 - Siguiente ciclo, sujeto a aprobación

Incluye únicamente cambios aprobados posteriormente, como cancelaciones/reembolsos o pasarela real. Cada cambio debe actualizar la constitución, especificación, modelo de datos y pruebas.

## Supuestos y riesgos

- El inventario depende del registro oportuno de ventas físicas.
- Los apartados no tienen política automática de cancelación ni reembolso hasta aprobación.
- Las ventas sobre pedido no reservan existencia física ni prometen plazos.
- Los estados se limitan a `PENDIENTE`, `EN_PREPARACION`, `LISTO_PARA_ENTREGA` y `COMPLETADO`.
- Las modificaciones de alcance requieren aprobación y control de cambios.

## Criterios de cierre del MVP

- Un cliente consulta una talla y solicita un modelo sin existencia.
- Un cliente completa un apartado con anticipo del 50 %.
- El saldo es generado por MySQL y no calculado por el backend.
- Dos operaciones concurrentes no generan sobreventa.
- Las consultas protegidas respetan sesión y rol.
- Las funciones administrativas incluidas están verificadas.
- Frontend y backend pasan typecheck y build.
