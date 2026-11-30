# Decisiones de interfaz

- La interfaz pública usa como verde oliva principal `#556119`, muestreado del logotipo, con variaciones oscuras y claras de la misma paleta para botones y fondos.
- El encabezado utiliza el logotipo proporcionado (`client/public/logo.jpg`) como marca de inicio, con texto alternativo accesible.
- Las tarjetas del catálogo muestran la imagen del modelo indicada por su ruta pública local; si falta o no carga, usan el logotipo como respaldo.
- La vista contiene navegación al catálogo y a la información de apartados, controles funcionales de búsqueda por marca/modelo y filtros de marca y talla, y un carrito lateral que abre y cierra.
- El catálogo consume los modelos activos y el inventario guardados en MySQL. Muestra estados de carga, error y vacío, y permite agregar tallas disponibles o solicitar modelos sobre pedido.
- El carrito presenta el subtotal, permite modificar cantidades, y ofrece acceso/registro de cliente antes de crear una compra total o apartado. El resultado informa claramente que el pago es simulado y no se procesan cargos bancarios.
- La sección "Mis apartados", enlazada desde la navegación superior, muestra al cliente autenticado los modelos, tallas, cantidades, estado y saldo de sus apartados; sin sesión ofrece acceso al inicio de sesión y nunca consulta apartados de otras cuentas.
- La disponibilidad del servidor se comunica con texto además del color. La página es adaptable a móvil, usa HTML semántico, etiquetas accesibles y controles con foco visible; el diálogo del carrito se cierra con Escape y mantiene el foco por teclado.
- El acceso de dueño aparece separado del carrito y del registro público de clientes. El formulario informa que las cuentas de dueño se aprovisionan localmente y no se pueden crear desde la tienda.
- El panel privado permite administrar modelos, precios, disponibilidad, visibilidad y existencias por talla; incluye estados de carga, error y confirmación, y ofrece una vista de seguimiento de pedidos.
- Los ajustes de stock se expresan como cantidad actual por talla para evitar confusión entre entradas y decrementos. Cada cambio confirmado muestra su resultado y el servidor registra el movimiento asociado al dueño.
- El panel de dueño reutiliza la paleta oliva y las tarjetas de la tienda, con controles de formulario etiquetados, foco visible, diseño adaptable y estados que no dependen únicamente del color.
- Durante una sesión de dueño se ocultan el enlace y la sección de apartados de clientes. Si el dueño abre el carrito, no se presenta el formulario de acceso de cliente; se indica que debe cerrar la sesión administrativa para comprar como cliente.
