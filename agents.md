# Reglas del proyecto: Sistema de apartados "El buen tenis"

Stack: MySQL, Node/Express (carpeta /server), React + Vite (carpeta /client).
MVP de un día: construir solo lo que pide el spec. Nada extra.

- Antes de planificar o implementar, lee .specify/memory/constitution.md. Es la autoridad del proyecto.
- Usa ponytail siempre: solución nativa o ya existente antes que dependencia nueva.
- Tareas de interfaz pública: usa impeccable (craft). Decisiones visuales en DESIGN.md.
- El stock se descuenta SIEMPRE dentro de una transacción SQL con FOR UPDATE.
- El pago está detrás de una sola función cobrar(); en el MVP es simulado.
- Si hay conflicto, manda la constitución de Spec Kit.