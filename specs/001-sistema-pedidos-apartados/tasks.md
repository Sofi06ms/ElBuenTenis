# Tasks: Sistema de pedidos y apartados

**Input**: Design documents from `/specs/001-sistema-pedidos-apartados/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/openapi.yaml](./contracts/openapi.yaml)

## Phase 1: Setup (Shared Infrastructure)

- [ ] T001 Verificar configuración de Node.js 22, npm y MySQL 8.0.16+ en la raíz.
- [ ] T002 [P] Revisar dependencias y scripts existentes de [package.json](../../package.json), [client/package.json](../../client/package.json) y [server/package.json](../../server/package.json).
- [ ] T003 [P] Confirmar que [.env.example](../../.env.example) contiene configuración sin secretos reales.

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure required before all user stories.

- [ ] T004 Cargar el esquema completo desde [server/database/schema.sql](../../server/database/schema.sql) en una base de pruebas.
- [ ] T005 [P] Mantener los enums SQL y los tipos TS sincronizados en [server/src/types/database.ts](../../server/src/types/database.ts).
- [ ] T006 [P] Mantener parámetros SQL y manejo centralizado de errores en [server/src/app.ts](../../server/src/app.ts).
- [ ] T007 [P] Mantener Helmet, rate limit y sesiones HttpOnly/SameSite-Strict en [server/src/app.ts](../../server/src/app.ts) y [server/src/services/auth.ts](../../server/src/services/auth.ts).
- [ ] T008 Ejecutar `npm run typecheck` y `npm run build` como base verificable.

**Checkpoint**: Database, authentication, middleware and build baseline are ready.

## Phase 3: User Story 1 - Consultar el catálogo (Priority: P1) MVP

**Goal**: Cliente puede consultar modelos activos y filtrar por marca, modelo y talla.

**Independent Test**: Con datos de prueba, buscar por marca/modelo/talla y verificar estado, precio y existencia.

- [ ] T009 [P] [US1] Completar consulta de catálogo activo, talla e inventario en [server/src/app.ts](../../server/src/app.ts).
- [ ] T010 [P] [US1] Mantener estados `EN_STOCK` y `SOBRE_PEDIDO` visibles en [client/src/App.tsx](../../client/src/App.tsx).
- [ ] T011 [P] [US1] Implementar búsqueda por marca/modelo y filtro de talla en [client/src/App.tsx](../../client/src/App.tsx).
- [ ] T012 [US1] Mantener estados de carga, error y ausencia de resultados en [client/src/App.tsx](../../client/src/App.tsx) y [client/src/styles.css](../../client/src/styles.css).
- [ ] T013 [US1] Documentar decisiones visuales del catálogo en [DESIGN.md](../../DESIGN.md).

**Checkpoint**: User Story 1 can be validated independently.

## Phase 4: User Story 2 - Cuenta e inicio de sesión (Priority: P1)

**Goal**: Cliente puede registrarse, iniciar sesión y cerrar sesión.

**Independent Test**: Registrar cliente nuevo, iniciar/cerrar sesión y confirmar que el endpoint protegido rechaza una sesión cerrada.

- [ ] T014 [P] [US2] Validar nombre, correo y contraseña requeridos en [server/src/app.ts](../../server/src/app.ts).
- [ ] T015 [P] [US2] Mantener contraseña con bcrypt en [server/src/app.ts](../../server/src/app.ts).
- [ ] T016 [US2] Mantener creación, lectura y eliminación de sesiones en [server/src/services/auth.ts](../../server/src/services/auth.ts).
- [ ] T017 [US2] Mantener formularios de registro/login y estado de usuario en [client/src/App.tsx](../../client/src/App.tsx).
- [ ] T018 [US2] Mostrar errores de autenticación sin revelar información sensible.

**Checkpoint**: User Story 2 can be validated independently.

## Phase 5: User Story 3 - Comprar o apartar (Priority: P1)

**Goal**: Cliente puede crear compra total o apartado con importes y stock validados por servidor.

**Independent Test**: Confirmar compra y apartado en operaciones separadas; verificar pago completo o anticipo del 50 % y rollback ante stock insuficiente.

- [ ] T019 [P] [US3] Mantener validación de carrito y entrada en [server/src/app.ts](../../server/src/app.ts).
- [ ] T020 [US3] Mantener transacción, `SELECT ... FOR UPDATE`, descuento de inventario y rollback en [server/src/services/cobrar.ts](../../server/src/services/cobrar.ts).
- [ ] T021 [US3] Mantener cálculo exacto en centavos y anticipo redondeado al centavo más cercano en [server/src/services/cobrar.ts](../../server/src/services/cobrar.ts).
- [ ] T022 [US3] Mantener pedido, detalle, pago simulado y movimiento de venta dentro de `cobrar()` en [server/src/services/cobrar.ts](../../server/src/services/cobrar.ts).
- [ ] T023 [US3] Mantener el carrito y selección de compra/apartado en [client/src/App.tsx](../../client/src/App.tsx).
- [ ] T024 [US3] Mostrar claramente que el pago es simulado y no solicitar datos de tarjeta en [client/src/App.tsx](../../client/src/App.tsx).

**Checkpoint**: User Story 3 can be validated independently.

## Phase 6: User Story 4 - Consultar mis apartados (Priority: P2)

**Goal**: Cliente autenticado consulta solo sus apartados y saldos.

**Independent Test**: Crear apartados para dos clientes y verificar aislamiento por cuenta.

- [ ] T025 [P] [US4] Mantener la consulta del cliente y filtrado por `cliente_usuario_id` en [server/src/app.ts](../../server/src/app.ts).
- [ ] T026 [US4] Rechazar sesión ausente y operaciones ajenas sin revelar datos en [server/src/app.ts](../../server/src/app.ts).
- [ ] T027 [US4] Mantener vista de apartados, estado, anticipo y saldo en [client/src/App.tsx](../../client/src/App.tsx).

**Checkpoint**: User Story 4 can be validated independently.

## Phase 7: User Story 5 - Administrar catálogo e inventario (Priority: P2)

**Goal**: Administrador mantiene modelos, tallas, precios y existencias.

**Independent Test**: Actualizar modelo y stock como administrador y rechazar el cambio como cliente.

- [ ] T028 [P] [US5] Definir rutas protegidas de administración con autorización por rol en [server/src/app.ts](../../server/src/app.ts).
- [ ] T029 [P] [US5] Implementar reglas de actualización de modelo, talla e inventario contra [server/database/schema.sql](../../server/database/schema.sql).
- [ ] T030 [US5] Registrar movimientos con tipo, cantidad y usuario responsable en [server/database/schema.sql](../../server/database/schema.sql).
- [ ] T031 [US5] Mantener interfaz administrativa solo dentro del alcance aprobado en [client/src/App.tsx](../../client/src/App.tsx).

**Checkpoint**: User Story 5 can be validated independently.

## Phase 8: User Story 6 - Preparar y registrar operaciones de tienda (Priority: P2)

**Goal**: Personal autorizado prepara pedidos, registra ventas físicas y liquida apartados.

**Independent Test**: Cambiar estados permitidos, registrar venta física y liquidación, verificando empleado, pago y saldo.

- [ ] T032 [P] [US6] Restringir consultas y cambios operativos por rol en [server/src/app.ts](../../server/src/app.ts).
- [ ] T033 [US6] Validar transiciones `PENDIENTE -> EN_PREPARACION -> LISTO_PARA_ENTREGA -> COMPLETADO`.
- [ ] T034 [US6] Registrar ventas físicas con movimiento negativo y `pedido_id` cuando corresponda.
- [ ] T035 [US6] Registrar liquidación física como `LIQUIDACION`, método `EFECTIVO` y empleado receptor.
- [ ] T036 [US6] Impedir liquidaciones duplicadas, excesivas o para un saldo ya liquidado.

**Checkpoint**: User Story 6 can be validated independently.

## Phase 9: Polish & Cross-Cutting Concerns

- [ ] T037 [P] Revisar accesibilidad de etiquetas, teclado y foco en [client/src/App.tsx](../../client/src/App.tsx) y [client/src/styles.css](../../client/src/styles.css).
- [ ] T038 [P] Verificar que ningún `.env`, contraseña o credencial real se encuentre en el repositorio.
- [ ] T039 Actualizar [README.md](../../README.md) con instalación, ejecución y enlaces SDD.
- [ ] T040 Ejecutar `npm run typecheck` y `npm run build`.
- [ ] T041 Ejecutar el recorrido completo de [quickstart.md](./quickstart.md).

## Dependencies & Execution Order

- Phase 1 precede a Phase 2.
- Phase 2 bloquea todas las historias.
- US1-US6 pueden comenzar después de Phase 2.
- US3 depende conceptualmente de US1 y US2.
- US4 depende de US2 y US3.
- US5 y US6 dependen de foundation y autorización.
- Phase 9 depende de las historias seleccionadas.

## Parallel Opportunities

- T002/T003, T005/T006/T007 y tareas marcadas [P] pueden ejecutarse en paralelo.
- Las historias P1 pueden dividirse entre frontend, backend y datos.
- US5 y US6 pueden desarrollarse en paralelo una vez existan contratos y autorización.

## Implementation Strategy

1. Completar setup y foundation.
2. Entregar US1 como consulta MVP.
3. Entregar US2 para identidad.
4. Entregar US3 como flujo principal de compra/apartado.
5. Incorporar US4-US6 según prioridad.
6. Ejecutar quickstart y build antes de declarar terminado.
