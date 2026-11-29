-- ============================================================
-- 006_personalizacion_platillos.sql
-- Sprint 009 — Personalización de platillos
-- Migración aditiva: nota por línea, grupos/opciones por platillo
-- y snapshot histórico de opciones usadas.
-- Ejecutar una sola vez después de 001–005.
-- ============================================================

USE cafeteria_itsh;

ALTER TABLE pedido_detalle
  ADD COLUMN nota VARCHAR(200) NULL AFTER subtotal;

CREATE TABLE IF NOT EXISTS platillo_opcion_grupo (
  id INT AUTO_INCREMENT PRIMARY KEY,
  platillo_id INT NOT NULL,
  nombre VARCHAR(80) NOT NULL,
  obligatorio BOOLEAN NOT NULL DEFAULT FALSE,
  permite_multiple BOOLEAN NOT NULL DEFAULT FALSE,
  orden INT NOT NULL DEFAULT 0,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_grupo_platillo_nombre UNIQUE (platillo_id, nombre),
  CONSTRAINT fk_grupo_platillo FOREIGN KEY (platillo_id)
    REFERENCES platillo(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS platillo_opcion (
  id INT AUTO_INCREMENT PRIMARY KEY,
  grupo_id INT NOT NULL,
  nombre VARCHAR(80) NOT NULL,
  precio_extra DECIMAL(10,2) NOT NULL DEFAULT 0,
  orden INT NOT NULL DEFAULT 0,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_opcion_precio_extra CHECK (precio_extra >= 0),
  CONSTRAINT uq_opcion_grupo_nombre UNIQUE (grupo_id, nombre),
  CONSTRAINT fk_opcion_grupo FOREIGN KEY (grupo_id)
    REFERENCES platillo_opcion_grupo(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS pedido_detalle_opcion (
  id INT AUTO_INCREMENT PRIMARY KEY,
  pedido_detalle_id INT NOT NULL,
  opcion_id INT NULL,
  grupo_nombre VARCHAR(80) NOT NULL,
  opcion_nombre VARCHAR(80) NOT NULL,
  precio_extra DECIMAL(10,2) NOT NULL DEFAULT 0,
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_detalle_opcion_precio CHECK (precio_extra >= 0),
  CONSTRAINT fk_detalle_opcion_detalle FOREIGN KEY (pedido_detalle_id)
    REFERENCES pedido_detalle(id) ON DELETE CASCADE,
  CONSTRAINT fk_detalle_opcion_opcion FOREIGN KEY (opcion_id)
    REFERENCES platillo_opcion(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE INDEX idx_grupo_platillo ON platillo_opcion_grupo(platillo_id);
CREATE INDEX idx_opcion_grupo ON platillo_opcion(grupo_id);
CREATE INDEX idx_detalle_opcion_detalle ON pedido_detalle_opcion(pedido_detalle_id);
CREATE INDEX idx_detalle_opcion_opcion ON pedido_detalle_opcion(opcion_id);
