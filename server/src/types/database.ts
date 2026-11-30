export const ROLES = [
  "ADMINISTRADOR",
  "CLIENTE",
  "PERSONAL_ALMACEN",
  "PERSONAL_CAJA",
] as const;
export type RolUsuario = (typeof ROLES)[number];

export const ESTADOS_DISPONIBILIDAD = ["EN_STOCK", "SOBRE_PEDIDO"] as const;
export type EstadoDisponibilidad = (typeof ESTADOS_DISPONIBILIDAD)[number];

export const TIPOS_OPERACION = ["COMPRA_TOTAL", "APARTADO"] as const;
export type TipoOperacion = (typeof TIPOS_OPERACION)[number];

export const ESTADOS_PEDIDO = [
  "PENDIENTE",
  "EN_PREPARACION",
  "LISTO_PARA_ENTREGA",
  "COMPLETADO",
] as const;
export type EstadoPedido = (typeof ESTADOS_PEDIDO)[number];

export const METODOS_PAGO = ["SIMULADO", "EFECTIVO"] as const;
export type MetodoPago = (typeof METODOS_PAGO)[number];

export const CONCEPTOS_PAGO = [
  "ANTICIPO_50",
  "LIQUIDACION",
  "PAGO_COMPLETO",
] as const;
export type ConceptoPago = (typeof CONCEPTOS_PAGO)[number];
