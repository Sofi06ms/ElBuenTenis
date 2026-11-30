# Especificación de funcionalidad: Sistema de pedidos y apartados

**Rama de funcionalidad**: `No aplica`

**Fecha de creación**: 2026-10-22

**Estado**: Borrador

**Entrada**: Descripción del usuario: "Crear las especificaciones del proyecto en formato de historias de usuario."

## Historias de usuario y pruebas

### Historia de usuario 1 - Consultar el catálogo (Prioridad: P1)

Como cliente, quiero explorar y filtrar el catálogo por marca, modelo y talla para encontrar tenis que pueda comprar o solicitar.

**Por qué es prioridad**: El catálogo es el punto de entrada para conocer los productos y comenzar una operación.

**Prueba independiente**: Con modelos de distintas marcas, tallas y disponibilidades registrados, comprobar que un cliente puede encontrar un modelo con búsqueda y filtros y conocer su precio y disponibilidad.

**Escenarios de aceptación**:

1. **Dado que** hay modelos activos con distintas marcas, modelos y tallas, **cuando** el cliente abre el catálogo, **entonces** ve los modelos, sus precios, tallas y disponibilidad.
2. **Dado que** hay modelos que coinciden con una marca, nombre o talla, **cuando** el cliente aplica esos filtros o busca un modelo, **entonces** el catálogo muestra solo los resultados coincidentes.
3. **Dado que** un modelo tiene existencia física para una talla, **cuando** el cliente consulta esa talla, **entonces** ve la cantidad disponible y el estado “En Stock”.
4. **Dado que** un modelo está clasificado “Sobre Pedido”, **cuando** el cliente consulta el modelo, **entonces** puede identificar que debe solicitarlo y no se presenta como existencia física disponible.
5. **Dado que** la búsqueda o los filtros no coinciden con ningún modelo, **cuando** se muestran los resultados, **entonces** el cliente recibe un estado vacío claro y puede ajustar la búsqueda.

### Historia de usuario 2 - Crear una cuenta e iniciar sesión (Prioridad: P1)

Como cliente, quiero registrarme e iniciar sesión para confirmar operaciones y consultar únicamente la información vinculada a mi cuenta.

**Por qué es prioridad**: El sistema necesita identificar al cliente para vincularle sus pedidos y proteger sus datos.

**Prueba independiente**: Registrar una cuenta de cliente, cerrar sesión, volver a iniciar sesión y comprobar que la cuenta puede acceder a sus propios pedidos.

**Escenarios de aceptación**:

1. **Dado que** una persona proporciona datos válidos y un correo no registrado, **cuando** crea su cuenta, **entonces** puede iniciar una sesión como cliente.
2. **Dado que** un cliente proporciona credenciales correctas, **cuando** inicia sesión, **entonces** accede a las funciones permitidas para su cuenta.
3. **Dado que** los datos de registro o inicio de sesión son inválidos, **cuando** se intenta completar la acción, **entonces** el sistema informa el problema sin revelar datos sensibles.
4. **Dado que** un cliente tiene una sesión activa, **cuando** cierra sesión, **entonces** deja de poder consultar sus datos protegidos hasta iniciar sesión de nuevo.

### Historia de usuario 3 - Comprar o apartar productos (Prioridad: P1)

Como cliente con sesión iniciada, quiero preparar un carrito y elegir una compra total o un apartado para confirmar la operación con importes y condiciones claros.

**Por qué es prioridad**: Es el flujo principal que convierte la consulta del catálogo en una compra o apartado.

**Prueba independiente**: Agregar productos de prueba al carrito, confirmar una compra total y un apartado en operaciones separadas y verificar el comprobante, el pago registrado y el saldo pendiente.

**Escenarios de aceptación**:

1. **Dado que** el cliente seleccionó tallas y cantidades, **cuando** abre el carrito, **entonces** puede revisar modelos, tallas, cantidades, precios y subtotal antes de confirmar.
2. **Dado que** el carrito contiene artículos válidos y el cliente elige compra total, **cuando** confirma, **entonces** se registra un pedido con el importe total pagado y un comprobante que informa la operación.
3. **Dado que** el carrito contiene artículos válidos y el cliente elige apartado, **cuando** confirma, **entonces** se registra un anticipo equivalente al 50 % del importe aplicable y se muestra el saldo pendiente.
4. **Dado que** el precio o la disponibilidad cambió desde que el cliente agregó un artículo, **cuando** confirma la operación, **entonces** el sistema vuelve a validar los datos y solicita que revise el carrito si ya no puede completarse.
5. **Dado que** dos clientes intentan comprar simultáneamente las últimas unidades de una talla, **cuando** ambas operaciones se confirman, **entonces** como máximo una consume esas unidades y ninguna deja el inventario en negativo.
6. **Dado que** una operación falla antes de completarse, **cuando** se informa el error, **entonces** no quedan un pedido, un pago o un descuento de inventario incompletos.
7. **Dado que** el modelo está clasificado “Sobre Pedido”, **cuando** el cliente lo agrega a una operación permitida, **entonces** se registra la solicitud sin descontar existencias físicas que no están disponibles.
8. **Dado que** el cliente confirma una compra o apartado, **cuando** se registra el pago del MVP, **entonces** el sistema lo identifica como simulado y no solicita ni almacena datos de tarjetas reales.

