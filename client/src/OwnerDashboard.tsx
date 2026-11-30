import { useEffect, useState } from "react";
import {
  createOwnerModel,
  getOwnerModels,
  getOwnerOrders,
  updateOwnerInventory,
  updateOwnerModel,
  updateOwnerOrderStatus,
  type NewOwnerModelInput,
  type OrderStatus,
  type OwnerModel,
  type OwnerModelInput,
  type OwnerOrder,
  type OwnerUser,
} from "./api";

type OwnerTab = "models" | "orders";

const statusLabels: Record<OrderStatus, string> = {
  PENDIENTE: "Pendiente",
  EN_PREPARACION: "En preparación",
  LISTO_PARA_ENTREGA: "Listo para entrega",
  COMPLETADO: "Completado",
};

const nextOrderStatus: Record<OrderStatus, OrderStatus | null> = {
  PENDIENTE: "EN_PREPARACION",
  EN_PREPARACION: "LISTO_PARA_ENTREGA",
  LISTO_PARA_ENTREGA: "COMPLETADO",
  COMPLETADO: null,
};

const paymentConceptLabels: Record<
  OwnerOrder["payments"][number]["concept"],
  string
> = {
  ANTICIPO_50: "Anticipo 50 %",
  LIQUIDACION: "Liquidación",
  PAGO_COMPLETO: "Pago completo",
};

function formatCurrency(value: string): string {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
  }).format(Number(value));
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

