# Quickstart: Validación del MVP

## Prerrequisitos

- Node.js 22 o superior.
- MySQL 8.0.16 o superior.
- Base de datos local seleccionada antes de importar [server/database/schema.sql](../../server/database/schema.sql).
- `.env.example` copiado a `server/.env` con credenciales locales válidas y sin secretos en el repositorio.

## Ejecutar

1. Desde la raíz: `npm ci`.
2. Crea y selecciona una base local (por ejemplo, `el_buen_tenis`), importa ahí el esquema y configura la conexión en `server/.env`.
3. En una terminal: `npm run dev:server`.
4. En otra terminal: `npm run dev:client`.
5. Abre `http://localhost:5173`.
6. Para crear manualmente un dueño, compila con `npm run build` y ejecuta `npm run create:owner --workspace server`. El comando solicita la contraseña sin mostrarla y rechaza correos duplicados.

## Validación mínima

1. Crear o iniciar sesión como cliente.
2. Buscar por marca, modelo o talla y confirmar que catálogo, estado y existencias coinciden con MySQL.
3. Agregar una talla en stock al carrito y completar una compra total simulada.
4. Crear un apartado distinto y verificar anticipo del 50 % y saldo generado por MySQL.
5. Abrir “Mis apartados” y confirmar que solo se muestran las operaciones del cliente autenticado.
6. Cerrar la sesión del cliente, elegir “Entrar como dueño” e iniciar sesión con la cuenta administrativa.
7. Crear o editar un modelo, agregar una talla y ajustar su existencia; confirmar que los cambios aparecen en el catálogo y el historial de movimientos de inventario.
8. Consultar pedidos e intentar avanzar sus estados; confirmar que las transiciones inválidas y la finalización con saldo pendiente se rechazan.
9. Intentar consultar o modificar rutas administrativas sin sesión y con sesión de cliente; ambas deben rechazarse.
10. Ejecutar dos confirmaciones simultáneas por el último stock y comprobar que no termina en negativo ni confirma unidades superiores.
11. Ejecutar `npm run typecheck`, `npm run build` y `npm test`.

## Contratos

Los endpoints implementados se resumen en [contracts/openapi.yaml](./contracts/openapi.yaml). Las entidades y reglas se describen en [data-model.md](./data-model.md).
