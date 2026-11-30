import { useEffect, useRef, useState } from "react";
import {
  checkApiHealth,
  getCatalog,
  getCurrentUser,
  getCustomerReservations,
  loginCustomer,
  loginOwner,
  logoutCustomer,
  registerCustomer,
  submitOrder,
  type CatalogProduct,
  type CatalogSize,
  type CustomerUser,
  type CustomerReservation,
  type OrderReceipt,
  type OwnerUser,
} from "./api";
import OwnerDashboard from "./OwnerDashboard";

type ConnectionState = "checking" | "connected" | "unavailable";

const connectionLabels: Record<ConnectionState, string> = {
  checking: "Comprobando servidor",
  connected: "Sistema en línea",
  unavailable: "Servidor no disponible",
};

interface CartItem {
  inventorySizeId: number;
  productId: number;
  brand: string;
  name: string;
  size: string;
  price: string;
  availability: CatalogProduct["availability"];
  stock: number;
  quantity: number;
}

type AuthView = "register" | "login";

const reservationStatusLabels: Record<CustomerReservation["status"], string> = {
  PENDIENTE: "Pendiente",
  EN_PREPARACION: "En preparación",
  LISTO_PARA_ENTREGA: "Listo para entrega",
  COMPLETADO: "Completado",
};

function formatCurrency(value: string | number): string {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
  }).format(Number(value));
}

