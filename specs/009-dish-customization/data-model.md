# Phase 1 — Data Model: Personalización de platillos

## Resumen

La feature agrega una columna nullable y tres tablas nuevas. No se modifican pedidos,
pagos ni historiales existentes. Los pedidos anteriores quedan con `nota = NULL` y sin
opciones, y siguen funcionando sin cambios.

## Migración `006_personalizacion_platillos.sql`

```sql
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
```

> `opcion_id` es nullable para que eliminar una opción no borre el snapshot histórico.
> `pedido_detalle_opcion` conserva los nombres y el precio usado aunque la opción ya no
> exista.

## Entidades

### `platillo_opcion_grupo`

| Campo | Tipo | Regla |
|---|---|---|
| `id` | INT AI PK | Identificador. |
| `platillo_id` | INT | FK a `platillo.id`; borra en cascada. |
| `nombre` | VARCHAR(80) | Obligatorio; único por platillo. |
| `obligatorio` | BOOLEAN | Si es `TRUE`, exige al menos una opción seleccionada. |
| `permite_multiple` | BOOLEAN | Si es `TRUE`, acepta varias opciones; si no, máximo una. |
| `orden` | INT | Orden de presentación; por defecto 0. |
| `activo` | BOOLEAN | Si es `FALSE`, no se muestra en el menú público. |
| `creado_en` | TIMESTAMP | Auditoría. |

### `platillo_opcion`

| Campo | Tipo | Regla |
|---|---|---|
| `id` | INT AI PK | Identificador. |
| `grupo_id` | INT | FK a `platillo_opcion_grupo.id`; borra en cascada. |
| `nombre` | VARCHAR(80) | Obligatorio; único por grupo. |
| `precio_extra` | DECIMAL(10,2) | Reservado; en la v1 siempre 0. |
| `orden` | INT | Orden de presentación; por defecto 0. |
| `activo` | BOOLEAN | Si es `FALSE`, no se muestra ni se acepta en pedidos nuevos. |
| `creado_en` | TIMESTAMP | Auditoría. |

### `pedido_detalle.nota`

| Campo | Tipo | Regla |
|---|---|---|
| `nota` | VARCHAR(200) NULL | Nota libre opcional por línea. |

### `pedido_detalle_opcion`

| Campo | Tipo | Regla |
|---|---|---|
| `id` | INT AI PK | Identificador. |
| `pedido_detalle_id` | INT | FK a `pedido_detalle.id`; borra en cascada. |
| `opcion_id` | INT NULL | FK a `platillo_opcion.id`; `SET NULL` al eliminar. |
| `grupo_nombre` | VARCHAR(80) | Snapshot del nombre del grupo. |
| `opcion_nombre` | VARCHAR(80) | Snapshot del nombre de la opción. |
| `precio_extra` | DECIMAL(10,2) | Snapshot del extra usado; 0 en la v1. |
| `creado_en` | TIMESTAMP | Auditoría. |

## Relaciones

```text
platillo 1 ─── N platillo_opcion_grupo
platillo_opcion_grupo 1 ─── N platillo_opcion
pedido 1 ─── N pedido_detalle
pedido_detalle 1 ─── N pedido_detalle_opcion
platillo_opcion 1 ─── N pedido_detalle_opcion (opcion_id nullable)
```

## Reglas de validación

### Configuración del administrador

- `nombre` de grupo: 1–80 caracteres, único por platillo.
- `nombre` de opción: 1–80 caracteres, único por grupo.
- Máximo 10 grupos por platillo y 20 opciones por grupo.
- Un grupo activo debe tener al menos una opción activa.
- `precio_extra` no se recibe en la v1; el servidor lo fuerza a `0.00`.
- El reemplazo es transaccional: si falla una validación, no se guarda nada.

### Creación de pedido

- `opciones` es un arreglo de IDs enteros positivos; por defecto `[]`.
- `nota` es opcional, se recorta y máximo 200 caracteres.
- Cada opción debe existir, estar activa y pertenecer al platillo del `menu_dia_id`.
- No se permiten IDs repetidos en la misma línea.
- Grupo obligatorio: al menos una opción del grupo.
- Grupo de selección única: máximo una opción del grupo.
- Grupo de selección múltiple: cualquier cantidad de opciones activas del grupo.
- La línea duplicada exacta (mismo `menu_dia_id`, mismas opciones normalizadas y misma
  nota) se rechaza; el frontend fusiona antes de enviar.
- `precio_unitario = menu_dia.precio + suma(precio_extra)`.
- `subtotal = precio_unitario * cantidad`.

### Snapshot histórico

- Al crear la línea se insertan los nombres de grupo y opción, y el `precio_extra` usado.
- Si la opción se elimina después, `opcion_id` queda `NULL` y el snapshot permanece.
- Los pedidos anteriores a la migración no tienen filas en `pedido_detalle_opcion`.

## Contratos y tipos de respuesta

### Menú público

Cada platillo incluye:

```json
{
  "id": 10,
  "platillo": "Torta de pollo",
  "precio": "45.00",
  "disponible": true,
  "opciones": [
    {
      "id": 1,
      "nombre": "Salsa",
      "obligatorio": true,
      "permite_multiple": false,
      "opciones": [
        { "id": 11, "nombre": "Roja" },
        { "id": 12, "nombre": "Verde" }
      ]
    }
  ]
}
```

### Detalle de pedido

Cada línea incluye `id` de `pedido_detalle`, `nota` y `opciones`:

```json
{
  "id": 21,
  "menu_dia_id": 10,
  "platillo": "Torta de pollo",
  "cantidad": 2,
  "precio_unitario": "45.00",
  "subtotal": "90.00",
  "nota": "Sin cebolla",
  "opciones": [
    { "grupo": "Salsa", "opcion": "Roja", "precio_extra": "0.00" }
  ]
}
```

## Compatibilidad

- La migración es aditiva y no requiere backfill.
- `pedido_detalle.nota` es nullable; los inserts existentes deben actualizarse para
  enviar `null` o el valor correspondiente.
- Los tests existentes que cuentan llamadas a `pool.execute` deben ajustarse cuando se
  agregue la consulta de opciones.