### Historia de usuario 4 - Consultar mis apartados (Prioridad: P2)

Como cliente, quiero consultar mis apartados, sus artículos, estado y saldo para saber qué operaciones tengo pendientes.

**Por qué es prioridad**: Permite al cliente dar seguimiento a sus compromisos y al saldo sin depender de consultar datos de otra cuenta.

**Prueba independiente**: Crear apartados para dos clientes distintos y verificar que cada uno ve los suyos, con sus tallas, cantidades, estados, anticipos y saldos.

**Escenarios de aceptación**:

1. **Dado que** el cliente inició sesión y tiene apartados, **cuando** consulta “Mis apartados”, **entonces** ve solo los apartados asociados a su cuenta, incluidos artículos, tallas, cantidades, estado, anticipo y saldo.
2. **Dado que** el cliente inició sesión y aún no tiene apartados, **cuando** consulta “Mis apartados”, **entonces** recibe un mensaje claro de que no hay apartados registrados.
3. **Dado que** una persona no inició sesión, **cuando** intenta consultar apartados, **entonces** el sistema solicita iniciar sesión y no revela información de ninguna cuenta.
4. **Dado que** un cliente intenta consultar una operación perteneciente a otra persona, **cuando** solicita esa información, **entonces** el sistema la rechaza y no revela sus datos.

### Historia de usuario 5 - Administrar catálogo e inventario (Prioridad: P2)

Como administrador, quiero mantener los modelos, tallas, precios y existencias por talla para que el catálogo y la disponibilidad reflejen la operación de la tienda.

**Por qué es prioridad**: Los pedidos dependen de información de catálogo y de existencias correctas, y el administrador es responsable de mantenerlas.

**Prueba independiente**: Como usuario administrador, crear o actualizar un modelo, asignar tallas y modificar existencias; después comprobar que los cambios aparecen en el catálogo y quedan trazables.

**Escenarios de aceptación**:

1. **Dado que** el administrador proporciona datos válidos, **cuando** registra o actualiza un modelo, **entonces** el catálogo presenta su información descriptiva, precio, imagen cuando exista y disponibilidad.
2. **Dado que** el administrador mantiene un modelo, **cuando** agrega o actualiza tallas y existencias, **entonces** cada talla conserva su propia cantidad y la disponibilidad mostrada se actualiza.
3. **Dado que** el administrador registra una entrada o ajuste de inventario, **cuando** confirma el cambio, **entonces** se refleja la nueva existencia y queda un registro del movimiento y del usuario responsable.
4. **Dado que** el administrador consulta pedidos, apartados, pagos o saldos, **cuando** solicita la información operativa, **entonces** ve los datos necesarios para supervisar las operaciones y actualizar los estados permitidos.
5. **Dado que** un usuario sin rol de administrador intenta modificar catálogo o inventario, **cuando** solicita el cambio, **entonces** el sistema lo rechaza aunque la interfaz no haya ocultado la acción.

### Historia de usuario 6 - Preparar pedidos y registrar operaciones de tienda (Prioridad: P2)

Como personal autorizado de almacén o caja, quiero consultar y actualizar las operaciones que me corresponden, registrar ventas físicas y liquidaciones para mantener coordinados los pedidos, pagos e inventario.

**Por qué es prioridad**: La preparación, entrega y registro oportuno de operaciones físicas son necesarios para que los estados y existencias sean confiables.

**Prueba independiente**: Como personal de almacén, consultar pedidos y actualizar un estado permitido; como personal de caja, registrar la liquidación de un apartado y comprobar el pago y el saldo resultantes.

**Escenarios de aceptación**:

1. **Dado que** el personal tiene el rol autorizado, **cuando** consulta las operaciones que corresponden a sus tareas, **entonces** ve la información necesaria para preparar, liquidar o entregar pedidos.
2. **Dado que** un pedido está Pendiente, **cuando** el personal de almacén comienza a prepararlo, **entonces** su estado cambia a En preparación.
3. **Dado que** un pedido está En preparación, **cuando** el personal de almacén confirma que está preparado, **entonces** su estado cambia a Listo para entrega.
4. **Dado que** un pedido está Listo para entrega y el pago está completo, **cuando** el personal autorizado confirma la entrega, **entonces** su estado cambia a Completado.
5. **Dado que** el personal de almacén registra una venta física de productos en existencia, **cuando** confirma la operación, **entonces** las cantidades vendidas se descuentan y el movimiento queda asociado al empleado.
6. **Dado que** un apartado tiene un saldo pendiente y el personal de caja confirma el pago físico de ese saldo, **cuando** registra la liquidación, **entonces** se agrega el pago por el importe pendiente, se identifica al empleado y el saldo se actualiza.
7. **Dado que** el saldo ya está liquidado, el importe es inválido o el empleado no está autorizado, **cuando** se intenta registrar otra liquidación, **entonces** el sistema rechaza la operación sin duplicar pagos ni exceder el total.
8. **Dado que** se intenta omitir o revertir una transición de estado no permitida, **cuando** un usuario solicita el cambio, **entonces** el sistema lo rechaza y conserva el estado actual.
9. **Dado que** un cliente intenta cambiar el estado de un pedido o registrar un pago físico, **cuando** solicita esa acción, **entonces** el sistema la rechaza.

### Casos límite

- El catálogo está vacío, no hay resultados para los filtros o el servicio no está disponible.
- El modelo se desactiva, cambia de precio o pierde disponibilidad mientras el artículo está en el carrito.
- La cantidad solicitada supera el stock restante o varias operaciones compiten por las mismas unidades.
- Una talla seleccionada deja de estar disponible antes de confirmar el pedido.
- El importe del apartado requiere redondeo a centavos de peso mexicano; el anticipo debe ser el 50 % redondeado al centavo más cercano y el saldo debe corresponder a la diferencia.
- Se envía dos veces una confirmación de compra, apartado o liquidación.
- Un usuario sin sesión, con sesión vencida o con un rol distinto consulta o modifica datos protegidos.
- El cliente no tiene apartados o intenta acceder a una operación de otro cliente.
- Falla alguna parte de una operación con impacto en pedido, pago o inventario.
- Se intenta cancelar un apartado o solicitar un reembolso sin una política comercial aprobada.
- Una venta física no se refleja automáticamente si el personal no la registra en el sistema.

## Requisitos

### Requisitos funcionales

- **FR-001**: El sistema DEBE presentar los modelos activos con su marca, nombre, descripción disponible, precio, tallas e indicador de disponibilidad.
- **FR-002**: El cliente DEBE poder buscar modelos y filtrar el catálogo por marca, modelo y talla.
- **FR-003**: El sistema DEBE distinguir “En Stock” de “Sobre Pedido” y presentar la existencia física por talla cuando corresponda.
- **FR-004**: El cliente DEBE poder revisar en el carrito los artículos, tallas, cantidades, precios y subtotal antes de confirmar.
- **FR-005**: El sistema DEBE permitir el registro, inicio y cierre de sesión de clientes, y asociar sus operaciones a su cuenta.
- **FR-006**: El sistema DEBE permitir que un cliente autenticado confirme una compra total o un apartado.
- **FR-007**: Para una compra total, el sistema DEBE registrar como pagado el total confirmado.
- **FR-008**: Para un apartado, el sistema DEBE registrar un anticipo del 50 % del importe aplicable, redondeado al centavo más cercano, y mantener el saldo restante pendiente.
- **FR-009**: El sistema DEBE identificar los pagos como simulados en el flujo de cliente y NO DEBE solicitar ni almacenar datos reales de tarjetas en el MVP.
- **FR-010**: Antes de confirmar una operación, el sistema DEBE verificar nuevamente los precios, cantidades y disponibilidad aplicables.
- **FR-011**: El sistema DEBE impedir que compras concurrentes consuman más unidades físicas de las existentes y DEBE conservar el estado previo de pedido, pago e inventario si la operación no se completa.
- **FR-012**: Los artículos sobre pedido DEBEN registrarse como solicitudes sin descontarse de existencias físicas inexistentes.
- **FR-013**: El sistema DEBE permitir al cliente consultar sus propios apartados, artículos, tallas, cantidades, estados, anticipos y saldos; DEBE impedir que consulte operaciones de otros clientes.
- **FR-014**: El administrador DEBE poder registrar y actualizar modelos, sus datos descriptivos y precios, y gestionar tallas y existencias físicas por talla.
- **FR-015**: Los cambios de existencias DEBEN dejar trazabilidad del tipo de movimiento y del usuario responsable.
- **FR-016**: El administrador DEBE poder consultar pedidos, apartados, pagos, saldos y la información operativa de inventario necesaria para supervisarlos.
- **FR-017**: El personal de almacén DEBE poder consultar las operaciones correspondientes a sus tareas y avanzar un pedido de Pendiente a En preparación y de En preparación a Listo para entrega. El personal autorizado DEBE poder marcar como Completado un pedido Listo para entrega una vez liquidado.
- **FR-018**: El personal autorizado DEBE poder registrar ventas físicas de modo que se actualicen las existencias y quede identificado el empleado responsable.
- **FR-019**: El personal de caja DEBE poder registrar la liquidación física del saldo pendiente, vinculada a la operación e identificada con el empleado que recibe el pago.
- **FR-020**: El sistema DEBE impedir pagos duplicados o superiores al saldo pendiente y operaciones protegidas no autorizadas.
- **FR-021**: El sistema DEBE informar errores de validación y disponibilidad con mensajes comprensibles que indiquen cómo continuar, sin exponer información sensible.
- **FR-022**: La interfaz DEBE mostrar carga, error y ausencia de resultados del catálogo y de los apartados de forma comprensible y accesible.