function App() {
  const [connection, setConnection] = useState<ConnectionState>("checking");
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [selectedBrand, setSelectedBrand] = useState("");
  const [selectedSize, setSelectedSize] = useState("");
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [customer, setCustomer] = useState<CustomerUser | null>(null);
  const [reservations, setReservations] = useState<CustomerReservation[]>([]);
  const [reservationsLoading, setReservationsLoading] = useState(false);
  const [reservationsError, setReservationsError] = useState<string | null>(null);
  const [authView, setAuthView] = useState<AuthView>("register");
  const [owner, setOwner] = useState<OwnerUser | null>(null);
  const [ownerLoginOpen, setOwnerLoginOpen] = useState(false);
  const [ownerEmail, setOwnerEmail] = useState("");
  const [ownerPassword, setOwnerPassword] = useState("");
  const [ownerLoginError, setOwnerLoginError] = useState<string | null>(null);
  const [ownerActionError, setOwnerActionError] = useState<string | null>(null);
  const [ownerLoginBusy, setOwnerLoginBusy] = useState(false);
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [customerLoading, setCustomerLoading] = useState(true);
  const [formBusy, setFormBusy] = useState(false);
  const [orderBusy, setOrderBusy] = useState(false);
  const [orderOperation, setOrderOperation] =
    useState<OrderReceipt["operation"]>("APARTADO");
  const [orderReceipt, setOrderReceipt] = useState<OrderReceipt | null>(null);
  const [cartError, setCartError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  function loadCatalog() {
    setCatalogLoading(true);
    setCatalogError(null);

    getCatalog()
      .then(setProducts)
      .catch((error: unknown) => {
        setCatalogError(
          error instanceof Error
            ? error.message
            : "Ocurrió un error al cargar el catálogo.",
        );
      })
      .finally(() => setCatalogLoading(false));
  }

  function loadReservations() {
    setReservationsLoading(true);
    setReservationsError(null);
    getCustomerReservations()
      .then(setReservations)
      .catch((error: unknown) => {
        setReservationsError(
          error instanceof Error
            ? error.message
            : "No se pudieron cargar tus apartados.",
        );
      })
      .finally(() => setReservationsLoading(false));
  }

  useEffect(() => {
    let isMounted = true;

    checkApiHealth()
      .then(() => {
        if (isMounted) {
          setConnection("connected");
        }
      })
      .catch(() => {
        if (isMounted) {
          setConnection("unavailable");
        }
      });

    getCatalog()
      .then((catalogProducts) => {
        if (isMounted) {
          setProducts(catalogProducts);
          setCatalogError(null);
        }
      })
      .catch((error: unknown) => {
        if (isMounted) {
          setCatalogError(
            error instanceof Error
              ? error.message
              : "Ocurrió un error al cargar el catálogo.",
          );
        }
      })
      .finally(() => {
        if (isMounted) {
          setCatalogLoading(false);
        }
      });

    getCurrentUser()
      .then((currentUser) => {
        if (isMounted) {
          if (currentUser?.role === "CLIENTE") {
            setCustomer(currentUser);
            loadReservations();
          } else if (currentUser?.role === "ADMINISTRADOR") {
            setOwner(currentUser);
          }
        }
      })
      .catch(() => {
        if (isMounted) {
          setCartError("No se pudo comprobar la sesión. Puedes iniciar sesión de nuevo.");
        }
      })
      .finally(() => {
        if (isMounted) {
          setCustomerLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const brands = Array.from(new Set(products.map((product) => product.brand))).sort();
  const sizes = Array.from(
    new Set(products.flatMap((product) => product.sizes.map((size) => size.label))),
  ).sort((first, second) => first.localeCompare(second, "es", { numeric: true }));
  const visibleProducts = products.filter((product) => {
    const searchMatches = `${product.brand} ${product.name}`
      .toLocaleLowerCase()
      .includes(search.trim().toLocaleLowerCase());
    const brandMatches = !selectedBrand || product.brand === selectedBrand;
    const sizeMatches =
      !selectedSize || product.sizes.some((size) => size.label === selectedSize);

    return searchMatches && brandMatches && sizeMatches;
  });
  const cartCount = cartItems.reduce((total, item) => total + item.quantity, 0);
  const cartTotal = cartItems.reduce(
    (total, item) => total + Number(item.price) * item.quantity,
    0,
  );

  function addToCart(product: CatalogProduct, size: CatalogSize) {
    setCartError(null);
    setOrderReceipt(null);
    const existingItem = cartItems.find(
      (item) => item.inventorySizeId === size.inventorySizeId,
    );
    const maximum =
      product.availability === "EN_STOCK" ? size.stock : 10;

    if (existingItem && existingItem.quantity >= maximum) {
      setCartError(
        product.availability === "EN_STOCK"
          ? "Ya agregaste todas las unidades disponibles de esa talla."
          : "El máximo es 10 pares por talla en una sola solicitud.",
      );
      return;
    }

    setCartItems((currentItems) => {
      const existing = currentItems.find(
        (item) => item.inventorySizeId === size.inventorySizeId,
      );

      if (existing) {
        return currentItems.map((item) =>
          item.inventorySizeId === size.inventorySizeId
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      }

      return [
        ...currentItems,
        {
          inventorySizeId: size.inventorySizeId,
          productId: product.id,
          brand: product.brand,
          name: product.name,
          size: size.label,
          price: product.price,
          availability: product.availability,
          stock: size.stock,
          quantity: 1,
        },
      ];
    });
    setCartOpen(true);
  }

  function changeCartQuantity(inventorySizeId: number, quantity: number) {
    setCartItems((currentItems) =>
      currentItems
        .map((item) =>
          item.inventorySizeId === inventorySizeId
            ? { ...item, quantity }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }

  async function handleCustomerSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormBusy(true);
    setCartError(null);

    try {
      const signedInCustomer =
        authView === "register"
          ? await registerCustomer({
              name: authName,
              email: authEmail,
              password: authPassword,
            })
          : await loginCustomer({
              email: authEmail,
              password: authPassword,
            });
      setCustomer(signedInCustomer);
      setOwner(null);
      setAuthPassword("");
      loadReservations();
    } catch (error: unknown) {
      setCartError(
        error instanceof Error ? error.message : "No se pudo validar la cuenta.",
      );
    } finally {
      setFormBusy(false);
    }
  }

  async function handleOrderSubmit() {
    setOrderBusy(true);
    setCartError(null);

    try {
      const receipt = await submitOrder(
        orderOperation,
        cartItems.map((item) => ({
          inventorySizeId: item.inventorySizeId,
          quantity: item.quantity,
        })),
      );
      setOrderReceipt(receipt);
      setCartItems([]);
      loadCatalog();
      if (orderOperation === "APARTADO") {
        loadReservations();
      }
    } catch (error: unknown) {
      setCartError(
        error instanceof Error ? error.message : "No se pudo registrar el pedido.",
      );
    } finally {
      setOrderBusy(false);
    }
  }

  async function handleLogout() {
    setCartError(null);
    try {
      await logoutCustomer();
      setCustomer(null);
      setOwner(null);
      setReservations([]);
      setReservationsError(null);
      setAuthView("login");
    } catch (error: unknown) {
      setCartError(
        error instanceof Error ? error.message : "No se pudo cerrar la sesión.",
      );
    }
  }

  async function handleOwnerLogout() {
    setOwnerActionError(null);
    try {
      await logoutCustomer();
      setOwner(null);
      setOwnerLoginError(null);
    } catch (error: unknown) {
      setOwnerActionError(
        error instanceof Error ? error.message : "No se pudo cerrar la sesión de dueño.",
      );
    }
  }

  useEffect(() => {
    const dialogOpen = cartOpen || ownerLoginOpen;
    if (!dialogOpen) {
      return;
    }

    const previouslyFocused = document.activeElement;
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setCartOpen(false);
        setOwnerLoginOpen(false);
        return;
      }

      if (event.key !== "Tab") {
        return;
      }

      const focusableElements =
        dialogRef.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled])',
        );
      const firstElement = focusableElements?.[0];
      const lastElement = focusableElements?.[focusableElements.length - 1];

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement?.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement?.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      if (previouslyFocused instanceof HTMLElement) {
        previouslyFocused.focus();
      }
    };
  }, [cartOpen, ownerLoginOpen]);

  return (
    <div className="site-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="El buen tenis, inicio">
          <img className="brand-logo" src="/logo.jpg" alt="El buen tenis" />
        </a>

        <nav className="main-nav" aria-label="Navegación principal">
          <a href="#catalogo">Catálogo</a>
          {!owner && (
            <a
              href="#apartados"
              onClick={() => {
                if (customer) {
                  loadReservations();
                }
              }}
            >
              Apartados
            </a>
          )}
        </nav>

        <div className="topbar-actions">
          <span className={`connection connection--${connection}`} role="status">
            <span className="connection-dot" aria-hidden="true" />
            {connectionLabels[connection]}
          </span>
          <button
            className="cart-button"
            type="button"
            onClick={() => {
              setOwnerLoginOpen(false);
              setCartOpen(true);
            }}
            aria-haspopup="dialog"
            aria-expanded={cartOpen}
            aria-label={`Abrir carrito, ${cartCount} productos`}
          >
            Carrito <span className="cart-count">{cartCount}</span>
          </button>
          {owner ? (
            <a className="owner-access-link" href="#administracion">
              Administración
            </a>
          ) : (
            <button
              className="owner-access-link"
              type="button"
              aria-haspopup="dialog"
              aria-expanded={ownerLoginOpen}
              onClick={() => {
                setCartOpen(false);
                setOwnerLoginError(null);
                setOwnerLoginOpen(true);
              }}
            >
              Entrar como dueño
            </button>
          )}
        </div>
      </header>

      <main>
        <section className="welcome" aria-labelledby="welcome-title">
          <p className="eyebrow">Sistema de pedidos y apartados</p>
          <h1 id="welcome-title">Encuentra tu próximo par.</h1>
          <p>
            Consulta los modelos y las tallas que tenemos disponibles.
            Encuentra tu próximo par en El buen tenis.
          </p>
          <a className="primary-link" href="#catalogo">
            Ir al catálogo
          </a>
        </section>

        <section className="catalog-section" id="catalogo" aria-labelledby="catalog-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">El buen tenis</p>
              <h2 id="catalog-title">Catálogo</h2>
            </div>
            <p className="catalog-intro">
              Busca por marca, modelo o talla.
            </p>
          </div>

          <div className="catalog-tools" aria-label="Filtros del catálogo">
            <label className="search-field">
              <span className="sr-only">Buscar marca o modelo</span>
              <input
                type="search"
                placeholder="Buscar marca o modelo"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>
            <label className="filter-field">
              <span className="sr-only">Filtrar por marca</span>
              <select
                value={selectedBrand}
                onChange={(event) => setSelectedBrand(event.target.value)}
              >
                <option value="">Todas las marcas</option>
                {brands.map((brand) => (
                  <option key={brand} value={brand}>
                    {brand}
                  </option>
                ))}
              </select>
            </label>
            <label className="filter-field">
              <span className="sr-only">Filtrar por talla</span>
              <select
                value={selectedSize}
                onChange={(event) => setSelectedSize(event.target.value)}
              >
                <option value="">Todas las tallas</option>
                {sizes.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {catalogLoading ? (
            <div className="catalog-message" role="status">
              Cargando catálogo…
            </div>
          ) : catalogError ? (
            <div className="catalog-message catalog-message--error" role="alert">
              <p>{catalogError}</p>
              <button className="secondary-button" type="button" onClick={loadCatalog}>
                Reintentar
              </button>
            </div>
          ) : visibleProducts.length === 0 ? (
            <div className="catalog-empty" role="status">
              <h3>
                {products.length === 0
                  ? "Todavía no hay modelos en el catálogo"
                  : "No encontramos modelos con esos filtros"}
              </h3>
              <p>
                {products.length === 0
                  ? "Cuando agregues modelos y tallas en MySQL, aparecerán aquí."
                  : "Prueba con otra búsqueda, marca o talla."}
              </p>
            </div>
          ) : (
            <div className="product-grid" aria-live="polite">
              {visibleProducts.map((product) => (
                <article className="product-card" key={product.id}>
                  <div className="product-card-art" aria-hidden="true">
                    <img
                      src={product.imageUrl ?? "/logo.jpg"}
                      alt=""
                      onError={(event) => {
                        event.currentTarget.onerror = null;
                        event.currentTarget.src = "/logo.jpg";
                      }}
                    />
                  </div>
                  <div className="product-card-content">
                    <p className="product-brand">{product.brand}</p>
                    <h3>{product.name}</h3>
                    {product.description && <p className="product-description">{product.description}</p>}
                    <p className="product-price">
                      {new Intl.NumberFormat("es-MX", {
                        style: "currency",
                        currency: "MXN",
                      }).format(Number(product.price))}
                    </p>
                    <span
                      className={`availability availability--${product.availability.toLowerCase()}`}
                    >
                      {product.availability === "EN_STOCK" ? "En stock" : "Sobre pedido"}
                    </span>
                    <div className="product-sizes">
                      <span className="product-sizes-label">Tallas:</span>
                      {product.sizes.length > 0 ? (
                        product.sizes.map((size) => (
                            <span className="size-option" key={size.id}>
                            {size.label}
                            <span className="size-stock">({size.stock})</span>
                              <button
                                className="add-cart-button"
                                type="button"
                                onClick={() => addToCart(product, size)}
                                disabled={
                                  product.availability === "EN_STOCK" &&
                                  size.stock < 1
                                }
                                aria-label={`${
                                  product.availability === "SOBRE_PEDIDO"
                                    ? "Solicitar"
                                    : "Agregar al carrito"
                                } ${product.name}, talla ${size.label}`}
                              >
                                {product.availability === "SOBRE_PEDIDO"
                                  ? "Solicitar"
                                  : "Agregar"}
                              </button>
                            </span>
                          ))
                      ) : (
                        <span className="size-stock">Sin tallas registradas</span>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {!owner && (
        <section className="reservations-section" id="apartados" aria-labelledby="reserve-title">
          <div className="reservations-heading">
            <p className="eyebrow">Apartados</p>
            <h2 id="reserve-title">Mis apartados</h2>
            <p>Consulta los modelos, tallas y saldos de tus apartados.</p>
          </div>
          {customerLoading ? (
            <p className="reservations-message" role="status">
              Comprobando tu sesión…
            </p>
          ) : !customer ? (
            <div className="reservations-message">
              <p>Inicia sesión para consultar los apartados asociados a tu cuenta.</p>
              <button
                className="checkout-button reservations-login"
                type="button"
                onClick={() => {
                  setAuthView("login");
                  setCartError(null);
                  setCartOpen(true);
                }}
              >
                Iniciar sesión
              </button>
            </div>
          ) : reservationsLoading ? (
            <p className="reservations-message" role="status">
              Cargando tus apartados…
            </p>
          ) : reservationsError ? (
            <div className="reservations-message reservations-message--error" role="alert">
              <p>{reservationsError}</p>
              <button
                className="secondary-button"
                type="button"
                onClick={loadReservations}
              >
                Reintentar
              </button>
            </div>
          ) : reservations.length === 0 ? (
            <div className="reservations-message">
              <p>Aún no tienes apartados registrados.</p>
              <a className="reservation-link" href="#catalogo">
                Ir al catálogo
              </a>
            </div>
          ) : (
            <div className="reservation-list">
              {reservations.map((reservation) => (
                <article className="reservation-card" key={reservation.id}>
                  <div className="reservation-card-heading">
                    <div>
                      <h3>Apartado #{reservation.id}</h3>
                      <p>
                        {new Date(reservation.createdAt).toLocaleString("es-MX")}
                      </p>
                    </div>
                    <span className="reservation-status">
                      {reservationStatusLabels[reservation.status]}
                    </span>
                  </div>
                  <ul className="reservation-items">
                    {reservation.items.map((item, index) => (
                      <li key={`${reservation.id}-${item.model}-${item.size}-${index}`}>
                        <span>
                          <strong>{item.brand} {item.model}</strong>
                          <span>
                            Talla {item.size} · {item.quantity} par(es)
                          </span>
                        </span>
                        <span>{formatCurrency(Number(item.unitPrice) * item.quantity)}</span>
                      </li>
                    ))}
                  </ul>
                  <dl className="reservation-totals">
                    <div>
                      <dt>Total</dt>
                      <dd>{formatCurrency(reservation.total)}</dd>
                    </div>
                    <div>
                      <dt>Anticipo registrado</dt>
                      <dd>{formatCurrency(reservation.paid)}</dd>
                    </div>
                    <div>
                      <dt>Saldo pendiente</dt>
                      <dd>{formatCurrency(reservation.balance)}</dd>
                    </div>
                  </dl>
                </article>
              ))}
            </div>
          )}
        </section>
        )}
        {owner && (
          <OwnerDashboard
            owner={owner}
            logoutError={ownerActionError}
            onLogout={handleOwnerLogout}
          />
        )}
      </main>

      <footer className="footer">
        <span>El buen tenis</span>
        <span>Zapatería · Catálogo y apartados</span>
      </footer>

      {cartOpen && (
        <div
          className="dialog-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setCartOpen(false);
            }
          }}
        >
          <section
            className="cart-dialog"
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-title"
          >
            <div className="cart-dialog-heading">
              <div>
                <p className="eyebrow">Tu selección</p>
                <h2 id="cart-title">Mi carrito</h2>
              </div>
              <button
                className="close-button"
                ref={closeButtonRef}
                type="button"
                onClick={() => setCartOpen(false)}
                aria-label="Cerrar carrito"
              >
                ×
              </button>
            </div>
            {cartError && (
              <p className="cart-error" role="alert">
                {cartError}
              </p>
            )}

            {orderReceipt ? (
              <div className="cart-empty">
                <h3>Pedido registrado</h3>
                <p>
                  Número de pedido: {orderReceipt.id}. El pago fue simulado; no
                  se realizó ningún cargo bancario.
                </p>
                <dl className="receipt-details">
                  <div>
                    <dt>Total</dt>
                    <dd>{formatCurrency(orderReceipt.total)}</dd>
                  </div>
                  <div>
                    <dt>Pago simulado</dt>
                    <dd>{formatCurrency(orderReceipt.paid)}</dd>
                  </div>
                  <div>
                    <dt>Saldo pendiente</dt>
                    <dd>{formatCurrency(orderReceipt.balance)}</dd>
                  </div>
                </dl>
                <button
                  className="secondary-button"
                  type="button"
                  onClick={() => {
                    setOrderReceipt(null);
                    setCartOpen(false);
                  }}
                >
                  Volver al catálogo
                </button>
              </div>
            ) : (
              <div className="cart-content">
                {cartItems.length === 0 ? (
                  <div className="cart-empty">
                    <h3>Tu carrito está vacío</h3>
                    <p>Agrega un modelo y una talla desde el catálogo.</p>
                  </div>
                ) : (
                  <>
                    <div className="cart-lines">
                      {cartItems.map((item) => (
                        <article
                          className="cart-line"
                          key={item.inventorySizeId}
                        >
                          <div>
                            <strong>{item.brand} · {item.name}</strong>
                            <span>
                              Talla {item.size} · {formatCurrency(item.price)}
                            </span>
                            {item.availability === "SOBRE_PEDIDO" && (
                              <span className="cart-order-note">Sobre pedido</span>
                            )}
                          </div>
                          <label>
                            <span className="sr-only">
                              Cantidad de {item.name}, talla {item.size}
                            </span>
                            <input
                              type="number"
                              min="0"
                              max={
                                item.availability === "EN_STOCK"
                                  ? item.stock
                                  : 10
                              }
                              value={item.quantity}
                              onChange={(event) => {
                                const value = Number(event.target.value);
                                const maximum =
                                  item.availability === "EN_STOCK"
                                    ? item.stock
                                    : 10;
                                if (
                                  Number.isInteger(value) &&
                                  value >= 0 &&
                                  value <= maximum
                                ) {
                                  changeCartQuantity(
                                    item.inventorySizeId,
                                    value,
                                  );
                                }
                              }}
                            />
                          </label>
                        </article>
                      ))}
                    </div>

                    <div className="cart-total">
                      <span>Total</span>
                      <strong>{formatCurrency(cartTotal)}</strong>
                    </div>

                    {customerLoading ? (
                      <p className="catalog-message" role="status">
                        Comprobando sesión…
                      </p>
                    ) : customer ? (
                      <div className="checkout-section">
                        <div className="signed-in-row">
                          <span>Hola, {customer.name}</span>
                          <button type="button" onClick={handleLogout}>
                            Cerrar sesión
                          </button>
                        </div>
                        <fieldset className="operation-choice">
                          <legend>¿Cómo quieres continuar?</legend>
                          <label>
                            <input
                              type="radio"
                              name="operation"
                              value="APARTADO"
                              checked={orderOperation === "APARTADO"}
                              onChange={() => setOrderOperation("APARTADO")}
                            />
                            <span>
                              Apartar con anticipo del 50% (
                              {formatCurrency(cartTotal / 2)})
                            </span>
                          </label>
                          <label>
                            <input
                              type="radio"
                              name="operation"
                              value="COMPRA_TOTAL"
                              checked={orderOperation === "COMPRA_TOTAL"}
                              onChange={() => setOrderOperation("COMPRA_TOTAL")}
                            />
                            <span>Pagar el total ({formatCurrency(cartTotal)})</span>
                          </label>
                        </fieldset>
                        <p className="simulation-note">
                          Pago estrictamente simulado: no se solicitarán datos
                          de tarjeta ni habrá un cargo real.
                        </p>
                        <button
                          className="checkout-button"
                          type="button"
                          disabled={orderBusy || cartItems.length === 0}
                          onClick={handleOrderSubmit}
                        >
                          {orderBusy
                            ? "Registrando…"
                            : orderOperation === "APARTADO"
                              ? "Confirmar apartado"
                              : "Confirmar compra"}
                        </button>
                      </div>
                    ) : owner ? (
                      <div className="owner-cart-message">
                        <h3>Sesión de dueño activa</h3>
                        <p>
                          Para comprar como cliente, primero cierra la sesión
                          administrativa.
                        </p>
                        <button
                          className="secondary-button"
                          type="button"
                          onClick={handleOwnerLogout}
                        >
                          Cerrar sesión de dueño
                        </button>
                      </div>
                    ) : (
                      <form
                        className="auth-form"
                        onSubmit={handleCustomerSubmit}
                      >
                        <div className="auth-heading">
                          <h3>
                            {authView === "register"
                              ? "Crear cuenta de cliente"
                              : "Iniciar sesión"}
                          </h3>
                          <p>
                            Necesitamos identificar tu pedido para guardarlo de
                            forma segura.
                          </p>
                        </div>
                        {authView === "register" && (
                          <label>
                            Nombre
                            <input
                              autoComplete="name"
                              required
                              minLength={2}
                              maxLength={120}
                              value={authName}
                              onChange={(event) => setAuthName(event.target.value)}
                            />
                          </label>
                        )}
                        <label>
                          Correo electrónico
                          <input
                            type="email"
                            autoComplete="email"
                            required
                            maxLength={254}
                            value={authEmail}
                            onChange={(event) => setAuthEmail(event.target.value)}
                          />
                        </label>
                        <label>
                          Contraseña
                          <input
                            type="password"
                            autoComplete={
                              authView === "register"
                                ? "new-password"
                                : "current-password"
                            }
                            required
                            minLength={authView === "register" ? 10 : 1}
                            maxLength={72}
                            value={authPassword}
                            onChange={(event) =>
                              setAuthPassword(event.target.value)
                            }
                          />
                          {authView === "register" && (
                            <span className="field-hint">
                              Al menos 10 caracteres.
                            </span>
                          )}
                        </label>
                        <button
                          className="checkout-button"
                          type="submit"
                          disabled={formBusy}
                        >
                          {formBusy
                            ? "Un momento…"
                            : authView === "register"
                              ? "Crear cuenta y continuar"
                              : "Iniciar sesión"}
                        </button>
                        <button
                          className="auth-switch"
                          type="button"
                          onClick={() => {
                            setAuthView(
                              authView === "register" ? "login" : "register",
                            );
                            setCartError(null);
                          }}
                        >
                          {authView === "register"
                            ? "Ya tengo cuenta, iniciar sesión"
                            : "Crear una cuenta nueva"}
                        </button>
                      </form>
                    )}
                  </>
                )}
              </div>
            )}
          </section>
        </div>
      )}
      {ownerLoginOpen && (
        <div
          className="dialog-backdrop owner-login-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setOwnerLoginOpen(false);
            }
          }}
        >
          <section
            className="cart-dialog owner-login-dialog"
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="owner-login-title"
          >
            <div className="cart-dialog-heading">
              <div>
                <p className="eyebrow">Acceso privado</p>
                <h2 id="owner-login-title">Entrar como dueño</h2>
              </div>
              <button
                className="close-button"
                ref={closeButtonRef}
                type="button"
                onClick={() => setOwnerLoginOpen(false)}
                aria-label="Cerrar acceso de dueño"
              >
                ×
              </button>
            </div>
            <form
              className="auth-form"
              onSubmit={async (event) => {
                event.preventDefault();
                setOwnerLoginBusy(true);
                setOwnerLoginError(null);
                try {
                  const signedInOwner = await loginOwner({
                    email: ownerEmail,
                    password: ownerPassword,
                  });
                  setOwner(signedInOwner);
                  setCustomer(null);
                  setReservations([]);
                  setOwnerPassword("");
                  setOwnerLoginOpen(false);
                } catch (error: unknown) {
                  setOwnerLoginError(
                    error instanceof Error
                      ? error.message
                      : "No se pudo iniciar la sesión de dueño.",
                  );
                } finally {
                  setOwnerLoginBusy(false);
                }
              }}
            >
              <div className="auth-heading">
                <h3>Cuenta de propietario</h3>
                <p>
                  Este acceso es independiente de las cuentas de cliente. No es
                  posible crear una cuenta de dueño desde el registro público.
                </p>
              </div>
              {ownerLoginError && (
                <p className="cart-error" role="alert">{ownerLoginError}</p>
              )}
              <label>
                Correo electrónico
                <input
                  type="email"
                  autoComplete="username"
                  required
                  maxLength={254}
                  value={ownerEmail}
                  onChange={(event) => setOwnerEmail(event.target.value)}
                />
              </label>
              <label>
                Contraseña
                <input
                  type="password"
                  autoComplete="current-password"
                  required
                  maxLength={72}
                  value={ownerPassword}
                  onChange={(event) => setOwnerPassword(event.target.value)}
                />
              </label>
              <button
                className="checkout-button"
                type="submit"
                disabled={ownerLoginBusy}
              >
                {ownerLoginBusy ? "Verificando…" : "Entrar al panel"}
              </button>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

export default App;
