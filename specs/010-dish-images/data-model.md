# Phase 1 — Data Model: Imágenes de platillos

## Resumen

La feature agrega una columna nullable a `platillo` y no crea tablas nuevas. Los platillos
existentes quedan con `imagen_url = NULL` y siguen funcionando con su respaldo visual.

## Migración `007_imagenes_platillos.sql`

```sql
USE railway;

ALTER TABLE platillo
  ADD COLUMN imagen_url VARCHAR(255) NULL AFTER descripcion;
```

> La columna es nullable y aditiva. Para una base donde ya se aplicó, MySQL falla si se
> re-ejecuta el `ALTER`; se documenta ejecutarla una sola vez.

## Entidades

### `platillo.imagen_url`

| Campo | Tipo | Regla |
|---|---|---|
| `imagen_url` | VARCHAR(255) NULL | Ruta relativa (`/uploads/platillos/<archivo>`); nulo si no tiene imagen. |

## Relaciones

```text
platillo 1 ─── 0..1 imagen (archivo en disco)
```

No hay tabla de imágenes: una sola imagen opcional por platillo.

## Reglas de validación

### Subida (`POST /api/admin/platillos/:id/imagen`)

- El platillo debe existir; si no, `404 NO_ENCONTRADO` y el archivo recién guardado se elimina.
- Debe adjuntarse un archivo en el campo `imagen`; si falta, `400 VALIDACION`.
- MIME permitido: `image/jpeg`, `image/png`, `image/webp`; si no, `400 ARCHIVO_INVALIDO`.
- Tamaño máximo: 5 MB; si se excede, `400 ARCHIVO_DEMASIADO_GRANDE`.
- El nombre final lo genera el servidor: `<uuid>.<ext>`.
- Al reemplazar, se guarda el nuevo archivo, se actualiza la fila y luego se elimina el archivo anterior.

### Borrado (`DELETE /api/admin/platillos/:id/imagen`)

- El platillo debe existir; si no, `404 NO_ENCONTRADO`.
- Se limpia `imagen_url` y se elimina el archivo si existe.
- Quitar la imagen de un platillo sin imagen es idempotente y responde `200`.

## Contratos y tipos de respuesta

### Respuesta de platillo (admin)

```json
{
  "id": 1,
  "nombre": "Enchiladas verdes",
  "categoria": "comidas",
  "descripcion": "Con arroz y frijoles",
  "imagen_url": "/uploads/platillos/3f2c1d4e-....jpg",
  "activo": true
}
```

`imagen_url` es `null` cuando no hay imagen.

### Menú público y menú administrado

Ambos incluyen `imagen_url` con la misma forma. El frontend la resuelve con
`urlArchivo()` antes de usarla en `<img src>`.

## Compatibilidad

- La migración es aditiva y no requiere backfill.
- Los tests existentes que comparan objetos de platillo deben incluir `imagen_url: null`
  cuando comparan el objeto completo.
- Las consultas `SELECT` de platillos y menú agregan una columna; no cambian el número de
  consultas por request.