### Entidades clave

- **Usuario**: Persona con una cuenta y rol de cliente, administrador, personal de almacén o personal de caja.
- **Modelo**: Tenis con marca, nombre, descripción, imagen opcional, precio y clasificación de disponibilidad.
- **Talla**: Talla que puede asociarse a uno o más modelos.
- **Existencia por talla**: Cantidad física disponible de un modelo para una talla específica.
- **Pedido**: Operación de un cliente clasificada como compra total o apartado, con estado, importe total, importe pagado y saldo.
- **Artículo de pedido**: Modelo, talla, cantidad y precio unitario acordado dentro de un pedido.
- **Pago**: Importe asociado a un pedido, con concepto de pago y, cuando es físico, el empleado que lo registró.
- **Movimiento de inventario**: Cambio de existencia asociado a su motivo, talla y usuario responsable.

## Criterios de éxito

### Resultados medibles

- **SC-001**: Al menos 90 % de los participantes de una prueba pueden encontrar un modelo por marca, nombre o talla en menos de 1 minuto.
- **SC-002**: Al menos 90 % de los participantes de una prueba pueden completar una compra total o un apartado en menos de 3 minutos, una vez seleccionados sus artículos.
- **SC-003**: El 100 % de los apartados de prueba registran un anticipo igual al 50 % del importe aplicable, con una diferencia máxima de un centavo por redondeo.
- **SC-004**: En pruebas concurrentes con menos unidades disponibles que solicitudes, ninguna talla termina con existencia negativa y no se confirman más unidades de las existentes.
- **SC-005**: El 100 % de las consultas de cliente en pruebas solo muestran operaciones de la cuenta autenticada; las solicitudes sin autorización no revelan datos protegidos.
- **SC-006**: El 100 % de las liquidaciones físicas válidas de prueba muestran saldo cero y el empleado que registró el pago; los intentos duplicados o por encima del saldo son rechazados.
- **SC-007**: El 100 % de los cambios de inventario de prueba quedan reflejados en la disponibilidad consultable y asociados a un movimiento identificable.

## Supuestos

- El sistema se usa en una tienda y sus importes se expresan en pesos mexicanos.
- El catálogo muestra únicamente modelos activos; la existencia se gestiona por modelo y talla.
- Los clientes deben iniciar sesión para confirmar una compra o apartado y para consultar sus operaciones.
- El flujo de cliente ofrece pago simulado; la liquidación física es registrada por personal de caja autorizado.
- Para un modelo sobre pedido se conserva el precio aplicable al confirmar la operación, pero no se promete un plazo de entrega.
- Los estados permitidos de una operación son Pendiente, En preparación, Listo para entrega y Completado, en ese orden. El personal de almacén prepara y marca pedidos listos; el personal autorizado confirma la entrega y finalización después de liquidar el pago. El administrador puede supervisar y actualizar los estados permitidos.
- El personal debe registrar las ventas físicas en el sistema para que estas se reflejen en el inventario. No se asume integración automática con una caja externa.
- La cancelación de apartados y los reembolsos quedan fuera del alcance hasta que se apruebe una política comercial. El sistema no debe prometer ni automatizar su resultado.
- La integración con una pasarela de pago real y el almacenamiento de datos de tarjetas quedan fuera del MVP.
