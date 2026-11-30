speckit.constitution
Este documento es la autoridad central para el Sistema de Pedidos y Apartados de la zapatería “El buen tenis”. Antes de planificar, diseñar o implementar cualquier característica, se debe leer y respetar este archivo. Si existe un conflicto con otro documento técnico, esta constitución prevalece hasta que el equipo apruebe y documente expresamente un cambio.
1. Propósito, alcance y prioridad del MVP
- Construir únicamente las funcionalidades necesarias para cumplir los requisitos aprobados. No agregar características ajenas al alcance.
- El MVP debe permitir consultar un catálogo digital de tenis con filtros por marca, modelo y talla.
- Mostrar los estados de disponibilidad “En Stock” y “Sobre Pedido”.
- Incluir un carrito que permita registrar una compra total o un apartado con un anticipo del 50 % del importe aplicable.
- Incluir las funciones mínimas de administración del catálogo, inventario, pedidos y apartados que se describen en este documento.
- La expresión “MVP de un día” se refiere a una primera versión mínima y demostrable, no sustituye por sí sola el cronograma académico general del acta de constitución. Las funcionalidades que no quepan en esa primera versión deben priorizarse explícitamente y no presentarse como terminadas si no lo están.
- No afirmar que una función está completa hasta que haya sido implementada y probada.
2. Stack tecnológico y arquitectura
- Frontend: React con TypeScript, HTML5 y CSS3.
- Backend: Node.js en versión LTS, Express.js y TypeScript.
- Base de datos: MySQL relacional.
- Repositorio: separar claramente el frontend en client/ y el backend en server/.
- Dependencias: usar ponytail siempre, conforme a las instrucciones del proyecto. Antes de instalar cualquier otra dependencia, preferir una solución nativa o una dependencia ya disponible. Verificar la herramienta y su forma correcta de uso antes de asumir comandos o capacidades.
- Mantener responsabilidades separadas entre presentación, rutas, controladores, lógica de negocio y acceso a datos.
- Configurar los entornos de desarrollo y pruebas sin incorporar credenciales reales al repositorio.
3. Estilo de código y buenas prácticas
- Definir interfaces y tipos estrictos para las entidades y los datos que circulan entre frontend, backend y base de datos. Está prohibido utilizar any.
- El backend debe usar async/await y manejo estructurado de errores mediante try/catch, además de un mecanismo centralizado de tratamiento de errores cuando corresponda.
- Validar los datos en el servidor aunque también exista validación en el frontend.
- Evitar duplicar reglas de negocio en distintos componentes o rutas.
- Documentar en DESIGN.md las decisiones visuales de toda interfaz pública. Para las tareas de interfaz, utilizar impeccable según las instrucciones y herramientas realmente disponibles.
- Mantener nombres consistentes y legibles para variables, funciones, tablas, campos y estados.
4. Roles y permisos del sistema
El backend debe aplicar autorización por rol. Ocultar controles en la interfaz no sustituye la verificación de permisos en el servidor.
Administrador
- Registrar y actualizar modelos de tenis, sus datos descriptivos y precios.
- Gestionar tallas y actualizar las existencias físicas.
- Consultar pedidos, apartados, pagos y saldos pendientes.
- Actualizar el estado de los pedidos y gestionar pedidos especiales o sobre pedido.
- Consultar la información operativa necesaria para supervisar el inventario y los apartados.
Cliente
- Consultar el catálogo y filtrar por marca, modelo y talla.
- Consultar la disponibilidad mostrada por el sistema.
- Comprar productos disponibles y solicitar modelos clasificados como sobre pedido.
- Realizar un apartado con el anticipo requerido del 50 %.
- Consultar la información y el estado de su operación únicamente cuando esa consulta esté contemplada en el alcance aprobado.
Personal de almacén y caja
- Consultar los pedidos que correspondan a sus tareas.
- Preparar y separar los productos en stock para su entrega.
- Registrar los movimientos de inventario que resulten de las ventas físicas, conforme al procedimiento autorizado.
- Registrar la liquidación física del saldo de un apartado, identificando al empleado que recibe el pago.
- Actualizar los estados operativos para indicar qué pedidos están preparados, liquidados o listos para entrega, según los estados definidos para el proyecto.
Cada endpoint protegido debe comprobar la sesión o credencial y el rol requerido. Un usuario no debe poder modificar precios, inventario, pagos o pedidos de otra persona sin autorización.
5. Reglas de catálogo, disponibilidad e inventario
- La información descriptiva y el precio pertenecen a la entidad o tabla modelos.
- Las existencias físicas deben mantenerse por modelo y talla en inventario_tallas; no se debe asumir que todas las tallas de un modelo tienen la misma existencia.
- La disponibilidad debe determinarse a partir de los datos persistidos y de las reglas aprobadas, no de valores estáticos en el frontend.
- Los estados visibles son EN_STOCK y SOBRE_PEDIDO, con las etiquetas de presentación “En Stock” y “Sobre Pedido”.
- No permitir que una operación descuente más unidades de las que existen físicamente.
- Toda modificación del inventario debe registrarse de forma consistente con la operación que la originó. Las ventas físicas también deben reflejarse en el sistema para reducir desfases entre la tienda y el catálogo digital.
- El sistema no puede garantizar sincronización en tiempo real de las ventas físicas si estas no se registran en el sistema o no existe una integración con el sistema de caja. La implementación debe proporcionar el procedimiento operativo acordado para mantener los datos sincronizados.
- Para descontar existencias físicas, el backend debe usar una transacción SQL y bloquear las filas pertinentes mediante SELECT ... FOR UPDATE. La validación de disponibilidad, el descuento y el registro asociado deben coordinarse para evitar sobreventa.
- Si una transacción falla, debe revertirse completa para no dejar pedidos, pagos o inventario parcialmente actualizados.
- Los productos sobre pedido no deben tratarse automáticamente como existencias físicas. Su flujo de solicitud, abastecimiento y entrega debe respetar los estados y reglas definidos para el proyecto.
6. Carrito, pedidos, apartados y pagos
- El carrito debe permitir revisar los productos seleccionados, sus tallas, cantidades y precios antes de confirmar la operación.
- El servidor debe volver a validar precios, disponibilidad, cantidades y tipo de operación al confirmar; no debe confiar en importes enviados por el navegador.
- Todo el proceso de pago debe concentrarse en una única función de negocio cobrar().
- Para el MVP vigente, los pagos son estrictamente simulados. No solicitar ni almacenar números reales de tarjetas ni afirmar que se procesó un pago bancario real.
- Una compra total registra el importe completo como pagado, de acuerdo con las reglas y restricciones del esquema.
- Un apartado registra un anticipo equivalente al 50 % del importe total aplicable. El 50 % restante se mantiene como saldo pendiente generado por MySQL.
- La liquidación posterior debe registrarse como un pago independiente vinculado al pedido y con el concepto correcto.
- Cada registro de pago debe indicar su concepto: ANTICIPO_50, LIQUIDACION o PAGO_COMPLETO.
- Si el pago se recibe físicamente, es obligatorio registrar el ID del empleado en registrado_por_usuario_id.
- No registrar una liquidación como completada si el pago no se ha confirmado dentro del flujo permitido.
- No permitir que una operación genere pagos duplicados ni que el total pagado exceda el importe del pedido, salvo que una regla de negocio aprobada establezca explícitamente otro comportamiento.
- El acta menciona una pasarela de pagos segura, pero esta constitución limita el MVP actual a pagos simulados. Integrar una pasarela real queda fuera del MVP vigente y requiere aprobación expresa, actualización de esta constitución y definición de los requisitos de seguridad y pruebas correspondientes.
7. Estados, cancelaciones y reembolsos
- Los valores válidos de estado_pedido deben definirse y coincidir exactamente entre MySQL y TypeScript. No crear valores de estado nuevos sin actualizar el esquema y la documentación.
- Los cambios de estado deben seguir transiciones válidas y ser realizados únicamente por roles autorizados.
- El sistema debe permitir al personal autorizado y al administrador identificar qué pedidos requieren preparación, liquidación o entrega.
- El acta identifica como riesgo el abandono de apartados y la necesidad de políticas claras de cancelación o reembolso. Antes de implementar estas operaciones, el equipo o la dueña debe aprobar las reglas: quién puede cancelar, en qué condiciones, qué sucede con el anticipo, cómo se devuelve dinero si aplica y cómo se restablece el inventario.
- No inventar una política de reembolso ni asumir que todo anticipo es reembolsable o no reembolsable. Mientras la política no esté aprobada, no implementar una devolución automática ni prometer condiciones al cliente.
- Si se implementan cancelaciones, estas deben mantener consistencia entre el estado del pedido, los pagos registrados y el inventario, y deben quedar trazables.
8. Seguridad obligatoria
- Autenticación y autorización: implementar sesiones mediante JWT o cookies seguras con atributos apropiados, como HttpOnly y SameSite=Strict, y un middleware de autorización por rol. La configuración elegida debe ser coherente con el modo de almacenamiento de credenciales y la protección contra solicitudes no autorizadas.
- Contraseñas: usar bcrypt o argon2 para almacenar hashes; nunca guardar contraseñas en texto plano.
- Consultas SQL: usar Prepared Statements o un ORM/query builder. Está prohibida la concatenación directa de datos externos dentro de consultas SQL.
- Express: usar helmet y express-rate-limit.
- Validación de entradas: validar tipos, formatos, rangos y campos requeridos en el backend. Aplicar codificación de salida y sanitización apropiada al contexto para reducir riesgos de XSS.
- Secretos: no subir credenciales, claves JWT, contraseñas de MySQL ni archivos de entorno con secretos al repositorio. Proporcionar un archivo de ejemplo sin valores secretos reales cuando sea necesario.
- Errores: no exponer contraseñas, tokens, consultas internas ni detalles sensibles de infraestructura en las respuestas al cliente.
- Principio de mínimo privilegio: cada rol y cada conexión de base de datos deben tener solo los permisos necesarios para sus funciones.
- No almacenar datos de tarjetas de pago reales en el MVP simulado.
9. Restricciones de la base de datos y correspondencia con TypeScript
- Los tipos o enums de TypeScript deben coincidir exactamente con los valores de MySQL para estado_disponibilidad (EN_STOCK, SOBRE_PEDIDO), tipo_operacion (COMPRA_TOTAL, APARTADO), estado_pedido, metodo_pago y concepto.
- Los valores permitidos para estado_pedido y metodo_pago deben obtenerse del esquema acordado; no inventarlos si aún no están definidos.
- Respetar la separación entre modelos (descripción y precio) e inventario_tallas (stock físico por talla).
- pedidos.saldo_pendiente está definido en MySQL como GENERATED ALWAYS AS (monto_total - monto_pagado) STORED. El backend nunca debe calcularlo ni incluirlo en sentencias INSERT o UPDATE.
- Cada registro de pagos debe especificar uno de los conceptos permitidos: ANTICIPO_50, LIQUIDACION o PAGO_COMPLETO, según corresponda a la operación.
- Cuando el cobro sea físico, registrado_por_usuario_id debe identificar al empleado que lo registró.
- Las restricciones, claves foráneas, índices y reglas de integridad deben ser coherentes con las relaciones entre usuarios, modelos, inventario, pedidos y pagos.
- Los importes monetarios deben manejarse con tipos adecuados de base de datos y cálculos del lado del servidor, evitando errores de precisión propios de operaciones con números de punto flotante.
10. Diseño de interfaz y accesibilidad
- La interfaz debe priorizar claridad y facilidad de uso para clientes, administración y personal de mostrador/almacén.
- La disponibilidad, el tipo de operación, los importes y los estados de los pedidos deben mostrarse de forma comprensible.
- Los mensajes de validación y error deben explicar qué ocurrió y qué puede hacer el usuario a continuación, sin revelar información sensible.
- Los formularios deben tener etiquetas claras, y los controles principales deben poder utilizarse con teclado cuando corresponda.
- Toda decisión visual de la interfaz pública debe documentarse en DESIGN.md.
- No añadir pantallas, animaciones o funcionalidades decorativas que retrasen o amplíen innecesariamente el alcance del MVP.
11. Pruebas y criterios de aceptación
La implementación no se considera terminada únicamente porque compile o se vea correctamente. Como mínimo, se debe comprobar lo siguiente:
- El catálogo muestra los modelos y permite filtrar por marca, modelo y talla.
- La disponibilidad presentada corresponde a los datos registrados.
- Un cliente puede completar una compra simulada por el total.
- Un cliente puede crear un apartado y el anticipo registrado corresponde al 50 % del importe aplicable.
- MySQL genera el saldo pendiente correcto sin que el backend lo calcule ni lo envíe.
- El personal autorizado puede registrar una liquidación física y queda identificado en registrado_por_usuario_id.
- El administrador puede actualizar modelos, tallas, inventario y estados dentro de sus permisos.
- Los usuarios sin autorización no pueden ejecutar operaciones protegidas.
- Dos operaciones concurrentes sobre las mismas existencias no pueden provocar sobreventa.
- Los fallos durante una operación no dejan datos parcialmente persistidos.
- Las consultas utilizan parámetros y las credenciales no aparecen en el repositorio ni en las respuestas de error.
- Los estados y conceptos guardados coinciden con los valores permitidos por la base de datos.
Los criterios de aprobación del acta requieren demostrar en un entorno de pruebas que una persona puede consultar una talla, solicitar un modelo sin stock y completar un apartado pagando la mitad del costo sin fallas. La entrega final también debe verificar las funciones de administración e inventario que estén incluidas en el alcance aprobado.
12. Riesgos y supuestos operativos
- El inventario solo estará sincronizado con las ventas físicas si estas se registran oportunamente o existe una integración con el sistema de caja.
- Los tiempos de entrega de productos sobre pedido dependen de los proveedores; no prometer plazos que el sistema no pueda verificar.
- Los apartados abandonados requieren una política de cancelación y reembolso aprobada antes de automatizar sus efectos.
- La pasarela de pagos real no forma parte del MVP mientras se mantenga la regla de pagos simulados.
- Si una necesidad del acta entra en conflicto con una regla de esta constitución, documentar la discrepancia y obtener aprobación antes de cambiar el alcance o la implementación.
13. Documentación y control de cambios
- Antes de implementar una funcionalidad, revisar esta constitución, la especificación correspondiente y el esquema actual de la base de datos.
- Documentar las decisiones relevantes, supuestos pendientes y cambios aprobados.
- Cualquier modificación a los roles, los estados, los conceptos de pago, las reglas de inventario, el mecanismo de cobro o el alcance requiere actualizar los documentos afectados.
- No afirmar que existe una integración, una política comercial o una capacidad que no haya sido implementada y verificada.
- Mantener el alcance enfocado en los requisitos aprobados y priorizar la integridad de los datos, la seguridad y la trazabilidad de las operaciones.