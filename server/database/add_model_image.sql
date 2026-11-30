USE el_buen_tenis;

ALTER TABLE modelos
  ADD COLUMN imagen_url VARCHAR(500) NULL AFTER descripcion;
