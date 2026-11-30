export interface HealthResponse {
  status: "ok";
}

export interface CatalogSize {
  id: number;
  inventorySizeId: number;
  label: string;
  stock: number;
}

export interface CatalogProduct {
  id: number;
  brand: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  price: string;
  availability: "EN_STOCK" | "SOBRE_PEDIDO";
  sizes: CatalogSize[];
}

export interface CustomerUser {
  id: number;
  name: string;
  email: string;
  role: "CLIENTE";
}

export interface OwnerUser {
  id: number;
  name: string;
  email: string;
  role: "ADMINISTRADOR";
}

export type AuthenticatedUser = CustomerUser | OwnerUser;

export type OrderStatus =
  | "PENDIENTE"
  | "EN_PREPARACION"
  | "LISTO_PARA_ENTREGA"
  | "COMPLETADO";

export interface OrderReceipt {
  id: number;
  total: string;
  paid: string;
  balance: string;
  operation: "COMPRA_TOTAL" | "APARTADO";
}

export interface CustomerReservation {
  id: number;
  status: OrderStatus;
  total: string;
  paid: string;
  balance: string;
  createdAt: string;
  items: {
    brand: string;
    model: string;
    size: string;
    quantity: number;
    unitPrice: string;
  }[];
}

export interface OwnerModelInput {
  brand: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  price: string;
  availability: CatalogProduct["availability"];
  active: boolean;
}

export interface OwnerModel extends OwnerModelInput {
  id: number;
  sizes: { label: string; stock: number }[];
}

export interface NewOwnerModelInput extends Omit<OwnerModelInput, "active"> {
  sizes: { label: string; stock: number }[];
}

export interface OwnerOrder {
  id: number;
  customerName: string;
  customerEmail: string;
  operation: "COMPRA_TOTAL" | "APARTADO";
  status: OrderStatus;
  total: string;
  paid: string;
  balance: string;
  createdAt: string;
  items: {
    brand: string;
    model: string;
    size: string;
    quantity: number;
    unitPrice: string;
  }[];
  payments: {
    method: "SIMULADO" | "EFECTIVO";
    concept: "ANTICIPO_50" | "LIQUIDACION" | "PAGO_COMPLETO";
    amount: string;
    createdAt: string;
  }[];
}

export interface CartLineInput {
  inventorySizeId: number;
  quantity: number;
}

export async function checkApiHealth(): Promise<HealthResponse> {
  const response = await fetch("/api/health");

  if (!response.ok) {
    throw new Error("El servidor no está disponible.");
  }

  const data: unknown = await response.json();
  if (
    typeof data !== "object" ||
    data === null ||
    !("status" in data) ||
    data.status !== "ok"
  ) {
    throw new Error("El servidor respondió con un formato inesperado.");
  }

  return { status: "ok" };
}

export async function getCatalog(): Promise<CatalogProduct[]> {
  const response = await fetch("/api/catalog");

  if (!response.ok) {
    throw new Error("No se pudo cargar el catálogo. Intenta de nuevo.");
  }

  const data: unknown = await response.json();
  if (
    typeof data !== "object" ||
    data === null ||
    !("products" in data) ||
    !Array.isArray(data.products)
  ) {
    throw new Error("El servidor respondió con un catálogo inválido.");
  }

  return data.products.map(parseCatalogProduct);
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const response = await fetch("/api/auth/me");
  if (!response.ok) {
    throw new Error("No se pudo comprobar la sesión del cliente.");
  }

  const data: unknown = await response.json();
  if (
    typeof data !== "object" ||
    data === null ||
    !("user" in data)
  ) {
    throw new Error("El servidor respondió con una sesión inválida.");
  }
  return data.user === null ? null : parseAuthenticatedUser(data.user);
}

export async function getCustomerReservations(): Promise<CustomerReservation[]> {
  const response = await fetch("/api/customer/reservations");
  const data: unknown = await response.json();

  if (!response.ok) {
    throw new Error(
      readApiError(data, "No se pudieron cargar tus apartados. Intenta de nuevo."),
    );
  }
  if (
    typeof data !== "object" ||
    data === null ||
    !("reservations" in data) ||
    !Array.isArray(data.reservations)
  ) {
    throw new Error("El servidor respondió con apartados inválidos.");
  }
  return data.reservations.map(parseReservation);
}

