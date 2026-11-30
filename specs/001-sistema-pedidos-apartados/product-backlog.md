# Product Backlog: Sistema de pedidos y apartados

**Producto**: El buen tenis  
**Versión**: MVP de un día  
**Base**: [Especificación funcional](./spec.md) y [constitución](../../.specify/memory/constitution.md)

## Orden de prioridad

| Orden | ID | Historia / entregable | Prioridad | Dependencias | Estado |
|---|---|---|---|---|---|
| 1 | PB-01 | Catálogo digital con búsqueda y filtros | P1 | Base de datos y inventario | Por desarrollar |
| 2 | PB-02 | Registro e inicio de sesión de clientes | P1 | Esquema de usuarios y sesiones | Por desarrollar |
| 3 | PB-03 | Carrito, compra total y apartado | P1 | PB-01 y PB-02 | Por desarrollar |
| 4 | PB-04 | Consulta de apartados propios | P2 | PB-02 y PB-03 | Por desarrollar |
| 5 | PB-05 | Administración de catálogo e inventario | P2 | PB-02 y esquema operativa | Por desarrollar |
| 6 | PB-06 | Preparación, ventas físicas y liquidaciones | P2 | PB-03 y PB-05 | Por desarrollar |
| 7 | PB-07 | Seguridad, trazabilidad y validación cruzada | P1/P2 | Todas las historias | Por desarrollar |
| 8 | PB-08 | Validación completa del MVP | P1/P2 | Todas las historias | Por desarrollar |

## Plan de entregas

| Entrega | Contenido | Resultado esperado |
|---|---|---|
| Entrega 1 - MVP demostrable | PB-01, PB-02, PB-03, PB-04 | Cliente consulta, inicia sesión, compra, aparta y consulta sus apartados |
| Entrega 2 - Operación interna | PB-05, PB-06, PB-07 | Administración, inventario, preparación y liquidaciones autorizadas |
| Entrega 3 - Calidad y cierre | PB-08 | Validación, seguridad, concurrencia y criterios medibles |

El enunciado formal se encuentra en [scope.md](./scope.md).

## PB-01 - Consultar el catálogo

**Como** cliente,  
**quiero** explorar y filtrar tenis por marca, modelo y talla,  
**para** encontrar opciones que pueda comprar o solicitar.

**Criterios de aceptación**

- Mostrar únicamente modelos activos con marca, nombre, descripción, precio, tallas y disponibilidad.
- Filtrar por marca, modelo y talla.
- Identificar claramente `EN_STOCK` como “En Stock”.
- Identificar claramente `SOBRE_PEDIDO` como “Sobre Pedido”.
- Mostrar existencia física por talla solo cuando aplica.
- Presentar estados accesibles de carga, error y ausencia de resultados.

**Requisitos relacionados**: FR-001, FR-002, FR-003, FR-022.

## PB-02 - Crear cuenta e iniciar sesión

**Como** cliente,  
**quiero** registrarme e iniciar sesión,  
**para** confirmar operaciones y consultar únicamente información vinculada a mi cuenta.

**Criterios de aceptación**

- Registrar cliente con datos válidos y correo único.
- Almacenar contraseñas mediante hash bcrypt.
- Crear una sesión segura al iniciar o registrar.
- Permitir cerrar sesión y invalidar el acceso protegido.
- Rechazar credenciales inválidas con mensajes seguros.

**Requisitos relacionados**: FR-005.

## PB-03 - Comprar o apartar productos

**Como** cliente autenticado,  
**quiero** revisar un carrito y elegir compra total o apartado,  
**para** confirmar una operación con importes claros.

**Criterios de aceptación**

- Revisar modelo, talla, cantidad, precio unitario y subtotal.
- Registrar la compra total con `PAGO_COMPLETO`.
- Registrar el apartado con anticipo del 50 %, redondeado al centavo más cercano.
- Mantener el saldo pendiente en la columna generada por MySQL.
- Revalidar precio y disponibilidad desde el servidor.
- Bloquear existencias con transacción y `FOR UPDATE`.
- Revertir pedido, pago e inventario ante cualquier fallo.
- Registrar artículos sobre pedido sin descontar stock físico.
- Identificar pagos como simulados y no solicitar datos reales de tarjeta.

