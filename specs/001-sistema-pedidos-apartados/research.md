# Research: Sistema de pedidos y apartados

## Decision 1: Arquitectura web separada

- **Decision**: Mantener frontend React/Vite en `client/` y backend Express/TypeScript en `server/`.
- **Rationale**: Coincide con la constitución y permite despliegues y responsabilidades independientes.
- **Alternatives considered**: Monolito full-stack; servidor React SSR. Se descartaron por ampliar el alcance del MVP.

## Decision 2: Persistencia relacional

- **Decision**: Usar MySQL con consultas preparadas mediante `mysql2/promise`.
- **Rationale**: Soporta enums, claves foráneas, columnas generadas y transacciones con bloqueo de filas.
- **Alternatives considered**: SQLite o un ORM. Se descartaron para respetar MySQL y evitar dependencia adicional.

## Decision 3: Checkout transaccional

- **Decision**: Implementar todo el descuento de stock y alta de pedido/pago dentro de `cobrar()`, una transacción por operación y `SELECT ... FOR UPDATE`.
- **Rationale**: Evita sobreventa y garantiza reversión completa ante fallos.
- **Alternatives considered**: Validar y descontar fuera de transacción o usar reservaciones de tiempo. Se descartaron por riesgo de inconsistencias.

## Decision 4: Importes exactos

- **Decision**: Convertir los precios persistidos a centavos enteros para calcular total y anticipo, y guardar los importes como `DECIMAL(10,2)`.
- **Rationale**: Evita pérdida de precisión con números de punto flotante.
- **Alternatives considered**: `number` con redondeo. Descartado por no garantizar exactitud.

## Decision 5: Autenticación por cookie de sesión

- **Decision**: Sesiones aleatorias de 8 horas almacenadas por hash en MySQL y enviadas en cookie `HttpOnly; SameSite=Strict`.
- **Rationale**: Cumple el MVP sin exponer JWT en JavaScript ni almacenar secretos del usuario.
- **Alternatives considered**: JWT en localStorage. Descartado por seguridad inferior y alcance innecesario.

## Decision 6: Pago simulador

- **Decision**: Conservar `cobrar()` como única entrada de pago; en el MVP registra método `SIMULADO` y no solicita datos de tarjeta.
- **Rationale**: Cumple la constitución y permite demostrar el flujo sin una pasarela real.
- **Alternatives considered**: Integrar una pasarela de sandbox. Descartado por estar fuera del MVP.