export async function registerCustomer(input: {
  name: string;
  email: string;
  password: string;
}): Promise<CustomerUser> {
  const response = await fetch("/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  return parseAuthResponse(response, parseCustomer);
}

export async function loginCustomer(input: {
  email: string;
  password: string;
}): Promise<CustomerUser> {
  const response = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  return parseAuthResponse(response, parseCustomer);
}

export async function loginOwner(input: {
  email: string;
  password: string;
}): Promise<OwnerUser> {
  const response = await fetch("/api/auth/owner/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  return parseAuthResponse(response, parseOwner);
}

export async function logoutCustomer(): Promise<void> {
  const response = await fetch("/api/auth/logout", { method: "POST" });
  if (!response.ok) {
    throw new Error("No se pudo cerrar la sesión. Intenta de nuevo.");
  }
}

export async function submitOrder(
  operation: OrderReceipt["operation"],
  lines: CartLineInput[],
): Promise<OrderReceipt> {
  const response = await fetch("/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ operation, lines }),
  });
  const data: unknown = await response.json();

  if (!response.ok) {
    throw new Error(readApiError(data, "No se pudo registrar el pedido."));
  }
  if (
    typeof data !== "object" ||
    data === null ||
    !("order" in data)
  ) {
    throw new Error("El servidor respondió con un pedido inválido.");
  }
  return parseOrder(data.order);
}

export async function getOwnerModels(): Promise<OwnerModel[]> {
  const response = await fetch("/api/owner/models");
  const data: unknown = await response.json();
  if (!response.ok) {
    throw new Error(readApiError(data, "No se pudieron cargar los modelos."));
  }
  if (
    typeof data !== "object" ||
    data === null ||
    !("models" in data) ||
    !Array.isArray(data.models)
  ) {
    throw new Error("El servidor respondió con modelos inválidos.");
  }
  return data.models.map(parseOwnerModel);
}

export async function createOwnerModel(input: NewOwnerModelInput): Promise<void> {
  const response = await fetch("/api/owner/models", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    const data: unknown = await response.json();
    throw new Error(readApiError(data, "No se pudo registrar el modelo."));
  }
}

export async function updateOwnerModel(
  modelId: number,
  input: OwnerModelInput,
): Promise<void> {
  const response = await fetch(`/api/owner/models/${modelId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    const data: unknown = await response.json();
    throw new Error(readApiError(data, "No se pudieron guardar los cambios."));
  }
}

export async function updateOwnerInventory(
  modelId: number,
  size: { label: string; stock: number },
): Promise<void> {
  const response = await fetch(`/api/owner/models/${modelId}/sizes`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(size),
  });
  if (!response.ok) {
    const data: unknown = await response.json();
    throw new Error(readApiError(data, "No se pudo actualizar la existencia."));
  }
}

export async function getOwnerOrders(): Promise<OwnerOrder[]> {
  const response = await fetch("/api/owner/orders");
  const data: unknown = await response.json();
  if (!response.ok) {
    throw new Error(readApiError(data, "No se pudieron cargar los pedidos."));
  }
  if (
    typeof data !== "object" ||
    data === null ||
    !("orders" in data) ||
    !Array.isArray(data.orders)
  ) {
    throw new Error("El servidor respondió con pedidos inválidos.");
  }
  return data.orders.map(parseOwnerOrder);
}

export async function updateOwnerOrderStatus(
  orderId: number,
  status: OrderStatus,
): Promise<void> {
  const response = await fetch(`/api/owner/orders/${orderId}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  if (!response.ok) {
    const data: unknown = await response.json();
    throw new Error(readApiError(data, "No se pudo actualizar el pedido."));
  }
}

async function parseAuthResponse<T>(
  response: Response,
  parseUser: (value: unknown) => T,
): Promise<T> {
  const data: unknown = await response.json();
  if (!response.ok) {
    throw new Error(readApiError(data, "No se pudo iniciar la sesión."));
  }
  if (
    typeof data !== "object" ||
    data === null ||
    !("user" in data)
  ) {
    throw new Error("El servidor respondió con una cuenta inválida.");
  }
  return parseUser(data.user);
}

function parseAuthenticatedUser(value: unknown): AuthenticatedUser {
  if (
    typeof value !== "object" ||
    value === null ||
    !("role" in value) ||
    (value.role !== "CLIENTE" && value.role !== "ADMINISTRADOR")
  ) {
    throw new Error("El servidor respondió con una cuenta inválida.");
  }
  return value.role === "CLIENTE" ? parseCustomer(value) : parseOwner(value);
}

function parseCustomer(value: unknown): CustomerUser {
  if (
    typeof value !== "object" ||
    value === null ||
    !("id" in value) ||
    typeof value.id !== "number" ||
    !("name" in value) ||
    typeof value.name !== "string" ||
    !("email" in value) ||
    typeof value.email !== "string" ||
    !("role" in value) ||
    value.role !== "CLIENTE"
  ) {
    throw new Error("El servidor respondió con una cuenta inválida.");
  }
  return {
    id: value.id,
    name: value.name,
    email: value.email,
    role: value.role,
  };
}

function parseOrder(value: unknown): OrderReceipt {
  if (
    typeof value !== "object" ||
    value === null ||
    !("id" in value) ||
    typeof value.id !== "number" ||
    !("total" in value) ||
    typeof value.total !== "string" ||
    !("paid" in value) ||
    typeof value.paid !== "string" ||
    !("balance" in value) ||
    typeof value.balance !== "string" ||
    !("operation" in value) ||
    (value.operation !== "COMPRA_TOTAL" && value.operation !== "APARTADO")
  ) {
    throw new Error("El servidor respondió con un pedido inválido.");
  }
  return {
    id: value.id,
    total: value.total,
    paid: value.paid,
    balance: value.balance,
    operation: value.operation,
  };
}

function parseOwner(value: unknown): OwnerUser {
  if (
    typeof value !== "object" ||
    value === null ||
    !("id" in value) ||
    typeof value.id !== "number" ||
    !("name" in value) ||
    typeof value.name !== "string" ||
    !("email" in value) ||
    typeof value.email !== "string" ||
    !("role" in value) ||
    value.role !== "ADMINISTRADOR"
  ) {
    throw new Error("El servidor respondió con una cuenta de dueño inválida.");
  }
  return {
    id: value.id,
    name: value.name,
    email: value.email,
    role: value.role,
  };
}

function parseOwnerModel(value: unknown): OwnerModel {
  if (typeof value !== "object" || value === null) {
    throw new Error("El servidor respondió con un modelo inválido.");
  }
  const model = value as Record<string, unknown>;
  if (
    typeof model.id !== "number" ||
    typeof model.brand !== "string" ||
    typeof model.name !== "string" ||
    (model.description !== null && typeof model.description !== "string") ||
    (model.imageUrl !== null && typeof model.imageUrl !== "string") ||
    typeof model.price !== "string" ||
    (model.availability !== "EN_STOCK" &&
      model.availability !== "SOBRE_PEDIDO") ||
    typeof model.active !== "boolean" ||
    !Array.isArray(model.sizes)
  ) {
    throw new Error("El servidor respondió con un modelo inválido.");
  }
  const sizes = model.sizes.map((size: unknown) => {
    if (
      typeof size !== "object" ||
      size === null ||
      !("label" in size) ||
      typeof size.label !== "string" ||
      !("stock" in size) ||
      typeof size.stock !== "number"
    ) {
      throw new Error("El servidor respondió con una talla inválida.");
    }
    return { label: size.label, stock: size.stock };
  });
  return {
    id: model.id,
    brand: model.brand,
    name: model.name,
    description: model.description,
    imageUrl: model.imageUrl,
    price: model.price,
    availability: model.availability,
    active: model.active,
    sizes,
  };
}

function parseOwnerOrder(value: unknown): OwnerOrder {
  if (typeof value !== "object" || value === null) {
    throw new Error("El servidor respondió con un pedido inválido.");
  }
  const order = value as Record<string, unknown>;
  if (
    typeof order.id !== "number" ||
    typeof order.customerName !== "string" ||
    typeof order.customerEmail !== "string" ||
    (order.operation !== "COMPRA_TOTAL" && order.operation !== "APARTADO") ||
    (order.status !== "PENDIENTE" &&
      order.status !== "EN_PREPARACION" &&
      order.status !== "LISTO_PARA_ENTREGA" &&
      order.status !== "COMPLETADO") ||
    typeof order.total !== "string" ||
    typeof order.paid !== "string" ||
    typeof order.balance !== "string" ||
    typeof order.createdAt !== "string" ||
    !Array.isArray(order.items) ||
    !Array.isArray(order.payments)
  ) {
    throw new Error("El servidor respondió con un pedido inválido.");
  }
  const items = order.items.map((value: unknown) => {
    if (typeof value !== "object" || value === null) {
      throw new Error("El servidor respondió con un artículo de pedido inválido.");
    }
    const item = value as Record<string, unknown>;
    if (
      typeof item.brand !== "string" ||
      typeof item.model !== "string" ||
      typeof item.size !== "string" ||
      typeof item.quantity !== "number" ||
      typeof item.unitPrice !== "string"
    ) {
      throw new Error("El servidor respondió con un artículo de pedido inválido.");
    }
    return {
      brand: item.brand,
      model: item.model,
      size: item.size,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
    };
  });
  const payments = order.payments.map((value: unknown) => {
    if (typeof value !== "object" || value === null) {
      throw new Error("El servidor respondió con un pago inválido.");
    }
    const payment = value as Record<string, unknown>;
    if (
      !isPaymentMethod(payment.method) ||
      !isPaymentConcept(payment.concept) ||
      typeof payment.amount !== "string" ||
      typeof payment.createdAt !== "string"
    ) {
      throw new Error("El servidor respondió con un pago inválido.");
    }
    return {
      method: payment.method,
      concept: payment.concept,
      amount: payment.amount,
      createdAt: payment.createdAt,
    };
  });
  return {
    id: order.id,
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    operation: order.operation,
    status: order.status,
    total: order.total,
    paid: order.paid,
    balance: order.balance,
    createdAt: order.createdAt,
    items,
    payments,
  };
}

function isPaymentMethod(
  value: unknown,
): value is OwnerOrder["payments"][number]["method"] {
  return value === "SIMULADO" || value === "EFECTIVO";
}

function isPaymentConcept(
  value: unknown,
): value is OwnerOrder["payments"][number]["concept"] {
  return (
    value === "ANTICIPO_50" ||
    value === "LIQUIDACION" ||
    value === "PAGO_COMPLETO"
  );
}

function parseReservation(value: unknown): CustomerReservation {
  if (typeof value !== "object" || value === null) {
    throw new Error("El servidor respondió con un apartado inválido.");
  }
  const reservation = value as Record<string, unknown>;
  if (
    typeof reservation.id !== "number" ||
    (reservation.status !== "PENDIENTE" &&
      reservation.status !== "EN_PREPARACION" &&
      reservation.status !== "LISTO_PARA_ENTREGA" &&
      reservation.status !== "COMPLETADO") ||
    typeof reservation.total !== "string" ||
    typeof reservation.paid !== "string" ||
    typeof reservation.balance !== "string" ||
    typeof reservation.createdAt !== "string" ||
    !Array.isArray(reservation.items)
  ) {
    throw new Error("El servidor respondió con un apartado inválido.");
  }

  return {
    id: reservation.id,
    status: reservation.status,
    total: reservation.total,
    paid: reservation.paid,
    balance: reservation.balance,
    createdAt: reservation.createdAt,
    items: reservation.items.map(parseReservationItem),
  };
}

function parseReservationItem(value: unknown): CustomerReservation["items"][number] {
  if (typeof value !== "object" || value === null) {
    throw new Error("El servidor respondió con un tenis apartado inválido.");
  }
  const item = value as Record<string, unknown>;
  if (
    typeof item.brand !== "string" ||
    typeof item.model !== "string" ||
    typeof item.size !== "string" ||
    typeof item.quantity !== "number" ||
    typeof item.unitPrice !== "string"
  ) {
    throw new Error("El servidor respondió con un tenis apartado inválido.");
  }
  return {
    brand: item.brand,
    model: item.model,
    size: item.size,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
  };
}

function readApiError(value: unknown, fallback: string): string {
  if (
    typeof value === "object" &&
    value !== null &&
    "error" in value &&
    typeof value.error === "string"
  ) {
    return value.error;
  }
  return fallback;
}

function parseCatalogProduct(value: unknown): CatalogProduct {
  if (typeof value !== "object" || value === null) {
    throw new Error("El servidor respondió con un producto inválido.");
  }

  const product = value as Record<string, unknown>;
  if (
    typeof product.id !== "number" ||
    typeof product.brand !== "string" ||
    typeof product.name !== "string" ||
    (product.description !== null && typeof product.description !== "string") ||
    (product.imageUrl !== null && typeof product.imageUrl !== "string") ||
    typeof product.price !== "string" ||
    (product.availability !== "EN_STOCK" &&
      product.availability !== "SOBRE_PEDIDO") ||
    !Array.isArray(product.sizes)
  ) {
    throw new Error("El servidor respondió con un producto inválido.");
  }

  return {
    id: product.id,
    brand: product.brand,
    name: product.name,
    description: product.description,
    imageUrl: product.imageUrl,
    price: product.price,
    availability: product.availability,
    sizes: product.sizes.map(parseCatalogSize),
  };
}

function parseCatalogSize(value: unknown): CatalogSize {
  if (typeof value !== "object" || value === null) {
    throw new Error("El servidor respondió con una talla inválida.");
  }

  const size = value as Record<string, unknown>;
  if (
    typeof size.id !== "number" ||
    typeof size.inventorySizeId !== "number" ||
    typeof size.label !== "string" ||
    typeof size.stock !== "number"
  ) {
    throw new Error("El servidor respondió con una talla inválida.");
  }

  return {
    id: size.id,
    inventorySizeId: size.inventorySizeId,
    label: size.label,
    stock: size.stock,
  };
}
