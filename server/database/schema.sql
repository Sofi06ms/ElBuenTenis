CREATE DATABASE IF NOT EXISTS el_buen_tenis
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE el_buen_tenis;

CREATE TABLE IF NOT EXISTS usuarios (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre VARCHAR(120) NOT NULL,
  correo VARCHAR(254) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  rol ENUM(
    'ADMINISTRADOR',
    'CLIENTE',
    'PERSONAL_ALMACEN',
    'PERSONAL_CAJA'
  ) NOT NULL,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_usuarios_correo (correo)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS sesiones (
  token_hash CHAR(64) NOT NULL,
  usuario_id BIGINT UNSIGNED NOT NULL,
  expira_en BIGINT UNSIGNED NOT NULL,
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (token_hash),
  KEY idx_sesiones_usuario (usuario_id),
  KEY idx_sesiones_expiracion (expira_en),
  CONSTRAINT fk_sesiones_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios (id)
    ON UPDATE RESTRICT ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS modelos (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  marca VARCHAR(80) NOT NULL,
  nombre VARCHAR(120) NOT NULL,
  descripcion TEXT NULL,
  imagen_url VARCHAR(500) NULL,
  precio DECIMAL(10, 2) NOT NULL,
  estado_disponibilidad ENUM('EN_STOCK', 'SOBRE_PEDIDO') NOT NULL DEFAULT 'EN_STOCK',
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_modelos_marca (marca),
  KEY idx_modelos_nombre (nombre),
  KEY idx_modelos_disponibilidad (estado_disponibilidad),
  CONSTRAINT chk_modelos_precio_no_negativo CHECK (precio >= 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS tallas (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  etiqueta VARCHAR(10) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_tallas_etiqueta (etiqueta)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS inventario_tallas (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  modelo_id BIGINT UNSIGNED NOT NULL,
  talla_id BIGINT UNSIGNED NOT NULL,
  stock_fisico INT UNSIGNED NOT NULL DEFAULT 0,
  actualizado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_inventario_modelo_talla (modelo_id, talla_id),
  CONSTRAINT fk_inventario_modelo
    FOREIGN KEY (modelo_id) REFERENCES modelos (id)
    ON UPDATE RESTRICT ON DELETE RESTRICT,
  CONSTRAINT fk_inventario_talla
    FOREIGN KEY (talla_id) REFERENCES tallas (id)
    ON UPDATE RESTRICT ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS pedidos (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  cliente_usuario_id BIGINT UNSIGNED NOT NULL,
  tipo_operacion ENUM('COMPRA_TOTAL', 'APARTADO') NOT NULL,
  estado_pedido ENUM(
    'PENDIENTE',
    'EN_PREPARACION',
    'LISTO_PARA_ENTREGA',
    'COMPLETADO'
  ) NOT NULL DEFAULT 'PENDIENTE',
  monto_total DECIMAL(10, 2) NOT NULL,
  monto_pagado DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  saldo_pendiente DECIMAL(10, 2)
    GENERATED ALWAYS AS (monto_total - monto_pagado) STORED,
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_pedidos_cliente (cliente_usuario_id),
  KEY idx_pedidos_estado (estado_pedido),
  KEY idx_pedidos_creado (creado_en),
  CONSTRAINT fk_pedidos_cliente
    FOREIGN KEY (cliente_usuario_id) REFERENCES usuarios (id)
    ON UPDATE RESTRICT ON DELETE RESTRICT,
  CONSTRAINT chk_pedidos_montos CHECK (
    monto_total >= 0 AND monto_pagado >= 0 AND monto_pagado <= monto_total
  )
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS detalle_pedido (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  pedido_id BIGINT UNSIGNED NOT NULL,
  inventario_talla_id BIGINT UNSIGNED NOT NULL,
  cantidad INT UNSIGNED NOT NULL,
  precio_unitario DECIMAL(10, 2) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_detalle_pedido_inventario (pedido_id, inventario_talla_id),
  CONSTRAINT fk_detalle_pedido
    FOREIGN KEY (pedido_id) REFERENCES pedidos (id)
    ON UPDATE RESTRICT ON DELETE RESTRICT,
  CONSTRAINT fk_detalle_inventario
    FOREIGN KEY (inventario_talla_id) REFERENCES inventario_tallas (id)
    ON UPDATE RESTRICT ON DELETE RESTRICT,
  CONSTRAINT chk_detalle_cantidad CHECK (cantidad > 0),
  CONSTRAINT chk_detalle_precio CHECK (precio_unitario >= 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS pagos (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  pedido_id BIGINT UNSIGNED NOT NULL,
  metodo_pago ENUM('SIMULADO', 'EFECTIVO') NOT NULL,
  concepto ENUM('ANTICIPO_50', 'LIQUIDACION', 'PAGO_COMPLETO') NOT NULL,
  monto DECIMAL(10, 2) NOT NULL,
  registrado_por_usuario_id BIGINT UNSIGNED NULL,
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_pagos_pedido_concepto (pedido_id, concepto),
  KEY idx_pagos_registrado_por (registrado_por_usuario_id),
  CONSTRAINT fk_pagos_pedido
    FOREIGN KEY (pedido_id) REFERENCES pedidos (id)
    ON UPDATE RESTRICT ON DELETE RESTRICT,
  CONSTRAINT fk_pagos_registrado_por
    FOREIGN KEY (registrado_por_usuario_id) REFERENCES usuarios (id)
    ON UPDATE RESTRICT ON DELETE RESTRICT,
  CONSTRAINT chk_pagos_monto CHECK (monto > 0),
  CONSTRAINT chk_pagos_registro_fisico CHECK (
    (metodo_pago = 'EFECTIVO' AND registrado_por_usuario_id IS NOT NULL)
    OR (metodo_pago = 'SIMULADO' AND registrado_por_usuario_id IS NULL)
  )
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS movimientos_inventario (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  inventario_talla_id BIGINT UNSIGNED NOT NULL,
  usuario_id BIGINT UNSIGNED NOT NULL,
  pedido_id BIGINT UNSIGNED NULL,
  tipo_movimiento ENUM('ENTRADA', 'AJUSTE', 'VENTA') NOT NULL,
  cantidad_delta INT NOT NULL,
  nota VARCHAR(255) NULL,
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_movimientos_inventario_fecha (inventario_talla_id, creado_en),
  KEY idx_movimientos_pedido (pedido_id),
  CONSTRAINT fk_movimiento_inventario
    FOREIGN KEY (inventario_talla_id) REFERENCES inventario_tallas (id)
    ON UPDATE RESTRICT ON DELETE RESTRICT,
  CONSTRAINT fk_movimiento_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios (id)
    ON UPDATE RESTRICT ON DELETE RESTRICT,
  CONSTRAINT fk_movimiento_pedido
    FOREIGN KEY (pedido_id) REFERENCES pedidos (id)
    ON UPDATE RESTRICT ON DELETE RESTRICT,
  CONSTRAINT chk_movimiento_delta CHECK (cantidad_delta <> 0),
  CONSTRAINT chk_movimiento_venta CHECK (
    tipo_movimiento <> 'VENTA'
    OR (cantidad_delta < 0 AND pedido_id IS NOT NULL)
  ),
  CONSTRAINT chk_movimiento_entrada CHECK (
    tipo_movimiento <> 'ENTRADA' OR cantidad_delta > 0
  )
) ENGINE=InnoDB;
