# El buen tenis

Sistema de pedidos y apartados de la zapatería, con frontend React + TypeScript + Vite, backend Express + TypeScript y MySQL.

## Requisitos

- Node.js 22 o superior
- npm
- MySQL 8.0.16 o superior para las funciones que requieran persistencia (el esquema utiliza restricciones `CHECK`)

## Inicio

1. Instala las dependencias desde la raíz: `npm install`.
2. Inicia MySQL y ejecuta [server/database/schema.sql](./server/database/schema.sql) en MySQL Workbench u otra herramienta compatible. Si ya tienes una base creada, aplica únicamente las migraciones que aún no hayas ejecutado.
3. Si todavía no tienes `server/.env`, copia `.env.example` a `server/.env` y completa la conexión de un usuario MySQL local. No uses credenciales de producción ni las subas al repositorio.
4. Crea la cuenta privada del dueño desde una terminal interactiva: `npm run create:owner --workspace server`. La contraseña se solicita sin mostrarla en pantalla y se guarda como hash bcrypt; el formulario público nunca permite crear cuentas de dueño.
5. En dos terminales, ejecuta `npm run dev:server` y `npm run dev:client`.
6. Abre la dirección que muestra Vite (por defecto `http://localhost:5173`).

El esquema contiene usuarios y roles, sesiones, modelos, tallas, inventario por talla, pedidos, detalle, pagos y movimientos de inventario. El cliente puede consultar el catálogo, crear cuenta, iniciar sesión, registrar compras o apartados simulados y consultar sus propios apartados. Desde **Entrar como dueño**, el propietario puede agregar y editar modelos, publicar u ocultar productos, ajustar existencias por talla, consultar pedidos y avanzar sus estados permitidos. Los cambios de stock quedan asociados al dueño y registrados como movimientos. No se procesan tarjetas ni cargos reales.

Al iniciar sesión, el enlace **Apartados** muestra los modelos y tallas de las solicitudes de apartado de esa cuenta, además del estado, anticipo y saldo pendiente.

## Acceso de dueño

- Usa **Entrar como dueño** con el correo y la contraseña de la cuenta creada con `npm run create:owner --workspace server`.
- El inicio de sesión de dueño está separado del inicio de sesión y registro de clientes. Las rutas administrativas comprueban el rol `ADMINISTRADOR` en el servidor.
- Para crear otra cuenta de dueño, vuelve a ejecutar el comando con un correo nuevo. No compartas la contraseña ni la guardes en el repositorio.
- El dueño puede avanzar pedidos por las transiciones permitidas. Un pedido con saldo pendiente no se puede marcar como completado.

## Fotos del catálogo

1. Copia cada foto a `client/public/productos/`, por ejemplo `client/public/productos/tenis-calle.jpg`.
2. Si la base se creó antes de agregar la columna de imagen, ejecuta una vez `server/database/add_model_image.sql` en MySQL.
3. Asigna la ruta pública al modelo (cambia `1` por el ID correcto):

   ```sql
   UPDATE modelos
   SET imagen_url = '/productos/tenis-calle.jpg'
   WHERE id = 1;
   ```

Guarda solo la ruta, no los bytes de la imagen ni una ruta de Windows. Los nombres distinguen mayúsculas y minúsculas en algunos servidores. Si no hay foto asignada o no se encuentra el archivo, se mostrará el logo como respaldo.

Los enums de TypeScript en `server/src/types/database.ts` reflejan los valores SQL. El checkout vuelve a consultar los precios en el servidor, registra el pedido y el pago simulado dentro de una transacción, y bloquea las filas de inventario con `SELECT ... FOR UPDATE` antes de descontar existencias. Los ajustes del dueño también se ejecutan en transacciones y guardan su movimiento de inventario.

## Verificación

Desde la raíz, ejecuta `npm run typecheck`, `npm run build` y `npm test`.