function OwnerDashboard({
  owner,
  logoutError,
  onLogout,
}: {
  owner: OwnerUser;
  logoutError: string | null;
  onLogout: () => Promise<void>;
}) {
  const [tab, setTab] = useState<OwnerTab>("models");
  const [models, setModels] = useState<OwnerModel[]>([]);
  const [orders, setOrders] = useState<OwnerOrder[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  async function loadModels() {
    setLoading(true);
    setLoadError(null);
    try {
      setModels(await getOwnerModels());
    } catch (error: unknown) {
      setLoadError(errorMessage(error, "No se pudieron cargar los modelos."));
    } finally {
      setLoading(false);
    }
  }

  async function loadOrders() {
    setLoading(true);
    setLoadError(null);
    try {
      setOrders(await getOwnerOrders());
    } catch (error: unknown) {
      setLoadError(errorMessage(error, "No se pudieron cargar los pedidos."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (tab === "models") {
      void loadModels();
    } else {
      void loadOrders();
    }
  }, [tab]);

  return (
    <section
      className="owner-dashboard"
      id="administracion"
      aria-labelledby="owner-title"
    >
      <div className="owner-heading">
        <div>
          <p className="eyebrow">Administración privada</p>
          <h2 id="owner-title">Hola, {owner.name}</h2>
          <p>Gestiona los modelos, las existencias y el avance de los pedidos.</p>
        </div>
        <button className="secondary-button" type="button" onClick={onLogout}>
          Cerrar sesión de dueño
        </button>
      </div>
      {logoutError && (
        <p className="owner-form-error" role="alert">{logoutError}</p>
      )}

      <div className="owner-tabs" role="group" aria-label="Sección administrativa">
        <button
          type="button"
          aria-pressed={tab === "models"}
          onClick={() => setTab("models")}
        >
          Modelos e inventario
        </button>
        <button
          type="button"
          aria-pressed={tab === "orders"}
          onClick={() => setTab("orders")}
        >
          Pedidos
        </button>
      </div>

      {loadError && (
        <div className="owner-message owner-message--error" role="alert">
          <p>{loadError}</p>
          <button
            className="secondary-button"
            type="button"
            onClick={() => {
              if (tab === "models") {
                void loadModels();
              } else {
                void loadOrders();
              }
            }}
          >
            Reintentar
          </button>
        </div>
      )}

      {tab === "models" ? (
        <>
          <NewModelForm onCreated={loadModels} />
          {loading ? (
            <p className="owner-message" role="status">
              Cargando modelos…
            </p>
          ) : !loadError && models.length === 0 ? (
            <p className="owner-message">Todavía no hay modelos registrados.</p>
          ) : (
            <div className="owner-model-list">
              {models.map((model) => (
                <OwnerModelCard
                  key={model.id}
                  model={model}
                  onSaved={loadModels}
                />
              ))}
            </div>
          )}
        </>
      ) : loading ? (
        <p className="owner-message" role="status">
          Cargando pedidos…
        </p>
      ) : !loadError && orders.length === 0 ? (
        <p className="owner-message">Aún no hay pedidos registrados.</p>
      ) : (
        <div className="owner-order-list">
          {orders.map((order) => (
            <OwnerOrderCard
              key={order.id}
              order={order}
              onUpdated={loadOrders}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function NewModelForm({ onCreated }: { onCreated: () => Promise<void> }) {
  const [brand, setBrand] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [price, setPrice] = useState("");
  const [availability, setAvailability] =
    useState<OwnerModelInput["availability"]>("EN_STOCK");
  const [sizes, setSizes] = useState<{ label: string; stock: number }[]>([]);
  const [sizeLabel, setSizeLabel] = useState("");
  const [sizeStock, setSizeStock] = useState("0");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function addSize() {
    const label = sizeLabel.trim();
    const stock = Number(sizeStock);
    if (
      !label ||
      label.length > 10 ||
      !Number.isSafeInteger(stock) ||
      stock < 0 ||
      stock > 2_147_483_647 ||
      sizes.some((size) => size.label.toLocaleLowerCase() === label.toLocaleLowerCase())
    ) {
      setError("Revisa la talla, la existencia y que no esté repetida.");
      return;
    }
    setError(null);
    setSizes((current) => [...current, { label, stock }]);
    setSizeLabel("");
    setSizeStock("0");
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const input: NewOwnerModelInput = {
        brand: brand.trim(),
        name: name.trim(),
        description: description.trim() || null,
        imageUrl: imageUrl.trim() || null,
        price: price.trim(),
        availability,
        sizes,
      };
      await createOwnerModel(input);
      setBrand("");
      setName("");
      setDescription("");
      setImageUrl("");
      setPrice("");
      setAvailability("EN_STOCK");
      setSizes([]);
      setNotice("Modelo registrado. Las existencias iniciales quedaron trazadas.");
      await onCreated();
    } catch (submitError: unknown) {
      setError(errorMessage(submitError, "No se pudo registrar el modelo."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="owner-form" onSubmit={handleSubmit}>
      <div className="owner-form-heading">
        <h3>Agregar modelo</h3>
        <p>El stock se administra por cada combinación de modelo y talla.</p>
      </div>
      {error && <p className="owner-form-error" role="alert">{error}</p>}
      {notice && <p className="owner-form-notice" role="status">{notice}</p>}
      <div className="owner-fields">
        <label>
          Marca
          <input
            required
            maxLength={80}
            value={brand}
            onChange={(event) => setBrand(event.target.value)}
          />
        </label>
        <label>
          Modelo
          <input
            required
            maxLength={120}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <label>
          Precio (MXN)
          <input
            type="number"
            min="0"
            max="99999999.99"
            step="0.01"
            required
            value={price}
            onChange={(event) => setPrice(event.target.value)}
          />
        </label>
        <label>
          Disponibilidad
          <select
            value={availability}
            onChange={(event) =>
              setAvailability(event.target.value as OwnerModelInput["availability"])
            }
          >
            <option value="EN_STOCK">En stock</option>
            <option value="SOBRE_PEDIDO">Sobre pedido</option>
          </select>
        </label>
        <label className="owner-field-wide">
          Descripción
          <textarea
            maxLength={2500}
            rows={2}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </label>
        <label className="owner-field-wide">
          Imagen (ruta dentro de /productos/)
          <input
            type="text"
            maxLength={500}
            placeholder="/productos/tenis-modelo.jpg"
            value={imageUrl}
            onChange={(event) => setImageUrl(event.target.value)}
          />
        </label>
      </div>
      <div className="owner-size-entry">
        <label>
          Talla
          <input
            maxLength={10}
            value={sizeLabel}
            onChange={(event) => setSizeLabel(event.target.value)}
          />
        </label>
        <label>
          Stock inicial
          <input
            type="number"
            min="0"
            max="2147483647"
            step="1"
            value={sizeStock}
            onChange={(event) => setSizeStock(event.target.value)}
          />
        </label>
        <button className="secondary-button" type="button" onClick={addSize}>
          Agregar talla
        </button>
      </div>
      {sizes.length > 0 && (
        <ul className="owner-size-chips" aria-label="Tallas agregadas">
          {sizes.map((size) => (
            <li key={size.label}>
              Talla {size.label} · {size.stock} pares
              <button
                type="button"
                aria-label={`Quitar talla ${size.label}`}
                onClick={() =>
                  setSizes((current) =>
                    current.filter((entry) => entry.label !== size.label),
                  )
                }
              >
                Quitar
              </button>
            </li>
          ))}
        </ul>
      )}
      <button className="checkout-button owner-submit" type="submit" disabled={busy}>
        {busy ? "Guardando…" : "Guardar modelo"}
      </button>
    </form>
  );
}

function OwnerModelCard({
  model,
  onSaved,
}: {
  model: OwnerModel;
  onSaved: () => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [brand, setBrand] = useState(model.brand);
  const [name, setName] = useState(model.name);
  const [description, setDescription] = useState(model.description ?? "");
  const [imageUrl, setImageUrl] = useState(model.imageUrl ?? "");
  const [price, setPrice] = useState(model.price);
  const [availability, setAvailability] =
    useState<OwnerModelInput["availability"]>(model.availability);
  const [active, setActive] = useState(model.active);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sizeLabel, setSizeLabel] = useState("");
  const [sizeStock, setSizeStock] = useState("0");
  const [sizeBusy, setSizeBusy] = useState(false);

  async function saveModel(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await updateOwnerModel(model.id, {
        brand: brand.trim(),
        name: name.trim(),
        description: description.trim() || null,
        imageUrl: imageUrl.trim() || null,
        price: price.trim(),
        availability,
        active,
      });
      setEditing(false);
      await onSaved();
    } catch (saveError: unknown) {
      setError(errorMessage(saveError, "No se pudieron guardar los cambios."));
    } finally {
      setBusy(false);
    }
  }

  async function saveSize(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const label = sizeLabel.trim();
    if (
      model.sizes.some(
        (size) => size.label.toLocaleLowerCase() === label.toLocaleLowerCase(),
      )
    ) {
      setError("Esa talla ya existe. Actualiza su existencia en la lista.");
      return;
    }
    setSizeBusy(true);
    setError(null);
    try {
      await updateOwnerInventory(model.id, {
        label,
        stock: Number(sizeStock),
      });
      setSizeLabel("");
      setSizeStock("0");
      await onSaved();
    } catch (saveError: unknown) {
      setError(errorMessage(saveError, "No se pudo actualizar la existencia."));
    } finally {
      setSizeBusy(false);
    }
  }

  async function toggleActive() {
    setBusy(true);
    setError(null);
    try {
      await updateOwnerModel(model.id, {
        brand: model.brand,
        name: model.name,
        description: model.description,
        imageUrl: model.imageUrl,
        price: model.price,
        availability: model.availability,
        active: !model.active,
      });
      await onSaved();
    } catch (saveError: unknown) {
      setError(errorMessage(saveError, "No se pudo actualizar el modelo."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className={`owner-model-card${model.active ? "" : " owner-model-card--inactive"}`}>
      <div className="owner-model-heading">
        <div>
          <p className="product-brand">{model.brand}</p>
          <h3>{model.name}</h3>
          <p>{formatCurrency(model.price)} · {model.availability === "EN_STOCK" ? "En stock" : "Sobre pedido"}</p>
        </div>
        <span className={`owner-active-label${model.active ? "" : " owner-active-label--off"}`}>
          {model.active ? "Visible" : "Oculto"}
        </span>
      </div>

      {error && <p className="owner-form-error" role="alert">{error}</p>}
      <div className="owner-size-list">
        <h4>Existencias por talla</h4>
        {model.sizes.length === 0 ? (
          <p>No hay tallas registradas.</p>
        ) : (
          model.sizes.map((size) => (
            <OwnerStockForm
              key={size.label}
              modelId={model.id}
              label={size.label}
              stock={size.stock}
              onSaved={onSaved}
              onError={setError}
            />
          ))
        )}
      </div>

      <form className="owner-size-entry owner-size-entry--existing" onSubmit={saveSize}>
        <label>
          Nueva talla
          <input
            required
            maxLength={10}
            value={sizeLabel}
            onChange={(event) => setSizeLabel(event.target.value)}
          />
        </label>
        <label>
          Stock inicial
          <input
            type="number"
            min="0"
            max="2147483647"
            step="1"
            required
            value={sizeStock}
            onChange={(event) => setSizeStock(event.target.value)}
          />
        </label>
        <button className="secondary-button" type="submit" disabled={sizeBusy}>
          {sizeBusy ? "Guardando…" : "Agregar talla"}
        </button>
      </form>

      {editing && (
        <form className="owner-edit-form" onSubmit={saveModel}>
          <div className="owner-fields">
            <label>
              Marca
              <input required maxLength={80} value={brand} onChange={(event) => setBrand(event.target.value)} />
            </label>
            <label>
              Modelo
              <input required maxLength={120} value={name} onChange={(event) => setName(event.target.value)} />
            </label>
            <label>
              Precio (MXN)
              <input type="number" min="0" max="99999999.99" step="0.01" required value={price} onChange={(event) => setPrice(event.target.value)} />
            </label>
            <label>
              Disponibilidad
              <select value={availability} onChange={(event) => setAvailability(event.target.value as OwnerModelInput["availability"])}>
                <option value="EN_STOCK">En stock</option>
                <option value="SOBRE_PEDIDO">Sobre pedido</option>
              </select>
            </label>
            <label className="owner-field-wide">
              Descripción
              <textarea rows={2} maxLength={2500} value={description} onChange={(event) => setDescription(event.target.value)} />
            </label>
            <label className="owner-field-wide">
              Imagen (ruta dentro de /productos/)
              <input maxLength={500} value={imageUrl} onChange={(event) => setImageUrl(event.target.value)} />
            </label>
            <label className="owner-active-toggle">
              <input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} />
              Mostrar este modelo en el catálogo
            </label>
          </div>
          <div className="owner-card-actions">
            <button className="checkout-button" type="submit" disabled={busy}>
              {busy ? "Guardando…" : "Guardar cambios"}
            </button>
            <button className="secondary-button" type="button" onClick={() => setEditing(false)}>
              Cancelar
            </button>
          </div>
        </form>
      )}

      <div className="owner-card-actions">
        <button className="secondary-button" type="button" onClick={() => setEditing((current) => !current)}>
          {editing ? "Cerrar edición" : "Editar modelo"}
        </button>
        <button className="secondary-button" type="button" disabled={busy} onClick={toggleActive}>
          {model.active ? "Ocultar del catálogo" : "Publicar en catálogo"}
        </button>
      </div>
    </article>
  );
}

function OwnerStockForm({
  modelId,
  label,
  stock,
  onSaved,
  onError,
}: {
  modelId: number;
  label: string;
  stock: number;
  onSaved: () => Promise<void>;
  onError: (message: string | null) => void;
}) {
  const [value, setValue] = useState(String(stock));
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(false);

  useEffect(() => {
    setValue(String(stock));
  }, [stock]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setNotice(false);
    onError(null);
    try {
      await updateOwnerInventory(modelId, { label, stock: Number(value) });
      setNotice(true);
      await onSaved();
    } catch (error: unknown) {
      onError(errorMessage(error, "No se pudo actualizar la existencia."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="owner-stock-row" onSubmit={handleSubmit}>
      <label>
        Talla {label}
        <input
          aria-label={`Existencia de talla ${label}`}
          type="number"
          min="0"
          max="2147483647"
          step="1"
          required
          value={value}
          onChange={(event) => {
            setNotice(false);
            setValue(event.target.value);
          }}
        />
      </label>
      <span className="owner-stock-current">{stock} pares</span>
      <button className="secondary-button" type="submit" disabled={busy || Number(value) === stock}>
        {busy ? "Guardando…" : "Actualizar"}
      </button>
      {notice && <span className="owner-form-notice" role="status">Guardado</span>}
    </form>
  );
}

function OwnerOrderCard({
  order,
  onUpdated,
}: {
  order: OwnerOrder;
  onUpdated: () => Promise<void>;
}) {
  const nextStatus = nextOrderStatus[order.status];
  const unpaid = Number(order.balance) > 0;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function advanceOrder() {
    if (!nextStatus) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await updateOwnerOrderStatus(order.id, nextStatus);
      await onUpdated();
    } catch (updateError: unknown) {
      setError(errorMessage(updateError, "No se pudo actualizar el pedido."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="owner-order-card">
      <div className="owner-order-heading">
        <div>
          <h3>Pedido #{order.id}</h3>
          <p>{order.operation === "APARTADO" ? "Apartado" : "Compra total"}</p>
          <p>{order.customerName} · {order.customerEmail}</p>
          <p>{new Date(order.createdAt).toLocaleString("es-MX")}</p>
        </div>
        <span className="reservation-status">{statusLabels[order.status]}</span>
      </div>
      <dl className="owner-order-totals">
        <div><dt>Total</dt><dd>{formatCurrency(order.total)}</dd></div>
        <div><dt>Pagado</dt><dd>{formatCurrency(order.paid)}</dd></div>
        <div><dt>Saldo</dt><dd>{formatCurrency(order.balance)}</dd></div>
      </dl>
      <div className="owner-order-detail">
        <h4>Artículos</h4>
        <ul>
          {order.items.map((item, index) => (
            <li key={`${order.id}-${item.model}-${item.size}-${index}`}>
              <span>{item.brand} {item.model} · talla {item.size} · {item.quantity} par(es)</span>
              <span>{formatCurrency(item.unitPrice)} c/u</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="owner-order-detail">
        <h4>Pagos registrados</h4>
        {order.payments.length === 0 ? (
          <p>No hay pagos registrados.</p>
        ) : (
          <ul>
            {order.payments.map((payment, index) => (
              <li key={`${order.id}-${payment.concept}-${index}`}>
                <span>
                  {paymentConceptLabels[payment.concept]} · {payment.method === "SIMULADO" ? "Simulado" : "Efectivo"}
                </span>
                <span>{formatCurrency(payment.amount)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      {error && <p className="owner-form-error" role="alert">{error}</p>}
      {nextStatus && (
        <div className="owner-order-action">
          {nextStatus === "COMPLETADO" && unpaid && (
            <p>El pedido solo se completa cuando el saldo haya sido liquidado.</p>
          )}
          <button
            className="secondary-button"
            type="button"
            disabled={busy || (nextStatus === "COMPLETADO" && unpaid)}
            onClick={advanceOrder}
          >
            {busy ? "Actualizando…" : `Avanzar a ${statusLabels[nextStatus]}`}
          </button>
        </div>
      )}
    </article>
  );
}

export default OwnerDashboard;
