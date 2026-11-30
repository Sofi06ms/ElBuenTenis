# Matriz de auditoría de requisitos del MVP

**Proyecto:** Sistema de pedidos y apartados de “El buen tenis”  
**Fecha de elaboración:** 2026-10-29  
**Alcance:** Cinco requisitos prioritarios y verificables del MVP  
**Estado inicial:** Pendiente de ejecución

Esta matriz define cómo comprobar los requisitos seleccionados; no representa resultados de pruebas ya ejecutadas. Registrar evidencia y cambiar el estado únicamente después de realizar cada verificación. Los requisitos se basan en [spec.md](./spec.md) y en la constitución del proyecto.

| ID | Requisito y trazabilidad | Procedimiento de auditoría | Criterio de aceptación | Evidencia a conservar | Estado |
|---|---|---|---|---|---|
| AUD-01 | **Catálogo, filtros y disponibilidad**. FR-001–FR-003; SC-001. | Cargar modelos de distintas marcas, nombres, tallas y disponibilidades. Consultar el catálogo y aplicar cada filtro por separado; revisar una talla con existencias, un modelo sobre pedido y una búsqueda sin coincidencias. | Se muestran los modelos, precios, tallas y disponibilidad registrados. Cada filtro devuelve solo coincidencias; “En Stock” refleja la existencia de esa talla y “Sobre Pedido” no se presenta como stock físico. La búsqueda vacía permite entender que no hubo resultados. | Capturas de catálogo y filtros; datos de prueba; respuesta de catálogo o consulta de base de datos que confirme existencias. | Pendiente |
| AUD-02 | **Compra total con pago simulado**. FR-006, FR-007 y FR-009; US-3. | Con una cuenta de cliente, confirmar una compra total con artículos de prueba. Comparar el total del pedido con el pago registrado y revisar el flujo visible al cliente. | El pedido registra el importe completo como pagado; el pago se identifica como simulado y el sistema no solicita ni almacena datos reales de tarjetas. | Comprobante de prueba; registros del pedido y pago; captura del flujo de confirmación. | Pendiente |
| AUD-03 | **Apartado con anticipo del 50 % y saldo pendiente**. FR-008; SC-003; constitución, secciones 6 y 9. | Confirmar un apartado de prueba cuyo total incluya centavos. Comparar el anticipo con el 50 % redondeado al centavo más cercano y consultar el saldo generado por MySQL. | El anticipo corresponde al 50 % del importe aplicable, con diferencia máxima de un centavo por redondeo. MySQL genera el saldo pendiente; el backend no lo calcula ni lo envía en INSERT/UPDATE. | Pedido y pago de prueba; definición de la columna generada en el esquema; consulta de lectura de total, monto pagado y saldo pendiente. | Pendiente |
| AUD-04 | **Integridad del inventario ante concurrencia y fallos**. FR-010–FR-012; SC-004; constitución, sección 5. | Preparar una talla con menos unidades que solicitudes y confirmar pedidos concurrentes sobre ella. Realizar también una prueba controlada donde falle una operación antes de completar la transacción. | No se confirman más unidades que las disponibles ni queda existencia negativa. La validación y el descuento se coordinan en una transacción con bloqueo `SELECT ... FOR UPDATE`; ante un fallo, pedido, pago e inventario permanecen sin cambios parciales. | Resultado de la prueba concurrente; existencias antes/después; registros de pedidos, pagos y movimientos; evidencia del flujo transaccional. | Pendiente |
| AUD-05 | **Administración autorizada y trazabilidad de inventario**. FR-014–FR-016; SC-007. | Como administrador, actualizar una existencia por talla y consultar el catálogo y el registro de movimientos. Repetir el intento de modificación con un usuario sin rol autorizado. | El cambio autorizado se refleja en la disponibilidad de esa talla y deja un movimiento asociado al usuario responsable. El intento no autorizado es rechazado por el backend y no modifica los datos. | Usuario/rol de prueba; estado de inventario antes/después; movimiento registrado; respuesta del intento no autorizado. | Pendiente |

## Registro de ejecución

Por cada requisito auditado, anotar fecha, responsable, entorno, resultado (Aprobado / No aprobado), enlace o ubicación de la evidencia y, si aplica, el defecto asociado. No marcar un requisito como aprobado si no se verificó su criterio completo.

| ID | Fecha de ejecución | Responsable | Entorno | Resultado | Referencia de evidencia / observaciones |
|---|---|---|---|---|---|
| AUD-01 | — | — | — | Pendiente | — |
| AUD-02 | — | — | — | Pendiente | — |
| AUD-03 | — | — | — | Pendiente | — |
| AUD-04 | — | — | — | Pendiente | — |
| AUD-05 | — | — | — | Pendiente | — |