**Requisitos relacionados**: FR-004, FR-006, FR-007, FR-008, FR-009, FR-010, FR-011, FR-012.

## PB-04 - Consultar mis apartados

**Como** cliente autenticado,  
**quiero** consultar mis apartados,  
**para** conocer sus artículos, estados, anticipos y saldos pendientes.

**Criterios de aceptación**

- Mostrar únicamente apartados asociados al cliente autenticado.
- Incluir artículo, talla, cantidad, estado, anticipo y saldo.
- Mostrar un estado vacío cuando no existan apartados.
- Solicitar inicio de sesión cuando no haya autenticación.
- Rechazar consultas ajenas sin revelar información protegida.

**Requisitos relacionados**: FR-013.

## PB-05 - Administrar catálogo e inventario

**Como** administrador,  
**quiero** mantener modelos, tallas, precios y existencias,  
**para** que el catálogo refleje la operación real de la tienda.

**Criterios de aceptación**

- Registrar y actualizar modelos, descripción, precio, imagen y disponibilidad.
- Gestionar existencias por combinación modelo-talla.
- Registrar entradas y ajustes con movimiento identificable y usuario responsable.
- Consultar pedidos, apartados, pagos y saldos.
- Rechazar cambios protegidos a usuarios sin rol administrador.

**Requisitos relacionados**: FR-014, FR-015, FR-016.

## PB-06 - Preparar pedidos y registrar operaciones físicas

**Como** personal de almacén o caja,  
**quiero** gestionar operaciones autorizadas,  
**para** coordinar preparación, entrega, inventario y liquidaciones.

**Criterios de aceptación**

- Permitir transiciones únicamente en `PENDIENTE -> EN_PREPARACION -> LISTO_PARA_ENTREGA -> COMPLETADO`.
- Permitir a almacén consultar pedidos y marcar preparación/listo.
- Permitir una venta física con descuento y movimiento asociado al empleado.
- Permitir liquidación física como `LIQUIDACION` con método `EFECTIVO`.
- Identificar al empleado receptor en `registrado_por_usuario_id`.
- Rechazar liquidaciones duplicadas, montos inválidos y saldos ya liquidados.
- Rechazar acciones protegidas a clientes y otros roles.

**Requisitos relacionados**: FR-017, FR-018, FR-019, FR-020.

## PB-07 - Seguridad, permisos y trazabilidad

**Como** responsable del sistema,  
**quiero** aplicar controles de seguridad y autorización,  
**para** proteger datos, operaciones e integridad financiera.

**Criterios de aceptación**

- Aplicar autorización por rol en el backend.
- Usar sesiones, Helmet, rate limit, validación y consultas parametrizadas.
- No exponer datos sensibles ni secretos.
- Mantener los enums de TypeScript sincronizados con MySQL.
- Impedir montos pagados superiores al total.
- Evitar operaciones duplicadas y sobreventa.

**Requisitos relacionados**: FR-020, FR-021 y reglas de la constitución.

## PB-08 - Validación completa del MVP

**Como** equipo académico,  
**quiero** demostrar los flujos principales del MVP,  
**para** comprobar que cumple los criterios medibles de aceptación.

**Criterios de aceptación**

- Completar una búsqueda de modelo en menos de un minuto en 90 % de las pruebas.
- Completar compra o apartado en menos de tres minutos en 90 % de las pruebas.
- Registrar 100 % de los apartados con anticipo correcto.
- Superar una prueba concurrente sin existencia negativa ni confirmación extra.
- Mostrar únicamente información propia en consultas de cliente.
- Registrar liquidaciones físicas sin duplicados y con empleado identificable.
- Asociar todos los cambios de inventario a un movimiento y usuario.
- Pasar `npm run typecheck` y `npm run build`.

**Requisitos relacionados**: SC-001 a SC-007.

## Fuera del backlog inmediato

- Cancelación de apartados y reembolsos.
- Integración con pasarela bancaria real.
- Almacenamiento de datos de tarjetas.
- Integración automática con caja externa.
- Promesas de plazo de entrega sobre pedido.
