# El buen tenis

Sistema de pedidos y apartados de la zapatería, con frontend React + TypeScript + Vite, API Express + TypeScript y MySQL.

## Requisitos

- Node.js 22 o superior.
- npm.
- MySQL 8.0.16 o superior (el esquema utiliza restricciones `CHECK`).

## Desarrollo local

1. Instala las dependencias desde la raíz: `npm ci`.
2. Crea y selecciona una base local. Por ejemplo, ejecuta `CREATE DATABASE el_buen_tenis CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;` y luego importa [server/database/schema.sql](./server/database/schema.sql) en esa base. El archivo de esquema crea las tablas, pero no selecciona ni crea bases de datos.
3. Si todavía no existe `server/.env`, copia `.env.example` ahí y configura la conexión local. En PowerShell: `Copy-Item .env.example server/.env`. No sobrescribas un `.env` existente ni lo subas al repositorio.
4. En una terminal, ejecuta `npm run dev:server`; en otra, `npm run dev:client`.
5. Abre `http://localhost:5173`. El proxy de Vite hacia `localhost:3000` solo se utiliza en desarrollo.

Para compilar frontend y backend desde la raíz: `npm run build`. Para comprobar tipos y pruebas: `npm run typecheck` y `npm test`.

El cliente puede consultar el catálogo, crear cuenta, iniciar sesión, registrar compras o apartados simulados y consultar sus propios apartados. Desde **Entrar como dueño**, el propietario puede agregar y editar modelos, publicar u ocultar productos, ajustar existencias por talla y consultar pedidos, pagos y saldos. Los cambios de inventario se registran con el dueño responsable. No se procesan tarjetas ni cargos reales.

### Crear la cuenta del dueño

Después de compilar el proyecto y de configurar el acceso a MySQL, ejecuta `npm run create:owner --workspace server`. El comando solicita nombre y correo, y oculta la contraseña durante la captura. El registro público nunca puede crear cuentas de dueño. La creación es manual y no forma parte del arranque del servidor.

## Despliegue en Railway

La arquitectura recomendada usa un servicio **MySQL** y un servicio **web**. El servicio web construye el frontend y el backend, sirve `client/dist` desde Express y atiende la API bajo el mismo dominio en `/api/...`. No se requiere CORS ni un servicio web independiente para Vite.

### 1. Preparar MySQL

1. Crea un servicio MySQL en el proyecto de Railway.
2. Conecta un cliente MySQL a esa instancia con las credenciales privadas del servicio.
3. Selecciona la base de datos que utilizará la aplicación e importa [server/database/schema.sql](./server/database/schema.sql) una sola vez. El esquema no crea ni selecciona una base, no elimina tablas y no se ejecuta automáticamente al desplegar.
4. Conserva el nombre y las credenciales de conexión para mapearlos a las variables del servicio web.

### 2. Configurar el servicio web

1. Añade el repositorio de GitHub como servicio web y mantén la raíz del proyecto como directorio de trabajo para que npm detecte los workspaces.
2. Usa estos comandos:

   **Build Command**

   ```sh
   npm ci --include=dev && npm run build
   ```

   **Start Command**

   ```sh
   npm run start --workspace server
   ```

3. Configura estas variables en el servicio web. En Railway, asigna cada `DB_*` usando la referencia correspondiente a las credenciales de conexión del servicio MySQL; no copies credenciales al código ni al repositorio.

   | Variable | Valor |
   |---|---|
   | `NODE_ENV` | `production` |
   | `DB_HOST` | Host privado de MySQL proporcionado por Railway |
   | `DB_PORT` | Puerto de MySQL proporcionado por Railway |
   | `DB_USER` | Usuario de MySQL proporcionado por Railway |
   | `DB_PASSWORD` | Contraseña de MySQL proporcionada por Railway |
   | `DB_NAME` | Nombre de la base elegida en Railway |
   | `PORT` | Railway la proporciona al servicio web; no fijes un puerto público manualmente |

`--include=dev` conserva TypeScript y Vite durante la compilación, aunque `NODE_ENV=production` esté definido en Railway.

El backend solo lee la conexión desde `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` y `DB_NAME`. No hay variables `VITE_*` ni URLs de API de producción: el navegador usa las rutas relativas `/api/...` del mismo dominio. El proxy de `client/vite.config.ts` es únicamente para el servidor de desarrollo.

Express confía en un salto de proxy cuando `NODE_ENV=production`, como en el proxy HTTPS de Railway. Las cookies de sesión conservan `HttpOnly`, `SameSite=Strict` y `Secure` en producción. Las sesiones y sus hashes viven en MySQL y no se imprimen en las respuestas del servidor.

### 3. Crear el propietario en producción

Después de importar el esquema y de que el servicio web haya compilado, ejecuta el comando manualmente en una terminal del servicio que tenga conectividad con MySQL:

```sh
npm run create:owner --workspace server
```

En una terminal interactiva, introduce el nombre, correo y contraseña oculta cuando se soliciten. Nunca agregues `OWNER_PASSWORD` ni otras credenciales a Git. Si la ejecución debe ser no interactiva, el script acepta `OWNER_NAME`, `OWNER_EMAIL` y `OWNER_PASSWORD` solo para esa ejecución; suministra esas variables mediante un mecanismo temporal de secretos, no como variables persistentes del servicio, y retíralas inmediatamente después. La contraseña no se imprime y se almacena como hash bcrypt.

### 4. Verificar el despliegue

- Abre `https://<dominio-del-servicio>/` y confirma que carga la tienda.
- Abre `https://<dominio-del-servicio>/catalogo` o actualiza una ruta interna y confirma que carga la aplicación React.
- Consulta `https://<dominio-del-servicio>/api/health`; debe responder `{"status":"ok"}`.
- Consulta una ruta inexistente, por ejemplo `/api/no-existe`; debe responder HTTP 404 con JSON, no con `index.html`.
- Prueba el catálogo y los flujos de cliente, y entra con la cuenta del propietario para verificar la administración.
- Revisa los logs del servicio si la conexión MySQL falla. El arranque valida la conexión antes de aceptar solicitudes.

## Fotos del catálogo

1. Copia cada foto a `client/public/productos/`, por ejemplo `client/public/productos/tenis-calle.jpg`.
2. Si la base se creó antes de agregar la columna de imagen, ejecuta una vez [server/database/add_model_image.sql](./server/database/add_model_image.sql).
3. Asigna la ruta pública al modelo (cambia `1` por el ID correcto):

   ```sql
   UPDATE modelos
   SET imagen_url = '/productos/tenis-calle.jpg'
   WHERE id = 1;
   ```

Guarda solo la ruta, no los bytes de la imagen ni una ruta de Windows. Los nombres distinguen mayúsculas y minúsculas en algunos servidores. Si no hay foto asignada o no se encuentra el archivo, se mostrará el logo como respaldo.

## Verificación

Desde la raíz, ejecuta:

```sh
npm ci
npm run typecheck
npm run build
npm test
```
